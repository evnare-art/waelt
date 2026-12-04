import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { BrandShowcaseItem } from '@/lib/homepageData';
import { getTranslations } from 'next-intl/server';

interface BrandShowcaseProps {
  brands?: BrandShowcaseItem[];
}

export default async function BrandShowcase({ brands = [] }: BrandShowcaseProps) {
  if (!brands || brands.length === 0) {
    return null;
  }

  const t = await getTranslations('Home.brand_showcase');

  return (
    <section
      aria-label={t('aria_label')}
      className="py-10 sm:py-12 bg-white border-t border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-3.5">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={brand.href}
              className="group rounded-xl border border-stone-200/90 bg-stone-50/70 hover:bg-white p-3.5 flex flex-col items-center text-center transition-all duration-200 hover:border-[#e11d48] hover:shadow-lg hover:-translate-y-0.5"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center p-1.5 mb-2.5 overflow-hidden group-hover:border-rose-200 transition-colors">
                {brand.image ? (
                  <Image
                    src={brand.image}
                    alt={brand.name}
                    width={56}
                    height={56}
                    unoptimized={brand.image.startsWith('http')}
                    className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-sm font-black tracking-tight text-stone-700 group-hover:text-[#e11d48]">
                    {brand.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>

              <h3 className="text-xs sm:text-sm font-extrabold text-stone-900 group-hover:text-[#e11d48] transition-colors line-clamp-1">
                {brand.name}
              </h3>
              <span className="text-[11px] font-medium text-stone-500 mt-0.5">
                {brand.count} {brand.count > 1 ? t('model_plural') : t('model_singular')}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
