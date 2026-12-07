import React, { useState } from 'react';
import { Bookmark, Copy, Eraser, Hand } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { CameraPreview } from '@/components/translation/CameraPreview';
import { RecognitionFeedbackBar } from '@/components/translation/RecognitionFeedbackBar';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { translationService } from '@/services/translationService';
import { favoritesService } from '@/services/favoritesService';
import { ISLRecognitionResult } from '@/services/islInferenceService';

interface SessionRecognitionItem {
  id: string;
  prediction: string;
  confidence: number;
  time: string;
}

export const SignToTextPage: React.FC = () => {
  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    addToast,
  } = useAppStore();
  const { authUser } = useAuth();

  const [currentLabel, setCurrentLabel] = useState('Awaiting Sign');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [sessionLog, setSessionLog] = useState<SessionRecognitionItem[]>([]);
  const [lastRecordId, setLastRecordId] = useState<string | undefined>();

  const handleRecognition = async (result: ISLRecognitionResult) => {
    const prediction = result.prediction.trim();
    const recognizedAt = new Date();
    setCurrentLabel(prediction);
    setLiveTranscript((prev) => (prev ? `${prev} ${prediction}` : prediction));
    const entry: SessionRecognitionItem = {
      id: `rec-${recognizedAt.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      prediction,
      confidence: Math.round(result.confidence * 100),
      time: recognizedAt.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
    setSessionLog((prev) => [entry, ...prev]);

    if (!authUser) {
      setLastRecordId(undefined);
      return;
    }

    try {
      const saved = await translationService.createTranslation({
        userId: authUser.id,
        translationType: 'sign_to_text',
        sourceText: 'Camera sign recognition',
        translatedText: prediction,
        sourceLanguage: 'ISL',
        targetLanguage: spokenLanguage,
        status: 'completed',
        confidenceScore: result.confidence,
        metadata: {
          inferenceProvider: 'huggingface-space',
          endpoint: '/predict_frames',
          frameCount: 16,
          recognizedAt: recognizedAt.toISOString(),
        },
      });
      setLastRecordId(saved.id);
    } catch (err) {
      setLastRecordId(undefined);
      addToast({
        title: 'Prediction recognized, but history could not be saved',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleCopy = async () => {
    if (!liveTranscript) return;
    try {
      await navigator.clipboard.writeText(liveTranscript);
      addToast({ title: 'Copied recognized text', variant: 'success' });
    } catch {
      addToast({ title: 'Copy unavailable in this browser', variant: 'warning' });
    }
  };

  const handleSave = async () => {
    if (!authUser) {
      addToast({ title: 'Sign in to save translations to favorites', variant: 'info' });
      return;
    }
    if (!lastRecordId) {
      addToast({
        title: 'No recognized text to save',
        description: 'Recognize an ISL sign first to save it to favorites.',
        variant: 'info',
      });
      return;
    }
    try {
      await favoritesService.addFavorite(authUser.id, lastRecordId);
      addToast({ title: 'Saved recognition to favorites', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to save favorite',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  return (
    <AppLayout title="Sign Language to Text">
      <div className="space-y-4">
        <div className="sb-card p-4 flex flex-wrap items-center justify-between gap-3">
          <LanguageSelector
            signLanguage={signLanguage}
            onSignLanguageChange={setSignLanguage}
            spokenLanguage={spokenLanguage}
            onSpokenLanguageChange={setSpokenLanguage}
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Each capture returns one ISL word-class prediction, not a sentence. Low-confidence candidates are not added to history.
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7">
            <CameraPreview
              signLanguage={signLanguage}
              onRecognized={handleRecognition}
            />
          </div>

          <div className="lg:col-span-5 sb-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recognition Output
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                <Hand className="h-3.5 w-3.5" />
                {currentLabel}
              </span>
            </div>

            <div>
              <label
                htmlFor="sign-to-text-output"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Live Transcription Area
              </label>
              <textarea
                id="sign-to-text-output"
                rows={5}
                value={liveTranscript}
                onChange={(e) => setLiveTranscript(e.target.value)}
                placeholder="Recognized ISL words will appear here after camera inference..."
                className="sb-input resize-none text-base"
              />
            </div>

            {!authUser && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in to save genuine model predictions to translation history.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!liveTranscript}
                className="sb-btn-primary"
              >
                <Copy className="h-4 w-4" />
                Copy Text
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!liveTranscript}
                className="sb-btn-secondary"
              >
                <Bookmark className="h-4 w-4" />
                Save Translation
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveTranscript('');
                  setCurrentLabel('Awaiting Sign');
                  setLastRecordId(undefined);
                }}
                disabled={!liveTranscript}
                className="sb-btn-secondary"
              >
                <Eraser className="h-4 w-4" />
                Clear
              </button>
            </div>

            {liveTranscript && (
              <RecognitionFeedbackBar
                translationId={lastRecordId}
                label="Recognition accuracy feedback"
              />
            )}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Recognition Session Log
              </p>
              {sessionLog.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No model predictions yet in this session.
                </p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {sessionLog.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-[#2563EB]">{item.prediction}</span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {item.confidence}% · {item.time}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
