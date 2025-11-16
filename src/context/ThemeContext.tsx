import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Theme {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    success: string;
    warning: string;
    error: string;
    overlay: string;
    card: string;
    button: string;
    buttonText: string;
    input: string;
    inputText: string;
    placeholder: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  shadows: {
    sm: object;
    md: object;
    lg: object;
  };
}

// Light Theme: White and Baby Blue
const lightTheme: Theme = {
  colors: {
    primary: '#3B82F6', // Baby Blue
    secondary: '#60A5FA', // Lighter Blue
    background: '#FFFFFF', // White
    surface: '#F8FAFC', // Off-white
    text: '#1E293B',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    overlay: 'rgba(0, 0, 0, 0.5)',
    card: '#FFFFFF',
    button: '#3B82F6', // Baby Blue
    buttonText: '#FFFFFF',
    input: '#F1F5F9',
    inputText: '#1E293B',
    placeholder: '#94A3B8',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  },
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};

// Dark Theme: Purple
const darkTheme: Theme = {
  colors: {
    primary: '#8B5CF6', // Purple
    secondary: '#A78BFA', // Light Purple
    background: '#0F172A', // Dark background
    surface: '#1E293B',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    border: '#334155',
    success: '#34D399',
    warning: '#FBBF24',
    error: '#F87171',
    overlay: 'rgba(0, 0, 0, 0.7)',
    card: '#1E293B',
    button: '#8B5CF6', // Purple
    buttonText: '#FFFFFF',
    input: '#334155',
    inputText: '#F8FAFC',
    placeholder: '#64748B',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  },
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 4,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.5,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};

// Pro Theme: Dark and Green
const proTheme: Theme = {
  colors: {
    primary: '#10B981', // Green
    secondary: '#34D399', // Light Green
    background: '#0F172A', // Dark background
    surface: '#1E293B',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    border: '#334155',
    success: '#10B981', // Green
    warning: '#FBBF24',
    error: '#F87171',
    overlay: 'rgba(0, 0, 0, 0.7)',
    card: '#1E293B',
    button: '#10B981', // Green
    buttonText: '#FFFFFF',
    input: '#334155',
    inputText: '#F8FAFC',
    placeholder: '#64748B',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  },
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 4,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.5,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};

export type OverlayType = 'none' | 'liquid' | 'rainbow';
export type OverlayColorPalette = 'blue' | 'purple' | 'green' | 'custom';

export interface OverlaySettings {
  enabled: boolean;
  type: OverlayType;
  colorPalette: OverlayColorPalette;
  customColors?: string[];
  stackPosition: number; // Position in overlay stack (0 = bottom, higher = top)
}

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  themeMode: 'light' | 'dark' | 'pro';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark' | 'pro') => void;
  overlaySettings: OverlaySettings;
  setOverlaySettings: (settings: OverlaySettings) => void;
  setOverlayType: (type: OverlayType) => void;
  setOverlayColorPalette: (palette: OverlayColorPalette) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'pro'>('light');
  const [isLoading, setIsLoading] = useState(true);
  const [overlaySettings, setOverlaySettingsState] = useState<OverlaySettings>({
    enabled: false,
    type: 'none',
    colorPalette: 'blue',
    stackPosition: 0,
  });

  useEffect(() => {
    loadTheme();
    loadOverlaySettings();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'pro')) {
        setThemeMode(savedTheme);
      } else {
        // Default to light
        setThemeMode('light');
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadOverlaySettings = async () => {
    try {
      const saved = await AsyncStorage.getItem('overlaySettings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setOverlaySettingsState(parsed);
      }
    } catch (error) {
      console.error('Error loading overlay settings:', error);
    }
  };

  const saveTheme = async (theme: 'light' | 'dark' | 'pro') => {
    try {
      await AsyncStorage.setItem('theme', theme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const saveOverlaySettings = async (settings: OverlaySettings) => {
    try {
      await AsyncStorage.setItem('overlaySettings', JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving overlay settings:', error);
    }
  };

  const toggleTheme = () => {
    const newTheme = themeMode === 'light' ? 'dark' : themeMode === 'dark' ? 'pro' : 'light';
    setThemeMode(newTheme);
    saveTheme(newTheme);
  };

  const setTheme = (theme: 'light' | 'dark' | 'pro') => {
    setThemeMode(theme);
    saveTheme(theme);
  };

  const setOverlaySettings = (settings: OverlaySettings) => {
    setOverlaySettingsState(settings);
    saveOverlaySettings(settings);
  };

  const setOverlayType = (type: OverlayType) => {
    const newSettings = {
      ...overlaySettings,
      type,
      enabled: type !== 'none',
    };
    setOverlaySettings(newSettings);
  };

  const setOverlayColorPalette = (palette: OverlayColorPalette) => {
    const newSettings = {
      ...overlaySettings,
      colorPalette: palette,
    };
    setOverlaySettings(newSettings);
  };

  const isDark = themeMode === 'dark' || themeMode === 'pro';
  
  const theme = themeMode === 'light' 
    ? lightTheme 
    : themeMode === 'dark' 
    ? darkTheme 
    : proTheme;

  if (isLoading) {
    return null; // or a loading spinner
  }

  return (
    <ThemeContext.Provider value={{ 
      theme, 
      isDark, 
      themeMode, 
      toggleTheme, 
      setTheme,
      overlaySettings,
      setOverlaySettings,
      setOverlayType,
      setOverlayColorPalette,
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext;