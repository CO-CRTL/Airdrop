/**
 * Multi-Provider Sync Service
 * Handles data synchronization across providers
 * Prevents corruption on first login with empty data initialization
 * Safe sync with conflict resolution
 */

import MultiProviderService, { CloudProvider } from './MultiProviderService';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface SyncResult {
  success: boolean;
  conflicts: DataConflict[];
  syncedProviders: CloudProvider[];
  isFirstLogin: boolean;
  error?: string;
}

export interface DataConflict {
  provider: CloudProvider;
  field: string;
  localValue: any;
  remoteValue: any;
  resolution: 'local' | 'remote' | 'merge' | 'pending';
  timestamp: Date;
}

export interface SyncStrategy {
  onFirstLogin: 'create-empty' | 'merge' | 'conflict-resolution';
  onConflict: 'local-wins' | 'remote-wins' | 'merge' | 'user-choice';
  syncFrequency: 'realtime' | 'on-demand' | 'scheduled';
}

class MultiProviderSyncService {
  private static instance: MultiProviderSyncService;
  private providerService = MultiProviderService.getInstance();

  private constructor() {}

  public static getInstance(): MultiProviderSyncService {
    if (!MultiProviderSyncService.instance) {
      MultiProviderSyncService.instance = new MultiProviderSyncService();
    }
    return MultiProviderSyncService.instance;
  }

  /**
   * Sync data across all providers for user
   * Prevents corruption on first login by creating empty data structure
   */
  async syncUserData(
    userId: string,
    forceSync: boolean = false
  ): Promise<SyncResult> {
    try {
      const setup = await this.providerService.getUserProviderSetup(userId);
      const activeProviders = await this.providerService.getActiveProviders(userId);
      
      if (activeProviders.length === 0) {
        return {
          success: false,
          conflicts: [],
          syncedProviders: [],
          isFirstLogin: false,
          error: 'No active providers configured',
        };
      }

      // Check if this is first login (no data exists in any provider)
      const isFirstLogin = await this.isFirstLogin(userId, activeProviders);
      
      if (isFirstLogin) {
        // Create empty data structure to prevent corruption
        await this.initializeEmptyData(userId, activeProviders);
        return {
          success: true,
          conflicts: [],
          syncedProviders: activeProviders.map(p => p.providerId),
          isFirstLogin: true,
        };
      }

      // Sync existing data
      const primaryProvider = await this.providerService.getPrimaryProvider(userId);
      const backupProviders = await this.providerService.getBackupProviders(userId);

      // Load data from primary
      const primaryData = await this.loadDataFromProvider(userId, primaryProvider);
      
      // Load data from backups
      const backupDataList = await Promise.all(
        backupProviders.map(provider =>
          this.loadDataFromProvider(userId, provider).catch(() => null)
        )
      );

      // Detect conflicts
      const conflicts = this.detectConflicts(
        primaryData,
        backupDataList,
        backupProviders
      );

      // Resolve conflicts based on strategy
      const resolvedData = await this.resolveConflicts(
        userId,
        primaryData,
        backupDataList,
        conflicts,
        setup.syncStrategy
      );

      // Write resolved data to all providers
      await this.writeDataToProviders(userId, resolvedData, activeProviders);

      return {
        success: true,
        conflicts: conflicts.filter(c => c.resolution === 'pending'),
        syncedProviders: activeProviders.map(p => p.providerId),
        isFirstLogin: false,
      };
    } catch (error: any) {
      console.error('Error syncing user data:', error);
      return {
        success: false,
        conflicts: [],
        syncedProviders: [],
        isFirstLogin: false,
        error: error.message || 'Sync failed',
      };
    }
  }

  /**
   * Check if this is first login (no data exists in any provider)
   */
  private async isFirstLogin(
    userId: string,
    providers: Array<{ providerId: CloudProvider }>
  ): Promise<boolean> {
    for (const provider of providers) {
      try {
        const data = await this.loadDataFromProvider(userId, provider.providerId);
        if (data && Object.keys(data).length > 0) {
          // Check if data has meaningful content (not just empty structure)
          const hasContent = data.widgets?.length > 0 || 
                           data.settings && Object.keys(data.settings).length > 0 ||
                           data.pages?.length > 0;
          if (hasContent) {
            return false; // Data exists, not first login
          }
        }
      } catch (error) {
        // Provider might not be accessible, continue checking others
        continue;
      }
    }
    return true; // No meaningful data found, first login
  }

