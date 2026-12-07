import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import {
  DbEmergencyPhrase,
  DbLearningCategory,
  DbLearningProgress,
  DbLearningSign,
} from '@/types';

export const learningService = {
  async fetchCategories(): Promise<DbLearningCategory[]> {
    const { data, error } = await insforge.database
      .from('learning_categories')
      .select('id, name, description, sign_language, thumbnail_url, thumbnail_key, created_at')
      .order('name', { ascending: true })
      .limit(100);

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to fetch learning categories.'));
    }
    return (data as DbLearningCategory[]) || [];
  },

  async fetchSigns(params?: {
    categoryId?: string;
    signLanguage?: string;
    search?: string;
  }): Promise<DbLearningSign[]> {
    let query = insforge.database
      .from('learning_signs')
      .select(
        'id, category_id, sign_name, meaning, description, handshape, usage_example, sign_language, image_url, image_key, video_url, video_key, difficulty, is_sample, created_at, updated_at, learning_categories(name)'
      );

    if (params?.categoryId) {
      query = query.eq('category_id', params.categoryId);
    }
    if (params?.signLanguage && params.signLanguage !== 'All') {
      query = query.eq('sign_language', params.signLanguage);
    }
    if (params?.search && params.search.trim()) {
      const q = params.search.trim().replace(/,/g, ' ');
      query = query.or(`sign_name.ilike.%${q}%,meaning.ilike.%${q}%,description.ilike.%${q}%`);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to fetch signs.'));
    return ((data as unknown as DbLearningSign[]) || []).map((row) => ({
      ...row,
      learning_categories: Array.isArray(row.learning_categories)
        ? row.learning_categories[0] ?? null
        : row.learning_categories ?? null,
    }));
  },

  async fetchMyProgress(): Promise<DbLearningProgress[]> {
    const { data, error } = await insforge.database
      .from('learning_progress')
      .select('id, user_id, sign_id, completion_status, practice_count, accuracy, last_practiced_at')
      .limit(200);

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to load learning progress.'));
    }
    return (data as DbLearningProgress[]) || [];
  },

  async recordPractice(
    userId: string,
    signId: string,
    accuracy = 100
  ): Promise<DbLearningProgress> {
    const { data: existing, error: lookupError } = await insforge.database
      .from('learning_progress')
      .select('id, practice_count')
      .eq('user_id', userId)
      .eq('sign_id', signId)
      .maybeSingle();

    if (lookupError) {
      throw new Error(
        normalizeErrorMessage(lookupError, 'Could not load existing learning progress.')
      );
    }

    if (existing) {
      const { data, error } = await insforge.database
        .from('learning_progress')
        .update({
          completion_status: 'completed',
          practice_count: ((existing as { practice_count: number }).practice_count || 0) + 1,
          accuracy,
          last_practiced_at: new Date().toISOString(),
        })
        .eq('id', (existing as { id: string }).id)
        .select()
        .single();

      if (error) {
        throw new Error(normalizeErrorMessage(error, 'Could not update learning progress.'));
      }
      return data as DbLearningProgress;
    }

    const { data, error } = await insforge.database
      .from('learning_progress')
      .insert([
        {
          user_id: userId,
          sign_id: signId,
          completion_status: 'completed',
          practice_count: 1,
          accuracy,
          last_practiced_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not save learning progress.'));
    }
    return data as DbLearningProgress;
  },

  async fetchEmergencyPhrases(signLanguage?: string): Promise<DbEmergencyPhrase[]> {
    let query = insforge.database
      .from('emergency_phrases')
      .select('id, phrase, description, category, sign_language, media_url, media_key, created_at')
      .order('created_at', { ascending: true })
      .limit(50);

    if (signLanguage) {
      query = query.eq('sign_language', signLanguage);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to load emergency phrases.'));
    }
    return (data as DbEmergencyPhrase[]) || [];
  },
};
