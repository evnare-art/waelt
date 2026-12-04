'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

export async function setLocaleAction(locale: string): Promise<{ ok: boolean; locale: 'fr' | 'de' }> {
  const normalized: 'fr' | 'de' = locale === 'de' ? 'de' : 'fr';
  const cookieStore = await cookies();
  cookieStore.set('NEXT_LOCALE', normalized, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: false,
  });
  revalidatePath('/', 'layout');
  return { ok: true, locale: normalized };
}
