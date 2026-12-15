import PDFDocument from 'pdfkit';
import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';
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

// PDFKit standard Type1 Helvetica renders WinAnsi; replace NBSP/narrow-NBSP with regular ASCII spaces
const pdfSafeText = (value: string): string =>
  String(value || '').replace(/[\u00A0\u202F]/g, ' ');

const isSupportedImageBuffer = (buf: Buffer): boolean => {
  if (!buf || buf.length < 4) return false;
  // PNG: 89 50 4E 47
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  // JPEG: FF D8 FF
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return isPng || isJpeg;
};

type InvoiceLabels = {
  invoiceHeading: string;
  sectionCustomerTitle: string;
  invoiceNumber: string;
  issueDate: string;
  paymentMethod: string;
  orderStatus: string;
  billedTo: string;
  finalConsumer: string;
  taxIdLabel: string;
  emailLabel: string;
  phoneLabel: string;
  colItem: string;
  colQty: string;
  colUnitPrice: string;
  colTotal: string;
  defaultItemTitle: string;
  freeLabel: string;
  subtotal: string;
  shipping: string;
  vatIncluded: (rate: number) => string;
  invoiceTotal: string;
  footerThanks: string;
  footerContact: (email: string) => string;
  footerLegal: string;
  statuses: Record<string, string>;
  paymentMethods: Record<string, string>;
};

const LABELS: Record<AppLocale, InvoiceLabels> = {
  fr: {
    invoiceHeading: 'FACTURE',
    sectionCustomerTitle: 'Détails de la commande & facturation',
    invoiceNumber: 'Facture N° :',
    issueDate: "Date d'émission :",
    paymentMethod: 'Mode de paiement :',
    orderStatus: 'Statut :',
    billedTo: 'Facturé à :',
    finalConsumer: 'Client particulier',
    taxIdLabel: 'N° TVA / IDE :',
    emailLabel: 'E-mail :',
    phoneLabel: 'Tél. :',
    colItem: 'Article / Désignation',
    colQty: 'Qté',
    colUnitPrice: 'Prix unit.',
    colTotal: 'Total',
    defaultItemTitle: 'Article',
    freeLabel: 'Gratuit',
    subtotal: 'Sous-total :',
    shipping: 'Frais de livraison :',
    vatIncluded: (rate: number) => `TVA incl. (${rate}%) :`,
    invoiceTotal: 'Total de la facture :',
    footerThanks: 'Merci pour votre commande et votre confiance !',
    footerContact: (email: string) =>
      `Pour toute question ou assistance technique, contactez-nous à l'adresse ${email}.`,
    footerLegal: 'Facture émise électroniquement et valable sans signature manuscrite.',
    statuses: {
      PAID: 'Payée',
      SHIPPED: 'Expédiée',
      IN_TRANSIT: 'En transit',
      DELIVERED: 'Livrée',
      PROCESSING: 'En préparation',
      AT_PICKUP_POINT: 'Au point de retrait',
      CANCELLED: 'Annulée',
      PENDING: 'En attente de paiement',
    },
    paymentMethods: {
      BANK_TRANSFER: 'Virement bancaire',
      STRIPE: 'Carte bancaire',
      PAYPAL: 'PayPal',
    },
  },
  de: {
    invoiceHeading: 'RECHNUNG',
    sectionCustomerTitle: 'Bestell- & Rechnungsdetails',
    invoiceNumber: 'Rechnungs-Nr.:',
    issueDate: 'Rechnungsdatum:',
    paymentMethod: 'Zahlungsart:',
    orderStatus: 'Bestellstatus:',
    billedTo: 'Rechnungsadresse:',
    finalConsumer: 'Privatkunde',
    taxIdLabel: 'USt-IdNr. / UID:',
    emailLabel: 'E-Mail:',
    phoneLabel: 'Tel.:',
    colItem: 'Artikel / Beschreibung',
    colQty: 'Menge',
    colUnitPrice: 'Einzelpreis',
    colTotal: 'Gesamt',
    defaultItemTitle: 'Artikel',
    freeLabel: 'Kostenlos',
    subtotal: 'Zwischensumme:',
    shipping: 'Versandkosten:',
    vatIncluded: (rate: number) => `Inkl. MwSt. (${rate}%):`,
    invoiceTotal: 'Rechnungsbetrag:',
    footerThanks: 'Vielen Dank für Ihren Einkauf und Ihr Vertrauen!',
    footerContact: (email: string) =>
      `Bei Fragen oder für technische Unterstützung erreichen Sie uns jederzeit unter ${email}.`,
    footerLegal: 'Elektronisch erstellte Rechnung – ohne Unterschrift gültig.',
    statuses: {
      PAID: 'Bezahlt',
      SHIPPED: 'Versandt',
      IN_TRANSIT: 'Unterwegs',
      DELIVERED: 'Zugestellt',
      PROCESSING: 'In Bearbeitung',
      AT_PICKUP_POINT: 'An Abholstation',
      CANCELLED: 'Storniert',
      PENDING: 'Zahlung ausstehend',
    },
    paymentMethods: {
      BANK_TRANSFER: 'Banküberweisung',
      STRIPE: 'Kredit- / Debitkarte',
      PAYPAL: 'PayPal',
    },
  },
};

