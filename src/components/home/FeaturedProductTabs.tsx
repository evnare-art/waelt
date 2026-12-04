'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import QuickViewModal from '@/components/product/QuickViewModal';
import ProductCarouselCard, {
  ProductItem,
  TechTabBucket,
} from '@/components/home/ProductCarouselCard';
import { useTranslations } from 'next-intl';

export type { ProductItem, TechTabBucket };

interface FeaturedProductTabsProps {
  initialProducts?: ProductItem[];
}

function inferTechBucket(p: ProductItem): TechTabBucket {
  if (p.tabBucket) return p.tabBucket;
  const text = `${p.title || ''} ${p.categorySlug || ''} ${p.allCategories || ''}`.toLowerCase();
  if (
    text.includes('tablette') ||
    text.includes('ipad') ||
    text.includes('galaxy tab') ||
    text.includes('nxtpaper')
  ) {
    return 'tablets';
  }
  if (text.includes('watch') || text.includes('montre')) {
    return 'smartwatches';
  }
  if (
    text.includes('macbook') ||
    text.includes('notebook') ||
    text.includes('ordinateur') ||
    text.includes('laptop')
  ) {
    return 'laptops';
  }
  return 'smartphones';
}

const TAB_FOOTER_LINKS: Record<string, { label: string; href: string }> = {
  all: { label: 'Explorer tout le catalogue', href: '/shop' },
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

export default function FeaturedProductTabs({
  initialProducts = [],
}: FeaturedProductTabsProps) {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const cartStore = useCartStore();
  const wishlistStore = useWishlistStore();
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const t = useTranslations('Home.featured_tabs');

  const products = initialProducts;

  const tabs = [
    { id: 'all', label: t('tab_all') },
    { id: 'smartphones', label: t('tab_smartphones') },
    { id: 'smartwatches', label: t('tab_smartwatches') },
    { id: 'laptops', label: t('tab_laptops') },
    { id: 'tablets', label: t('tab_tablets') },
  ];

  const localizedFooterLinks: Record<string, { label: string; href: string }> = {
    all: { label: t('footer_all'), href: TAB_FOOTER_LINKS.all.href },
    smartphones: { label: t('footer_smartphones'), href: TAB_FOOTER_LINKS.smartphones.href },
    smartwatches: { label: t('footer_smartwatches'), href: TAB_FOOTER_LINKS.smartwatches.href },
    laptops: { label: t('footer_laptops'), href: TAB_FOOTER_LINKS.laptops.href },
    tablets: { label: t('footer_tablets'), href: TAB_FOOTER_LINKS.tablets.href },
  };

  const filteredProducts = React.useMemo(() => {
    if (activeTab === 'all') return products;
    return products.filter((p) => inferTechBucket(p) === activeTab);
  }, [products, activeTab]);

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

    setToastMessage(t('added_toast', { title: product.title }));
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const hasSlider = filteredProducts.length > 4;
  const activeFooterLink = localizedFooterLinks[activeTab] || localizedFooterLinks.all;

  return (
    <section
      id="catalogue"
      aria-label={t('aria_label')}
      className="py-12 sm:py-14 bg-stone-100/70 border-t border-stone-200 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Category Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[#e11d48] font-extrabold text-xs uppercase tracking-[0.14em] block">
              {t('eyebrow')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight mt-1">
              {t('title')}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Strictly 5 Category Filter Tabs */}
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
                  aria-label={t('prev')}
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
                  aria-label={t('next')}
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
              {t('empty')}
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#e11d48] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90 transition"
            >
              <span>{t('view_shop')}</span>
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
                aria-label={t('prev')}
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
                aria-label={t('next')}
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
                <ProductCarouselCard
                  key={prod.id}
                  product={prod}
                  isWishlisted={wishlistStore.hasItem(prod.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onOpenQuickView={handleOpenQuickView}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>

            {/* Mobile Swipe Indicator */}
            {hasSlider && (
              <div className="flex items-center justify-between sm:hidden mt-4 pt-2">
                <span className="text-xs font-semibold text-stone-500">
                  {t('mobile_swipe', { count: filteredProducts.length })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scroll('left')}
                    disabled={!canScrollLeft}
                    aria-label={t('prev')}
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
                    aria-label={t('next')}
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
