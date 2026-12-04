'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { CURRENCY_COOKIE_NAME, normalizeCurrency, SupportedCurrency } from '@/lib/currency';

export async function setCurrencyAction(
  currency: string
): Promise<{ ok: boolean; currency: SupportedCurrency }> {
  const normalized = normalizeCurrency(currency);
  const cookieStore = await cookies();
  cookieStore.set(CURRENCY_COOKIE_NAME, normalized, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: false,
  });
  revalidatePath('/', 'layout');
  return { ok: true, currency: normalized };
}
