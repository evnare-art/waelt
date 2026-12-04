'use client';

import React from 'react';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import { WelcomeCouponConfig } from '@/components/home/WelcomeCouponBanner';

interface WelcomeCouponBannerEditorProps {
  section: SectionConfig;
  updateSectionSettings: (
    id: string,
    keyOrUpdates: string | Record<string, any>,
    value?: any
  ) => void;
  goBack: () => void;
}

const DEFAULT_VALUES: Required<
  Pick<
    WelcomeCouponConfig,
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
  badgeText: 'OFFRE DE BIENVENUE',
  discountPill: '-20 CHF',
  titlePrefix: 'VOTRE PREMIÈRE FOIS SUR',
  titleHighlight: 'WÄLTI SHOP ?',
  subtitleBefore: 'Utilisez le code',
  couponCode: 'NOE2728KP',
  subtitleAfter: 'pour une réduction de 20 CHF sur votre premier achat',
  showCta: true,
  ctaText: "Profiter de l'offre",
  ctaLink: '/shop',
  accentColor: '#e11d48',
  bgColor: '#f4f4f5',
};

export default function WelcomeCouponBannerEditor({
  section,
  updateSectionSettings,
  goBack,
}: WelcomeCouponBannerEditorProps) {
  const settings: WelcomeCouponConfig = section.settings || {};

  const getValue = <K extends keyof typeof DEFAULT_VALUES>(key: K) => {
    return settings[key] !== undefined ? settings[key] : DEFAULT_VALUES[key];
  };

  const handleReset = () => {
    updateSectionSettings(section.id, { ...DEFAULT_VALUES });
  };

  return (
    <div className="space-y-4 text-xs text-stone-700">
      <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-[11px] text-rose-900">
        <p className="font-bold">Bannière Code Promo (-20 CHF)</p>
        <p className="mt-0.5 text-rose-700">
          Affiche un coupon interactif avec copie en un clic du code promo et bouton d&apos;action.
        </p>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Badge</label>
            <input
              type="text"
              value={getValue('badgeText')}
              onChange={(e) => updateSectionSettings(section.id, 'badgeText', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
              placeholder="OFFRE DE BIENVENUE"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Pastille remise</label>
            <input
              type="text"
              value={getValue('discountPill')}
              onChange={(e) => updateSectionSettings(section.id, 'discountPill', e.target.value)}
              className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
              placeholder="-20 CHF"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">Titre (partie standard)</label>
          <input
            type="text"
            value={getValue('titlePrefix')}
            onChange={(e) => updateSectionSettings(section.id, 'titlePrefix', e.target.value)}
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
            placeholder="VOTRE PREMIÈRE FOIS SUR"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Titre (partie accentuée)
          </label>
          <input
            type="text"
            value={getValue('titleHighlight')}
            onChange={(e) => updateSectionSettings(section.id, 'titleHighlight', e.target.value)}
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
            placeholder="WÄLTI SHOP ?"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">Code promo</label>
          <input
            type="text"
            value={getValue('couponCode')}
            onChange={(e) =>
              updateSectionSettings(section.id, 'couponCode', e.target.value.toUpperCase())
            }
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs font-mono font-bold tracking-wider focus:border-rose-500 outline-none"
            placeholder="NOE2728KP"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Texte avant le code promo
          </label>
          <input
            type="text"
            value={getValue('subtitleBefore')}
            onChange={(e) => updateSectionSettings(section.id, 'subtitleBefore', e.target.value)}
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
            placeholder="Utilisez le code"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Texte après le code promo
          </label>
          <textarea
            rows={2}
            value={getValue('subtitleAfter')}
            onChange={(e) => updateSectionSettings(section.id, 'subtitleAfter', e.target.value)}
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none resize-none"
            placeholder="pour une réduction de 20 CHF sur votre premier achat"
          />
        </div>

        <div className="border-t border-stone-200 pt-3 space-y-2.5">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-800">
            <input
              type="checkbox"
              checked={Boolean(getValue('showCta'))}
              onChange={(e) => updateSectionSettings(section.id, 'showCta', e.target.checked)}
              className="rounded border-stone-300 text-rose-600 focus:ring-rose-500"
            />
            <span>Afficher le bouton d&apos;action (CTA)</span>
          </label>

          {Boolean(getValue('showCta')) && (
            <div className="space-y-2 pl-1">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Texte du bouton</label>
                <input
                  type="text"
                  value={getValue('ctaText')}
                  onChange={(e) => updateSectionSettings(section.id, 'ctaText', e.target.value)}
                  className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
                  placeholder="Profiter de l'offre"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Lien du bouton</label>
                <input
                  type="text"
                  value={getValue('ctaLink')}
                  onChange={(e) => updateSectionSettings(section.id, 'ctaLink', e.target.value)}
                  className="w-full rounded border border-stone-300 px-2 py-1.5 text-xs focus:border-rose-500 outline-none"
                  placeholder="/shop"
                />
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-stone-200 pt-3 grid grid-cols-2 gap-2">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Couleur accent</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={getValue('accentColor')}
                onChange={(e) => updateSectionSettings(section.id, 'accentColor', e.target.value)}
                className="h-7 w-8 cursor-pointer rounded border border-stone-300 p-0.5 bg-white"
              />
              <input
                type="text"
                value={getValue('accentColor')}
                onChange={(e) => updateSectionSettings(section.id, 'accentColor', e.target.value)}
                className="w-full rounded border border-stone-300 px-1.5 py-1 text-[11px] font-mono outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Couleur de fond</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={getValue('bgColor')}
                onChange={(e) => updateSectionSettings(section.id, 'bgColor', e.target.value)}
                className="h-7 w-8 cursor-pointer rounded border border-stone-300 p-0.5 bg-white"
              />
              <input
                type="text"
                value={getValue('bgColor')}
                onChange={(e) => updateSectionSettings(section.id, 'bgColor', e.target.value)}
                className="w-full rounded border border-stone-300 px-1.5 py-1 text-[11px] font-mono outline-none"
              />
            </div>
          </div>
        </div>
      </div>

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
