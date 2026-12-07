import { createClient } from '@insforge/sdk';

const insforgeUrl = import.meta.env.VITE_INSFORGE_URL;
const insforgeAnonKey = import.meta.env.VITE_INSFORGE_ANON_KEY;

if (!insforgeUrl || !insforgeAnonKey) {
  console.warn(
    'InsForge environment variables (VITE_INSFORGE_URL, VITE_INSFORGE_ANON_KEY) are missing.'
  );
}

export const insforge = createClient({
  baseUrl: insforgeUrl || 'https://e8veqaj6.us-east.insforge.app',
  anonKey: insforgeAnonKey || '',
});

export function isInsforgeConfigured(): boolean {
  return Boolean(insforgeUrl && insforgeAnonKey);
}

/**
 * Normalizes SDK/network errors into safe user-facing messages without exposing
 * internal SQL details, credentials, or stack traces.
 */
export function normalizeErrorMessage(
  error: unknown,
  fallback = 'An unexpected error occurred. Please try again.'
): string {
  if (!error) return fallback;
  const errObj = error as { message?: string; statusCode?: number; error?: string };
  const raw = errObj?.message || errObj?.error || '';
  if (!raw) return fallback;

  const lower = raw.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists') || lower.includes('duplicate')) {
    return 'An account with this email already exists. Please sign in or reset your password.';
  }
  if (lower.includes('invalid login') || lower.includes('invalid credentials') || lower.includes('wrong password')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not verified') || lower.includes('not confirmed') || errObj?.statusCode === 403) {
    return 'Please verify your email address before signing in.';
  }
  if (lower.includes('expired')) {
    return 'This verification code has expired. Please request a new code.';
  }
  if (lower.includes('invalid otp') || lower.includes('invalid code') || lower.includes('invalid token')) {
    return 'Invalid verification code. Please check the 6-digit code and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Network connection error. Please check your internet connection and retry.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.';
  }
  return raw.length > 180 ? fallback : raw;
}
