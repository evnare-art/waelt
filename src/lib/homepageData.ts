import prisma from '@/lib/prisma';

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
  featuredProducts: HomepageProductItem[];
}

export function decodeHtmlEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&rsquo;|&#8217;/gi, '’')
    .replace(/&lsquo;|&#8216;/gi, '‘')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&amp;|&#0*38;/gi, '&')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&mdash;|&#8212;/gi, '—')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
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

const PRIORITY_CATEGORY_SPECS: Array<{
  slugs: string[];
  label: string;
  desc: string;
}> = [
  {
    slugs: ['smartphones'],
    label: 'Smartphones',
    desc: 'Apple, Samsung, Xiaomi...',
  },
  {
    slugs: ['smartwatches-montres-de-sport', 'smartwatches'],
    label: 'Smartwatches',
    desc: 'Apple Watch & Sport',
  },
  {
    slugs: ['notebook'],
    label: 'Notebooks',
    desc: 'PC Portables HP, Lenovo...',
  },
  {
    slugs: ['macbook'],
    label: 'MacBook',
    desc: 'MacBook Air & Pro',
  },
  {
    slugs: ['smartphone-gaming'],
    label: 'Smartphone Gaming',
    desc: 'Red Magic & Performance',
  },
  {
    slugs: ['tablette-2'],
    label: 'Tablettes',
    desc: 'iPad Pro, Galaxy Tab, TCL',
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

export async function getHomepageCatalogData(): Promise<HomepageCatalogData> {
  try {
    const [rawCategories, allDbProds] = await Promise.all([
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
        explorerCategories.push({
          id: matched.id,
          name: spec.label,
          slug: matched.slug,
          href: `/product-category/${matched.slug}`,
          desc: spec.desc,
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
        explorerCategories.push({
          id: cat.id,
          name: normalizeBrandName(cat.name),
          slug: cat.slug,
          href: `/product-category/${cat.slug}`,
          desc: `${cat._count.products} produits`,
          image: resolveCategoryImage(cat),
          count: cat._count.products,
        });
      }
    }

    const brandItems: BrandShowcaseItem[] = [];
    for (const spec of PRIORITY_BRAND_SPECS) {
      const matched = bySlug.get(spec.slug);
      if (matched && matched.slug && matched._count.products > 0) {
        brandItems.push({
          id: matched.id,
          name: spec.label,
          slug: matched.slug,
          href: `/product-category/${matched.slug}`,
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
        name: normalizeBrandName(c.name),
        slug: c.slug || '',
      }));

      return {
        id: p.id,
        title: decodeHtmlEntities(p.title),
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

    const selectedMap = new Map<string, HomepageProductItem>();

    // Prioritize promos first (up to 24)
    const promos = mappedProducts.filter((p) => p.isPromo);
    for (const item of promos.slice(0, 24)) {
      selectedMap.set(item.id, item);
    }

    // Ensure balanced coverage across all 4 High-Tech buckets (up to 16 each, prioritizing images & promos)
    const buckets: TechTabBucket[] = ['smartphones', 'smartwatches', 'laptops', 'tablets'];
    for (const bucket of buckets) {
      const bucketCandidates = mappedProducts
        .filter((p) => p.tabBucket === bucket)
        .sort((a, b) => {
          const scoreA = (a.isPromo ? 2 : 0) + (a.images.length > 0 ? 1 : 0);
          const scoreB = (b.isPromo ? 2 : 0) + (b.images.length > 0 ? 1 : 0);
          return scoreB - scoreA;
        });

      let addedForBucket = 0;
      for (const item of bucketCandidates) {
        if (addedForBucket >= 16) break;
        selectedMap.set(item.id, item);
        addedForBucket++;
      }
    }

    return {
      explorerCategories,
      brandItems,
      featuredProducts: Array.from(selectedMap.values()),
    };
  } catch (error) {
    console.error('Failed to load homepage catalog data:', error);
    return {
      explorerCategories: [],
      brandItems: [],
      featuredProducts: [],
    };
  }
}
