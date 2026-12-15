import prisma from '@/lib/prisma';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCategoryCanonicalPath, getCachedAllCategories } from '@/lib/categories';
import { getLocale } from 'next-intl/server';
import { localizePath } from '@/lib/i18nRouting';

const isUuid = (str: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

export default async function ProductCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>,
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedParams = await params;
  const rawSlug = resolvedParams.slug;
  const decodedSlug = decodeURIComponent(rawSlug);

  const orConditions: any[] = [
    { slug: decodedSlug },
    { slug: rawSlug },
  ];
  if (isUuid(rawSlug)) {
    orConditions.push({ id: rawSlug });
  }

  const category = await prisma.category.findFirst({
    where: {
      OR: orConditions,
    },
  });

  if (!category) {
    notFound();
  }

  // Option B: Redirect /product-category/[slug] to the clean root-level path (e.g. /fr/smartphones)
  const [canonicalPath, locale, resolvedSearchParams] = await Promise.all([
    getCategoryCanonicalPath(category),
    getLocale(),
    searchParams,
  ]);
  const queryParams = new URLSearchParams();
  for (const [key, value] of Object.entries(resolvedSearchParams)) {
    if (value !== undefined) {
      if (Array.isArray(value)) {
        value.forEach(v => queryParams.append(key, v));
      } else {
        queryParams.append(key, value);
      }
    }
  }

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
  permanentRedirect(localizePath(`${canonicalPath}${queryString}`, locale));
}
