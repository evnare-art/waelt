'use client';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateSettingsBatch } from '@/actions/settings';
import { formatPriceNumber, type CurrencyOptions } from '@/lib/formatPrice';

type CurrencyItem = {
  code: string;
  symbol: string;
  name: string;
};

const DEFAULT_CURRENCIES: CurrencyItem[] = [
  { code: 'CHF', symbol: 'CHF', name: 'Franc suisse' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar' },
  { code: 'XOF', symbol: 'CFA', name: 'Franc CFA' },
];

function parseCustomCurrencies(initialSettings: Record<string, string>): CurrencyItem[] {
  const list: CurrencyItem[] = [];
  if (initialSettings.CUSTOM_CURRENCIES) {
    try {
      const parsed = JSON.parse(initialSettings.CUSTOM_CURRENCIES);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.code === 'string' && typeof item.symbol === 'string') {
            const code = item.code.trim().toUpperCase();
            const symbol = item.symbol.trim();
            const name = (typeof item.name === 'string' && item.name.trim()) ? item.name.trim() : code;
            if (code && symbol && !DEFAULT_CURRENCIES.some(d => d.code === code) && !list.some(c => c.code === code)) {
              list.push({ code, symbol, name });
            }
          }
        }
      }
    } catch {}
  }

  // Ensure an existing DB currency not in DEFAULT_CURRENCIES or CUSTOM_CURRENCIES is preserved
  const existingCode = initialSettings.currency?.trim().toUpperCase();
  if (
    existingCode &&
    !DEFAULT_CURRENCIES.some(d => d.code === existingCode) &&
    !list.some(c => c.code === existingCode)
  ) {
    list.push({
      code: existingCode,
      symbol: initialSettings.currencySymbol?.trim() || existingCode,
      name: existingCode,
    });
  }

  return list;
}

