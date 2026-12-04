'use client';

import React, { useState } from 'react';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import { WaeltPromoBentoConfig } from '@/components/home/WaeltPromoBento';

interface WaeltPromoBentoEditorProps {
  section: SectionConfig;
  updateSectionSettings: (
    id: string,
    keyOrUpdates: string | Record<string, any>,
    value?: any
  ) => void;
  handleUpload: (id: string, key: string) => void;
  goBack: () => void;
}

const DEFAULT_BENTO_VALUES: Required<
  Pick<
    WaeltPromoBentoConfig,
    | 'watchImage'
    | 'watchBadge'
    | 'watchLink'
    | 'laptopImage'
    | 'laptopSubtitle'
    | 'laptopBadge'
    | 'laptopLink'
    | 'phoneImage'
    | 'phoneSubtitle'
    | 'phoneBadge'
    | 'phoneLink'
    | 'badgeText'
    | 'discountPill'
    | 'titlePrefix'
    | 'titleHighlight'
    | 'subtitleBefore'
    | 'couponCode'
    | 'subtitleAfter'
    | 'showCta'
    | 'ctaText'
    | 'ctaLink'
    | 'accentColor'
    | 'bgColor'
  >
> = {
  watchImage: '/promo-smartwatch.png',
  watchBadge: 'AUX PRIX JUSTES !',
  watchLink: '/product-category/smartwatches-montres-de-sport',
  laptopImage: '/promo-laptops.png',
  laptopSubtitle: 'MACBOOK & NOTEBOOK',
  laptopBadge: 'À PRIX CASSÉS',
  laptopLink: '/product-category/ordinateur-portable',
  phoneImage: '/promo-smartphones.png',
  phoneSubtitle: 'PROFITEZ DES MEILLEURES OFFRES',
  phoneBadge: "JUSQU'À 30% DE RÉDUCTION",
  phoneLink: '/product-category/smartphones',
  badgeText: 'OFFRE DE BIENVENUE',
  discountPill: '-20 CHF',
  titlePrefix: 'VOTRE PREMIÈRE FOIS SUR',
  titleHighlight: 'WÄLTY SHOP ?',
  subtitleBefore: 'Utilisez le code',
  couponCode: 'NOE2728KP',
  subtitleAfter: 'pour une réduction de 20 CHF sur votre premier achat',
  showCta: true,
  ctaText: "Profiter de l'offre",
  ctaLink: '/shop',
  accentColor: '#e11d48',
  bgColor: '#f4f4f5',
};

