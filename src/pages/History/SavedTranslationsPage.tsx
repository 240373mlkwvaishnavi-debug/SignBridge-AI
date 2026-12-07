import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Eye, Repeat, Search, StarOff, X } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { EmptyState } from '@/components/common/EmptyState';
import { SkeletonCard } from '@/components/common/LoadingSpinner';
import { SignAnimationPlayer } from '@/components/translation/SignAnimationPlayer';
import { buildSignSequence } from '@/data/signDictionary';
import { DbFavorite, DbTranslation, SignLanguageCode } from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { favoritesService } from '@/services/favoritesService';

export const SavedTranslationsPage: React.FC = () => {
  const { addToast } = useAppStore();
  const navigate = useNavigate();

  const [favorites, setFavorites] = useState<DbFavorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [viewing, setViewing] = useState<DbTranslation | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    try {
      const list = await favoritesService.fetchFavorites(100);
      setFavorites(list);
    } catch (err) {
      addToast({
        title: 'Failed to load favorites',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return favorites.filter((fav) => {
      const tr = fav.translations;
      if (!tr) return false;
      const matchesType = typeFilter === 'All' || tr.translation_type === typeFilter;
      const matchesQ =
        !q ||
        tr.source_text.toLowerCase().includes(q) ||
        tr.translated_text.toLowerCase().includes(q);
      return matchesType && matchesQ;
    });
  }, [favorites, search, typeFilter]);

  const handleRemove = async (favoriteId: string) => {
    try {
      await favoritesService.removeFavoriteById(favoriteId);
      setFavorites((prev) => prev.filter((f) => f.id !== favoriteId));
      addToast({ title: 'Removed from saved translations', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Could not remove favorite',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  return (
    <AppLayout title="Saved Translations">
      <div className="space-y-5">
        <div className="sb-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved phrases..."
              className="sb-input pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              ['All', 'All'],
              ['text_to_sign', 'Text → Sign'],
              ['voice_to_sign', 'Voice → Sign'],
              ['sign_to_text', 'Sign → Text'],
              ['sign_to_voice', 'Sign → Voice'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === val
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved translations yet"
            description="Save frequently used phrases from Text-to-Sign, Voice-to-Sign, or History for one-tap reuse."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((fav) => {
              const item = fav.translations!;
              return (
                <div key={fav.id} className="sb-card p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-[#2563EB]/10 px-2.5 py-1 text-xs font-bold text-[#2563EB]">
                        {item.target_language} · {item.translation_type}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemove(fav.id)}
                        aria-label="Remove from saved"
                        className="rounded-lg p-1.5 text-slate-400 hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <StarOff className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      “{item.source_text}”
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {item.translated_text}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setViewing(item)}
                      className="sb-btn-secondary flex-1 text-xs py-2"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Signs
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/text-to-sign?phrase=${encodeURIComponent(item.source_text)}`)
                      }
                      className="sb-btn-primary flex-1 text-xs py-2"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      Reuse
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {viewing && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {viewing.source_text} ({viewing.target_language})
              </h3>
              <button
                type="button"
                onClick={() => setViewing(null)}
                aria-label="Close sign preview"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SignAnimationPlayer
              sequence={buildSignSequence(
                viewing.source_text,
                (['ISL', 'ASL', 'BSL'].includes(viewing.target_language)
                  ? viewing.target_language
                  : 'ISL') as SignLanguageCode
              )}
              compact
            />
          </div>
        </div>
      )}
    </AppLayout>
  );
};
