'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateSettingsBatch } from '@/actions/settings';
import {
  BANK_TRANSFER_SETTING_KEYS,
  BankTransferConfig,
  BankTransferField,
  DEFAULT_BANK_TRANSFER_CONFIG,
  formatBankTransferPlainText,
  parseBankTransferConfig,
} from '@/lib/bankTransferConfig';

export default function PaymentsForm({
  initialSettings,
}: {
  initialSettings: Record<string, string>;
}) {
  const tSettings = useTranslations('AdminSettings');
  const router = useRouter();

  const [enableStripe, setEnableStripe] = useState(
    initialSettings.ENABLE_STRIPE !== 'false'
  );
  const [enablePaypal, setEnablePaypal] = useState(
    initialSettings.ENABLE_PAYPAL !== 'false'
  );
  const [enableBankTransfer, setEnableBankTransfer] = useState(
    initialSettings.ENABLE_BANK_TRANSFER !== 'false'
  );
  const [stripePublicKey, setStripePublicKey] = useState(
    initialSettings.STRIPE_PUBLIC_KEY || ''
  );
  const [stripeSecretKey, setStripeSecretKey] = useState(
    initialSettings.STRIPE_SECRET_KEY || ''
  );
  const [paypalClientId, setPaypalClientId] = useState(
    initialSettings.PAYPAL_CLIENT_ID || ''
  );
  const [paypalSecret, setPaypalSecret] = useState(
    initialSettings.PAYPAL_SECRET || ''
  );

  const [activeLang, setActiveLang] = useState<'fr' | 'de'>('fr');
  const [bankConfigs, setBankConfigs] = useState<
    Record<'fr' | 'de', BankTransferConfig>
  >(() => ({
    fr: parseBankTransferConfig(initialSettings, 'fr'),
    de: parseBankTransferConfig(initialSettings, 'de'),
  }));

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const activeBank = bankConfigs[activeLang];
  const otherLang: 'fr' | 'de' = activeLang === 'fr' ? 'de' : 'fr';
  const supportEmail =
    initialSettings.CONTACT_EMAIL_DISPLAY ||
    initialSettings.FOOTER_SUPPORT_EMAIL ||
    'info@waeltishop.com';

  const updateBankProp = <K extends keyof BankTransferConfig>(
    key: K,
    value: BankTransferConfig[K]
  ) => {
    setBankConfigs((prev) => ({
      ...prev,
      [activeLang]: {
        ...prev[activeLang],
        [key]: value,
      },
    }));
  };

  const updateFieldRow = (
    idx: number,
    patch: Partial<BankTransferField>
  ) => {
    setBankConfigs((prev) => {
      const nextFields = prev[activeLang].fields.map((row, i) =>
        i === idx ? { ...row, ...patch } : row
      );
      return {
        ...prev,
        [activeLang]: {
          ...prev[activeLang],
          fields: nextFields,
        },
      };
    });
  };

  const addFieldRow = () => {
    const newId = `custom_${Date.now()}`;
    setBankConfigs((prev) => ({
      ...prev,
      [activeLang]: {
        ...prev[activeLang],
        fields: [
          ...prev[activeLang].fields,
          { id: newId, label: '', value: '', monospace: false },
        ],
      },
    }));
  };

  const removeFieldRow = (idx: number) => {
    setBankConfigs((prev) => ({
      ...prev,
      [activeLang]: {
        ...prev[activeLang],
        fields: prev[activeLang].fields.filter((_, i) => i !== idx),
      },
    }));
  };

  const moveFieldRow = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    setBankConfigs((prev) => {
      const list = [...prev[activeLang].fields];
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return {
        ...prev,
        [activeLang]: {
          ...prev[activeLang],
          fields: list,
        },
      };
    });
  };

  const copyValuesToOtherLang = () => {
    setBankConfigs((prev) => {
      const sourceFields = prev[activeLang].fields;
      const targetConfig = prev[otherLang];

      const updatedTargetFields = targetConfig.fields.map((tf, idx) => {
        const matchById = sourceFields.find((sf) => sf.id === tf.id);
        const fallbackByIdx = sourceFields[idx];
        const source = matchById || fallbackByIdx;
        return source
          ? { ...tf, value: source.value, monospace: source.monospace }
          : tf;
      });

      // Append any extra custom rows present in source that don't exist in target
      const existingIds = new Set(updatedTargetFields.map((f) => f.id));
      sourceFields.forEach((sf, idx) => {
        if (!existingIds.has(sf.id) && idx >= updatedTargetFields.length) {
          updatedTargetFields.push({ ...sf });
        }
      });

      return {
        ...prev,
        [otherLang]: {
          ...targetConfig,
          enabledInEmail: prev[activeLang].enabledInEmail,
          fields: updatedTargetFields,
        },
      };
    });
    setMessage(
      `Valeurs copiées vers la version ${otherLang.toUpperCase()} (n'oubliez pas d'enregistrer).`
    );
  };

  const resetActiveLang = () => {
    const defaults = DEFAULT_BANK_TRANSFER_CONFIG[activeLang];
    setBankConfigs((prev) => ({
      ...prev,
      [activeLang]: {
        ...defaults,
        fields: defaults.fields.map((f) => ({ ...f })),
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');
    setError('');

    const fr = bankConfigs.fr;
    const findLegacyValue = (id: string) =>
      fr.fields.find((f) => f.id === id)?.value || '';

    const res = await updateSettingsBatch({
      ENABLE_STRIPE: enableStripe.toString(),
      ENABLE_PAYPAL: enablePaypal.toString(),
      ENABLE_BANK_TRANSFER: enableBankTransfer.toString(),
      STRIPE_PUBLIC_KEY: stripePublicKey,
      STRIPE_SECRET_KEY: stripeSecretKey,
      PAYPAL_CLIENT_ID: paypalClientId,
      PAYPAL_SECRET: paypalSecret,
      [BANK_TRANSFER_SETTING_KEYS.fr]: JSON.stringify(bankConfigs.fr),
      [BANK_TRANSFER_SETTING_KEYS.de]: JSON.stringify(bankConfigs.de),
      // Keep legacy keys synced for backwards compatibility
      BANK_TRANSFER_ACCOUNT_HOLDER: findLegacyValue('account_holder'),
      BANK_TRANSFER_IBAN: findLegacyValue('iban'),
      BANK_TRANSFER_BIC: findLegacyValue('bic'),
      BANK_TRANSFER_BANK_NAME: findLegacyValue('bank'),
      BANK_TRANSFER_CHECKOUT_MESSAGE: fr.checkoutMessage,
      BANK_TRANSFER_INSTRUCTIONS: formatBankTransferPlainText(fr.footerNote, {
        orderId: 'XXXXXX',
        email: supportEmail,
      }),
    });

    if (res?.error) {
      setError(res.error);
    } else {
      setMessage(tSettings('update_success') || 'Modifications enregistrées !');
      router.refresh();
    }
    setIsLoading(false);
  };

  const previewRows = activeBank.fields.filter(
    (f) => f.label.trim() || f.value.trim()
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 bg-white p-6 rounded-xl shadow-sm border border-gray-200"
    >
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-gray-900">
          {tSettings('nav_payments') || 'Paiements & Coordonnées bancaires'}
        </h2>
        <p className="text-gray-500 mt-1 text-sm">
          {tSettings('payment_enable_desc')}
        </p>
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

      {/* Stripe & PayPal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-lg border border-gray-200">
        <div className="md:col-span-2 flex items-center justify-between border-b pb-2 mb-2">
          <h4 className="text-md font-bold text-gray-900">
            {tSettings('stripe_config')}
          </h4>
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={enableStripe}
              onClick={() => setEnableStripe(!enableStripe)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#e11d48] focus:ring-offset-2 ${
                enableStripe ? 'bg-[#e11d48]' : 'bg-gray-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  enableStripe ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span
              className="text-sm font-medium text-gray-700 cursor-pointer"
              onClick={() => setEnableStripe(!enableStripe)}
            >
              {tSettings('enable_this_mode')}
            </span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {tSettings('stripe_public_key')}
          </label>
          <input
            type="text"
            value={stripePublicKey}
            onChange={(e) => setStripePublicKey(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white text-sm"
            placeholder="pk_live_..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {tSettings('stripe_secret_key')}
          </label>
          <input
            type="password"
            value={stripeSecretKey}
            onChange={(e) => setStripeSecretKey(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white text-sm"
            placeholder="sk_live_..."
          />
        </div>

        <div className="md:col-span-2 mt-4 flex items-center justify-between border-b pb-2 mb-2">
          <h4 className="text-md font-bold text-gray-900">
            {tSettings('paypal_config')}
          </h4>
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={enablePaypal}
              onClick={() => setEnablePaypal(!enablePaypal)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#e11d48] focus:ring-offset-2 ${
                enablePaypal ? 'bg-[#e11d48]' : 'bg-gray-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  enablePaypal ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span
              className="text-sm font-medium text-gray-700 cursor-pointer"
              onClick={() => setEnablePaypal(!enablePaypal)}
            >
              {tSettings('enable_this_mode')}
            </span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {tSettings('paypal_client_id')}
          </label>
          <input
            type="text"
            value={paypalClientId}
            onChange={(e) => setPaypalClientId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {tSettings('paypal_secret')}
          </label>
          <input
            type="password"
            value={paypalSecret}
            onChange={(e) => setPaypalSecret(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white text-sm"
          />
        </div>
      </div>

      {/* Bank Transfer Bilingual Customizable Section */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {tSettings('bank_transfer_config')} (FR / DE)
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Personnalisez les coordonnées bancaires et instructions affichées dans l&apos;e-mail client, sur la page de confirmation et au checkout.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={enableBankTransfer}
              onClick={() => setEnableBankTransfer(!enableBankTransfer)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#e11d48] focus:ring-offset-2 ${
                enableBankTransfer ? 'bg-[#e11d48]' : 'bg-gray-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  enableBankTransfer ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span
              className="text-sm font-medium text-gray-700 cursor-pointer"
              onClick={() => setEnableBankTransfer(!enableBankTransfer)}
            >
              {tSettings('enable_this_mode')}
            </span>
          </div>
        </div>

        {/* Language Switcher & Helpers */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-gray-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveLang('fr')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
                activeLang === 'fr'
                  ? 'bg-[#e11d48] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Version Française (FR)
            </button>
            <button
              type="button"
              onClick={() => setActiveLang('de')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
                activeLang === 'de'
                  ? 'bg-[#e11d48] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Deutsche Version (DE)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyValuesToOtherLang}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
            >
              Copier les valeurs vers {otherLang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={resetActiveLang}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
            >
              Réinitialiser ({activeLang.toUpperCase()})
            </button>
          </div>
        </div>

        {/* Display toggle for this block */}
        <label className="flex items-center gap-2.5 text-sm font-medium text-gray-800 cursor-pointer">
          <input
            type="checkbox"
            checked={activeBank.enabledInEmail}
            onChange={(e) => updateBankProp('enabledInEmail', e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 accent-[#e11d48]"
          />
          <span>
            Afficher ce bloc d&apos;informations dans l&apos;e-mail de confirmation et la page de commande réussie ({activeLang.toUpperCase()})
          </span>
        </label>

        {/* Checkout Message & Section Title */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Message sur la page Checkout ({activeLang.toUpperCase()})
            </label>
            <textarea
              rows={2}
              value={activeBank.checkoutMessage}
              onChange={(e) => updateBankProp('checkoutMessage', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#e11d48] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Titre de la section ({activeLang.toUpperCase()})
            </label>
            <input
              type="text"
              value={activeBank.title}
              onChange={(e) => updateBankProp('title', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#e11d48] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Texte d&apos;introduction ({activeLang.toUpperCase()})
            </label>
            <textarea
              rows={2}
              value={activeBank.introText}
              onChange={(e) => updateBankProp('introText', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#e11d48] outline-none"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Variables disponibles : <code className="font-mono bg-gray-200/70 px-1 rounded">{'{orderId}'}</code> (numéro de commande) et <code className="font-mono bg-gray-200/70 px-1 rounded">{'{email}'}</code> (adresse e-mail de contact).
            </p>
          </div>
        </div>

        {/* Dynamic Coordinate Rows Editor */}
        <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-gray-900">
                Lignes d&apos;informations bancaires ({activeLang.toUpperCase()})
              </h4>
              <p className="text-xs text-gray-500">
                Ajoutez, modifiez, réordonnez ou supprimez librement les lignes (ex. Titulaire, IBAN, BIC/SWIFT, Banque, TWINT, Motif…). Les lignes sans valeur restent masquées.
              </p>
            </div>
            <button
              type="button"
              onClick={addFieldRow}
              className="px-3 py-1.5 bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
            >
              + Ajouter une ligne
            </button>
          </div>

          {activeBank.fields.length === 0 ? (
            <div className="text-xs text-gray-500 italic py-4 text-center border border-dashed border-gray-300 rounded-md">
              Aucune ligne configurée. Cliquez sur « + Ajouter une ligne » pour en créer une.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeBank.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2.5 items-center bg-gray-50 p-2.5 rounded-md border border-gray-200"
                >
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) =>
                      updateFieldRow(idx, { label: e.target.value })
                    }
                    placeholder="Libellé (ex. IBAN)"
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm bg-white focus:border-[#e11d48] outline-none"
                  />
                  <input
                    type="text"
                    value={field.value}
                    onChange={(e) =>
                      updateFieldRow(idx, { value: e.target.value })
                    }
                    placeholder="Valeur (ex. CH93 0076 2011 ...)"
                    className={`w-full px-3 py-1.5 border border-gray-300 rounded text-sm bg-white focus:border-[#e11d48] outline-none ${
                      field.monospace ? 'font-mono' : ''
                    }`}
                  />
                  <div className="flex items-center gap-1.5 justify-end">
                    <label
                      title="Police monospace (idéale pour IBAN / BIC)"
                      className="flex items-center gap-1 text-[11px] text-gray-600 px-2 py-1 bg-white border border-gray-200 rounded cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(field.monospace)}
                        onChange={(e) =>
                          updateFieldRow(idx, { monospace: e.target.checked })
                        }
                        className="accent-[#e11d48]"
                      />
                      <span>Mono</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => moveFieldRow(idx, -1)}
                      disabled={idx === 0}
                      title="Monter"
                      className="px-2 py-1 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFieldRow(idx, 1)}
                      disabled={idx === activeBank.fields.length - 1}
                      title="Descendre"
                      className="px-2 py-1 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFieldRow(idx)}
                      title="Supprimer cette ligne"
                      className="px-2.5 py-1 text-xs font-medium text-red-600 bg-white border border-red-200 rounded hover:bg-red-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Note de pied de section ({activeLang.toUpperCase()})
          </label>
          <textarea
            rows={2}
            value={activeBank.footerNote}
            onChange={(e) => updateBankProp('footerNote', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#e11d48] outline-none"
          />
        </div>

        {/* Live Preview */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Aperçu en direct (E-mail client — {activeLang.toUpperCase()})
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-[#be123c] border border-rose-200">
              Live Preview
            </span>
          </div>

          {!activeBank.enabledInEmail ? (
            <div className="text-xs text-gray-500 italic py-4 text-center border border-dashed border-gray-200 rounded">
              Bloc masqué pour la version {activeLang.toUpperCase()}.
            </div>
          ) : (
            <div className="bg-[#fff1f2] border border-[#fecdd3] rounded-lg p-5 text-left">
              {activeBank.title && (
                <h4 className="text-[15px] font-bold text-[#be123c] mb-2.5">
                  💳 {activeBank.title}
                </h4>
              )}
              {activeBank.introText && (
                <p className="text-[13px] text-slate-700 leading-relaxed mb-3 whitespace-pre-line">
                  {formatBankTransferPlainText(activeBank.introText, {
                    orderId: 'AEE2E4',
                    email: supportEmail,
                  })}
                </p>
              )}
              {previewRows.length > 0 && (
                <div className="bg-white/70 rounded-md border border-[#fecdd3]/70 p-3 mb-3 space-y-1.5 text-[13px]">
                  {previewRows.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-wrap gap-2 items-baseline"
                    >
                      {row.label && (
                        <span className="min-w-[150px] text-[#881337]">
                          {row.label} :
                        </span>
                      )}
                      <span
                        className={`font-bold text-slate-900 ${
                          row.monospace ? 'font-mono tracking-wide' : ''
                        }`}
                      >
                        {row.value
                          ? formatBankTransferPlainText(row.value, {
                              orderId: 'AEE2E4',
                              email: supportEmail,
                            })
                          : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {activeBank.footerNote && (
                <p className="text-xs text-[#9f1239] leading-relaxed whitespace-pre-line">
                  {formatBankTransferPlainText(activeBank.footerNote, {
                    orderId: 'AEE2E4',
                    email: supportEmail,
                  })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200 flex justify-end">
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2.5 bg-[#e11d48] hover:bg-[#be123c] text-white rounded-md disabled:bg-gray-400 text-sm font-semibold transition-colors cursor-pointer"
        >
          {isLoading
            ? tSettings('saving')
            : tSettings('save_changes') || 'Enregistrer les modifications'}
        </button>
      </div>
    </form>
  );
}
