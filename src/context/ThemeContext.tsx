import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilitySettings } from '@/types';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  accessibility: AccessibilitySettings;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
}

const DEFAULT_A11Y: AccessibilitySettings = {
  highContrast: false,
  largeFont: false,
  reducedMotion: false,
  keyboardHints: true,
  screenReaderVerbose: true,
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('sb_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(() => {
    try {
      const saved = localStorage.getItem('sb_a11y');
      return saved ? { ...DEFAULT_A11Y, ...JSON.parse(saved) } : DEFAULT_A11Y;
    } catch {
      return DEFAULT_A11Y;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('sb_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', accessibility.highContrast);
    root.classList.toggle('large-font', accessibility.largeFont);
    root.classList.toggle('reduced-motion', accessibility.reducedMotion);
    localStorage.setItem('sb_a11y', JSON.stringify(accessibility));
  }, [accessibility]);

  const toggleTheme = () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  const setTheme = (mode: ThemeMode) => setThemeState(mode);
  const updateAccessibility = (patch: Partial<AccessibilitySettings>) => {
    setAccessibility((prev) => ({ ...prev, ...patch }));
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, setTheme, accessibility, updateAccessibility }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
