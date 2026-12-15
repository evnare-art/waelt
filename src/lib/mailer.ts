import nodemailer from 'nodemailer';
import prisma from '@/lib/prisma';
import {
  formatPriceNumber,
  defaultCurrencyOptions,
  type CurrencyOptions,
} from '@/lib/formatPrice';
import {
  normalizeCurrency,
  resolveChfToEurRate,
  convertFromChf,
  getCurrencyOptionsFor,
  type SupportedCurrency,
} from '@/lib/currency';
import { normalizeLocale, type AppLocale } from '@/lib/i18nRouting';
import {
  THANK_YOU_SETTING_KEYS,
  parseThankYouConfig,
} from '@/lib/thankYouConfig';
import {
  BANK_TRANSFER_SETTING_KEYS,
  parseBankTransferConfig,
  formatBankTransferPlainText,
} from '@/lib/bankTransferConfig';
import { SITE_URL } from '@/lib/site';

export const DEFAULT_ADMIN_EMAIL = 'info@waeltishop.com';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function parseOrderMetadata(order: any): Record<string, any> {
  if (!order?.destinationAddress) return {};
  try {
    return typeof order.destinationAddress === 'string'
      ? JSON.parse(order.destinationAddress)
      : order.destinationAddress;
  } catch {
    return {};
  }
}

function resolveOrderLocale(order: any, explicitLocale?: string): AppLocale {
  if (explicitLocale) return normalizeLocale(explicitLocale);
  const metadata = parseOrderMetadata(order);
  return normalizeLocale(metadata?.locale);
}

function extractProductImage(item: any): string {
  const raw = item?.product?.images;
  let imageUrl = '';
  if (Array.isArray(raw) && raw.length > 0) {
    imageUrl = typeof raw[0] === 'string' ? raw[0] : raw[0]?.url || '';
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        imageUrl = typeof parsed[0] === 'string' ? parsed[0] : parsed[0]?.url || '';
      }
    } catch {
      imageUrl = '';
    }
  }
  return imageUrl && /^https?:\/\//i.test(imageUrl) ? escapeHtml(imageUrl) : '';
}

function formatDateLocalized(date: Date, locale: AppLocale): string {
  return new Intl.DateTimeFormat(locale === 'de' ? 'de-CH' : 'fr-CH', {
    dateStyle: 'long',
    timeZone: 'Europe/Zurich',
  }).format(date);
}

function formatDateTimeAdmin(date: Date): string {
  return new Intl.DateTimeFormat('fr-CH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Zurich',
  }).format(date);
}

function formatPaymentMethod(method: string, locale: AppLocale): string {
  const m = String(method || '').toUpperCase();
  if (locale === 'de') {
    switch (m) {
      case 'BANK_TRANSFER':
        return 'Banküberweisung';
      case 'STRIPE':
        return 'Kredit- / Debitkarte';
      case 'PAYPAL':
        return 'PayPal';
      default:
        return method || 'N/A';
    }
  }
  switch (m) {
    case 'BANK_TRANSFER':
      return 'Virement bancaire';
    case 'STRIPE':
      return 'Carte bancaire';
    case 'PAYPAL':
      return 'PayPal';
    default:
      return method || 'N/A';
  }
}

function renderLogoHtml(logo: string, storeName: string, compact = false): string {
  const safeUrl = logo && /^https?:\/\//i.test(logo) ? escapeHtml(logo) : 'https://waeltishop.com/logo.png';
  const height = compact ? 40 : 48;
  return `<div style="text-align: left; margin-bottom: ${compact ? 20 : 25}px;"><img src="${safeUrl}" alt="${escapeHtml(storeName)}" style="max-height: ${height}px; width: auto; object-fit: contain;" /></div>`;
}

function formatShippingMethodLabel(
  rawName: string | undefined,
  shippingCost: number,
  locale: AppLocale
): string {
  if (!shippingCost || shippingCost <= 0 || !rawName) {
    return '';
  }
  const clean = rawName.trim();
  const lower = clean.toLowerCase();
  let localized = clean;
  if (locale === 'de') {
    if (lower.includes('express')) localized = 'Expressversand';
    else if (lower.includes('standard')) localized = 'Standardversand';
    else if (lower.includes('gratuit') || lower.includes('free')) localized = 'Kostenloser Versand';
  } else {
    if (lower.includes('express')) localized = 'Livraison express';
    else if (lower.includes('standard')) localized = 'Livraison standard';
    else if (lower.includes('kostenlos') || lower.includes('free')) localized = 'Livraison gratuite';
  }
  return ` (${escapeHtml(localized)})`;
}

export async function getAdminNotificationEmail(): Promise<string> {
  try {
    const rows = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            'CONTACT_RECEIVER_EMAIL',
            'CONTACT_FORM_RECIPIENT',
            'FOOTER_SUPPORT_EMAIL',
          ],
        },
      },
    });
    const map = rows.reduce(
      (acc, r) => ({ ...acc, [r.key]: r.value?.trim() }),
      {} as Record<string, string | undefined>
    );
    const candidates = [
      map.CONTACT_RECEIVER_EMAIL,
      map.CONTACT_FORM_RECIPIENT,
      map.FOOTER_SUPPORT_EMAIL,
      DEFAULT_ADMIN_EMAIL,
    ];
    for (const candidate of candidates) {
      if (candidate && EMAIL_REGEX.test(candidate)) {
        return candidate;
      }
    }
  } catch (err) {
    console.warn('[mailer] Failed to load admin email from DB:', err);
  }
  return DEFAULT_ADMIN_EMAIL;
}

async function getStoreMailContext() {
  const settingsDb = await prisma.setting.findMany({
    where: {
      key: {
        in: [
          'SMTP_HOST',
          'SMTP_PORT',
          'SMTP_USER',
          'SMTP_PASS',
          'SMTP_FROM',
          'HEADER_LOGO_IMAGE',
          'STYLE2_LOGO',
          'STORE_NAME',
          'NEXT_PUBLIC_STORE_NAME',
          'CONTACT_ADDRESS',
          'FOOTER_ADDRESS_1',
          'CONTACT_EMAIL_DISPLAY',
          'FOOTER_SUPPORT_EMAIL',
          'CONTACT_RECEIVER_EMAIL',
          'CONTACT_FORM_RECIPIENT',
          'currency',
          'CHF_TO_EUR_RATE',
          'currencySymbol',
          'currencyPosition',
          'thousandSeparator',
          'decimalSeparator',
          THANK_YOU_SETTING_KEYS.fr,
          THANK_YOU_SETTING_KEYS.de,
        ],
      },
    },
  });

  const settings = settingsDb.reduce(
    (acc, s) => ({ ...acc, [s.key]: s.value }),
    {} as Record<string, string>
  );

  const storeName =
    settings.STORE_NAME ||
    settings.NEXT_PUBLIC_STORE_NAME ||
    process.env.NEXT_PUBLIC_STORE_NAME ||
    'WÄLTI SHOP';
  const storeEmail =
    settings.CONTACT_EMAIL_DISPLAY ||
    settings.FOOTER_SUPPORT_EMAIL ||
    DEFAULT_ADMIN_EMAIL;
  const storeAddress =
    settings.CONTACT_ADDRESS ||
    settings.FOOTER_ADDRESS_1 ||
    'Steinstrasse 52, 8106 Adlikon b. Regensdorf';
  const logo = settings.HEADER_LOGO_IMAGE || settings.STYLE2_LOGO || 'https://waeltishop.com/logo.png';
  const baseCurrency = normalizeCurrency(settings.currency || 'CHF');
  const defaultRate = resolveChfToEurRate(settings.CHF_TO_EUR_RATE);
  const currencyOptions: CurrencyOptions = {
    currencySymbol: settings.currencySymbol || defaultCurrencyOptions.currencySymbol,
    currencyPosition:
      (settings.currencyPosition as CurrencyOptions['currencyPosition']) ||
      defaultCurrencyOptions.currencyPosition,
    thousandSeparator:
      settings.thousandSeparator !== undefined
        ? settings.thousandSeparator
        : defaultCurrencyOptions.thousandSeparator,
    decimalSeparator:
      settings.decimalSeparator || defaultCurrencyOptions.decimalSeparator,
  };

  return {
    settings,
    storeName,
    storeEmail,
    storeAddress,
    logo,
    baseCurrency,
    defaultRate,
    currencyOptions,
  };
}

async function getTransporter() {
  const ctx = await getStoreMailContext();
  const { settings, storeName } = ctx;

  if (!settings.SMTP_HOST || !settings.SMTP_USER || !settings.SMTP_PASS) {
    throw new Error('Configuration SMTP manquante dans la base de données.');
  }

  const transporter = nodemailer.createTransport({
    host: settings.SMTP_HOST,
    port: parseInt(settings.SMTP_PORT || '587', 10),
    secure: settings.SMTP_PORT === '465',
    auth: {
      user: settings.SMTP_USER,
      pass: settings.SMTP_PASS,
    },
  });

  const from =
    settings.SMTP_FROM || `"${storeName}" <${DEFAULT_ADMIN_EMAIL}>`;

  return {
    transporter,
    from,
    ...ctx,
  };
}

