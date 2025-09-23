import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type AppTheme = 'bright' | 'dark';

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<AppTheme>('dark');

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('appTheme');
        if (stored === 'bright' || stored === 'dark') {
          setThemeState(stored);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const setTheme = async (t: AppTheme) => {
    setThemeState(t);
    try { await AsyncStorage.setItem('appTheme', t); } catch {}
  };

  const value = useMemo(() => ({ theme, setTheme }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
};


