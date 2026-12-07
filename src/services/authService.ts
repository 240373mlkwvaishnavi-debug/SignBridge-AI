import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import { SignLanguageCode, UserType } from '@/types';

const PENDING_SIGNUP_META_KEY = 'sb_pending_signup_meta';

export interface PendingSignupMeta {
  fullName: string;
  email: string;
  phone: string;
  preferredSignLanguage: SignLanguageCode;
  userType: UserType;
}

export function savePendingSignupMeta(meta: PendingSignupMeta): void {
  sessionStorage.setItem(PENDING_SIGNUP_META_KEY, JSON.stringify(meta));
}

export function getPendingSignupMeta(): PendingSignupMeta | null {
  try {
    const raw = sessionStorage.getItem(PENDING_SIGNUP_META_KEY);
    return raw ? (JSON.parse(raw) as PendingSignupMeta) : null;
  } catch {
    return null;
  }
}

export function clearPendingSignupMeta(): void {
  sessionStorage.removeItem(PENDING_SIGNUP_META_KEY);
}

export const authService = {
  async getPublicAuthConfig() {
    const { data, error } = await insforge.auth.getPublicAuthConfig();
    if (error) throw new Error(normalizeErrorMessage(error));
    return data;
  },

  async signUp(params: {
    email: string;
    password: string;
    name: string;
    redirectTo?: string;
  }) {
    const { data, error } = await insforge.auth.signUp({
      email: params.email,
      password: params.password,
      name: params.name,
      redirectTo: params.redirectTo,
    });
    if (error) throw new Error(normalizeErrorMessage(error, 'Registration failed.'));
    return data;
  },

  async verifyEmailOtp(email: string, otp: string) {
    const { data, error } = await insforge.auth.verifyEmail({
      email,
      otp,
    });
    if (error) {
      throw new Error(
        normalizeErrorMessage(error, 'Invalid or expired verification code.')
      );
    }
    return data;
  },

  async resendVerificationEmail(email: string, redirectTo?: string) {
    const { data, error } = await insforge.auth.resendVerificationEmail({
      email,
      redirectTo,
    });
    if (error) {
      throw new Error(
        normalizeErrorMessage(error, 'Unable to resend verification email right now.')
      );
    }
    return data;
  },

  async signInWithPassword(email: string, password: string) {
    const { data, error } = await insforge.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      const errWithCode = new Error(
        normalizeErrorMessage(error, 'Sign in failed.')
      ) as Error & { statusCode?: number };
      errWithCode.statusCode = (error as { statusCode?: number }).statusCode;
      throw errWithCode;
    }
    return data;
  },

  async signInWithOAuth(provider: 'google' | 'github', redirectTo: string) {
    const { data, error } = await insforge.auth.signInWithOAuth(provider, {
      redirectTo,
    });
    if (error) throw new Error(normalizeErrorMessage(error, 'OAuth sign-in failed.'));
    return data;
  },

  async sendResetPasswordEmail(email: string, redirectTo?: string) {
    const { data, error } = await insforge.auth.sendResetPasswordEmail({
      email,
      redirectTo,
    });
    if (error) {
      throw new Error(
        normalizeErrorMessage(error, 'Could not send password reset code.')
      );
    }
    return data;
  },

  async exchangeResetPasswordToken(email: string, code: string) {
    const { data, error } = await insforge.auth.exchangeResetPasswordToken({
      email,
      code,
    });
    if (error) {
      throw new Error(
        normalizeErrorMessage(error, 'Invalid or expired password reset code.')
      );
    }
    return data;
  },

  async resetPassword(newPassword: string, token: string) {
    const { data, error } = await insforge.auth.resetPassword({
      newPassword,
      otp: token,
    });
    if (error) {
      throw new Error(
        normalizeErrorMessage(error, 'Could not reset password. Please try again.')
      );
    }
    return data;
  },

  async signOut() {
    const { error } = await insforge.auth.signOut();
    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to sign out.'));
  },

  async getCurrentUser() {
    const { data, error } = await insforge.auth.getCurrentUser();
    if (error) {
      const statusCode =
        typeof error === 'object' &&
        error !== null &&
        'statusCode' in error &&
        typeof error.statusCode === 'number'
          ? error.statusCode
          : undefined;
      const message =
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof error.message === 'string'
          ? error.message.toLowerCase()
          : '';
      if (statusCode === 401 || message.includes('no refresh token provided')) {
        return null;
      }
      throw new Error(
        normalizeErrorMessage(error, 'Could not restore the current session.')
      );
    }
    return data?.user ?? null;
  },
};
