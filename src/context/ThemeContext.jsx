import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Thème : 'light' | 'dark' | 'system' (suit le réglage du téléphone / de l'ordinateur).
const ThemeContext = createContext(null);
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function apply(pref) {
  const dark = pref === 'dark' || (pref === 'system' && media().matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#0f172a');
  return dark;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => localStorage.getItem('theme') || 'system');
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    setIsDark(apply(theme));
    if (theme !== 'system') return;
    const m = media();
    const onChange = () => setIsDark(apply('system'));
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = useCallback((t) => {
    if (t === 'system') localStorage.removeItem('theme');
    else localStorage.setItem('theme', t);
    setThemeState(t);
  }, []);

  const toggle = useCallback(() => setTheme(isDark ? 'light' : 'dark'), [isDark, setTheme]);

  return <ThemeContext.Provider value={{ theme, isDark, setTheme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
