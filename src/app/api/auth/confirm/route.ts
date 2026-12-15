import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { createAdminClient } from '@/utils/supabase/admin';
import { normalizeLocale, type AppLocale } from '@/lib/i18nRouting';
import { SITE_URL } from '@/lib/site';
import {
  getAdminNotificationEmail,
  sendAccountWelcomeEmail,
  sendAdminNewAccountNotificationEmail,
} from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.redirect(`${SITE_URL}/fr/login?confirm_error=invalid`);
  }

  let locale: AppLocale = 'fr';

  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split('|');
    if (parts.length !== 5) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    const [userId, email, expiryStr, localeStr, signature] = parts;
    locale = normalizeLocale(localeStr);

    if (!userId || !email || !expiryStr || !signature) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    const expiry = parseInt(expiryStr, 10);
    if (!Number.isFinite(expiry) || Date.now() > expiry) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=expired`);
    }

    const secret =
      process.env.AUTH_CONFIRM_SECRET ||
      process.env.NEWSLETTER_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.DATABASE_URL ||
      'fallback-auth-key';
    const payload = `${userId}|${email}|${expiryStr}|${locale}`;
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
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    const supabaseAdmin = createAdminClient();
    if (!supabaseAdmin) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    const { data: userRes, error: fetchErr } =
      await supabaseAdmin.auth.admin.getUserById(userId);

    if (fetchErr || !userRes?.user) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    const authUser = userRes.user;
    if ((authUser.email || '').toLowerCase() !== email.toLowerCase()) {
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    // Idempotent check: already confirmed -> do not re-send emails
    if (authUser.email_confirmed_at) {
      return NextResponse.redirect(
        `${SITE_URL}/${locale}/login?already_confirmed=1`
      );
    }

    const { error: confirmErr } =
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        email_confirm: true,
      });

    if (confirmErr) {
      console.error('[Auth Confirm] Failed to confirm user:', confirmErr.message);
      return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
    }

    // Ensure customer record exists in Prisma
    try {
      const existingPrisma = await prisma.user.findUnique({
        where: { email: (authUser.email || email).toLowerCase() },
      });
      if (!existingPrisma) {
        await prisma.user.create({
          data: {
            id: authUser.id,
            email: (authUser.email || email).toLowerCase(),
            role: 'CUSTOMER',
          },
        });
      }
    } catch (dbErr) {
      console.error('[Auth Confirm] Prisma sync error:', dbErr);
    }

    const username =
      String(authUser.user_metadata?.username || '').trim() ||
      (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)');
    const adminEmail = await getAdminNotificationEmail();

    await Promise.all([
      sendAccountWelcomeEmail(
        authUser.email || email,
        username,
        locale
      ).catch(console.error),
      sendAdminNewAccountNotificationEmail({
        email: authUser.email || email,
        username,
        locale,
        adminEmail,
      }).catch(console.error),
    ]);

    return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirmed=1`);
  } catch (err) {
    console.error('[Auth Confirm] Unhandled error:', err);
    return NextResponse.redirect(`${SITE_URL}/${locale}/login?confirm_error=invalid`);
  }
}
