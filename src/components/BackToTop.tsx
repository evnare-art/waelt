'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';

export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const t = useTranslations('Common');

  const toggleVisibility = () => {
    if (window.scrollY > 300) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={t('back_to_top')}
      title={t('back_to_top')}
      className="fixed bottom-40 lg:bottom-24 right-[30px] z-40 w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1C1917] to-[#292524] hover:from-[#e11d48] hover:to-[#be123c] text-white ring-2 ring-white shadow-[0_10px_22px_-6px_rgba(28,25,23,0.45)] hover:shadow-[0_10px_22px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center cursor-pointer group"
    >
      <svg
        className="w-5 h-5 transition-transform duration-200 group-hover:-translate-y-0.5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2.2}
          d="M5 6h14M12 19V10m0 0l-4.5 4.5M12 10l4.5 4.5"
        />
      </svg>
    </button>
  );
}
