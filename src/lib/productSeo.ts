import { decodeHtmlEntities } from '@/lib/text';
import { localizeProductTitle } from '@/lib/catalogTranslation';
import { formatPriceNumber } from '@/lib/formatPrice';
import { getCurrencyOptionsFor, SupportedCurrency } from '@/lib/currency';

export interface ProductSeoInput {
  title: string;
  price?: number;
  shortDescription?: string | null;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaTitleDe?: string | null;
  metaDescriptionDe?: string | null;
  categories?: Array<{ name?: string | null; slug?: string | null }> | null;
  brand?: { name?: string | null } | null;
}

export function stripHtmlToText(html?: string | null): string {
  if (!html) return '';
  return decodeHtmlEntities(html.replace(/<[^>]*>?/gm, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncateAtWord(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLen * 0.5) ? sliced.slice(0, lastSpace) : sliced;
  return cut.replace(/[\s,.;:–\-|/()]+$/g, '').trim();
}

export function formatSeoPrice(
  amount: number,
  currency: SupportedCurrency = 'CHF'
): string {
  const opts = getCurrencyOptionsFor(currency);
  return formatPriceNumber(amount, opts).replace(/\u00A0/g, ' ').trim();
}

export function detectProductVertical(
  title: string,
  categories?: Array<{ name?: string | null; slug?: string | null }> | null
): { fr: string; de: string } {
  const catText = (categories || [])
    .map((c) => `${c.slug || ''} ${c.name || ''}`)
    .join(' ')
    .toLowerCase();
  const combined = `${title} ${catText}`.toLowerCase();

  if (combined.includes('gaming') && (combined.includes('phone') || combined.includes('magic'))) {
    return { fr: 'Smartphone Gaming', de: 'Gaming-Smartphone' };
  }
  if (
    combined.includes('watch') ||
    combined.includes('montre') ||
    combined.includes('sportuhr') ||
    combined.includes('smartwatch')
  ) {
    return { fr: 'Montre Connectée', de: 'Smartwatch' };
  }
  if (combined.includes('macbook')) {
    return { fr: 'MacBook', de: 'MacBook' };
  }
  if (
    combined.includes('laptop') ||
    combined.includes('notebook') ||
    combined.includes('ordinateur') ||
    combined.includes('thinkpad') ||
    combined.includes('ideapad') ||
    combined.includes('yoga') ||
    combined.includes('zenbook') ||
    combined.includes('vivobook') ||
    combined.includes('probook') ||
    combined.includes('elitebook') ||
    combined.includes('omnibook') ||
    combined.includes('spectre') ||
    combined.includes('pavilion')
  ) {
    return { fr: 'PC Portable', de: 'Laptop' };
  }
  if (
    combined.includes('ipad') ||
    combined.includes('tablette') ||
    combined.includes('tablet') ||
    combined.includes('galaxy tab')
  ) {
    return { fr: 'Tablette', de: 'Tablet' };
  }
  if (
    combined.includes('smartphone') ||
    combined.includes('iphone') ||
    combined.includes('galaxy') ||
    combined.includes('redmi') ||
    combined.includes('poco') ||
    combined.includes('xiaomi') ||
    combined.includes('pixel') ||
    combined.includes('honor') ||
    combined.includes('vivo') ||
    combined.includes('motorola') ||
    combined.includes('razr') ||
    combined.includes('crosscall') ||
    combined.includes('huawei')
  ) {
    return { fr: 'Smartphone', de: 'Smartphone' };
  }
  return { fr: 'High-Tech', de: 'High-Tech' };
}

const BRAND_CASING_RULES: Array<[RegExp, string]> = [
  [/\bAPPLE\b/g, 'Apple'],
  [/\bSAMSUNG\b/g, 'Samsung'],
  [/\bLENOVO\b/g, 'Lenovo'],
  [/\bXIAOMI\b/g, 'Xiaomi'],
  [/\bHUAWEI\b/g, 'Huawei'],
  [/\bMOTOROLA\b/g, 'Motorola'],
  [/\bHONOR\b/g, 'Honor'],
  [/\bNUBIA\b/g, 'Nubia'],
  [/\bCROSSCALL\b/g, 'Crosscall'],
  [/\bGARMIN\b/g, 'Garmin'],
  [/\bASUS\b/g, 'Asus'],
  [/\bACER\b/g, 'Acer'],
];

export function cleanSeoProductName(
  rawTitle: string,
  maxLen: number,
  locale: string = 'fr'
): string {
  let clean = decodeHtmlEntities(localizeProductTitle(rawTitle, locale))
    .replace(/\s+/g, ' ')
    .trim();

  for (const [re, replacement] of BRAND_CASING_RULES) {
    clean = clean.replace(re, replacement);
  }

  if (clean.length > maxLen) {
    clean = clean
      .replace(/\s*,?\s*Standard Glass\b/gi, '')
      .replace(/\s*\(Global(?:\s+Version)?\)/gi, '')
      .replace(/\s*Wi-Fi\s*\+\s*Cellular\s*\(5G\)/gi, ' 5G')
      .replace(/\s+Convertible\s+Laptop\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return truncateAtWord(clean, maxLen);
}

export function generateProductMetaTitle(
  product: ProductSeoInput,
  locale: string = 'fr',
  storeName: string = 'WÄLTI SHOP'
): string {
  const isDe = locale === 'de';
  const brandSuffix = ` | ${storeName}`;
  const maxBase = Math.max(20, 60 - brandSuffix.length);
  const fullClean = cleanSeoProductName(product.title, 120, locale);
  const vertical = detectProductVertical(fullClean, product.categories);
  const vLabel = isDe ? vertical.de : vertical.fr;
  const alreadyHasVertical = fullClean.toLowerCase().includes(vLabel.toLowerCase());

  const candidates: string[] = [];

  if (isDe) {
    if (!alreadyHasVertical) {
      candidates.push(`${fullClean} – ${vLabel} kaufen${brandSuffix}`);
      candidates.push(`${fullClean} – ${vLabel}${brandSuffix}`);
    }
    candidates.push(`${fullClean} kaufen${brandSuffix}`);
    candidates.push(`${fullClean}${brandSuffix}`);
  } else {
    if (!alreadyHasVertical) {
      candidates.push(`${fullClean} – ${vLabel} Suisse${brandSuffix}`);
      candidates.push(`${fullClean} – ${vLabel}${brandSuffix}`);
    }
    candidates.push(`${fullClean}${brandSuffix}`);
  }

  for (const candidate of candidates) {
    if (candidate.length <= 60) {
      return candidate;
    }
  }

  const condensed = cleanSeoProductName(product.title, maxBase, locale);
  return `${condensed}${brandSuffix}`;
}

function extractShortHighlight(product: ProductSeoInput, maxLen: number): string {
  const raw = stripHtmlToText(product.shortDescription) || stripHtmlToText(product.description);
  if (!raw) return '';
  const firstSentence = raw.split(/[.!?](?:\s|$)/)[0]?.trim() || raw;
  return truncateAtWord(firstSentence, maxLen);
}

export function generateProductMetaDescription(
  product: ProductSeoInput,
  locale: string = 'fr',
  formattedPrice: string,
  storeName: string = 'WÄLTI SHOP'
): string {
  const isDe = locale === 'de';
  const fullName = cleanSeoProductName(product.title, 60, locale);
  const vertical = detectProductVertical(fullName, product.categories);
  const vLabel = isDe ? vertical.de : vertical.fr;

  const prefix = isDe ? '' : 'Commandez ';
  const middle = isDe
    ? ` ab ${formattedPrice} bei ${storeName} kaufen.`
    : ` dès ${formattedPrice} sur ${storeName}.`;

  const tailPrimary = isDe
    ? ' ✓ 100% Originalware & Garantie ✓ Schneller, versicherter Versand (CH & DE).'
    : ' ✓ 100% authentique & garanti ✓ Livraison rapide et assurée en Suisse.';
  const tailCompact = isDe
    ? ' ✓ Originalware ✓ Schneller Versand (CH & DE).'
    : ' ✓ 100% authentique ✓ Livraison assurée Suisse.';

  const fitWithTail = (tail: string): string | null => {
    const fixedLen = prefix.length + middle.length + tail.length;
    const availName = 155 - fixedLen;
    if (availName < 14) return null;

    let name = cleanSeoProductName(product.title, Math.min(availName, 54), locale);
    let result = `${prefix}${name}${middle}${tail}`;

    if (result.length < 132 && !name.toLowerCase().includes(vLabel.toLowerCase())) {
      const enrichedName = `${name} (${vLabel})`;
      if (enrichedName.length <= availName) {
        name = enrichedName;
        result = `${prefix}${name}${middle}${tail}`;
      }
    }

    if (result.length < 128) {
      const remaining = 155 - result.length - 1;
      if (remaining >= 18) {
        const highlight = extractShortHighlight(product, remaining);
        if (highlight && highlight.length >= 12 && !name.toLowerCase().includes(highlight.toLowerCase())) {
          result = `${prefix}${name}${middle} ${highlight}.${tail}`;
        }
      }
    }

    return result.length <= 155 ? result : null;
  };

  const built = fitWithTail(tailPrimary) || fitWithTail(tailCompact);
  if (built) return built;

  const fallbackTail = isDe
    ? ` ab ${formattedPrice} bei ${storeName} kaufen. Versand CH & DE.`
    : ` dès ${formattedPrice} sur ${storeName}. Livraison Suisse.`;
  const maxNameFallback = Math.max(15, 155 - prefix.length - fallbackTail.length);
  const condensed = cleanSeoProductName(product.title, maxNameFallback, locale);
  return truncateAtWord(`${prefix}${condensed}${fallbackTail}`, 155);
}

const PRICE_IN_META_REGEX =
  /\bCHF\s*\d[\d'’\s]*(?:[.,]\d{2})?|\d[\d\s.]*(?:[.,]\d{2})?\s*€/i;

export function refreshPriceInMetaDescription(
  storedDesc: string,
  liveFormattedPrice: string,
  locale: string = 'fr'
): string {
  const clean = decodeHtmlEntities(storedDesc).replace(/\s+/g, ' ').trim();
  if (!clean) return clean;

  if (PRICE_IN_META_REGEX.test(clean)) {
    const replaced = clean.replace(PRICE_IN_META_REGEX, liveFormattedPrice);
    return truncateAtWord(replaced, 155);
  }

  const isDe = locale === 'de';
  const priceLead = isDe ? `Ab ${liveFormattedPrice} – ` : `Dès ${liveFormattedPrice} – `;
  if (priceLead.length + clean.length <= 155) {
    return `${priceLead}${clean}`;
  }
  const restMax = Math.max(40, 155 - priceLead.length);
  return `${priceLead}${truncateAtWord(clean, restMax)}`;
}

export function resolveProductSeoMetadata({
  product,
  locale,
  storeName,
  formattedPrice,
}: {
  product: ProductSeoInput;
  locale: string;
  storeName: string;
  formattedPrice: string;
}): { metaTitle: string; metaDescription: string } {
  const isDe = locale === 'de';
  const storedTitle = isDe ? product.metaTitleDe : product.metaTitle;
  const storedDesc = isDe ? product.metaDescriptionDe : product.metaDescription;

  const metaTitle = storedTitle?.trim()
    ? truncateAtWord(decodeHtmlEntities(storedTitle), 65)
    : generateProductMetaTitle(product, locale, storeName);

  const metaDescription = storedDesc?.trim()
    ? refreshPriceInMetaDescription(storedDesc, formattedPrice, locale)
    : generateProductMetaDescription(product, locale, formattedPrice, storeName);

  return { metaTitle, metaDescription };
}