function makeOrderMoneyFormatter(
  metadata: Record<string, any>,
  ctx: Awaited<ReturnType<typeof getStoreMailContext>>
) {
  const orderCurrency: SupportedCurrency = normalizeCurrency(
    metadata?.displayCurrency || ctx.baseCurrency
  );
  const rate = resolveChfToEurRate(metadata?.exchangeRate ?? ctx.defaultRate);
  const options = getCurrencyOptionsFor(orderCurrency, ctx.currencyOptions);
  return (amountChf: number) =>
    formatPriceNumber(convertFromChf(Number(amountChf) || 0, orderCurrency, rate), options);
}

// General email sender
export async function sendEmail({
  to,
  subject,
  html,
  attachments,
  replyTo,
}: {
  to: string;
  subject: string;
  html: string;
  attachments?: any[];
  replyTo?: string;
}) {
  try {
    const { transporter, from } = await getTransporter();

    const info = await transporter.sendMail({
      from,
      to,
      replyTo,
      subject,
      html,
      attachments,
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Erreur lors de l’envoi de l’e-mail :', error);
    return { success: false, error };
  }
}

function renderOrderAddressesHtml(
  metadata: Record<string, any>,
  fallbackName: string,
  locale: AppLocale,
  includeEmail = true
) {
  const b = metadata?.billing || {};
  const s = metadata?.shipping || b;
  const defaultCustomer = locale === 'de' ? 'Kunde' : 'Client';

  const billingName = escapeHtml(
    `${b.firstName || ''} ${b.lastName || ''}`.trim() || fallbackName || defaultCustomer
  );
  const shippingName =
    escapeHtml(`${s.firstName || ''} ${s.lastName || ''}`.trim()) || billingName;

  const billingAddressHtml = [
    escapeHtml(b.address1 || ''),
    `${escapeHtml(b.postalCode || '')} ${escapeHtml(b.city || '')}`.trim() +
      (b.country ? `, ${escapeHtml(b.country)}` : ''),
  ]
    .filter(Boolean)
    .join('<br/>');

  const shippingAddressHtml = [
    escapeHtml(s.address1 || ''),
    `${escapeHtml(s.postalCode || '')} ${escapeHtml(s.city || '')}`.trim() +
      (s.country ? `, ${escapeHtml(s.country)}` : ''),
  ]
    .filter(Boolean)
    .join('<br/>');

  const telLabel = locale === 'de' ? 'Tel.' : 'Tél.';
  const billingTitle = locale === 'de' ? 'Rechnungsadresse' : 'Adresse de facturation';
  const shippingTitle = locale === 'de' ? 'Lieferadresse' : 'Adresse de livraison';

  return `
    <div style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; margin-top: 28px; padding-top: 20px; padding-bottom: 20px;">
      <table style="width: 100%; font-size: 12px; color: #334155; line-height: 1.5;">
        <tr>
          <td style="vertical-align: top; width: 50%; padding-right: 10px;">
            <strong style="font-size: 13px; color: #0f172a;">${billingTitle}</strong><br/>
            <div style="margin-top: 8px; color: #475569;">
              ${billingName}<br/>
              ${billingAddressHtml}<br/>
              ${b.phone ? `<span style="color: #e11d48;">${telLabel} : ${escapeHtml(b.phone)}</span><br/>` : ''}
              ${includeEmail && b.email ? `<a href="mailto:${escapeHtml(b.email)}" style="color: #2563eb; text-decoration: underline;">${escapeHtml(b.email)}</a>` : ''}
            </div>
          </td>
          <td style="vertical-align: top; width: 50%; padding-left: 10px;">
            <strong style="font-size: 13px; color: #0f172a;">${shippingTitle}</strong><br/>
            <div style="margin-top: 8px; color: #475569;">
              ${shippingName}<br/>
              ${shippingAddressHtml}<br/>
              ${s.phone ? `<span style="color: #e11d48;">${telLabel} : ${escapeHtml(s.phone)}</span>` : ''}
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

function renderOrderItemsRowsHtml(
  items: any[],
  formatMoney: (amount: number) => string,
  defaultTitle: string
) {
  return (items || [])
    .map((item: any) => {
      const safeImageUrl = extractProductImage(item);
      const imgTag = safeImageUrl
        ? `<img src="${safeImageUrl}" alt="${escapeHtml(item.product?.title || defaultTitle)}" style="width: 52px; height: 52px; object-fit: contain; border-radius: 6px; border: 1px solid #eee; margin-right: 12px;" />`
        : '';
      const sku =
        item.product?.gtin || item.product?.sku
          ? `<span style="font-size: 11px; color: #64748b;">Réf. #${escapeHtml(item.product.gtin || item.product.sku)}</span>`
          : '';

      return `
        <tr style="border-bottom: 1px dashed #e5e7eb;">
          <td style="padding: 12px 0;">
            <table style="width: 100%; border: none;">
              <tr>
                ${imgTag ? `<td style="width: 64px; vertical-align: middle;">${imgTag}</td>` : ''}
                <td style="vertical-align: middle;">
                  <strong style="font-size: 13px; color: #1e293b;">${escapeHtml(item.product?.title || defaultTitle)}</strong><br/>
                  ${sku}
                </td>
              </tr>
            </table>
          </td>
          <td style="padding: 12px 0; text-align: center; vertical-align: middle; color: #64748b; font-size: 13px;">×${item.quantity}</td>
          <td style="padding: 12px 0; text-align: right; vertical-align: middle; color: #1e293b; font-weight: 600; font-size: 13px;">${formatMoney(item.price)}</td>
        </tr>
      `;
    })
    .join('');
}

