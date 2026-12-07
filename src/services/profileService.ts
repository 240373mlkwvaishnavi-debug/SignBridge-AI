import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import {
  DbProfile,
  NotificationSettings,
  SignLanguageCode,
  SpokenLanguageCode,
  UserType,
} from '@/types';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export const profileService = {
  async getMyProfile(userId: string): Promise<DbProfile | null> {
    const { data, error } = await insforge.database
      .from('profiles')
      .select(
        'id, full_name, email, phone, avatar_url, avatar_key, user_type, preferred_sign_language, preferred_spoken_language, notification_preferences, role, streak_days, created_at, updated_at'
      )
      .eq('id', userId)
      .maybeSingle();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to load profile.'));
    return (data as DbProfile | null) ?? null;
  },

  async ensureProfile(params: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    userType?: UserType;
    preferredSignLanguage?: SignLanguageCode;
    preferredSpokenLanguage?: SpokenLanguageCode;
  }): Promise<DbProfile> {
    const existing = await this.getMyProfile(params.id);
    if (existing) return existing;

    const { data, error } = await insforge.database
      .from('profiles')
      .insert([
        {
          id: params.id,
          full_name: params.fullName || params.email.split('@')[0] || 'SignBridge User',
          email: params.email,
          phone: params.phone || '',
          user_type: params.userType || 'Hearing',
          preferred_sign_language: params.preferredSignLanguage || 'ISL',
          preferred_spoken_language: params.preferredSpokenLanguage || 'en',
          role: 'user',
        },
      ])
      .select()
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to create user profile.'));
    return data as DbProfile;
  },

  async updateMyProfile(
    userId: string,
    patch: Partial<{
      full_name: string;
      email: string;
      phone: string;
      avatar_url: string | null;
      avatar_key: string | null;
      user_type: UserType;
      preferred_sign_language: SignLanguageCode;
      preferred_spoken_language: SpokenLanguageCode;
      notification_preferences: NotificationSettings;
    }>
  ): Promise<DbProfile> {
    const { data, error } = await insforge.database
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to update profile.'));
    return data as DbProfile;
  },

  async uploadAvatar(
    userId: string,
    file: File,
    previousKey?: string | null
  ): Promise<DbProfile> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('Please upload a PNG, JPG, WEBP, or GIF image.');
    }
    if (file.size > MAX_AVATAR_BYTES) {
      throw new Error('Profile image must be 5 MB or smaller.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const objectKey = `${userId}/avatar-${Date.now()}.${ext}`;

    const { data: uploaded, error: uploadError } = await insforge.storage
      .from('profile-avatars')
      .upload(objectKey, file);

    if (uploadError || !uploaded) {
      throw new Error(normalizeErrorMessage(uploadError, 'Avatar upload failed.'));
    }

    if (previousKey) {
      await insforge.storage.from('profile-avatars').remove(previousKey).catch(() => undefined);
    }

    return this.updateMyProfile(userId, {
      avatar_url: uploaded.url,
      avatar_key: uploaded.key,
    });
  },

  async removeAvatar(userId: string, avatarKey?: string | null): Promise<DbProfile> {
    if (avatarKey) {
      const { error } = await insforge.storage.from('profile-avatars').remove(avatarKey);
      if (error) throw new Error(normalizeErrorMessage(error, 'Could not remove avatar file.'));
    }

    return this.updateMyProfile(userId, {
      avatar_url: null,
      avatar_key: null,
    });
  },
};
