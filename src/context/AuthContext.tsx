import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import {
  authService,
  clearPendingSignupMeta,
  getPendingSignupMeta,
} from '@/services/authService';
import { profileService } from '@/services/profileService';
import { notificationsService } from '@/services/notificationsService';
import {
  NotificationSettings,
  DbNotification,
  DbProfile,
  SignLanguageCode,
  SpokenLanguageCode,
} from '@/types';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  useAppStore,
} from '@/context/useAppStore';

export interface AuthUserSummary {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextValue {
  authUser: AuthUserSummary | null;
  profile: DbProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  notificationsList: DbNotification[];
  unreadCount: number;
  refreshProfile: () => Promise<DbProfile | null>;
  refreshNotifications: () => Promise<void>;
  saveNotificationPreferences: (patch: Partial<NotificationSettings>) => Promise<void>;
  hydrateSession: () => Promise<DbProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationsList, setNotificationsList] = useState<DbNotification[]>([]);

  const {
    setSignLanguage,
    setSpokenLanguage,
    setPendingAuthEmail,
    setNotifications,
    updateNotifications,
    addToast,
  } = useAppStore();

  const loadNotifications = useCallback(async (userId: string) => {
    try {
      const list = await notificationsService.fetchNotifications(30);
      setNotificationsList(list);
      // Seed a welcome notification once if the user has zero notifications
      if (list.length === 0) {
        const welcome = await notificationsService.createNotification({
          userId,
          title: 'Welcome to SignBridge AI',
          message:
            'Your account is connected to InsForge. Translations, favorites, and learning progress are saved securely.',
          notificationType: 'info',
        });
        setNotificationsList([welcome]);
      }
    } catch (error) {
      addToast({
        title: 'Could not load notifications',
        description: normalizeErrorMessage(error),
        variant: 'error',
      });
    }
  }, [addToast]);

  const syncUserProfile = useCallback(
    async (userObj: { id: string; email: string; profile?: { name?: string } | null }) => {
      const pending = getPendingSignupMeta();
      const fullName =
        (pending && pending.email.toLowerCase() === userObj.email.toLowerCase()
          ? pending.fullName
          : userObj.profile?.name) || userObj.email.split('@')[0];

      const ensured = await profileService.ensureProfile({
        id: userObj.id,
        fullName,
        email: userObj.email,
        phone: pending?.phone || '',
        userType: pending?.userType || 'Hearing',
        preferredSignLanguage: pending?.preferredSignLanguage || 'ISL',
        preferredSpokenLanguage: 'en',
      });

      if (pending) {
        clearPendingSignupMeta();
      }

      setProfile(ensured);
      setSignLanguage((ensured.preferred_sign_language as SignLanguageCode) || 'ISL');
      setSpokenLanguage((ensured.preferred_spoken_language as SpokenLanguageCode) || 'en');
      setNotifications(ensured.notification_preferences);
      void loadNotifications(ensured.id);
      return ensured;
    },
    [loadNotifications, setNotifications, setSignLanguage, setSpokenLanguage]
  );

  const hydrateSession = useCallback(async (): Promise<DbProfile | null> => {
    try {
      const current = await authService.getCurrentUser();
      if (!current) {
        setAuthUser(null);
        setProfile(null);
        setNotificationsList([]);
        setNotifications(DEFAULT_NOTIFICATION_SETTINGS);
        return null;
      }

      const summary: AuthUserSummary = {
        id: current.id,
        email: current.email,
        name: current.profile?.name,
      };
      setAuthUser(summary);
      return await syncUserProfile(current);
    } catch (error) {
      addToast({
        title: 'Could not restore your session',
        description: normalizeErrorMessage(error),
        variant: 'error',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [addToast, setNotifications, syncUserProfile]);

  useEffect(() => {
    void hydrateSession();

    const unsubscribe = insforge.auth.onAuthStateChange((event) => {
      if (event === 'signedOut') {
        setAuthUser(null);
        setProfile(null);
        setNotificationsList([]);
        setNotifications(DEFAULT_NOTIFICATION_SETTINGS);
        setLoading(false);
      } else if (event === 'signedIn' || event === 'tokenRefreshed') {
        void hydrateSession();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [hydrateSession, setNotifications]);

  const refreshProfile = useCallback(async (): Promise<DbProfile | null> => {
    if (!authUser) return null;
    const latest = await profileService.getMyProfile(authUser.id);
    if (latest) {
      setProfile(latest);
      setSignLanguage((latest.preferred_sign_language as SignLanguageCode) || 'ISL');
      setSpokenLanguage((latest.preferred_spoken_language as SpokenLanguageCode) || 'en');
      setNotifications(latest.notification_preferences);
    }
    return latest;
  }, [authUser, setNotifications, setSignLanguage, setSpokenLanguage]);

  const refreshNotifications = useCallback(async () => {
    if (!authUser) return;
    const list = await notificationsService.fetchNotifications(30);
    setNotificationsList(list);
  }, [authUser]);

  const saveNotificationPreferences = useCallback(
    async (patch: Partial<NotificationSettings>) => {
      const previous = useAppStore.getState().notifications;
      const next = { ...previous, ...patch };
      updateNotifications(patch);

      try {
        if (!authUser) return;
        const updated = await profileService.updateMyProfile(authUser.id, {
          notification_preferences: next,
        });
        setProfile(updated);
        setNotifications(updated.notification_preferences);
      } catch (error) {
        setNotifications(previous);
        throw error;
      }
    },
    [authUser, setNotifications, updateNotifications]
  );

  const logout = useCallback(async () => {
    await authService.signOut();
    clearPendingSignupMeta();
    setPendingAuthEmail('');
    setAuthUser(null);
    setProfile(null);
    setNotificationsList([]);
    setNotifications(DEFAULT_NOTIFICATION_SETTINGS);
  }, [setNotifications, setPendingAuthEmail]);

  const unreadCount = notificationsList.filter((n) => !n.is_read).length;

  return (
    <AuthContext.Provider
      value={{
        authUser,
        profile,
        loading,
        isAuthenticated: Boolean(authUser),
        notificationsList,
        unreadCount,
        refreshProfile,
        refreshNotifications,
        saveNotificationPreferences,
        hydrateSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
