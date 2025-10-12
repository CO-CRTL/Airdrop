import AsyncStorage from '@react-native-async-storage/async-storage';

interface ProModeSettings {
  enabled: boolean;
  colorScheme: 'baby-blue-purple' | 'custom';
  customColors?: {
    primary: string;
    secondary: string;
    accent: string;
  };
  features: {
    fullTickerList: boolean;
    candlestickCharts: boolean;
    volumeOnChart: boolean;
    advancedAnalytics: boolean;
    priorityApiCalls: boolean;
  };
  lastUpdated: string;
}

interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TickerData {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  volume24h: number;
  marketCap: number;
  rank: number;
  votes: number;
  userVoted: boolean;
}

class ProModeService {
  private static instance: ProModeService;
  private settings: ProModeSettings;
  private readonly STORAGE_KEY = 'pro_mode_settings';
  private readonly DEFAULT_COLORS = {
    primary: '#3B82F6', // Baby blue
    secondary: '#8B5CF6', // Purple
    accent: '#10B981' // Green
  };

  static getInstance(): ProModeService {
    if (!ProModeService.instance) {
      ProModeService.instance = new ProModeService();
    }
    return ProModeService.instance;
  }

  private constructor() {
    this.settings = this.getDefaultSettings();
    this.loadSettings();
  }

