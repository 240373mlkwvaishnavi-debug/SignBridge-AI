import React, { useState } from 'react';
import { Eraser, Languages, Sparkles } from 'lucide-react';
import { SMART_CONTEXT_SUGGESTIONS } from '@/data/mockData';
import { SignLanguageCode, SpokenLanguageCode } from '@/types';
import { LanguageSelector } from '@/components/common/LanguageSelector';

interface TextInputPanelProps {
  text: string;
  onTextChange: (value: string) => void;
  onTranslate: () => void;
  onClear: () => void;
  signLanguage: SignLanguageCode;
  onSignLanguageChange: (lang: SignLanguageCode) => void;
  spokenLanguage: SpokenLanguageCode;
  onSpokenLanguageChange: (lang: SpokenLanguageCode) => void;
  isTranslating?: boolean;
  maxLength?: number;
}

const EXAMPLE_SENTENCES = [
  'Hello, how are you?',
  'Please help me, I need water',
  'What is your name?',
  'Thank you, good morning',
  'I need a doctor',
];

export const TextInputPanel: React.FC<TextInputPanelProps> = ({
  text,
  onTextChange,
  onTranslate,
  onClear,
  signLanguage,
  onSignLanguageChange,
  spokenLanguage,
  onSpokenLanguageChange,
  isTranslating = false,
  maxLength = 300,
}) => {
  const [contextKey, setContextKey] =
    useState<keyof typeof SMART_CONTEXT_SUGGESTIONS>('Healthcare');

  return (
    <div className="sb-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Text Input
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Convert written phrases into structured {signLanguage} sign sequences
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {text.length}/{maxLength} chars
        </span>
      </div>

      <LanguageSelector
        signLanguage={signLanguage}
        onSignLanguageChange={onSignLanguageChange}
        spokenLanguage={spokenLanguage}
        onSpokenLanguageChange={onSpokenLanguageChange}
        showGrammarHint
      />

      <div>
        <label htmlFor="text-to-sign-input" className="sr-only">
          Text to translate into sign language
        </label>
        <textarea
          id="text-to-sign-input"
          rows={5}
          maxLength={maxLength}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Type something you want to translate..."
          className="sb-input resize-none text-base leading-relaxed"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onClear}
          disabled={!text}
          className="sb-btn-secondary"
        >
          <Eraser className="h-4 w-4" />
          Clear
        </button>

        <button
          type="button"
          onClick={onTranslate}
          disabled={!text.trim() || isTranslating}
          className="sb-btn-primary px-6"
        >
          <Languages className="h-4 w-4" />
          {isTranslating ? 'Translating...' : `Translate to ${signLanguage}`}
        </button>
      </div>

      {/* Example Sentences */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Example Sentences
        </p>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_SENTENCES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => onTextChange(sample)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* Smart Phrase Suggestions by Context */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Phrase Suggestions
          </span>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(SMART_CONTEXT_SUGGESTIONS) as Array<keyof typeof SMART_CONTEXT_SUGGESTIONS>).map(
              (ctx) => (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => setContextKey(ctx)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    contextKey === ctx
                      ? 'bg-[#8B5CF6] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ctx}
                </button>
              )
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {SMART_CONTEXT_SUGGESTIONS[contextKey].map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => onTextChange(phrase)}
              className="rounded-xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20 px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#8B5CF6] transition-colors"
            >
              “{phrase}”
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
