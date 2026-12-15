export const THANK_YOU_SETTING_KEYS = {
  fr: 'THANK_YOU_CONFIG_FR',
  de: 'THANK_YOU_CONFIG_DE',
} as const;

export interface ThankYouContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  introHeading: string;
  introBody: string;
  giftEyebrow: string;
  giftTitle: string;
  giftSubtitle: string;
  discountLabel: string;
  couponCode: string;
  couponHelper: string;
  ctaText: string;
  ctaLink: string;
  closingHeading: string;
  closingBody: string;
  signOff: string;
  teamName: string;
  accentColor: string;
  cardBgColor: string;
}

export const DEFAULT_THANK_YOU_CONFIG: Record<'fr' | 'de', ThankYouContent> = {
  fr: {
    eyebrow: 'BIENVENUE CHEZ WÄLTI SHOP',
    title: 'Merci pour votre inscription !',
    subtitle: 'Votre inscription à notre newsletter a bien été enregistrée.',
    introHeading: 'La technologie suisse et l’excellence high-tech à votre service.',
    introBody:
      'Profitez d’offres exclusives, de conseils d’experts et des dernières nouveautés en smartphones, smartwatches, ordinateurs portables et tablettes.',
    giftEyebrow: 'UN CADEAU SPÉCIAL POUR VOUS',
    giftTitle: 'Votre avantage de bienvenue exclusif !',
    giftSubtitle:
      'Pour vous remercier de votre confiance, bénéficiez d’une remise immédiate sur votre prochaine commande.',
    discountLabel: '30 CHF DE RÉDUCTION',
    couponCode: 'SUB8839NP',
    couponHelper: 'Saisissez simplement ce code lors du paiement de votre commande.',
    ctaText: 'DÉCOUVRIR NOS PRODUITS',
    ctaLink: '/shop',
    closingHeading: 'Qualité certifiée. Service premium. Livraison rapide.',
    closingBody:
      'Merci de faire partie de notre communauté. Notre équipe reste à votre écoute pour toute question concernant nos produits et services !',
    signOff: 'Avec nos meilleures salutations',
    teamName: 'Votre équipe WÄLTI SHOP',
    accentColor: '#e11d48',
    cardBgColor: '#faf7f4',
  },
  de: {
    eyebrow: 'WILLKOMMEN BEI WÄLTI SHOP',
    title: 'Vielen Dank für Ihre Anmeldung!',
    subtitle: 'Ihre Anmeldung zu unserem Newsletter wurde erfolgreich abgeschlossen.',
    introHeading: 'Schweizer Qualität und modernste Technik für Ihren Alltag.',
    introBody:
      'Freuen Sie sich auf exklusive Angebote, wertvolle Expertentipps sowie die neuesten Smartphones, Smartwatches, Notebooks und Tablets.',
    giftEyebrow: 'EIN BESONDERES GESCHENK FÜR SIE',
    giftTitle: 'Ihr persönlicher Willkommensrabatt!',
    giftSubtitle:
      'Als Dankeschön für Ihr Vertrauen erhalten Sie einen exklusiven Rabatt auf Ihre nächste Bestellung.',
    discountLabel: '30 CHF RABATT',
    couponCode: 'SUB8839NP',
    couponHelper: 'Lösen Sie diesen Code einfach beim Checkout Ihrer Bestellung ein.',
    ctaText: 'PRODUKTE JETZT ENTDECKEN',
    ctaLink: '/shop',
    closingHeading: 'Geprüfte Technik. Erstklassiger Service. Schnelle Lieferung.',
    closingBody:
      'Vielen Dank, dass Sie Teil unserer Community sind. Bei allen Fragen rund um unsere Produkte sind wir jederzeit gerne für Sie da!',
    signOff: 'Herzliche Grüsse',
    teamName: 'Ihr Team von WÄLTI SHOP',
    accentColor: '#e11d48',
    cardBgColor: '#faf7f4',
  },
};

export function parseThankYouConfig(
  settingsMap: Record<string, string | undefined>,
  locale: string
): ThankYouContent {
  const lang: 'fr' | 'de' = locale === 'de' ? 'de' : 'fr';
  const defaults = DEFAULT_THANK_YOU_CONFIG[lang];
  const raw = settingsMap[THANK_YOU_SETTING_KEYS[lang]];
  if (!raw) return { ...defaults };

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...defaults };
    return {
      eyebrow: typeof parsed.eyebrow === 'string' && parsed.eyebrow.trim() ? parsed.eyebrow : defaults.eyebrow,
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : defaults.title,
      subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : defaults.subtitle,
      introHeading: typeof parsed.introHeading === 'string' ? parsed.introHeading : defaults.introHeading,
      introBody: typeof parsed.introBody === 'string' ? parsed.introBody : defaults.introBody,
      giftEyebrow: typeof parsed.giftEyebrow === 'string' ? parsed.giftEyebrow : defaults.giftEyebrow,
      giftTitle: typeof parsed.giftTitle === 'string' ? parsed.giftTitle : defaults.giftTitle,
      giftSubtitle: typeof parsed.giftSubtitle === 'string' ? parsed.giftSubtitle : defaults.giftSubtitle,
      discountLabel: typeof parsed.discountLabel === 'string' ? parsed.discountLabel : defaults.discountLabel,
      couponCode: typeof parsed.couponCode === 'string' && parsed.couponCode.trim() ? parsed.couponCode.trim().toUpperCase() : defaults.couponCode,
      couponHelper: typeof parsed.couponHelper === 'string' ? parsed.couponHelper : defaults.couponHelper,
      ctaText: typeof parsed.ctaText === 'string' ? parsed.ctaText : defaults.ctaText,
      ctaLink: typeof parsed.ctaLink === 'string' && parsed.ctaLink.trim() ? parsed.ctaLink.trim() : defaults.ctaLink,
      closingHeading: typeof parsed.closingHeading === 'string' ? parsed.closingHeading : defaults.closingHeading,
      closingBody: typeof parsed.closingBody === 'string' ? parsed.closingBody : defaults.closingBody,
      signOff: typeof parsed.signOff === 'string' ? parsed.signOff : defaults.signOff,
      teamName: typeof parsed.teamName === 'string' ? parsed.teamName : defaults.teamName,
      accentColor: typeof parsed.accentColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(parsed.accentColor.trim()) ? parsed.accentColor.trim() : defaults.accentColor,
      cardBgColor: typeof parsed.cardBgColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(parsed.cardBgColor.trim()) ? parsed.cardBgColor.trim() : defaults.cardBgColor,
    };
  } catch {
    return { ...defaults };
  }
}
