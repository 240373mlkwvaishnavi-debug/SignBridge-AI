import React, { useState } from 'react';
import {
  Download,
  Eraser,
  Languages,
  PlayCircle,
  Radio,
  StopCircle,
  Volume2,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { MicrophoneRecorder } from '@/components/translation/MicrophoneRecorder';
import { SignAnimationPlayer } from '@/components/translation/SignAnimationPlayer';
import { CameraPreview, DemoGestureDetection } from '@/components/translation/CameraPreview';
import { buildSignSequence } from '@/data/signDictionary';
import { SignSequenceItem } from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { translationService } from '@/services/translationService';

interface TranscriptTurn {
  id: string;
  speaker: 'Speaker (Voice/Text)' | 'Signer (Gesture)';
  message: string;
  meta: string;
  time: string;
}

export const LiveTranslatorPage: React.FC = () => {
  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    addToast,
  } = useAppStore();
  const { authUser } = useAuth();

  const [sessionActive, setSessionActive] = useState(false);
  const [speakerText, setSpeakerText] = useState('');
  const [signSequence, setSignSequence] = useState<SignSequenceItem[]>([]);
  const [signerText, setSignerText] = useState('');
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);

  const pushTurn = (
    speaker: TranscriptTurn['speaker'],
    message: string,
    meta: string
  ) => {
    setTranscript((prev) => [
      ...prev,
      {
        id: `turn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        speaker,
        message,
        meta,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleToggleSession = async () => {
    if (!sessionActive) {
      setSessionActive(true);
      addToast({
        title: 'Live Two-Way Session Started',
        description: `Active channel: ${signLanguage} ↔ Spoken ${spokenLanguage.toUpperCase()}`,
        variant: 'success',
      });
    } else {
      setSessionActive(false);
      if (authUser && transcript.length > 0) {
        try {
          await translationService.createTranslation({
            userId: authUser.id,
            translationType: 'text_to_sign',
            sourceText: `Live Two-Way Session (${transcript.length} turns)`,
            translatedText: transcript.map((t) => `${t.speaker}: ${t.message}`).join(' | '),
            sourceLanguage: spokenLanguage,
            targetLanguage: signLanguage,
            status: 'completed',
            metadata: { liveSession: true, turnsCount: transcript.length },
          });
          addToast({ title: 'Live session transcript saved to InsForge', variant: 'success' });
        } catch {
          addToast({ title: 'Live session ended', variant: 'info' });
        }
      } else {
        addToast({ title: 'Live session ended', variant: 'info' });
      }
    }
  };

  const handleConvertToSign = async () => {
    const clean = speakerText.trim();
    if (!clean) return;
    const seq = buildSignSequence(clean, signLanguage);
    setSignSequence(seq);
    pushTurn(
      'Speaker (Voice/Text)',
      clean,
      `${signLanguage} Gloss: ${seq.map((s) => s.gloss).join(' ')}`
    );
    setSpeakerText('');

    if (authUser) {
      await translationService
        .createTranslation({
          userId: authUser.id,
          translationType: 'text_to_sign',
          sourceText: clean,
          translatedText: seq.map((s) => s.gloss).join(' · '),
          sourceLanguage: spokenLanguage,
          targetLanguage: signLanguage,
          status: 'completed',
          metadata: { liveTwoWay: true },
        })
        .catch(() => undefined);
    }
  };

  const handleSignerGesture = async (gesture: DemoGestureDetection) => {
    setSignerText(gesture.text);
    pushTurn(
      'Signer (Gesture)',
      gesture.text,
      `Demo Gesture ${gesture.gloss} (${Math.round(gesture.confidence * 100)}%)`
    );

    if (authUser) {
      await translationService
        .createTranslation({
          userId: authUser.id,
          translationType: 'sign_to_text',
          sourceText: `Demo Gesture: ${gesture.gloss}`,
          translatedText: gesture.text,
          sourceLanguage: signLanguage,
          targetLanguage: spokenLanguage,
          status: 'demo-simulated',
          confidenceScore: gesture.confidence,
          metadata: { liveTwoWay: true, demoMode: true },
        })
        .catch(() => undefined);
    }
  };

  const handleSpeakSignerText = () => {
    if (!signerText.trim()) return;
    if (!('speechSynthesis' in window)) {
      addToast({ title: 'SpeechSynthesis unavailable in this browser', variant: 'warning' });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(signerText);
    window.speechSynthesis.speak(utter);
  };

  const handleDownloadTranscript = () => {
    if (transcript.length === 0) {
      addToast({ title: 'Transcript is empty', variant: 'info' });
      return;
    }
    const text = [
      `SignBridge AI — Live Two-Way Conversation Transcript`,
      `Sign Language: ${signLanguage}`,
      `Date: ${new Date().toLocaleString()}`,
      '----------------------------------------',
      ...transcript.map((t) => `[${t.time}] ${t.speaker}: ${t.message} (${t.meta})`),
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signbridge-live-transcript-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Transcript downloaded', variant: 'success' });
  };

  return (
    <AppLayout title="Live Two-Way Translator">
      <div className="space-y-5">
        <div className="sb-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                sessionActive
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${sessionActive ? 'animate-pulse' : ''}`} />
              {sessionActive ? 'Live Session Active' : 'Session Standby'}
            </span>

            <LanguageSelector
              signLanguage={signLanguage}
              onSignLanguageChange={setSignLanguage}
              spokenLanguage={spokenLanguage}
              onSpokenLanguageChange={setSpokenLanguage}
              compact
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSession}
              className={
                sessionActive
                  ? 'inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700'
                  : 'sb-btn-primary'
              }
            >
              {sessionActive ? (
                <>
                  <StopCircle className="h-4 w-4" />
                  End Session
                </>
              ) : (
                <>
                  <PlayCircle className="h-4 w-4" />
                  Start Session
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2 items-start">
          <section className="sb-card p-5 space-y-4 border-t-4 border-t-[#2563EB]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                Section A · Hearing / Typing Participant
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Speak or Type → {signLanguage} Signs
              </h2>
            </div>

            <MicrophoneRecorder
              spokenLanguage={spokenLanguage}
              transcript={speakerText}
              onTranscriptChange={setSpeakerText}
            />

            <div className="space-y-2">
              <label htmlFor="live-speaker-input" className="sr-only">
                Type or edit spoken message
              </label>
              <textarea
                id="live-speaker-input"
                rows={3}
                value={speakerText}
                onChange={(e) => setSpeakerText(e.target.value)}
                placeholder="Type or speak a message to display in sign language..."
                className="sb-input resize-none"
              />
              <button
                type="button"
                onClick={handleConvertToSign}
                disabled={!speakerText.trim()}
                className="sb-btn-primary w-full"
              >
                <Languages className="h-4 w-4" />
                Convert to {signLanguage} & Send to Conversation
              </button>
            </div>

            <SignAnimationPlayer sequence={signSequence} compact />
          </section>

          <section className="sb-card p-5 space-y-4 border-t-4 border-t-[#06B6D4]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#06B6D4]">
                Section B · Signing Participant
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {signLanguage} Camera → Text & Voice Playback
              </h2>
            </div>

            <CameraPreview
              signLanguage={signLanguage}
              onDemoGestureDetected={handleSignerGesture}
              compact
            />

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Latest Recognized Sign Output
                </span>
                <button
                  type="button"
                  onClick={handleSpeakSignerText}
                  disabled={!signerText}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-600 disabled:opacity-40"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Speak Aloud
                </button>
              </div>
              <p className="text-base font-bold text-slate-900 dark:text-white min-h-[28px]">
                {signerText || 'Waiting for sign input or Demo Mode sample...'}
              </p>
            </div>
          </section>
        </div>

        <section className="sb-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Shared Conversation Transcript
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unified chronological log of both participants
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTranscript}
                className="sb-btn-secondary text-xs py-2"
              >
                <Download className="h-3.5 w-3.5" />
                Download Transcript
              </button>
              <button
                type="button"
                onClick={() => setTranscript([])}
                disabled={transcript.length === 0}
                className="sb-btn-secondary text-xs py-2"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear Conversation
              </button>
            </div>
          </div>

          {transcript.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-400">
              No messages yet. Convert a message in Section A or trigger a gesture in Section B to start the conversation log.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {transcript.map((turn) => {
                const isSpeaker = turn.speaker.startsWith('Speaker');
                return (
                  <div
                    key={turn.id}
                    className={`rounded-2xl border p-3.5 ${
                      isSpeaker
                        ? 'border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20'
                        : 'border-cyan-100 dark:border-cyan-900/40 bg-cyan-50/50 dark:bg-cyan-950/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-bold ${isSpeaker ? 'text-[#2563EB]' : 'text-[#0891B2]'}`}
                      >
                        {turn.speaker}
                      </span>
                      <span className="text-slate-400">{turn.time}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                      {turn.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {turn.meta}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
};
