export const BANK_TRANSFER_SETTING_KEYS = {
  fr: 'BANK_TRANSFER_CONFIG_FR',
  de: 'BANK_TRANSFER_CONFIG_DE',
} as const;

export interface BankTransferField {
  id: string;
  label: string;
  value: string;
  monospace?: boolean;
}

export interface BankTransferConfig {
  enabledInEmail: boolean;
  checkoutMessage: string;
  title: string;
  introText: string;
  fields: BankTransferField[];
  footerNote: string;
}

export const DEFAULT_BANK_TRANSFER_CONFIG: Record<'fr' | 'de', BankTransferConfig> = {
  fr: {
    enabledInEmail: true,
    checkoutMessage:
      'Effectuez votre paiement directement sur notre compte bancaire. Veuillez utiliser votre numéro de commande comme référence de paiement. Votre commande sera expédiée dès réception des fonds.',
    title: 'Coordonnées pour le virement bancaire',
    introText:
      'Veuillez effectuer le virement du montant total sur le compte ci-dessous en indiquant impérativement le numéro de commande #{orderId} comme référence.',
    fields: [
      { id: 'account_holder', label: 'Titulaire du compte', value: '', monospace: false },
      { id: 'iban', label: 'IBAN', value: '', monospace: true },
      { id: 'bic', label: 'BIC / SWIFT', value: '', monospace: true },
      { id: 'bank', label: 'Banque', value: '', monospace: false },
    ],
    footerNote:
      "Dès réception de votre virement, votre commande sera préparée et expédiée rapidement. Vous pouvez également nous transmettre l'avis de virement à {email}.",
  },
  de: {
    enabledInEmail: true,
    checkoutMessage:
      'Überweisen Sie den Betrag direkt auf unser Bankkonto. Bitte geben Sie Ihre Bestellnummer als Verwendungszweck an. Ihre Bestellung wird nach Zahlungseingang versandt.',
    title: 'Bankverbindung für Ihre Überweisung',
    introText:
      'Bitte überweisen Sie den Gesamtbetrag auf das untenstehende Konto und geben Sie unbedingt die Bestellnummer #{orderId} als Verwendungszweck an.',
    fields: [
      { id: 'account_holder', label: 'Kontoinhaber', value: '', monospace: false },
      { id: 'iban', label: 'IBAN', value: '', monospace: true },
      { id: 'bic', label: 'BIC / SWIFT', value: '', monospace: true },
      { id: 'bank', label: 'Bank', value: '', monospace: false },
    ],
    footerNote:
      'Sobald die Zahlung eingangen ist, wird Ihre Bestellung umgehend vorbereitet und versandt. Sie können uns den Zahlungsbeleg auch direkt an {email} senden.',
  },
};

function cloneDefaults(lang: 'fr' | 'de'): BankTransferConfig {
  const base = DEFAULT_BANK_TRANSFER_CONFIG[lang];
  return {
    ...base,
    fields: base.fields.map((f) => ({ ...f })),
  };
}

export function parseBankTransferConfig(
  settingsMap: Record<string, string | undefined>,
  locale: string
): BankTransferConfig {
  const lang: 'fr' | 'de' = locale === 'de' ? 'de' : 'fr';
  const defaults = cloneDefaults(lang);
  const raw = settingsMap[BANK_TRANSFER_SETTING_KEYS[lang]];

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const fields: BankTransferField[] = Array.isArray(parsed.fields)
          ? parsed.fields
              .filter((f: any) => f && typeof f === 'object')
              .map((f: any, idx: number) => ({
                id:
                  typeof f.id === 'string' && f.id.trim()
                    ? f.id.trim()
                    : `field_${idx + 1}`,
                label: typeof f.label === 'string' ? f.label : '',
                value: typeof f.value === 'string' ? f.value : '',
                monospace: Boolean(f.monospace),
              }))
          : defaults.fields;

        return {
          enabledInEmail:
            typeof parsed.enabledInEmail === 'boolean'
              ? parsed.enabledInEmail
              : defaults.enabledInEmail,
          checkoutMessage:
            typeof parsed.checkoutMessage === 'string'
              ? parsed.checkoutMessage
              : defaults.checkoutMessage,
          title:
            typeof parsed.title === 'string' && parsed.title.trim()
              ? parsed.title
              : defaults.title,
          introText:
            typeof parsed.introText === 'string'
              ? parsed.introText
              : defaults.introText,
          fields,
          footerNote:
            typeof parsed.footerNote === 'string'
              ? parsed.footerNote
              : defaults.footerNote,
        };
      }
    } catch {
      // Fall back to legacy settings merge
    }
  }

  // Legacy migration fallback
  const legacyValues: Record<string, string> = {
    account_holder: settingsMap.BANK_TRANSFER_ACCOUNT_HOLDER || '',
    iban: settingsMap.BANK_TRANSFER_IBAN || '',
    bic: settingsMap.BANK_TRANSFER_BIC || '',
    bank: settingsMap.BANK_TRANSFER_BANK_NAME || '',
  };

  defaults.fields = defaults.fields.map((f) => ({
    ...f,
    value: legacyValues[f.id] ?? f.value,
  }));

  if (lang === 'fr' && settingsMap.BANK_TRANSFER_CHECKOUT_MESSAGE?.trim()) {
    defaults.checkoutMessage = settingsMap.BANK_TRANSFER_CHECKOUT_MESSAGE.trim();
  }

  return defaults;
}

export function formatBankTransferPlainText(
  text: string,
  vars: { orderId: string; email: string }
): string {
  if (!text) return '';
  return text
    .replace(/#\{orderId\}/g, `#${vars.orderId}`)
    .replace(/\{orderId\}/g, vars.orderId)
    .replace(/\{email\}/g, vars.email);
}
