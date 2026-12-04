'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';

export interface WelcomeCouponConfig {
  badgeText?: string;
  discountPill?: string;
  titlePrefix?: string;
  titleHighlight?: string;
  subtitleBefore?: string;
  couponCode?: string;
  subtitleAfter?: string;
  ctaText?: string;
  ctaLink?: string;
  showCta?: boolean;
  accentColor?: string;
  bgColor?: string;
  [key: string]: any;
}

interface WelcomeCouponBannerProps {
  config?: WelcomeCouponConfig;
  embedded?: boolean;
}

export default function WelcomeCouponBanner({
  config,
  embedded = false,
}: WelcomeCouponBannerProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = useTranslations('Home.welcome_coupon');
  const isDe = useLocale() === 'de';
  const pickText = (val: string | undefined, frDefault: string, translated: string) => {
    if (!val || (isDe && val.trim() === frDefault.trim())) return translated;
    return val;
  };

  const badgeText = pickText(config?.badgeText, 'OFFRE DE BIENVENUE', t('badge'));
  const discountPill = config?.discountPill ?? t('discount_pill');
  const titlePrefix = pickText(config?.titlePrefix, 'VOTRE PREMIÈRE FOIS SUR', t('title_prefix'));
  const titleHighlight = pickText(config?.titleHighlight, 'WÄLTI SHOP ?', t('title_highlight'));
  const subtitleBefore = pickText(config?.subtitleBefore, 'Utilisez le code', t('subtitle_before'));
  const couponCode = config?.couponCode ?? 'NOE2728KP';
  const subtitleAfter = pickText(
    config?.subtitleAfter,
    'pour une réduction de 20 CHF sur votre premier achat',
    t('subtitle_after')
  );
  const ctaText = pickText(config?.ctaText, "Profiter de l'offre", t('cta'));
  const ctaLink = config?.ctaLink || '/shop';
  const showCta = config?.showCta !== false;
  const accentColor = config?.accentColor || '#e11d48';
  const bgColor = config?.bgColor || '#f4f4f5';

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const textToCopy = couponCode.trim();
    if (!textToCopy) return;

    let didCopy = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        didCopy = true;
      }
    } catch {
      didCopy = false;
    }

    if (!didCopy && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2500);
    }
  };

  const cardContent = (
    <div
      className={`relative rounded-xl border-2 border-dashed shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-[0_6px_22px_-6px_rgba(225,29,72,0.14)] ${
        embedded
          ? 'w-full h-full flex items-center px-5 py-4 sm:px-6 sm:py-5'
          : 'px-5 py-6 sm:px-8 sm:py-7 lg:px-10 lg:py-8'
      }`}
      style={{
        backgroundColor: bgColor,
        borderColor: accentColor,
      }}
    >
      {/* Subtle coupon-ticket side cutout notches (md+) */}
      <span
        aria-hidden="true"
        className="hidden md:block absolute -left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-r-2 border-dashed"
        style={{ borderColor: accentColor }}
      />
      <span
        aria-hidden="true"
        className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-l-2 border-dashed"
        style={{ borderColor: accentColor }}
      />

      <div
        className={`w-full flex flex-col lg:flex-row lg:items-center lg:justify-between ${
          embedded ? 'gap-4 lg:gap-5' : 'gap-5 lg:gap-8'
        }`}
      >
        {/* Left Zone: Badge + Title + Subtitle */}
        <div className="flex-1 text-center lg:text-left min-w-0">
          {(badgeText || discountPill) && (
            <div
              className={`inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 ${
                embedded ? 'mb-1.5' : 'mb-2'
              }`}
            >
              {badgeText && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-stone-200 font-bold uppercase tracking-[0.14em] text-stone-700 ${
                    embedded
                      ? 'px-2 py-0.5 text-[9.5px] sm:text-[10px]'
                      : 'px-2.5 py-0.5 text-[10px] sm:text-[11px]'
                  }`}
                >
                  <svg
                    className="w-3 h-3 shrink-0"
                    style={{ color: accentColor }}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  {badgeText}
                </span>
              )}
              {discountPill && (
                <span
                  className={`inline-flex items-center rounded-full font-extrabold uppercase tracking-wider text-white shadow-xs ${
                    embedded ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
                  }`}
                  style={{ backgroundColor: accentColor }}
                >
                  {discountPill}
                </span>
              )}
            </div>
          )}

          <h2
            className={`font-extrabold uppercase text-stone-900 leading-snug ${
              embedded
                ? 'text-[14px] sm:text-[15px] xl:text-[16.5px] tracking-[0.01em]'
                : 'text-lg sm:text-xl lg:text-[22px] tracking-[0.02em]'
            }`}
          >
            {titlePrefix && <span>{titlePrefix} </span>}
            {titleHighlight && (
              <span className="whitespace-nowrap" style={{ color: accentColor }}>
                {titleHighlight}
              </span>
            )}
          </h2>

          <p
            className={`mt-1 text-stone-600 leading-snug ${
              embedded ? 'text-[11.5px] sm:text-xs xl:text-[12.5px]' : 'text-sm sm:text-[15px] leading-relaxed'
            }`}
          >
            {subtitleBefore && <span>{subtitleBefore} </span>}
            {couponCode && (
              <strong
                className={
                  embedded
                    ? 'font-mono font-bold tracking-wide'
                    : 'font-mono font-bold tracking-wider px-1.5 py-0.5 rounded bg-white/80 border border-stone-200/80'
                }
                style={{ color: accentColor }}
              >
                {couponCode}
              </strong>
            )}
            {subtitleAfter && <span> {subtitleAfter}</span>}
          </p>
        </div>

        {/* Right Zone: Interactive Copy Pill + Optional CTA */}
        <div
          className={`flex flex-col sm:flex-row items-center justify-center lg:justify-end gap-2 lg:border-l lg:border-dashed lg:border-stone-300 shrink-0 ${
            embedded ? 'lg:pl-4' : 'sm:gap-3 lg:pl-8'
          }`}
        >
          {couponCode && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={t('copy_aria', { code: couponCode })}
              className={`group/copy inline-flex items-center justify-between gap-2 rounded-lg border text-left transition-all duration-200 cursor-pointer select-none shadow-xs ${
                embedded ? 'px-2.5 py-1.5' : 'gap-2.5 px-4 py-2.5'
              } ${
                copied
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-white border-stone-300 hover:border-stone-400 text-stone-900 hover:shadow-sm'
              }`}
            >
              <div className="flex flex-col">
                <span className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-stone-400 leading-none mb-0.5">
                  {t('code_label')}
                </span>
                <span
                  className={`font-mono font-extrabold tracking-[0.1em] ${
                    embedded ? 'text-xs' : 'text-sm sm:text-base tracking-[0.12em]'
                  }`}
                  style={{ color: copied ? '#047857' : accentColor }}
                >
                  {couponCode}
                </span>
              </div>

              <span
                aria-live="polite"
                className={`inline-flex items-center gap-1 rounded-md font-bold transition-colors ${
                  embedded ? 'px-2 py-1 text-[10.5px]' : 'px-2 py-1 text-[11px]'
                } ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 text-stone-700 group-hover/copy:bg-stone-200'
                }`}
              >
                {copied ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <span>{t('copy')}</span>
                  </>
                )}
              </span>
            </button>
          )}

          {showCta && ctaText && (
            <Link
              href={ctaLink}
              className={`group/cta inline-flex items-center justify-center gap-1.5 rounded-full font-bold uppercase tracking-[0.07em] text-white shadow-sm transition-all duration-200 hover:opacity-90 hover:scale-[1.02] whitespace-nowrap ${
                embedded ? 'px-3.5 py-2 text-[10.5px] sm:text-[11px]' : 'px-6 py-3 text-xs sm:text-[13px]'
              }`}
              style={{ backgroundColor: accentColor }}
            >
              <span>{ctaText}</span>
              <svg
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return cardContent;
  }

  return (
    <section
      aria-label={t('aria_label')}
      className="max-w-7xl mx-auto px-4 w-full py-5 sm:py-6"
    >
      {cardContent}
    </section>
  );
}