// 1. Client Order Confirmation (with localized PDF invoice attached)
export async function sendClientOrderConfirmation(
  order: any,
  userEmail: string,
  userName: string,
  explicitLocale?: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const locale = resolveOrderLocale(order, explicitLocale);
    const metadata = parseOrderMetadata(order);
    const formatMoney = makeOrderMoneyFormatter(metadata, ctx);
    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);

    const subTotal =
      metadata?.subTotal ??
      order.orderItems?.reduce(
        (sum: number, item: any) => sum + item.price * item.quantity,
        0
      ) ??
      order.total;

    const freeLabel = locale === 'de' ? 'Kostenlos' : 'Gratuit';
    const shippingCostValue = Number(metadata?.shippingCost) || 0;
    const shippingCostStr =
      shippingCostValue === 0 ? freeLabel : formatMoney(shippingCostValue);
    const shippingMethod = formatShippingMethodLabel(
      metadata?.shippingMethodName,
      shippingCostValue,
      locale
    );
    const discountAmount = Number(metadata?.discount) || 0;

    const paymentMethodStr = formatPaymentMethod(order.paymentMethod, locale);
    const orderId = String(order.id || '').slice(-6).toUpperCase();
    const customerDisplay = escapeHtml(
      userName || (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );
    const dateStr = formatDateLocalized(new Date(order.createdAt || Date.now()), locale);

    const itemsHtml = renderOrderItemsRowsHtml(
      order.orderItems || [],
      formatMoney,
      locale === 'de' ? 'Artikel' : 'Article'
    );

    let bankDetailsHtml = '';
    if (order.paymentMethod === 'BANK_TRANSFER') {
      const bankRows = await prisma.setting.findMany({
        where: {
          key: {
            in: [
              BANK_TRANSFER_SETTING_KEYS.fr,
              BANK_TRANSFER_SETTING_KEYS.de,
              'BANK_TRANSFER_ACCOUNT_HOLDER',
              'BANK_TRANSFER_IBAN',
              'BANK_TRANSFER_BIC',
              'BANK_TRANSFER_BANK_NAME',
              'BANK_TRANSFER_CHECKOUT_MESSAGE',
            ],
          },
        },
      });
      const bankMap = bankRows.reduce(
        (acc, r) => ({ ...acc, [r.key]: r.value }),
        {} as Record<string, string>
      );

      const bankConfig = parseBankTransferConfig(bankMap, locale);

      const renderRichBankHtml = (rawText: string) => {
        if (!rawText) return '';
        const safeEmail = escapeHtml(ctx.storeEmail);
        return escapeHtml(rawText)
          .replace(/#\{orderId\}/g, `<strong>#${orderId}</strong>`)
          .replace(/\{orderId\}/g, `<strong>${orderId}</strong>`)
          .replace(
            /\{email\}/g,
            `<a href="mailto:${safeEmail}" style="color: #be123c; text-decoration: underline;">${safeEmail}</a>`
          )
          .replace(/\n/g, '<br/>');
      };

      const visibleFields = bankConfig.fields.filter(
        (f) => f.label.trim() && f.value.trim()
      );

      if (bankConfig.enabledInEmail) {
        const rowsHtml = visibleFields
          .map((field) => {
            const valHtml = escapeHtml(
              formatBankTransferPlainText(field.value, {
                orderId,
                email: ctx.storeEmail,
              })
            );
            const valueStyle = field.monospace
              ? 'letter-spacing: 1px; font-family: monospace;'
              : '';
            return `<tr><td style="width: 160px; color: #881337; vertical-align: top; padding: 3px 8px 3px 0;">${escapeHtml(field.label)} :</td><td style="padding: 3px 0;"><strong style="${valueStyle}">${valHtml}</strong></td></tr>`;
          })
          .join('');

        bankDetailsHtml = `
        <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 8px; padding: 20px; margin: 24px 0;">
          ${bankConfig.title ? `<h4 style="margin-top: 0; margin-bottom: 10px; color: #be123c; font-size: 15px; font-weight: bold;">💳 ${escapeHtml(bankConfig.title)}</h4>` : ''}
          ${bankConfig.introText ? `<p style="font-size: 13px; color: #334155; margin-bottom: 12px; line-height: 1.5;">${renderRichBankHtml(bankConfig.introText)}</p>` : ''}
          ${rowsHtml ? `<table style="width: 100%; font-size: 13px; color: #1e293b; line-height: 1.6; margin-bottom: 10px;">${rowsHtml}</table>` : ''}
          ${bankConfig.footerNote ? `<p style="font-size: 12px; color: #9f1239; margin-top: 10px; margin-bottom: 0; line-height: 1.5;">${renderRichBankHtml(bankConfig.footerNote)}</p>` : ''}
        </div>`;
      }
    }

    const addressesHtml = renderOrderAddressesHtml(metadata, userName, locale, true);

    const copy =
      locale === 'de'
        ? {
            heading: `Vielen Dank für Ihre Bestellung, ${customerDisplay}!`,
            intro: `Wir bestätigen den Eingang Ihrer Bestellung <strong>#${orderId}</strong> vom ${dateStr}. Ihre offizielle Rechnung finden Sie als PDF im Anhang dieser E-Mail.`,
            summaryTitle: `Bestellübersicht #${orderId}`,
            colItem: 'Artikel',
            colQty: 'Menge',
            colPrice: 'Preis',
            subtotal: 'Zwischensumme:',
            discount: 'Rabatt:',
            shipping: `Versandkosten: ${shippingMethod}`,
            total: 'Gesamtbetrag:',
            payment: 'Zahlungsart:',
            closing1: 'Nochmals vielen Dank für Ihr Vertrauen in unser Team!',
            closing2: `Bei Fragen zu Ihrer Bestellung oder Lieferung erreichen Sie uns jederzeit unter <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a>.`,
            subject: `Bestellbestätigung #${orderId} - ${ctx.storeName}`,
            pdfFilename: `rechnung-${orderId}.pdf`,
          }
        : {
            heading: `Merci pour votre commande, ${customerDisplay} !`,
            intro: `Nous avons le plaisir de vous confirmer la réception de votre commande <strong>#${orderId}</strong> passée le ${dateStr}. Votre facture officielle au format PDF est jointe à cet e-mail.`,
            summaryTitle: `Récapitulatif de la commande #${orderId}`,
            colItem: 'Article',
            colQty: 'Qté',
            colPrice: 'Prix',
            subtotal: 'Sous-total :',
            discount: 'Remise :',
            shipping: `Livraison : ${shippingMethod}`,
            total: 'Total :',
            payment: 'Mode de paiement :',
            closing1: 'Merci encore pour votre confiance !',
            closing2: `Si vous avez besoin d'aide ou avez des questions concernant votre livraison, contactez-nous à <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a>.`,
            subject: `Confirmation de commande #${orderId} - ${ctx.storeName}`,
            pdfFilename: `facture-${orderId}.pdf`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 10px;">
          ${copy.heading}
        </h1>
        <p style="font-size: 14px; color: #475569; margin-top: 0;">
          ${copy.intro}
        </p>

        <h3 style="font-size: 15px; font-weight: bold; margin-top: 28px; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          ${copy.summaryTitle}
        </h3>

        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead style="text-align: left; border-bottom: 1px solid #e2e8f0;">
            <tr>
              <th style="padding-bottom: 10px; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colItem}</th>
              <th style="padding-bottom: 10px; text-align: center; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colQty}</th>
              <th style="padding-bottom: 10px; text-align: right; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colPrice}</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="margin-top: 20px; background-color: #f8fafc; border-radius: 6px; padding: 15px;">
          <table style="width: 100%; font-size: 13px; color: #475569; line-height: 2;">
            <tr>
              <td>${copy.subtotal}</td>
              <td style="text-align: right; color: #0f172a;">${formatMoney(subTotal)}</td>
            </tr>
            ${discountAmount > 0 ? `
            <tr>
              <td>${copy.discount}</td>
              <td style="text-align: right; color: #16a34a;">-${formatMoney(discountAmount)}</td>
            </tr>` : ''}
            <tr>
              <td>${copy.shipping}</td>
              <td style="text-align: right; color: #0f172a;">${shippingCostStr}</td>
            </tr>
            <tr style="color: #e11d48; font-size: 16px; border-top: 1px solid #e2e8f0;">
              <td><strong>${copy.total}</strong></td>
              <td style="text-align: right;"><strong>${formatMoney(order.total)}</strong></td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #64748b;">${copy.payment}</td>
              <td style="text-align: right; font-size: 12px; color: #0f172a;">${escapeHtml(paymentMethodStr)}</td>
            </tr>
          </table>
        </div>

        ${bankDetailsHtml}
        ${addressesHtml}

        <div style="text-align: center; margin-top: 32px; margin-bottom: 28px; font-size: 13px; color: #475569;">
          <p style="margin-bottom: 8px;">${copy.closing1}</p>
          <p style="margin-top: 0;">${copy.closing2}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8; line-height: 1.5;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}<br/>
          E-mail : ${escapeHtml(ctx.storeEmail)} | <a href="https://waeltishop.com/${locale}" style="color: #94a3b8; text-decoration: none;">waeltishop.com</a>
        </div>
      </div>
    `;

    const { generateInvoicePDF } = await import('./pdfGenerator');
    let pdfAttachment: any = null;
    try {
      const pdfBuffer = await generateInvoicePDF(order, locale);
      pdfAttachment = {
        filename: copy.pdfFilename,
        content: pdfBuffer,
        contentType: 'application/pdf',
      };
    } catch (pdfErr) {
      console.error('Échec de la génération de la facture PDF :', pdfErr);
    }

    return sendEmail({
      to: userEmail,
      subject: copy.subject,
      html,
      attachments: pdfAttachment ? [pdfAttachment] : [],
    });
  } catch (e) {
    console.error(e);
  }
}

// 2. Admin New Order Notification (always in French to info@waeltishop.com)
export async function sendAdminOrderNotification(
  order: any,
  adminEmail: string,
  customerDetails: any
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);
    const metadata = parseOrderMetadata(order);
    const formatMoney = makeOrderMoneyFormatter(metadata, ctx);
    const orderLocale = resolveOrderLocale(order);

    const subTotal =
      metadata?.subTotal ??
      order.orderItems?.reduce(
        (sum: number, item: any) => sum + item.price * item.quantity,
        0
      ) ??
      order.total;
    const shippingCostValue = Number(metadata?.shippingCost) || 0;
    const shippingCostStr =
      shippingCostValue === 0 ? 'Gratuit' : formatMoney(shippingCostValue);
    const shippingMethod = formatShippingMethodLabel(
      metadata?.shippingMethodName,
      shippingCostValue,
      'fr'
    );

    const b = metadata?.billing || {};
    const billingName = escapeHtml(
      `${b.firstName || ''} ${b.lastName || ''}`.trim() ||
        customerDetails?.name ||
        'Client'
    );
    const paymentMethodStr = formatPaymentMethod(order.paymentMethod, 'fr');
    const orderId = String(order.id || '').slice(-6).toUpperCase();
    const itemsHtml = renderOrderItemsRowsHtml(
      order.orderItems || [],
      formatMoney,
      'Article'
    );
    const addressesHtml = renderOrderAddressesHtml(
      metadata,
      customerDetails?.name || '',
      'fr',
      true
    );

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 10px;">
          🎉 Nouvelle commande reçue : N° ${orderId}
        </h1>
        <p style="font-size: 14px; color: #475569;">
          Vous avez reçu une nouvelle commande de <strong>${billingName}</strong> le ${formatDateLocalized(new Date(order.createdAt || Date.now()), 'fr')}
          (langue client : <strong>${orderLocale.toUpperCase()}</strong>).
        </p>

        <h3 style="font-size: 15px; font-weight: bold; margin-top: 26px; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          Récapitulatif de la commande #${orderId}
        </h3>

        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead style="text-align: left; border-bottom: 1px solid #e2e8f0;">
            <tr>
              <th style="padding-bottom: 10px; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">Article</th>
              <th style="padding-bottom: 10px; text-align: center; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">Qté</th>
              <th style="padding-bottom: 10px; text-align: right; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">Prix</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="margin-top: 20px; background-color: #f8fafc; border-radius: 6px; padding: 15px;">
          <table style="width: 100%; font-size: 13px; color: #475569; line-height: 2;">
            <tr>
              <td>Sous-total :</td>
              <td style="text-align: right; color: #0f172a;">${formatMoney(subTotal)}</td>
            </tr>
            <tr>
              <td>Livraison : ${shippingMethod}</td>
              <td style="text-align: right; color: #0f172a;">${shippingCostStr}</td>
            </tr>
            <tr style="color: #e11d48; font-size: 16px; border-top: 1px solid #e2e8f0;">
              <td><strong>Total de la vente :</strong></td>
              <td style="text-align: right;"><strong>${formatMoney(order.total)}</strong></td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #64748b;">Mode de paiement :</td>
              <td style="text-align: right; font-size: 12px; color: #0f172a; font-weight: bold;">${escapeHtml(paymentMethodStr)}</td>
            </tr>
          </table>
        </div>

        ${addressesHtml}

        <div style="text-align: center; margin-top: 32px; margin-bottom: 20px;">
          <a href="${SITE_URL}/admin/orders/${order.id}" style="background-color: #e11d48; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 13px; display: inline-block;">
            Gérer la commande dans l'admin
          </a>
        </div>
      </div>
    `;

    const customerEmail = customerDetails?.email || b.email || order.user?.email;
    const customerFullName =
      `${b.firstName || ''} ${b.lastName || ''}`.trim() || customerDetails?.name;
    const replyTo = customerEmail
      ? customerFullName
        ? `"${customerFullName}" <${customerEmail}>`
        : customerEmail
      : undefined;

    return sendEmail({
      to: resolvedAdminEmail,
      replyTo,
      subject: `🛒 [Nouvelle commande] #${orderId} - ${formatMoney(order.total)} (${billingName})`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}

// 3. Client Order Status Update (100% FR or DE)
export async function sendOrderStatusUpdate(
  order: any,
  userEmail: string,
  status: string,
  explicitLocale?: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const locale = resolveOrderLocale(order, explicitLocale);
    const metadata = parseOrderMetadata(order);
    const formatMoney = makeOrderMoneyFormatter(metadata, ctx);
    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);

    const orderId = String(order.id || '').slice(-6).toUpperCase();
    const b = metadata?.billing || {};
    const greetingName = escapeHtml(
      `${b.firstName || ''} ${b.lastName || ''}`.trim() ||
        (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );

    let title =
      locale === 'de'
        ? 'Aktualisierung Ihrer Bestellung'
        : 'Mise à jour de votre commande';
    let message =
      locale === 'de'
        ? `Der Status Ihrer Bestellung <strong>#${orderId}</strong> wurde aktualisiert.`
        : `Le statut de votre commande <strong>#${orderId}</strong> a été mis à jour.`;
    let color = '#1e293b';
    let subject =
      locale === 'de'
        ? `Status-Update zu Ihrer Bestellung #${orderId} - ${ctx.storeName}`
        : `Mise à jour de votre commande #${orderId} - ${ctx.storeName}`;

    if (status === 'SHIPPED') {
      title =
        locale === 'de'
          ? 'Ihre Bestellung ist unterwegs! 🚚'
          : 'Votre commande est en route ! 🚚';
      message =
        locale === 'de'
          ? `Wir freuen uns, Ihnen mitteilen zu können, dass Ihre Bestellung <strong>#${orderId}</strong> erfolgreich versandt wurde und sich auf dem Weg zur angegebenen Lieferadresse befindet.`
          : `Nous avons le plaisir de vous informer que votre commande <strong>#${orderId}</strong> a bien été expédiée et est en cours d'acheminement vers votre adresse de livraison.`;
      color = '#16a34a';
      subject =
        locale === 'de'
          ? `Ihre Bestellung #${orderId} wurde versandt! 🚚 - ${ctx.storeName}`
          : `Votre commande #${orderId} a été expédiée ! 🚚 - ${ctx.storeName}`;
    } else if (status === 'CANCELLED') {
      title =
        locale === 'de'
          ? 'Information zu Ihrer Bestellung'
          : 'Information concernant votre commande';
      message =
        locale === 'de'
          ? `Wir informieren Sie, dass Ihre Bestellung <strong>#${orderId}</strong> storniert wurde. Falls bereits eine Zahlung erfolgt ist, wird die Rückerstattung umgehend bearbeitet.`
          : `Nous vous informons que votre commande <strong>#${orderId}</strong> a été annulée. Si un paiement a déjà été effectué, le remboursement correspondant est en cours de traitement.`;
      color = '#dc2626';
      subject =
        locale === 'de'
          ? `Stornierung Ihrer Bestellung #${orderId} - ${ctx.storeName}`
          : `Annulation de votre commande #${orderId} - ${ctx.storeName}`;
    } else if (status === 'DELIVERED') {
      title =
        locale === 'de'
          ? 'Ihre Bestellung wurde zugestellt! 📦'
          : 'Votre commande a été livrée ! 📦';
      message =
        locale === 'de'
          ? `Ihre Bestellung <strong>#${orderId}</strong> wurde als zugestellt markiert. Wir wünschen Ihnen viel Freude mit Ihren neuen Geräten!`
          : `Votre commande <strong>#${orderId}</strong> a bien été livrée. Nous espérons que vos articles vous apporteront entière satisfaction !`;
      color = '#16a34a';
      subject =
        locale === 'de'
          ? `Ihre Bestellung #${orderId} wurde zugestellt! 📦 - ${ctx.storeName}`
          : `Votre commande #${orderId} a été livrée ! 📦 - ${ctx.storeName}`;
    } else if (status === 'PROCESSING') {
      title =
        locale === 'de'
          ? 'Ihre Bestellung wird vorbereitet ⚙️'
          : 'Votre commande est en cours de préparation ⚙️';
      message =
        locale === 'de'
          ? `Ihre Bestellung <strong>#${orderId}</strong> befindet sich derzeit in Bearbeitung und wird sorgfältig für den Versand vorbereitet.`
          : `Votre commande <strong>#${orderId}</strong> est actuellement en cours de préparation par notre équipe.`;
      color = '#e11d48';
      subject =
        locale === 'de'
          ? `Ihre Bestellung #${orderId} wird vorbereitet ⚙️ - ${ctx.storeName}`
          : `Votre commande #${orderId} est en préparation ⚙️ - ${ctx.storeName}`;
    }

    const subTotal =
      metadata?.subTotal ??
      order.orderItems?.reduce(
        (sum: number, item: any) => sum + item.price * item.quantity,
        0
      ) ??
      order.total;
    const freeLabel = locale === 'de' ? 'Kostenlos' : 'Gratuit';
    const shippingCostValue = Number(metadata?.shippingCost) || 0;
    const shippingCostStr =
      shippingCostValue === 0 ? freeLabel : formatMoney(shippingCostValue);
    const shippingMethod = formatShippingMethodLabel(
      metadata?.shippingMethodName,
      shippingCostValue,
      locale
    );
    const paymentMethodStr = formatPaymentMethod(order.paymentMethod, locale);
    const itemsHtml = renderOrderItemsRowsHtml(
      order.orderItems || [],
      formatMoney,
      locale === 'de' ? 'Artikel' : 'Article'
    );
    const addressesHtml = renderOrderAddressesHtml(metadata, greetingName, locale, false);

    const copy =
      locale === 'de'
        ? {
            hello: `Hallo ${greetingName},`,
            summaryTitle: `Bestellübersicht #${orderId}`,
            colItem: 'Artikel',
            colQty: 'Menge',
            colPrice: 'Preis',
            subtotal: 'Zwischensumme:',
            shipping: `Versandkosten: ${shippingMethod}`,
            total: 'Gesamtbetrag:',
            payment: 'Zahlungsart:',
            support: `Bei weiteren Fragen erreichen Sie uns jederzeit per E-Mail unter <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; text-decoration: none; font-weight: bold;">${escapeHtml(ctx.storeEmail)}</a>.`,
          }
        : {
            hello: `Bonjour ${greetingName},`,
            summaryTitle: `Récapitulatif de la commande #${orderId}`,
            colItem: 'Article',
            colQty: 'Qté',
            colPrice: 'Prix',
            subtotal: 'Sous-total :',
            shipping: `Livraison : ${shippingMethod}`,
            total: 'Total :',
            payment: 'Mode de paiement :',
            support: `Pour toute question complémentaire, contactez-nous par e-mail à <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; text-decoration: none; font-weight: bold;">${escapeHtml(ctx.storeEmail)}</a>.`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: ${color}; margin-top: 0; margin-bottom: 12px;">${title}</h1>
        <p style="font-size: 14px; color: #475569;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569;">${message}</p>

        <h3 style="font-size: 15px; font-weight: bold; margin-top: 28px; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          ${copy.summaryTitle}
        </h3>

        ${itemsHtml ? `
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead style="text-align: left; border-bottom: 1px solid #e2e8f0;">
            <tr>
              <th style="padding-bottom: 10px; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colItem}</th>
              <th style="padding-bottom: 10px; text-align: center; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colQty}</th>
              <th style="padding-bottom: 10px; text-align: right; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colPrice}</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>` : ''}

        <div style="margin-top: 20px; background-color: #f8fafc; border-radius: 6px; padding: 15px;">
          <table style="width: 100%; font-size: 13px; color: #475569; line-height: 2;">
            <tr>
              <td>${copy.subtotal}</td>
              <td style="text-align: right; color: #0f172a;">${formatMoney(subTotal)}</td>
            </tr>
            <tr>
              <td>${copy.shipping}</td>
              <td style="text-align: right; color: #0f172a;">${shippingCostStr}</td>
            </tr>
            <tr style="color: #e11d48; font-size: 16px; border-top: 1px solid #e2e8f0;">
              <td><strong>${copy.total}</strong></td>
              <td style="text-align: right;"><strong>${formatMoney(order.total)}</strong></td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #64748b;">${copy.payment}</td>
              <td style="text-align: right; font-size: 12px; color: #0f172a;">${escapeHtml(paymentMethodStr)}</td>
            </tr>
          </table>
        </div>

        ${addressesHtml}

        <div style="text-align: center; margin-top: 32px; margin-bottom: 24px; font-size: 13px; color: #475569;">
          <p>${copy.support}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}<br/>
          E-mail : ${escapeHtml(ctx.storeEmail)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 4. Abandoned Cart Recovery Email (100% FR or DE)
export async function sendAbandonedCartRecoveryEmail(
  cart: any,
  userEmail: string,
  userName: string,
  checkoutUrl: string,
  explicitLocale?: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const cartArray = Array.isArray(cart?.cartData) ? cart.cartData : [];
    const locale = normalizeLocale(explicitLocale || cartArray[0]?.locale);
    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);

    const formatMoney = (amountChf: number) =>
      formatPriceNumber(
        convertFromChf(Number(amountChf) || 0, ctx.baseCurrency, ctx.defaultRate),
        getCurrencyOptionsFor(ctx.baseCurrency, ctx.currencyOptions)
      );

    let itemsHtml = '';
    if (cartArray.length > 0) {
      const productIds = cartArray
        .map((i: any) => i?.productId)
        .filter((id: any): id is string => typeof id === 'string');

      const dbProducts = await prisma.product.findMany({
        where: { id: { in: productIds }, isDeleted: false },
        select: { id: true, title: true, price: true, images: true },
      });
      const dbMap = new Map(dbProducts.map((p) => [p.id, p]));

      itemsHtml = cartArray
        .map((item: any) => {
          const dbProduct = item?.productId ? dbMap.get(item.productId) : null;
          const title = dbProduct?.title || item?.title || (locale === 'de' ? 'Artikel' : 'Article');
          const price = dbProduct?.price ?? (Number(item?.price) || 0);
          const safeImageUrl = extractProductImage({ product: dbProduct || item?.product });
          const imgTag = safeImageUrl
            ? `<img src="${safeImageUrl}" alt="${escapeHtml(title)}" style="width: 50px; height: 50px; object-fit: contain; border-radius: 4px; margin-right: 12px; border: 1px solid #eee;" />`
            : '';
          const qty = Math.min(Math.max(1, Number(item?.quantity) || 1), 999);

          return `
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 12px 0;">
                <table style="width: 100%; border: none;">
                  <tr>
                    ${imgTag ? `<td style="width: 64px; vertical-align: middle;">${imgTag}</td>` : ''}
                    <td style="vertical-align: middle;">
                      <strong style="font-size: 13px; color: #1e293b;">${escapeHtml(title)}</strong>
                    </td>
                  </tr>
                </table>
              </td>
              <td style="padding: 12px 0; text-align: center; vertical-align: middle; color: #64748b; font-size: 13px;">×${qty}</td>
              <td style="padding-bottom: 12px; padding-top: 12px; text-align: right; vertical-align: middle; color: #1e293b; font-weight: 600; font-size: 13px;">${formatMoney(price)}</td>
            </tr>
          `;
        })
        .join('');
    }

    const safeName = escapeHtml(
      userName || (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );
    const couponCode = 'NOE2728KP';

    const copy =
      locale === 'de'
        ? {
            heading: 'Ihre ausgewählten Artikel warten noch im Warenkorb!',
            hello: `Hallo ${safeName},`,
            intro:
              'wir haben bemerkt, dass Sie Produkte in unserem Online-Shop ausgewählt, Ihre Bestellung jedoch noch nicht abgeschlossen haben. Ihre Auswahl bleibt weiterhin für Sie reserviert.',
            couponText: `Nutzen Sie den Gutscheincode <strong>${couponCode}</strong> für 20 CHF Sofortrabatt auf Ihre Bestellung!`,
            itemsTitle: 'Artikel in Ihrem Warenkorb',
            colItem: 'Artikel',
            colQty: 'Menge',
            colPrice: 'Preis',
            cta: 'Bestellung jetzt abschliessen',
            support: `Bei Fragen zu Produkten oder zur Lieferung erreichen Sie uns gerne unter <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a>.`,
            subject: `Ihre Artikel warten im Warenkorb! - ${ctx.storeName}`,
          }
        : {
            heading: 'Vos articles vous attendent toujours dans votre panier !',
            hello: `Bonjour ${safeName},`,
            intro:
              'nous avons remarqué que vous avez sélectionné des produits sur notre boutique sans finaliser votre commande. Nous avons conservé votre panier afin que vous puissiez le valider à tout moment.',
            couponText: `Utilisez le code promo <strong>${couponCode}</strong> pour bénéficier de 20 CHF de réduction immédiate !`,
            itemsTitle: 'Articles dans votre panier',
            colItem: 'Article',
            colQty: 'Qté',
            colPrice: 'Prix',
            cta: 'Finaliser ma commande maintenant',
            support: `Pour toute question sur nos produits ou la livraison, contactez-nous à <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a>.`,
            subject: `Vos articles sont toujours dans votre panier ! - ${ctx.storeName}`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569;">${copy.intro}</p>

        <div style="background-color: #fff1f2; border: 1px dashed #e11d48; border-radius: 8px; padding: 16px; margin: 22px 0; text-align: center;">
          <p style="margin: 0; font-size: 14px; color: #be123c;">${copy.couponText}</p>
        </div>

        <h3 style="font-size: 15px; font-weight: bold; margin-top: 26px; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          ${copy.itemsTitle}
        </h3>

        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead style="text-align: left; border-bottom: 1px solid #e2e8f0;">
            <tr>
              <th style="padding-bottom: 10px; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colItem}</th>
              <th style="padding-bottom: 10px; text-align: center; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colQty}</th>
              <th style="padding-bottom: 10px; text-align: right; font-weight: bold; font-size: 12px; color: #64748b; text-transform: uppercase;">${copy.colPrice}</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <div style="margin-top: 32px; text-align: center;">
          <a href="${checkoutUrl}" style="background-color: #e11d48; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            ${copy.cta}
          </a>
        </div>

        <div style="text-align: center; margin-top: 32px; margin-bottom: 24px; font-size: 13px; color: #475569;">
          <p>${copy.support}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 5. Review Request Email (100% FR or DE)
export async function sendReviewRequestEmail(
  order: any,
  userEmail: string,
  userName: string,
  storeUrl: string,
  explicitLocale?: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const locale = resolveOrderLocale(order, explicitLocale);
    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);
    const orderId = String(order.id || '').slice(-6).toUpperCase();
    const safeName = escapeHtml(
      userName || (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );
    const cleanStoreUrl = storeUrl.replace(/\/$/, '');

    let itemsHtml = '';
    if (Array.isArray(order.orderItems) && order.orderItems.length > 0) {
      itemsHtml = order.orderItems
        .map((item: any) => {
          const safeImageUrl = extractProductImage(item);
          const imgTag = safeImageUrl
            ? `<img src="${safeImageUrl}" alt="${escapeHtml(item.product?.title || 'Produit')}" style="width: 50px; height: 50px; object-fit: contain; border-radius: 4px; margin-right: 12px; border: 1px solid #eee;" />`
            : '';
          const productSlug = item.product?.slug || item.product?.id;
          const ctaLabel = locale === 'de' ? 'Artikel bewerten' : 'Évaluer l’article';

          return `
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 14px 0;">
                <table style="width: 100%; border: none;">
                  <tr>
                    ${imgTag ? `<td style="width: 64px; vertical-align: middle;">${imgTag}</td>` : ''}
                    <td style="vertical-align: middle;">
                      <strong style="font-size: 13px; color: #1e293b;">${escapeHtml(item.product?.title || (locale === 'de' ? 'Artikel' : 'Article'))}</strong>
                    </td>
                  </tr>
                </table>
              </td>
              <td style="padding: 14px 0; text-align: right; vertical-align: middle;">
                <a href="${cleanStoreUrl}/${locale}/produit/${productSlug}" style="background-color: #e11d48; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px; font-weight: bold; font-size: 12px; display: inline-block;">
                  ${ctaLabel}
                </a>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    const copy =
      locale === 'de'
        ? {
            heading: 'Wie war Ihre Erfahrung mit uns?',
            hello: `Hallo ${safeName},`,
            p1: `wir hoffen, dass Sie viel Freude an Ihren neuen Artikeln von <strong>${escapeHtml(ctx.storeName)}</strong> haben!`,
            p2: 'Ihre Meinung ist uns sehr wichtig und hilft anderen Kundinnen und Kunden bei der Wahl passender Smartphones, Smartwatches, Notebooks und Tablets.',
            section: 'Teilen Sie Ihre Bewertung',
            closing: 'Vielen herzlichen Dank für Ihre Zeit und Ihr Feedback!',
            subject: `Wie war Ihre Bestellung #${orderId}? Teilen Sie Ihre Bewertung - ${ctx.storeName}`,
          }
        : {
            heading: 'Comment s’est passée votre expérience ?',
            hello: `Bonjour ${safeName},`,
            p1: `nous espérons que vous profitez pleinement de vos articles commandés chez <strong>${escapeHtml(ctx.storeName)}</strong> !`,
            p2: 'Votre avis est précieux et aide d’autres clients à choisir leurs smartphones, montres connectées, ordinateurs portables et tablettes en toute confiance.',
            section: 'Partager votre avis',
            closing: 'Nous vous remercions sincèrement pour votre retour et votre confiance.',
            subject: `Votre avis sur votre commande #${orderId} - ${ctx.storeName}`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569;">${copy.p1}</p>
        <p style="font-size: 14px; color: #475569;">${copy.p2}</p>

        <h3 style="font-size: 15px; font-weight: bold; margin-top: 28px; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          ${copy.section}
        </h3>

        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <tbody>${itemsHtml}</tbody>
        </table>

        <div style="text-align: center; margin-top: 32px; margin-bottom: 24px; font-size: 13px; color: #475569;">
          <p>${copy.closing}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 6. Admin Low Stock Alert (French -> info@waeltishop.com)
export async function sendLowStockAlertEmail(
  productTitle: string,
  variationName: string | null,
  currentStock: number,
  threshold: number,
  adminEmail: string,
  storeUrl: string,
  productId: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);
    const productName = variationName ? `${productTitle} (${variationName})` : productTitle;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #dc2626; margin-top: 0; margin-bottom: 12px;">⚠️ Alerte : Niveau de stock critique</h1>
        <p style="font-size: 14px; color: #475569;">Bonjour,</p>
        <p style="font-size: 14px; color: #475569;">Le stock de l’article suivant est descendu au niveau ou en dessous du seuil d’alerte configuré (${threshold} unités).</p>

        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; border-radius: 0 6px 6px 0;">
          <h3 style="margin-top: 0; color: #991b1b; font-size: 15px;">${escapeHtml(productName)}</h3>
          <p style="margin-bottom: 0; font-size: 15px; color: #1e293b;">
            <strong>Stock restant : <span style="color: #dc2626; font-size: 18px;">${currentStock}</span> unité(s)</strong>
          </p>
        </div>

        <p style="margin-top: 28px; text-align: center; margin-bottom: 28px;">
          <a href="${storeUrl}/admin/products/${productId}/edit" style="background-color: #e11d48; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 13px; display: inline-block;">
            Mettre à jour le stock dans l’admin
          </a>
        </p>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({
      to: resolvedAdminEmail,
      subject: `⚠️ [Stock bas] ${productName} - ${currentStock} unité(s) restante(s)`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}

// 7. Admin New Chat Message Notification (French -> info@waeltishop.com)
export async function sendAdminNewChatMessageEmail(
  guestName: string,
  guestEmail: string | null,
  messageContent: string,
  adminEmail: string,
  storeUrl: string
) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);
    const displayName = escapeHtml(guestName) || 'Visiteur';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">💬 Nouveau message sur le chat client</h1>
        <p style="font-size: 14px; color: #475569;">Un visiteur vient d’envoyer un message via le widget de chat de votre boutique.</p>

        <table style="width: 100%; border-collapse: collapse; margin-top: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 12px; font-size: 13px; font-weight: bold; width: 100px; color: #64748b;">De :</td>
            <td style="padding: 12px; font-size: 13px; color: #0f172a;">
              <strong>${displayName}</strong>
              ${guestEmail ? ` &lt;<a href="mailto:${escapeHtml(guestEmail)}" style="color: #2563eb;">${escapeHtml(guestEmail)}</a>&gt;` : ''}
            </td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px; vertical-align: top; font-size: 13px; font-weight: bold; color: #64748b;">Message :</td>
            <td style="padding: 12px; font-size: 13px; color: #1e293b; font-style: italic; line-height: 1.5;">
              "${escapeHtml(messageContent)}"
            </td>
          </tr>
        </table>

        <p style="margin-top: 28px; text-align: center; margin-bottom: 28px;">
          <a href="${storeUrl}/admin/chat" style="background-color: #e11d48; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 13px; display: inline-block;">
            Répondre dans le chat administrateur
          </a>
        </p>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    const replyTo = guestEmail
      ? guestName
        ? `"${guestName}" <${guestEmail}>`
        : guestEmail
      : undefined;

    return sendEmail({
      to: resolvedAdminEmail,
      replyTo,
      subject: `💬 [Chat Client] Nouveau message de ${guestName || 'Visiteur'}`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}

// 8A. Newsletter Double Opt-In Email (100% FR or DE)
export async function sendNewsletterDoubleOptInEmail(
  userEmail: string,
  confirmUrl: string,
  localeInput: string = 'fr'
) {
  try {
    const locale = normalizeLocale(localeInput);
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);

    const copy =
      locale === 'de'
        ? {
            heading: 'Bitte bestätigen Sie Ihre Newsletter-Anmeldung',
            body: `vielen Dank für Ihr Interesse am Newsletter von <strong>${escapeHtml(ctx.storeName)}</strong>! Bitte klicken Sie auf den folgenden Button, um Ihre Anmeldung abzuschliessen und Ihren Willkommensrabatt zu erhalten:`,
            cta: 'Anmeldung jetzt bestätigen',
            note: 'Falls Sie diese Anmeldung nicht angefordert haben, können Sie diese E-Mail einfach ignorieren.',
            subject: `Bestätigen Sie Ihre Newsletter-Anmeldung - ${ctx.storeName}`,
          }
        : {
            heading: 'Confirmez votre inscription à la newsletter',
            body: `merci pour votre intérêt pour la newsletter de <strong>${escapeHtml(ctx.storeName)}</strong> ! Cliquez sur le bouton ci-dessous pour valider votre inscription et recevoir votre cadeau de bienvenue :`,
            cta: 'Confirmer mon inscription',
            note: 'Si vous n’êtes pas à l’origine de cette demande, vous pouvez simplement ignorer cet e-mail.',
            subject: `Confirmez votre inscription à la newsletter - ${ctx.storeName}`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 14px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569; margin-bottom: 24px;">${copy.body}</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${confirmUrl}" style="background-color: #e11d48; color: #ffffff; padding: 13px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            ${copy.cta}
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b; margin-top: 25px;">${copy.note}</p>
        <div style="border-top: 1px solid #e2e8f0; margin-top: 28px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 8B. Newsletter Welcome Email with dynamic coupon from Thank You settings (100% FR or DE)
export async function sendNewsletterWelcomeEmail(
  userEmail: string,
  localeInput: string = 'fr'
) {
  try {
    const locale = normalizeLocale(localeInput);
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);
    const tyConfig = parseThankYouConfig(ctx.settings, locale);
    const couponCode = escapeHtml(tyConfig.couponCode || 'SUB8839NP');
    const discountLabel = escapeHtml(
      tyConfig.discountLabel || (locale === 'de' ? '30 CHF RABATT' : '30 CHF DE RÉDUCTION')
    );

    const copy =
      locale === 'de'
        ? {
            heading: `🎁 Willkommen! Sichern Sie sich ${discountLabel}`,
            p1: 'wir freuen uns sehr, Sie in unserer WÄLTI SHOP Community begrüssen zu dürfen!',
            p2: `Als Dankeschön erhalten Sie <strong>${discountLabel}</strong> auf Ihre nächste Bestellung von Smartphones, Smartwatches, Notebooks oder Tablets.`,
            codeTitle: 'Ihr persönlicher Gutscheincode:',
            helper: 'Geben Sie diesen Code einfach beim Checkout ein!',
            perksTitle: 'Ihre Vorteile als Newsletter-Abonnent:',
            perks: [
              '✨ Exklusive Angebote und saisonale Sonderaktionen',
              '📱 Produktneuheiten bei Apple, Samsung, Xiaomi, Garmin und mehr',
              '💡 Hilfreiche Technik-Tipps unseres Schweizer Expertenteams',
            ],
            cta: 'Produkte im Shop entdecken',
            team: `Ihr Team von ${escapeHtml(ctx.storeName)}`,
            contactLabel: 'Kontakt',
            subject: `Willkommen bei ${ctx.storeName}! Ihr ${tyConfig.discountLabel || 'Willkommensrabatt'} 🎁`,
          }
        : {
            heading: `🎁 Bienvenue ! Profitez de ${discountLabel}`,
            p1: 'nous sommes ravis de vous accueillir dans la communauté WÄLTI SHOP !',
            p2: `Pour vous remercier de votre inscription, bénéficiez de <strong>${discountLabel}</strong> sur votre prochaine commande de smartphones, smartwatches, ordinateurs portables ou tablettes.`,
            codeTitle: 'Votre code promo exclusif :',
            helper: 'Saisissez simplement ce code lors de la validation de votre commande !',
            perksTitle: 'Vos avantages exclusifs :',
            perks: [
              '✨ Offres promotionnelles saisonnières et remises réservées aux abonnés',
              '📱 Dernières nouveautés Apple, Samsung, Xiaomi, Garmin et bien plus',
              '💡 Conseils d’experts de notre équipe basée en Suisse',
            ],
            cta: 'Découvrir la boutique',
            team: `L’équipe ${escapeHtml(ctx.storeName)}`,
            contactLabel: 'Contact',
            subject: `Bienvenue chez ${ctx.storeName} ! Votre bon de bienvenue 🎁`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569; margin-bottom: 14px;">${copy.p1}</p>
        <p style="font-size: 14px; color: #475569; margin-bottom: 24px;">${copy.p2}</p>

        <div style="background-color: #faf7f4; border: 2px dashed #e11d48; padding: 22px; text-align: center; border-radius: 10px; margin-bottom: 22px;">
          <p style="margin: 0; font-size: 12px; color: #be123c; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">
            ${copy.codeTitle}
          </p>
          <p style="margin: 10px 0 0 0; font-size: 26px; font-weight: 800; color: #0f172a; letter-spacing: 3px; font-family: monospace;">
            ${couponCode}
          </p>
        </div>

        <p style="font-size: 13px; color: #64748b; margin-bottom: 24px; text-align: center;">${copy.helper}</p>

        <h3 style="font-size: 15px; font-weight: bold; margin-bottom: 12px; color: #0f172a; border-bottom: 2px solid #e11d48; padding-bottom: 6px;">
          ${copy.perksTitle}
        </h3>
        <ul style="font-size: 13px; color: #475569; padding-left: 20px; margin-bottom: 24px; line-height: 1.8;">
          ${copy.perks.map((item) => `<li>${item}</li>`).join('')}
        </ul>

        <div style="text-align: center; margin: 32px 0;">
          <a href="https://waeltishop.com/${locale}/shop" style="background-color: #e11d48; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            ${copy.cta}
          </a>
        </div>

        <div style="text-align: center; margin-top: 32px; margin-bottom: 22px; font-size: 13px; color: #475569;">
          <p style="font-weight: bold; color: #e11d48; margin-bottom: 4px;">${copy.team}</p>
          <p style="margin-top: 0; font-size: 12px; color: #64748b;">${copy.contactLabel} : ${escapeHtml(ctx.storeEmail)}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 8C. Admin Newsletter Subscription Notification (French -> info@waeltishop.com)
export async function sendAdminNewsletterNotificationEmail({
  email,
  locale,
  adminEmail,
}: {
  email: string;
  locale: AppLocale;
  adminEmail?: string;
}) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.5; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 14px;">📬 Nouvelle inscription à la newsletter</h1>
        <p style="font-size: 14px; color: #475569;">Un visiteur vient de confirmer son inscription à la newsletter de <strong>${escapeHtml(ctx.storeName)}</strong>.</p>

        <table style="width: 100%; border-collapse: collapse; margin-top: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 12px; font-size: 13px; font-weight: bold; width: 120px; color: #64748b;">E-mail :</td>
            <td style="padding: 12px; font-size: 13px;">
              <a href="mailto:${escapeHtml(email)}" style="color: #e11d48; text-decoration: none; font-weight: 600;">${escapeHtml(email)}</a>
            </td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px; font-size: 13px; font-weight: bold; color: #64748b;">Langue :</td>
            <td style="padding: 12px; font-size: 13px; color: #0f172a;">${locale.toUpperCase()}</td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px; font-size: 13px; font-weight: bold; color: #64748b;">Date :</td>
            <td style="padding: 12px; font-size: 13px; color: #0f172a;">${formatDateTimeAdmin(new Date())}</td>
          </tr>
        </table>

        <div style="border-top: 1px solid #e2e8f0; margin-top: 30px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({
      to: resolvedAdminEmail,
      replyTo: email,
      subject: `📬 [Newsletter] Nouvel abonné confirmé : ${email} (${locale.toUpperCase()})`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}

// 8D. Contact Form Admin Notification + Client Confirmation (FR / DE)
export async function sendAdminContactNotificationEmail({
  name,
  email,
  phone,
  subject,
  message,
  locale,
  adminEmail,
}: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  locale: AppLocale;
  adminEmail?: string;
}) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 20px; color: #0f172a; margin-top: 0;">✉️ Nouveau message de contact (${locale.toUpperCase()})</h1>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; width: 110px; color: #64748b;">Nom :</td>
            <td style="padding: 10px 12px; font-size: 13px; color: #0f172a;">${escapeHtml(name)}</td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">E-mail :</td>
            <td style="padding: 10px 12px; font-size: 13px;"><a href="mailto:${escapeHtml(email)}" style="color: #e11d48;">${escapeHtml(email)}</a></td>
          </tr>
          ${phone ? `
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">Téléphone :</td>
            <td style="padding: 10px 12px; font-size: 13px;">${escapeHtml(phone)}</td>
          </tr>` : ''}
          ${subject ? `
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">Sujet :</td>
            <td style="padding: 10px 12px; font-size: 13px;">${escapeHtml(subject)}</td>
          </tr>` : ''}
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; vertical-align: top; color: #64748b;">Message :</td>
            <td style="padding: 10px 12px; font-size: 13px; color: #1e293b;">${escapeHtml(message).replace(/\n/g, '<br/>')}</td>
          </tr>
        </table>
        <p style="font-size: 12px; color: #64748b; margin-top: 20px;">
          Répondez directement à cet e-mail pour contacter le client.
        </p>
      </div>
    `;

    return sendEmail({
      to: resolvedAdminEmail,
      replyTo: `"${name}" <${email}>`,
      subject: subject
        ? `✉️ [Contact] ${subject}`
        : `✉️ [Contact] Nouveau message de ${name}`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}

export async function sendContactConfirmationEmail(
  userEmail: string,
  userName: string,
  subjectText: string,
  localeInput: string = 'fr'
) {
  try {
    const locale = normalizeLocale(localeInput);
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);
    const safeName = escapeHtml(userName);

    const copy =
      locale === 'de'
        ? {
            heading: 'Wir haben Ihre Nachricht erhalten',
            hello: `Hallo ${safeName},`,
            body: `vielen Dank für Ihre Kontaktaufnahme mit <strong>${escapeHtml(ctx.storeName)}</strong>.${subjectText ? ` Ihre Anfrage zum Thema <em>„${escapeHtml(subjectText)}“</em> ist bei uns eingegangen.` : ''} Unser Kundenservice wird sich schnellstmöglich mit Ihnen in Verbindung setzen.`,
            subject: `Bestätigung Ihrer Anfrage - ${ctx.storeName}`,
          }
        : {
            heading: 'Nous avons bien reçu votre message',
            hello: `Bonjour ${safeName},`,
            body: `merci d’avoir contacté <strong>${escapeHtml(ctx.storeName)}</strong>.${subjectText ? ` Votre demande concernant <em>« ${escapeHtml(subjectText)} »</em> a bien été transmise à notre équipe.` : ''} Nous vous répondrons dans les plus brefs délais.`,
            subject: `Confirmation de réception de votre message - ${ctx.storeName}`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 20px; color: #0f172a; margin-top: 0;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569;">${copy.body}</p>
        <div style="border-top: 1px solid #e2e8f0; margin-top: 28px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}<br/>
          ${escapeHtml(ctx.storeEmail)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 9. Supervision Live Admin Alert Email (French -> info@waeltishop.com)
export async function sendAdminAlertEmail({
  title,
  message,
  details,
}: {
  title: string;
  message: string;
  details?: Record<string, any>;
}) {
  try {
    const recipient = await getAdminNotificationEmail();

    let detailsHtml = '';
    if (details && Object.keys(details).length > 0) {
      detailsHtml = `
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; margin-top: 15px;">
          <table style="width: 100%; font-size: 13px; color: #334155;">
            ${Object.entries(details)
              .map(
                ([k, v]) => `
              <tr>
                <td style="padding: 4px 8px; font-weight: bold; width: 140px; vertical-align: top;">${escapeHtml(k)} :</td>
                <td style="padding: 4px 8px; font-family: monospace;">${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : String(v))}</td>
              </tr>`
              )
              .join('')}
          </table>
        </div>
      `;
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1e293b;">
        <div style="background-color: #e11d48; color: white; padding: 12px 20px; border-radius: 6px 6px 0 0; font-size: 16px; font-weight: bold;">
          ⚠️ Supervision Boutique : ${escapeHtml(title)}
        </div>
        <div style="border: 1px solid #e2e8f0; border-top: none; padding: 20px; border-radius: 0 0 6px 6px; background: white;">
          <p style="font-size: 14px; line-height: 1.6; margin-top: 0;">${escapeHtml(message)}</p>
          ${detailsHtml}
          <p style="font-size: 12px; color: #64748b; margin-top: 25px; border-top: 1px solid #f1f5f9; padding-top: 10px;">
            Alerte automatique générée par le système de surveillance WÄLTI SHOP.
          </p>
        </div>
      </div>
    `;

    return sendEmail({
      to: recipient,
      subject: `🚨 [Alerte Boutique] ${title}`,
      html,
    });
  } catch (err) {
    console.error('Échec de l’envoi de l’e-mail d’alerte administrateur :', err);
  }
}

// 10A. Customer Account Confirmation Email (Double Opt-In FR / DE)
export async function sendAccountConfirmationEmail(
  userEmail: string,
  userName: string,
  confirmUrl: string,
  localeInput: string = 'fr'
) {
  try {
    const locale = normalizeLocale(localeInput);
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);
    const safeName = escapeHtml(
      userName || (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );

    const copy =
      locale === 'de'
        ? {
            heading: 'Bitte bestätigen Sie Ihr Kundenkonto',
            hello: `Hallo ${safeName},`,
            body: `vielen Dank für Ihre Registrierung bei <strong>${escapeHtml(ctx.storeName)}</strong>! Klicken Sie auf den folgenden Button, um Ihre E-Mail-Adresse zu bestätigen und Ihr Konto zu aktivieren:`,
            cta: 'Konto jetzt bestätigen',
            note: 'Dieser Bestätigungslink ist 24 Stunden gültig. Falls Sie kein Konto erstellt haben, können Sie diese E-Mail einfach ignorieren.',
            subject: `Bestätigen Sie Ihr Kundenkonto - ${ctx.storeName}`,
          }
        : {
            heading: 'Confirmez la création de votre compte',
            hello: `Bonjour ${safeName},`,
            body: `merci pour votre inscription sur <strong>${escapeHtml(ctx.storeName)}</strong> ! Cliquez sur le bouton ci-dessous pour valider votre adresse e-mail et activer votre compte client :`,
            cta: 'Confirmer mon compte',
            note: 'Ce lien de confirmation est valable pendant 24 heures. Si vous n’êtes pas à l’origine de cette inscription, vous pouvez ignorer cet e-mail.',
            subject: `Confirmez votre compte client - ${ctx.storeName}`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 14px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569; margin-bottom: 10px;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569; margin-bottom: 24px;">${copy.body}</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${confirmUrl}" style="background-color: #e11d48; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            ${copy.cta}
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b; margin-top: 25px;">${copy.note}</p>
        <div style="border-top: 1px solid #e2e8f0; margin-top: 28px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}<br/>
          ${escapeHtml(ctx.storeEmail)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 10B. Customer Account Welcome Email (after confirmation, FR / DE)
export async function sendAccountWelcomeEmail(
  userEmail: string,
  userName: string,
  localeInput: string = 'fr'
) {
  try {
    const locale = normalizeLocale(localeInput);
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName);
    const safeName = escapeHtml(
      userName || (locale === 'de' ? 'Kundin / Kunde' : 'Client(e)')
    );
    const loginUrl = `${SITE_URL}/${locale}/login`;

    const copy =
      locale === 'de'
        ? {
            heading: `Willkommen bei ${escapeHtml(ctx.storeName)}!`,
            hello: `Hallo ${safeName},`,
            body: 'Ihr Kundenkonto wurde erfolgreich bestätigt. Sie können sich jetzt anmelden, Ihre Bestellungen verfolgen, Rechnungen herunterladen und Ihre Lieferadressen verwalten.',
            cta: 'Zu meinem Konto',
            support: `Bei Fragen hilft Ihnen unser Kundenservice jederzeit unter <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a> weiter.`,
            subject: `Willkommen bei ${ctx.storeName} – Ihr Konto ist aktiv!`,
          }
        : {
            heading: `Bienvenue chez ${escapeHtml(ctx.storeName)} !`,
            hello: `Bonjour ${safeName},`,
            body: 'Votre compte client est désormais activé. Vous pouvez vous connecter à tout moment pour suivre vos commandes, télécharger vos factures et gérer vos adresses de livraison.',
            cta: 'Accéder à mon compte',
            support: `Pour toute question, notre service client reste à votre disposition à l’adresse <a href="mailto:${escapeHtml(ctx.storeEmail)}" style="color: #e11d48; font-weight: bold; text-decoration: none;">${escapeHtml(ctx.storeEmail)}</a>.`,
            subject: `Bienvenue chez ${ctx.storeName} – Votre compte est activé !`,
          };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 22px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">${copy.heading}</h1>
        <p style="font-size: 14px; color: #475569;">${copy.hello}</p>
        <p style="font-size: 14px; color: #475569;">${copy.body}</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${loginUrl}" style="background-color: #e11d48; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            ${copy.cta}
          </a>
        </p>
        <p style="font-size: 13px; color: #475569;">${copy.support}</p>
        <div style="border-top: 1px solid #e2e8f0; margin-top: 28px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({ to: userEmail, subject: copy.subject, html });
  } catch (e) {
    console.error(e);
  }
}

// 10C. Admin New Account Notification Email (French -> info@waeltishop.com)
export async function sendAdminNewAccountNotificationEmail({
  email,
  username,
  locale,
  adminEmail,
}: {
  email: string;
  username: string;
  locale: AppLocale;
  adminEmail?: string;
}) {
  try {
    const ctx = await getStoreMailContext().catch(() => ({
      settings: {} as Record<string, string>,
      storeName: 'WÄLTI SHOP',
      storeEmail: DEFAULT_ADMIN_EMAIL,
      storeAddress: 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
      logo: 'https://waeltishop.com/logo.png',
      baseCurrency: 'CHF' as SupportedCurrency,
      defaultRate: resolveChfToEurRate(undefined),
      currencyOptions: defaultCurrencyOptions,
    }));

    const resolvedAdminEmail =
      adminEmail && EMAIL_REGEX.test(adminEmail)
        ? adminEmail
        : await getAdminNotificationEmail();

    const logoHtml = renderLogoHtml(ctx.logo, ctx.storeName, true);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.5; padding: 25px; background: #ffffff;">
        ${logoHtml}
        <h1 style="font-size: 20px; color: #0f172a; margin-top: 0; margin-bottom: 14px;">👤 Nouveau compte client confirmé</h1>
        <p style="font-size: 14px; color: #475569;">Un client vient de confirmer son adresse e-mail et d’activer son compte sur <strong>${escapeHtml(ctx.storeName)}</strong>.</p>

        <table style="width: 100%; border-collapse: collapse; margin-top: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; width: 120px; color: #64748b;">Nom :</td>
            <td style="padding: 10px 12px; font-size: 13px; color: #0f172a;">${escapeHtml(username || 'Client')}</td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">E-mail :</td>
            <td style="padding: 10px 12px; font-size: 13px;"><a href="mailto:${escapeHtml(email)}" style="color: #e11d48; text-decoration: none; font-weight: 600;">${escapeHtml(email)}</a></td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">Langue :</td>
            <td style="padding: 10px 12px; font-size: 13px; color: #0f172a;">${locale.toUpperCase()}</td>
          </tr>
          <tr style="border-top: 1px solid #e2e8f0;">
            <td style="padding: 10px 12px; font-size: 13px; font-weight: bold; color: #64748b;">Date :</td>
            <td style="padding: 10px 12px; font-size: 13px; color: #0f172a;">${formatDateTimeAdmin(new Date())}</td>
          </tr>
        </table>

        <div style="border-top: 1px solid #e2e8f0; margin-top: 28px; padding-top: 18px; text-align: center; font-size: 11px; color: #94a3b8;">
          <strong style="color: #64748b;">${escapeHtml(ctx.storeName)}</strong><br/>
          ${escapeHtml(ctx.storeAddress)}
        </div>
      </div>
    `;

    return sendEmail({
      to: resolvedAdminEmail,
      replyTo: email,
      subject: `👤 [Nouveau compte] ${username || email} (${locale.toUpperCase()})`,
      html,
    });
  } catch (e) {
    console.error(e);
  }
}
