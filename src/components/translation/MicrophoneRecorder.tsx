import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Mic, MicOff, Pause, Play, Square } from 'lucide-react';
import { SPOKEN_LANGUAGES } from '@/data/signDictionary';
import { SpokenLanguageCode } from '@/types';
import { formatDuration } from '@/utils/cn';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface MicrophoneRecorderProps {
  spokenLanguage: SpokenLanguageCode;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  onAudioRecorded?: (blob: Blob | null) => void;
}

type MicPermission = 'idle' | 'recording' | 'paused' | 'denied' | 'unsupported';

export const MicrophoneRecorder: React.FC<MicrophoneRecorderProps> = ({
  spokenLanguage,
  transcript,
  onTranscriptChange,
  onAudioRecorded,
}) => {
  const [status, setStatus] = useState<MicPermission>('idle');
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(20).fill(18));

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const SpeechRecConstructor =
    typeof window !== 'undefined'
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
      : undefined;

  const isSpeechSupported = Boolean(SpeechRecConstructor);

  useEffect(() => {
    if (status !== 'recording') return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const cleanupAudio = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevels(Array(20).fill(18));
  };

  useEffect(() => {
    return () => cleanupAudio();
  }, []);

  const startWaveform = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 20 }, (_, i) => {
          const val = data[i % data.length] || 0;
          return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
        });
        setLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      const tickFallback = () => {
        setLevels(Array.from({ length: 20 }, () => Math.floor(20 + Math.random() * 65)));
        rafRef.current = requestAnimationFrame(tickFallback);
      };
      tickFallback();
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startWaveform(stream);
      setStatus('recording');

      if (typeof MediaRecorder !== 'undefined') {
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          if (chunksRef.current.length > 0 && onAudioRecorded) {
            const blob = new Blob(chunksRef.current, {
              type: recorder.mimeType || 'audio/webm',
            });
            onAudioRecorded(blob);
          }
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }

      if (SpeechRecConstructor) {
        const Rec = SpeechRecConstructor as new () => SpeechRecognitionInstance;
        const recognition = new Rec();
        const locale =
          SPOKEN_LANGUAGES.find((l) => l.code === spokenLanguage)?.speechLocale || 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = locale;

        let finalized = transcript ? transcript.trim() + ' ' : '';
        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const textChunk = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalized += textChunk + ' ';
            } else {
              interim += textChunk;
            }
          }
          onTranscriptChange((finalized + interim).trim());
        };
        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed') {
            setStatus('denied');
            cleanupAudio();
          }
        };
        recognition.start();
        recognitionRef.current = recognition;
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatus('denied');
      } else {
        setStatus('unsupported');
      }
      cleanupAudio();
    }
  };

  const pauseRecording = () => {
    cleanupAudio();
    setStatus('paused');
  };

  const stopRecording = () => {
    cleanupAudio();
    setStatus('idle');
    setSeconds(0);
  };

  return (
    <div className="space-y-4">
      {status === 'denied' && (
        <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/80 dark:bg-red-950/30 p-4 text-xs text-red-800 dark:text-red-300 space-y-1.5">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Microphone Access Denied</span>
          </div>
          <p>
            To enable voice input: click the lock/microphone icon next to your browser address bar, set Microphone to <strong>Allow</strong>, and click Start Recording again.
          </p>
        </div>
      )}

      {!isSpeechSupported && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          Web Speech API live transcription is not supported in this browser (works best in Chrome or Edge). Audio recording still works and you can edit the recognized text below.
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === 'recording'
                  ? 'bg-[#DC2626] animate-pulse'
                  : status === 'paused'
                  ? 'bg-amber-500'
                  : 'bg-slate-400'
              }`}
            />
            {status === 'recording'
              ? 'Listening & Recording...'
              : status === 'paused'
              ? 'Recording Paused'
              : 'Microphone Ready'}
          </span>
          <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
            {formatDuration(seconds)}
          </span>
        </div>

        <div
          className="flex h-16 items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3"
          aria-hidden="true"
        >
          {levels.map((lvl, idx) => (
            <div
              key={idx}
              className="w-1.5 rounded-full bg-gradient-to-t from-[#2563EB] to-[#06B6D4] transition-all duration-100"
              style={{ height: `${status === 'recording' ? lvl : 16}%` }}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {status !== 'recording' ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] transition-colors"
            >
              {status === 'paused' ? <Play className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {status === 'paused' ? 'Resume Recording' : 'Start Recording'}
            </button>
          ) : (
            <>
              <button type="button" onClick={pauseRecording} className="sb-btn-secondary">
                <Pause className="h-4 w-4" />
                Pause
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                <Square className="h-4 w-4" />
                Stop Recording
              </button>
            </>
          )}

          {status === 'paused' && (
            <button type="button" onClick={stopRecording} className="sb-btn-secondary">
              <MicOff className="h-4 w-4" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Sample Prompts:
        </span>
        {[
          'Hello, how are you?',
          'Please help me, I need water',
          'Thank you for helping me',
        ].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => onTranscriptChange(sample)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            “{sample}”
          </button>
        ))}
      </div>
    </div>
  );
};
