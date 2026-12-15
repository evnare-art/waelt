import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import prisma from '@/lib/prisma';
import { normalizeLocale } from '@/lib/i18nRouting';
import ThankYouCard from '@/components/thank-you/ThankYouCard';
import { THANK_YOU_SETTING_KEYS, parseThankYouConfig } from '@/lib/thankYouConfig';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = normalizeLocale(await getLocale());
  return {
    title:
      locale === 'de'
        ? 'Vielen Dank für Ihre Anmeldung | WÄLTI SHOP'
        : 'Merci pour votre inscription | WÄLTI SHOP',
    description:
      locale === 'de'
        ? 'Vielen Dank für Ihre Newsletter-Anmeldung bei WÄLTI SHOP. Entdecken Sie Ihren persönlichen Willkommensrabatt.'
        : 'Merci pour votre inscription à la newsletter WÄLTI SHOP. Découvrez votre code de bienvenue exclusif.',
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const locale = normalizeLocale(await getLocale());
  const params = await searchParams;

  const rows = await prisma.setting.findMany({
    where: {
      key: {
        in: [THANK_YOU_SETTING_KEYS.fr, THANK_YOU_SETTING_KEYS.de],
      },
    },
  });

  const settingsMap = rows.reduce(
    (acc, row) => ({ ...acc, [row.key]: row.value }),
    {} as Record<string, string>
  );

  const content = parseThankYouConfig(settingsMap, locale);

  let statusBanner: string | null = null;
  if (params.confirmed === '1') {
    statusBanner =
      locale === 'de'
        ? 'Ihre E-Mail-Adresse wurde bestätigt. Ihr Willkommensgeschenk wurde ebenfalls per E-Mail an Sie versendet!'
        : 'Votre adresse e-mail est confirmée. Votre cadeau de bienvenue vient également de vous être envoyé par e-mail !';
  } else if (params.already_subscribed === '1') {
    statusBanner =
      locale === 'de'
        ? 'Ihre E-Mail-Adresse ist bereits bestätigt und für unseren Newsletter angemeldet.'
        : 'Votre adresse e-mail est déjà confirmée et inscrite à notre newsletter.';
  } else if (params.pending === '1') {
    statusBanner =
      locale === 'de'
        ? 'Bitte prüfen Sie Ihr Postfach und klicken Sie auf den Bestätigungslink, um Ihre Anmeldung abzuschliessen.'
        : 'Veuillez consulter votre boîte de réception et cliquer sur le lien de confirmation pour valider votre inscription.';
  }

  return (
    <div className="bg-white py-10 sm:py-16 px-4">
      <ThankYouCard
        content={content}
        locale={locale}
        statusBanner={statusBanner}
      />
    </div>
  );
}
