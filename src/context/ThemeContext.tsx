import React, { createContext, useContext, useState, useEffect } from 'react';
import { Appearance } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'snek' | 'auto';

export interface ThemeColors {
  // Primary colors
  primary: string;
  primaryLight: string;
  primaryDark: string;
  
  // Background colors
  background: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  
  // Text colors
  text: string;
  textSecondary: string;
  textTertiary: string;
  
  // Border colors
  border: string;
  borderLight: string;
  
  // Status colors
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Surface colors
  surface: string;
  surfaceSecondary: string;
  
  // Interactive colors
  interactive: string;
  interactiveHover: string;
  interactivePressed: string;
}

export interface Theme {
  colors: ThemeColors;
  mode: ThemeMode;
  isDark: boolean;
}

const lightTheme: Theme = {
  mode: 'light',
  isDark: false,
  colors: {
    primary: '#3154A5',
    primaryLight: '#EEF2FF',
    primaryDark: '#1E40AF',
    
    background: '#FFFFFF',
    backgroundSecondary: '#F9FAFB',
    backgroundTertiary: '#F3F4F6',
    
    text: '#111827',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    
    border: '#E5E7EB',
    borderLight: '#F3F4F6',
    
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    
    surface: '#FFFFFF',
    surfaceSecondary: '#F9FAFB',
    
    interactive: '#3154A5',
    interactiveHover: '#1E40AF',
    interactivePressed: '#1D4ED8',
  },
};

const darkTheme: Theme = {
  mode: 'dark',
  isDark: true,
  colors: {
    primary: '#3B82F6',
    primaryLight: '#1E3A8A',
    primaryDark: '#1E40AF',
    
    background: '#111827',
    backgroundSecondary: '#1F2937',
    backgroundTertiary: '#374151',
    
    text: '#F9FAFB',
    textSecondary: '#D1D5DB',
    textTertiary: '#9CA3AF',
    
    border: '#374151',
    borderLight: '#4B5563',
    
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    
    surface: '#1F2937',
    surfaceSecondary: '#374151',
    
    interactive: '#3B82F6',
    interactiveHover: '#2563EB',
    interactivePressed: '#1D4ED8',
  },
};

const snekTheme: Theme = {
  mode: 'snek',
  isDark: false,
  colors: {
    primary: '#FF6B35', // Snek orange
    primaryLight: '#FFF4F0',
    primaryDark: '#E55A2B',
    
    background: '#FFF8F0',
    backgroundSecondary: '#FFF4F0',
    backgroundTertiary: '#FFE8D6',
    
    text: '#2D1B0E',
    textSecondary: '#8B5A2B',
    textTertiary: '#A68B5B',
    
    border: '#FFB366',
    borderLight: '#FFD9B3',
    
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    
    surface: '#FFFFFF',
    surfaceSecondary: '#FFF4F0',
    
    interactive: '#FF6B35',
    interactiveHover: '#E55A2B',
    interactivePressed: '#D04A1B',
  },
};

interface ThemeContextType {
  theme: Theme;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeMode] = useState<ThemeMode>('auto');
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemTheme(colorScheme === 'dark' ? 'dark' : 'light');
    });

    // Set initial system theme
    setSystemTheme(Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');

    return () => subscription?.remove();
  }, []);

  const getCurrentTheme = (): Theme => {
    if (themeMode === 'auto') {
      return systemTheme === 'dark' ? darkTheme : lightTheme;
    }
    
    switch (themeMode) {
      case 'light':
        return lightTheme;
      case 'dark':
        return darkTheme;
      case 'snek':
        return snekTheme;
      default:
        return lightTheme;
    }
  };

  const toggleTheme = () => {
    const themes: ThemeMode[] = ['light', 'dark', 'snek'];
    const currentIndex = themes.indexOf(themeMode);
    const nextIndex = (currentIndex + 1) % themes.length;
    setThemeMode(themes[nextIndex]);
  };

  const contextValue: ThemeContextType = {
    theme: getCurrentTheme(),
    setThemeMode,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};