'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import WelcomeCouponBanner, {
  WelcomeCouponConfig,
} from '@/components/home/WelcomeCouponBanner';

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
  const accentColor = config?.accentColor || '#e11d48';

  const watchImage = config?.watchImage || '/promo-smartwatch.png';
  const watchBadge = config?.watchBadge ?? 'AUX PRIX JUSTES !';
  const watchLink =
    config?.watchLink || '/product-category/smartwatches-montres-de-sport';

  const laptopImage = config?.laptopImage || '/promo-laptops.png';
  const laptopSubtitle = config?.laptopSubtitle ?? 'MACBOOK & NOTEBOOK';
  const laptopBadge = config?.laptopBadge ?? 'À PRIX CASSÉS';
  const laptopLink =
    config?.laptopLink || '/product-category/ordinateur-portable';

  const phoneImage = config?.phoneImage || '/promo-smartphones.png';
  const phoneSubtitle =
    config?.phoneSubtitle ?? 'PROFITEZ DES MEILLEURES OFFRES';
  const phoneBadge = config?.phoneBadge ?? "JUSQU'À 30% DE RÉDUCTION";
  const phoneLink = config?.phoneLink || '/product-category/smartphones';

  return (
    <section
      aria-label="Offres par univers et code promo"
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
              alt="Smartwatch — Aux prix justes"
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
              aria-label={`Ordinateurs portables — ${laptopSubtitle} ${laptopBadge}`}
              className="group relative block rounded-2xl overflow-hidden border border-stone-200/90 bg-[#f6f6f7] aspect-[460/251] w-full shadow-xs hover:shadow-xl hover:border-[#e11d48]/50 transition-all duration-300"
            >
              <Image
                src={laptopImage}
                alt="Ordinateurs Portables — MacBook & Notebook"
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
              aria-label={`Smartphones — ${phoneSubtitle} ${phoneBadge}`}
              className="group relative block rounded-2xl overflow-hidden border border-stone-200/90 bg-[#eaeaea] aspect-[460/251] w-full shadow-xs hover:shadow-xl hover:border-[#e11d48]/50 transition-all duration-300"
            >
              <Image
                src={phoneImage}
                alt="Smartphones — Jusqu'à 30% de réduction"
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
