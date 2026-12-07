import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import {
  AdminDashboardStats,
  DbEmergencyPhrase,
  DbFeedback,
  DbLearningCategory,
  DbLearningSign,
  DbProfile,
  SignLanguageCode,
} from '@/types';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB

export const adminService = {
  async fetchDashboardStats(): Promise<AdminDashboardStats> {
    const { data, error } = await insforge.database.rpc('get_admin_dashboard_stats');
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to load admin statistics.'));
    }
    return data as AdminDashboardStats;
  },

  async fetchRegisteredUsers(search?: string): Promise<DbProfile[]> {
    let query = insforge.database
      .from('profiles')
      .select(
        'id, full_name, email, phone, avatar_url, avatar_key, user_type, preferred_sign_language, preferred_spoken_language, role, streak_days, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (search && search.trim()) {
      const q = search.trim().replace(/,/g, ' ');
      query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to fetch users.'));
    return (data as DbProfile[]) || [];
  },

  async fetchAllFeedback(): Promise<DbFeedback[]> {
    const { data, error } = await insforge.database
      .from('feedback')
      .select('id, user_id, translation_id, feedback_type, message, rating, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to load feedback.'));
    return (data as DbFeedback[]) || [];
  },

  async updateFeedbackStatus(id: string, status: 'open' | 'reviewed'): Promise<void> {
    const { error } = await insforge.database
      .from('feedback')
      .update({ status })
      .eq('id', id);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to update feedback status.'));
  },

  async createCategory(params: {
    name: string;
    description: string;
    sign_language: SignLanguageCode;
  }): Promise<DbLearningCategory> {
    const { data, error } = await insforge.database
      .from('learning_categories')
      .insert([params])
      .select()
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to create category.'));
    return data as DbLearningCategory;
  },

  async uploadSignMedia(file: File): Promise<{
    url: string;
    key: string;
    mediaType: 'image' | 'video';
  }> {
    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
    if (!isImage && !isVideo) {
      throw new Error('Allowed media types: PNG, JPG, WEBP, GIF, MP4, WEBM.');
    }
    if (file.size > MAX_MEDIA_BYTES) {
      throw new Error('Media file must be 25 MB or smaller.');
    }

    const bucket = isVideo ? 'sign-language-videos' : 'sign-language-images';
    const { data, error } = await insforge.storage.from(bucket).uploadAuto(file);
    if (error || !data) {
      throw new Error(normalizeErrorMessage(error, 'Media upload failed.'));
    }
    return {
      url: data.url,
      key: data.key,
      mediaType: isVideo ? 'video' : 'image',
    };
  },

  async createSign(params: {
    category_id: string | null;
    sign_name: string;
    meaning: string;
    description: string;
    handshape?: string;
    usage_example?: string;
    sign_language: SignLanguageCode;
    difficulty: 'Beginner' | 'Intermediate' | 'Essential';
    image_url?: string | null;
    image_key?: string | null;
    video_url?: string | null;
    video_key?: string | null;
  }): Promise<DbLearningSign> {
    const { data, error } = await insforge.database
      .from('learning_signs')
      .insert([{ ...params, is_sample: false }])
      .select('*, learning_categories(name)')
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to create sign.'));
    return data as DbLearningSign;
  },

  async updateSign(
    id: string,
    patch: Partial<{
      category_id: string | null;
      sign_name: string;
      meaning: string;
      description: string;
      handshape: string;
      usage_example: string;
      sign_language: SignLanguageCode;
      difficulty: 'Beginner' | 'Intermediate' | 'Essential';
      image_url: string | null;
      image_key: string | null;
      video_url: string | null;
      video_key: string | null;
    }>
  ): Promise<DbLearningSign> {
    const { data, error } = await insforge.database
      .from('learning_signs')
      .update(patch)
      .eq('id', id)
      .select('*, learning_categories(name)')
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to update sign.'));
    return data as DbLearningSign;
  },

  async deleteSign(sign: DbLearningSign): Promise<void> {
    if (sign.image_key) {
      await insforge.storage.from('sign-language-images').remove(sign.image_key).catch(() => undefined);
    }
    if (sign.video_key) {
      await insforge.storage.from('sign-language-videos').remove(sign.video_key).catch(() => undefined);
    }
    const { error } = await insforge.database.from('learning_signs').delete().eq('id', sign.id);
    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to delete sign.'));
  },

  async createEmergencyPhrase(params: {
    phrase: string;
    description: string;
    category: string;
    sign_language: SignLanguageCode;
    media_url?: string | null;
    media_key?: string | null;
  }): Promise<DbEmergencyPhrase> {
    const { data, error } = await insforge.database
      .from('emergency_phrases')
      .insert([params])
      .select()
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to add emergency phrase.'));
    return data as DbEmergencyPhrase;
  },

  async deleteEmergencyPhrase(id: string): Promise<void> {
    const { error } = await insforge.database.from('emergency_phrases').delete().eq('id', id);
    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to remove emergency phrase.'));
  },
};
