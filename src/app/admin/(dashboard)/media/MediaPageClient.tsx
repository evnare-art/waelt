'use client';

import { useState, useEffect, useRef } from 'react';
import {
  getMediaList,
  uploadMultipleMediaAction,
  updateMediaAction,
  deleteMultipleMediaAction,
  syncCatalogMediaAction,
  MediaUsageFilter,
} from '@/actions/media';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

interface MediaCounts {
  all: number;
  products: number;
  unattached: number;
}

interface MediaPageClientProps {
  initialMedia?: any[];
  initialTotal?: number;
  initialTotalPages?: number;
  initialUsageFilter?: MediaUsageFilter;
  initialCounts?: MediaCounts;
}

export default function MediaPageClient({
  initialMedia,
  initialTotal = 0,
  initialTotalPages = 1,
  initialUsageFilter = 'products',
  initialCounts,
}: MediaPageClientProps) {
  const hasInitial = Array.isArray(initialMedia);

  const [media, setMedia] = useState<any[]>(initialMedia || []);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(Math.max(1, initialTotalPages));
  const [counts, setCounts] = useState<MediaCounts>(
    initialCounts || { all: initialTotal, products: initialTotal, unattached: 0 }
  );
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [mediaType, setMediaType] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [usageFilter, setUsageFilter] = useState<MediaUsageFilter>(initialUsageFilter);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isLoading, setIsLoading] = useState(!hasInitial);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isBulkSelectMode, setIsBulkSelectMode] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<any[]>([]);
  const skipFirstEffectRef = useRef(hasInitial);

  const t = useTranslations('AdminMedia');

  const toggleSelection = (m: any) => {
    setSelectedMedia((prev) =>
      prev.some((item) => item.id === m.id)
        ? prev.filter((item) => item.id !== m.id)
        : [...prev, m]
    );
  };

  const fetchMedia = async (
    p = page,
    s = search,
    mt = mediaType,
    df = dateFilter,
    uf = usageFilter
  ) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await getMediaList(p, 24, s, mt, df, uf);
      setMedia(res.items);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages || 1));
      if (res.counts) {
        setCounts(res.counts);
      }
    } catch (err: any) {
      console.error('Error fetching media:', err);
      setLoadError('Impossible de charger la médiathèque. Vérifiez votre session admin.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (skipFirstEffectRef.current) {
      skipFirstEffectRef.current = false;
      return;
    }
    fetchMedia(page, search, mediaType, dateFilter, usageFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, mediaType, dateFilter, usageFilter]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
      }

      const res = await uploadMultipleMediaAction(formData);
      if (res.success) {
        setUsageFilter('all');
        setPage(1);
        await fetchMedia(1, search, mediaType, dateFilter, 'all');
      } else {
        alert(res.error || (res.errors && res.errors.join('\n')) || t('upload_error'));
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert(t('upload_error'));
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSyncCatalogMedia = async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await syncCatalogMediaAction();
      if (res.success) {
        setSyncNotice(
          res.addedCount > 0 || res.restoredCount > 0
            ? `Synchronisation terminée : ${res.addedCount} ajout(s), ${res.restoredCount} restauré(s).`
            : 'Tous les médias des produits et articles sont déjà synchronisés.'
        );
        await fetchMedia(page, search, mediaType, dateFilter, usageFilter);
      } else {
        setLoadError(res.error || 'Erreur lors de la synchronisation.');
      }
    } catch (err) {
      console.error('Sync media error:', err);
      setLoadError('Erreur lors de la synchronisation des médias.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncNotice(null), 5000);
    }
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedMedia.length !== 1) return;
    const mediaToUpdate = selectedMedia[0];

    const formData = new FormData(e.currentTarget);
    const data = {
      title: formData.get('title') as string,
      altText: formData.get('altText') as string,
      description: formData.get('description') as string,
      legend: formData.get('legend') as string,
      link: formData.get('link') as string,
    };

    const res = await updateMediaAction(mediaToUpdate.id, data);
    if (res.success && res.media) {
      alert(t('update_success'));
      setMedia(media.map((m) => (m.id === mediaToUpdate.id ? res.media : m)));
      setSelectedMedia([res.media]);
    } else {
      alert(res.error);
    }
  };

  const handleDeleteMultiple = async () => {
    if (!confirm(t('delete_confirm'))) return;

    const ids = selectedMedia.map((m) => m.id);
    const res = await deleteMultipleMediaAction(ids);
    if (res.success) {
      setSelectedMedia([]);
      setIsBulkSelectMode(false);
      await fetchMedia(page, search, mediaType, dateFilter, usageFilter);
    } else {
      alert(res.error);
    }
  };

  return (
    <div className="p-4 bg-gray-50 min-h-screen">
      {/* Usage Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-lg border border-gray-200 shadow-xs">
          <button
            type="button"
            onClick={() => {
              setUsageFilter('products');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              usageFilter === 'products'
                ? 'bg-[#2271b1] text-white shadow-xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Images produits ({counts.products})
          </button>
          <button
            type="button"
            onClick={() => {
              setUsageFilter('all');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              usageFilter === 'all'
                ? 'bg-[#2271b1] text-white shadow-xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Tous les médias ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => {
              setUsageFilter('unattached');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              usageFilter === 'unattached'
                ? 'bg-[#2271b1] text-white shadow-xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Non associés ({counts.unattached})
          </button>
        </div>

        <button
          type="button"
          onClick={handleSyncCatalogMedia}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 shadow-xs disabled:opacity-50 cursor-pointer transition"
        >
          <svg
            className={`w-4 h-4 ${isSyncing ? 'animate-spin text-[#2271b1]' : 'text-gray-500'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          <span>{isSyncing ? 'Synchronisation...' : 'Synchroniser les médias'}</span>
        </button>
      </div>

      {syncNotice && (
        <div className="mb-4 px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium">
          {syncNotice}
        </div>
      )}

      {loadError && (
        <div className="mb-4 px-4 py-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => fetchMedia(page, search, mediaType, dateFilter, usageFilter)}
            className="px-3 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700 transition cursor-pointer shrink-0"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm bg-white p-4 shadow-sm border border-gray-200 rounded">
        {/* View toggles */}
        <div className="flex items-center gap-1 border-r border-gray-200 pr-3">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded transition cursor-pointer ${
              viewMode === 'list'
                ? 'text-gray-900 border border-gray-300 bg-gray-100'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            title={t('list_view')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded transition cursor-pointer ${
              viewMode === 'grid'
                ? 'text-gray-900 border border-gray-300 bg-gray-100'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            title={t('grid_view')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </button>
        </div>

        {/* Filters */}
        <select
          className="border border-gray-300 rounded px-3 py-1.5 text-gray-700 outline-none"
          value={mediaType}
          onChange={(e) => {
            setMediaType(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">{t('filter_all_media', { defaultMessage: 'Tous les médias' })}</option>
          <option value="images">{t('filter_images', { defaultMessage: 'Images' })}</option>
          <option value="videos">{t('filter_videos', { defaultMessage: 'Vidéos' })}</option>
          <option value="documents">{t('filter_documents', { defaultMessage: 'Documents' })}</option>
          <option value="audios">{t('filter_audios', { defaultMessage: 'Audios' })}</option>
        </select>

        <select
          className="border border-gray-300 rounded px-3 py-1.5 text-gray-700 outline-none"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">{t('filter_all_dates', { defaultMessage: 'Toutes les dates' })}</option>
          <option value="last_30_days">
            {t('filter_last_30_days', { defaultMessage: '30 derniers jours' })}
          </option>
          <option value="this_year">{t('filter_this_year', { defaultMessage: 'Cette année' })}</option>
          <option value="last_year">{t('filter_last_year', { defaultMessage: "L'année dernière" })}</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setIsBulkSelectMode(true);
            setSelectedMedia([]);
          }}
          className="border border-[#2271b1] text-[#2271b1] px-4 py-1.5 rounded font-medium hover:bg-[#f6f7f7] transition cursor-pointer"
        >
          {t('bulk_select', { defaultMessage: 'Sélection groupée' })}
        </button>

        {/* Right side actions */}
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label className="border border-[#2271b1] text-[#2271b1] px-4 py-1.5 rounded font-medium hover:bg-[#f6f7f7] transition cursor-pointer flex items-center">
            {isUploading ? t('uploading') : t('add_media_file', { defaultMessage: 'Ajouter un fichier média' })}
            <input
              type="file"
              multiple
              className="hidden"
              accept="image/*,video/*,.pdf"
              onChange={handleUpload}
              disabled={isUploading}
            />
          </label>

          <div className="relative">
            <input
              type="text"
              placeholder={t('search_media', { defaultMessage: 'Rechercher des médias' })}
              className="border border-gray-300 rounded px-3 py-1.5 outline-none w-56 sm:w-64 pr-8"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-600 focus:outline-none"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {isBulkSelectMode && (
        <div className="bg-white border border-gray-200 p-3 flex items-center gap-4 mb-4 shadow-sm rounded">
          <button
            type="button"
            onClick={handleDeleteMultiple}
            disabled={selectedMedia.length === 0}
            className="bg-[#2271b1] text-white px-4 py-1.5 rounded font-medium hover:bg-[#135e96] disabled:opacity-50 transition"
          >
            {t('delete_permanently', { defaultMessage: 'Supprimer définitivement' })}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsBulkSelectMode(false);
              setSelectedMedia([]);
            }}
            className="border border-[#2271b1] text-[#2271b1] px-4 py-1.5 rounded font-medium hover:bg-[#f6f7f7] transition"
          >
            {t('cancel', { defaultMessage: 'Annuler' })}
          </button>
          <span className="text-xs text-gray-500">{selectedMedia.length} sélectionné(s)</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-6">
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 w-full">
            {isLoading ? (
              <p className="col-span-full py-10 text-center text-gray-500">{t('loading')}</p>
            ) : media.length === 0 ? (
              <p className="col-span-full py-10 text-center text-gray-500">{t('no_media')}</p>
            ) : (
              media.map((m) => {
                const isSelected = selectedMedia.some((item) => item.id === m.id);
                return (
                  <div
                    key={m.id}
                    onClick={() => {
                      if (isBulkSelectMode) {
                        toggleSelection(m);
                      } else {
                        setSelectedMedia([m]);
                      }
                    }}
                    className={`relative aspect-square border overflow-hidden cursor-pointer transition-all bg-white shadow-sm group ${
                      isSelected ? 'border-[#2271b1] border-4' : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <Image
                      width={400}
                      height={400}
                      unoptimized
                      src={m.url}
                      alt={m.altText || m.title || 'media'}
                      className="object-contain w-full h-full bg-gray-50"
                    />
                    {m.title && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-[10px] text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
                        {m.title}
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute top-1 right-1 bg-[#2271b1] text-white w-6 h-6 flex items-center justify-center border-2 border-white rounded-sm shadow-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="w-full bg-white border border-gray-200 rounded shadow-xs overflow-hidden">
            {isLoading ? (
              <p className="py-10 text-center text-gray-500">{t('loading')}</p>
            ) : media.length === 0 ? (
              <p className="py-10 text-center text-gray-500">{t('no_media')}</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase">
                  <tr>
                    <th className="px-4 py-2.5 w-16">Aperçu</th>
                    <th className="px-4 py-2.5">Titre</th>
                    <th className="px-4 py-2.5 hidden sm:table-cell">Source / URL</th>
                    <th className="px-4 py-2.5 w-32 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {media.map((m) => {
                    const isSelected = selectedMedia.some((item) => item.id === m.id);
                    return (
                      <tr
                        key={m.id}
                        onClick={() => {
                          if (isBulkSelectMode) toggleSelection(m);
                          else setSelectedMedia([m]);
                        }}
                        className={`cursor-pointer hover:bg-gray-50 ${
                          isSelected ? 'bg-blue-50/70' : ''
                        }`}
                      >
                        <td className="px-4 py-2">
                          <div className="w-10 h-10 bg-gray-50 border rounded overflow-hidden flex items-center justify-center">
                            <Image
                              width={80}
                              height={80}
                              unoptimized
                              src={m.url}
                              alt={m.altText || m.title || 'media'}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2 font-medium text-gray-900">
                          {m.title || 'Sans titre'}
                        </td>
                        <td className="px-4 py-2 text-gray-500 hidden sm:table-cell max-w-xs truncate">
                          {m.link || m.url}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMedia([m]);
                            }}
                            className="text-[#2271b1] hover:underline font-semibold"
                          >
                            Détails
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Panneau Latéral de modification */}
        {!isBulkSelectMode && selectedMedia.length === 1 && (
          <div className="fixed top-0 right-0 h-full w-80 bg-white border-l shadow-2xl z-50 overflow-y-auto transform transition-transform duration-300">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h2 className="text-lg font-bold">{t('details')}</h2>
              <button
                type="button"
                onClick={() => setSelectedMedia([])}
                className="text-gray-500 hover:text-black focus:outline-none"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4">
              <Image
                width={800}
                height={800}
                unoptimized
                src={selectedMedia[0].url}
                className="w-full h-auto max-h-60 object-contain mb-4 border bg-gray-50"
                alt="Aperçu"
              />

              <div className="mb-4">
                <span className="text-xs text-gray-500 block mb-1 font-medium">{t('file_url')}</span>
                <div className="flex">
                  <input
                    type="text"
                    readOnly
                    value={selectedMedia[0].url}
                    className="w-full text-xs p-2 border border-gray-300 rounded-l bg-gray-50 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedMedia[0].url);
                      alert(t('copied'));
                    }}
                    className="bg-gray-100 px-3 text-xs border border-gray-300 border-l-0 rounded-r hover:bg-gray-200"
                  >
                    {t('copy')}
                  </button>
                </div>
              </div>

              <form onSubmit={handleUpdate} key={selectedMedia[0].id} className="space-y-4 text-sm">
                <div>
                  <label className="block font-medium mb-1 text-gray-700">{t('media_title')}</label>
                  <input
                    type="text"
                    name="title"
                    defaultValue={selectedMedia[0].title || ''}
                    className="w-full p-2 border border-gray-300 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1 text-gray-700">{t('alt_text')}</label>
                  <input
                    type="text"
                    name="altText"
                    defaultValue={selectedMedia[0].altText || ''}
                    className="w-full p-2 border border-gray-300 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1 text-gray-700">{t('legend')}</label>
                  <input
                    type="text"
                    name="legend"
                    defaultValue={selectedMedia[0].legend || ''}
                    className="w-full p-2 border border-gray-300 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1 text-gray-700">{t('description')}</label>
                  <textarea
                    name="description"
                    defaultValue={selectedMedia[0].description || ''}
                    className="w-full p-2 border border-gray-300 rounded outline-none"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1 text-gray-700">{t('link')}</label>
                  <input
                    type="text"
                    name="link"
                    defaultValue={selectedMedia[0].link || ''}
                    className="w-full p-2 border border-gray-300 rounded outline-none"
                  />
                </div>

                <div className="flex justify-between pt-4 border-t mt-6">
                  <button
                    type="button"
                    onClick={handleDeleteMultiple}
                    className="text-red-600 text-sm hover:underline font-medium"
                  >
                    {t('delete')}
                  </button>
                  <button
                    type="submit"
                    className="bg-[#2271b1] text-white px-4 py-2 rounded text-sm hover:bg-[#135e96] font-medium transition"
                  >
                    {t('update')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-center gap-2 mt-8 text-xs">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => setPage(1)}
          className="px-2.5 py-1.5 border rounded bg-white disabled:opacity-40 hover:bg-gray-100 cursor-pointer"
        >
          «
        </button>
        <button
          type="button"
          disabled={page === 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="px-3 py-1.5 border rounded bg-white disabled:opacity-40 hover:bg-gray-100 cursor-pointer"
        >
          {t('previous')}
        </button>
        <span className="px-3 py-1.5 text-gray-600 font-medium">
          Page {page} / {totalPages} ({total} éléments)
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="px-3 py-1.5 border rounded bg-white disabled:opacity-40 hover:bg-gray-100 cursor-pointer"
        >
          {t('next')}
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage(totalPages)}
          className="px-2.5 py-1.5 border rounded bg-white disabled:opacity-40 hover:bg-gray-100 cursor-pointer"
        >
          »
        </button>
      </div>
    </div>
  );
}
