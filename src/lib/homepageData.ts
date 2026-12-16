import prisma from '@/lib/prisma';
import { unstable_cache } from 'next/cache';
import { decodeHtmlEntities } from '@/lib/text';
import { localizeCategoryName, localizeProductTitle, isGerman } from '@/lib/catalogTranslation';
import { getCategoryCanonicalPath } from '@/lib/categories';
import { localizePath } from '@/lib/i18nRouting';

export { decodeHtmlEntities };

export interface ExplorerCategoryItem {
  id: string;
  name: string;
  slug: string;
  href: string;
  desc: string;
  image: string;
  count: number;
}

export interface BrandShowcaseItem {
  id: string;
  name: string;
  slug: string;
  href: string;
  count: number;
  image: string;
}

export type TechTabBucket = 'smartphones' | 'smartwatches' | 'laptops' | 'tablets';

export interface HomepageProductItem {
  id: string;
  title: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  discountLabel?: string | null;
  categorySlug?: string;
  categoryName?: string;
  allCategories?: string;
  categories?: { name: string; slug: string }[];
  tabBucket: TechTabBucket;
  isPromo: boolean;
}

export interface HomepageCatalogData {
  explorerCategories: ExplorerCategoryItem[];
  brandItems: BrandShowcaseItem[];
  promoProducts: HomepageProductItem[];
  featuredProducts: HomepageProductItem[];
}

export function normalizeBrandName(name: string): string {
  if (!name) return '';
  const trimmed = name.trim();
  const upper = trimmed.toUpperCase();
  if (upper === 'SAMSUMG') return 'Samsung';
  if (upper === 'CROSSCOLL') return 'Crosscall';
  if (upper === 'SAMSUNG') return 'Samsung';
  if (upper === 'APPLE') return 'Apple';
  if (upper === 'HUAWEI') return 'Huawei';
  if (upper === 'XIAOMI') return 'Xiaomi';
  if (upper === 'MOTOROLA') return 'Motorola';
  if (upper === 'HONOR') return 'Honor';
  if (upper === 'VIVO') return 'Vivo';
  if (upper === 'CROSSCALL') return 'Crosscall';
  if (upper === 'EMPORIA') return 'Emporia';
  return trimmed;
}

function classifyTechBucket(
  title: string,
  categories: { name: string; slug: string | null }[]
): TechTabBucket {
  const lowerTitle = title.toLowerCase();
  const slugs = categories.map((c) => (c.slug || '').toLowerCase());

  const isTablet =
    slugs.some((s) => ['tablette-2', 'samsung', 'tcl', 'crosscoll'].includes(s)) ||
    lowerTitle.includes('ipad') ||
    lowerTitle.includes('tablette') ||
    lowerTitle.includes('galaxy tab') ||
    lowerTitle.includes('nxtpaper');

  if (isTablet) return 'tablets';

  const isSmartwatch = slugs.some((s) =>
    ['smartwatches-montres-de-sport', 'smartwatches', 'apple-watch'].includes(s)
  );
  if (isSmartwatch) return 'smartwatches';

  const isLaptop = slugs.some((s) =>
    ['ordinateur-portable', 'macbook', 'notebook'].includes(s)
  );
  if (isLaptop) return 'laptops';

  return 'smartphones';
}

function extractModelKey(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\b(\d+\s*(gb|go|tb|to|mm|ml)|ram|ssd|5g|4g|wifi|wi-fi|cellular|esim|2 esim|global)\b/gi, ' ')
    .replace(
      /\b(noir|black|blanc|white|silver|argent|gris|grey|gray|bleu|blue|rouge|red|rose|pink|gold|or|vert|green|violet|purple|starlight|midnight|space black|titanium|titane)\b/gi,
      ' '
    )
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.slice(0, 3).join(' ') || title.toLowerCase();
}

function diversifyWithinGroup<T extends { title: string; images: string[] }>(items: T[]): T[] {
  if (items.length <= 1) return items;

  const sorted = [...items].sort((a, b) => {
    const imgScoreA = a.images.length > 0 ? 1 : 0;
    const imgScoreB = b.images.length > 0 ? 1 : 0;
    return imgScoreB - imgScoreA;
  });

  const modelGroups = new Map<string, T[]>();
  for (const item of sorted) {
    const key = extractModelKey(item.title);
    const group = modelGroups.get(key);
    if (group) group.push(item);
    else modelGroups.set(key, [item]);
  }

  const queues = Array.from(modelGroups.values());
  const result: T[] = [];
  let index = 0;
  let remaining = true;

  while (remaining) {
    remaining = false;
    for (const queue of queues) {
      if (index < queue.length) {
        result.push(queue[index]);
        remaining = true;
      }
    }
    index++;
  }

  return result;
}

