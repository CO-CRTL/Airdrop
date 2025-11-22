/**
 * Map Provider Service
 * Manages map provider selection and default preferences
 * Waze is set as the default provider
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type MapProvider = 'waze' | 'mapbox' | 'google' | 'apple' | 'here' | 'tomtom';

export interface MapProviderConfig {
  id: MapProvider;
  name: string;
  description: string;
  icon: string;
  color: string;
  supportsNavigation: boolean;
  supportsTraffic: boolean;
  supportsEvents: boolean;
  requiresOAuth: boolean;
  available: boolean;
}

class MapProviderService {
  private static instance: MapProviderService;
  private static readonly DEFAULT_PROVIDER_KEY = 'map_provider_default';
  private static readonly PROVIDER_PREFERENCES_KEY = 'map_provider_preferences';

  private readonly PROVIDERS: Map<MapProvider, MapProviderConfig> = new Map([
    ['waze', {
      id: 'waze',
      name: 'Waze',
      description: 'Real-time traffic, navigation, and community reports',
      icon: 'car',
      color: '#33CCFF',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: false,
      requiresOAuth: false,
      available: true
    }],
    ['mapbox', {
      id: 'mapbox',
      name: 'Mapbox',
      description: 'Advanced mapping with 3D capabilities',
      icon: 'map',
      color: '#000000',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: true,
      requiresOAuth: true,
      available: true
    }],
    ['google', {
      id: 'google',
      name: 'Google Maps',
      description: 'Comprehensive maps with Street View and business data',
      icon: 'map',
      color: '#4285F4',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: true,
      requiresOAuth: true,
      available: true
    }],
    ['apple', {
      id: 'apple',
      name: 'Apple Maps',
      description: 'Native iOS mapping with privacy focus',
      icon: 'logo-apple',
      color: '#000000',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: true,
      requiresOAuth: true,
      available: true
    }],
    ['here', {
      id: 'here',
      name: 'HERE Maps',
      description: 'Professional mapping and navigation services',
      icon: 'map',
      color: '#00AFAA',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: false,
      requiresOAuth: true,
      available: false
    }],
    ['tomtom', {
      id: 'tomtom',
      name: 'TomTom',
      description: 'Real-time traffic and navigation data',
      icon: 'map',
      color: '#FF6B35',
      supportsNavigation: true,
      supportsTraffic: true,
      supportsEvents: false,
      requiresOAuth: true,
      available: false
    }]
  ]);

  private constructor() {}

  public static getInstance(): MapProviderService {
    if (!MapProviderService.instance) {
      MapProviderService.instance = new MapProviderService();
    }
    return MapProviderService.instance;
  }

  /**
   * Get all available map providers
   */
  public getAllProviders(): MapProviderConfig[] {
    return Array.from(this.PROVIDERS.values());
  }

  /**
   * Get available providers only
   */
  public getAvailableProviders(): MapProviderConfig[] {
    return Array.from(this.PROVIDERS.values()).filter(p => p.available);
  }

  /**
   * Get provider configuration
   */
  public getProvider(id: MapProvider): MapProviderConfig | undefined {
    return this.PROVIDERS.get(id);
  }

  /**
   * Get default map provider (Waze by default)
   */
  public async getDefaultProvider(): Promise<MapProvider> {
    try {
      const provider = await AsyncStorage.getItem(MapProviderService.DEFAULT_PROVIDER_KEY);
      return (provider as MapProvider) || 'waze'; // Default to Waze
    } catch (error) {
      console.error('Error getting default map provider:', error);
      return 'waze';
    }
  }

  /**
   * Set default map provider
   */
  public async setDefaultProvider(provider: MapProvider): Promise<void> {
    try {
      const config = this.PROVIDERS.get(provider);
      if (!config || !config.available) {
        throw new Error(`Provider ${provider} is not available`);
      }
      await AsyncStorage.setItem(MapProviderService.DEFAULT_PROVIDER_KEY, provider);
    } catch (error) {
      console.error('Error setting default map provider:', error);
      throw error;
    }
  }

  /**
   * Get user preferences for providers
   */
  public async getProviderPreferences(): Promise<{
    defaultProvider: MapProvider;
    enabledProviders: MapProvider[];
    preferences: Record<MapProvider, {
      enabled: boolean;
      priority: number;
    }>;
  }> {
    try {
      const data = await AsyncStorage.getItem(MapProviderService.PROVIDER_PREFERENCES_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error getting provider preferences:', error);
    }

    // Default preferences - Waze as default, all available providers enabled
    const defaultProvider = await this.getDefaultProvider();
    const availableProviders = this.getAvailableProviders().map(p => p.id);
    
    const preferences: Record<MapProvider, { enabled: boolean; priority: number }> = {};
    availableProviders.forEach((provider, index) => {
      preferences[provider] = {
        enabled: true,
        priority: provider === defaultProvider ? 0 : index + 1
      };
    });

    return {
      defaultProvider,
      enabledProviders: availableProviders,
      preferences
    };
  }

  /**
   * Update provider preferences
   */
  public async updateProviderPreferences(preferences: {
    defaultProvider?: MapProvider;
    enabledProviders?: MapProvider[];
    preferences?: Partial<Record<MapProvider, { enabled: boolean; priority: number }>>;
  }): Promise<void> {
    try {
      const current = await this.getProviderPreferences();
      
      if (preferences.defaultProvider) {
        await this.setDefaultProvider(preferences.defaultProvider);
        current.defaultProvider = preferences.defaultProvider;
      }

      if (preferences.enabledProviders) {
        current.enabledProviders = preferences.enabledProviders;
      }

      if (preferences.preferences) {
        current.preferences = {
          ...current.preferences,
          ...preferences.preferences
        };
      }

      await AsyncStorage.setItem(
        MapProviderService.PROVIDER_PREFERENCES_KEY,
        JSON.stringify(current)
      );
    } catch (error) {
      console.error('Error updating provider preferences:', error);
      throw error;
    }
  }

  /**
   * Check if provider is enabled
   */
  public async isProviderEnabled(provider: MapProvider): Promise<boolean> {
    const prefs = await this.getProviderPreferences();
    return prefs.enabledProviders.includes(provider);
  }

  /**
   * Get navigation URL for provider
   */
  public getNavigationUrl(provider: MapProvider, destination: { lat: number; lng: number } | string): string {
    const config = this.PROVIDERS.get(provider);
    if (!config) {
      throw new Error(`Provider ${provider} not found`);
    }

    switch (provider) {
      case 'waze':
        if (typeof destination === 'string') {
          return `https://waze.com/ul?q=${encodeURIComponent(destination)}`;
        }
        return `https://waze.com/ul?ll=${destination.lat},${destination.lng}&navigate=yes`;
      
      case 'google':
        if (typeof destination === 'string') {
          return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
        }
        return `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`;
      
      case 'apple':
        if (typeof destination === 'string') {
          return `https://maps.apple.com/?q=${encodeURIComponent(destination)}`;
        }
        return `https://maps.apple.com/?daddr=${destination.lat},${destination.lng}`;
      
      case 'mapbox':
        if (typeof destination === 'string') {
          return `https://api.mapbox.com/directions/v5/mapbox/driving/${destination}`;
        }
        return `https://api.mapbox.com/directions/v5/mapbox/driving/${destination.lng},${destination.lat}`;
      
      default:
        if (typeof destination === 'string') {
          return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
        }
        return `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`;
    }
  }
}

export default MapProviderService;
































