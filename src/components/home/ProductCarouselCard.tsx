'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCurrency } from '@/components/CurrencyProvider';
import { useTranslations, useLocale } from 'next-intl';
import { localizePath } from '@/lib/i18nRouting';

export type TechTabBucket = 'smartphones' | 'smartwatches' | 'laptops' | 'tablets';

export interface ProductItem {
  id: string;
  title: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  discountLabel?: string | null;
  categorySlug?: string;
  categoryName?: string;
  allCategories?: string;
  categories?: { name: string; slug: string }[];
  tabBucket?: TechTabBucket;
  isPromo?: boolean;
}

function ProductCardImage({
  src,
  alt,
  title,
  categoryName,
}: {
  src?: string;
  alt: string;
  title: string;
  categoryName?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (!src || imgError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200/70 p-4 text-center select-none">
        <svg
          className="w-11 h-11 text-stone-400 mb-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
        <span className="text-[11px] font-bold tracking-wider text-stone-500 uppercase line-clamp-1">
          {categoryName || 'WÄLTI SHOP'}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      title={title}
      fill
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      unoptimized={src.startsWith('http')}
      onError={() => setImgError(true)}
      className="object-contain p-2.5 group-hover:scale-105 transition-transform duration-500"
    />
  );
}

interface ProductCarouselCardProps {
  product: ProductItem;
  isWishlisted: boolean;
  onToggleWishlist: (e: React.MouseEvent, prod: ProductItem) => void;
  onOpenQuickView: (e: React.MouseEvent, prod: ProductItem) => void;
  onAddToCart: (prod: ProductItem) => void;
}

export default function ProductCarouselCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenQuickView,
  onAddToCart,
}: ProductCarouselCardProps) {
  const { formatPrice } = useCurrency();
  const t = useTranslations('Home.carousel_card');
  const locale = useLocale();
  const productHref = localizePath(`/produit/${product.slug}`, locale);

  return (
    <div className="w-[84vw] max-w-[320px] sm:max-w-none sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] shrink-0 snap-start bg-white rounded-2xl border border-stone-200 hover:border-[#e11d48] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-3.5 sm:p-4 flex flex-col justify-between group">
      <div>
        {/* Image & Badges Container */}
        <div className="relative rounded-xl bg-stone-50 border border-stone-100 aspect-square flex items-center justify-center mb-4 overflow-hidden group/img">
          {/* Top Left Badges */}
          <div className="absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1 pointer-events-none">
            {product.discountLabel ? (
              <span className="px-2.5 py-1 bg-[#e11d48] text-white font-extrabold text-[10px] rounded-md uppercase tracking-wider shadow-xs">
                {product.discountLabel}
              </span>
            ) : null}
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold text-[10px] rounded border border-emerald-200 shadow-xs">
              {t('in_stock')}
            </span>
          </div>

          {/* Top Right Action Icons: Wishlist & Quick View */}
          <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => onToggleWishlist(e, product)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                isWishlisted
                  ? 'bg-[#e11d48] text-white shadow-rose-500/30 ring-2 ring-rose-300'
                  : 'bg-white/95 text-stone-700 hover:bg-[#e11d48] hover:text-white border border-stone-200/80 hover:border-[#e11d48]'
              }`}
              title={isWishlisted ? t('remove_wishlist') : t('add_wishlist')}
              aria-label={isWishlisted ? t('remove_wishlist') : t('add_wishlist')}
            >
              <svg
                className="w-4 h-4"
                fill={isWishlisted ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={(e) => onOpenQuickView(e, product)}
              className="w-8 h-8 rounded-full bg-white/95 text-stone-700 hover:bg-[#e11d48] hover:text-white border border-stone-200/80 hover:border-[#e11d48] flex items-center justify-center transition-all shadow-md cursor-pointer"
              title={t('quick_view')}
              aria-label={t('quick_view')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            </button>
          </div>

          {/* Product Image */}
          <Link href={productHref} className="w-full h-full block">
            <ProductCardImage
              src={product.images && product.images[0] ? product.images[0] : undefined}
              alt={product.title}
              title={product.title}
              categoryName={product.categoryName}
            />
          </Link>
        </div>

        {/* Category & Title */}
        <div className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-1 flex flex-wrap items-center gap-1 z-20 relative">
          {product.categories && product.categories.length > 0 ? (
            product.categories.slice(0, 2).map((cat, idx) => (
              <React.Fragment key={cat.slug || idx}>
                <Link
                  href={localizePath(`/${cat.slug}`, locale)}
                  className="hover:text-[#e11d48] hover:underline transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {cat.name}
                </Link>
                {idx === 0 && product.categories!.length > 1 && (
                  <span className="text-stone-300 font-normal">,</span>
                )}
              </React.Fragment>
            ))
          ) : product.categorySlug ? (
            <Link
              href={localizePath(`/${product.categorySlug}`, locale)}
              className="hover:text-[#e11d48] hover:underline transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              {product.categoryName || 'High-Tech'}
            </Link>
          ) : (
            <span>{product.categoryName || 'High-Tech'}</span>
          )}
        </div>

        <Link href={productHref}>
          <h4 className="font-bold text-stone-900 text-sm mt-1 line-clamp-2 min-h-[40px] group-hover:text-[#e11d48] transition-colors">
            {product.title}
          </h4>
        </Link>
      </div>

      {/* Price & Add to Cart Button */}
      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-stone-400 line-through text-[11px] sm:text-xs block font-medium whitespace-nowrap tabular-nums">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
          <span className="text-stone-900 font-extrabold text-[14px] xl:text-[15px] leading-tight tracking-tight whitespace-nowrap tabular-nums block">
            {formatPrice(product.price)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onAddToCart(product)}
          className="px-2.5 sm:px-3 py-2 bg-stone-900 hover:bg-[#e11d48] text-white rounded-xl text-[11px] sm:text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap"
          title={t('add_title', { title: product.title })}
        >
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span>{t('add')}</span>
        </button>
      </div>
    </div>
  );
}
