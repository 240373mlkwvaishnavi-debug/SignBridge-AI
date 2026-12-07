import React from 'react';
import { Globe, Hand } from 'lucide-react';
import { SIGN_LANGUAGES, SPOKEN_LANGUAGES } from '@/data/signDictionary';
import { SignLanguageCode, SpokenLanguageCode } from '@/types';
import { cn } from '@/utils/cn';

interface LanguageSelectorProps {
  signLanguage: SignLanguageCode;
  onSignLanguageChange: (lang: SignLanguageCode) => void;
  spokenLanguage?: SpokenLanguageCode;
  onSpokenLanguageChange?: (lang: SpokenLanguageCode) => void;
  showGrammarHint?: boolean;
  compact?: boolean;
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  signLanguage,
  onSignLanguageChange,
  spokenLanguage,
  onSpokenLanguageChange,
  showGrammarHint = false,
  compact = false,
  className,
}) => {
  const activeMeta = SIGN_LANGUAGES.find((l) => l.code === signLanguage);

  return (
    <div className={cn('space-y-2', className)}>
      <div className={cn('flex flex-wrap items-center gap-2.5', compact && 'gap-2')}>
        <div className="flex items-center gap-2">
          <label
            htmlFor="sign-language-select"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            <Hand className="h-3.5 w-3.5 text-[#2563EB]" />
            {!compact && <span>Sign Language</span>}
          </label>
          <select
            id="sign-language-select"
            aria-label="Select sign language"
            value={signLanguage}
            onChange={(e) => onSignLanguageChange(e.target.value as SignLanguageCode)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            {SIGN_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {compact ? `${lang.code} (${lang.region})` : lang.name}
              </option>
            ))}
          </select>
        </div>

        {spokenLanguage && onSpokenLanguageChange && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="spoken-language-select"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              <Globe className="h-3.5 w-3.5 text-[#06B6D4]" />
              {!compact && <span>Speech/Text</span>}
            </label>
            <select
              id="spoken-language-select"
              aria-label="Select speech or text language"
              value={spokenLanguage}
              onChange={(e) => onSpokenLanguageChange(e.target.value as SpokenLanguageCode)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            >
              {SPOKEN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showGrammarHint && activeMeta && (
        <div className="rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-[#2563EB] dark:text-blue-400">
            <span>{activeMeta.name}</span>
            <span className="rounded-full bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] border border-blue-200 dark:border-blue-800">
              {activeMeta.alphabetType}
            </span>
          </div>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{activeMeta.grammarNotes}</p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {activeMeta.sampleGlossOrder}
          </p>
        </div>
      )}
    </div>
  );
};
