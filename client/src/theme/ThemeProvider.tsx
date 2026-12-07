import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSocket } from '../api/socket';

interface Theme {
  accent: string;
  bg: string;
  paletteKey: string;
}

const ThemeContext = createContext<{ theme: Theme | null }>({ theme: null });

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--accent-tint', hexToRgba(theme.accent, 0.12));
  localStorage.setItem('pot-theme', JSON.stringify(theme));
}

export function ThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme: Theme | null;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme | null>(initialTheme);

  useEffect(() => {
    if (theme) applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const socket = getSocket();
    const onThemeChanged = (t: Theme) => setTheme(t);
    socket.on('theme:changed', onThemeChanged);
    return () => {
      socket.off('theme:changed', onThemeChanged);
    };
  }, []);

  useEffect(() => {
    if (initialTheme) setTheme(initialTheme);
  }, [initialTheme?.accent, initialTheme?.bg, initialTheme?.paletteKey]);

  return <ThemeContext.Provider value={{ theme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
