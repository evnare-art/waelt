"use client";
import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import NewsletterFooterForm from './NewsletterFooterForm';

type FooterProps = {
  supportPhone?: string;
  supportEmail?: string;
  footerBgColor?: string;
  footerTextColor?: string;
  footerHeadingColor?: string;
  footerAddress1?: string;
  footerAddress2?: string;
  footerLocationsTitle?: string;
  footerNewsletterTitle?: string;
  footerNewsletterText?: string;
  footerNewsletterPlaceholder?: string;
  footerCallUsText?: string;
  footerCopyright?: string;
  footerSocialFacebook?: string;
  footerSocialTwitter?: string;
  footerSocialInstagram?: string;
  footerSocialLinkedin?: string;
  footerColumns?: Array<{ title: string, links: Array<{ label: string, url: string }> }>;
  categories?: Array<{ id: string, name: string, slug: string | null }>;
  footerLogoImage?: string;
  footerDescription?: string;
  footerShowAddress?: boolean;
  footerShowEmail?: boolean;
  footerShowPhone?: boolean;
  footerPaymentAmex?: boolean;
  footerPaymentApplePay?: boolean;
  footerPaymentGooglePay?: boolean;
  footerPaymentMastercard?: boolean;
  footerPaymentVisa?: boolean;
  footerPaymentOpay?: boolean;
  contactSlug?: string;
};

