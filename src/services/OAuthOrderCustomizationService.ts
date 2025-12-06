/**
 * OAuth Order Customization Service
 * Allows users to customize the order of 4 OAuth providers (or on-chain) 
 * when designing on Creative and API calls
 * Supports "For" and "Real" sections
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type OAuthOrderSection = 'for' | 'real';

export interface OAuthOrderConfig {
  userId: string;
  section: OAuthOrderSection;
  providers: string[]; // Up to 4 OAuth provider IDs or 'on-chain'
  order: number[]; // Order indices
  createdAt: Date;
  updatedAt: Date;
}

export interface APIOAuthOrderConfig {
  apiKey: string;
  section: OAuthOrderSection;
  providers: string[];
  order: number[];
  createdAt: Date;
  updatedAt: Date;
}

class OAuthOrderCustomizationService {
  private static instance: OAuthOrderCustomizationService;
  private userConfigs: Map<string, OAuthOrderConfig> = new Map(); // userId_section -> config
  private apiConfigs: Map<string, APIOAuthOrderConfig> = new Map(); // apiKey_section -> config

  private constructor() {}

  public static getInstance(): OAuthOrderCustomizationService {
    if (!OAuthOrderCustomizationService.instance) {
      OAuthOrderCustomizationService.instance = new OAuthOrderCustomizationService();
    }
    return OAuthOrderCustomizationService.instance;
  }

  /**
   * Save OAuth order for user (Creative screen)
   */
  async saveUserOAuthOrder(
    userId: string,
    section: OAuthOrderSection,
    providers: string[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate: must be exactly 4 providers or 'on-chain'
      if (providers.length !== 4 && !providers.includes('on-chain')) {
        return {
          success: false,
          error: 'Must specify exactly 4 OAuth providers or include "on-chain"',
        };
      }

      // Validate: if not all 'on-chain', must be valid OAuth provider IDs
      const validProviders = providers.filter(p => p !== 'on-chain');
      if (validProviders.length > 0) {
        // Validate against OAuth provider config
        const { OAUTH_PROVIDERS } = await import('../config/OAuthProviderConfig');
        const validProviderIds = OAUTH_PROVIDERS.map(p => p.id);
        const invalidProviders = validProviders.filter(p => !validProviderIds.includes(p));
        
        if (invalidProviders.length > 0) {
          return {
            success: false,
            error: `Invalid OAuth providers: ${invalidProviders.join(', ')}`,
          };
        }
      }

      const configKey = `${userId}_${section}`;
      const now = new Date();

      const config: OAuthOrderConfig = {
        userId,
        section,
        providers,
        order: providers.map((_, index) => index), // Default order
        createdAt: this.userConfigs.get(configKey)?.createdAt || now,
        updatedAt: now,
      };

      this.userConfigs.set(configKey, config);
      await this.saveUserConfigToStorage(userId, section, config);

      return { success: true };
    } catch (error) {
      console.error('Error saving user OAuth order:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save OAuth order',
      };
    }
  }

  /**
   * Get OAuth order for user (Creative screen)
   */
  async getUserOAuthOrder(
    userId: string,
    section: OAuthOrderSection
  ): Promise<OAuthOrderConfig | null> {
    try {
      const configKey = `${userId}_${section}`;
      
      // Check in-memory cache first
      if (this.userConfigs.has(configKey)) {
        return this.userConfigs.get(configKey)!;
      }

      // Load from storage
      const config = await this.loadUserConfigFromStorage(userId, section);
      if (config) {
        this.userConfigs.set(configKey, config);
        return config;
      }

      return null;
    } catch (error) {
      console.error('Error getting user OAuth order:', error);
      return null;
    }
  }

  /**
   * Update OAuth provider order (reorder)
   */
  async updateOAuthOrder(
    userId: string,
    section: OAuthOrderSection,
    newOrder: number[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = await this.getUserOAuthOrder(userId, section);
      if (!config) {
        return {
          success: false,
          error: 'OAuth order configuration not found',
        };
      }

      // Validate order indices
      if (newOrder.length !== config.providers.length) {
        return {
          success: false,
          error: 'Order length must match providers length',
        };
      }

      const sortedOrder = [...newOrder].sort((a, b) => a - b);
      const expectedOrder = config.providers.map((_, i) => i);
      if (JSON.stringify(sortedOrder) !== JSON.stringify(expectedOrder)) {
        return {
          success: false,
          error: 'Invalid order indices',
        };
      }

      config.order = newOrder;
      config.updatedAt = new Date();

      const configKey = `${userId}_${section}`;
      this.userConfigs.set(configKey, config);
      await this.saveUserConfigToStorage(userId, section, config);

      return { success: true };
    } catch (error) {
      console.error('Error updating OAuth order:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update OAuth order',
      };
    }
  }

  /**
   * Save OAuth order for API key (API calls)
   */
  async saveAPIOAuthOrder(
    apiKey: string,
    section: OAuthOrderSection,
    providers: string[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Same validation as user config
      if (providers.length !== 4 && !providers.includes('on-chain')) {
        return {
          success: false,
          error: 'Must specify exactly 4 OAuth providers or include "on-chain"',
        };
      }

      const validProviders = providers.filter(p => p !== 'on-chain');
      if (validProviders.length > 0) {
        const { OAUTH_PROVIDERS } = await import('../config/OAuthProviderConfig');
        const validProviderIds = OAUTH_PROVIDERS.map(p => p.id);
        const invalidProviders = validProviders.filter(p => !validProviderIds.includes(p));
        
        if (invalidProviders.length > 0) {
          return {
            success: false,
            error: `Invalid OAuth providers: ${invalidProviders.join(', ')}`,
          };
        }
      }

      const configKey = `${apiKey}_${section}`;
      const now = new Date();

      const config: APIOAuthOrderConfig = {
        apiKey,
        section,
        providers,
        order: providers.map((_, index) => index),
        createdAt: this.apiConfigs.get(configKey)?.createdAt || now,
        updatedAt: now,
      };

      this.apiConfigs.set(configKey, config);
      await this.saveAPIConfigToStorage(apiKey, section, config);

      return { success: true };
    } catch (error) {
      console.error('Error saving API OAuth order:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save API OAuth order',
      };
    }
  }

  /**
   * Get OAuth order for API key (API calls)
   */
  async getAPIOAuthOrder(
    apiKey: string,
    section: OAuthOrderSection
  ): Promise<APIOAuthOrderConfig | null> {
    try {
      const configKey = `${apiKey}_${section}`;
      
      if (this.apiConfigs.has(configKey)) {
        return this.apiConfigs.get(configKey)!;
      }

      const config = await this.loadAPIConfigFromStorage(apiKey, section);
      if (config) {
        this.apiConfigs.set(configKey, config);
        return config;
      }

      return null;
    } catch (error) {
      console.error('Error getting API OAuth order:', error);
      return null;
    }
  }

  /**
   * Get ordered providers for a section (user or API)
   */
  async getOrderedProviders(
    userIdOrApiKey: string,
    section: OAuthOrderSection,
    isApiKey: boolean = false
  ): Promise<string[]> {
    try {
      const config = isApiKey
        ? await this.getAPIOAuthOrder(userIdOrApiKey, section)
        : await this.getUserOAuthOrder(userIdOrApiKey, section);

      if (!config) {
        return [];
      }

      // Apply order
      const orderedProviders: string[] = [];
      config.order.forEach((index) => {
        orderedProviders.push(config.providers[index]);
      });

      return orderedProviders;
    } catch (error) {
      console.error('Error getting ordered providers:', error);
      return [];
    }
  }

  // Storage methods
  private async saveUserConfigToStorage(
    userId: string,
    section: OAuthOrderSection,
    config: OAuthOrderConfig
  ): Promise<void> {
    try {
      const key = `oauth_order_${userId}_${section}`;
      await AsyncStorage.setItem(key, JSON.stringify(config));
    } catch (error) {
      console.error('Error saving user config to storage:', error);
    }
  }

  private async loadUserConfigFromStorage(
    userId: string,
    section: OAuthOrderSection
  ): Promise<OAuthOrderConfig | null> {
    try {
      const key = `oauth_order_${userId}_${section}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const config = JSON.parse(data);
        config.createdAt = new Date(config.createdAt);
        config.updatedAt = new Date(config.updatedAt);
        return config;
      }
      return null;
    } catch (error) {
      console.error('Error loading user config from storage:', error);
      return null;
    }
  }

  private async saveAPIConfigToStorage(
    apiKey: string,
    section: OAuthOrderSection,
    config: APIOAuthOrderConfig
  ): Promise<void> {
    try {
      const key = `oauth_order_api_${apiKey}_${section}`;
      await AsyncStorage.setItem(key, JSON.stringify(config));
    } catch (error) {
      console.error('Error saving API config to storage:', error);
    }
  }

  private async loadAPIConfigFromStorage(
    apiKey: string,
    section: OAuthOrderSection
  ): Promise<APIOAuthOrderConfig | null> {
    try {
      const key = `oauth_order_api_${apiKey}_${section}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const config = JSON.parse(data);
        config.createdAt = new Date(config.createdAt);
        config.updatedAt = new Date(config.updatedAt);
        return config;
      }
      return null;
    } catch (error) {
      console.error('Error loading API config from storage:', error);
      return null;
    }
  }
}

export default OAuthOrderCustomizationService.getInstance();

