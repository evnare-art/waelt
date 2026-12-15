'use server';

import prisma from '@/lib/prisma';
import { getContactSettings } from './contactSettings';
import { getTranslations, getLocale } from 'next-intl/server';
import crypto from 'crypto';
import { SITE_URL } from '@/lib/site';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { normalizeLocale, type AppLocale } from '@/lib/i18nRouting';

async function resolveActionLocale(formData: FormData): Promise<AppLocale> {
  const explicit = String(formData.get('locale') || '').trim();
  if (explicit === 'fr' || explicit === 'de') {
    return explicit;
  }
  try {
    return normalizeLocale(await getLocale());
  } catch {
    return 'fr';
  }
}

export async function submitContactMessage(formData: FormData) {
  const locale = await resolveActionLocale(formData);

  try {
    const ip = await getClientIp();
    const rateLimit = await checkRateLimit(`contact_${ip}`, 5, 600); // 5 messages per 10 minutes per IP
    if (!rateLimit.success) {
      return {
        error:
          locale === 'de'
            ? 'Zu viele Anfragen. Bitte warten Sie einige Minuten, bevor Sie eine weitere Nachricht senden.'
            : 'Trop de demandes. Veuillez patienter quelques minutes avant d’envoyer un autre message.',
      };
    }

    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const subject = String(formData.get('subject') || '').trim();
    const message = String(formData.get('message') || '').trim();

    if (!name || !email || !message) {
      const t = await getTranslations('Contact');
      return { error: t('missing_fields') };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        error:
          locale === 'de'
            ? 'Bitte geben Sie eine gültige E-Mail-Adresse an.'
            : 'Veuillez indiquer une adresse e-mail valide.',
      };
    }

    if (
      name.length > 200 ||
      email.length > 254 ||
      (subject && subject.length > 500) ||
      message.length > 5000
    ) {
      const t = await getTranslations('Contact');
      return { error: t('fields_too_long') };
    }

    const contactSettings = await getContactSettings();
    const {
      getAdminNotificationEmail,
      sendAdminContactNotificationEmail,
      sendContactConfirmationEmail,
    } = await import('@/lib/mailer');

    const fallbackAdminEmail = await getAdminNotificationEmail();
    const receiverEmail =
      contactSettings.formRecipient && emailRegex.test(contactSettings.formRecipient)
        ? contactSettings.formRecipient
        : fallbackAdminEmail;

    // Send notification to admin (info@waeltishop.com) & confirmation to customer in FR/DE
    try {
      await Promise.all([
        sendAdminContactNotificationEmail({
          name,
          email,
          phone,
          subject,
          message,
          locale,
          adminEmail: receiverEmail,
        }),
        sendContactConfirmationEmail(email, name, subject, locale),
      ]);
    } catch (emailErr) {
      console.error('[CONTACT] Failed to send email:', emailErr);
    }

    return {
      success: true,
      message:
        locale === 'de'
          ? 'Ihre Nachricht wurde erfolgreich gesendet!'
          : 'Votre message a été envoyé avec succès !',
    };
  } catch (error) {
    console.error('Contact submission error:', error);
    const t = await getTranslations('Contact');
    return { error: t('error_sending') };
  }
}

export async function submitNewsletter(formData: FormData) {
  const locale = await resolveActionLocale(formData);

  try {
    const ip = await getClientIp();
    const rateLimit = await checkRateLimit(`newsletter_${ip}`, 5, 3600); // 5 subscriptions per hour per IP
    if (!rateLimit.success) {
      return {
        error:
          locale === 'de'
            ? 'Zu viele Anfragen. Bitte versuchen Sie es später erneut.'
            : 'Trop de tentatives. Veuillez réessayer plus tard.',
      };
    }

    const email = String(formData.get('email') || '').trim().toLowerCase();

    if (!email) {
      return {
        error:
          locale === 'de'
            ? 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'
            : 'Veuillez saisir une adresse e-mail valide.',
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email) || email.length > 254) {
      return {
        error:
          locale === 'de'
            ? 'Ungültige E-Mail-Adresse.'
            : 'Adresse e-mail invalide.',
      };
    }

    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email },
    });

    if (existing?.status === 'CONFIRMED') {
      return {
        error:
          locale === 'de'
            ? 'Diese E-Mail-Adresse ist bereits für unseren Newsletter angemeldet.'
            : 'Cette adresse e-mail est déjà inscrite à notre newsletter.',
      };
    }

    if (
      existing?.status === 'PENDING' &&
      Date.now() - existing.updatedAt.getTime() < 10 * 60 * 1000
    ) {
      return {
        error:
          locale === 'de'
            ? 'Für diese E-Mail-Adresse liegt bereits eine offene Anmeldung vor. Bitte prüfen Sie Ihr Postfach (auch den Spam-Ordner).'
            : 'Une demande d’inscription est déjà en attente pour cette adresse. Veuillez vérifier votre boîte de réception (et vos spams).',
      };
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {
        locale,
        status: 'PENDING',
        updatedAt: new Date(),
      },
      create: {
        email,
        locale,
        status: 'PENDING',
      },
    });

    const secret =
      process.env.NEWSLETTER_SECRET ||
      process.env.NEXTAUTH_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.CRON_SECRET ||
      process.env.DATABASE_URL ||
      'fallback-newsletter-key';
    const expiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    const payload = `${email}|${expiry}|${locale}`;
    const signature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    const token = Buffer.from(`${payload}|${signature}`).toString('base64');
    const confirmUrl = `${SITE_URL}/api/newsletter/confirm?token=${encodeURIComponent(token)}`;

    try {
      const { sendNewsletterDoubleOptInEmail } = await import('@/lib/mailer');
      await sendNewsletterDoubleOptInEmail(email, confirmUrl, locale);
    } catch (emailErr) {
      console.error('[NEWSLETTER] Failed to send opt-in email:', emailErr);
    }

    return {
      success: true,
      message:
        locale === 'de'
          ? 'Bitte prüfen Sie Ihr Postfach, um Ihre Anmeldung zu bestätigen.'
          : 'Veuillez consulter votre boîte mail pour confirmer votre inscription.',
    };
  } catch (error) {
    console.error('Newsletter submission error:', error);
    return {
      error:
        locale === 'de'
          ? 'Bei der Bearbeitung Ihrer Anmeldung ist ein Fehler aufgetreten.'
          : 'Une erreur est survenue lors de votre inscription.',
    };
  }
}