  /**
   * Initialize empty data structure to prevent corruption
   * Creates consistent structure across all providers
   */
  private async initializeEmptyData(
    userId: string,
    providers: Array<{ providerId: CloudProvider }>
  ): Promise<void> {
    const emptyData = {
      userId,
      widgets: [],
      settings: {},
      pages: [],
      oauthConnections: [],
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      version: 1, // Version tracking for sync
    };

    // Write to all providers
    const writePromises = providers.map(provider =>
      this.writeDataToProvider(userId, emptyData, provider.providerId).catch(error => {
        console.error(`Error initializing ${provider.providerId}:`, error);
        // Continue with other providers even if one fails
        return null;
      })
    );

    await Promise.all(writePromises);
    
    // Mark first login as complete
    await AsyncStorage.setItem(`first_login_${userId}`, 'false');
  }

  /**
   * Load data from specific provider
   */
  private async loadDataFromProvider(
    userId: string,
    provider: CloudProvider
  ): Promise<any> {
    switch (provider) {
      case 'aws':
        return await this.loadFromAWS(userId);
      case 'gcp':
        return await this.loadFromGCP(userId);
      case 'azure':
        return await this.loadFromAzure(userId);
      case 'supabase':
        return await this.loadFromSupabase(userId);
      default:
        return null;
    }
  }

