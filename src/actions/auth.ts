'use server';

import crypto from 'crypto';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { getLocale } from 'next-intl/server';
import { normalizeLocale, type AppLocale } from '@/lib/i18nRouting';
import { SITE_URL } from '@/lib/site';

async function resolveAuthLocale(formData?: FormData): Promise<AppLocale> {
  const explicit = String(formData?.get('locale') || '').trim();
  if (explicit === 'fr' || explicit === 'de') {
    return explicit;
  }
  try {
    return normalizeLocale(await getLocale());
  } catch {
    return 'fr';
  }
}

export async function loginUser(formData: FormData) {
  const locale = await resolveAuthLocale(formData);
  const ip = await getClientIp();
  const rl = await checkRateLimit(`login_${ip}`, 5, 300); // 5 attempts per 5 mins
  if (!rl.success) {
    return {
      error:
        locale === 'de'
          ? 'Zu viele Anmeldeversuche. Bitte warten Sie 5 Minuten.'
          : 'Trop de tentatives de connexion. Veuillez patienter 5 minutes.',
    };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return {
      error:
        locale === 'de'
          ? 'E-Mail-Adresse und Passwort sind erforderlich.'
          : "L'email et le mot de passe sont requis.",
    };
  }

  const supabase = await createClient();

  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !signInData.user) {
    if (error?.message?.toLowerCase().includes('email not confirmed')) {
      return {
        error:
          locale === 'de'
            ? 'Ihre E-Mail-Adresse wurde noch nicht bestätigt. Bitte klicken Sie auf den Bestätigungslink in Ihrem Postfach.'
            : 'Votre adresse e-mail n’a pas encore été confirmée. Veuillez cliquer sur le lien reçu par e-mail.',
      };
    }
    return {
      error:
        locale === 'de'
          ? 'Ungültige Anmeldedaten.'
          : 'Identifiants incorrects.',
    };
  }

  // Once authenticated with verified password/email:
  // Link prior guest orders if a guest customer record with this email exists in Prisma
  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: signInData.user.email || email },
    });

    if (!existingUser) {
      await prisma.user.create({
        data: {
          id: signInData.user.id,
          email: signInData.user.email || email,
          role: 'CUSTOMER',
        },
      });
    } else if (existingUser.id !== signInData.user.id && existingUser.role !== 'ADMIN') {
      // Safe transaction after verified credentials: link guest orders to registered account
      await prisma.$transaction([
        prisma.order.updateMany({ where: { userId: existingUser.id }, data: { userId: signInData.user.id } }),
        prisma.review.updateMany({ where: { userId: existingUser.id }, data: { userId: signInData.user.id } }),
        prisma.notification.updateMany({ where: { userId: existingUser.id }, data: { userId: signInData.user.id } }),
        prisma.user.delete({ where: { id: existingUser.id } }),
        prisma.user.create({
          data: {
            id: signInData.user.id,
            email: signInData.user.email || email,
            role: 'CUSTOMER',
          },
        }),
      ]);
    }
  } catch (e) {
    console.error('[Login] Error syncing guest orders on verified login:', e);
  }

  revalidatePath('/', 'layout');
  return { success: true };
}

