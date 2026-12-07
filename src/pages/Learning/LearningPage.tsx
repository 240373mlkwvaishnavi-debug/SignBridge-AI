import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Play, Search, Sparkles, X } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { SignAnimationPlayer } from '@/components/translation/SignAnimationPlayer';
import { EmptyState } from '@/components/common/EmptyState';
import { SkeletonCard } from '@/components/common/LoadingSpinner';
import { buildSignSequence } from '@/data/signDictionary';
import { learningService } from '@/services/learningService';
import {
  DbLearningCategory,
  DbLearningProgress,
  DbLearningSign,
  SignLanguageCode,
} from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';

export const LearningPage: React.FC = () => {
  const { addToast } = useAppStore();
  const { authUser } = useAuth();

  const [categories, setCategories] = useState<DbLearningCategory[]>([]);
  const [signs, setSigns] = useState<DbLearningSign[]>([]);
  const [progressList, setProgressList] = useState<DbLearningProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryName, setCategoryName] = useState('All');
  const [langFilter, setLangFilter] = useState<'All' | SignLanguageCode>('All');
  const [practiceSign, setPracticeSign] = useState<DbLearningSign | null>(null);
  const [challengeMode, setChallengeMode] = useState(false);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [savingPractice, setSavingPractice] = useState(false);

  const loadLearning = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, signRows] = await Promise.all([
        learningService.fetchCategories(),
        learningService.fetchSigns(),
      ]);
      setCategories(cats);
      setSigns(signRows);
      if (authUser) {
        const prog = await learningService.fetchMyProgress();
        setProgressList(prog);
      }
    } catch (err) {
      addToast({
        title: 'Failed to load learning content',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [authUser, addToast]);

  useEffect(() => {
    void loadLearning();
  }, [loadLearning]);

  const progressMap = useMemo(() => {
    const map = new Map<string, DbLearningProgress>();
    progressList.forEach((p) => map.set(p.sign_id, p));
    return map;
  }, [progressList]);

  const categoryNames = useMemo(() => {
    const names = new Set<string>(['All']);
    categories.forEach((c) => names.add(c.name));
    return Array.from(names);
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return signs.filter((item) => {
      const cat = item.learning_categories?.name || '';
      const matchesCat = categoryName === 'All' || cat === categoryName;
      const matchesLang = langFilter === 'All' || item.sign_language === langFilter;
      const matchesSearch =
        !q ||
        item.sign_name.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesLang && matchesSearch;
    });
  }, [signs, categoryName, langFilter, search]);

  const completedCount = progressList.filter((p) => p.completion_status === 'completed').length;
  const progressPct = Math.round((completedCount / Math.max(1, signs.length)) * 100);

  const handleCompletePractice = async (sign: DbLearningSign) => {
    if (!authUser) {
      addToast({
        title: 'Sign in to save practice progress',
        description: 'Practice counters are stored in your InsForge account.',
        variant: 'info',
      });
      setPracticeSign(null);
      return;
    }

    setSavingPractice(true);
    try {
      const updated = await learningService.recordPractice(authUser.id, sign.id, 100);
      setProgressList((prev) => {
        const others = prev.filter((p) => p.sign_id !== sign.id);
        return [...others, updated];
      });
      addToast({
        title: 'Practice saved!',
        description: `"${sign.sign_name}" (${sign.sign_language}) · Practice count: ${updated.practice_count}`,
        variant: 'success',
      });

      if (challengeMode) {
        if (challengeIndex < signs.length - 1) {
          setChallengeIndex((i) => i + 1);
          setPracticeSign(signs[challengeIndex + 1]);
        } else {
          setChallengeMode(false);
          setPracticeSign(null);
          addToast({
            title: 'Practice Challenge Complete!',
            description: 'You practiced all signs in this catalog.',
            variant: 'success',
          });
        }
      } else {
        setPracticeSign(null);
      }
    } catch (err) {
      addToast({
        title: 'Failed to save progress',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingPractice(false);
    }
  };

  return (
    <AppLayout title="Sign Language Learning Center">
      <div className="space-y-6">
        <div className="sb-card p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-[#2563EB]/10 via-[#06B6D4]/10 to-[#8B5CF6]/10">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Learning Progress & Practice Challenge
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {authUser
                ? `Completed ${completedCount} of ${signs.length} signs (${progressPct}% complete)`
                : 'Sign in to track your practice counts and completion status across sessions.'}
            </p>
            <div className="h-2 max-w-md overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#16A34A] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={signs.length === 0}
            onClick={() => {
              setChallengeMode(true);
              setChallengeIndex(0);
              setPracticeSign(signs[0]);
            }}
            className="sb-btn-primary shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Start Practice Challenge
          </button>
        </div>

        <div className="sb-card p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search signs by name, meaning, or description..."
                className="sb-input pl-10"
              />
            </div>
            <select
              aria-label="Filter by sign language"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as 'All' | SignLanguageCode)}
              className="sb-input sm:w-44"
            >
              <option value="All">All Languages</option>
              <option value="ISL">ISL (India)</option>
              <option value="ASL">ASL (US/Canada)</option>
              <option value="BSL">BSL (UK)</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categoryNames.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryName(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  categoryName === cat
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching signs found"
            description="Try clearing your search query or switching category/language filters."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((sign) => {
              const prog = progressMap.get(sign.id);
              return (
                <div key={sign.id} className="sb-card p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#2563EB]/10 px-2.5 py-1 text-xs font-bold text-[#2563EB]">
                        {sign.sign_language} · {sign.learning_categories?.name || 'General'}
                      </span>
                      {prog?.completion_status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Practiced ({prog.practice_count}x)
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">
                          {sign.difficulty}
                        </span>
                      )}
                    </div>

                    {sign.image_url && (
                      <img
                        src={sign.image_url}
                        alt={sign.sign_name}
                        className="h-36 w-full rounded-xl object-cover border border-slate-100 dark:border-slate-800"
                      />
                    )}

                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {sign.sign_name}
                      </h3>
                      <p className="text-xs font-semibold text-[#06B6D4]">{sign.meaning}</p>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {sign.description}
                    </p>
                    {sign.handshape && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        <strong>Handshape:</strong> {sign.handshape}
                      </p>
                    )}
                    {sign.is_sample && (
                      <span className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Sample Educational Reference
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setChallengeMode(false);
                      setPracticeSign(sign);
                    }}
                    className="sb-btn-primary w-full"
                  >
                    <Play className="h-4 w-4" />
                    Practice Sign
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {practiceSign && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="practice-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                {challengeMode && (
                  <span className="inline-block rounded-full bg-purple-100 dark:bg-purple-950/50 px-2.5 py-0.5 text-[11px] font-bold text-[#8B5CF6] mb-1">
                    Challenge {challengeIndex + 1} of {signs.length}
                  </span>
                )}
                <h3
                  id="practice-modal-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-white"
                >
                  Practice: {practiceSign.sign_name} ({practiceSign.sign_language})
                </h3>
                {practiceSign.usage_example && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Example: “{practiceSign.usage_example}”
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPracticeSign(null);
                  setChallengeMode(false);
                }}
                aria-label="Close practice modal"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <SignAnimationPlayer
              sequence={buildSignSequence(practiceSign.sign_name.replace(/\(Sample\)/i, ''), practiceSign.sign_language)}
              externalVideoUrl={practiceSign.video_url || undefined}
              compact
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPracticeSign(null);
                  setChallengeMode(false);
                }}
                className="sb-btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                disabled={savingPractice}
                onClick={() => handleCompletePractice(practiceSign)}
                className="sb-btn-primary"
              >
                <CheckCircle2 className="h-4 w-4" />
                {savingPractice
                  ? 'Saving...'
                  : challengeMode
                  ? 'Mark Practiced & Next'
                  : 'Mark as Practiced'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
