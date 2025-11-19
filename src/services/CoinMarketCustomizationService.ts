/**
 * CoinMarketCustomizationService - Customize coin market display
 * 
 * Features:
 * - Select specific coins to customize
 * - Choose API information to display on graphs
 * - Support for 3D models, Custom Pie charts, Per asset Heatmaps
 * - State persistence
 * - Integration with existing coin displays
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type VisualizationType = 
  | 'line_chart'
  | 'pie_chart'
  | 'heatmap'
  | '3d_model'
  | 'candlestick'
  | 'area_chart';

export type APIDataField = 
  | 'price'
  | 'volume_24h'
  | 'market_cap'
  | 'price_change_24h'
  | 'price_change_7d'
  | 'price_change_1h'
  | 'high_24h'
  | 'low_24h'
  | 'circulating_supply'
  | 'total_supply';

export interface CoinCustomization {
  coinId: string;
  coinSymbol: string;
  enabled: boolean;
  visualizationType: VisualizationType;
  apiFields: APIDataField[];
  customColors?: {
    primary?: string;
    secondary?: string;
    background?: string;
  };
  chartConfig?: {
    showGrid?: boolean;
    showLabels?: boolean;
    showLegend?: boolean;
    animationEnabled?: boolean;
  };
  heatmapConfig?: {
    colorScale?: 'linear' | 'logarithmic';
    minColor?: string;
    maxColor?: string;
  };
  pieChartConfig?: {
    showPercentages?: boolean;
    showLabels?: boolean;
    startAngle?: number;
  };
  model3DConfig?: {
    modelUrl?: string;
    rotationSpeed?: number;
    cameraDistance?: number;
  };
}

export interface CoinMarketCustomizationSettings {
  userId: string;
  coinCustomizations: Map<string, CoinCustomization>;
  globalSettings: {
    defaultVisualization: VisualizationType;
    showAllCoins: boolean;
    autoRefresh: boolean;
    refreshInterval?: number; // in seconds
  };
  createdAt: string;
  updatedAt: string;
}

class CoinMarketCustomizationService {
  private static instance: CoinMarketCustomizationService;
  private settingsCache: Map<string, CoinMarketCustomizationSettings> = new Map();

  private constructor() {}

  static getInstance(): CoinMarketCustomizationService {
    if (!CoinMarketCustomizationService.instance) {
      CoinMarketCustomizationService.instance = new CoinMarketCustomizationService();
    }
    return CoinMarketCustomizationService.instance;
  }

  /**
   * Get or create customization settings for a user
   */
  async getUserSettings(userId: string): Promise<CoinMarketCustomizationSettings> {
    // Check cache first
    if (this.settingsCache.has(userId)) {
      return this.settingsCache.get(userId)!;
    }

    try {
      const stored = await AsyncStorage.getItem(`coin_market_customization_${userId}`);
      if (stored) {
        const settings = JSON.parse(stored);
        // Convert coinCustomizations array back to Map
        const customizationsMap = new Map<string, CoinCustomization>();
        if (settings.coinCustomizations) {
          Object.entries(settings.coinCustomizations).forEach(([key, value]) => {
            customizationsMap.set(key, value as CoinCustomization);
          });
        }
        settings.coinCustomizations = customizationsMap;
        this.settingsCache.set(userId, settings);
        return settings;
      }
    } catch (error) {
      console.error('Error loading coin market customization:', error);
    }

    // Create default settings
    const defaultSettings: CoinMarketCustomizationSettings = {
      userId,
      coinCustomizations: new Map(),
      globalSettings: {
        defaultVisualization: 'line_chart',
        showAllCoins: true,
        autoRefresh: true,
        refreshInterval: 30,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.settingsCache.set(userId, defaultSettings);
    await this.saveSettings(defaultSettings);
    return defaultSettings;
  }

  /**
   * Save settings to storage
   */
  private async saveSettings(settings: CoinMarketCustomizationSettings): Promise<void> {
    try {
      // Convert Map to object for JSON serialization
      const serializable = {
        ...settings,
        coinCustomizations: Object.fromEntries(settings.coinCustomizations),
      };
      await AsyncStorage.setItem(
        `coin_market_customization_${settings.userId}`,
        JSON.stringify(serializable)
      );
      settings.updatedAt = new Date().toISOString();
    } catch (error) {
      console.error('Error saving coin market customization:', error);
    }
  }

  /**
   * Customize a specific coin
   */
  async customizeCoin(
    userId: string,
    coinId: string,
    coinSymbol: string,
    customization: Partial<CoinCustomization>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const settings = await this.getUserSettings(userId);
      const existing = settings.coinCustomizations.get(coinId);

      const updated: CoinCustomization = {
        coinId,
        coinSymbol,
        enabled: customization.enabled ?? existing?.enabled ?? true,
        visualizationType: customization.visualizationType ?? existing?.visualizationType ?? settings.globalSettings.defaultVisualization,
        apiFields: customization.apiFields ?? existing?.apiFields ?? ['price', 'volume_24h', 'market_cap'],
        customColors: customization.customColors ?? existing?.customColors,
        chartConfig: customization.chartConfig ?? existing?.chartConfig ?? {
          showGrid: true,
          showLabels: true,
          showLegend: true,
          animationEnabled: true,
        },
        heatmapConfig: customization.heatmapConfig ?? existing?.heatmapConfig,
        pieChartConfig: customization.pieChartConfig ?? existing?.pieChartConfig ?? {
          showPercentages: true,
          showLabels: true,
          startAngle: 0,
        },
        model3DConfig: customization.model3DConfig ?? existing?.model3DConfig,
      };

      settings.coinCustomizations.set(coinId, updated);
      await this.saveSettings(settings);
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Get customization for a specific coin
   */
  async getCoinCustomization(
    userId: string,
    coinId: string
  ): Promise<CoinCustomization | null> {
    const settings = await this.getUserSettings(userId);
    return settings.coinCustomizations.get(coinId) || null;
  }

  /**
   * Remove customization for a coin (revert to default)
   */
  async removeCoinCustomization(
    userId: string,
    coinId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const settings = await this.getUserSettings(userId);
      settings.coinCustomizations.delete(coinId);
      await this.saveSettings(settings);
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Update global settings
   */
  async updateGlobalSettings(
    userId: string,
    globalSettings: Partial<CoinMarketCustomizationSettings['globalSettings']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const settings = await this.getUserSettings(userId);
      settings.globalSettings = {
        ...settings.globalSettings,
        ...globalSettings,
      };
      await this.saveSettings(settings);
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Get all customized coins
   */
  async getCustomizedCoins(userId: string): Promise<CoinCustomization[]> {
    const settings = await this.getUserSettings(userId);
    return Array.from(settings.coinCustomizations.values());
  }

  /**
   * Bulk customize multiple coins
   */
  async bulkCustomizeCoins(
    userId: string,
    customizations: Array<{ coinId: string; coinSymbol: string; customization: Partial<CoinCustomization> }>
  ): Promise<{ success: boolean; errors?: string[] }> {
    const errors: string[] = [];
    for (const { coinId, coinSymbol, customization } of customizations) {
      const result = await this.customizeCoin(userId, coinId, coinSymbol, customization);
      if (!result.success && result.error) {
        errors.push(`${coinId}: ${result.error}`);
      }
    }
    return { success: errors.length === 0, errors: errors.length > 0 ? errors : undefined };
  }

  /**
   * Reset all customizations for a user
   */
  async resetAllCustomizations(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const settings = await this.getUserSettings(userId);
      settings.coinCustomizations.clear();
      await this.saveSettings(settings);
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}

export default CoinMarketCustomizationService;

