import { permanentRedirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { localizePath } from '@/lib/i18nRouting';

export default async function LegacyProdutoRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  permanentRedirect(localizePath(`/produit/${slug}`, locale));
}