  private getDefaultSettings(): ProModeSettings {
    return {
      enabled: false,
      colorScheme: 'baby-blue-purple',
      features: {
        fullTickerList: true,
        candlestickCharts: true,
        volumeOnChart: true,
        advancedAnalytics: true,
        priorityApiCalls: true
      },
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.settings = { ...this.settings, ...parsed };
      }
    } catch (error) {
      console.error('Error loading PRO mode settings:', error);
    }
  }

  /**
   * Save settings to storage
   */
  private async saveSettings(): Promise<void> {
    try {
      this.settings.lastUpdated = new Date().toISOString();
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving PRO mode settings:', error);
    }
  }

  /**
   * Enable PRO mode
   */
  async enableProMode(): Promise<void> {
    this.settings.enabled = true;
    await this.saveSettings();
    console.log('PRO mode enabled');
  }

  /**
   * Disable PRO mode
   */
  async disableProMode(): Promise<void> {
    this.settings.enabled = false;
    await this.saveSettings();
    console.log('PRO mode disabled');
  }

  /**
   * Check if PRO mode is enabled
   */
  isProModeEnabled(): boolean {
    return this.settings.enabled;
  }

  /**
   * Toggle PRO mode
   */
  async toggleProMode(): Promise<boolean> {
    if (this.settings.enabled) {
      await this.disableProMode();
    } else {
      await this.enableProMode();
    }
    return this.settings.enabled;
  }

  /**
   * Set color scheme
   */
  async setColorScheme(scheme: 'baby-blue-purple' | 'custom', customColors?: {
    primary: string;
    secondary: string;
    accent: string;
  }): Promise<void> {
    this.settings.colorScheme = scheme;
    if (scheme === 'custom' && customColors) {
      this.settings.customColors = customColors;
    }
    await this.saveSettings();
  }

  /**
   * Get current colors
   */
  getColors(): { primary: string; secondary: string; accent: string } {
    if (this.settings.colorScheme === 'custom' && this.settings.customColors) {
      return this.settings.customColors;
    }
    return this.DEFAULT_COLORS;
  }

  /**
   * Update feature settings
   */
  async updateFeatures(features: Partial<ProModeSettings['features']>): Promise<void> {
    this.settings.features = { ...this.settings.features, ...features };
    await this.saveSettings();
  }

  /**
   * Check if feature is enabled
   */
  isFeatureEnabled(feature: keyof ProModeSettings['features']): boolean {
    return this.settings.enabled && this.settings.features[feature];
  }

  /**
   * Get full ticker list (PRO feature)
   */
  async getFullTickerList(): Promise<TickerData[]> {
    if (!this.isFeatureEnabled('fullTickerList')) {
      return [];
    }

    // This would integrate with your existing ticker service
    // For now, return mock data
    return [
      {
        id: '1',
        symbol: 'ADA',
        name: 'Cardano',
        price: 0.45,
        change24h: 0.02,
        changePercent24h: 4.65,
        volume24h: 500000000,
        marketCap: 15000000000,
        rank: 1,
        votes: 1250,
        userVoted: false
      },
      {
        id: '2',
        symbol: 'CO',
        name: 'Coins Online',
        price: 0.12,
        change24h: -0.01,
        changePercent24h: -7.69,
        volume24h: 25000000,
        marketCap: 120000000,
        rank: 2,
        votes: 890,
        userVoted: true
      }
      // ... more tickers
    ];
  }

  /**
   * Get candlestick chart data (PRO feature)
   */
  async getCandlestickData(symbol: string, timeframe: '1h' | '4h' | '1d' | '1w'): Promise<CandlestickData[]> {
    if (!this.isFeatureEnabled('candlestickCharts')) {
      return [];
    }

    // This would integrate with your chart data service
    // For now, return mock data
    const now = Date.now();
    const data: CandlestickData[] = [];
    
    for (let i = 0; i < 100; i++) {
      const timestamp = now - (i * 60 * 60 * 1000); // 1 hour intervals
      const basePrice = 0.45;
      const volatility = 0.02;
      
      const open = basePrice + (Math.random() - 0.5) * volatility;
      const close = open + (Math.random() - 0.5) * volatility;
      const high = Math.max(open, close) + Math.random() * volatility * 0.5;
      const low = Math.min(open, close) - Math.random() * volatility * 0.5;
      const volume = Math.random() * 1000000;
      
      data.push({
        timestamp,
        open,
        high,
        low,
        close,
        volume
      });
    }
    
    return data.reverse(); // Oldest first
  }

  /**
   * Get volume data for chart (PRO feature)
   */
  async getVolumeData(symbol: string, timeframe: '1h' | '4h' | '1d' | '1w'): Promise<{ timestamp: number; volume: number }[]> {
    if (!this.isFeatureEnabled('volumeOnChart')) {
      return [];
    }

    const candlestickData = await this.getCandlestickData(symbol, timeframe);
    return candlestickData.map(candle => ({
      timestamp: candle.timestamp,
      volume: candle.volume
    }));
  }

  /**
   * Get advanced analytics (PRO feature)
   */
  async getAdvancedAnalytics(symbol: string): Promise<{
    rsi: number;
    macd: { macd: number; signal: number; histogram: number };
    bollingerBands: { upper: number; middle: number; lower: number };
    support: number;
    resistance: number;
  }> {
    if (!this.isFeatureEnabled('advancedAnalytics')) {
      return {
        rsi: 0,
        macd: { macd: 0, signal: 0, histogram: 0 },
        bollingerBands: { upper: 0, middle: 0, lower: 0 },
        support: 0,
        resistance: 0
      };
    }

    // Mock advanced analytics
    return {
      rsi: 45.2,
      macd: { macd: 0.001, signal: 0.0008, histogram: 0.0002 },
      bollingerBands: { upper: 0.48, middle: 0.45, lower: 0.42 },
      support: 0.43,
      resistance: 0.47
    };
  }

  /**
   * Check if API calls should be prioritized (PRO feature)
   */
  shouldPrioritizeApiCalls(): boolean {
    return this.isFeatureEnabled('priorityApiCalls');
  }

  /**
   * Get PRO mode statistics
   */
  getStats(): {
    enabled: boolean;
    featuresEnabled: number;
    totalFeatures: number;
    colorScheme: string;
    lastUpdated: string;
  } {
    const featuresEnabled = Object.values(this.settings.features).filter(Boolean).length;
    const totalFeatures = Object.keys(this.settings.features).length;
    
    return {
      enabled: this.settings.enabled,
      featuresEnabled,
      totalFeatures,
      colorScheme: this.settings.colorScheme,
      lastUpdated: this.settings.lastUpdated
    };
  }

  /**
   * Reset to default settings
   */
  async resetToDefaults(): Promise<void> {
    this.settings = this.getDefaultSettings();
    await this.saveSettings();
  }

  /**
   * Get all settings
   */
  getAllSettings(): ProModeSettings {
    return { ...this.settings };
  }
}

export default ProModeService;
