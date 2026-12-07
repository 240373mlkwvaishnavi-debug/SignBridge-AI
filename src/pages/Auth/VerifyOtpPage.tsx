import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { OTPInput } from '@/components/common/OTPInput';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';

export const VerifyOtpPage: React.FC = () => {
  const { pendingAuthEmail, setPendingAuthEmail, addToast } = useAppStore();
  const { hydrateSession } = useAuth();
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [editingEmail, setEditingEmail] = useState(!pendingAuthEmail);
  const [targetEmail, setTargetEmail] = useState(pendingAuthEmail || '');
  const navigate = useNavigate();

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearInterval(t);
  }, [countdown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatus('error');
      setErrorMsg('Please enter the email address you registered with.');
      return;
    }
    if (otp.length !== 6) {
      setStatus('error');
      setErrorMsg('Please enter all 6 digits of the verification code.');
      return;
    }

    setSubmitting(true);
    setStatus('idle');
    setErrorMsg('');
    try {
      await authService.verifyEmailOtp(cleanEmail, otp);
      await hydrateSession();
      setStatus('success');
      addToast({
        title: 'Email verified!',
        description: 'Your account is active and signed in.',
        variant: 'success',
      });
      window.setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 600);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid or expired verification code.';
      setStatus('error');
      setErrorMsg(msg);
      addToast({
        title: 'Verification failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatus('error');
      setErrorMsg('Enter your registered email address first.');
      return;
    }
    setResending(true);
    setStatus('idle');
    setErrorMsg('');
    try {
      await authService.resendVerificationEmail(cleanEmail, `${window.location.origin}/login`);
      setCountdown(60);
      addToast({
        title: 'Verification code sent',
        description: `A new 6-digit code was sent to ${cleanEmail}.`,
        variant: 'info',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not resend verification email right now.';
      setStatus('error');
      setErrorMsg(msg);
      addToast({
        title: 'Resend failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="sb-card p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB]/10 text-[#2563EB]">
            {status === 'success' ? (
              <CheckCircle2 className="h-7 w-7 text-[#16A34A]" />
            ) : (
              <MailCheck className="h-7 w-7" />
            )}
          </div>

          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Verify Your Email
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {targetEmail ? (
                <>
                  Enter the 6-digit verification code sent to{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{targetEmail}</strong>
                </>
              ) : (
                'Enter your registered email and 6-digit verification code'
              )}
            </p>
          </div>

          {editingEmail ? (
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="you@example.com"
                className="sb-input text-sm"
                aria-label="Email address to verify"
              />
              <button
                type="button"
                onClick={() => {
                  setPendingAuthEmail(targetEmail.trim());
                  setEditingEmail(false);
                }}
                className="sb-btn-primary shrink-0"
              >
                Use Email
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingEmail(true)}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Change email address
            </button>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <OTPInput
              value={otp}
              onChange={(val) => {
                setOtp(val);
                if (status === 'error') setStatus('idle');
              }}
              hasError={status === 'error'}
            />

            {status === 'error' && (
              <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                {errorMsg}
              </p>
            )}

            {status === 'success' && (
              <p className="text-xs font-semibold text-[#16A34A]">
                Verification successful! Redirecting to your dashboard...
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || status === 'success'}
              className="sb-btn-primary w-full py-3"
            >
              {submitting ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <Link
              to="/register"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Register
            </Link>

            <button
              type="button"
              onClick={handleResend}
              disabled={countdown > 0 || resending}
              className="inline-flex items-center gap-1 font-semibold text-[#2563EB] disabled:text-slate-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
              {resending
                ? 'Sending...'
                : countdown > 0
                ? `Resend in ${countdown}s`
                : 'Resend Code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