const formatDate = (date: Date, locale: AppLocale): string => {
  const formatted = new Intl.DateTimeFormat(locale === 'de' ? 'de-CH' : 'fr-CH', {
    dateStyle: 'long',
  }).format(date);
  return pdfSafeText(formatted);
};

export async function generateInvoicePDF(
  order: any,
  explicitLocale?: string
): Promise<Buffer> {
  let metadata: any = {};
  if (order?.destinationAddress) {
    try {
      metadata =
        typeof order.destinationAddress === 'string'
          ? JSON.parse(order.destinationAddress)
          : order.destinationAddress;
    } catch {
      metadata = {};
    }
  }

  const locale = normalizeLocale(explicitLocale || metadata?.locale);
  const labels = LABELS[locale];

  let logoBuffer: Buffer | null = null;
  let storeName = 'WÄLTI SHOP';
  let companyName = 'WÄLTI SHOP';
  let companyAddress = 'Steinstrasse 52, 8106 Adlikon b. Regensdorf';
  let companyEmail = 'info@waeltishop.com';
  let vatRate = 8.1;
  let baseCurrencyOptions: CurrencyOptions = defaultCurrencyOptions;
  let baseCurrency = 'CHF';
  let defaultExchangeRate = resolveChfToEurRate(undefined);

  try {
    const settingsDb = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            'HEADER_LOGO_IMAGE',
            'STYLE2_LOGO',
            'STORE_NAME',
            'NEXT_PUBLIC_STORE_NAME',
            'CONTACT_ADDRESS',
            'FOOTER_ADDRESS_1',
            'CONTACT_EMAIL_DISPLAY',
            'FOOTER_SUPPORT_EMAIL',
            'DEFAULT_VAT_RATE',
            'currency',
            'CHF_TO_EUR_RATE',
            'currencySymbol',
            'currencyPosition',
            'thousandSeparator',
            'decimalSeparator',
          ],
        },
      },
    });
    const sMap = settingsDb.reduce(
      (acc, s) => ({ ...acc, [s.key]: s.value }),
      {} as Record<string, string>
    );

    if (sMap.STORE_NAME) storeName = sMap.STORE_NAME;
    else if (sMap.NEXT_PUBLIC_STORE_NAME) storeName = sMap.NEXT_PUBLIC_STORE_NAME;
    companyName = storeName;

    if (sMap.CONTACT_ADDRESS) companyAddress = sMap.CONTACT_ADDRESS;
    else if (sMap.FOOTER_ADDRESS_1) companyAddress = sMap.FOOTER_ADDRESS_1;

    if (sMap.CONTACT_EMAIL_DISPLAY) companyEmail = sMap.CONTACT_EMAIL_DISPLAY;
    else if (sMap.FOOTER_SUPPORT_EMAIL) companyEmail = sMap.FOOTER_SUPPORT_EMAIL;

    const parsedVat = Number(sMap.DEFAULT_VAT_RATE);
    if (Number.isFinite(parsedVat) && parsedVat > 0 && parsedVat <= 30) {
      vatRate = parsedVat;
    }

    baseCurrency = sMap.currency || 'CHF';
    defaultExchangeRate = resolveChfToEurRate(sMap.CHF_TO_EUR_RATE);
    baseCurrencyOptions = {
      currencySymbol: sMap.currencySymbol || defaultCurrencyOptions.currencySymbol,
      currencyPosition:
        (sMap.currencyPosition as CurrencyOptions['currencyPosition']) ||
        defaultCurrencyOptions.currencyPosition,
      thousandSeparator:
        sMap.thousandSeparator !== undefined
          ? sMap.thousandSeparator
          : defaultCurrencyOptions.thousandSeparator,
      decimalSeparator: sMap.decimalSeparator || defaultCurrencyOptions.decimalSeparator,
    };

    // Remote logo attempt (PNG or JPEG only — PDFKit does not embed WebP/SVG)
    const logoSetting = sMap['HEADER_LOGO_IMAGE'] || sMap['STYLE2_LOGO'];
    if (logoSetting && /^https?:\/\//i.test(logoSetting)) {
      try {
        const res = await fetch(logoSetting, {
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const ab = await res.arrayBuffer();
          const candidate = Buffer.from(ab);
          if (isSupportedImageBuffer(candidate)) {
            logoBuffer = candidate;
          }
        }
      } catch (err) {
        console.warn('Failed to fetch remote logo for PDF invoice:', err);
      }
    }
  } catch {
    // Fallback to defaults
  }

  // Local high-res WÄLTI SHOP PNG fallback
  if (!logoBuffer) {
    const localLogoPath = path.join(process.cwd(), 'public', 'logo.png');
    try {
      if (fs.existsSync(localLogoPath)) {
        const candidate = fs.readFileSync(localLogoPath);
        if (isSupportedImageBuffer(candidate)) {
          logoBuffer = candidate;
        }
      }
    } catch {
      // Ignore read failure; text header fallback will render storeName
    }
  }

  const orderCurrency: SupportedCurrency = normalizeCurrency(
    metadata?.displayCurrency || baseCurrency
  );
  const orderExchangeRate = resolveChfToEurRate(
    metadata?.exchangeRate ?? defaultExchangeRate
  );
  const currencyOptions = getCurrencyOptionsFor(orderCurrency, baseCurrencyOptions);

  const formatMoney = (amountChf: number): string => {
    const converted = convertFromChf(amountChf, orderCurrency, orderExchangeRate);
    return pdfSafeText(formatPriceNumber(converted, currencyOptions));
  };

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Customer details extraction
      let customerName = labels.finalConsumer;
      let customerEmail = order.user?.email || '';
      let customerPhone = '';
      let customerNif = '';
      let customerAddress = '';
      let shippingCost = 0;
      let shippingMethodName = '';

      const billing = metadata?.billing || metadata?.shipping;
      if (billing) {
        const fullName = `${billing.firstName || ''} ${billing.lastName || ''}`.trim();
        customerName = billing.company
          ? fullName
            ? `${billing.company} (${fullName})`
            : billing.company
          : fullName || customerName;
        customerEmail = billing.email || customerEmail;
        customerPhone = billing.phone || '';
        customerNif = billing.nif || billing.taxId || metadata?.nif || '';
        const street = [billing.address1, billing.address2, billing.address]
          .filter(Boolean)
          .join(', ');
        const cityPostal = [billing.postalCode, billing.zipCode, billing.city]
          .filter(Boolean)
          .join(' ');
        customerAddress = [street, cityPostal, billing.country]
          .filter(Boolean)
          .join('\n')
          .trim();
      }

      if (typeof metadata?.shippingCost === 'number') {
        shippingCost = metadata.shippingCost;
      }
      if (metadata?.shippingMethodName) {
        shippingMethodName = String(metadata.shippingMethodName);
      }

      generateHeader(
        doc,
        logoBuffer,
        storeName,
        companyName,
        companyAddress,
        companyEmail,
        labels
      );
      generateCustomerInformation(
        doc,
        order,
        locale,
        labels,
        customerName,
        customerEmail,
        customerPhone,
        customerNif,
        customerAddress
      );
      generateInvoiceTable(
        doc,
        order,
        shippingCost,
        shippingMethodName,
        vatRate,
        formatMoney,
        labels
      );
      generateFooter(doc, companyEmail, labels);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function generateHeader(
  doc: typeof PDFDocument,
  logoBuffer: Buffer | null,
  storeName: string,
  companyName: string,
  companyAddress: string,
  companyEmail: string,
  labels: InvoiceLabels
) {
  const headerTop = 45;

  if (logoBuffer) {
    try {
      doc.image(logoBuffer, 50, headerTop, {
        width: 140,
        height: 45,
        fit: [140, 45],
      });
    } catch {
      doc
        .fillColor('#e11d48')
        .fontSize(18)
        .font('Helvetica-Bold')
        .text(storeName, 50, headerTop + 10);
    }
  } else {
    doc
      .fillColor('#e11d48')
      .fontSize(18)
      .font('Helvetica-Bold')
      .text(storeName, 50, headerTop + 10);
  }

  doc
    .fillColor('#1e293b')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text(labels.invoiceHeading, 200, headerTop, { align: 'right' })
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#334155')
    .text(pdfSafeText(companyName), 200, headerTop + 26, { align: 'right' })
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#64748b')
    .text(pdfSafeText(companyAddress), 200, headerTop + 38, { align: 'right' })
    .text(`${labels.emailLabel} ${companyEmail} | waeltishop.com`, 200, headerTop + 50, {
      align: 'right',
    })
    .moveDown();
}

