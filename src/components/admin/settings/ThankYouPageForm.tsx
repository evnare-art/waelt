'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { updateSettingsBatch } from '@/actions/settings';
import {
  DEFAULT_THANK_YOU_CONFIG,
  THANK_YOU_SETTING_KEYS,
  ThankYouContent,
  parseThankYouConfig,
} from '@/lib/thankYouConfig';
import ThankYouCard from '@/components/thank-you/ThankYouCard';

export default function ThankYouPageForm({
  initialSettings,
}: {
  initialSettings: Record<string, string>;
}) {
  const tSettings = useTranslations('AdminSettings');
  const router = useRouter();

  const [activeLang, setActiveLang] = useState<'fr' | 'de'>('fr');
  const [configs, setConfigs] = useState<Record<'fr' | 'de', ThankYouContent>>(() => ({
    fr: parseThankYouConfig(initialSettings, 'fr'),
    de: parseThankYouConfig(initialSettings, 'de'),
  }));
  const [syncCoupon, setSyncCoupon] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const activeConfig = configs[activeLang];

  const updateField = <K extends keyof ThankYouContent>(field: K, value: ThankYouContent[K]) => {
    setConfigs((prev) => {
      const next = {
        ...prev,
        [activeLang]: {
          ...prev[activeLang],
          [field]: value,
        },
      };
      if (syncCoupon && (field === 'couponCode' || field === 'ctaLink' || field === 'accentColor' || field === 'cardBgColor')) {
        const otherLang = activeLang === 'fr' ? 'de' : 'fr';
        next[otherLang] = {
          ...next[otherLang],
          [field]: value,
        };
      }
      return next;
    });
  };

  const handleResetLang = () => {
    setConfigs((prev) => ({
      ...prev,
      [activeLang]: { ...DEFAULT_THANK_YOU_CONFIG[activeLang] },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');
    setError('');

    const res = await updateSettingsBatch({
      [THANK_YOU_SETTING_KEYS.fr]: JSON.stringify(configs.fr),
      [THANK_YOU_SETTING_KEYS.de]: JSON.stringify(configs.de),
    });

    if (res?.error) {
      setError(res.error);
    } else {
      setMessage(tSettings('update_success') || 'Modifications enregistrées avec succès.');
      router.refresh();
    }
    setIsLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 bg-white p-6 rounded-xl shadow-sm border border-gray-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Page Thank You (FR / DE)</h2>
          <p className="text-sm text-gray-500 mt-1">
            Personnalisez le contenu et l&apos;offre de bienvenue affichés après l&apos;inscription à la newsletter ou la confirmation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/${activeLang}/thank-you`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            Ouvrir /{activeLang}/thank-you
          </a>
        </div>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded-md border border-green-200 text-sm font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Language Tabs & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveLang('fr')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
              activeLang === 'fr'
                ? 'bg-[#e11d48] text-white shadow-xs'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Français (/fr/thank-you)
          </button>
          <button
            type="button"
            onClick={() => setActiveLang('de')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
              activeLang === 'de'
                ? 'bg-[#e11d48] text-white shadow-xs'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Deutsch (/de/thank-you)
          </button>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={syncCoupon}
              onChange={(e) => setSyncCoupon(e.target.checked)}
              className="rounded border-gray-300 text-[#e11d48] focus:ring-[#e11d48]"
            />
            Synchroniser code promo, lien &amp; couleurs FR/DE
          </label>

          <button
            type="button"
            onClick={handleResetLang}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
          >
            Réinitialiser ({activeLang.toUpperCase()})
          </button>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Section 1: En-tête */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50/50">
          <h3 className="md:col-span-2 text-sm font-bold text-gray-900 uppercase tracking-wide">
            1. En-tête
          </h3>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Sur-titre (Eyebrow)</label>
            <input
              type="text"
              value={activeConfig.eyebrow}
              onChange={(e) => updateField('eyebrow', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Titre principal</label>
            <input
              type="text"
              value={activeConfig.title}
              onChange={(e) => updateField('title', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Sous-titre</label>
            <input
              type="text"
              value={activeConfig.subtitle}
              onChange={(e) => updateField('subtitle', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
        </div>

        {/* Section 2: Introduction */}
        <div className="grid grid-cols-1 gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50/50">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
            2. Message d&apos;introduction
          </h3>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Accroche</label>
            <input
              type="text"
              value={activeConfig.introHeading}
              onChange={(e) => updateField('introHeading', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Paragraphe d&apos;introduction</label>
            <textarea
              rows={2}
              value={activeConfig.introBody}
              onChange={(e) => updateField('introBody', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
        </div>

        {/* Section 3: Carte Cadeau & Code Promo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50/50">
          <h3 className="md:col-span-2 text-sm font-bold text-gray-900 uppercase tracking-wide">
            3. Carte cadeau &amp; code promo
          </h3>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Sur-titre carte cadeau</label>
            <input
              type="text"
              value={activeConfig.giftEyebrow}
              onChange={(e) => updateField('giftEyebrow', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Titre carte cadeau</label>
            <input
              type="text"
              value={activeConfig.giftTitle}
              onChange={(e) => updateField('giftTitle', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Sous-titre carte cadeau</label>
            <input
              type="text"
              value={activeConfig.giftSubtitle}
              onChange={(e) => updateField('giftSubtitle', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Libellé de la remise (ex. 30 CHF DE RÉDUCTION)</label>
            <input
              type="text"
              value={activeConfig.discountLabel}
              onChange={(e) => updateField('discountLabel', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Code promo (doit exister dans Coupons)</label>
            <input
              type="text"
              value={activeConfig.couponCode}
              onChange={(e) => updateField('couponCode', e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-mono font-bold tracking-wider bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Instruction sous le code promo</label>
            <input
              type="text"
              value={activeConfig.couponHelper}
              onChange={(e) => updateField('couponHelper', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Texte du bouton CTA</label>
            <input
              type="text"
              value={activeConfig.ctaText}
              onChange={(e) => updateField('ctaText', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Lien du bouton CTA</label>
            <input
              type="text"
              value={activeConfig.ctaLink}
              onChange={(e) => updateField('ctaLink', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
        </div>

        {/* Section 4: Pied de carte & Apparence */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50/50">
          <h3 className="md:col-span-2 text-sm font-bold text-gray-900 uppercase tracking-wide">
            4. Clôture, signature &amp; couleurs
          </h3>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Titre de clôture</label>
            <input
              type="text"
              value={activeConfig.closingHeading}
              onChange={(e) => updateField('closingHeading', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">Message de clôture</label>
            <textarea
              rows={2}
              value={activeConfig.closingBody}
              onChange={(e) => updateField('closingBody', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Formule de politesse</label>
            <input
              type="text"
              value={activeConfig.signOff}
              onChange={(e) => updateField('signOff', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Nom de l&apos;équipe / signature</label>
            <input
              type="text"
              value={activeConfig.teamName}
              onChange={(e) => updateField('teamName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:border-[#e11d48] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Couleur du bouton CTA</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={activeConfig.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
                className="h-9 w-11 rounded border border-gray-300 p-0.5 bg-white cursor-pointer"
              />
              <input
                type="text"
                value={activeConfig.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-mono bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Couleur de fond de la carte</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={activeConfig.cardBgColor}
                onChange={(e) => updateField('cardBgColor', e.target.value)}
                className="h-9 w-11 rounded border border-gray-300 p-0.5 bg-white cursor-pointer"
              />
              <input
                type="text"
                value={activeConfig.cardBgColor}
                onChange={(e) => updateField('cardBgColor', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-mono bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Live Preview Block */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-gray-900">
            Aperçu en direct (Page Thank You)
          </h3>
          <span className="inline-flex items-center rounded-full bg-[#f4e4dc] px-3 py-1 text-xs font-semibold text-[#9a4b2a]">
            Live Preview ({activeLang.toUpperCase()})
          </span>
        </div>

        <div className="rounded-xl bg-white p-4 sm:p-6 border border-gray-100">
          <ThankYouCard content={activeConfig} locale={activeLang} preview />
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200 flex justify-end">
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2.5 bg-[#e11d48] hover:bg-[#be123c] text-white rounded-md disabled:bg-gray-400 text-sm font-semibold transition-colors cursor-pointer"
        >
          {isLoading ? (tSettings('saving') || 'Enregistrement...') : (tSettings('save_changes') || 'Enregistrer les modifications')}
        </button>
      </div>
    </form>
  );
}
