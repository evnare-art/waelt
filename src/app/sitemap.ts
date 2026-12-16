import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';

import { getContactSettings } from '@/actions/contactSettings';

import { SITE_URL } from '@/lib/site';
import { getCategoryCanonicalPath } from '@/lib/categories';
import { localizePath, buildHreflangLanguages } from '@/lib/i18nRouting';

function buildLocalizedEntries(
  rawPath: string,
  options: {
    lastModified: Date;
    changeFrequency: 'daily' | 'weekly' | 'monthly';
    priority: number;
  },
  baseUrl: string
): MetadataRoute.Sitemap {
  const frUrl = `${baseUrl}${localizePath(rawPath, 'fr')}`;
  const deUrl = `${baseUrl}${localizePath(rawPath, 'de')}`;
  const alternates = {
    languages: buildHreflangLanguages(rawPath, baseUrl),
  };
  return [
    { url: frUrl, ...options, alternates },
    { url: deUrl, ...options, alternates },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const contactSettings = await getContactSettings();
  const now = new Date();

  // 1. Pages statiques
  const staticPages = [
    ...buildLocalizedEntries('/', { lastModified: now, changeFrequency: 'daily', priority: 1.0 }, baseUrl),
    ...buildLocalizedEntries('/shop', { lastModified: now, changeFrequency: 'daily', priority: 0.9 }, baseUrl),
    ...buildLocalizedEntries('/blog', { lastModified: now, changeFrequency: 'weekly', priority: 0.8 }, baseUrl),
    ...buildLocalizedEntries(`/${contactSettings.slug}`, { lastModified: now, changeFrequency: 'monthly', priority: 0.5 }, baseUrl),
    ...buildLocalizedEntries('/sale', { lastModified: now, changeFrequency: 'weekly', priority: 0.8 }, baseUrl),
    ...buildLocalizedEntries('/new', { lastModified: now, changeFrequency: 'weekly', priority: 0.8 }, baseUrl),
    ...buildLocalizedEntries('/hot', { lastModified: now, changeFrequency: 'weekly', priority: 0.8 }, baseUrl),
  ];

  // 2. Produits dynamiques
  const products = await prisma.product.findMany({
    where: { isDeleted: false },
    select: { slug: true, updatedAt: true },
  });

  const productPages = products.flatMap((product) =>
    buildLocalizedEntries(
      `/produit/${product.slug}`,
      { lastModified: product.updatedAt, changeFrequency: 'weekly', priority: 0.8 },
      baseUrl
    )
  );

  // 3. Articles de Blog dynamiques
  const articles = await prisma.article.findMany({
    where: { isPublished: true },
    select: { slug: true, updatedAt: true },
  });

  const articlePages = articles.flatMap((article) =>
    buildLocalizedEntries(
      `/blog/${article.slug}`,
      { lastModified: article.updatedAt, changeFrequency: 'weekly', priority: 0.7 },
      baseUrl
    )
  );

  // 4. Dynamic categories (Option B: Hierarchical root paths like /combustiveis/lenha-e-pellets)
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true, metaTitle: true, metaDescription: true, metaKeywords: true },
  });

  const categoryPagesNested = await Promise.all(
    categories
      .filter(c => c.slug)
      .map(async (category) => {
        const path = await getCategoryCanonicalPath(category, categories);
        return buildLocalizedEntries(
          path,
          { lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
          baseUrl
        );
      })
  );
  const categoryPages = categoryPagesNested.flat();

  // 5. CMS Pages
  const pages = await prisma.page.findMany({
    select: { slug: true, updatedAt: true },
  });

  const cmsPages = pages.flatMap((page) =>
    buildLocalizedEntries(
      `/${page.slug}`,
      { lastModified: page.updatedAt, changeFrequency: 'monthly', priority: 0.5 },
      baseUrl
    )
  );

  return [...staticPages, ...productPages, ...articlePages, ...categoryPages, ...cmsPages];
}

export const revalidate = 3600;