function generateCustomerInformation(
  doc: typeof PDFDocument,
  order: any,
  locale: AppLocale,
  labels: InvoiceLabels,
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  customerNif: string,
  customerAddress: string
) {
  doc
    .fillColor('#1e293b')
    .font('Helvetica-Bold')
    .fontSize(14)
    .text(labels.sectionCustomerTitle, 50, 130);

  generateHr(doc, 148);

  const top = 160;
  const orderCode = String(order.id || '').slice(-6).toUpperCase();
  const paymentLabel =
    labels.paymentMethods[String(order.paymentMethod || '').toUpperCase()] ||
    String(order.paymentMethod || 'N/A');
  const statusLabel =
    labels.statuses[String(order.status || '').toUpperCase()] ||
    labels.statuses.PENDING;

  // Left Column: Order details
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.invoiceNumber, 50, top)
    .font('Helvetica-Bold')
    .fillColor('#1e293b')
    .text(`WS-${orderCode}`, 155, top)

    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.issueDate, 50, top + 15)
    .font('Helvetica')
    .fillColor('#1e293b')
    .text(formatDate(new Date(order.createdAt || Date.now()), locale), 155, top + 15)

    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.paymentMethod, 50, top + 30)
    .font('Helvetica-Bold')
    .fillColor('#e11d48')
    .text(pdfSafeText(paymentLabel), 155, top + 30)

    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.orderStatus, 50, top + 45)
    .font('Helvetica')
    .fillColor('#1e293b')
    .text(pdfSafeText(statusLabel), 155, top + 45);

  // Right Column: Client details
  doc
    .font('Helvetica-Bold')
    .fillColor('#64748b')
    .fontSize(9)
    .text(labels.billedTo, 320, top)
    .font('Helvetica-Bold')
    .fillColor('#1e293b')
    .fontSize(10)
    .text(pdfSafeText(customerName), 320, top + 13)
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#334155');

  let currentY = top + 27;

  if (customerNif) {
    doc.text(`${labels.taxIdLabel} ${pdfSafeText(customerNif)}`, 320, currentY);
    currentY += 13;
  }

  if (customerEmail) {
    doc.text(`${labels.emailLabel} ${pdfSafeText(customerEmail)}`, 320, currentY);
    currentY += 13;
  }

  if (customerPhone) {
    doc.text(`${labels.phoneLabel} ${pdfSafeText(customerPhone)}`, 320, currentY);
    currentY += 13;
  }

  if (customerAddress) {
    doc.text(pdfSafeText(customerAddress.replace(/\n/g, ', ')), 320, currentY, {
      width: 230,
    });
  }

  generateHr(doc, 240);
}

