import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { TextInputPanel } from '@/components/translation/TextInputPanel';
import { SignOutputPanel } from '@/components/translation/SignOutputPanel';
import { translationService } from '@/services/api';
import { favoritesService } from '@/services/favoritesService';
import { SignSequenceItem } from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';

export const TextToSignPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialPhrase = searchParams.get('phrase') || '';

  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    addToast,
  } = useAppStore();
  const { authUser } = useAuth();

  const [text, setText] = useState(initialPhrase);
  const [sequence, setSequence] = useState<SignSequenceItem[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [lastRecordId, setLastRecordId] = useState<string | undefined>();

  const runTranslate = async (input: string) => {
    const clean = input.trim();
    if (!clean) {
      addToast({ title: 'Enter text to translate', variant: 'warning' });
      return;
    }

    setIsTranslating(true);
    try {
      const res = await translationService.translateTextToSign({
        text: clean,
        signLanguage,
        spokenLanguage,
      });
      setSequence(res.sequence);

      if (authUser) {
        const saved = await translationService.createTranslation({
          userId: authUser.id,
          translationType: 'text_to_sign',
          sourceText: clean,
          translatedText: `${res.glossSummary} (${signLanguage} · ${res.sequence.length} signs)`,
          sourceLanguage: spokenLanguage,
          targetLanguage: signLanguage,
          status: 'completed',
          metadata: { glosses: res.sequence.map((s) => s.gloss) },
        });
        setLastRecordId(saved.id);
      } else {
        setLastRecordId(undefined);
      }
    } catch (err) {
      addToast({
        title: 'Translation save failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setIsTranslating(false);
    }
  };

  useEffect(() => {
    if (initialPhrase) {
      setText(initialPhrase);
      void runTranslate(initialPhrase);
    }
  }, [initialPhrase]);

  const handleSave = async () => {
    if (!authUser) {
      addToast({
        title: 'Sign in required',
        description: 'Sign in to save translations to your InsForge favorites.',
        variant: 'info',
      });
      return;
    }
    if (!lastRecordId) {
      addToast({ title: 'Translate a phrase first before saving', variant: 'info' });
      return;
    }
    try {
      await favoritesService.addFavorite(authUser.id, lastRecordId);
      addToast({
        title: 'Saved to Favorites',
        description: 'Persisted in your InsForge favorites.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save favorite',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDownload = () => {
    if (sequence.length === 0) return;
    const content = [
      `SignBridge AI — ${signLanguage} Sign Sequence`,
      `Input Text: ${text}`,
      `Generated Glosses: ${sequence.map((s) => s.gloss).join(' -> ')}`,
      '',
      ...sequence.map(
        (s, idx) =>
          `${idx + 1}. ${s.gloss} ("${s.word}")\n   Handshape: ${s.handshape}\n   Motion: ${s.motionDescription}`
      ),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signbridge-${signLanguage.toLowerCase()}-sequence.txt`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Downloaded sign sequence summary', variant: 'success' });
  };

  return (
    <AppLayout title="Text to Sign Language">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Two-column translation workspace converting text into structured {signLanguage} animations.
            {!authUser && ' Sign in to persist translations to your account history.'}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <TextInputPanel
            text={text}
            onTextChange={setText}
            onTranslate={() => runTranslate(text)}
            onClear={() => {
              setText('');
              setSequence([]);
              setLastRecordId(undefined);
            }}
            signLanguage={signLanguage}
            onSignLanguageChange={setSignLanguage}
            spokenLanguage={spokenLanguage}
            onSpokenLanguageChange={setSpokenLanguage}
            isTranslating={isTranslating}
          />

          <SignOutputPanel
            sequence={sequence}
            isLoading={isTranslating}
            lastTranslationId={lastRecordId}
            onSaveTranslation={handleSave}
            onDownloadSummary={handleDownload}
          />
        </div>
      </div>
    </AppLayout>
  );
};
