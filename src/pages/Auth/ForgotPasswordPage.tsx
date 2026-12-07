import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { OTPInput } from '@/components/common/OTPInput';
import { useAppStore } from '@/context/useAppStore';
import { authService } from '@/services/authService';

const emailSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
});

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<'email' | 'otp' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const { addToast } = useAppStore();

  const emailForm = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
  });

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const onEmailSubmit = async (data: z.infer<typeof emailSchema>) => {
    setBusy(true);
    setServerError('');
    try {
      const cleanEmail = data.email.trim();
      await authService.sendResetPasswordEmail(
        cleanEmail,
        `${window.location.origin}/forgot-password`
      );
      setEmail(cleanEmail);
      setStep('otp');
      addToast({
        title: 'Reset code sent',
        description: `Check ${cleanEmail} for your 6-digit password reset code.`,
        variant: 'info',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset code.';
      setServerError(msg);
    } finally {
      setBusy(false);
    }
  };

  const onOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setServerError('Please enter the 6-digit reset code.');
      return;
    }
    setBusy(true);
    setServerError('');
    try {
      const res = await authService.exchangeResetPasswordToken(email, otp);
      if (!res?.token) {
        throw new Error('Could not verify reset token.');
      }
      setResetToken(res.token);
      setStep('reset');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid or expired reset code.';
      setServerError(msg);
    } finally {
      setBusy(false);
    }
  };

  const onResetSubmit = async (values: z.infer<typeof resetSchema>) => {
    setBusy(true);
    setServerError('');
    try {
      await authService.resetPassword(values.password, resetToken);
      setStep('done');
      addToast({
        title: 'Password updated',
        description: 'You can now sign in with your new password.',
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update password.';
      setServerError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="sb-card p-6 sm:p-8 space-y-5">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 p-3 text-xs font-semibold text-[#DC2626]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {step === 'email' && (
            <>
              <div className="text-center space-y-1.5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/10 text-[#2563EB]">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Reset Password
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter your registered email address to receive a password reset code
                </p>
              </div>
              <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-4">
                <div>
                  <label htmlFor="fp-email" className="block text-xs font-semibold mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="fp-email"
                    type="email"
                    {...emailForm.register('email')}
                    placeholder="you@example.com"
                    className="sb-input"
                  />
                  {emailForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {emailForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <button type="submit" disabled={busy} className="sb-btn-primary w-full py-3">
                  {busy ? 'Sending code...' : 'Send Reset Code'}
                </button>
              </form>
            </>
          )}

          {step === 'otp' && (
            <form onSubmit={onOtpVerify} className="space-y-4 text-center">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Enter Reset Code
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter the 6-digit code sent to <strong>{email}</strong>
              </p>
              <OTPInput
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (serverError) setServerError('');
                }}
                hasError={Boolean(serverError)}
              />
              <button type="submit" disabled={busy} className="sb-btn-primary w-full py-3">
                {busy ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={resetForm.handleSubmit(onResetSubmit)} className="space-y-4">
              <div className="text-center">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Create New Password
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Choose a strong password for your account
                </p>
              </div>
              <div>
                <label htmlFor="fp-new-pass" className="block text-xs font-semibold mb-1.5">
                  New Password
                </label>
                <input
                  id="fp-new-pass"
                  type="password"
                  {...resetForm.register('password')}
                  className="sb-input"
                />
                {resetForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="fp-confirm-pass" className="block text-xs font-semibold mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="fp-confirm-pass"
                  type="password"
                  {...resetForm.register('confirmPassword')}
                  className="sb-input"
                />
                {resetForm.formState.errors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
              <button type="submit" disabled={busy} className="sb-btn-primary w-full py-3">
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Password Reset Successful
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your password has been updated. Return to login to sign in.
              </p>
              <Link to="/login" className="sb-btn-primary w-full py-3">
                Back to Login
              </Link>
            </div>
          )}

          {step !== 'done' && (
            <div className="text-center pt-2 border-t border-slate-100 dark:border-slate-800">
              <Link to="/login" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Return to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
