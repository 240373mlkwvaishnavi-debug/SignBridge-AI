import React from 'react';
import { ArrowRight, Star, Trash2 } from 'lucide-react';
import { DbTranslation } from '@/types';
import { formatDateTime } from '@/utils/cn';

interface TranslationCardProps {
  record: DbTranslation;
  isFavorite?: boolean;
  onToggleFavorite?: (translationId: string) => void;
  onDelete?: (id: string) => void;
  onReuse?: (record: DbTranslation) => void;
}

const TYPE_LABELS: Record<DbTranslation['translation_type'], string> = {
  text_to_sign: 'Text → Sign',
  voice_to_sign: 'Voice → Sign',
  sign_to_text: 'Sign → Text',
  sign_to_voice: 'Sign → Voice',
};

export const TranslationCard: React.FC<TranslationCardProps> = ({
  record,
  isFavorite = false,
  onToggleFavorite,
  onDelete,
  onReuse,
}) => {
  return (
    <div className="sb-card p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#2563EB]/10 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
            {TYPE_LABELS[record.translation_type]}
          </span>
          <span className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {record.target_language}
          </span>
          {record.status === 'demo-simulated' && (
            <span className="rounded-lg bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              Demo Sample
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">{formatDateTime(record.created_at)}</span>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
          {record.source_text}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
          Output: {record.translated_text}
        </p>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(record.id)}
              aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                isFavorite
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
              {isFavorite ? 'Saved' : 'Save'}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(record.id)}
              aria-label="Delete record"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {onReuse && (
          <button
            type="button"
            onClick={() => onReuse(record)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Open
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
