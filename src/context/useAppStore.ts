import { create } from 'zustand';
import {
  NotificationSettings,
  SignLanguageCode,
  SpokenLanguageCode,
  ToastMessage,
} from '@/types';

interface AppState {
  pendingAuthEmail: string;
  signLanguage: SignLanguageCode;
  spokenLanguage: SpokenLanguageCode;
  notifications: NotificationSettings;
  toasts: ToastMessage[];
  isEmergencyOpen: boolean;

  setPendingAuthEmail: (email: string) => void;
  setSignLanguage: (lang: SignLanguageCode) => void;
  setSpokenLanguage: (lang: SpokenLanguageCode) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  setNotifications: (settings: NotificationSettings) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  setEmergencyOpen: (open: boolean) => void;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  translationAlerts: true,
  learningReminders: true,
  productUpdates: false,
  soundFeedback: true,
};

export const useAppStore = create<AppState>((set, get) => ({
  pendingAuthEmail: '',
  signLanguage:
    (localStorage.getItem('sb_sign_lang') as SignLanguageCode) || 'ISL',
  spokenLanguage:
    (localStorage.getItem('sb_spoken_lang') as SpokenLanguageCode) || 'en',
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  toasts: [],
  isEmergencyOpen: false,

  setPendingAuthEmail: (email) => set({ pendingAuthEmail: email }),

  setSignLanguage: (lang) => {
    localStorage.setItem('sb_sign_lang', lang);
    set({ signLanguage: lang });
  },

  setSpokenLanguage: (lang) => {
    localStorage.setItem('sb_spoken_lang', lang);
    set({ spokenLanguage: lang });
  },

  updateNotifications: (patch) =>
    set((state) => ({
      notifications: { ...state.notifications, ...patch },
    })),

  setNotifications: (settings) => set({ notifications: settings }),

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4200);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  setEmergencyOpen: (open) => set({ isEmergencyOpen: open }),
}));
