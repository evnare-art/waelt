import { getSettings } from '@/actions/settings';
import CheckoutClient from './CheckoutClient';
import prisma from '@/lib/prisma';
import { Suspense } from 'react';
import { getLocale } from 'next-intl/server';
import { parseBankTransferConfig } from '@/lib/bankTransferConfig';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [settings, locale] = await Promise.all([getSettings(), getLocale()]);
  const bankConfig = parseBankTransferConfig(settings, locale);
  
  // Send to the client ONLY the necessary settings, for security reasons
  const paymentSettings = {
    ENABLE_STRIPE: settings.ENABLE_STRIPE !== undefined ? settings.ENABLE_STRIPE : 'true',
    ENABLE_PAYPAL: settings.ENABLE_PAYPAL !== undefined ? settings.ENABLE_PAYPAL : 'true',
    ENABLE_BANK_TRANSFER: settings.ENABLE_BANK_TRANSFER !== undefined ? settings.ENABLE_BANK_TRANSFER : 'true',
    BANK_TRANSFER_CHECKOUT_MESSAGE: bankConfig.checkoutMessage || '',
  };

  const zones = await prisma.shippingZone.findMany({
    where: { isActive: true },
    include: { methods: { where: { isActive: true } } }
  });

  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-stone-600 font-medium">
          {locale === 'de'
            ? 'Kasse wird geladen…'
            : 'Chargement de la page de commande…'}
        </div>
      }
    >
      <CheckoutClient settings={paymentSettings} zones={zones} />
    </Suspense>
  );
}