function generateInvoiceTable(
  doc: typeof PDFDocument,
  order: any,
  shippingCost: number,
  shippingMethodName: string,
  vatRate: number,
  formatMoney: (amountChf: number) => string,
  labels: InvoiceLabels
) {
  const invoiceTableTop = 265;

  doc.font('Helvetica-Bold').fontSize(9).fillColor('#1e293b');
  generateTableRow(
    doc,
    invoiceTableTop,
    labels.colItem,
    labels.colQty,
    labels.colUnitPrice,
    labels.colTotal
  );
  generateHr(doc, invoiceTableTop + 18);
  doc.font('Helvetica').fontSize(9).fillColor('#334155');

  let position = invoiceTableTop + 26;

  if (Array.isArray(order.orderItems) && order.orderItems.length > 0) {
    for (let i = 0; i < order.orderItems.length; i++) {
      if (position > 650) {
        doc.addPage();
        position = 60;
      }

      const item = order.orderItems[i];
      const title = pdfSafeText(item.product?.title || labels.defaultItemTitle);
      const quantity = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const lineTotal = quantity * price;

      generateTableRow(
        doc,
        position,
        title.length > 48 ? title.substring(0, 48) + '...' : title,
        quantity.toString(),
        formatMoney(price),
        formatMoney(lineTotal)
      );

      generateHr(doc, position + 18);
      position += 26;
    }
  }

  const subTotal =
    order.orderItems?.reduce(
      (sum: number, it: any) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1),
      0
    ) || Number(order.total) || 0;

  const shippingLabel =
    shippingCost === 0
      ? `${labels.freeLabel}${shippingMethodName ? ` (${pdfSafeText(shippingMethodName)})` : ''}`
      : formatMoney(shippingCost);

  const orderTotal = Number(order.total) || 0;
  const netBase = orderTotal / (1 + vatRate / 100);
  const vatAmount = orderTotal - netBase;

  let totalsY = position + 15;
  if (totalsY > 610) {
    doc.addPage();
    totalsY = 60;
  }

  doc.font('Helvetica').fontSize(9).fillColor('#64748b');
  doc.text(labels.subtotal, 310, totalsY, { width: 130, align: 'right' });
  doc
    .font('Helvetica')
    .fillColor('#1e293b')
    .text(formatMoney(subTotal), 450, totalsY, { width: 100, align: 'right' });

  totalsY += 16;
  doc
    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.shipping, 310, totalsY, { width: 130, align: 'right' });
  doc
    .font('Helvetica')
    .fillColor('#1e293b')
    .text(shippingLabel, 450, totalsY, { width: 100, align: 'right' });

  totalsY += 16;
  doc
    .font('Helvetica')
    .fillColor('#64748b')
    .text(labels.vatIncluded(vatRate), 310, totalsY, { width: 130, align: 'right' });
  doc
    .font('Helvetica')
    .fillColor('#1e293b')
    .text(formatMoney(vatAmount), 450, totalsY, { width: 100, align: 'right' });

  totalsY += 20;
  generateHr(doc, totalsY - 4);
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#e11d48');
  doc.text(labels.invoiceTotal, 300, totalsY, { width: 140, align: 'right' });
  doc.text(formatMoney(orderTotal), 450, totalsY, { width: 100, align: 'right' });
  doc.font('Helvetica');
}

function generateFooter(
  doc: typeof PDFDocument,
  companyEmail: string,
  labels: InvoiceLabels
) {
  doc
    .fontSize(9)
    .font('Helvetica-Bold')
    .fillColor('#1e293b')
    .text(labels.footerThanks, 50, 695, { align: 'center', width: 500 })
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#64748b')
    .text(labels.footerContact(companyEmail), 50, 710, {
      align: 'center',
      width: 500,
    })
    .text(labels.footerLegal, 50, 722, { align: 'center', width: 500 });
}

function generateTableRow(
  doc: typeof PDFDocument,
  y: number,
  item: string,
  quantity: string,
  unitCost: string,
  lineTotal: string
) {
  doc
    .text(item, 50, y, { width: 270 })
    .text(quantity, 325, y, { width: 45, align: 'right' })
    .text(unitCost, 375, y, { width: 85, align: 'right' })
    .text(lineTotal, 465, y, { width: 85, align: 'right' });
}

function generateHr(doc: typeof PDFDocument, y: number) {
  doc
    .strokeColor('#e2e8f0')
    .lineWidth(1)
    .moveTo(50, y)
    .lineTo(550, y)
    .stroke();
}
