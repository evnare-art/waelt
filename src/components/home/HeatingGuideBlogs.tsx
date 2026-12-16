import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import prisma from '@/lib/prisma';
import { unstable_cache } from 'next/cache';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizeArticle } from '@/lib/catalogTranslation';

const getCachedGuideArticles = unstable_cache(
  async () =>
    prisma.article.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        excerpt: true,
        image: true,
      },
    }),
  ['heating-guide-blogs'],
  { tags: ['articles'], revalidate: 3600 }
);

function getArticleTopicIcon(slug?: string, title?: string) {
  const s = `${slug || ''} ${title || ''}`.toLowerCase();

  if (s.includes('macbook') || s.includes('notebook') || s.includes('ordinateur') || s.includes('laptop')) {
    return (
      <svg className="w-12 h-12 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    );
  }

  if (s.includes('tablette') || s.includes('ipad') || s.includes('tab')) {
    return (
      <svg className="w-12 h-12 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
        />
      </svg>
    );
  }

  if (s.includes('montre') || s.includes('watch')) {
    return (
      <svg className="w-12 h-12 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    );
  }

  return (
    <svg className="w-12 h-12 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
      />
    </svg>
  );
}

export default async function HeatingGuideBlogs() {
  let articles: Array<{
    id: string;
    title: string;
    slug: string;
    category: string | null;
    excerpt: string | null;
    image: string | null;
  }> = [];

  try {
    articles = await getCachedGuideArticles();
  } catch (e) {
    console.error('Error fetching articles for HeatingGuideBlogs', e);
  }

  if (articles.length === 0) {
    return null;
  }

  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations('Home.tech_blog'),
  ]);

  return (
    <section
      id="blog-tech"
      aria-label={t('aria_label')}
      className="py-12 sm:py-14 bg-white border-t border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <span className="text-[#e11d48] font-bold text-[11px] sm:text-xs uppercase tracking-[0.14em] block">
              {t('eyebrow')}
            </span>
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-extrabold text-stone-900 tracking-tight leading-tight mt-0.5">
              {t('title')}
            </h2>
          </div>
          <Link
            href="/blog"
            className="text-xs sm:text-sm font-bold text-[#e11d48] hover:text-rose-700 flex items-center gap-1 shrink-0 transition-colors group pb-0.5 whitespace-nowrap"
          >
            <span>{t('view_all')}</span>
            <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
          </Link>
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.map((rawArt) => {
            const art = localizeArticle(rawArt, locale);
            const cleanTitle = art.title;
            const cleanExcerpt = art.excerpt || '';
            const cleanCategory = art.category || t('default_category');

            return (
              <article
                key={art.id}
                className="bg-stone-50 rounded-2xl border border-stone-200 overflow-hidden hover:border-[#e11d48]/50 hover:shadow-lg hover:-translate-y-1 transition-all group flex flex-col justify-between"
              >
                <div>
                  <Link href={`/blog/${art.slug}`} className="block h-44 relative overflow-hidden">
                    {art.image ? (
                      <Image
                        src={art.image}
                        alt={cleanTitle}
                        width={600}
                        height={400}
                        unoptimized={art.image.startsWith('http')}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-stone-900 via-stone-800 to-rose-950 flex flex-col items-center justify-center p-6 relative">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(225,29,72,0.22),transparent_55%)]" />
                        <div className="relative z-10 flex flex-col items-center gap-2">
                          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center backdrop-blur-xs group-hover:scale-105 transition-transform">
                            {getArticleTopicIcon(art.slug, cleanTitle)}
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-300">
                            WÄLTI TECH GUIDE
                          </span>
                        </div>
                      </div>
                    )}
                  </Link>

                  <div className="p-5">
                    <span className="text-[11px] font-bold text-[#e11d48] uppercase tracking-wider block">
                      {cleanCategory}
                    </span>
                    <Link href={`/blog/${art.slug}`}>
                      <h3 className="font-bold text-stone-900 text-base mt-1 group-hover:text-[#e11d48] transition-colors line-clamp-2">
                        {cleanTitle}
                      </h3>
                    </Link>
                    {cleanExcerpt && (
                      <p className="text-xs text-stone-500 mt-2 line-clamp-3 leading-relaxed">
                        {cleanExcerpt}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-0">
                  <Link
                    href={`/blog/${art.slug}`}
                    className="inline-flex items-center text-xs font-bold text-stone-900 hover:text-[#e11d48] transition-colors gap-1"
                  >
                    <span>{t('read_article')}</span>
                    <span>&rarr;</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