function interleaveByKey<T extends { title: string; images: string[] }>(
  items: T[],
  getKey: (item: T) => string,
  preferredOrder?: string[]
): T[] {
  if (items.length <= 1) return items;

  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = getKey(item) || 'other';
    const existing = groups.get(key);
    if (existing) existing.push(item);
    else groups.set(key, [item]);
  }

  const orderedKeys: string[] = [];
  if (preferredOrder) {
    for (const key of preferredOrder) {
      if (groups.has(key)) orderedKeys.push(key);
    }
  }
  for (const key of groups.keys()) {
    if (!orderedKeys.includes(key)) orderedKeys.push(key);
  }

  const queues = orderedKeys.map((key) => diversifyWithinGroup(groups.get(key) || []));
  const result: T[] = [];
  let index = 0;
  let remaining = true;

  while (remaining) {
    remaining = false;
    for (const queue of queues) {
      if (index < queue.length) {
        result.push(queue[index]);
        remaining = true;
      }
    }
    index++;
  }

  return result;
}

function pickProductSubKey(p: HomepageProductItem, excludeSlugs: string[] = []): string {
  const cats = p.categories || [];
  const specific = cats.find((c) => c.slug && !excludeSlugs.includes(c.slug));
  if (specific?.slug) return specific.slug;
  return p.categorySlug || p.tabBucket;
}

const PRIORITY_CATEGORY_SPECS: Array<{
  slugs: string[];
  label: string;
  labelDe: string;
  desc: string;
  descDe: string;
}> = [
  {
    slugs: ['smartphones'],
    label: 'Smartphones',
    labelDe: 'Smartphones',
    desc: 'Apple, Samsung, Xiaomi...',
    descDe: 'Apple, Samsung, Xiaomi...',
  },
  {
    slugs: ['smartwatches-montres-de-sport', 'smartwatches'],
    label: 'Smartwatches',
    labelDe: 'Smartwatches',
    desc: 'Apple Watch & Sport',
    descDe: 'Apple Watch & Sportuhren',
  },
  {
    slugs: ['notebook'],
    label: 'Notebooks',
    labelDe: 'Notebooks',
    desc: 'PC Portables HP, Lenovo...',
    descDe: 'HP, Lenovo Laptops...',
  },
  {
    slugs: ['macbook'],
    label: 'MacBook',
    labelDe: 'MacBook',
    desc: 'MacBook Air & Pro',
    descDe: 'MacBook Air & Pro',
  },
  {
    slugs: ['smartphone-gaming'],
    label: 'Smartphone Gaming',
    labelDe: 'Gaming-Smartphones',
    desc: 'Red Magic & Performance',
    descDe: 'Red Magic & Performance',
  },
  {
    slugs: ['tablette-2'],
    label: 'Tablettes',
    labelDe: 'Tablets',
    desc: 'iPad Pro, Galaxy Tab, TCL',
    descDe: 'iPad Pro, Galaxy Tab, TCL',
  },
];

const PRIORITY_BRAND_SPECS: Array<{ slug: string; label: string }> = [
  { slug: 'apple-tablette-2', label: 'Apple' },
  { slug: 'samsumg', label: 'Samsung' },
  { slug: 'xiaomi', label: 'Xiaomi' },
  { slug: 'vivo', label: 'Vivo' },
  { slug: 'huawei', label: 'Huawei' },
  { slug: 'motorola', label: 'Motorola' },
  { slug: 'honor', label: 'Honor' },
  { slug: 'crosscall', label: 'Crosscall' },
];

