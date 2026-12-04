'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

export default function TrustBar() {
  const t = useTranslations('Home.trust_bar');

  const TRUST_PILLARS = [
    {
      title: t('p1_title'),
      subtitle: t('p1_sub'),
      accentBg: 'bg-rose-50',
      accentText: 'text-[#e11d48]',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.9}
            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
          />
        </svg>
      ),
    },
    {
      title: t('p2_title'),
      subtitle: t('p2_sub'),
      accentBg: 'bg-stone-100',
      accentText: 'text-stone-900',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.9}
            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
          />
        </svg>
      ),
    },
    {
      title: t('p3_title'),
      subtitle: t('p3_sub'),
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.9}
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      ),
    },
    {
      title: t('p4_title'),
      subtitle: t('p4_sub'),
      accentBg: 'bg-rose-50',
      accentText: 'text-[#e11d48]',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.9}
            d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
    },
  ];

  return (
    <section
      aria-label={t('aria_label')}
      className="bg-white border-y border-stone-200 py-4 sm:py-5"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {TRUST_PILLARS.map((pillar) => (
          <div
            key={pillar.title}
            className="flex items-center gap-3 rounded-xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-[#e11d48]/35 hover:shadow-sm px-3.5 py-3 transition-all"
          >
            <div
              className={`w-10 h-10 rounded-xl ${pillar.accentBg} ${pillar.accentText} flex items-center justify-center shrink-0 border border-stone-200/60`}
            >
              {pillar.icon}
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-xs sm:text-[13px] text-stone-900 leading-tight">
                {pillar.title}
              </h4>
              <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 leading-snug">
                {pillar.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
