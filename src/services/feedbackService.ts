import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import { DbFeedback, RecognitionFeedbackValue } from '@/types';

export const feedbackService = {
  async submitFeedback(params: {
    userId: string;
    translationId?: string | null;
    feedbackType: DbFeedback['feedback_type'];
    message: string;
    rating?: RecognitionFeedbackValue | null;
  }): Promise<DbFeedback> {
    const { data, error } = await insforge.database
      .from('feedback')
      .insert([
        {
          user_id: params.userId,
          translation_id: params.translationId ?? null,
          feedback_type: params.feedbackType,
          message: params.message,
          rating: params.rating ?? null,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to submit feedback.'));
    return data as DbFeedback;
  },

  async fetchMyFeedback(limit = 30): Promise<DbFeedback[]> {
    const { data, error } = await insforge.database
      .from('feedback')
      .select('id, user_id, translation_id, feedback_type, message, rating, status, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to fetch feedback.'));
    return (data as DbFeedback[]) || [];
  },
};
