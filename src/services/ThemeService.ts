import AsyncStorage from '@react-native-async-storage/async-storage';
import ProModeService from './ProModeService';

export type ThemeMode = 'light' | 'dark';
export type ColorScheme = 'default' | 'pro' | 'custom';

interface CustomColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
}

interface ThemeConfig {
  mode: ThemeMode;
  colorScheme: ColorScheme;
  customColors?: CustomColors;
  lastUpdated: string;
}

interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  // PRO mode specific colors
  proPrimary: string;
  proSecondary: string;
  proAccent: string;
}

class ThemeService {
  private static instance: ThemeService;
  private config: ThemeConfig;
  private proModeService: ProModeService;
  private readonly STORAGE_KEY = 'theme_config';

  // Default color palettes
  private readonly LIGHT_THEME: ThemeColors = {
    primary: '#3154A5',
    secondary: '#6B7280',
    accent: '#10B981',
    background: '#FFFFFF',
    surface: '#F9FAFB',
    text: '#111827',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    proPrimary: '#3B82F6', // Baby blue
    proSecondary: '#8B5CF6', // Purple
    proAccent: '#10B981' // Green
  };

  private readonly DARK_THEME: ThemeColors = {
    primary: '#3B82F6',
    secondary: '#9CA3AF',
    accent: '#10B981',
    background: '#111827',
    surface: '#1F2937',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    border: '#374151',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    proPrimary: '#3B82F6', // Baby blue
    proSecondary: '#8B5CF6', // Purple
    proAccent: '#10B981' // Green
  };

  static getInstance(): ThemeService {
    if (!ThemeService.instance) {
      ThemeService.instance = new ThemeService();
    }
    return ThemeService.instance;
  }

  private constructor() {
    this.proModeService = ProModeService.getInstance();
    this.config = this.getDefaultConfig();
    this.loadConfig();
  }

  private getDefaultConfig(): ThemeConfig {
    return {
      mode: 'light',
      colorScheme: 'default',
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Load theme configuration from storage
   */
  private async loadConfig(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = { ...this.config, ...parsed };
      }
    } catch (error) {
      console.error('Error loading theme config:', error);
    }
  }

  /**
   * Save theme configuration to storage
   */
  private async saveConfig(): Promise<void> {
    try {
      this.config.lastUpdated = new Date().toISOString();
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Error saving theme config:', error);
    }
  }

  /**
   * Get current theme colors
   */
  getColors(): ThemeColors {
    const baseTheme = this.config.mode === 'light' ? this.LIGHT_THEME : this.DARK_THEME;
    
    // Apply color scheme
    switch (this.config.colorScheme) {
      case 'pro':
        return {
          ...baseTheme,
          primary: baseTheme.proPrimary,
          secondary: baseTheme.proSecondary,
          accent: baseTheme.proAccent
        };
      
      case 'custom':
        if (this.config.customColors) {
          return {
            ...baseTheme,
            ...this.config.customColors
          };
        }
        return baseTheme;
      
      default:
        return baseTheme;
    }
  }

  /**
   * Get current theme mode
   */
  getMode(): ThemeMode {
    return this.config.mode;
  }

  /**
   * Get current color scheme
   */
  getColorScheme(): ColorScheme {
    return this.config.colorScheme;
  }

  /**
   * Set theme mode
   */
  async setMode(mode: ThemeMode): Promise<void> {
    this.config.mode = mode;
    await this.saveConfig();
  }

  /**
   * Toggle between light and dark mode
   */
  async toggleMode(): Promise<ThemeMode> {
    const newMode = this.config.mode === 'light' ? 'dark' : 'light';
    await this.setMode(newMode);
    return newMode;
  }

  /**
   * Set color scheme
   */
  async setColorScheme(scheme: ColorScheme, customColors?: CustomColors): Promise<void> {
    this.config.colorScheme = scheme;
    if (scheme === 'custom' && customColors) {
      this.config.customColors = customColors;
    }
    await this.saveConfig();
  }

  /**
   * Check if PRO mode colors should be applied
   */
  shouldApplyProColors(): boolean {
    return this.proModeService.isProModeEnabled() && this.config.colorScheme === 'pro';
  }

  /**
   * Get dynamic colors based on PRO mode and theme
   */
  getDynamicColors(): ThemeColors {
    const colors = this.getColors();
    
    // Apply PRO mode colors if enabled
    if (this.shouldApplyProColors()) {
      return {
        ...colors,
        primary: colors.proPrimary,
        secondary: colors.proSecondary,
        accent: colors.proAccent
      };
    }
    
    return colors;
  }

  /**
   * Get button colors for different states
   */
  getButtonColors(type: 'primary' | 'secondary' | 'accent' | 'danger'): {
    background: string;
    text: string;
    border?: string;
    pressed?: string;
  } {
    const colors = this.getDynamicColors();
    
    switch (type) {
      case 'primary':
        return {
          background: colors.primary,
          text: '#FFFFFF',
          pressed: this.darkenColor(colors.primary, 0.1)
        };
      
      case 'secondary':
        return {
          background: colors.surface,
          text: colors.text,
          border: colors.border,
          pressed: this.darkenColor(colors.surface, 0.1)
        };
      
      case 'accent':
        return {
          background: colors.accent,
          text: '#FFFFFF',
          pressed: this.darkenColor(colors.accent, 0.1)
        };
      
      case 'danger':
        return {
          background: colors.error,
          text: '#FFFFFF',
          pressed: this.darkenColor(colors.error, 0.1)
        };
      
      default:
        return {
          background: colors.primary,
          text: '#FFFFFF',
          pressed: this.darkenColor(colors.primary, 0.1)
        };
    }
  }

  /**
   * Get card colors
   */
  getCardColors(): {
    background: string;
    border: string;
    shadow: string;
  } {
    const colors = this.getDynamicColors();
    
    return {
      background: colors.surface,
      border: colors.border,
      shadow: this.config.mode === 'light' ? '#00000010' : '#00000030'
    };
  }

  /**
   * Get input field colors
   */
  getInputColors(): {
    background: string;
    border: string;
    text: string;
    placeholder: string;
    focus: string;
  } {
    const colors = this.getDynamicColors();
    
    return {
      background: colors.background,
      border: colors.border,
      text: colors.text,
      placeholder: colors.textSecondary,
      focus: colors.primary
    };
  }

  /**
   * Darken a color by a percentage
   */
  private darkenColor(color: string, percentage: number): string {
    // Simple color darkening - in a real implementation, you'd use a proper color library
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    const newR = Math.floor(r * (1 - percentage));
    const newG = Math.floor(g * (1 - percentage));
    const newB = Math.floor(b * (1 - percentage));
    
    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
  }

  /**
   * Get theme statistics
   */
  getStats(): {
    mode: ThemeMode;
    colorScheme: ColorScheme;
    isProMode: boolean;
    lastUpdated: string;
  } {
    return {
      mode: this.config.mode,
      colorScheme: this.config.colorScheme,
      isProMode: this.proModeService.isProModeEnabled(),
      lastUpdated: this.config.lastUpdated
    };
  }

  /**
   * Reset to default theme
   */
  async resetToDefaults(): Promise<void> {
    this.config = this.getDefaultConfig();
    await this.saveConfig();
  }

  /**
   * Get all theme configuration
   */
  getAllConfig(): ThemeConfig {
    return { ...this.config };
  }
}

export default ThemeService;
