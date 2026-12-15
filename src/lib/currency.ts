import { CurrencyOptions, defaultCurrencyOptions } from '@/lib/formatPrice';

export type SupportedCurrency = 'CHF' | 'EUR';

export const CURRENCY_COOKIE_NAME = 'NEXT_CURRENCY';
export const DEFAULT_CHF_TO_EUR_RATE = 1.07;

export function normalizeCurrency(value?: string | null): SupportedCurrency {
  return value?.trim().toUpperCase() === 'EUR' ? 'EUR' : 'CHF';
}

export function resolveChfToEurRate(rawRate?: string | number | null): number {
  if (rawRate === undefined || rawRate === null || rawRate === '') {
    return DEFAULT_CHF_TO_EUR_RATE;
  }
  const parsed = typeof rawRate === 'number' ? rawRate : Number(String(rawRate).replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_CHF_TO_EUR_RATE;
  }
  return parsed;
}

export function convertFromChf(
  amountChf: number,
  currency: SupportedCurrency,
  chfToEurRate: number = DEFAULT_CHF_TO_EUR_RATE
): number {
  const safeAmount = Number.isFinite(amountChf) ? amountChf : 0;
  if (currency === 'EUR') {
    return Math.round(safeAmount * resolveChfToEurRate(chfToEurRate) * 100) / 100;
  }
  return safeAmount;
}

export function convertToChf(
  amountInCurrency: number,
  currency: SupportedCurrency,
  chfToEurRate: number = DEFAULT_CHF_TO_EUR_RATE
): number {
  const safeAmount = Number.isFinite(amountInCurrency) ? amountInCurrency : 0;
  if (currency === 'EUR') {
    return Math.round((safeAmount / resolveChfToEurRate(chfToEurRate)) * 100) / 100;
  }
  return safeAmount;
}

export function getCurrencyOptionsFor(
  currency: SupportedCurrency,
  baseChfOptions: CurrencyOptions = defaultCurrencyOptions
): CurrencyOptions {
  if (currency === 'EUR') {
    return {
      ...baseChfOptions,
      currencySymbol: '€',
      currencyPosition: 'right-space',
      thousandSeparator: '\u00A0',
      decimalSeparator: ',',
    };
  }
  return {
    ...baseChfOptions,
    currencySymbol: baseChfOptions.currencySymbol || 'CHF',
  };
}