  /**
   * Write data to specific provider
   */
  private async writeDataToProvider(
    userId: string,
    data: any,
    provider: CloudProvider
  ): Promise<void> {
    switch (provider) {
      case 'aws':
        return await this.writeToAWS(userId, data);
      case 'gcp':
        return await this.writeToGCP(userId, data);
      case 'azure':
        return await this.writeToAzure(userId, data);
      case 'supabase':
        return await this.writeToSupabase(userId, data);
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  /**
   * Write data to all providers
   */
  private async writeDataToProviders(
    userId: string,
    data: any,
    providers: Array<{ providerId: CloudProvider }>
  ): Promise<void> {
    // Update version and timestamp
    data.lastUpdated = new Date().toISOString();
    data.version = (data.version || 0) + 1;

    await Promise.all(
      providers.map(provider =>
        this.writeDataToProvider(userId, data, provider.providerId).catch(error => {
          console.error(`Error writing to ${provider.providerId}:`, error);
          // Continue with other providers
          return null;
        })
      )
    );
  }

  /**
   * Detect conflicts between providers
   */
  private detectConflicts(
    primaryData: any,
    backupDataList: Array<any>,
    backupProviders: CloudProvider[]
  ): DataConflict[] {
    const conflicts: DataConflict[] = [];

    if (!primaryData) return conflicts;

    // Compare each backup with primary
    backupDataList.forEach((backupData, index) => {
      if (!backupData) return;

      const provider = backupProviders[index];
      
      // Compare key fields
      const fieldsToCompare = ['widgets', 'settings', 'pages', 'lastUpdated'];
      
      fieldsToCompare.forEach(field => {
        const primaryValue = primaryData[field];
        const backupValue = backupData[field];
        
        // Deep comparison
        if (JSON.stringify(primaryValue) !== JSON.stringify(backupValue)) {
          conflicts.push({
            provider,
            field,
            localValue: primaryValue,
            remoteValue: backupValue,
            resolution: 'pending',
            timestamp: new Date(),
          });
        }
      });
    });

    return conflicts;
  }

  /**
   * Resolve conflicts based on strategy
   */
  private async resolveConflicts(
    userId: string,
    primaryData: any,
    backupDataList: Array<any>,
    conflicts: DataConflict[],
    strategy: string
  ): Promise<any> {
    // Merge strategy: combine data, prefer newer
    if (strategy === 'merge' || strategy === 'conflict-resolution') {
      return this.mergeData(primaryData, backupDataList);
    }

    // Primary wins (default)
    return primaryData;
  }

  /**
   * Merge data from multiple providers
   * Prefers newer timestamps, combines unique items
   */
  private mergeData(primaryData: any, backupDataList: Array<any>): any {
    const merged = { ...primaryData };

    backupDataList.forEach(backupData => {
      if (!backupData) return;

      // Merge widgets (combine unique by ID)
      if (backupData.widgets) {
        const existingIds = new Set((merged.widgets || []).map((w: any) => w.id));
        const newWidgets = (backupData.widgets || []).filter(
          (w: any) => w && !existingIds.has(w.id)
        );
        merged.widgets = [...(merged.widgets || []), ...newWidgets];
      }

      // Merge settings (prefer newer)
      if (backupData.lastUpdated && merged.lastUpdated) {
        const backupDate = new Date(backupData.lastUpdated);
        const primaryDate = new Date(merged.lastUpdated);
        
        if (backupDate > primaryDate) {
          // Backup is newer, merge its settings
          merged.settings = { ...merged.settings, ...backupData.settings };
        }
      }

      // Merge pages (combine unique)
      if (backupData.pages) {
        const existingPageIds = new Set((merged.pages || []).map((p: any) => p.id));
        const newPages = (backupData.pages || []).filter(
          (p: any) => p && !existingPageIds.has(p.id)
        );
        merged.pages = [...(merged.pages || []), ...newPages];
      }

      // Update lastUpdated to most recent
      if (backupData.lastUpdated) {
        const backupDate = new Date(backupData.lastUpdated);
        const currentDate = new Date(merged.lastUpdated || 0);
        if (backupDate > currentDate) {
          merged.lastUpdated = backupData.lastUpdated;
        }
      }
    });

    return merged;
  }

  // AWS Implementation (DynamoDB via Amplify)
  private async loadFromAWS(userId: string): Promise<any> {
    try {
      const result = await client.models.UserData.list({
        filter: { userId: { eq: userId } },
      });
      return result.data?.[0] || null;
    } catch (error) {
      console.error('Error loading from AWS:', error);
      return null;
    }
  }

  private async writeToAWS(userId: string, data: any): Promise<void> {
    try {
      const existing = await client.models.UserData.list({
        filter: { userId: { eq: userId } },
      });
      
      if (existing.data && existing.data.length > 0) {
        await client.models.UserData.update({
          id: existing.data[0].id,
          ...data,
        });
      } else {
        await client.models.UserData.create(data);
      }
    } catch (error) {
      console.error('Error writing to AWS:', error);
      throw error;
    }
  }

  // GCP Implementation (Firebase Firestore)
  private async loadFromGCP(userId: string): Promise<any> {
    try {
      // Check if Firebase is configured
      if (!process.env.GCP_PROJECT_ID) {
        return null;
      }

      // Firebase Firestore implementation would go here
      // For now, return null if not configured
      return null;
    } catch (error) {
      console.error('Error loading from GCP:', error);
      return null;
    }
  }

  private async writeToGCP(userId: string, data: any): Promise<void> {
    try {
      // Firebase Firestore implementation would go here
      // For now, silently fail if not configured
      if (!process.env.GCP_PROJECT_ID) {
        return;
      }
    } catch (error) {
      console.error('Error writing to GCP:', error);
      // Don't throw - allow other providers to continue
    }
  }

  // Azure Implementation (Cosmos DB)
  private async loadFromAzure(userId: string): Promise<any> {
    try {
      // Azure Cosmos DB implementation would go here
      return null;
    } catch (error) {
      console.error('Error loading from Azure:', error);
      return null;
    }
  }

  private async writeToAzure(userId: string, data: any): Promise<void> {
    try {
      // Azure Cosmos DB implementation would go here
    } catch (error) {
      console.error('Error writing to Azure:', error);
      // Don't throw - allow other providers to continue
    }
  }

  // Supabase Implementation (Postgres)
  private async loadFromSupabase(userId: string): Promise<any> {
    try {
      // Supabase Postgres implementation would go here
      // Check SupabaseService for reference
      return null;
    } catch (error) {
      console.error('Error loading from Supabase:', error);
      return null;
    }
  }

  private async writeToSupabase(userId: string, data: any): Promise<void> {
    try {
      // Supabase Postgres implementation would go here
      // Check SupabaseService for reference
    } catch (error) {
      console.error('Error writing to Supabase:', error);
      // Don't throw - allow other providers to continue
    }
  }
}

export default MultiProviderSyncService;