const getCachedRawHomepageCatalog = unstable_cache(
  async () => {
    return Promise.all([
      prisma.category.findMany({
        include: {
          _count: {
            select: {
              products: {
                where: { isDeleted: false },
              },
            },
          },
          products: {
            where: { isDeleted: false },
            orderBy: { createdAt: 'desc' },
            take: 3,
            select: { images: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.product.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          compareAtPrice: true,
          images: true,
          discountLabel: true,
          isBestSeller: true,
          categories: { select: { name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
  },
  ['homepage-catalog-raw'],
  { tags: ['products', 'categories'], revalidate: 3600 }
);

export async function getHomepageCatalogData(locale: string = 'fr'): Promise<HomepageCatalogData> {
  const de = isGerman(locale);
  try {
    const [rawCategories, allDbProds] = await getCachedRawHomepageCatalog();

    const nonEmptyCategories = rawCategories.filter(
      (c) => c._count.products > 0 && Boolean(c.slug)
    );
    const bySlug = new Map(
      nonEmptyCategories.map((c) => [(c.slug || '').toLowerCase(), c])
    );

    const resolveCategoryImage = (cat: (typeof rawCategories)[number]): string => {
      for (const prod of cat.products) {
        if (prod.images && prod.images[0]) return prod.images[0];
      }
      return '';
    };

    const explorerCategories: ExplorerCategoryItem[] = [];
    const usedCategoryIds = new Set<string>();

    for (const spec of PRIORITY_CATEGORY_SPECS) {
      const matched = spec.slugs
        .map((s) => bySlug.get(s))
        .find((c) => c && !usedCategoryIds.has(c.id));

      if (matched && matched.slug) {
        usedCategoryIds.add(matched.id);
        const catPath = await getCategoryCanonicalPath(matched, rawCategories);
        explorerCategories.push({
          id: matched.id,
          name: de ? spec.labelDe : spec.label,
          slug: matched.slug,
          href: localizePath(catPath, locale),
          desc: de ? spec.descDe : spec.desc,
          image: resolveCategoryImage(matched),
          count: matched._count.products,
        });
      }
    }

    if (explorerCategories.length < 6) {
      const remaining = [...nonEmptyCategories].sort(
        (a, b) => b._count.products - a._count.products
      );
      for (const cat of remaining) {
        if (explorerCategories.length >= 6) break;
        if (!cat.slug || usedCategoryIds.has(cat.id)) continue;
        usedCategoryIds.add(cat.id);
        const catPath = await getCategoryCanonicalPath(cat, rawCategories);
        explorerCategories.push({
          id: cat.id,
          name: localizeCategoryName(cat.name, cat.slug, locale),
          slug: cat.slug,
          href: localizePath(catPath, locale),
          desc: de ? 'Auswahl entdecken' : 'Découvrir la sélection',
          image: resolveCategoryImage(cat),
          count: cat._count.products,
        });
      }
    }

    const brandItems: BrandShowcaseItem[] = [];
    for (const spec of PRIORITY_BRAND_SPECS) {
      const matched = bySlug.get(spec.slug);
      if (matched && matched.slug && matched._count.products > 0) {
        const brandPath = await getCategoryCanonicalPath(matched, rawCategories);
        brandItems.push({
          id: matched.id,
          name: spec.label,
          slug: matched.slug,
          href: localizePath(brandPath, locale),
          count: matched._count.products,
          image: resolveCategoryImage(matched),
        });
      }
    }

    const mappedProducts: HomepageProductItem[] = allDbProds.map((p) => {
      const hasDiscountPrice = Boolean(p.compareAtPrice && p.compareAtPrice > p.price);
      const computedLabel =
        p.discountLabel && p.discountLabel.trim() !== ''
          ? p.discountLabel.trim()
          : hasDiscountPrice && p.compareAtPrice
          ? `-${Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)}%`
          : null;
      const isPromo = Boolean(hasDiscountPrice || computedLabel);

      const normalizedCats = p.categories.map((c) => ({
        name: localizeCategoryName(normalizeBrandName(c.name), c.slug, locale),
        slug: c.slug || '',
      }));

      return {
        id: p.id,
        title: localizeProductTitle(p.title, locale),
        slug: p.slug,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        images: p.images || [],
        discountLabel: computedLabel,
        categorySlug: normalizedCats[0]?.slug || '',
        categoryName: normalizedCats[0]?.name || '',
        categories: normalizedCats,
        allCategories: normalizedCats.map((c) => `${c.name} ${c.slug}`).join(' '),
        tabBucket: classifyTechBucket(p.title, p.categories),
        isPromo,
      };
    });

    // 1. Dedicated mixed promo products block (interleaved across brands/categories & models)
    const rawPromos = mappedProducts.filter((p) => p.isPromo);
    const promoProducts = interleaveByKey(rawPromos, (p) =>
      pickProductSubKey(p, ['smartphones', 'tablette-2', 'ordinateur-portable'])
    );

    // 2. Diversified catalog buckets for the Category Tabs section
    const smartphonePool = interleaveByKey(
      mappedProducts.filter((p) => p.tabBucket === 'smartphones'),
      (p) => pickProductSubKey(p, ['smartphones']),
      ['apple-tablette-2', 'samsumg', 'xiaomi', 'vivo', 'huawei', 'motorola', 'smartphone-gaming', 'honor', 'crosscall']
    ).slice(0, 20);

    const smartwatchPool = diversifyWithinGroup(
      mappedProducts.filter((p) => p.tabBucket === 'smartwatches')
    ).slice(0, 20);

    const laptopPool = interleaveByKey(
      mappedProducts.filter((p) => p.tabBucket === 'laptops'),
      (p) => pickProductSubKey(p, ['ordinateur-portable']),
      ['macbook', 'notebook']
    ).slice(0, 20);

    const tabletPool = interleaveByKey(
      mappedProducts.filter((p) => p.tabBucket === 'tablets'),
      (p) => pickProductSubKey(p, ['tablette-2']),
      ['apple-tablette-2', 'samsung', 'tcl', 'crosscoll']
    ).slice(0, 16);

    // 3. Strictly interleave across the 4 categories so "Tous" always presents a clean mix
    const bucketQueues = [smartphonePool, smartwatchPool, laptopPool, tabletPool];
    const featuredProducts: HomepageProductItem[] = [];
    const seenFeaturedIds = new Set<string>();
    const maxLen = Math.max(...bucketQueues.map((q) => q.length), 0);

    for (let i = 0; i < maxLen; i++) {
      for (const queue of bucketQueues) {
        const item = queue[i];
        if (item && !seenFeaturedIds.has(item.id)) {
          seenFeaturedIds.add(item.id);
          featuredProducts.push(item);
        }
      }
    }

    return {
      explorerCategories,
      brandItems,
      promoProducts,
      featuredProducts,
    };
  } catch (error) {
    console.error('Failed to load homepage catalog data:', error);
    return {
      explorerCategories: [],
      brandItems: [],
      promoProducts: [],
      featuredProducts: [],
    };
  }
}