export async function registerUser(formData: FormData) {
  const locale = await resolveAuthLocale(formData);
  const ip = await getClientIp();
  const rl = await checkRateLimit(`register_${ip}`, 5, 1800); // 5 registrations per 30 mins
  if (!rl.success) {
    return {
      error:
        locale === 'de'
          ? 'Zu viele Registrierungsversuche. Bitte versuchen Sie es später erneut.'
          : 'Trop de tentatives d’inscription. Veuillez patienter avant de réessayer.',
    };
  }

  const username = String(formData.get('username') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password || !username) {
    return {
      error:
        locale === 'de'
          ? 'Alle Felder sind erforderlich.'
          : 'Tous les champs sont requis.',
    };
  }

  if (password.length < 8) {
    return {
      error:
        locale === 'de'
          ? 'Das Passwort muss mindestens 8 Zeichen lang sein.'
          : 'Le mot de passe doit comporter au moins 8 caractères.',
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email) || email.length > 254) {
    return {
      error:
        locale === 'de'
          ? 'Bitte geben Sie eine gültige E-Mail-Adresse an.'
          : 'Veuillez saisir une adresse e-mail valide.',
    };
  }

  const supabaseAdmin = createAdminClient();
  let createdUser: { id: string; email?: string | null } | null = null;
  let hasSession = false;

  if (supabaseAdmin) {
    const { data: adminData, error: adminErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
        user_metadata: {
          username,
          locale,
        },
      });

    if (adminErr) {
      console.warn('[Register] Supabase admin.createUser error:', adminErr.message);
      if (/already|exists|registered/i.test(adminErr.message)) {
        return {
          error:
            locale === 'de'
              ? 'Mit dieser E-Mail-Adresse existiert bereits ein Konto oder die Angaben sind ungültig.'
              : 'Un compte existe déjà avec cette adresse e-mail ou les données sont invalides.',
        };
      }
      return {
        error:
          locale === 'de'
            ? 'Fehler bei der Registrierung. Bitte überprüfen Sie Ihre Angaben.'
            : 'Erreur lors de l’inscription. Veuillez vérifier vos informations.',
      };
    }

    createdUser = adminData?.user || null;
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${SITE_URL}/${locale}/login`,
        data: {
          username,
          locale,
        },
      },
    });

    if (error) {
      console.warn('[Register] Supabase signup error:', error.message);
      if (error.message.toLowerCase().includes('already registered')) {
        return {
          error:
            locale === 'de'
              ? 'Mit dieser E-Mail-Adresse existiert bereits ein Konto oder die Angaben sind ungültig.'
              : 'Un compte existe déjà avec cette adresse e-mail ou les données sont invalides.',
        };
      }
      return {
        error:
          locale === 'de'
            ? 'Fehler bei der Registrierung. Bitte überprüfen Sie Ihre Angaben.'
            : 'Erreur lors de l’inscription. Veuillez vérifier vos informations.',
      };
    }

    createdUser = data.user;
    hasSession = Boolean(data.session);
  }

  if (createdUser) {
    try {
      const existingUser = await prisma.user.findUnique({
        where: { email: createdUser.email || email },
      });

      if (!existingUser) {
        await prisma.user.create({
          data: {
            id: createdUser.id,
            email: createdUser.email || email,
            role: 'CUSTOMER',
          },
        });
      } else {
        // Never overwrite an existing user (especially ADMIN) or steal guest orders before verified login
        console.warn(`[Register] User already exists in DB for ${email}. Deferring linking to verified login.`);
      }
    } catch (e) {
      console.error('Error syncing Prisma user on signup:', e);
    }

    // Send branded bilingual confirmation email over WÄLTI SHOP SMTP
    if (supabaseAdmin) {
      const secret =
        process.env.AUTH_CONFIRM_SECRET ||
        process.env.NEWSLETTER_SECRET ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.DATABASE_URL ||
        'fallback-auth-key';
      const expiry = Date.now() + 24 * 60 * 60 * 1000;
      const payload = `${createdUser.id}|${email}|${expiry}|${locale}`;
      const signature = crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');
      const token = Buffer.from(`${payload}|${signature}`).toString('base64url');
      const confirmUrl = `${SITE_URL}/api/auth/confirm?token=${encodeURIComponent(token)}`;

      try {
        const { sendAccountConfirmationEmail } = await import('@/lib/mailer');
        await sendAccountConfirmationEmail(email, username, confirmUrl, locale);
      } catch (mailErr) {
        console.error('[Register] Failed to send confirmation email:', mailErr);
      }
    }
  }

  revalidatePath('/', 'layout');

  if (!hasSession) {
    return {
      success: true,
      message:
        locale === 'de'
          ? 'Registrierung erfolgreich! Bitte prüfen Sie Ihre E-Mails, um Ihr Konto vor der Anmeldung zu bestätigen.'
          : 'Inscription réussie ! Veuillez vérifier vos e-mails pour confirmer votre compte avant de vous connecter.',
    };
  }

  return { success: true };
}

export async function logoutUser() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'global' });
  revalidatePath('/', 'layout');
  return { success: true };
}

export async function setupAdmin(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`setup_admin_${ip}`, 3, 3600); // 3 attempts per hour
  if (!rl.success) {
    return { error: 'Trop de tentatives de configuration. Accès restreint.' };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: 'Tous les champs sont requis.' };
  }

  if (password.length < 12) {
    return { error: 'Le mot de passe administrateur doit comporter au moins 12 caractères.' };
  }

  // Atomically check that there is no existing admin
  const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
  if (adminCount > 0) {
    return { error: "Un administrateur existe déjà. L'initialisation est verrouillée." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${SITE_URL}/admin/login`,
      data: { username: 'Admin' },
    },
  });

  if (error) {
    console.error('[setupAdmin] Supabase error:', error.message);
    return { error: 'Erreur lors de la création du compte administrateur.' };
  }

  if (data.user) {
    const recheckCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (recheckCount > 0) {
      return { error: 'Un administrateur a déjà été configuré.' };
    }

    await prisma.user.upsert({
      where: { email: data.user.email || email },
      update: { role: 'ADMIN', id: data.user.id },
      create: {
        id: data.user.id,
        email: data.user.email || email,
        role: 'ADMIN',
      },
    });
  }

  revalidatePath('/', 'layout');
  return { success: true };
}

export async function loginAdmin(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`login_admin_${ip}`, 5, 900); // 5 attempts per 15 mins
  if (!rl.success) {
    return { error: 'Trop de tentatives de connexion administrateur. Accès temporairement suspendu.' };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: "L'email et le mot de passe sont requis." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: 'Identifiants incorrects.' };
  }

  if (data.user) {
    const user = await prisma.user.findUnique({ where: { id: data.user.id } });
    if (!user || user.role !== 'ADMIN') {
      await supabase.auth.signOut({ scope: 'global' });
      return { error: 'Accès refusé. Vous n’êtes pas administrateur.' };
    }
  }

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function getUserRole() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (dbUser) return dbUser.role;
    }
  } catch (e) {
    console.error('Error fetching user role', e);
  }
  return null;
}
