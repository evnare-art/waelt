'use client';

import { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { setLocaleAction } from '@/actions/locale';
import { localizePath } from '@/lib/i18nRouting';

type LanguageSwitcherProps = {
  variant?: 'topbar' | 'compact' | 'drawer';
  onSwitched?: () => void;
};

export default function LanguageSwitcher({
  variant = 'topbar',
  onSwitched,
}: LanguageSwitcherProps) {
  const currentLocale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations('Header');

  const active = currentLocale === 'de' ? 'de' : 'fr';

  const handleSelect = (nextLocale: 'fr' | 'de') => {
    if (nextLocale === active || isPending) return;

    if (typeof document !== 'undefined') {
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    }

    startTransition(async () => {
      try {
        await setLocaleAction(nextLocale);
      } catch (err) {
        console.error('Failed to update locale cookie', err);
      }
      if (typeof window !== 'undefined') {
        const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        const targetUrl = localizePath(currentFull, nextLocale);
        if (targetUrl !== currentFull) {
          router.push(targetUrl);
        }
      }
      router.refresh();
      if (onSwitched) onSwitched();
    });
  };

  if (variant === 'drawer') {
    return (
      <div className="px-3.5 py-3 border-b border-stone-200 bg-white">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-[#e11d48]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            <span>{t('language_label')}</span>
          </span>
          {isPending && (
            <span className="w-3 h-3 border-2 border-[#e11d48] border-t-transparent rounded-full animate-spin" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('language_label')}>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSelect('fr')}
            aria-pressed={active === 'fr'}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              active === 'fr'
                ? 'bg-[#e11d48] text-white border-[#e11d48] shadow-xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span>🇫🇷</span>
            <span>Français</span>
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSelect('de')}
            aria-pressed={active === 'de'}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              active === 'de'
                ? 'bg-[#e11d48] text-white border-[#e11d48] shadow-xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span>🇩🇪</span>
            <span>Deutsch</span>
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label={t('language_label')}
        className="md:hidden inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 shadow-2xs shrink-0"
      >
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSelect('fr')}
          aria-pressed={active === 'fr'}
          className={`px-2 py-1 rounded-md text-[11px] font-extrabold tracking-tight transition-colors cursor-pointer ${
            active === 'fr'
              ? 'bg-[#e11d48] text-white shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          FR
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSelect('de')}
          aria-pressed={active === 'de'}
          className={`px-2 py-1 rounded-md text-[11px] font-extrabold tracking-tight transition-colors cursor-pointer ${
            active === 'de'
              ? 'bg-[#e11d48] text-white shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          DE
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('language_label')}
      className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-stone-50/90 px-1.5 py-0.5 shadow-2xs"
    >
      <svg
        className="w-3.5 h-3.5 text-stone-500 ml-1 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.9}
          d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
        />
      </svg>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('fr')}
        aria-pressed={active === 'fr'}
        title="Français"
        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
          active === 'fr'
            ? 'bg-[#e11d48] text-white shadow-2xs'
            : 'text-stone-600 hover:text-stone-900'
        }`}
      >
        FR
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('de')}
        aria-pressed={active === 'de'}
        title="Deutsch"
        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
          active === 'de'
            ? 'bg-[#e11d48] text-white shadow-2xs'
            : 'text-stone-600 hover:text-stone-900'
        }`}
      >
        DE
      </button>
    </div>
  );
}
