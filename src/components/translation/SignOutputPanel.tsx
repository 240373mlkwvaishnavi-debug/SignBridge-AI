import React from 'react';
import { Layers } from 'lucide-react';
import { SignSequenceItem } from '@/types';
import { SignAnimationPlayer } from './SignAnimationPlayer';
import { RecognitionFeedbackBar } from './RecognitionFeedbackBar';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

interface SignOutputPanelProps {
  sequence: SignSequenceItem[];
  isLoading?: boolean;
  lastTranslationId?: string;
  onSaveTranslation?: () => void;
  onDownloadSummary?: () => void;
}

export const SignOutputPanel: React.FC<SignOutputPanelProps> = ({
  sequence,
  isLoading = false,
  lastTranslationId,
  onSaveTranslation,
  onDownloadSummary,
}) => {
  return (
    <div className="sb-card p-5 space-y-4 flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Sign Output Stage
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Modular avatar stage ready for 3D GLTF or recorded sign video assets
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <Layers className="h-3 w-3 text-[#8B5CF6]" />
          Avatar Ready
        </span>
      </div>

      {isLoading ? (
        <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <LoadingSpinner label="Building sign gloss sequence..." size="lg" />
        </div>
      ) : (
        <SignAnimationPlayer
          sequence={sequence}
          onSaveTranslation={onSaveTranslation}
          onDownloadSummary={onDownloadSummary}
        />
      )}

      {sequence.length > 0 && !isLoading && (
        <RecognitionFeedbackBar
          translationId={lastTranslationId}
          label="Was this sign sequence helpful?"
        />
      )}
    </div>
  );
};
