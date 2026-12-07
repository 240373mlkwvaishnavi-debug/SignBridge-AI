import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { SIGN_LANGUAGES } from '@/data/signDictionary';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { authService, savePendingSignupMeta } from '@/services/authService';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().email('Enter a valid email address.'),
    phone: z
      .string()
      .min(8, 'Enter a valid phone number.')
      .regex(/^[+\d\s()-]+$/, 'Phone number contains invalid characters.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
    preferredSignLanguage: z.enum(['ISL', 'ASL', 'BSL']),
    userType: z.enum(['Deaf', 'Hard of Hearing', 'Hearing', 'Other']),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'You must accept the terms and conditions.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type RegisterValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState('');
  const { setPendingAuthEmail, setSignLanguage, addToast } = useAppStore();
  const { hydrateSession } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      preferredSignLanguage: 'ISL',
      userType: 'Hearing',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError('');
    const cleanEmail = values.email.trim();
    try {
      // Save non-sensitive profile metadata so it populates public.profiles after OTP verification
      savePendingSignupMeta({
        fullName: values.fullName.trim(),
        email: cleanEmail,
        phone: values.phone.trim(),
        preferredSignLanguage: values.preferredSignLanguage,
        userType: values.userType,
      });
      setSignLanguage(values.preferredSignLanguage);

      const res = await authService.signUp({
        email: cleanEmail,
        password: values.password,
        name: values.fullName.trim(),
        redirectTo: `${window.location.origin}/login`,
      });

      if (res?.requireEmailVerification) {
        setPendingAuthEmail(cleanEmail);
        addToast({
          title: 'Verification code sent',
          description: `Check ${cleanEmail} for your 6-digit verification code.`,
          variant: 'info',
        });
        navigate('/verify-otp');
        return;
      }

      if (res?.accessToken) {
        await hydrateSession();
        addToast({
          title: 'Account created!',
          description: 'Welcome to SignBridge AI.',
          variant: 'success',
        });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to register right now.';
      setServerError(msg);
      addToast({
        title: 'Registration failed',
        description: msg,
        variant: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-10">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white pt-2">
            Create your SignBridge AI account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Personalize your preferred sign language and accessibility profile
          </p>
        </div>

        <div className="sb-card p-6 sm:p-8 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 p-3.5 text-xs font-semibold text-[#DC2626]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold mb-1.5">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  {...register('fullName')}
                  placeholder="Aarav Sharma"
                  className="sb-input"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold mb-1.5">
                  Phone Number
                </label>
                <input
                  id="reg-phone"
                  {...register('phone')}
                  placeholder="+91 98765 43210"
                  className="sb-input"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold mb-1.5">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                {...register('email')}
                placeholder="you@example.com"
                className="sb-input"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-sign-lang" className="block text-xs font-semibold mb-1.5">
                  Preferred Sign Language
                </label>
                <select id="reg-sign-lang" {...register('preferredSignLanguage')} className="sb-input">
                  {SIGN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-user-type" className="block text-xs font-semibold mb-1.5">
                  User Type
                </label>
                <select id="reg-user-type" {...register('userType')} className="sb-input">
                  <option value="Deaf">Deaf</option>
                  <option value="Hard of Hearing">Hard of Hearing</option>
                  <option value="Hearing">Hearing</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    {...register('password')}
                    placeholder="Min 8 chars, 1 uppercase, 1 digit"
                    className="sb-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-2.5 text-slate-400"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-xs font-semibold mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  placeholder="Re-enter password"
                  className="sb-input"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="inline-flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('acceptTerms')}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>
                  I accept the{' '}
                  <Link to="/help?tab=terms" className="font-semibold text-[#2563EB] hover:underline">
                    Terms & Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/help?tab=privacy" className="font-semibold text-[#2563EB] hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.acceptTerms.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="sb-btn-primary w-full py-3">
              {isSubmitting ? 'Creating account...' : 'Create Account & Verify Email'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
