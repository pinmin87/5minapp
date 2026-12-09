// theme/ThemeContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS, ThemeColors, ThemeMode } from './tokens';

const STORAGE_KEY = '5minute_ui_theme_mode_v1';

const g = global as any;
if (!g.CatDoesThemeStore) {
  let initial: ThemeMode = 'light';
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        initial = saved;
      }
    } catch {}
  }

  g.CatDoesThemeStore = {
    mode: initial as ThemeMode,
    listeners: [] as Array<(m: ThemeMode) => void>,
    setMode(next: ThemeMode) {
      this.mode = next;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {}
      }
      this.listeners.forEach((fn: (m: ThemeMode) => void) => fn(next));
    },
    subscribe(fn: (m: ThemeMode) => void) {
      this.listeners.push(fn);
      return () => {
        this.listeners = this.listeners.filter((item: any) => item !== fn);
      };
    },
  };
}

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(g.CatDoesThemeStore.mode);

  useEffect(() => {
    const unsub = g.CatDoesThemeStore.subscribe((next: ThemeMode) => {
      setMode(next);
    });
    return () => unsub();
  }, []);

  const setThemeMode = (next: ThemeMode) => {
    g.CatDoesThemeStore.setMode(next);
  };

  const toggleTheme = () => {
    setThemeMode(mode === 'light' ? 'dark' : 'light');
  };

  const colors = mode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ mode, isDark: mode === 'dark', colors, setThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Works both inside ThemeProvider and standalone on any route screen
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  const [standaloneMode, setStandaloneMode] = useState<ThemeMode>(g.CatDoesThemeStore.mode);

  useEffect(() => {
    if (ctx) return;
    const unsub = g.CatDoesThemeStore.subscribe((next: ThemeMode) => {
      setStandaloneMode(next);
    });
    return () => unsub();
  }, [ctx]);

  if (ctx) return ctx;

  const setThemeMode = (next: ThemeMode) => g.CatDoesThemeStore.setMode(next);
  const toggleTheme = () => setThemeMode(standaloneMode === 'light' ? 'dark' : 'light');
  const colors = standaloneMode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  return {
    mode: standaloneMode,
    isDark: standaloneMode === 'dark',
    colors,
    setThemeMode,
    toggleTheme,
  };
}