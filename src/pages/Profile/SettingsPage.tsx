import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Accessibility, Bell, KeyRound, Lock, Palette, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { OTPInput } from '@/components/common/OTPInput';
import { useTheme } from '@/context/ThemeContext';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import {
  NotificationSettings,
  SignLanguageCode,
  SpokenLanguageCode,
} from '@/types';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme, accessibility, updateAccessibility } = useTheme();
  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    notifications,
    addToast,
  } = useAppStore();
  const {
    authUser,
    profile,
    refreshProfile,
    saveNotificationPreferences,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  // Real InsForge Password Reset Code flow inside Settings
  const [pwStep, setPwStep] = useState<'idle' | 'code' | 'reset'>('idle');
  const [pwCode, setPwCode] = useState('');
  const [pwToken, setPwToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [savingNotificationPreferences, setSavingNotificationPreferences] = useState(false);

  const handleNotificationChange = async (patch: Partial<NotificationSettings>) => {
    if (savingNotificationPreferences) return;
    setSavingNotificationPreferences(true);
    try {
      await saveNotificationPreferences(patch);
    } catch (err) {
      addToast({
        title: 'Could not save notification preference',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingNotificationPreferences(false);
    }
  };

  const handleSignLanguageChange = async (lang: SignLanguageCode) => {
    setSignLanguage(lang);
    if (!authUser) return;
    try {
      await profileService.updateMyProfile(authUser.id, { preferred_sign_language: lang });
    } catch (err) {
      setSignLanguage(profile?.preferred_sign_language || signLanguage);
      addToast({
        title: 'Could not save language preference',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
      return;
    }
    try {
      await refreshProfile();
    } catch (err) {
      addToast({
        title: 'Language preference saved, but profile refresh failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'warning',
      });
    }
    addToast({ title: `Preferred sign language set to ${lang}`, variant: 'success' });
  };

  const handleSpokenLanguageChange = async (lang: SpokenLanguageCode) => {
    setSpokenLanguage(lang);
    if (!authUser) return;
    try {
      await profileService.updateMyProfile(authUser.id, { preferred_spoken_language: lang });
    } catch (err) {
      setSpokenLanguage(profile?.preferred_spoken_language || spokenLanguage);
      addToast({
        title: 'Could not save spoken language',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
      return;
    }
    try {
      await refreshProfile();
    } catch (err) {
      addToast({
        title: 'Spoken language saved, but profile refresh failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'warning',
      });
    }
    addToast({ title: 'Preferred spoken language saved', variant: 'success' });
  };

  const handleStartPasswordReset = async () => {
    const email = profile?.email || authUser?.email;
    if (!email) return;
    setPwBusy(true);
    try {
      await authService.sendResetPasswordEmail(email, `${window.location.origin}/settings`);
      setPwStep('code');
      addToast({
        title: 'Verification code sent',
        description: `Check ${email} for your 6-digit password reset code.`,
        variant: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Could not send reset code',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setPwBusy(false);
    }
  };

  const handleVerifyPwCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = profile?.email || authUser?.email;
    if (!email || pwCode.length !== 6) {
      addToast({ title: 'Enter the 6-digit verification code', variant: 'warning' });
      return;
    }
    setPwBusy(true);
    try {
      const res = await authService.exchangeResetPasswordToken(email, pwCode);
      if (!res?.token) throw new Error('Invalid code.');
      setPwToken(res.token);
      setPwStep('reset');
    } catch (err) {
      addToast({
        title: 'Code verification failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setPwBusy(false);
    }
  };

  const handleCommitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      addToast({ title: 'Password must be at least 8 characters', variant: 'warning' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      addToast({ title: 'Passwords do not match', variant: 'warning' });
      return;
    }
    setPwBusy(true);
    try {
      await authService.resetPassword(newPassword, pwToken);
      setPwStep('idle');
      setPwCode('');
      setPwToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      addToast({ title: 'Password updated successfully', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to update password',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setPwBusy(false);
    }
  };

  const handleSignOutAll = async () => {
    try {
      await logout();
      localStorage.removeItem('sb_sign_lang');
      localStorage.removeItem('sb_spoken_lang');
      setConfirmSignOutOpen(false);
      addToast({ title: 'Signed out and local preferences cleared', variant: 'info' });
      navigate('/');
    } catch (err) {
      addToast({
        title: 'Sign out failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  return (
    <AppLayout title="Settings & Accessibility">
      <div className="space-y-6 max-w-4xl">
        <section className="sb-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Palette className="h-5 w-5 text-[#2563EB]" />
            <h2>Appearance & Language Preferences</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Theme:</span>
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-xl px-4 py-2 text-xs font-bold capitalize border transition-all ${
                  theme === mode
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>

          <LanguageSelector
            signLanguage={signLanguage}
            onSignLanguageChange={handleSignLanguageChange}
            spokenLanguage={spokenLanguage}
            onSpokenLanguageChange={handleSpokenLanguageChange}
            showGrammarHint
          />
        </section>

        <section className="sb-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Accessibility className="h-5 w-5 text-[#16A34A]" />
            <h2>Accessibility Settings</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                key: 'highContrast' as const,
                label: 'High Contrast Mode',
                desc: 'Strengthens card borders and visual contrast.',
              },
              {
                key: 'largeFont' as const,
                label: 'Larger Font Scaling',
                desc: 'Increases base typography size across workspaces.',
              },
              {
                key: 'reducedMotion' as const,
                label: 'Reduced Motion',
                desc: 'Minimizes non-essential transitions and motion.',
              },
              {
                key: 'keyboardHints' as const,
                label: 'Keyboard Navigation Focus',
                desc: 'Enhances focus rings and keyboard-friendly controls.',
              },
              {
                key: 'screenReaderVerbose' as const,
                label: 'Screen Reader Friendly Labels',
                desc: 'Enables detailed ARIA live announcements.',
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={accessibility[opt.key]}
                  onChange={(e) => updateAccessibility({ [opt.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </section>

        <section className="sb-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Bell className="h-5 w-5 text-[#06B6D4]" />
            <h2>Notification Preferences</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['translationAlerts', 'Translation Session Alerts'],
                ['learningReminders', 'Daily Practice Reminders'],
                ['soundFeedback', 'Audio Cue Feedback'],
                ['productUpdates', 'Feature & Language Updates'],
              ] as const
            ).map(([key, title]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer"
              >
                <span className="text-sm font-medium">{title}</span>
                <input
                  type="checkbox"
                  checked={notifications[key]}
                  disabled={savingNotificationPreferences}
                  onChange={(e) => void handleNotificationChange({ [key]: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Account Security via InsForge Auth */}
        <section className="sb-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Lock className="h-5 w-5 text-[#8B5CF6]" />
            <h2>Account Security (InsForge Auth)</h2>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Signed in as <strong>{profile?.email || authUser?.email}</strong>. Password updates are verified with an email OTP through InsForge Auth.
          </p>

          {pwStep === 'idle' && (
            <button
              type="button"
              disabled={pwBusy}
              onClick={handleStartPasswordReset}
              className="sb-btn-secondary"
            >
              <KeyRound className="h-4 w-4" />
              {pwBusy ? 'Sending code...' : 'Change Password via Email OTP'}
            </button>
          )}

          {pwStep === 'code' && (
            <form onSubmit={handleVerifyPwCode} className="space-y-3 max-w-sm">
              <p className="text-xs font-medium">
                Enter the 6-digit verification code sent to {profile?.email || authUser?.email}:
              </p>
              <OTPInput value={pwCode} onChange={setPwCode} />
              <div className="flex gap-2">
                <button type="submit" disabled={pwBusy} className="sb-btn-primary">
                  {pwBusy ? 'Verifying...' : 'Verify Code'}
                </button>
                <button
                  type="button"
                  onClick={() => setPwStep('idle')}
                  className="sb-btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {pwStep === 'reset' && (
            <form onSubmit={handleCommitNewPassword} className="space-y-3 max-w-sm">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 characters)"
                className="sb-input"
              />
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                className="sb-input"
              />
              <button type="submit" disabled={pwBusy} className="sb-btn-primary">
                {pwBusy ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}
        </section>

        <section className="rounded-[18px] border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#DC2626]">Sign Out & Clear Local State</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Signs out of your active InsForge session and resets local UI preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmSignOutOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
            Sign Out & Reset
          </button>
        </section>
      </div>

      {confirmSignOutOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Confirm Sign Out
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This will end your InsForge session and clear local theme/language preferences. Your cloud records remain safe in InsForge.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSignOutOpen(false)}
                className="sb-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSignOutAll}
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white"
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