export default function WaeltPromoBentoEditor({
  section,
  updateSectionSettings,
  handleUpload,
  goBack,
}: WaeltPromoBentoEditorProps) {
  const [openTab, setOpenTab] = useState<'cards' | 'coupon'>('cards');
  const settings: WaeltPromoBentoConfig = section.settings || {};

  const getVal = <K extends keyof typeof DEFAULT_BENTO_VALUES>(key: K) => {
    return settings[key] !== undefined ? settings[key] : DEFAULT_BENTO_VALUES[key];
  };

  const handleReset = () => {
    updateSectionSettings(section.id, { ...DEFAULT_BENTO_VALUES });
  };

  return (
    <div className="space-y-4 text-xs text-stone-700">
      <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-[11px] text-rose-900">
        <p className="font-bold">Mosaïque Promo &amp; Coupon Bienvenue</p>
        <p className="mt-0.5 text-rose-700">
          Combine les 3 bannières promo (Smartwatch, Ordinateurs, Smartphones) et le ticket code promo.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1 border border-stone-200">
        <button
          type="button"
          onClick={() => setOpenTab('cards')}
          className={`py-1.5 rounded-md font-bold transition cursor-pointer ${
            openTab === 'cards' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          3 Bannières Promo
        </button>
        <button
          type="button"
          onClick={() => setOpenTab('coupon')}
          className={`py-1.5 rounded-md font-bold transition cursor-pointer ${
            openTab === 'coupon' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          Coupon Bienvenue
        </button>
      </div>

      {openTab === 'cards' ? (
        <div className="space-y-4">
          {/* Card 1: Smartwatch */}
          <div className="p-3 rounded-lg border border-stone-200 bg-stone-50/70 space-y-2">
            <h4 className="font-bold text-stone-900">1. Carte Smartwatch (gauche)</h4>
            <div>
              <label className="block font-semibold mb-1">Image</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={getVal('watchImage')}
                  onChange={(e) => updateSectionSettings(section.id, 'watchImage', e.target.value)}
                  className="flex-1 rounded border border-stone-300 px-2 py-1 text-[11px] bg-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUpload(section.id, 'watchImage')}
                  className="px-2 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 font-semibold text-[11px] shrink-0"
                >
                  Choisir
                </button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Badge rouge</label>
              <input
                type="text"
                value={getVal('watchBadge')}
                onChange={(e) => updateSectionSettings(section.id, 'watchBadge', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Lien URL</label>
              <input
                type="text"
                value={getVal('watchLink')}
                onChange={(e) => updateSectionSettings(section.id, 'watchLink', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
          </div>

          {/* Card 2: Ordinateurs Portables */}
          <div className="p-3 rounded-lg border border-stone-200 bg-stone-50/70 space-y-2">
            <h4 className="font-bold text-stone-900">2. Carte Ordinateurs Portables</h4>
            <div>
              <label className="block font-semibold mb-1">Image</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={getVal('laptopImage')}
                  onChange={(e) => updateSectionSettings(section.id, 'laptopImage', e.target.value)}
                  className="flex-1 rounded border border-stone-300 px-2 py-1 text-[11px] bg-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUpload(section.id, 'laptopImage')}
                  className="px-2 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 font-semibold text-[11px] shrink-0"
                >
                  Choisir
                </button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Sous-titre rouge</label>
              <input
                type="text"
                value={getVal('laptopSubtitle')}
                onChange={(e) => updateSectionSettings(section.id, 'laptopSubtitle', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Badge rouge</label>
              <input
                type="text"
                value={getVal('laptopBadge')}
                onChange={(e) => updateSectionSettings(section.id, 'laptopBadge', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Lien URL</label>
              <input
                type="text"
                value={getVal('laptopLink')}
                onChange={(e) => updateSectionSettings(section.id, 'laptopLink', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
          </div>

          {/* Card 3: Smartphones */}
          <div className="p-3 rounded-lg border border-stone-200 bg-stone-50/70 space-y-2">
            <h4 className="font-bold text-stone-900">3. Carte Smartphones</h4>
            <div>
              <label className="block font-semibold mb-1">Image</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={getVal('phoneImage')}
                  onChange={(e) => updateSectionSettings(section.id, 'phoneImage', e.target.value)}
                  className="flex-1 rounded border border-stone-300 px-2 py-1 text-[11px] bg-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUpload(section.id, 'phoneImage')}
                  className="px-2 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 font-semibold text-[11px] shrink-0"
                >
                  Choisir
                </button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Sous-titre</label>
              <input
                type="text"
                value={getVal('phoneSubtitle')}
                onChange={(e) => updateSectionSettings(section.id, 'phoneSubtitle', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Badge rouge</label>
              <input
                type="text"
                value={getVal('phoneBadge')}
                onChange={(e) => updateSectionSettings(section.id, 'phoneBadge', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Lien URL</label>
              <input
                type="text"
                value={getVal('phoneLink')}
                onChange={(e) => updateSectionSettings(section.id, 'phoneLink', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1 bg-white outline-none"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Badge</label>
              <input
                type="text"
                value={getVal('badgeText')}
                onChange={(e) => updateSectionSettings(section.id, 'badgeText', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Pastille remise</label>
              <input
                type="text"
                value={getVal('discountPill')}
                onChange={(e) => updateSectionSettings(section.id, 'discountPill', e.target.value)}
                className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Titre (partie standard)</label>
            <input
              type="text"
              value={getVal('titlePrefix')}
              onChange={(e) => updateSectionSettings(section.id, 'titlePrefix', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Titre (partie accentuée)</label>
            <input
              type="text"
              value={getVal('titleHighlight')}
              onChange={(e) => updateSectionSettings(section.id, 'titleHighlight', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Code promo</label>
            <input
              type="text"
              value={getVal('couponCode')}
              onChange={(e) =>
                updateSectionSettings(section.id, 'couponCode', e.target.value.toUpperCase())
              }
              className="w-full rounded border border-stone-300 px-2 py-1.5 font-mono font-bold tracking-wider outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Texte avant le code</label>
            <input
              type="text"
              value={getVal('subtitleBefore')}
              onChange={(e) => updateSectionSettings(section.id, 'subtitleBefore', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Texte après le code</label>
            <textarea
              rows={2}
              value={getVal('subtitleAfter')}
              onChange={(e) => updateSectionSettings(section.id, 'subtitleAfter', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 outline-none resize-none"
            />
          </div>

          <div className="border-t border-stone-200 pt-2.5 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-800">
              <input
                type="checkbox"
                checked={Boolean(getVal('showCta'))}
                onChange={(e) => updateSectionSettings(section.id, 'showCta', e.target.checked)}
                className="rounded border-stone-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Afficher le bouton CTA</span>
            </label>

            {Boolean(getVal('showCta')) && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Texte CTA</label>
                  <input
                    type="text"
                    value={getVal('ctaText')}
                    onChange={(e) => updateSectionSettings(section.id, 'ctaText', e.target.value)}
                    className="w-full rounded border border-stone-300 px-2 py-1 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lien CTA</label>
                  <input
                    type="text"
                    value={getVal('ctaLink')}
                    onChange={(e) => updateSectionSettings(section.id, 'ctaLink', e.target.value)}
                    className="w-full rounded border border-stone-300 px-2 py-1 outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 pt-2.5 grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Couleur accent</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={getVal('accentColor')}
                  onChange={(e) => updateSectionSettings(section.id, 'accentColor', e.target.value)}
                  className="h-7 w-8 cursor-pointer rounded border border-stone-300 p-0.5 bg-white"
                />
                <input
                  type="text"
                  value={getVal('accentColor')}
                  onChange={(e) => updateSectionSettings(section.id, 'accentColor', e.target.value)}
                  className="w-full rounded border border-stone-300 px-1.5 py-1 text-[11px] font-mono outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Fond coupon</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={getVal('bgColor')}
                  onChange={(e) => updateSectionSettings(section.id, 'bgColor', e.target.value)}
                  className="h-7 w-8 cursor-pointer rounded border border-stone-300 p-0.5 bg-white"
                />
                <input
                  type="text"
                  value={getVal('bgColor')}
                  onChange={(e) => updateSectionSettings(section.id, 'bgColor', e.target.value)}
                  className="w-full rounded border border-stone-300 px-1.5 py-1 text-[11px] font-mono outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-stone-200 pt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleReset}
          className="w-full py-1.5 border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-medium rounded-lg transition-colors"
        >
          Réinitialiser par défaut
        </button>
        <button
          type="button"
          onClick={goBack}
          className="w-full py-2 bg-stone-800 hover:bg-stone-900 text-white font-medium rounded-lg transition-colors"
        >
          Retour à la liste des sections
        </button>
      </div>
    </div>
  );
}