export default function Footer({ 
  supportPhone = '+41 44 000 00 00', 
  supportEmail = 'info@waeltishop.com',
  footerBgColor = '#1C1917',
  footerTextColor = '#ffffff',
  footerHeadingColor = '#ffffff',
  footerAddress1 = 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
  footerNewsletterTitle = 'Notre Newsletter',
  footerNewsletterText = 'Inscrivez-vous pour recevoir nos offres exclusives et actualités High-Tech en avant-première.',
  footerNewsletterPlaceholder = 'Votre adresse e-mail...',
  footerCopyright = '© 2026 WÄLTI SHOP. Tous droits réservés.',
  footerColumns = [],
  categories = [],
  footerLogoImage = '',
  footerDescription = 'Votre boutique suisse dédiée aux smartphones, montres connectées, ordinateurs portables et tablettes de grandes marques avec livraison rapide et suivie.',
  footerShowAddress = true,
  footerShowEmail = true,
  footerShowPhone = true,
  contactSlug = 'contact'
}: FooterProps) {
  // Mobile accordion state for collapsible footer sections on small screens
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setOpenSection(prev => prev === id ? null : id);
  };

  return (
    <footer 
      className="font-sans pt-12 sm:pt-16 pb-28 lg:pb-12 relative border-t border-stone-800" 
      style={{ backgroundColor: footerBgColor, color: footerTextColor }}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 w-full">
        
        {/* Top Grid Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 mb-12">
          
          {/* Column 1: Store Brand & Contacts */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center">
              {footerLogoImage && footerLogoImage !== '/logo.png' && footerLogoImage !== '/logo.jpg' ? (
                <Image src={footerLogoImage} alt="Footer Logo" width={200} height={48} className="max-h-12 w-auto object-contain" />
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="relative h-9 w-auto shrink-0 flex items-center justify-center">
                    <Image
                      src="/logo-flame.png"
                      alt="WÄLTI SHOP"
                      width={51}
                      height={82}
                      className="h-8 w-auto object-contain"
                    />
                  </div>
                  <div>
                    <span className="font-extrabold text-base tracking-tight text-white block leading-tight">WÄLTI</span>
                    <span className="text-[10px] font-bold tracking-wider text-red-500 uppercase block">SHOP</span>
                  </div>
                </div>
              )}
            </div>
            
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {footerDescription}
            </p>
            
            <div className="space-y-2.5 text-xs sm:text-sm text-stone-300 pt-2 border-t border-stone-800">
              {footerShowAddress && footerAddress1 && (
                <div className="flex items-start">
                  <svg className="w-4 h-4 mr-2.5 mt-0.5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <p>{footerAddress1}</p>
                </div>
              )}
              {footerShowEmail && supportEmail && (
                <div className="flex items-start">
                  <svg className="w-4 h-4 mr-2.5 mt-0.5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  <a href={`mailto:${supportEmail}`} className="hover:text-red-400 transition truncate">{supportEmail}</a>
                </div>
              )}
              {footerShowPhone && supportPhone && (
                <div className="flex items-start">
                  <svg className="w-4 h-4 mr-2.5 mt-0.5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  <a href={`tel:${supportPhone.replace(/\s+/g, '')}`} className="hover:text-red-400 transition">{supportPhone}</a>
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Footer Columns from Admin if present */}
          {footerColumns && footerColumns.length > 0 ? (
            footerColumns.map((col, idx) => (
              <div key={idx} className="lg:col-span-1 border-t border-stone-800 pt-4 md:border-none md:pt-0">
                <button 
                  type="button" 
                  onClick={() => toggleSection(`col-${idx}`)} 
                  className="w-full flex md:hidden items-center justify-between font-bold text-sm sm:text-base mb-2 cursor-pointer"
                  style={{ color: footerHeadingColor }}
                >
                  <span>{col.title}</span>
                  <svg className={`w-4 h-4 transition-transform ${openSection === `col-${idx}` ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <h3 className="hidden md:block font-bold text-base mb-5" style={{ color: footerHeadingColor }}>{col.title}</h3>
                <ul className={`space-y-3 text-xs sm:text-sm text-stone-300 ${openSection === `col-${idx}` ? 'block pb-3' : 'hidden md:block'}`}>
                  {col.links.map((link, linkIdx) => (
                    <li key={linkIdx}>
                      <Link href={link.url} className="hover:text-red-400 transition">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <>
              {/* Column 2: Informations & Assistance */}
              <div className="lg:col-span-1 border-t border-stone-800 pt-4 md:border-none md:pt-0">
                <button 
                  type="button" 
                  onClick={() => toggleSection('legal')} 
                  className="w-full flex md:hidden items-center justify-between font-bold text-sm sm:text-base mb-2 cursor-pointer"
                  style={{ color: footerHeadingColor }}
                >
                  <span>Informations &amp; Assistance</span>
                  <svg className={`w-4 h-4 transition-transform ${openSection === 'legal' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <h3 className="hidden md:block font-bold text-base mb-5" style={{ color: footerHeadingColor }}>Informations &amp; Assistance</h3>
                <ul className={`space-y-3 text-xs sm:text-sm text-stone-300 ${openSection === 'legal' ? 'block pb-3' : 'hidden md:block'}`}>
                  <li><Link href="/order-tracking" className="hover:text-red-400 transition">Suivre ma commande</Link></li>
                  <li><Link href="/politique-de-retour-et-remboursement" className="hover:text-red-400 transition">Politique de retour</Link></li>
                  <li><Link href="/politique-dexpedition" className="hover:text-red-400 transition">Politique d&rsquo;expédition</Link></li>
                  <li><Link href="/conditions-generales-de-vente-cgv" className="hover:text-red-400 transition">Conditions générales (CGV)</Link></li>
                  <li><Link href="/politique-de-confidentialite" className="hover:text-red-400 transition">Politique de confidentialité</Link></li>
                  <li><Link href={`/${contactSlug}`} className="hover:text-red-400 transition">Contactez-nous</Link></li>
                </ul>
              </div>

              {/* Column 3: Mon Compte */}
              <div className="lg:col-span-1 border-t border-stone-800 pt-4 md:border-none md:pt-0">
                <button 
                  type="button" 
                  onClick={() => toggleSection('account')} 
                  className="w-full flex md:hidden items-center justify-between font-bold text-sm sm:text-base mb-2 cursor-pointer"
                  style={{ color: footerHeadingColor }}
                >
                  <span>Mon Compte</span>
                  <svg className={`w-4 h-4 transition-transform ${openSection === 'account' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <h3 className="hidden md:block font-bold text-base mb-5" style={{ color: footerHeadingColor }}>Mon Compte</h3>
                <ul className={`space-y-3 text-xs sm:text-sm text-stone-300 ${openSection === 'account' ? 'block pb-3' : 'hidden md:block'}`}>
                  <li><Link href="/account" className="hover:text-red-400 transition">Espace Client</Link></li>
                  <li><Link href="/cart" className="hover:text-red-400 transition">Voir mon panier</Link></li>
                  <li><Link href="/account/orders" className="hover:text-red-400 transition">Historique des commandes</Link></li>
                  <li><Link href="/checkout" className="hover:text-red-400 transition">Passer à la caisse</Link></li>
                  <li><Link href="/wishlist" className="hover:text-red-400 transition">Liste d&rsquo;envies</Link></li>
                </ul>
              </div>

              {/* Column 4: Catégories */}
              <div className="lg:col-span-1 border-t border-stone-800 pt-4 md:border-none md:pt-0">
                <button 
                  type="button" 
                  onClick={() => toggleSection('categories')} 
                  className="w-full flex md:hidden items-center justify-between font-bold text-sm sm:text-base mb-2 cursor-pointer"
                  style={{ color: footerHeadingColor }}
                >
                  <span>Catégories</span>
                  <svg className={`w-4 h-4 transition-transform ${openSection === 'categories' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <h3 className="hidden md:block font-bold text-base mb-5" style={{ color: footerHeadingColor }}>Catégories</h3>
                <ul className={`space-y-3 text-xs sm:text-sm text-stone-300 ${openSection === 'categories' ? 'block pb-3' : 'hidden md:block'}`}>
                  {categories && categories.length > 0 ? (
                    categories.slice(0, 7).map((cat) => (
                      <li key={cat.id}>
                        <Link href={`/product-category/${cat.slug || cat.id}`} className="hover:text-red-400 transition">
                          {cat.name}
                        </Link>
                      </li>
                    ))
                  ) : (
                    <>
                      <li><Link href="/product-category/smartphones" className="hover:text-red-400 transition">Smartphones</Link></li>
                      <li><Link href="/product-category/smartwatches-montres-de-sport" className="hover:text-red-400 transition">Smartwatches &amp; Montres</Link></li>
                      <li><Link href="/product-category/ordinateur-portable" className="hover:text-red-400 transition">Ordinateurs Portables</Link></li>
                      <li><Link href="/product-category/macbook" className="hover:text-red-400 transition">MacBook</Link></li>
                      <li><Link href="/product-category/tablette-2" className="hover:text-red-400 transition">Tablettes</Link></li>
                    </>
                  )}
                </ul>
              </div>
            </>
          )}

          {/* Column 5: Newsletter */}
          <div className="lg:col-span-1 border-t border-stone-800 pt-6 md:border-none md:pt-0">
            <h3 className="font-bold text-sm sm:text-base mb-3 sm:mb-5" style={{ color: footerHeadingColor }}>{footerNewsletterTitle}</h3>
            <p className="text-xs sm:text-sm mb-4 leading-relaxed text-stone-300">
              {footerNewsletterText}
            </p>
            <NewsletterFooterForm placeholder={footerNewsletterPlaceholder} />
          </div>

        </div>

        {/* Bottom Bar: Copyright & Verified Portuguese Payment Badges */}
        <div className="border-t border-stone-800/80 pt-6 mt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-stone-400 text-center md:text-left">
            {footerCopyright}
          </div>

          {/* Swiss Payment Methods */}
          <div className="bg-white rounded-lg px-2.5 py-1.5 shadow-sm border border-stone-200/80 flex items-center justify-center">
            <Image
              src="/payment-methods-switz.png"
              alt="Moyens de paiement acceptés : Visa, PayPal, Mastercard, Klarna, SEPA, TWINT"
              width={869}
              height={132}
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </div>
        </div>

      </div>
    </footer>
  );
}
