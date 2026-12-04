'use client';

import React, { createContext, useContext, ReactNode, useState, useEffect, useMemo } from 'react';
import {
  formatPriceNumber,
  formatPriceWithTax,
  CurrencyOptions,
  defaultCurrencyOptions,
} from '@/lib/formatPrice';
import {
  SupportedCurrency,
  DEFAULT_CHF_TO_EUR_RATE,
  convertFromChf,
  getCurrencyOptionsFor,
  resolveChfToEurRate,
} from '@/lib/currency';

interface CurrencyContextType {
  currency: SupportedCurrency;
  chfToEurRate: number;
  setCurrency: (next: SupportedCurrency) => void;
  convertPrice: (amountChf: number) => number;
  options: CurrencyOptions;
  formatPrice: (amount: number) => string;
  formatPriceWithTax: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'CHF',
  chfToEurRate: DEFAULT_CHF_TO_EUR_RATE,
  setCurrency: () => {},
  convertPrice: (amountChf: number) => amountChf,
  options: defaultCurrencyOptions,
  formatPrice: (amount: number) => formatPriceNumber(amount, defaultCurrencyOptions),
  formatPriceWithTax: (amount: number) => formatPriceWithTax(amount, defaultCurrencyOptions),
});

export const useCurrency = () => useContext(CurrencyContext);

export default function CurrencyProvider({
  children,
  options,
  initialCurrency = 'CHF',
  chfToEurRate = DEFAULT_CHF_TO_EUR_RATE,
}: {
  children: ReactNode;
  options: CurrencyOptions;
  initialCurrency?: SupportedCurrency;
  chfToEurRate?: number;
}) {
  const [currency, setCurrency] = useState<SupportedCurrency>(initialCurrency);
  const effectiveRate = resolveChfToEurRate(chfToEurRate);

  useEffect(() => {
    setCurrency(initialCurrency);
  }, [initialCurrency]);

  const activeOptions = useMemo(
    () => getCurrencyOptionsFor(currency, options),
    [currency, options]
  );

  const convertPrice = (amountChf: number) =>
    convertFromChf(amountChf, currency, effectiveRate);

  const formatPrice = (amount: number) =>
    formatPriceNumber(convertPrice(amount), activeOptions);

  const formatPriceWithTaxFn = (amount: number) =>
    formatPriceWithTax(convertPrice(amount), activeOptions);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        chfToEurRate: effectiveRate,
        setCurrency,
        convertPrice,
        options: activeOptions,
        formatPrice,
        formatPriceWithTax: formatPriceWithTaxFn,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}
