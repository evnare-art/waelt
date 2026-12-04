import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ExplorerCategoryItem } from '@/lib/homepageData';
import { getTranslations } from 'next-intl/server';

interface CategoryExplorerProps {
  categories?: ExplorerCategoryItem[];
}

export default async function CategoryExplorer({ categories = [] }: CategoryExplorerProps) {
  if (!categories || categories.length === 0) {
    return null;
  }

  const t = await getTranslations('Home.category_explorer');

  return (
    <section
      aria-label={t('aria_label')}
      className="py-10 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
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
          href="/shop"
          className="text-xs sm:text-sm font-bold text-[#e11d48] hover:text-rose-700 flex items-center gap-1 shrink-0 transition-colors group pb-0.5 whitespace-nowrap"
        >
          <span>{t('view_all')}</span>
          <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={cat.href}
            className="group relative bg-white rounded-2xl border border-stone-200/90 p-3.5 sm:p-4 hover:border-[#e11d48] hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col items-center text-center overflow-hidden"
          >
            {/* Count Badge */}
            <span className="self-end mb-1 px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 group-hover:bg-rose-50 group-hover:text-[#e11d48] text-[10px] font-bold transition-colors">
              {cat.count} {cat.count > 1 ? t('product_plural') : t('product_singular')}
            </span>

            {/* Real Product Image Container */}
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-center p-2 mb-2.5 sm:mb-3 group-hover:bg-rose-50/40 group-hover:border-rose-200 transition-colors overflow-hidden">
              {cat.image ? (
                <Image
                  src={cat.image}
                  alt={cat.name}
                  width={96}
                  height={96}
                  unoptimized={cat.image.startsWith('http')}
                  className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <svg
                  className="w-8 h-8 text-stone-400 group-hover:text-[#e11d48] transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.6}
                    d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
                </svg>
              )}
            </div>

            {/* Title & Description */}
            <h3 className="font-bold text-stone-900 text-xs sm:text-sm group-hover:text-[#e11d48] transition-colors line-clamp-1">
              {cat.name}
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-1">{cat.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
