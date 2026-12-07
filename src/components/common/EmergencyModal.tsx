import React, { useEffect, useState } from 'react';
import { AlertOctagon, Copy, Hand, Volume2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { buildSignSequence } from '@/data/signDictionary';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { learningService } from '@/services/learningService';
import { translationService } from '@/services/translationService';
import { DbEmergencyPhrase } from '@/types';
import { SignAnimationPlayer } from '@/components/translation/SignAnimationPlayer';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

export const EmergencyModal: React.FC = () => {
  const { isEmergencyOpen, setEmergencyOpen, signLanguage, spokenLanguage, addToast } =
    useAppStore();
  const { authUser } = useAuth();

  const [phrases, setPhrases] = useState<DbEmergencyPhrase[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<DbEmergencyPhrase | null>(null);

  useEffect(() => {
    if (!isEmergencyOpen) return;
    let active = true;
    setLoading(true);
    learningService
      .fetchEmergencyPhrases()
      .then((rows) => {
        if (!active) return;
        setPhrases(rows);
        if (rows.length > 0 && !selected) {
          setSelected(rows[0]);
        }
      })
      .catch((err) => {
        if (!active) return;
        addToast({
          title: 'Failed to load emergency phrases',
          description: err instanceof Error ? err.message : undefined,
          variant: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isEmergencyOpen]);

  const activePhraseText = selected?.phrase || 'Help me';
  const sequence = buildSignSequence(activePhraseText, signLanguage);

  const speakPhrase = (phrase: string) => {
    if (!('speechSynthesis' in window)) {
      addToast({
        title: 'Speech output unavailable',
        description: 'Your browser does not support SpeechSynthesis.',
        variant: 'warning',
      });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
    addToast({
      title: 'Speaking emergency phrase',
      description: `"${phrase}"`,
      variant: 'info',
    });
  };

  const handleSelectEmergency = async (item: DbEmergencyPhrase) => {
    setSelected(item);
    if (authUser) {
      try {
        await translationService.createTranslation({
          userId: authUser.id,
          translationType: 'text_to_sign',
          sourceText: item.phrase,
          translatedText: `${signLanguage} Emergency Sequence`,
          sourceLanguage: spokenLanguage,
          targetLanguage: signLanguage,
          status: 'completed',
          metadata: { emergency: true, category: item.category },
        });
      } catch (err) {
        addToast({
          title: 'Emergency phrase was not saved to history',
          description: err instanceof Error ? err.message : undefined,
          variant: 'warning',
        });
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activePhraseText);
      addToast({ title: 'Copied phrase to clipboard', variant: 'success' });
    } catch {
      addToast({ title: 'Unable to copy automatically', variant: 'warning' });
    }
  };

  return (
    <AnimatePresence>
      {isEmergencyOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[20px] border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#111827] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-red-100 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                  <AlertOctagon className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="emergency-modal-title"
                    className="text-lg font-bold text-slate-900 dark:text-white"
                  >
                    Emergency Communication Mode
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    One-tap critical phrases from InsForge with voice playback and {signLanguage} sign animation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmergencyOpen(false)}
                aria-label="Close emergency mode"
                className="rounded-xl p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-2">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Quick-Access Emergency Phrases
                </p>
                {loading ? (
                  <div className="py-8 flex justify-center">
                    <LoadingSpinner label="Loading emergency phrases..." />
                  </div>
                ) : phrases.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No emergency phrases configured in the database yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {phrases.map((item) => {
                      const active = selected?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectEmergency(item)}
                          className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#DC2626] bg-red-50 dark:bg-red-950/30 ring-2 ring-[#DC2626]/20'
                              : 'border-slate-200 dark:border-slate-700 hover:border-red-300 dark:hover:border-red-800'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#DC2626]">
                            <Hand className="h-3.5 w-3.5" />
                            {item.category} · {item.sign_language}
                          </span>
                          <span className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                            {item.phrase}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Selected Large-Screen Message
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    “{activePhraseText}”
                  </p>
                  {selected?.description && (
                    <p className="mt-1 text-xs text-slate-500">{selected.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => speakPhrase(activePhraseText)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
                    >
                      <Volume2 className="h-4 w-4" />
                      Speak Aloud
                    </button>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="sb-btn-secondary text-sm py-2"
                    >
                      <Copy className="h-4 w-4" />
                      Copy Text
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <SignAnimationPlayer
                  sequence={sequence}
                  externalVideoUrl={selected?.media_url || undefined}
                  compact
                />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
