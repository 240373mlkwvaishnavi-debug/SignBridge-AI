import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History as HistoryIcon,
  Search,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { TranslationCard } from '@/components/dashboard/TranslationCard';
import { EmptyState } from '@/components/common/EmptyState';
import { SkeletonCard } from '@/components/common/LoadingSpinner';
import { SignAnimationPlayer } from '@/components/translation/SignAnimationPlayer';
import { buildSignSequence } from '@/data/signDictionary';
import {
  DbTranslation,
  DbTranslationFile,
  DbTranslationType,
  SignLanguageCode,
} from '@/types';
import { formatDateTime } from '@/utils/cn';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { translationService } from '@/services/translationService';
import { favoritesService } from '@/services/favoritesService';

const PAGE_SIZE = 8;

export const HistoryPage: React.FC = () => {
  const { addToast } = useAppStore();
  const { authUser } = useAuth();
  const navigate = useNavigate();

  const [rows, setRows] = useState<DbTranslation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DbTranslationType>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [previewRecord, setPreviewRecord] = useState<DbTranslation | null>(null);
  const [previewFiles, setPreviewFiles] = useState<Array<DbTranslationFile & { signedUrl?: string }>>([]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const [res, favs] = await Promise.all([
        translationService.fetchTranslations({
          page,
          pageSize: PAGE_SIZE,
          typeFilter,
          search,
          dateFrom,
          dateTo,
          sortOrder,
        }),
        favoritesService.fetchFavorites(100),
      ]);
      setRows(res.rows);
      setTotal(res.total);
      setFavoriteIds(new Set(favs.map((f) => f.translation_id)));
    } catch (err) {
      addToast({
        title: 'Failed to load translation history',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, search, dateFrom, dateTo, sortOrder, addToast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const openPreview = async (record: DbTranslation) => {
    setPreviewRecord(record);
    setPreviewFiles([]);
    try {
      const files = await translationService.fetchFilesForTranslation(record.id);
      const results = await Promise.all(
        files.map(async (file) => {
          try {
            const signedUrl = await translationService.getSignedFileUrl(
              file.bucket_name,
              file.file_path
            );
            return { file: { ...file, signedUrl }, failed: false };
          } catch {
            return { file, failed: true };
          }
        })
      );
      setPreviewFiles(results.map(({ file }) => file));
      if (results.some(({ failed }) => failed)) {
        addToast({
          title: 'Some translation media could not be opened',
          variant: 'warning',
        });
      }
    } catch (err) {
      addToast({
        title: 'Could not load translation media',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleToggleFavorite = async (translationId: string) => {
    if (!authUser) return;
    try {
      if (favoriteIds.has(translationId)) {
        await favoritesService.removeFavoriteByTranslation(authUser.id, translationId);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(translationId);
          return next;
        });
        addToast({ title: 'Removed from favorites', variant: 'info' });
      } else {
        await favoritesService.addFavorite(authUser.id, translationId);
        setFavoriteIds((prev) => new Set(prev).add(translationId));
        addToast({ title: 'Saved to favorites', variant: 'success' });
      }
    } catch (err) {
      addToast({
        title: 'Favorite update failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await translationService.deleteTranslation(id);
      addToast({ title: 'Translation deleted', variant: 'info' });
      await loadHistory();
    } catch (err) {
      addToast({
        title: 'Failed to delete translation',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDeleteAttachedFile = async (file: DbTranslationFile) => {
    try {
      await translationService.deleteTranslationFile(file);
      setPreviewFiles((prev) => prev.filter((f) => f.id !== file.id));
      addToast({ title: 'Recording deleted from storage', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Failed to delete file',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleExport = () => {
    if (rows.length === 0) {
      addToast({ title: 'No history rows to export', variant: 'info' });
      return;
    }
    const header = 'ID,Type,SourceLanguage,TargetLanguage,SourceText,TranslatedText,Status,CreatedAt\n';
    const csvRows = rows
      .map(
        (r) =>
          `"${r.id}","${r.translation_type}","${r.source_language}","${r.target_language}","${r.source_text.replace(/"/g, '""')}","${r.translated_text.replace(/"/g, '""')}","${r.status}","${r.created_at}"`
      )
      .join('\n');
    const blob = new Blob([header + csvRows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signbridge-history-page${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Exported current page to CSV', variant: 'success' });
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppLayout title="Translation History">
      <div className="space-y-5">
        <div className="sb-card p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search source or translated text..."
                  className="sb-input pl-10"
                />
              </div>

              <select
                aria-label="Filter by translation type"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | DbTranslationType);
                  setPage(1);
                }}
                className="sb-input w-44"
              >
                <option value="all">All Modes</option>
                <option value="text_to_sign">Text to Sign</option>
                <option value="voice_to_sign">Voice to Sign</option>
                <option value="sign_to_text">Sign to Text</option>
                <option value="sign_to_voice">Sign to Voice</option>
              </select>

              <select
                aria-label="Sort by date"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as 'newest' | 'oldest');
                  setPage(1);
                }}
                className="sb-input w-36"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

            <button type="button" onClick={handleExport} className="sb-btn-secondary shrink-0">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-500">
              <span>From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="sb-input py-1.5 w-40"
              />
            </label>
            <label className="flex items-center gap-2 text-slate-500">
              <span>To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="sb-input py-1.5 w-40"
              />
            </label>
            {(dateFrom || dateTo || search || typeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                  setSearch('');
                  setTypeFilter('all');
                  setPage(1);
                }}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="No translation history found"
            description="Run a translation in Text to Sign, Voice to Sign, or Live Translator to record it in your InsForge history."
          />
        ) : (
          <>
            <div className="hidden md:block sb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">Mode</th>
                      <th className="px-4 py-3.5">Original Input</th>
                      <th className="px-4 py-3.5">Translated Output</th>
                      <th className="px-4 py-3.5">Languages</th>
                      <th className="px-4 py-3.5">Date & Time</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((item) => {
                      const isFav = favoriteIds.has(item.id);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="rounded-lg bg-[#2563EB]/10 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                              {item.translation_type}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100 max-w-[200px] truncate">
                            {item.source_text}
                          </td>
                          <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 max-w-[220px] truncate">
                            {item.translated_text}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap font-bold text-xs">
                            {item.source_language} → {item.target_language}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                            {formatDateTime(item.created_at)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                item.status === 'demo-simulated'
                                  ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openPreview(item)}
                                aria-label="View translation"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#2563EB]"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleFavorite(item.id)}
                                aria-label="Toggle favorite"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    isFav ? 'fill-amber-400 text-amber-500' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                aria-label="Delete history item"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-3 md:hidden">
              {rows.map((item) => (
                <TranslationCard
                  key={item.id}
                  record={item}
                  isFavorite={favoriteIds.has(item.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={handleDelete}
                  onReuse={(rec) => openPreview(rec)}
                />
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} records
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="sb-btn-secondary py-1.5 px-3 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="px-2 font-semibold text-slate-700 dark:text-slate-200">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="sb-btn-secondary py-1.5 px-3 text-xs"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {previewRecord && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Translation Details ({previewRecord.source_language} → {previewRecord.target_language})
                </h3>
                <p className="text-xs text-slate-500">{formatDateTime(previewRecord.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                aria-label="Close modal"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3.5 text-sm space-y-1">
              <p>
                <strong>Source:</strong> {previewRecord.source_text}
              </p>
              <p>
                <strong>Translated:</strong> {previewRecord.translated_text}
              </p>
            </div>

            {previewFiles.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <Volume2 className="h-3.5 w-3.5 text-[#2563EB]" />
                  Attached Private Recordings
                </p>
                {previewFiles.map((f) => (
                  <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>{f.file_name}</span>
                    {f.signedUrl && <audio controls src={f.signedUrl} className="h-8" />}
                    <button
                      type="button"
                      onClick={() => handleDeleteAttachedFile(f)}
                      className="text-[#DC2626] font-semibold hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}

            <SignAnimationPlayer
              sequence={buildSignSequence(
                previewRecord.translation_type.startsWith('sign')
                  ? previewRecord.translated_text
                  : previewRecord.source_text,
                (['ISL', 'ASL', 'BSL'].includes(previewRecord.target_language)
                  ? previewRecord.target_language
                  : 'ISL') as SignLanguageCode
              )}
              compact
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const phrase = previewRecord.translation_type.startsWith('sign')
                    ? previewRecord.translated_text
                    : previewRecord.source_text;
                  setPreviewRecord(null);
                  navigate(`/text-to-sign?phrase=${encodeURIComponent(phrase)}`);
                }}
                className="sb-btn-primary"
              >
                Reuse in Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
