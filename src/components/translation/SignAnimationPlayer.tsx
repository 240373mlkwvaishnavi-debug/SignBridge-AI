import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Hand,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { AvatarPose, SignSequenceItem } from '@/types';
import { EmptyState } from '@/components/common/EmptyState';

interface SignAnimationPlayerProps {
  sequence: SignSequenceItem[];
  onSaveTranslation?: () => void;
  onDownloadSummary?: () => void;
  compact?: boolean;
  /** Optional future adapter slot for external 3D GLTF / MP4 sign video URL */
  externalVideoUrl?: string;
}

const DEFAULT_POSE: AvatarPose = {
  leftArmAngle: 18,
  rightArmAngle: -18,
  leftForearmAngle: 12,
  rightForearmAngle: -12,
  leftHandShape: 'flat',
  rightHandShape: 'flat',
  motion: 'static',
  expression: 'neutral',
};

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5];

export const SignAnimationPlayer: React.FC<SignAnimationPlayerProps> = ({
  sequence,
  onSaveTranslation,
  onDownloadSummary,
  compact = false,
  externalVideoUrl,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCurrentIndex(0);
    setIsPlaying(sequence.length > 0);
  }, [sequence]);

  useEffect(() => {
    if (!isPlaying || sequence.length === 0) return;

    const currentItem = sequence[currentIndex];
    const delay = Math.max(450, (currentItem?.durationMs || 1400) / speed);

    const timer = window.setTimeout(() => {
      if (currentIndex < sequence.length - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isPlaying, currentIndex, sequence, speed]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  if (sequence.length === 0) {
    return (
      <EmptyState
        icon={Hand}
        title="Sign avatar ready for translation"
        description="Enter a phrase or speak into the microphone to preview the structured sign sequence, gloss breakdown, and animated avatar."
        className="h-full min-h-[360px]"
      />
    );
  }

  const activeSign = sequence[Math.min(currentIndex, sequence.length - 1)];
  const pose = activeSign?.pose || DEFAULT_POSE;
  const progressPct = Math.round(((currentIndex + 1) / sequence.length) * 100);

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsPlaying(true);
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setCurrentIndex((prev) => Math.min(sequence.length - 1, prev + 1));
  };

  const motionOffset =
    !isPlaying || pose.motion === 'static'
      ? 0
      : pose.motion === 'wave'
      ? [0, -14, 14, -10, 0]
      : pose.motion === 'nod' || pose.motion === 'tap'
      ? [0, 10, -4, 10, 0]
      : pose.motion === 'raise'
      ? [0, -18, 0]
      : [0, -8, 8, 0];

  return (
    <div
      ref={containerRef}
      className="flex flex-col rounded-[18px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
    >
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 px-4 py-3 bg-slate-50/70 dark:bg-slate-900/60">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
            <Sparkles className="h-3.5 w-3.5" />
            {activeSign.language} Avatar Preview
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sign {currentIndex + 1} of {sequence.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onSaveTranslation && (
            <button
              type="button"
              onClick={onSaveTranslation}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Save
            </button>
          )}
          {onDownloadSummary && (
            <button
              type="button"
              onClick={onDownloadSummary}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Avatar Stage (supports future MP4/GLTF 3D avatar slot) */}
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-b from-slate-50 via-blue-50/35 to-cyan-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 px-4 ${
          compact ? 'py-5 min-h-[240px]' : 'py-7 min-h-[300px]'
        }`}
      >
        {externalVideoUrl ? (
          <video
            src={externalVideoUrl}
            controls
            className="max-h-64 rounded-xl object-contain"
          />
        ) : (
          <div className="relative flex flex-col items-center">
            {/* Subtle signing space ring */}
            <div className="absolute inset-0 -m-4 rounded-full border border-dashed border-[#2563EB]/20 pointer-events-none" />

            <svg
              viewBox="0 0 260 220"
              className={compact ? 'h-48 w-56' : 'h-56 w-64'}
              role="img"
              aria-label={`Animated avatar demonstrating ${activeSign.gloss} in ${activeSign.language}`}
            >
              <defs>
                <linearGradient id="avatarBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
                <linearGradient id="avatarSkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="100%" stopColor="#FCD34D" />
                </linearGradient>
              </defs>

              {/* Torso */}
              <path
                d="M84 128 C84 106 102 96 130 96 C158 96 176 106 176 128 L184 205 L76 205 Z"
                fill="url(#avatarBodyGrad)"
                opacity="0.92"
              />
              {/* Neck & Head */}
              <rect x="120" y="78" width="20" height="22" rx="8" fill="#FCD34D" />
              <circle cx="130" cy="54" r="28" fill="url(#avatarSkinGrad)" stroke="#0F172A" strokeOpacity="0.12" strokeWidth="2" />
              {/* Hair cap */}
              <path d="M102 48 C103 28 157 28 158 48 C148 39 112 39 102 48 Z" fill="#1E293B" />
              {/* Eyes + Expression */}
              <circle cx="120" cy="52" r="2.6" fill="#0F172A" />
              <circle cx="140" cy="52" r="2.6" fill="#0F172A" />
              {pose.expression === 'question' && (
                <>
                  <path d="M114 44 Q120 40 125 45" stroke="#0F172A" strokeWidth="2" fill="none" />
                  <path d="M135 45 Q140 40 146 44" stroke="#0F172A" strokeWidth="2" fill="none" />
                </>
              )}
              {pose.expression === 'warm' ? (
                <path d="M121 63 Q130 70 139 63" stroke="#0F172A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              ) : pose.expression === 'urgent' ? (
                <ellipse cx="130" cy="65" rx="5" ry="3.5" fill="#0F172A" />
              ) : (
                <path d="M122 64 Q130 67 138 64" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
              )}

              {/* Left Arm */}
              <motion.g
                style={{ originX: '88px', originY: '118px' }}
                animate={{
                  rotate: isPlaying
                    ? [pose.leftArmAngle, pose.leftArmAngle + (Array.isArray(motionOffset) ? motionOffset[1] / 2 : 0), pose.leftArmAngle]
                    : pose.leftArmAngle,
                }}
                transition={{ duration: 0.9 / speed, repeat: isPlaying ? Infinity : 0, ease: 'easeInOut' }}
              >
                <line x1="88" y1="118" x2="54" y2="150" stroke="#1D4ED8" strokeWidth="14" strokeLinecap="round" />
                <g transform={`translate(54,150) rotate(${pose.leftForearmAngle})`}>
                  <line x1="0" y1="0" x2="18" y2="-28" stroke="#2563EB" strokeWidth="12" strokeLinecap="round" />
                  <circle cx="20" cy="-32" r="9" fill="#FDE68A" stroke="#0F172A" strokeWidth="1.5" strokeOpacity="0.2" />
                </g>
              </motion.g>

              {/* Right Arm (Primary active signing hand) */}
              <motion.g
                style={{ originX: '172px', originY: '118px' }}
                animate={{
                  rotate: isPlaying && Array.isArray(motionOffset)
                    ? motionOffset.map((m) => pose.rightArmAngle + m)
                    : pose.rightArmAngle,
                }}
                transition={{ duration: 0.9 / speed, repeat: isPlaying ? Infinity : 0, ease: 'easeInOut' }}
              >
                <line x1="172" y1="118" x2="206" y2="148" stroke="#0891B2" strokeWidth="14" strokeLinecap="round" />
                <g transform={`translate(206,148) rotate(${pose.rightForearmAngle})`}>
                  <line x1="0" y1="0" x2="-16" y2="-32" stroke="#06B6D4" strokeWidth="12" strokeLinecap="round" />
                  <circle cx="-18" cy="-37" r="10" fill="#FDE68A" stroke="#2563EB" strokeWidth="2" />
                  {pose.rightHandShape === 'point' && (
                    <line x1="-18" y1="-44" x2="-18" y2="-60" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
                  )}
                  {(pose.rightHandShape === 'open' || pose.rightHandShape === 'wave') && (
                    <>
                      <line x1="-24" y1="-44" x2="-28" y2="-56" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
                      <line x1="-18" y1="-45" x2="-18" y2="-58" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
                      <line x1="-12" y1="-44" x2="-8" y2="-56" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
                    </>
                  )}
                </g>
              </motion.g>
            </svg>

            {/* Current Gloss Pill */}
            <div className="mt-2 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-1.5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  {activeSign.gloss}
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  “{activeSign.word}”
                </span>
              </div>
              <p className="mt-2 max-w-md text-xs text-slate-600 dark:text-slate-400">
                <strong className="text-slate-800 dark:text-slate-200">Handshape:</strong>{' '}
                {activeSign.handshape} ·{' '}
                <strong className="text-slate-800 dark:text-slate-200">Motion:</strong>{' '}
                {activeSign.motionDescription}
              </p>
              {activeSign.nonManualMarker && (
                <p className="mt-0.5 text-[11px] font-medium text-[#8B5CF6]">
                  Non-manual cue: {activeSign.nonManualMarker}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sentence Progress & Word Sequence Chips */}
      <div className="border-t border-slate-100 dark:border-slate-800 px-4 py-3 space-y-3">
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            <span>Sentence Progress</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {sequence.map((item, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentIndex(idx);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {item.gloss}
              </button>
            );
          })}
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex === 0}
              aria-label="Previous sign"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {isPlaying ? (
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (currentIndex >= sequence.length - 1) setCurrentIndex(0);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Play className="h-3.5 w-3.5" />
                Play
              </button>
            )}

            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart sign sequence"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex >= sequence.length - 1}
              aria-label="Next sign"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Speed selector */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-900">
            <span className="px-2 text-[11px] font-semibold text-slate-500">Speed</span>
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSpeed(opt)}
                className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                  speed === opt
                    ? 'bg-white dark:bg-slate-800 text-[#2563EB] shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
