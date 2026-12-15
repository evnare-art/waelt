'use client';

import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useCurrency } from '@/components/CurrencyProvider';
import Image from "next/image";
import { localizePath } from '@/lib/i18nRouting';

export default function CartPage() {
  const router = useRouter();
  const { items, removeItem, updateQuantity, getTotalPrice } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [shippingMethod, setShippingMethod] = useState('free');
  const t = useTranslations('Cart');
  const locale = useLocale();
  const { formatPrice } = useCurrency();

  useEffect(() => {
    setMounted(true);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (!mounted) {
    return (
      <div className="bg-white font-sans">
        <div className="w-full max-w-7xl mx-auto px-4 py-10 sm:py-12 min-h-[60vh]" />
      </div>
    );
  }

  const subtotal = getTotalPrice();
  let shippingCost = 0;
  if (shippingMethod === 'standard') shippingCost = 21.87;
  if (shippingMethod === 'express') shippingCost = 53.87;
  
  const total = subtotal + (items.length > 0 ? shippingCost : 0);

  return (
    <div className="bg-white font-sans">
      <div className="w-full max-w-7xl mx-auto px-4 py-10 sm:py-12">
        <div className="flex flex-col lg:flex-row gap-10">
          
          {/* Left Column: Cart Items or Empty State */}
          <div className="flex-grow">
            {items.length === 0 ? (
              <div className="space-y-4">
                <div className="bg-gray-50 border-t-2 border-blue-500 p-4 flex items-center text-gray-700 text-sm">
                  <svg className="w-5 h-5 text-blue-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  {t('empty_cart')}
                </div>
                <Link href={localizePath('/shop', locale)} className="inline-block bg-[#e11d48] hover:bg-[#be123c] text-white font-medium px-6 py-2.5 rounded transition">
                  {t('back_to_shop')}
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Desktop Table Header */}
                <div className="hidden md:grid md:grid-cols-[56px_84px_minmax(0,1fr)_128px_124px_128px] gap-4 pb-3 border-b border-gray-200 text-sm font-bold text-gray-800 items-center">
                  <div className="text-center">{t('remove')}</div>
                  <div className="text-center">{t('image')}</div>
                  <div>{t('product_title')}</div>
                  <div className="text-right">{t('price')}</div>
                  <div className="text-center">{t('quantity')}</div>
                  <div className="text-right">{t('total')}</div>
                </div>
                
                {/* Cart Items */}
                <div className="divide-y divide-gray-200 border-b border-gray-200">
                  {items.map((item) => (
                    <div key={`${item.productId}-${item.variationId || ''}`} className="py-4 flex flex-col md:grid md:grid-cols-[56px_84px_minmax(0,1fr)_128px_124px_128px] gap-4 items-center">
                      
                      {/* Remove Button */}
                      <div className="flex justify-center w-full md:w-auto mb-2 md:mb-0">
                        {!item.forcedByItemId && (
                          <button 
                            onClick={() => removeItem(item.id)}
                            className="text-red-600 hover:text-red-800"
                            title={t('remove')}
                          >
                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                          </button>
                        )}
                      </div>

                      {/* Image */}
                      <div className="flex justify-center">
                        <Link href={localizePath(`/produit/${item.productId}`, locale)} className="w-20 h-20 bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden">
                          {item.image ? (
                            <Image width={800} height={800} src={item.image} alt={item.title} className="max-w-full max-h-full object-contain" />
                          ) : (
                            <span className="text-xs text-gray-500">{t('image')}</span>
                          )}
                        </Link>
                      </div>

                      {/* Title */}
                      <div className="text-center md:text-left min-w-0">
                        <Link href={localizePath(`/produit/${item.productId}`, locale)} className="text-gray-800 hover:text-[#e11d48] font-medium text-sm">
                          {item.title}
                        </Link>
                        {item.attributes && Object.keys(item.attributes).length > 0 && (
                          <div className="text-xs text-gray-500 mt-1">
                            {Object.entries(item.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')}
                          </div>
                        )}
                        {item.forcedByItemId && (
                          <div className="text-xs font-semibold text-orange-700 mt-1">
                            {t('force_sales_title')}
                          </div>
                        )}
                      </div>
                      
                      {/* Price */}
                      <div className="text-center md:text-right text-gray-700 text-sm whitespace-nowrap tabular-nums">
                        {formatPrice(item.price)}
                      </div>
                      
                      {/* Quantity */}
                      <div className="flex justify-center">
                        <div className={`flex items-center border ${item.forcedByItemId ? 'border-gray-200 opacity-50' : 'border-gray-300'}`}>
                          <button 
                            onClick={() => !item.forcedByItemId && updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                            className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition bg-gray-50"
                            disabled={!!item.forcedByItemId}
                          >
                            -
                          </button>
                          <input 
                            type="text" 
                            readOnly 
                            value={item.quantity}
                            className="w-10 py-1.5 text-center text-sm font-medium border-x border-gray-300 outline-none"
                          />
                          <button 
                            onClick={() => !item.forcedByItemId && updateQuantity(item.id, item.quantity + 1)}
                            className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition bg-gray-50"
                            disabled={!!item.forcedByItemId}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      
                      {/* Total */}
                      <div className="text-center md:text-right text-gray-900 font-semibold text-sm whitespace-nowrap tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon & Update Cart Row */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-4">
                  <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                    <input 
                      type="text" 
                      placeholder={t('coupon_code')} 
                      className="border border-gray-300 px-4 py-2 text-sm outline-none focus:border-gray-500 w-full sm:w-48"
                    />
                    <button className="border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 transition w-full sm:w-auto whitespace-nowrap">
                      {t('apply_coupon')}
                    </button>
                  </div>
                  <button className="border border-gray-300 px-6 py-2 text-sm font-medium hover:bg-gray-50 transition w-full md:w-auto">
                    {t('update_cart')}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Order Summary */}
          <div className="w-full lg:w-[390px] flex-shrink-0">
            <div className="bg-[#f9f9f9] p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">{t('cart_total_title')}</h2>
              
              <div className="border border-gray-200 bg-white mb-6 text-sm">
                {/* Subtotal */}
                <div className="flex justify-between items-center border-b border-gray-200 p-4 gap-4">
                  <div className="font-bold text-gray-800 break-words">{t('subtotal')}</div>
                  <div className="text-gray-700 whitespace-nowrap tabular-nums text-right">{formatPrice(subtotal)}</div>
                </div>

                {/* Shipping Options */}
                {items.length > 0 && (
                  <div className="flex flex-col border-b border-gray-200 p-4 gap-3">
                    <div className="font-bold text-gray-800">{t('shipping')}</div>
                    <div className="space-y-2.5 text-gray-700">
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input 
                            type="radio" 
                            name="shipping" 
                            value="free" 
                            checked={shippingMethod === 'free'}
                            onChange={() => setShippingMethod('free')}
                            className="shrink-0 accent-[#e11d48]"
                          />
                          <span>{t('free_shipping')}</span>
                        </span>
                      </label>
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input 
                            type="radio" 
                            name="shipping" 
                            value="standard" 
                            checked={shippingMethod === 'standard'}
                            onChange={() => setShippingMethod('standard')}
                            className="shrink-0 accent-[#e11d48]"
                          />
                          <span>{t('standard_shipping').replace(/:\s*$/, '')}</span>
                        </span>
                        <span className="whitespace-nowrap tabular-nums font-medium text-gray-900 shrink-0">{formatPrice(21.87)}</span>
                      </label>
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input 
                            type="radio" 
                            name="shipping" 
                            value="express" 
                            checked={shippingMethod === 'express'}
                            onChange={() => setShippingMethod('express')}
                            className="shrink-0 accent-[#e11d48]"
                          />
                          <span>{t('express_shipping').replace(/:\s*$/, '')}</span>
                        </span>
                        <span className="whitespace-nowrap tabular-nums font-medium text-gray-900 shrink-0">{formatPrice(53.87)}</span>
                      </label>
                      
                      <p className="text-xs text-gray-500 pt-2">{t('shipping_update_msg')}</p>
                      
                      <button className="text-gray-800 underline text-sm hover:text-gray-600">
                        {t('calculate_shipping')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Total */}
                <div className="flex justify-between p-4 bg-gray-50 items-center gap-4">
                  <div className="font-bold text-gray-800">{t('total')}</div>
                  <div className="text-lg font-bold text-gray-900 whitespace-nowrap tabular-nums text-right">{formatPrice(total)}</div>
                </div>
              </div>

              <button 
                onClick={() => router.push(localizePath('/checkout', locale))}
                disabled={items.length === 0}
                className="w-full bg-[#111] hover:bg-black text-white font-bold py-3.5 px-4 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('proceed_checkout')}
              </button>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
