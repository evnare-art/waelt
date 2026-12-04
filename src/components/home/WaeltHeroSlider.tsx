'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import HeroPreviewEditButton from '@/components/admin/HeroPreviewEditButton';
import { useTranslations, useLocale } from 'next-intl';

export interface WaeltHeroConfig {
  slide1Image?: string;
  slide1Script?: string;
  slide1TitleLine1?: string;
  slide1TitleLine2?: string;
  slide1Subtitle?: string;
  slide1CtaText?: string;
  slide1CtaLink?: string;
  slide2Image?: string;
  slide2Script?: string;
  slide2TitleLine1?: string;
  slide2TitleLine2?: string;
  slide2Subtitle?: string;
  slide2CtaText?: string;
  slide2CtaLink?: string;
  [key: string]: any;
}

interface WaeltHeroSliderProps {
  config?: WaeltHeroConfig;
  isPreview?: boolean;
  sectionId?: string;
}

interface HeroSlide {
  id: string;
  image: string;
  scriptTitle: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  align: 'left' | 'right';
  fallbackBg: string;
}

export default function WaeltHeroSlider({ config, isPreview, sectionId }: WaeltHeroSliderProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const t = useTranslations('Home.waelt_hero');
  const locale = useLocale();
  const isDe = locale === 'de';

  const pickText = (customVal: string | undefined, frDefault: string, translatedVal: string) => {
    if (!customVal || (isDe && customVal.trim() === frDefault.trim())) {
      return translatedVal;
    }
    return customVal;
  };

  const slides: HeroSlide[] = useMemo(() => [
    {
      id: 'slide-1',
      image: config?.slide1Image || '/hero-slide-1.png',
      scriptTitle: pickText(config?.slide1Script, 'Promo!', t('slide1_script')),
      titleLine1: pickText(config?.slide1TitleLine1, 'SMARTPHONE', t('slide1_title1')),
      titleLine2: pickText(config?.slide1TitleLine2, '& SMARTWATCH', t('slide1_title2')),
      subtitle: pickText(config?.slide1Subtitle, "JUSQU'À -35% SUR VOS GRANDES MARQUES", t('slide1_subtitle')),
      ctaText: pickText(config?.slide1CtaText, 'VOIR LES OFFRES', t('slide1_cta')),
      ctaLink: config?.slide1CtaLink || '/shop',
      align: 'left',
      fallbackBg: '#cccccc',
    },
    {
      id: 'slide-2',
      image: config?.slide2Image || '/hero-slide-2.png',
      scriptTitle: pickText(config?.slide2Script, 'Promo!', t('slide2_script')),
      titleLine1: pickText(config?.slide2TitleLine1, 'NOTEBOOK & MACBOOK', t('slide2_title1')),
      titleLine2: config?.slide2TitleLine2 ?? '',
      subtitle: pickText(config?.slide2Subtitle, 'LES MEILLEURES OFFRES SUR NOTRE SÉLECTION', t('slide2_subtitle')),
      ctaText: pickText(config?.slide2CtaText, 'VOIR LES OFFRES', t('slide2_cta')),
      ctaLink: config?.slide2CtaLink || '/shop',
      align: 'right',
      fallbackBg: '#f2f2f2',
    },
  ], [config, t, isDe]);

  useEffect(() => {
    if (slides.length <= 1 || isHovered) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, isHovered, activeSlide]);

  const goToPrev = () => {
    setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToNext = () => {
    setActiveSlide((prev) => (prev + 1) % slides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goToPrev();
      else goToNext();
    }
  };

  return (
    <section
      aria-label={t('aria_label')}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden group select-none min-h-[340px] sm:min-h-[400px] md:aspect-[1903/610] md:min-h-[400px] max-h-[610px] bg-[#e5e5e5]"
    >
      {isPreview && sectionId && (
        <HeroPreviewEditButton sectionId={sectionId} blockNum={1} />
      )}

      {slides.map((slide, idx) => {
        const isActive = idx === activeSlide;
        const altLabel = [slide.scriptTitle, slide.titleLine1, slide.titleLine2].filter(Boolean).join(' ');

        return (
          <div
            key={slide.id}
            style={{ backgroundColor: slide.fallbackBg }}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {/* Full-bleed Studio Slide Image */}
            <Image
              src={slide.image}
              alt={altLabel}
              fill
              priority={idx === 0}
              sizes="100vw"
              className="object-cover object-center"
            />

            {/* Subtle mobile-only scrim for text legibility */}
            <div
              className={`md:hidden absolute inset-0 pointer-events-none ${
                slide.align === 'left'
                  ? 'bg-gradient-to-r from-white/85 via-white/60 to-transparent'
                  : 'bg-gradient-to-l from-white/88 via-white/65 to-transparent'
              }`}
            />

            {/* Slide Content Container */}
            <div className="relative z-10 h-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-16 flex items-center">
              <div
                key={`${slide.id}-${activeSlide}`}
                className={
                  slide.align === 'left'
                    ? 'w-full md:w-[46%] lg:w-[44%] md:pl-6 lg:pl-10 text-left'
                    : 'w-full md:ml-auto md:w-[48%] lg:w-[45%] text-left'
                }
              >
                {slide.scriptTitle && (
                  <p
                    style={{ fontFamily: 'var(--font-script), cursive' }}
                    className={`text-5xl sm:text-6xl lg:text-[74px] leading-none font-normal text-[#9a9a9a] mb-1 sm:mb-2 ${
                      isActive ? 'animate-hero-tag' : ''
                    }`}
                  >
                    {slide.scriptTitle}
                  </p>
                )}

                <h1
                  className={`text-2xl sm:text-3xl lg:text-[40px] font-black uppercase tracking-[-0.02em] text-[#0f0f0f] leading-[1.1] ${
                    isActive ? 'animate-hero-title' : ''
                  }`}
                >
                  <span className="block">{slide.titleLine1}</span>
                  {slide.titleLine2 && <span className="block">{slide.titleLine2}</span>}
                </h1>

                {slide.subtitle && (
                  <p
                    className={`mt-2.5 sm:mt-3 text-[11px] sm:text-xs lg:text-[13px] font-medium uppercase tracking-[0.18em] text-[#4a4a4a] ${
                      isActive ? 'animate-hero-subtitle' : ''
                    }`}
                  >
                    {slide.subtitle}
                  </p>
                )}

                {slide.ctaText && (
                  <div className={isActive ? 'animate-hero-btn' : ''}>
                    <Link
                      href={slide.ctaLink}
                      tabIndex={isActive ? 0 : -1}
                      className="mt-6 sm:mt-7 inline-flex items-center justify-center rounded-full border border-[#d63653] bg-transparent px-6 sm:px-7 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#d63653] transition-all duration-200 hover:bg-[#d63653] hover:text-white"
                    >
                      {slide.ctaText}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Hover Arrows (Desktop / Tablet) */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrev}
            aria-label={t('prev_slide')}
            className="hidden sm:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/75 hover:bg-white text-stone-800 shadow-md border border-stone-200/80 opacity-0 group-hover:opacity-100 transition-all duration-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={goToNext}
            aria-label={t('next_slide')}
            className="hidden sm:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/75 hover:bg-white text-stone-800 shadow-md border border-stone-200/80 opacity-0 group-hover:opacity-100 transition-all duration-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Bottom-Center Pagination Dots */}
      {slides.length > 1 && (
        <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
          {slides.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={t('go_to_slide', { num: idx + 1 })}
                aria-current={isActive ? 'true' : 'false'}
                className={`w-3 h-3 rounded-full border-[1.5px] border-[#e11d48] transition-all cursor-pointer ${
                  isActive ? 'bg-[#e11d48]' : 'bg-transparent hover:bg-[#e11d48]/25'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
