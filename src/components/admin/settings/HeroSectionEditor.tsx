'use client';

import { useState } from 'react';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import Image from 'next/image';

interface HeroSectionEditorProps {
  section: SectionConfig;
  previewMode: 'desktop' | 'tablet' | 'mobile';
  updateSectionSettings: (id: string, keyOrUpdates: string | Record<string, any>, value?: any) => void;
  handleUpload: (id: string, key: string) => void;
  editingBlockNum?: number;
}

interface SlideFieldConfig {
  key: 'slide1' | 'slide2';
  label: string;
  description: string;
  imageKey: string;
  scriptKey: string;
  title1Key: string;
  title2Key: string;
  subtitleKey: string;
  ctaTextKey: string;
  ctaLinkKey: string;
  defaults: {
    image: string;
    script: string;
    title1: string;
    title2: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
  };
}

const SLIDE_CONFIGS: SlideFieldConfig[] = [
  {
    key: 'slide1',
    label: 'Slide 1 — Smartphone & Smartwatch',
    description: 'Texte à gauche • Visuel studio sur la droite',
    imageKey: 'slide1Image',
    scriptKey: 'slide1Script',
    title1Key: 'slide1TitleLine1',
    title2Key: 'slide1TitleLine2',
    subtitleKey: 'slide1Subtitle',
    ctaTextKey: 'slide1CtaText',
    ctaLinkKey: 'slide1CtaLink',
    defaults: {
      image: '/hero-slide-1.png',
      script: 'Promo!',
      title1: 'SMARTPHONE',
      title2: '& SMARTWATCH',
      subtitle: "JUSQU'À -35% SUR VOS GRANDES MARQUES",
      ctaText: 'VOIR LES OFFRES',
      ctaLink: '/shop',
    },
  },
  {
    key: 'slide2',
    label: 'Slide 2 — Notebook & MacBook',
    description: 'Visuel studio sur la gauche • Texte à droite',
    imageKey: 'slide2Image',
    scriptKey: 'slide2Script',
    title1Key: 'slide2TitleLine1',
    title2Key: 'slide2TitleLine2',
    subtitleKey: 'slide2Subtitle',
    ctaTextKey: 'slide2CtaText',
    ctaLinkKey: 'slide2CtaLink',
    defaults: {
      image: '/hero-slide-2.png',
      script: 'Promo!',
      title1: 'NOTEBOOK & MACBOOK',
      title2: '',
      subtitle: 'LES MEILLEURES OFFRES SUR NOTRE SÉLECTION',
      ctaText: 'VOIR LES OFFRES',
      ctaLink: '/shop',
    },
  },
];

export default function HeroSectionEditor({
  section,
  updateSectionSettings,
  handleUpload,
}: HeroSectionEditorProps) {
  const [openSlide, setOpenSlide] = useState<'slide1' | 'slide2' | ''>('slide1');
  const settings = section.settings || {};

  const handleFieldChange = (key: string, value: any) => {
    updateSectionSettings(section.id, key, value);
  };

  const toggleSlide = (key: 'slide1' | 'slide2') => {
    setOpenSlide((prev) => (prev === key ? '' : key));
  };

  return (
    <div className="flex flex-col h-full bg-white text-stone-800">
      {/* Editor Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50/90">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">🖼️</span>
          <div>
            <h2 className="font-bold text-gray-900 text-sm">Slider Hero Principal (2 Slides)</h2>
            <p className="text-xs text-gray-500">Modifiez les visuels, titres, sous-titres et boutons de chaque slide.</p>
          </div>
        </div>
      </div>

      {/* Accordion Slides */}
      <div className="p-3 space-y-2.5 overflow-y-auto max-h-[calc(100vh-210px)]">
        {SLIDE_CONFIGS.map((slide) => {
          const isOpen = openSlide === slide.key;
          const imageVal = settings[slide.imageKey] || slide.defaults.image;
          const scriptVal = settings[slide.scriptKey] ?? slide.defaults.script;
          const title1Val = settings[slide.title1Key] ?? slide.defaults.title1;
          const title2Val = settings[slide.title2Key] ?? slide.defaults.title2;
          const subtitleVal = settings[slide.subtitleKey] ?? slide.defaults.subtitle;
          const ctaTextVal = settings[slide.ctaTextKey] ?? slide.defaults.ctaText;
          const ctaLinkVal = settings[slide.ctaLinkKey] ?? slide.defaults.ctaLink;

          return (
            <div key={slide.key} className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
              <button
                type="button"
                onClick={() => toggleSlide(slide.key)}
                className={`w-full flex items-center justify-between p-3.5 text-left transition-colors ${
                  isOpen ? 'bg-rose-50/70 border-b border-rose-100' : 'bg-gray-50/60 hover:bg-gray-100'
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-gray-900 block">{slide.label}</span>
                  <span className="text-[11px] text-gray-500">{slide.description}</span>
                </div>
                <svg
                  className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180 text-rose-600' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isOpen && (
                <div className="p-4 space-y-3.5 bg-white">
                  {/* Slide Background Image */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Image du Slide
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-14 rounded-lg border border-gray-300 overflow-hidden relative bg-gray-100 shrink-0">
                        <Image
                          src={imageVal}
                          alt={slide.label}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={settings[slide.imageKey] ?? slide.defaults.image}
                          onChange={(e) => handleFieldChange(slide.imageKey, e.target.value)}
                          placeholder={slide.defaults.image}
                          className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpload(section.id, slide.imageKey)}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-md shadow-sm transition-colors flex items-center gap-1.5"
                        >
                          <span>🖼️</span> Choisir / Téléverser une image
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Script Heading */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Accroche calligraphique
                    </label>
                    <input
                      type="text"
                      value={scriptVal}
                      onChange={(e) => handleFieldChange(slide.scriptKey, e.target.value)}
                      placeholder={slide.defaults.script}
                      className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500"
                    />
                  </div>

                  {/* Title Lines */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Titre (ligne 1)
                      </label>
                      <input
                        type="text"
                        value={title1Val}
                        onChange={(e) => handleFieldChange(slide.title1Key, e.target.value)}
                        placeholder={slide.defaults.title1}
                        className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Titre (ligne 2, optionnel)
                      </label>
                      <input
                        type="text"
                        value={title2Val}
                        onChange={(e) => handleFieldChange(slide.title2Key, e.target.value)}
                        placeholder={slide.defaults.title2 || 'Optionnel'}
                        className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500 font-bold"
                      />
                    </div>
                  </div>

                  {/* Subtitle */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Sous-titre
                    </label>
                    <input
                      type="text"
                      value={subtitleVal}
                      onChange={(e) => handleFieldChange(slide.subtitleKey, e.target.value)}
                      placeholder={slide.defaults.subtitle}
                      className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500"
                    />
                  </div>

                  {/* CTA Text & Link */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Texte du bouton
                      </label>
                      <input
                        type="text"
                        value={ctaTextVal}
                        onChange={(e) => handleFieldChange(slide.ctaTextKey, e.target.value)}
                        placeholder={slide.defaults.ctaText}
                        className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Lien du bouton
                      </label>
                      <input
                        type="text"
                        value={ctaLinkVal}
                        onChange={(e) => handleFieldChange(slide.ctaLinkKey, e.target.value)}
                        placeholder={slide.defaults.ctaLink}
                        className="w-full text-xs p-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-rose-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
