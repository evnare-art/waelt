'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import QuickViewModal from '@/components/product/QuickViewModal';
import ProductCarouselCard, { ProductItem } from '@/components/home/ProductCarouselCard';

interface PromoProductsSectionProps {
  initialProducts?: ProductItem[];
}

export default function PromoProductsSection({
  initialProducts = [],
}: PromoProductsSectionProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const cartStore = useCartStore();
  const wishlistStore = useWishlistStore();
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  const products = initialProducts;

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
  }, [products]);

  if (!products || products.length === 0) {
    return null;
  }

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

  const hasSlider = products.length > 4;

  return (
    <section
      id="promotions"
      aria-label="Articles en promotion"
      className="py-12 sm:py-14 bg-gradient-to-b from-rose-50/55 via-white to-white border-t border-stone-200 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[#e11d48] font-extrabold text-xs uppercase tracking-[0.14em] block">
              Offres Spéciales
            </span>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Articles en Promotion
              </h2>
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-rose-100 text-[#e11d48] text-xs font-bold border border-rose-200">
                {products.length} offres
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/sale"
              className="text-xs sm:text-sm font-bold text-[#e11d48] hover:text-rose-700 flex items-center gap-1 shrink-0 transition-colors group whitespace-nowrap"
            >
              <span>Voir toutes les promos</span>
              <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
            </Link>

            {hasSlider && (
              <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  disabled={!canScrollLeft}
                  aria-label="Promotions précédentes"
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
                  aria-label="Promotions suivantes"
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

        {/* Carousel Track */}
        <div className="relative group/carousel">
          {hasSlider && canScrollLeft && (
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Promotions précédentes"
              className="hidden lg:flex absolute -left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white text-stone-900 shadow-xl border border-stone-200 items-center justify-center hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] transition-all cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {hasSlider && canScrollRight && (
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Promotions suivantes"
              className="hidden lg:flex absolute -right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white text-stone-900 shadow-xl border border-stone-200 items-center justify-center hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] transition-all cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          <div
            ref={sliderRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-3 pt-1 px-1"
          >
            {products.map((prod) => (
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
                {products.length} promotions disponibles (glisser pour voir plus)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  disabled={!canScrollLeft}
                  aria-label="Promotions précédentes"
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
                  aria-label="Promotions suivantes"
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
