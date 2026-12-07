import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Award, Calendar, Camera, Save, Trash2, UserCheck } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { SIGN_LANGUAGES, SPOKEN_LANGUAGES } from '@/data/signDictionary';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { profileService } from '@/services/profileService';
import { learningService } from '@/services/learningService';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Full name is required.'),
  phone: z.string().min(6, 'Valid phone number is required.').or(z.literal('')),
  preferredSignLanguage: z.enum(['ISL', 'ASL', 'BSL']),
  preferredSpokenLanguage: z.enum(['en', 'hi', 'mr']),
  userType: z.enum(['Deaf', 'Hard of Hearing', 'Hearing', 'Other']),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export const ProfilePage: React.FC = () => {
  const { addToast } = useAppStore();
  const { authUser, profile, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [practicedCount, setPracticedCount] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.full_name || '',
      phone: profile?.phone || '',
      preferredSignLanguage: profile?.preferred_sign_language || 'ISL',
      preferredSpokenLanguage: profile?.preferred_spoken_language || 'en',
      userType: profile?.user_type || 'Hearing',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.full_name,
        phone: profile.phone,
        preferredSignLanguage: profile.preferred_sign_language,
        preferredSpokenLanguage: profile.preferred_spoken_language,
        userType: profile.user_type,
      });
    }
  }, [profile, reset]);

  useEffect(() => {
    if (!authUser) return;
    learningService
      .fetchMyProgress()
      .then((list) =>
        setPracticedCount(list.filter((p) => p.completion_status === 'completed').length)
      )
      .catch(() => undefined);
  }, [authUser]);

  const onSubmit = async (values: ProfileFormValues) => {
    if (!authUser) return;
    try {
      await profileService.updateMyProfile(authUser.id, {
        full_name: values.fullName.trim(),
        phone: values.phone.trim(),
        preferred_sign_language: values.preferredSignLanguage,
        preferred_spoken_language: values.preferredSpokenLanguage,
        user_type: values.userType,
      });
      await refreshProfile();
      addToast({
        title: 'Profile updated',
        description: 'Your changes have been saved to InsForge.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Failed to update profile',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !authUser) return;
    setUploadingAvatar(true);
    try {
      await profileService.uploadAvatar(authUser.id, file, profile?.avatar_key);
      await refreshProfile();
      addToast({
        title: 'Profile picture updated',
        description: 'Uploaded to InsForge Storage (profile-avatars).',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Avatar upload failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!authUser || !profile?.avatar_key) return;
    setUploadingAvatar(true);
    try {
      await profileService.removeAvatar(authUser.id, profile.avatar_key);
      await refreshProfile();
      addToast({ title: 'Profile picture removed', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Could not remove picture',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const displayName = profile?.full_name || authUser?.name || 'User';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  return (
    <AppLayout title="User Profile">
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 sb-card p-6 text-center space-y-4">
          <div className="relative mx-auto h-24 w-24">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="h-24 w-24 rounded-3xl object-cover shadow-soft-lg border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#06B6D4] to-[#8B5CF6] text-3xl font-extrabold text-white shadow-soft-lg">
                {initials || 'SB'}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleAvatarChange}
              className="hidden"
              id="avatar-upload-input"
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="sb-btn-secondary text-xs py-1.5 px-3"
            >
              <Camera className="h-3.5 w-3.5" />
              {uploadingAvatar ? 'Uploading...' : 'Upload Photo'}
            </button>
            {profile?.avatar_key && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={handleRemoveAvatar}
                aria-label="Remove profile picture"
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 dark:border-red-900/50 px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {displayName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile?.email || authUser?.email}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2563EB]/10 px-3 py-1 text-xs font-bold text-[#2563EB]">
              <UserCheck className="h-3.5 w-3.5" />
              {profile?.user_type || 'Hearing'}
            </span>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
              {profile?.preferred_sign_language || 'ISL'}
            </span>
            {profile?.role === 'admin' && (
              <span className="rounded-full bg-purple-100 dark:bg-purple-950/50 px-3 py-1 text-xs font-bold text-[#8B5CF6]">
                Admin
              </span>
            )}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Award className="h-3.5 w-3.5 text-[#2563EB]" />
                Streak
              </div>
              <p className="mt-1 text-lg font-extrabold">{profile?.streak_days ?? 1} days</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#06B6D4]" />
                Signs
              </div>
              <p className="mt-1 text-lg font-extrabold">{practicedCount}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 sb-card p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Edit Profile Information
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold mb-1.5">
                  Full Name
                </label>
                <input id="prof-name" {...register('fullName')} className="sb-input" />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName.message}</p>
                )}
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold mb-1.5">
                  Phone Number
                </label>
                <input id="prof-phone" {...register('phone')} className="sb-input" />
                {errors.phone && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold mb-1.5">
                Registered Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                value={profile?.email || authUser?.email || ''}
                disabled
                className="sb-input opacity-70 cursor-not-allowed"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="prof-lang" className="block text-xs font-semibold mb-1.5">
                  Preferred Sign Language
                </label>
                <select id="prof-lang" {...register('preferredSignLanguage')} className="sb-input">
                  {SIGN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prof-spoken" className="block text-xs font-semibold mb-1.5">
                  Preferred Speech/Text
                </label>
                <select id="prof-spoken" {...register('preferredSpokenLanguage')} className="sb-input">
                  {SPOKEN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prof-type" className="block text-xs font-semibold mb-1.5">
                  User Type
                </label>
                <select id="prof-type" {...register('userType')} className="sb-input">
                  <option value="Deaf">Deaf</option>
                  <option value="Hard of Hearing">Hard of Hearing</option>
                  <option value="Hearing">Hearing</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="sb-btn-primary"
                disabled={!isDirty || isSubmitting}
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};
