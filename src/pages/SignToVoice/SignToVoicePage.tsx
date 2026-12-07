import React, { useState } from 'react';
import { Copy, Eraser, Hand } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { CameraPreview, DemoGestureDetection } from '@/components/translation/CameraPreview';
import { AudioPlayer } from '@/components/translation/AudioPlayer';
import { RecognitionFeedbackBar } from '@/components/translation/RecognitionFeedbackBar';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { translationService } from '@/services/translationService';

export const SignToVoicePage: React.FC = () => {
  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    addToast,
  } = useAppStore();
  const { authUser } = useAuth();

  const [gestureLabel, setGestureLabel] = useState('None yet');
  const [recognizedText, setRecognizedText] = useState('');
  const [lastRecordId, setLastRecordId] = useState<string | undefined>();

  const handleGesture = async (gesture: DemoGestureDetection) => {
    setGestureLabel(`${gesture.gloss} (${Math.round(gesture.confidence * 100)}%)`);
    setRecognizedText((prev) => (prev ? `${prev} ${gesture.text}` : gesture.text));

    if (authUser) {
      try {
        const saved = await translationService.createTranslation({
          userId: authUser.id,
          translationType: 'sign_to_voice',
          sourceText: `Demo Gesture: ${gesture.gloss}`,
          translatedText: gesture.text,
          sourceLanguage: signLanguage,
          targetLanguage: spokenLanguage,
          status: 'demo-simulated',
          confidenceScore: gesture.confidence,
          metadata: { demoMode: true, label: gesture.label },
        });
        setLastRecordId(saved.id);
      } catch (err) {
        addToast({
          title: 'Could not save sign-to-voice record',
          description: err instanceof Error ? err.message : undefined,
          variant: 'error',
        });
      }
    }
  };

  const handleCopy = async () => {
    if (!recognizedText) return;
    try {
      await navigator.clipboard.writeText(recognizedText);
      addToast({ title: 'Copied recognized speech text', variant: 'success' });
    } catch {
      addToast({ title: 'Clipboard permission unavailable', variant: 'warning' });
    }
  };

  return (
    <AppLayout title="Sign Language to Voice">
      <div className="space-y-4">
        <div className="sb-card p-4 flex flex-wrap items-center justify-between gap-3">
          <LanguageSelector
            signLanguage={signLanguage}
            onSignLanguageChange={setSignLanguage}
            spokenLanguage={spokenLanguage}
            onSpokenLanguageChange={setSpokenLanguage}
          />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Converts recognized gestures into spoken audio via browser SpeechSynthesis
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6">
            <CameraPreview
              signLanguage={signLanguage}
              onDemoGestureDetected={handleGesture}
            />
          </div>

          <div className="lg:col-span-6 sb-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Speech Output Console
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold text-[#8B5CF6]">
                <Hand className="h-3.5 w-3.5" />
                Gesture: {gestureLabel}
              </span>
            </div>

            <div>
              <label
                htmlFor="sign-to-voice-text"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Recognized Text for Voice Synthesis
              </label>
              <textarea
                id="sign-to-voice-text"
                rows={4}
                value={recognizedText}
                onChange={(e) => setRecognizedText(e.target.value)}
                placeholder="Trigger a demo gesture on the left or type text to test browser SpeechSynthesis..."
                className="sb-input resize-none text-base"
              />
            </div>

            <AudioPlayer text={recognizedText} />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!recognizedText}
                className="sb-btn-secondary"
              >
                <Copy className="h-4 w-4" />
                Copy Text
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecognizedText('');
                  setGestureLabel('None yet');
                  setLastRecordId(undefined);
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                disabled={!recognizedText}
                className="sb-btn-secondary"
              >
                <Eraser className="h-4 w-4" />
                Clear Conversation
              </button>
            </div>

            {recognizedText && (
              <RecognitionFeedbackBar
                translationId={lastRecordId}
                label="Was the sign-to-speech output accurate?"
              />
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
