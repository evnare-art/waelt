import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import {
  getAdminNotificationEmail,
  sendAdminNewsletterNotificationEmail,
  sendNewsletterWelcomeEmail,
} from '@/lib/mailer';
import { normalizeLocale, type AppLocale } from '@/lib/i18nRouting';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return new NextResponse('Missing token', { status: 400 });
  }

  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const parts = decoded.split('|');

    let email = '';
    let expiry = '';
    let localeStr = 'fr';
    let signature = '';
    let payload = '';

    if (parts.length === 4) {
      [email, expiry, localeStr, signature] = parts;
      payload = `${email}|${expiry}|${localeStr}`;
    } else if (parts.length === 3) {
      // Legacy 3-part tokens (email|expiry|signature)
      [email, expiry, signature] = parts;
      payload = `${email}|${expiry}`;
    }

    if (!email || !expiry || !signature) {
      return new NextResponse('Invalid token', { status: 400 });
    }

    if (Date.now() > parseInt(expiry, 10)) {
      return new NextResponse('Token expired', { status: 400 });
    }

    const secret =
      process.env.NEWSLETTER_SECRET ||
      process.env.NEXTAUTH_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.CRON_SECRET ||
      process.env.DATABASE_URL ||
      'fallback-newsletter-key';
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    const signatureBuffer = Buffer.from(signature, 'hex');

    if (
      expectedBuffer.length !== signatureBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
    ) {
      return new NextResponse('Invalid signature', { status: 400 });
    }

    const locale: AppLocale = normalizeLocale(localeStr);
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing?.status === 'CONFIRMED') {
      return NextResponse.redirect(
        `${SITE_URL}/${locale}/thank-you?already_subscribed=1`
      );
    }

    let shouldSendWelcome = false;
    if (existing) {
      const updated = await prisma.newsletterSubscriber.updateMany({
        where: { email: normalizedEmail, status: { not: 'CONFIRMED' } },
        data: {
          status: 'CONFIRMED',
          locale,
          confirmedAt: new Date(),
        },
      });
      shouldSendWelcome = updated.count === 1;
    } else {
      try {
        await prisma.newsletterSubscriber.create({
          data: {
            email: normalizedEmail,
            locale,
            status: 'CONFIRMED',
            confirmedAt: new Date(),
          },
        });
        shouldSendWelcome = true;
      } catch {
        // Concurrent request inserted first; treat as already confirmed
        return NextResponse.redirect(
          `${SITE_URL}/${locale}/thank-you?already_subscribed=1`
        );
      }
    }

    if (!shouldSendWelcome) {
      return NextResponse.redirect(
        `${SITE_URL}/${locale}/thank-you?already_subscribed=1`
      );
    }

    const adminEmail = await getAdminNotificationEmail();

    // 1. Notify admin (info@waeltishop.com) & 2. Send localized welcome email to client
    await Promise.all([
      sendAdminNewsletterNotificationEmail({
        email: normalizedEmail,
        locale,
        adminEmail,
      }).catch(console.error),
      sendNewsletterWelcomeEmail(normalizedEmail, locale).catch(console.error),
    ]);

    // 3. Redirect directly to the localized Thank You page
    return NextResponse.redirect(`${SITE_URL}/${locale}/thank-you?confirmed=1`);
  } catch (err) {
    console.error('Confirm newsletter error:', err);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
