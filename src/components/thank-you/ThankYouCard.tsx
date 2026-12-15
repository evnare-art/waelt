'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ThankYouContent } from '@/lib/thankYouConfig';
import { localizePath } from '@/lib/i18nRouting';

interface ThankYouCardProps {
  content: ThankYouContent;
  locale: 'fr' | 'de';
  preview?: boolean;
  statusBanner?: string | null;
}

export default function ThankYouCard({
  content,
  locale,
  preview = false,
  statusBanner,
}: ThankYouCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (preview || !content.couponCode) return;
    try {
      await navigator.clipboard.writeText(content.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const accentColor = content.accentColor || '#e11d48';
  const cardBgColor = content.cardBgColor || '#faf7f4';
  const copiedLabel = locale === 'de' ? 'Code kopiert!' : 'Code copié !';
  const copyAria = locale === 'de' ? 'Gutscheincode kopieren' : 'Copier le code promo';

  return (
    <div className="w-full max-w-2xl mx-auto">
      {statusBanner && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-800">
          {statusBanner}
        </div>
      )}

      <div
        className="rounded-2xl border border-stone-200/80 px-6 py-10 sm:px-12 sm:py-12 text-center shadow-xs"
        style={{ backgroundColor: cardBgColor }}
      >
        {content.eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8c6b53] mb-3">
            {content.eyebrow}
          </p>
        )}

        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight leading-tight">
          {content.title}
        </h1>

        {content.subtitle && (
          <p className="mt-2.5 text-sm text-stone-600">{content.subtitle}</p>
        )}

        <hr className="my-7 border-t border-stone-200/80" />

        {content.introHeading && (
          <h2 className="text-sm sm:text-base font-bold text-stone-900">
            {content.introHeading}
          </h2>
        )}
        {content.introBody && (
          <p className="mt-2 text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
            {content.introBody}
          </p>
        )}

        {/* Inner White Gift / Coupon Box */}
        <div className="mt-7 bg-white rounded-xl border border-stone-200/90 shadow-xs px-5 py-7 sm:px-8 sm:py-8">
          {content.giftEyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8c6b53]">
              {content.giftEyebrow}
            </p>
          )}
          {content.giftTitle && (
            <h3 className="mt-2 text-lg sm:text-xl font-extrabold text-stone-950">
              {content.giftTitle}
            </h3>
          )}
          {content.giftSubtitle && (
            <p className="mt-2 text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
              {content.giftSubtitle}
            </p>
          )}

          {content.couponCode && (
            <div className="mt-5 rounded-lg border border-dashed border-[#cbb9a8] bg-[#fdfcfb] px-4 py-5">
              {content.discountLabel && (
                <p className="text-xs font-bold uppercase tracking-wider text-[#8c6b53]">
                  {content.discountLabel}
                </p>
              )}

              <div className="mt-1.5 flex items-center justify-center gap-2.5">
                <span className="text-2xl sm:text-3xl font-black tracking-[0.14em] text-stone-950 font-mono">
                  {content.couponCode}
                </span>
                {!preview && (
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    aria-label={copyAria}
                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    {copied ? (
                      <>
                        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-emerald-700">{copiedLabel}</span>
                      </>
                    ) : (
                      <svg className="w-3.5 h-3.5 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    )}
                  </button>
                )}
              </div>

              {content.couponHelper && (
                <p className="mt-2 text-xs text-stone-500">{content.couponHelper}</p>
              )}
            </div>
          )}

          {content.ctaText && (
            <div className="mt-6">
              {preview ? (
                <span
                  className="inline-block px-8 py-3.5 rounded-md text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-xs cursor-default"
                  style={{ backgroundColor: accentColor }}
                >
                  {content.ctaText}
                </span>
              ) : (
                <Link
                  href={localizePath(content.ctaLink || '/shop', locale)}
                  className="inline-block px-8 py-3.5 rounded-md text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-xs transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accentColor }}
                >
                  {content.ctaText}
                </Link>
              )}
            </div>
          )}
        </div>

        <hr className="my-7 border-t border-stone-200/80" />

        {content.closingHeading && (
          <h4 className="text-sm sm:text-base font-bold text-stone-900">
            {content.closingHeading}
          </h4>
        )}
        {content.closingBody && (
          <p className="mt-2 text-xs sm:text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
            {content.closingBody}
          </p>
        )}

        {content.signOff && (
          <p className="mt-5 font-serif italic font-semibold text-base text-[#9a633b]">
            {content.signOff}
          </p>
        )}
        {content.teamName && (
          <p className="mt-1 text-sm font-bold text-stone-950">{content.teamName}</p>
        )}
      </div>
    </div>
  );
}
