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
      className="fixed bottom-40 lg:bottom-24 right-[30px] z-40 w-11 h-11 rounded-full bg-white/95 hover:bg-[#e11d48] text-stone-800 hover:text-white border border-stone-200/90 hover:border-[#e11d48] shadow-lg backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center cursor-pointer group"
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
          d="M17 15l-5-5-5 5M17 10l-5-5-5 5"
        />
      </svg>
    </button>
  );
}
