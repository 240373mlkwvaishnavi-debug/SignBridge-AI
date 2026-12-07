import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Camera,
  Hand,
  MessageSquareText,
  Mic,
  Radio,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { TranslationCard } from '@/components/dashboard/TranslationCard';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { SkeletonCard } from '@/components/common/LoadingSpinner';
import { QUICK_COMMUNICATION_CARDS } from '@/data/mockData';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { translationService } from '@/services/translationService';
import { favoritesService } from '@/services/favoritesService';
import { profileService } from '@/services/profileService';
import { DbFavorite, DbTranslation, SignLanguageCode, SpokenLanguageCode } from '@/types';

export const DashboardPage: React.FC = () => {
  const { signLanguage, setSignLanguage, spokenLanguage, setSpokenLanguage, addToast } =
    useAppStore();
  const { authUser, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({
    total: 0,
    textToSign: 0,
    voiceToSign: 0,
    signToTextOrVoice: 0,
  });
  const [recentTranslations, setRecentTranslations] = useState<DbTranslation[]>([]);
  const [favorites, setFavorites] = useState<DbFavorite[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [c, recentRes, favs] = await Promise.all([
        translationService.fetchTranslationCounts(),
        translationService.fetchTranslations({ page: 1, pageSize: 20, sortOrder: 'newest' }),
        favoritesService.fetchFavorites(10),
      ]);
      setCounts(c);
      setRecentTranslations(recentRes.rows);
      setFavorites(favs);
    } catch (err) {
      addToast({
        title: 'Failed to load dashboard data',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.translation_id)),
    [favorites]
  );

  const chartData = useMemo(() => {
    const days: Array<{ key: string; day: string; text: number; voice: number; sign: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const day = d.toLocaleDateString('en-US', { weekday: 'short' });
      days.push({ key, day, text: 0, voice: 0, sign: 0 });
    }
    recentTranslations.forEach((row) => {
      const rowKey = row.created_at.slice(0, 10);
      const bucket = days.find((d) => d.key === rowKey);
      if (!bucket) return;
      if (row.translation_type === 'text_to_sign') bucket.text += 1;
      else if (row.translation_type === 'voice_to_sign') bucket.voice += 1;
      else bucket.sign += 1;
    });
    return days;
  }, [recentTranslations]);

  const handleLanguageChange = async (nextSign: SignLanguageCode) => {
    setSignLanguage(nextSign);
    if (authUser) {
      try {
        await profileService.updateMyProfile(authUser.id, {
          preferred_sign_language: nextSign,
        });
      } catch (err) {
        setSignLanguage(profile?.preferred_sign_language || signLanguage);
        addToast({
          title: 'Could not save language preference',
          description: err instanceof Error ? err.message : undefined,
          variant: 'error',
        });
        return;
      }
      try {
        await refreshProfile();
      } catch (err) {
        addToast({
          title: 'Language preference saved, but profile refresh failed',
          description: err instanceof Error ? err.message : undefined,
          variant: 'warning',
        });
      }
    }
  };

  const handleSpokenChange = async (nextSpoken: SpokenLanguageCode) => {
    setSpokenLanguage(nextSpoken);
    if (authUser) {
      try {
        await profileService.updateMyProfile(authUser.id, {
          preferred_spoken_language: nextSpoken,
        });
      } catch (err) {
        setSpokenLanguage(profile?.preferred_spoken_language || spokenLanguage);
        addToast({
          title: 'Could not save spoken language preference',
          description: err instanceof Error ? err.message : undefined,
          variant: 'error',
        });
        return;
      }
      try {
        await refreshProfile();
      } catch (err) {
        addToast({
          title: 'Spoken language saved, but profile refresh failed',
          description: err instanceof Error ? err.message : undefined,
          variant: 'warning',
        });
      }
    }
  };

  const handleToggleFavorite = async (translationId: string) => {
    if (!authUser) return;
    try {
      if (favoriteIds.has(translationId)) {
        await favoritesService.removeFavoriteByTranslation(authUser.id, translationId);
        addToast({ title: 'Removed from saved translations', variant: 'info' });
      } else {
        await favoritesService.addFavorite(authUser.id, translationId);
        addToast({ title: 'Saved to favorites', variant: 'success' });
      }
      const favs = await favoritesService.fetchFavorites(10);
      setFavorites(favs);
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
      await loadDashboard();
    } catch (err) {
      addToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const displayName = profile?.full_name || authUser?.name || authUser?.email || 'User';

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <div className="sb-card p-6 bg-gradient-to-r from-[#2563EB]/10 via-[#06B6D4]/10 to-[#8B5CF6]/10 border-blue-200/70 dark:border-blue-900/50">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#2563EB] shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {profile?.user_type || 'Hearing'} Profile · {profile?.streak_days ?? 1}-day streak
              </span>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Welcome back, {displayName}!
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Your translations, favorites, and progress are synced with InsForge.
              </p>
            </div>

            <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 p-3.5 border border-slate-200/80 dark:border-slate-800">
              <LanguageSelector
                signLanguage={signLanguage}
                onSignLanguageChange={handleLanguageChange}
                spokenLanguage={spokenLanguage}
                onSpokenLanguageChange={handleSpokenChange}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardCard
            title="Total Translations"
            value={loading ? '—' : counts.total}
            subtitle="Saved in InsForge"
            icon={Hand}
            accent="blue"
          />
          <DashboardCard
            title="Text Translations"
            value={loading ? '—' : counts.textToSign}
            subtitle="Text → Sign sequences"
            icon={MessageSquareText}
            accent="cyan"
          />
          <DashboardCard
            title="Voice Translations"
            value={loading ? '—' : counts.voiceToSign}
            subtitle="Speech → Sign sequences"
            icon={Mic}
            accent="purple"
          />
          <DashboardCard
            title="Sign Translations"
            value={loading ? '—' : counts.signToTextOrVoice}
            subtitle="Gesture → Text & Voice"
            icon={Camera}
            accent="green"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Text to Sign', to: '/text-to-sign', icon: MessageSquareText, bg: 'from-[#2563EB] to-[#1D4ED8]' },
            { label: 'Voice to Sign', to: '/voice-to-sign', icon: Mic, bg: 'from-[#06B6D4] to-[#0891B2]' },
            { label: 'Sign to Text', to: '/sign-to-text', icon: Camera, bg: 'from-[#8B5CF6] to-[#7C3AED]' },
            { label: 'Sign to Voice', to: '/sign-to-voice', icon: Volume2, bg: 'from-[#16A34A] to-[#15803D]' },
            { label: 'Live Two-Way', to: '/live-translator', icon: Radio, bg: 'from-[#2563EB] to-[#8B5CF6]' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="sb-card p-4 flex items-center justify-between hover:-translate-y-0.5 hover:shadow-soft-lg group"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${item.bg} text-white`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-[#2563EB]">
                    {item.label}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#2563EB]" />
              </Link>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 sb-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Your 7-Day Translation Activity
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live breakdown from your saved translations
                </p>
              </div>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                Last 7 days
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#64748B" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748B" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="text" name="Text → Sign" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="voice" name="Voice → Sign" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sign" name="Sign → Text/Voice" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 sb-card p-5 space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Quick Communication Cards
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tap any card to open immediately in Text-to-Sign
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_COMMUNICATION_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() =>
                    navigate(`/text-to-sign?phrase=${encodeURIComponent(card.phrase)}`)
                  }
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 text-left hover:border-[#2563EB] hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-[#2563EB]">
                      {card.title}
                    </span>
                    <span className="rounded-md bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-500">
                      {card.context}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    “{card.phrase}”
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Activity
              </h3>
              <Link to="/history" className="text-xs font-semibold text-[#2563EB] hover:underline">
                View all history
              </Link>
            </div>
            {loading ? (
              <SkeletonCard lines={3} />
            ) : recentTranslations.length === 0 ? (
              <div className="sb-card p-6 text-center text-sm text-slate-500">
                No translations recorded yet. Try Text to Sign or Voice to Sign!
              </div>
            ) : (
              <div className="space-y-3">
                {recentTranslations.slice(0, 4).map((item) => (
                  <TranslationCard
                    key={item.id}
                    record={item}
                    isFavorite={favoriteIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onDelete={handleDelete}
                    onReuse={(rec) =>
                      navigate(`/text-to-sign?phrase=${encodeURIComponent(rec.source_text)}`)
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Bookmark className="h-4 w-4 text-[#2563EB]" />
                Recently Saved Translations
              </h3>
              <Link to="/saved" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Manage saved
              </Link>
            </div>
            {loading ? (
              <SkeletonCard lines={3} />
            ) : favorites.length === 0 ? (
              <div className="sb-card p-6 text-center text-sm text-slate-500">
                No saved phrases yet. Star any translation to pin it here.
              </div>
            ) : (
              <div className="space-y-3">
                {favorites.slice(0, 3).map(
                  (fav) =>
                    fav.translations && (
                      <TranslationCard
                        key={fav.id}
                        record={fav.translations}
                        isFavorite
                        onToggleFavorite={handleToggleFavorite}
                        onReuse={(rec) =>
                          navigate(`/text-to-sign?phrase=${encodeURIComponent(rec.source_text)}`)
                        }
                      />
                    )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
