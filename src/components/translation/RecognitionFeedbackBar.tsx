import React, { useState } from 'react';
import { Check, HelpCircle, ThumbsDown } from 'lucide-react';
import { RecognitionFeedbackValue } from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { feedbackService } from '@/services/feedbackService';

interface RecognitionFeedbackBarProps {
  translationId?: string;
  label?: string;
}

export const RecognitionFeedbackBar: React.FC<RecognitionFeedbackBarProps> = ({
  translationId,
  label = 'Rate this translation output',
}) => {
  const [selected, setSelected] = useState<RecognitionFeedbackValue | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useAppStore();
  const { authUser } = useAuth();

  const handleSelect = async (val: RecognitionFeedbackValue) => {
    if (!authUser) {
      addToast({
        title: 'Sign in to submit feedback',
        description: 'Your rating can be saved once you sign in to your account.',
        variant: 'info',
      });
      return;
    }

    setSubmitting(true);
    try {
      await feedbackService.submitFeedback({
        userId: authUser.id,
        translationId: translationId || null,
        feedbackType: 'translation_rating',
        rating: val,
        message: `User rated translation output as "${val}".`,
      });
      setSelected(val);
      addToast({
        title: 'Feedback saved',
        description: `Recorded rating "${val === 'partial' ? 'Partially correct' : val}" in InsForge.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save feedback',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-4 py-2.5">
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleSelect('correct')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
            selected === 'correct'
              ? 'bg-[#16A34A] text-white'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#16A34A]'
          }`}
        >
          <Check className="h-3.5 w-3.5" />
          Correct
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleSelect('partial')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
            selected === 'partial'
              ? 'bg-amber-500 text-white'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Partially Correct
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleSelect('incorrect')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
            selected === 'incorrect'
              ? 'bg-[#DC2626] text-white'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#DC2626]'
          }`}
        >
          <ThumbsDown className="h-3.5 w-3.5" />
          Incorrect
        </button>
      </div>
    </div>
  );
};
