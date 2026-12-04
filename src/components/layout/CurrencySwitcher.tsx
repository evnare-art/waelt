'use client';

import { useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCurrency } from '@/components/CurrencyProvider';
import { setCurrencyAction } from '@/actions/currency';
import { CURRENCY_COOKIE_NAME, SupportedCurrency } from '@/lib/currency';

type CurrencySwitcherProps = {
  variant?: 'topbar' | 'compact' | 'drawer';
  onSwitched?: () => void;
};

export default function CurrencySwitcher({
  variant = 'topbar',
  onSwitched,
}: CurrencySwitcherProps) {
  const { currency, setCurrency } = useCurrency();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations('Header');

  const active: SupportedCurrency = currency === 'EUR' ? 'EUR' : 'CHF';

  const handleSelect = (nextCurrency: SupportedCurrency) => {
    if (nextCurrency === active || isPending) return;

    // Instant client-side price conversion across all visible components
    setCurrency(nextCurrency);

    if (typeof document !== 'undefined') {
      document.cookie = `${CURRENCY_COOKIE_NAME}=${nextCurrency}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    }

    startTransition(async () => {
      try {
        await setCurrencyAction(nextCurrency);
      } catch (err) {
        console.error('Failed to update currency cookie', err);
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('currency_label')}</span>
          </span>
          {isPending && (
            <span className="w-3 h-3 border-2 border-[#e11d48] border-t-transparent rounded-full animate-spin" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('currency_label')}>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSelect('CHF')}
            aria-pressed={active === 'CHF'}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              active === 'CHF'
                ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span>🇨🇭</span>
            <span>CHF</span>
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSelect('EUR')}
            aria-pressed={active === 'EUR'}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              active === 'EUR'
                ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span>🇪🇺</span>
            <span>EUR (€)</span>
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label={t('currency_label')}
        className="md:hidden inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 shadow-2xs shrink-0"
      >
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSelect('CHF')}
          aria-pressed={active === 'CHF'}
          className={`px-1.5 py-1 rounded-md text-[10px] font-extrabold tracking-tight transition-colors cursor-pointer ${
            active === 'CHF'
              ? 'bg-stone-900 text-white shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          CHF
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSelect('EUR')}
          aria-pressed={active === 'EUR'}
          className={`px-1.5 py-1 rounded-md text-[10px] font-extrabold tracking-tight transition-colors cursor-pointer ${
            active === 'EUR'
              ? 'bg-stone-900 text-white shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          €
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('currency_label')}
      className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-stone-50/90 px-1.5 py-0.5 shadow-2xs"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('CHF')}
        aria-pressed={active === 'CHF'}
        title="CHF"
        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
          active === 'CHF'
            ? 'bg-stone-900 text-white shadow-2xs'
            : 'text-stone-600 hover:text-stone-900'
        }`}
      >
        CHF
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('EUR')}
        aria-pressed={active === 'EUR'}
        title="Euro (€)"
        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
          active === 'EUR'
            ? 'bg-stone-900 text-white shadow-2xs'
            : 'text-stone-600 hover:text-stone-900'
        }`}
      >
        EUR (€)
      </button>
    </div>
  );
}
