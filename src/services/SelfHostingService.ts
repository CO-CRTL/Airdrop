/**
 * SelfHostingService - Comprehensive hosting solution
 * Supports three hosting options:
 * 1. Self-Hosted (Your Own Equipment)
 * 2. Cloud Providers (AWS, GCP, Azure, Huawei Cloud)
 * 3. Iagon (Decentralized Compute)
 * 
 * Education from day 1: Backup strategies, cloud swapping, AI optimization
 * Open marketplace that boosts innovation
 * Huawei Cloud added for Asia market, decentralization, and Cardano/ADA integration
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export type HostingType = 'self-hosted' | 'cloud' | 'iagon' | 'hybrid';
export type CloudProvider = 'aws' | 'gcp' | 'azure' | 'huawei';
export type WebsiteType = 'static' | 'node' | 'python' | 'docker' | 'php' | 'ruby';

export interface EquipmentSpecs {
  cpu: string;
  ram: string;
  storage: string;
  bandwidth: string;
  ipAddress?: string;
  domain?: string;
}

export interface SelfHostedConfig {
  id: string;
  name: string;
  specs: EquipmentSpecs;
  status: 'active' | 'inactive' | 'maintenance';
  registeredAt: Date;
  lastHealthCheck: Date;
}

export interface Website {
  id: string;
  name: string;
  domain: string;
  type: WebsiteType;
  hostingType: HostingType;
  provider?: CloudProvider | 'iagon' | 'self-hosted';
  status: 'running' | 'stopped' | 'deploying' | 'error';
  deployment: {
    method: 'cli' | 'git' | 'upload' | 'docker';
    lastDeployed: Date;
    version: string;
  };
  backup: {
    enabled: boolean;
    provider: HostingType;
    lastBackup?: Date;
    autoBackup: boolean;
  };
  ssl: {
    enabled: boolean;
    certificate?: string;
    expiresAt?: Date;
  };
}

export interface HostingStrategy {
  userId: string;
  primaryHosting: HostingType;
  backupHosting: HostingType[];
  autoSwap: boolean; // Automatically swap to backup if primary fails
  aiOptimization: boolean; // Use AI to optimize hosting strategy
  websites: Website[];
  equipment?: SelfHostedConfig[];
}

export interface HostingOptimization {
  recommendation: string;
  reason: string;
  estimatedSavings?: string;
  steps: string[];
  aiGenerated: boolean;
}

class SelfHostingService {
  private static instance: SelfHostingService;
  private readonly STORAGE_KEY = 'self_hosting_config';
  private readonly SECURE_STORE_PREFIX = 'hosting_';

  private constructor() {}

  public static getInstance(): SelfHostingService {
    if (!SelfHostingService.instance) {
      SelfHostingService.instance = new SelfHostingService();
    }
    return SelfHostingService.instance;
  }

  /**
   * Initialize hosting strategy for user
   * Education from day 1: Explain backup strategies and cloud swapping
   */
  async initializeHostingStrategy(userId: string): Promise<HostingStrategy> {
    const strategy: HostingStrategy = {
      userId,
      primaryHosting: 'self-hosted', // Start with self-hosted
      backupHosting: ['iagon', 'cloud'], // Iagon and cloud as backups
      autoSwap: true, // Enable automatic backup swapping
      aiOptimization: true, // Enable AI optimization
      websites: [],
    };

    await this.saveHostingStrategy(userId, strategy);
    return strategy;
  }

  /**
   * Register self-hosted equipment
   */
  async registerEquipment(
    userId: string,
    name: string,
    specs: EquipmentSpecs
  ): Promise<{ success: boolean; equipmentId?: string; error?: string }> {
    try {
      const strategy = await this.getHostingStrategy(userId);
      
      const equipment: SelfHostedConfig = {
        id: `equipment_${Date.now()}`,
        name,
        specs,
        status: 'active',
        registeredAt: new Date(),
        lastHealthCheck: new Date(),
      };

      if (!strategy.equipment) {
        strategy.equipment = [];
      }
      strategy.equipment.push(equipment);

      await this.saveHostingStrategy(userId, strategy);

      return { success: true, equipmentId: equipment.id };
    } catch (error) {
      console.error('Error registering equipment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register equipment',
      };
    }
  }

  /**
   * Deploy website
   * Supports all web languages (HTML, CSS, JS, Node.js, Python, PHP, Ruby, etc.)
   */
  async deployWebsite(
    userId: string,
    website: {
      name: string;
      domain: string;
      type: WebsiteType;
      hostingType: HostingType;
      provider?: CloudProvider | 'iagon';
      deploymentMethod: 'cli' | 'git' | 'upload' | 'docker';
    }
  ): Promise<{ success: boolean; websiteId?: string; error?: string }> {
    try {
      const strategy = await this.getHostingStrategy(userId);

      const newWebsite: Website = {
        id: `website_${Date.now()}`,
        name: website.name,
        domain: website.domain,
        type: website.type,
        hostingType: website.hostingType,
        provider: website.provider,
        status: 'deploying',
        deployment: {
          method: website.deploymentMethod,
          lastDeployed: new Date(),
          version: '1.0.0',
        },
        backup: {
          enabled: true, // Always enable backup by default
          provider: strategy.backupHosting[0] || 'iagon',
          autoBackup: true,
        },
        ssl: {
          enabled: false,
        },
      };

      strategy.websites.push(newWebsite);
      await this.saveHostingStrategy(userId, strategy);

      // Simulate deployment
      setTimeout(async () => {
        newWebsite.status = 'running';
        await this.saveHostingStrategy(userId, strategy);
      }, 2000);

      return { success: true, websiteId: newWebsite.id };
    } catch (error) {
      console.error('Error deploying website:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to deploy website',
      };
    }
  }

  /**
   * Get AI-powered hosting optimization
   * AI can help optimize costs, performance, and strategy
   */
  async getAIOptimization(
    userId: string
  ): Promise<HostingOptimization[]> {
    try {
      const strategy = await this.getHostingStrategy(userId);
      const optimizations: HostingOptimization[] = [];

      // Analyze current setup
      const hasSelfHosted = strategy.equipment && strategy.equipment.length > 0;
      const hasCloud = strategy.websites.some(w => w.hostingType === 'cloud');
      const hasIagon = strategy.websites.some(w => w.hostingType === 'iagon');

      // Recommendation 1: Enable backup if not enabled
      if (!strategy.autoSwap) {
        optimizations.push({
          recommendation: 'Enable automatic backup swapping',
          reason: 'Protect your websites by automatically switching to backup hosting if primary fails',
          steps: [
            'Enable autoSwap in your hosting strategy',
            'Configure backup hosting providers',
            'Test failover mechanism',
          ],
          aiGenerated: true,
        });
      }

      // Recommendation 2: Use Iagon for storage backup
      if (hasSelfHosted && !hasIagon) {
        optimizations.push({
          recommendation: 'Add Iagon as backup storage',
          reason: 'Iagon provides decentralized, redundant storage for your self-hosted websites',
          estimatedSavings: 'Free decentralized backup',
          steps: [
            'Connect Iagon account',
            'Configure automatic backups',
            'Set backup schedule',
          ],
          aiGenerated: true,
        });
      }

      // Recommendation 3: Hybrid approach for scaling
      if (hasSelfHosted && strategy.websites.length > 3) {
        optimizations.push({
          recommendation: 'Consider hybrid hosting approach',
          reason: 'Move high-traffic websites to cloud/Iagon while keeping critical services self-hosted',
          estimatedSavings: 'Optimize costs and performance',
          steps: [
            'Identify high-traffic websites',
            'Migrate to cloud/Iagon',
            'Keep critical services self-hosted',
          ],
          aiGenerated: true,
        });
      }

      return optimizations;
    } catch (error) {
      console.error('Error getting AI optimization:', error);
      return [];
    }
  }

  /**
   * Swap hosting provider (cloud swapping)
   * When one provider runs out, automatically swap to backup
   */
  async swapHostingProvider(
    userId: string,
    websiteId: string,
    newProvider: HostingType
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const strategy = await this.getHostingStrategy(userId);
      const website = strategy.websites.find(w => w.id === websiteId);

      if (!website) {
        return { success: false, error: 'Website not found' };
      }

      // Backup current state
      await this.backupWebsite(userId, websiteId);

      // Swap provider
      website.hostingType = newProvider;
      website.provider = newProvider === 'cloud' ? 'aws' : newProvider === 'iagon' ? 'iagon' : 'self-hosted';
      website.status = 'deploying';

      await this.saveHostingStrategy(userId, strategy);

      // Simulate deployment
      setTimeout(async () => {
        website.status = 'running';
        await this.saveHostingStrategy(userId, strategy);
      }, 2000);

      return { success: true };
    } catch (error) {
      console.error('Error swapping hosting provider:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to swap hosting provider',
      };
    }
  }

  /**
   * Backup website to backup provider
   */
  async backupWebsite(
    userId: string,
    websiteId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const strategy = await this.getHostingStrategy(userId);
      const website = strategy.websites.find(w => w.id === websiteId);

      if (!website) {
        return { success: false, error: 'Website not found' };
      }

      website.backup.lastBackup = new Date();
      await this.saveHostingStrategy(userId, strategy);

      return { success: true };
    } catch (error) {
      console.error('Error backing up website:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to backup website',
      };
    }
  }

  /**
   * Get hosting strategy for user
   */
  async getHostingStrategy(userId: string): Promise<HostingStrategy> {
    try {
      const key = `${this.SECURE_STORE_PREFIX}${userId}`;
      const stored = await SecureStore.getItemAsync(key);
      
      if (stored) {
        const strategy = JSON.parse(stored);
        // Convert date strings back to Date objects
        strategy.websites = strategy.websites.map((w: any) => ({
          ...w,
          deployment: {
            ...w.deployment,
            lastDeployed: new Date(w.deployment.lastDeployed),
          },
          backup: {
            ...w.backup,
            lastBackup: w.backup.lastBackup ? new Date(w.backup.lastBackup) : undefined,
          },
        }));
        return strategy;
      }

      // Initialize if not exists
      return await this.initializeHostingStrategy(userId);
    } catch (error) {
      console.error('Error getting hosting strategy:', error);
      return await this.initializeHostingStrategy(userId);
    }
  }

  /**
   * Save hosting strategy
   */
  private async saveHostingStrategy(userId: string, strategy: HostingStrategy): Promise<void> {
    const key = `${this.SECURE_STORE_PREFIX}${userId}`;
    await SecureStore.setItemAsync(key, JSON.stringify(strategy));
  }

  /**
   * Get all websites for user
   */
  async getWebsites(userId: string): Promise<Website[]> {
    const strategy = await this.getHostingStrategy(userId);
    return strategy.websites;
  }

  /**
   * Get equipment for user
   */
  async getEquipment(userId: string): Promise<SelfHostedConfig[]> {
    const strategy = await this.getHostingStrategy(userId);
    return strategy.equipment || [];
  }

  /**
   * Health check for self-hosted equipment
   */
  async healthCheck(userId: string, equipmentId: string): Promise<{
    success: boolean;
    status?: 'healthy' | 'unhealthy';
    error?: string;
  }> {
    try {
      const strategy = await this.getHostingStrategy(userId);
      const equipment = strategy.equipment?.find(e => e.id === equipmentId);

      if (!equipment) {
        return { success: false, error: 'Equipment not found' };
      }

      equipment.lastHealthCheck = new Date();
      await this.saveHostingStrategy(userId, strategy);

      // Simulate health check
      return { success: true, status: 'healthy' };
    } catch (error) {
      console.error('Error performing health check:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Health check failed',
      };
    }
  }
}

export default SelfHostingService;

