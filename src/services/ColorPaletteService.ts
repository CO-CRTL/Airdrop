/**
 * Color Palette Service
 * Manages interactive color customization system with rainbow mode, themes, and flows
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type ColorMode = 'static' | 'rainbow' | 'interactive' | 'flow';
export type ThemePreset = 'cursor_dark' | 'snek_bright' | 'custom';

export interface ColorPalette {
  id: string;
  name: string;
  mode: ColorMode;
  colors: string[];
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  buttonColors: string[];
  giftColor?: string;
  theme: ThemePreset;
  pageId?: string; // For page-specific palettes
  createdAt: Date;
  updatedAt: Date;
}

export interface ColorFlow {
  id: string;
  name: string;
  description?: string;
  pageId: string;
  componentMappings: {
    [componentId: string]: {
      colorProperty: string;
      flowType: 'cycle' | 'layer' | 'block';
      colors: string[];
      speed?: number;
    };
  };
  aiGenerated: boolean;
  createdAt: Date;
}

export interface ColorDetection {
  colors: string[];
  layers: Array<{
    layer: number;
    colors: string[];
  }>;
  components: Array<{
    componentId: string;
    colors: string[];
  }>;
}

class ColorPaletteService {
  private static instance: ColorPaletteService;
  private readonly STORAGE_KEY_PREFIX = 'color_palette_';
  private readonly FLOW_KEY_PREFIX = 'color_flow_';
  private readonly ACTIVE_PALETTE_KEY = 'active_color_palette';
  private readonly ACTIVE_FLOW_KEY = 'active_color_flow_';

  // Rainbow colors based on airdrop allocated cycle
  private readonly RAINBOW_COLORS = [
    '#FF0080', '#FF4DA6', '#FF7FCC', '#FF99D9', 
    '#FFB3E6', '#FFCCF2', '#FFE5F9', '#FFFFFF',
    '#E5F9FF', '#CCF2FF', '#B3E6FF', '#99D9FF',
    '#7FCCFF', '#4DA6FF', '#0080FF', '#0066FF'
  ];

  // Theme presets
  private readonly THEME_PRESETS: Record<ThemePreset, ColorPalette> = {
    cursor_dark: {
      id: 'cursor_dark',
      name: 'Cursor Dark',
      mode: 'static',
      colors: ['#000000', '#1F1F1F', '#2D2D2D', '#10B981'],
      primaryColor: '#000000',
      secondaryColor: '#1F1F1F',
      accentColor: '#2D2D2D',
      backgroundColor: '#000000',
      textColor: '#FFFFFF',
      buttonColors: ['#1F1F1F', '#2D2D2D', '#10B981'],
      theme: 'cursor_dark',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    snek_bright: {
      id: 'snek_bright',
      name: 'Snek Bright',
      mode: 'rainbow',
      colors: [
        '#6B46C1', // Royal purple
        '#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD',
        '#DDD6FE', '#EDE9FE', '#F3F4F6', '#E0E7FF',
        '#C7D2FE', '#A5B4FC', '#818CF8', '#6366F1',
        '#4F46E5', '#4338CA', '#3730A3', '#60A5FA', // Baby blue
      ],
      primaryColor: '#6B46C1',
      secondaryColor: '#818CF8',
      accentColor: '#60A5FA',
      backgroundColor: '#FFFFFF',
      textColor: '#1F2937',
      buttonColors: [
        '#6B46C1', '#7C3AED', '#8B5CF6', '#A78BFA',
        '#C4B5FD', '#818CF8', '#6366F1', '#60A5FA'
      ],
      giftColor: '#EC4899',
      theme: 'snek_bright',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    custom: {
      id: 'custom',
      name: 'Custom',
      mode: 'static',
      colors: [],
      primaryColor: '#3154A5',
      secondaryColor: '#6B7280',
      accentColor: '#10B981',
      backgroundColor: '#FFFFFF',
      textColor: '#111827',
      buttonColors: ['#3154A5'],
      theme: 'custom',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  private constructor() {}

  public static getInstance(): ColorPaletteService {
    if (!ColorPaletteService.instance) {
      ColorPaletteService.instance = new ColorPaletteService();
    }
    return ColorPaletteService.instance;
  }

  /**
   * Get rainbow colors array
   */
  getRainbowColors(): string[] {
    return [...this.RAINBOW_COLORS];
  }

  /**
   * Get theme preset
   */
  getThemePreset(theme: ThemePreset): ColorPalette {
    return { ...this.THEME_PRESETS[theme] };
  }

  /**
   * Get current active palette for a page
   */
  async getActivePalette(pageId?: string): Promise<ColorPalette> {
    try {
      const key = pageId 
        ? `${this.ACTIVE_PALETTE_KEY}_${pageId}`
        : this.ACTIVE_PALETTE_KEY;
      
      const paletteJson = await AsyncStorage.getItem(key);
      
      if (paletteJson) {
        const palette = JSON.parse(paletteJson);
        return {
          ...palette,
          createdAt: new Date(palette.createdAt),
          updatedAt: new Date(palette.updatedAt),
        };
      }

      // Default to Snek Bright
      return this.getThemePreset('snek_bright');
    } catch (error) {
      console.error('Error getting active palette:', error);
      return this.getThemePreset('snek_bright');
    }
  }

  /**
   * Set active palette for a page
   */
  async setActivePalette(palette: ColorPalette, pageId?: string): Promise<{ success: boolean }> {
    try {
      const key = pageId 
        ? `${this.ACTIVE_PALETTE_KEY}_${pageId}`
        : this.ACTIVE_PALETTE_KEY;
      
      await AsyncStorage.setItem(key, JSON.stringify(palette));
      return { success: true };
    } catch (error) {
      console.error('Error setting active palette:', error);
      return { success: false };
    }
  }

  /**
   * Create a new color palette
   */
  async createPalette(
    userId: string,
    palette: Omit<ColorPalette, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; palette?: ColorPalette; error?: string }> {
    try {
      const newPalette: ColorPalette = {
        ...palette,
        id: `palette_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
      const palettesJson = await AsyncStorage.getItem(key);
      const palettes: ColorPalette[] = palettesJson ? JSON.parse(palettesJson) : [];
      
      palettes.push(newPalette);
      await AsyncStorage.setItem(key, JSON.stringify(palettes));

      return { success: true, palette: newPalette };
    } catch (error) {
      console.error('Error creating palette:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create palette'
      };
    }
  }

  /**
   * Get all palettes for a user
   */
  async getPalettes(userId: string): Promise<ColorPalette[]> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
      const palettesJson = await AsyncStorage.getItem(key);
      
      if (!palettesJson) {
        return [];
      }

      const palettes: ColorPalette[] = JSON.parse(palettesJson);
      return palettes.map(p => ({
        ...p,
        createdAt: new Date(p.createdAt),
        updatedAt: new Date(p.updatedAt),
      }));
    } catch (error) {
      console.error('Error getting palettes:', error);
      return [];
    }
  }

  /**
   * Get color for a component based on current palette and mode
   */
  async getComponentColor(
    componentId: string,
    colorProperty: 'primary' | 'secondary' | 'accent' | 'button' | 'gift' = 'button',
    pageId?: string,
    index?: number
  ): Promise<string> {
    const palette = await this.getActivePalette(pageId);
    
    switch (colorProperty) {
      case 'primary':
        return palette.primaryColor;
      case 'secondary':
        return palette.secondaryColor;
      case 'accent':
        return palette.accentColor;
      case 'gift':
        return palette.giftColor || palette.accentColor;
      case 'button':
        if (palette.mode === 'rainbow' || palette.mode === 'interactive') {
          const colors = palette.buttonColors.length > 0 
            ? palette.buttonColors 
            : this.RAINBOW_COLORS;
          const idx = index !== undefined ? index % colors.length : 0;
          return colors[idx];
        }
        return palette.buttonColors[0] || palette.primaryColor;
      default:
        return palette.primaryColor;
    }
  }

  /**
   * Get random color from palette (for gift icon when not in rainbow mode)
   */
  async getRandomColor(pageId?: string): Promise<string> {
    const palette = await this.getActivePalette(pageId);
    
    if (palette.mode === 'rainbow' || palette.mode === 'interactive') {
      const colors = palette.colors.length > 0 ? palette.colors : this.RAINBOW_COLORS;
      return colors[Math.floor(Math.random() * colors.length)];
    }
    
    return palette.giftColor || palette.accentColor || '#FF6B9D';
  }

  /**
   * Create a color flow
   */
  async createFlow(
    userId: string,
    flow: Omit<ColorFlow, 'id' | 'createdAt'>
  ): Promise<{ success: boolean; flow?: ColorFlow; error?: string }> {
    try {
      const newFlow: ColorFlow = {
        ...flow,
        id: `flow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date(),
      };

      const key = `${this.FLOW_KEY_PREFIX}${userId}`;
      const flowsJson = await AsyncStorage.getItem(key);
      const flows: ColorFlow[] = flowsJson ? JSON.parse(flowsJson) : [];
      
      flows.push(newFlow);
      await AsyncStorage.setItem(key, JSON.stringify(flows));

      return { success: true, flow: newFlow };
    } catch (error) {
      console.error('Error creating flow:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create flow'
      };
    }
  }

  /**
   * Get active flow for a page
   */
  async getActiveFlow(pageId: string): Promise<ColorFlow | null> {
    try {
      const key = `${this.ACTIVE_FLOW_KEY}${pageId}`;
      const flowJson = await AsyncStorage.getItem(key);
      
      if (flowJson) {
        const flow = JSON.parse(flowJson);
        return {
          ...flow,
          createdAt: new Date(flow.createdAt),
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting active flow:', error);
      return null;
    }
  }

  /**
   * Set active flow for a page
   */
  async setActiveFlow(flow: ColorFlow, pageId: string): Promise<{ success: boolean }> {
    try {
      const key = `${this.ACTIVE_FLOW_KEY}${pageId}`;
      await AsyncStorage.setItem(key, JSON.stringify(flow));
      return { success: true };
    } catch (error) {
      console.error('Error setting active flow:', error);
      return { success: false };
    }
  }

  /**
   * Detect colors from a page (simplified - would need actual DOM/component analysis)
   */
  async detectPageColors(pageId: string): Promise<ColorDetection> {
    // This would analyze the actual page components
    // For now, return a structure that can be populated
    return {
      colors: [],
      layers: [],
      components: [],
    };
  }
}

export default ColorPaletteService;

