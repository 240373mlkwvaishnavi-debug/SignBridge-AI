import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { useAppStore } from '@/context/useAppStore';

interface AudioPlayerProps {
  text: string;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ text }) => {
  const { addToast } = useAppStore();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(1);
  const [speakingState, setSpeakingState] = useState<'idle' | 'speaking' | 'paused'>('idle');

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        const preferred = list.find((v) => v.lang.startsWith('en')) || list[0];
        setSelectedVoiceURI(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const handleSpeak = () => {
    if (!isSupported) {
      addToast({
        title: 'Voice output unavailable',
        description: 'This browser does not support SpeechSynthesis.',
        variant: 'warning',
      });
      return;
    }
    if (!text.trim()) {
      addToast({
        title: 'Nothing to speak',
        description: 'Recognize or enter text first before generating speech.',
        variant: 'info',
      });
      return;
    }

    if (speakingState === 'paused') {
      window.speechSynthesis.resume();
      setSpeakingState('speaking');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosen) utterance.voice = chosen;
    utterance.rate = rate;
    utterance.onend = () => setSpeakingState('idle');
    utterance.onerror = () => setSpeakingState('idle');

    setSpeakingState('speaking');
    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (!isSupported) return;
    window.speechSynthesis.pause();
    setSpeakingState('paused');
  };

  const handleStop = () => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setSpeakingState('idle');
  };

  if (!isSupported) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2.5">
        <VolumeX className="h-5 w-5 shrink-0" />
        <span>
          Browser Text-to-Speech (SpeechSynthesis) is unavailable in this environment. Recognized text will still appear on screen.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
          <Volume2 className="h-4 w-4 text-[#2563EB]" />
          <span>Voice Output Controls (SpeechSynthesis)</span>
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {speakingState === 'speaking'
            ? 'Speaking...'
            : speakingState === 'paused'
            ? 'Paused'
            : 'Ready'}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="tts-voice-select"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Voice Selection
          </label>
          <select
            id="tts-voice-select"
            value={selectedVoiceURI}
            onChange={(e) => setSelectedVoiceURI(e.target.value)}
            className="sb-input py-2 text-xs"
          >
            {voices.length === 0 ? (
              <option value="">Default System Voice</option>
            ) : (
              voices.slice(0, 20).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            <label htmlFor="tts-rate-range">Speech Speed</label>
            <span className="font-bold text-slate-700 dark:text-slate-200">{rate.toFixed(1)}x</span>
          </div>
          <input
            id="tts-rate-range"
            type="range"
            min="0.6"
            max="1.5"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(parseFloat(e.target.value))}
            className="w-full accent-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSpeak}
          disabled={!text.trim() || speakingState === 'speaking'}
          className="sb-btn-primary"
        >
          <Play className="h-4 w-4" />
          {speakingState === 'paused' ? 'Resume Speech' : 'Convert & Play Voice'}
        </button>
        <button
          type="button"
          onClick={handlePause}
          disabled={speakingState !== 'speaking'}
          className="sb-btn-secondary"
        >
          <Pause className="h-4 w-4" />
          Pause
        </button>
        <button
          type="button"
          onClick={handleStop}
          disabled={speakingState === 'idle'}
          className="sb-btn-secondary"
        >
          <Square className="h-4 w-4" />
          Stop
        </button>
      </div>
    </div>
  );
};
