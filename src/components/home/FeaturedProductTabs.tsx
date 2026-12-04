'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import QuickViewModal from '@/components/product/QuickViewModal';
import { useCurrency } from '@/components/CurrencyProvider';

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

interface FeaturedProductTabsProps {
  initialProducts?: ProductItem[];
}

function inferTechBucket(p: ProductItem): TechTabBucket {
  if (p.tabBucket) return p.tabBucket;
  const text = `${p.title || ''} ${p.categorySlug || ''} ${p.allCategories || ''}`.toLowerCase();
  if (text.includes('tablette') || text.includes('ipad') || text.includes('galaxy tab') || text.includes('nxtpaper')) {
    return 'tablets';
  }
  if (text.includes('watch') || text.includes('montre')) {
    return 'smartwatches';
  }
  if (text.includes('macbook') || text.includes('notebook') || text.includes('ordinateur') || text.includes('laptop')) {
    return 'laptops';
  }
  return 'smartphones';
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
          {categoryName || 'WÄLTY SHOP'}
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

const TAB_FOOTER_LINKS: Record<string, { label: string; href: string }> = {
  all: { label: 'Explorer tout le catalogue', href: '/shop' },
  promos: { label: 'Voir toutes les promotions', href: '/sale' },
  smartphones: { label: 'Tous les Smartphones', href: '/product-category/smartphones' },
  smartwatches: {
    label: 'Toutes les Smartwatches',
    href: '/product-category/smartwatches-montres-de-sport',
  },
  laptops: {
    label: 'Tous les PC & MacBook',
    href: '/product-category/ordinateur-portable',
  },
  tablets: { label: 'Toutes les Tablettes', href: '/product-category/tablette-2' },
};

export default function FeaturedProductTabs({ initialProducts = [] }: FeaturedProductTabsProps) {
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const cartStore = useCartStore();
  const wishlistStore = useWishlistStore();
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  const products = initialProducts;

  const tabs = [
    { id: 'all', label: 'Tous' },
    { id: 'promos', label: 'Offres & Promos' },
    { id: 'smartphones', label: 'Smartphones' },
    { id: 'smartwatches', label: 'Smartwatches' },
    { id: 'laptops', label: 'PC & MacBook' },
    { id: 'tablets', label: 'Tablettes' },
  ];

  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'promos') {
        return (
          p.isPromo ||
          Boolean(p.compareAtPrice && p.compareAtPrice > p.price) ||
          Boolean(p.discountLabel && p.discountLabel.trim() !== '')
        );
      }
      return inferTechBucket(p) === activeTab;
    });
  }, [products, activeTab]);

  const promoCount = React.useMemo(
    () =>
      products.filter(
        (p) =>
          p.isPromo ||
          Boolean(p.compareAtPrice && p.compareAtPrice > p.price) ||
          Boolean(p.discountLabel && p.discountLabel.trim() !== '')
      ).length,
    [products]
  );

  const handleToggleWishlist = (e: React.MouseEvent, prod: ProductItem) => {
    e.preventDefault();
    e.stopPropagation();
    const wasWishlisted = wishlistStore.hasItem(prod.id);
    wishlistStore.toggleItem(prod.id);
    if (!wasWishlisted) {
      wishlistStore.setIsOpen(true);
    }
  };

  const handleOpenQuickView = (e: React.MouseEvent, prod: ProductItem) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct({
      id: prod.id,
      title: prod.title,
      slug: prod.slug,
      price: prod.price,
      compareAtPrice: prod.compareAtPrice,
      images: prod.images,
      description: '',
      shortDescription: prod.discountLabel || '',
      category: prod.categoryName || '',
      stock: 15,
      type: 'SIMPLE',
    });
    setIsQuickViewOpen(true);
  };

  const checkScrollState = () => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setCanScrollLeft(scrollLeft > 15);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 15);
  };

  useEffect(() => {
    const el = sliderRef.current;
    if (!el) return;
    checkScrollState();
    el.addEventListener('scroll', checkScrollState, { passive: true });
    window.addEventListener('resize', checkScrollState);
    return () => {
      el.removeEventListener('scroll', checkScrollState);
      window.removeEventListener('resize', checkScrollState);
    };
  }, [filteredProducts]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    const container = sliderRef.current;
    const scrollAmount = container.clientWidth * 0.85;
    container.scrollBy({
      left: direction === 'right' ? scrollAmount : -scrollAmount,
      behavior: 'smooth',
    });
  };

  const handleAddToCart = (product: ProductItem) => {
    cartStore.addItem({
      id: product.id,
      productId: product.id,
      title: product.title,
      price: product.price,
      image: product.images[0] || '',
      quantity: 1,
    });
    cartStore.setIsOpen(true);

    setToastMessage(`✓ ${product.title} ajouté au panier !`);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const hasSlider = filteredProducts.length > 4;
  const activeFooterLink = TAB_FOOTER_LINKS[activeTab] || TAB_FOOTER_LINKS.all;

  return (
    <section
      id="catalogue"
      aria-label="Produits en vedette"
      className="py-12 sm:py-14 bg-stone-100/70 border-t border-stone-200 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[#e11d48] font-extrabold text-xs uppercase tracking-[0.14em] block">
              Sélection High-Tech
            </span>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Produits en Vedette
              </h2>
              {promoCount > 0 && (
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-rose-100 text-[#e11d48] text-xs font-bold border border-rose-200">
                  {promoCount} en promotion
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Interactive Filter Tabs */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-stone-200 shadow-xs overflow-x-auto no-scrollbar">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#e11d48] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Carousel Navigation Arrows in Header */}
            {hasSlider && (
              <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  disabled={!canScrollLeft}
                  aria-label="Produits précédents"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    canScrollLeft
                      ? 'bg-white border-stone-300 text-stone-800 hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] shadow-xs'
                      : 'bg-stone-100 border-stone-200 text-stone-300 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => scroll('right')}
                  disabled={!canScrollRight}
                  aria-label="Produits suivants"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    canScrollRight
                      ? 'bg-white border-stone-300 text-stone-800 hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] shadow-xs'
                      : 'bg-stone-100 border-stone-200 text-stone-300 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Empty State or Product Track */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center">
            <p className="text-sm text-stone-600 font-medium mb-4">
              Aucun produit disponible dans cette sélection pour le moment.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#e11d48] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90 transition"
            >
              <span>Voir toute la boutique</span>
              <span>&rarr;</span>
            </Link>
          </div>
        ) : (
          <div className="relative group/carousel">
            {/* Floating Left Arrow on Desktop */}
            {hasSlider && canScrollLeft && (
              <button
                type="button"
                onClick={() => scroll('left')}
                aria-label="Produits précédents"
                className="hidden lg:flex absolute -left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white text-stone-900 shadow-xl border border-stone-200 items-center justify-center hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] transition-all cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            {/* Floating Right Arrow on Desktop */}
            {hasSlider && canScrollRight && (
              <button
                type="button"
                onClick={() => scroll('right')}
                aria-label="Produits suivants"
                className="hidden lg:flex absolute -right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white text-stone-900 shadow-xl border border-stone-200 items-center justify-center hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] transition-all cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}

            {/* Product Cards Track */}
            <div
              ref={sliderRef}
              className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-3 pt-1 px-1"
            >
              {filteredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="w-[84vw] max-w-[320px] sm:max-w-none sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] shrink-0 snap-start bg-white rounded-2xl border border-stone-200 hover:border-[#e11d48] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-3.5 sm:p-4 flex flex-col justify-between group"
                >
                  <div>
                    {/* Image & Badges Container */}
                    <div className="relative rounded-xl bg-stone-50 border border-stone-100 aspect-square flex items-center justify-center mb-4 overflow-hidden group/img">
                      {/* Top Left Badges */}
                      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1 pointer-events-none">
                        {prod.discountLabel ? (
                          <span className="px-2.5 py-1 bg-[#e11d48] text-white font-extrabold text-[10px] rounded-md uppercase tracking-wider shadow-xs">
                            {prod.discountLabel}
                          </span>
                        ) : null}
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold text-[10px] rounded border border-emerald-200 shadow-xs">
                          En stock
                        </span>
                      </div>

                      {/* Top Right Action Icons: Wishlist & Quick View */}
                      <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleToggleWishlist(e, prod)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                            wishlistStore.hasItem(prod.id)
                              ? 'bg-[#e11d48] text-white shadow-rose-500/30 ring-2 ring-rose-300'
                              : 'bg-white/95 text-stone-700 hover:bg-[#e11d48] hover:text-white border border-stone-200/80 hover:border-[#e11d48]'
                          }`}
                          title={
                            wishlistStore.hasItem(prod.id)
                              ? 'Retirer des favoris'
                              : 'Ajouter aux favoris'
                          }
                          aria-label={
                            wishlistStore.hasItem(prod.id)
                              ? 'Retirer des favoris'
                              : 'Ajouter aux favoris'
                          }
                        >
                          <svg
                            className="w-4 h-4"
                            fill={wishlistStore.hasItem(prod.id) ? 'currentColor' : 'none'}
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
                          onClick={(e) => handleOpenQuickView(e, prod)}
                          className="w-8 h-8 rounded-full bg-white/95 text-stone-700 hover:bg-[#e11d48] hover:text-white border border-stone-200/80 hover:border-[#e11d48] flex items-center justify-center transition-all shadow-md cursor-pointer"
                          title="Aperçu rapide"
                          aria-label="Aperçu rapide"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                      </div>

                      {/* Product Image */}
                      <Link href={`/produto/${prod.slug}`} className="w-full h-full block">
                        <ProductCardImage
                          src={prod.images && prod.images[0] ? prod.images[0] : undefined}
                          alt={prod.title}
                          title={prod.title}
                          categoryName={prod.categoryName}
                        />
                      </Link>
                    </div>

                    {/* Category & Title */}
                    <div className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-1 flex flex-wrap items-center gap-1 z-20 relative">
                      {prod.categories && prod.categories.length > 0 ? (
                        prod.categories.slice(0, 2).map((cat, idx) => (
                          <React.Fragment key={cat.slug || idx}>
                            <Link
                              href={`/product-category/${cat.slug}`}
                              className="hover:text-[#e11d48] hover:underline transition-colors"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {cat.name}
                            </Link>
                            {idx === 0 && prod.categories!.length > 1 && (
                              <span className="text-stone-300 font-normal">,</span>
                            )}
                          </React.Fragment>
                        ))
                      ) : prod.categorySlug ? (
                        <Link
                          href={`/product-category/${prod.categorySlug}`}
                          className="hover:text-[#e11d48] hover:underline transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {prod.categoryName || 'High-Tech'}
                        </Link>
                      ) : (
                        <span>{prod.categoryName || 'High-Tech'}</span>
                      )}
                    </div>

                    <Link href={`/produto/${prod.slug}`}>
                      <h4 className="font-bold text-stone-900 text-sm mt-1 line-clamp-2 min-h-[40px] group-hover:text-[#e11d48] transition-colors">
                        {prod.title}
                      </h4>
                    </Link>
                  </div>

                  {/* Price & Add to Cart Button */}
                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      {prod.compareAtPrice && prod.compareAtPrice > prod.price && (
                        <span className="text-stone-400 line-through text-xs block font-medium">
                          {formatPrice(prod.compareAtPrice)}
                        </span>
                      )}
                      <span className="text-stone-900 font-extrabold text-base sm:text-lg">
                        {formatPrice(prod.price)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(prod)}
                      className="px-3.5 py-2 bg-stone-900 hover:bg-[#e11d48] text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
                      title={`Ajouter ${prod.title} au panier`}
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                      <span>Ajouter</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Swipe Indicator */}
            {hasSlider && (
              <div className="flex items-center justify-between sm:hidden mt-4 pt-2">
                <span className="text-xs font-semibold text-stone-500">
                  {filteredProducts.length} produits disponibles (glisser pour voir plus)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scroll('left')}
                    disabled={!canScrollLeft}
                    aria-label="Produits précédents"
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                      canScrollLeft
                        ? 'bg-white text-stone-900 border-stone-300'
                        : 'bg-stone-100 text-stone-300 border-stone-200'
                    }`}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => scroll('right')}
                    disabled={!canScrollRight}
                    aria-label="Produits suivants"
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                      canScrollRight
                        ? 'bg-white text-stone-900 border-stone-300'
                        : 'bg-stone-100 text-stone-300 border-stone-200'
                    }`}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Contextual Footer Link */}
        <div className="mt-7 flex justify-center sm:justify-end">
          <Link
            href={activeFooterLink.href}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2 text-xs font-bold uppercase tracking-wider text-stone-800 hover:border-[#e11d48] hover:text-[#e11d48] transition-colors shadow-xs group"
          >
            <span>{activeFooterLink.label}</span>
            <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
          </Link>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-stone-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-stone-700 text-xs font-semibold flex items-center gap-3 z-50">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          isOpen={isQuickViewOpen}
          onClose={() => setIsQuickViewOpen(false)}
          product={quickViewProduct}
        />
      )}
    </section>
  );
}
