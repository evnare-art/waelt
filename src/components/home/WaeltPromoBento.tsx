'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import WelcomeCouponBanner, {
  WelcomeCouponConfig,
} from '@/components/home/WelcomeCouponBanner';
import { useTranslations, useLocale } from 'next-intl';
import { localizePath, normalizeLocale } from '@/lib/i18nRouting';

export interface WaeltPromoBentoConfig extends WelcomeCouponConfig {
  watchImage?: string;
  watchBadge?: string;
  watchLink?: string;
  laptopImage?: string;
  laptopSubtitle?: string;
  laptopBadge?: string;
  laptopLink?: string;
  phoneImage?: string;
  phoneSubtitle?: string;
  phoneBadge?: string;
  phoneLink?: string;
}

interface WaeltPromoBentoProps {
  config?: WaeltPromoBentoConfig;
}

export default function WaeltPromoBento({ config }: WaeltPromoBentoProps) {
  const t = useTranslations('Home.promo_bento');
  const locale = normalizeLocale(useLocale());
  const isDe = locale === 'de';
  const pickText = (val: string | undefined, frDefault: string, translated: string) => {
    if (!val || (isDe && val.trim() === frDefault.trim())) return translated;
    return val;
  };

  const accentColor = config?.accentColor || '#e11d48';

  const watchImage = config?.watchImage || '/promo-smartwatch.png';
  const watchBadge = pickText(config?.watchBadge, 'AUX PRIX JUSTES !', t('watch_badge'));
  const watchLink = localizePath(
    config?.watchLink || '/smartwatches-montres-de-sport',
    locale
  );

  const laptopImage = config?.laptopImage || '/promo-laptops.png';
  const laptopSubtitle = pickText(config?.laptopSubtitle, 'MACBOOK & NOTEBOOK', t('laptop_subtitle'));
  const laptopBadge = pickText(config?.laptopBadge, 'À PRIX CASSÉS', t('laptop_badge'));
  const laptopLink = localizePath(
    config?.laptopLink || '/ordinateur-portable',
    locale
  );

  const phoneImage = config?.phoneImage || '/promo-smartphones.png';
  const phoneSubtitle = pickText(config?.phoneSubtitle, 'PROFITEZ DES MEILLEURES OFFRES', t('phone_subtitle'));
  const phoneBadge = pickText(config?.phoneBadge, "JUSQU'À 30% DE RÉDUCTION", t('phone_badge'));
  const phoneLink = localizePath(config?.phoneLink || '/smartphones', locale);

  return (
    <section
      aria-label={t('aria_label')}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-6 sm:py-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Tall Card: Smartwatch */}
        <div className="lg:col-span-3">
          <Link
            href={watchLink}
            aria-label={`Smartwatch — ${watchBadge}`}
            className="group relative block rounded-2xl overflow-hidden border border-stone-200/90 bg-[#e5e5e5] aspect-[270/371] max-w-sm mx-auto w-full lg:max-w-none lg:aspect-auto lg:h-full shadow-xs hover:shadow-xl hover:border-[#e11d48]/50 transition-all duration-300"
          >
            <Image
              src={watchImage}
              alt={t('watch_alt')}
              fill
              sizes="(max-width: 1024px) 100vw, 25vw"
              unoptimized={watchImage.startsWith('http')}
              className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
            />

            {watchBadge && (
              <span
                className="absolute top-[28%] left-[10%] z-10 inline-flex items-center px-2.5 sm:px-3 py-1 rounded-sm text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.06em] text-white shadow-sm group-hover:translate-x-0.5 transition-transform"
                style={{ backgroundColor: accentColor }}
              >
                {watchBadge}
              </span>
            )}
          </Link>
        </div>

        {/* Right 9 Columns: 2 Landscape Promo Cards + Embedded Welcome Coupon */}
        <div className="lg:col-span-9 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Card 2: Ordinateurs Portables */}
            <Link
              href={laptopLink}
              aria-label={t('laptop_alt')}
              className="group relative block rounded-2xl overflow-hidden border border-stone-200/90 bg-[#f6f6f7] aspect-[460/251] w-full shadow-xs hover:shadow-xl hover:border-[#e11d48]/50 transition-all duration-300"
            >
              <Image
                src={laptopImage}
                alt={t('laptop_alt')}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 37vw"
                unoptimized={laptopImage.startsWith('http')}
                className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
              />

              {laptopSubtitle && (
                <p
                  className="absolute top-[48%] left-[5%] z-10 max-w-[46%] text-[10px] sm:text-xs font-semibold uppercase tracking-[0.06em] leading-tight"
                  style={{ color: accentColor }}
                >
                  {laptopSubtitle}
                </p>
              )}

              {laptopBadge && (
                <span
                  className="absolute bottom-[8%] left-[5%] z-10 inline-flex items-center px-2.5 sm:px-3 py-1 rounded-sm text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.06em] text-white shadow-sm group-hover:translate-x-0.5 transition-transform"
                  style={{ backgroundColor: accentColor }}
                >
                  {laptopBadge}
                </span>
              )}
            </Link>

            {/* Card 3: Smartphones */}
            <Link
              href={phoneLink}
              aria-label={t('phone_alt')}
              className="group relative block rounded-2xl overflow-hidden border border-stone-200/90 bg-[#eaeaea] aspect-[460/251] w-full shadow-xs hover:shadow-xl hover:border-[#e11d48]/50 transition-all duration-300"
            >
              <Image
                src={phoneImage}
                alt={t('phone_alt')}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 37vw"
                unoptimized={phoneImage.startsWith('http')}
                className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
              />

              <div className="absolute top-[46%] left-[8%] z-10 max-w-[54%] flex flex-col items-start gap-1.5 sm:gap-2">
                {phoneSubtitle && (
                  <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.05em] text-stone-800 leading-snug">
                    {phoneSubtitle}
                  </p>
                )}

                {phoneBadge && (
                  <span
                    className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-sm text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.05em] text-white shadow-sm group-hover:translate-x-0.5 transition-transform"
                    style={{ backgroundColor: accentColor }}
                  >
                    {phoneBadge}
                  </span>
                )}
              </div>
            </Link>
          </div>

          {/* Embedded Welcome Coupon Banner */}
          <div className="flex-1 flex">
            <WelcomeCouponBanner config={config} embedded={true} />
          </div>
        </div>
      </div>
    </section>
  );
}