export default function RegionalForm({ initialSettings }: { initialSettings: Record<string, string> }) {
  const tSettings = useTranslations('AdminSettings');
  const t = useTranslations('Admin');
  const router = useRouter();

  const [customCurrencies, setCustomCurrencies] = useState<CurrencyItem[]>(() =>
    parseCustomCurrencies(initialSettings)
  );
  const [currency, setCurrency] = useState(initialSettings.currency?.toUpperCase() || 'CHF');
  const [currencyPosition, setCurrencyPosition] = useState<CurrencyOptions['currencyPosition']>(
    (initialSettings.currencyPosition as CurrencyOptions['currencyPosition']) || 'left-space'
  );
  const [thousandSeparator, setThousandSeparator] = useState(
    initialSettings.thousandSeparator !== undefined ? initialSettings.thousandSeparator : "'"
  );
  const [decimalSeparator, setDecimalSeparator] = useState(initialSettings.decimalSeparator || '.');

  // Manual currency addition form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const allCurrencies = useMemo(() => {
    const map = new Map<string, CurrencyItem>();
    for (const c of DEFAULT_CURRENCIES) map.set(c.code, c);
    for (const c of customCurrencies) {
      if (!map.has(c.code)) map.set(c.code, c);
    }
    return Array.from(map.values());
  }, [customCurrencies]);

  const selectedCurr = useMemo(
    () => allCurrencies.find(c => c.code === currency) || DEFAULT_CURRENCIES[0],
    [allCurrencies, currency]
  );

  const previewPrice = useMemo(
    () =>
      formatPriceNumber(1250.5, {
        currencySymbol: selectedCurr.symbol,
        currencyPosition,
        thousandSeparator,
        decimalSeparator,
      }),
    [selectedCurr.symbol, currencyPosition, thousandSeparator, decimalSeparator]
  );

  const handleAddCurrency = async () => {
    setAddError('');
    setMessage('');

    const code = newCode.trim().toUpperCase();
    const symbol = newSymbol.trim();
    const name = newName.trim();

    if (!/^[A-Z0-9]{2,5}$/.test(code)) {
      setAddError('Le code ISO doit contenir 2 à 5 caractères alphanumériques (ex : CHF, JPY, MAD).');
      return;
    }
    if (!symbol) {
      setAddError('Veuillez saisir un symbole pour cette devise (ex : CHF, ¥, DH).');
      return;
    }
    if (!name) {
      setAddError('Veuillez saisir un nom pour cette devise (ex : Yen japonais).');
      return;
    }
    if (allCurrencies.some(c => c.code === code)) {
      setAddError(`La devise ${code} existe déjà dans la liste.`);
      return;
    }

    const updatedCustom = [...customCurrencies, { code, symbol, name }];
    setIsLoading(true);
    setCustomCurrencies(updatedCustom);
    setCurrency(code);

    await updateSettingsBatch({
      CUSTOM_CURRENCIES: JSON.stringify(updatedCustom),
      currency: code,
      currencySymbol: symbol,
      currencyPosition,
      thousandSeparator,
      decimalSeparator,
    });

    setNewCode('');
    setNewSymbol('');
    setNewName('');
    setShowAddForm(false);
    setMessage(`Devise ${name} (${code}) ajoutée et sélectionnée.`);
    setIsLoading(false);
    router.refresh();
  };

  const handleDeleteCustomCurrency = async (codeToRemove: string) => {
    setAddError('');
    setMessage('');

    const updatedCustom = customCurrencies.filter(c => c.code !== codeToRemove);
    const nextActiveCode = currency === codeToRemove ? 'CHF' : currency;
    const nextCurr =
      [...DEFAULT_CURRENCIES, ...updatedCustom].find(c => c.code === nextActiveCode) ||
      DEFAULT_CURRENCIES[0];

    setIsLoading(true);
    setCustomCurrencies(updatedCustom);
    setCurrency(nextCurr.code);

    await updateSettingsBatch({
      CUSTOM_CURRENCIES: JSON.stringify(updatedCustom),
      currency: nextCurr.code,
      currencySymbol: nextCurr.symbol,
    });

    setMessage(`Devise personnalisée ${codeToRemove} supprimée.`);
    setIsLoading(false);
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    const settingsMap: Record<string, string> = {
      currency: selectedCurr.code,
      currencySymbol: selectedCurr.symbol,
      currencyPosition,
      thousandSeparator,
      decimalSeparator,
      CUSTOM_CURRENCIES: JSON.stringify(customCurrencies),
    };

    await updateSettingsBatch(settingsMap);

    setMessage(tSettings('update_success'));
    setIsLoading(false);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{tSettings('nav_regional') || 'Regional and currency'}</h2>
        <p className="text-gray-500 mt-1">{tSettings('settings_category_only') || 'Settings for this category only.'}</p>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded-md border border-green-200 text-sm font-medium">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* Main Currency + Manual Currency Manager */}
        <div className="flex flex-col md:flex-row md:items-start justify-between border-b border-gray-100 pb-6 gap-4">
          <div className="md:w-1/3">
            <label className="block text-sm font-medium text-gray-700">{t('main_currency')}</label>
            <p className="text-xs text-gray-500 mt-1">
              Sélectionnez une devise ou ajoutez-en une manuellement.
            </p>
          </div>
          <div className="md:w-2/3 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                {allCurrencies.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.name} — {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(prev => !prev);
                  setAddError('');
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-md border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800 transition-colors"
              >
                {showAddForm ? 'Fermer' : '+ Ajouter une devise'}
              </button>
            </div>

            {/* Custom currencies chips */}
            {customCurrencies.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {customCurrencies.map(c => (
                  <span
                    key={c.code}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                      currency === c.code
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-gray-100 text-gray-700 border-gray-200'
                    }`}
                  >
                    <span>
                      {c.code} — {c.name} ({c.symbol})
                    </span>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleDeleteCustomCurrency(c.code)}
                      aria-label={`Supprimer la devise ${c.code}`}
                      className="ml-0.5 text-gray-400 hover:text-red-600 font-bold leading-none disabled:opacity-50"
                      title={`Supprimer ${c.code}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Add custom currency panel */}
            {showAddForm && (
              <div className="max-w-xl p-4 rounded-lg border border-gray-200 bg-gray-50 space-y-3">
                <p className="text-xs font-semibold text-gray-800 uppercase tracking-wider">
                  Ajouter une devise manuellement
                </p>

                {addError && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                    {addError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Code ISO *</label>
                    <input
                      type="text"
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                      placeholder="Ex: JPY, MAD"
                      maxLength={5}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-white uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Symbole *</label>
                    <input
                      type="text"
                      value={newSymbol}
                      onChange={(e) => setNewSymbol(e.target.value)}
                      placeholder="Ex: ¥, DH"
                      maxLength={10}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Nom *</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ex: Yen japonais"
                      maxLength={40}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setAddError('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-300 rounded-md bg-white"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleAddCurrency}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                  >
                    Ajouter la devise
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Symbol Position */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-6">
          <div className="mb-4 md:mb-0 md:w-1/3">
            <label className="block text-sm font-medium text-gray-700">{t('symbol_position')}</label>
          </div>
          <div className="md:w-2/3">
            <select
              value={currencyPosition}
              onChange={(e) => setCurrencyPosition(e.target.value as CurrencyOptions['currencyPosition'])}
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="left">Gauche (ex: {selectedCurr.symbol}10)</option>
              <option value="right">Droite (ex: 10{selectedCurr.symbol})</option>
              <option value="left-space">Gauche avec espace (ex: {selectedCurr.symbol} 10)</option>
              <option value="right-space">Droite avec espace (ex: 10 {selectedCurr.symbol})</option>
            </select>
          </div>
        </div>

        {/* Thousand Separator */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-6">
          <div className="mb-4 md:mb-0 md:w-1/3">
            <label className="block text-sm font-medium text-gray-700">{tSettings('thousand_separator')}</label>
          </div>
          <div className="md:w-2/3">
            <select
              value={thousandSeparator}
              onChange={(e) => setThousandSeparator(e.target.value)}
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="'">Apostrophe suisse (ex: 1&apos;000)</option>
              <option value="">{t('none_ex')}</option>
              <option value=",">{t('comma_ex')}</option>
              <option value=".">{t('dot_ex_thousand')}</option>
              <option value=" ">{t('space_ex')}</option>
            </select>
          </div>
        </div>

        {/* Decimal Separator */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-6">
          <div className="mb-4 md:mb-0 md:w-1/3">
            <label className="block text-sm font-medium text-gray-700">{tSettings('decimal_separator')}</label>
          </div>
          <div className="md:w-2/3">
            <select
              value={decimalSeparator}
              onChange={(e) => setDecimalSeparator(e.target.value)}
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value=".">{t('dot_ex_decimal')}</option>
              <option value=",">{t('comma_ex_decimal')}</option>
            </select>
          </div>
        </div>

        {/* Live Price Preview */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-2">
          <div className="mb-2 md:mb-0 md:w-1/3">
            <span className="block text-sm font-medium text-gray-700">Aperçu du formatage</span>
          </div>
          <div className="md:w-2/3">
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-md bg-gray-50 border border-gray-200">
              <span className="text-xs text-gray-500">Exemple :</span>
              <span className="text-base font-bold text-gray-900">{previewPrice}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200">
        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:bg-gray-400 text-sm font-semibold transition-colors"
        >
          {isLoading ? tSettings('saving') : (tSettings('save_changes') || 'Save changes')}
        </button>
      </div>
    </form>
  );
}
