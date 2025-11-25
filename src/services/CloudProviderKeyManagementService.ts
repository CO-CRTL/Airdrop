/**
 * Cloud Provider Key Management Service
 * Manages API keys for cloud providers with extended lifecycle
 * Handles key expiration and OAuth provider notifications
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import NotificationService from './NotificationService';
import OAuthService from './OAuthService';

const client = generateClient<Schema>();

export interface CloudProviderKey {
  keyId: string;
  userId: string;
  provider: 'aws' | 'gcp' | 'azure' | 'supabase' | 'huawei' | 'iagon';
  apiKey: string;
  accessToken?: string;
  refreshToken?: string;
  method: 'existing_key' | 'oauth_generated';
  oauthProvider?: string; // OAuth provider that generated the key
  createdAt: Date;
  expiresAt: Date;
  lifecycle: 'standard' | 'extended' | 'operator'; // Higher lifecycle for operator keys
  status: 'active' | 'expiring_soon' | 'expired' | 'revoked';
  lastUsed: Date;
}

export interface KeyExpirationNotification {
  keyId: string;
  userId: string;
  provider: string;
  expiresAt: Date;
  daysRemaining: number;
  oauthProvider?: string;
  actionRequired: 'renew' | 'contact_oauth_provider';
}

class CloudProviderKeyManagementService {
  private static instance: CloudProviderKeyManagementService;
  private keys: Map<string, CloudProviderKey> = new Map();
  private readonly EXPIRATION_WARNING_DAYS = 30; // Warn 30 days before expiration
  private readonly EXTENDED_LIFECYCLE_DAYS = 365; // Extended keys last 1 year
  private readonly OPERATOR_LIFECYCLE_DAYS = 730; // Operator keys last 2 years

  private constructor() {}

  public static getInstance(): CloudProviderKeyManagementService {
    if (!CloudProviderKeyManagementService.instance) {
      CloudProviderKeyManagementService.instance = new CloudProviderKeyManagementService();
    }
    return CloudProviderKeyManagementService.instance;
  }

  /**
   * Add cloud provider key
   * Can connect via existing key OR sign up via OAuth to generate fresh key
   */
  async addProviderKey(params: {
    userId: string;
    provider: CloudProviderKey['provider'];
    method: 'existing_key' | 'oauth_generated';
    apiKey?: string; // For existing_key
    accessToken?: string;
    refreshToken?: string;
    oauthProvider?: string; // For oauth_generated
    lifecycle?: CloudProviderKey['lifecycle'];
  }): Promise<{ 
    success: boolean; 
    keyId?: string;
    apiKey?: string; // Generated key if OAuth
    expiresAt?: Date;
    error?: string 
  }> {
    try {
      let apiKey: string;
      let expiresAt: Date;
      
      if (params.method === 'existing_key') {
        if (!params.apiKey) {
          return { success: false, error: 'API key required for existing_key method' };
        }
        
        apiKey = params.apiKey;
        // Existing keys get standard lifecycle
        expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 90); // 90 days default
      } else {
        // OAuth generated - create fresh key on cloud
        if (!params.oauthProvider) {
          return { success: false, error: 'OAuth provider required for oauth_generated method' };
        }
        
        const keyResult = await this.generateKeyViaOAuth(
          params.userId,
          params.provider,
          params.oauthProvider,
          params.lifecycle || 'extended'
        );
        
        if (!keyResult.success || !keyResult.apiKey) {
          return { 
            success: false, 
            error: keyResult.error || 'Failed to generate key via OAuth' 
          };
        }
        
        apiKey = keyResult.apiKey;
        expiresAt = keyResult.expiresAt;
      }
      
      // Calculate expiration based on lifecycle
      const lifecycle = params.lifecycle || (params.method === 'oauth_generated' ? 'extended' : 'standard');
      expiresAt = this.calculateExpirationDate(lifecycle);
      
      const keyId = `key_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const key: CloudProviderKey = {
        keyId,
        userId: params.userId,
        provider: params.provider,
        apiKey,
        accessToken: params.accessToken,
        refreshToken: params.refreshToken,
        method: params.method,
        oauthProvider: params.oauthProvider,
        createdAt: new Date(),
        expiresAt,
        lifecycle,
        status: 'active',
        lastUsed: new Date(),
      };
      
      await this.saveKey(key);
      
      return {
        success: true,
        keyId,
        apiKey: params.method === 'oauth_generated' ? apiKey : undefined,
        expiresAt,
      };
    } catch (error) {
      console.error('Error adding provider key:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add provider key',
      };
    }
  }

  /**
   * Generate key via OAuth on cloud provider
   */
  private async generateKeyViaOAuth(
    userId: string,
    provider: CloudProviderKey['provider'],
    oauthProvider: string,
    lifecycle: CloudProviderKey['lifecycle']
  ): Promise<{ 
    success: boolean; 
    apiKey?: string; 
    expiresAt?: Date;
    error?: string 
  }> {
    try {
      // Get OAuth token
      const oauthService = OAuthService.getInstance();
      let oauthToken: string;
      
      // Authenticate with OAuth provider
      switch (oauthProvider) {
        case 'google':
          const googleResult = await oauthService.signInWithGoogle();
          if (!googleResult.success || !googleResult.user) {
            return { success: false, error: 'Google OAuth failed' };
          }
          oauthToken = googleResult.user.id; // Use user ID as token identifier
          break;
        case 'discord':
          const discordResult = await oauthService.signInWithDiscord();
          if (!discordResult.success || !discordResult.user) {
            return { success: false, error: 'Discord OAuth failed' };
          }
          oauthToken = discordResult.user.id;
          break;
        default:
          return { success: false, error: 'Unsupported OAuth provider' };
      }
      
      // Call cloud provider API to generate key
      const providerAPI = this.getProviderAPI(provider);
      const keyResult = await providerAPI.generateKey({
        userId,
        oauthProvider,
        oauthToken,
        lifecycle,
      });
      
      if (!keyResult.success || !keyResult.apiKey) {
        return { success: false, error: keyResult.error || 'Failed to generate key' };
      }
      
      return {
        success: true,
        apiKey: keyResult.apiKey,
        expiresAt: keyResult.expiresAt,
      };
    } catch (error) {
      console.error('Error generating key via OAuth:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Key generation failed',
      };
    }
  }

  /**
   * Calculate expiration date based on lifecycle
   */
  private calculateExpirationDate(lifecycle: CloudProviderKey['lifecycle']): Date {
    const expiresAt = new Date();
    
    switch (lifecycle) {
      case 'standard':
        expiresAt.setDate(expiresAt.getDate() + 90); // 90 days
        break;
      case 'extended':
        expiresAt.setDate(expiresAt.getDate() + this.EXTENDED_LIFECYCLE_DAYS); // 1 year
        break;
      case 'operator':
        expiresAt.setDate(expiresAt.getDate() + this.OPERATOR_LIFECYCLE_DAYS); // 2 years
        break;
    }
    
    return expiresAt;
  }

  /**
   * Check for expiring keys and send notifications
   */
  async checkKeyExpirations(userId: string): Promise<KeyExpirationNotification[]> {
    const userKeys = await this.getUserKeys(userId);
    const notifications: KeyExpirationNotification[] = [];
    const now = new Date();
    
    for (const key of userKeys) {
      if (key.status === 'expired' || key.status === 'revoked') {
        continue;
      }
      
      const daysRemaining = Math.ceil(
        (key.expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
      );
      
      // Check if expiring soon
      if (daysRemaining <= this.EXPIRATION_WARNING_DAYS && daysRemaining > 0) {
        notifications.push({
          keyId: key.keyId,
          userId: key.userId,
          provider: key.provider,
          expiresAt: key.expiresAt,
          daysRemaining,
          oauthProvider: key.oauthProvider,
          actionRequired: key.method === 'oauth_generated' 
            ? 'contact_oauth_provider' 
            : 'renew',
        });
        
        // Update key status
        key.status = 'expiring_soon';
        await this.saveKey(key);
      }
      
      // Check if expired
      if (daysRemaining <= 0) {
        key.status = 'expired';
        await this.saveKey(key);
        
        // Send notification to contact OAuth provider
        await this.notifyKeyExpired(key);
      }
    }
    
    return notifications;
  }

  /**
   * Notify user when key expires - must contact OAuth provider
   */
  private async notifyKeyExpired(key: CloudProviderKey): Promise<void> {
    const notificationService = NotificationService.getInstance();
    
    const message = key.method === 'oauth_generated'
      ? `Your ${key.provider} API key has expired. Please contact your ${key.oauthProvider} OAuth provider to renew it.`
      : `Your ${key.provider} API key has expired. Please renew it through your provider.`;
    
    await notificationService.sendNotification(
      key.userId,
      'warning',
      'API Key Expired',
      message,
      {
        keyId: key.keyId,
        provider: key.provider,
        oauthProvider: key.oauthProvider,
        action: 'contact_oauth_provider',
      }
    );
  }

  /**
   * Get user's keys
   */
  async getUserKeys(userId: string): Promise<CloudProviderKey[]> {
    const userKeys: CloudProviderKey[] = [];
    
    // Load from memory
    for (const [keyId, key] of this.keys.entries()) {
      if (key.userId === userId) {
        userKeys.push(key);
      }
    }
    
    // Load from database
    try {
      const result = await client.models.CloudProviderKey.list({
        filter: { userId: { eq: userId } },
      });
      
      for (const data of result.data || []) {
        const existing = userKeys.find(k => k.keyId === data.keyId);
        if (!existing) {
          userKeys.push({
            keyId: data.keyId,
            userId: data.userId,
            provider: data.provider as any,
            apiKey: data.apiKey,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            method: data.method as any,
            oauthProvider: data.oauthProvider,
            createdAt: new Date(data.createdAt),
            expiresAt: new Date(data.expiresAt),
            lifecycle: data.lifecycle as any,
            status: data.status as any,
            lastUsed: new Date(data.lastUsed),
          });
        }
      }
    } catch (error) {
      console.error('Error loading keys from database:', error);
    }
    
    return userKeys;
  }

  /**
   * Save key
   */
  private async saveKey(key: CloudProviderKey): Promise<void> {
    this.keys.set(key.keyId, key);
    
    // Save to database
    try {
      await client.models.CloudProviderKey.create({
        keyId: key.keyId,
        userId: key.userId,
        provider: key.provider,
        apiKey: key.apiKey,
        accessToken: key.accessToken,
        refreshToken: key.refreshToken,
        method: key.method,
        oauthProvider: key.oauthProvider,
        createdAt: key.createdAt.toISOString(),
        expiresAt: key.expiresAt.toISOString(),
        lifecycle: key.lifecycle,
        status: key.status,
        lastUsed: key.lastUsed.toISOString(),
      });
    } catch (error) {
      console.error('Error saving key to database:', error);
    }
  }

  /**
   * Get provider API interface
   */
  private getProviderAPI(provider: CloudProviderKey['provider']): any {
    // In production, this would return actual provider API clients
    return {
      generateKey: async (params: any) => {
        // Simulate API key generation
        const apiKey = `${provider}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + (params.lifecycle === 'operator' ? 730 : 365));
        
        return {
          success: true,
          apiKey,
          expiresAt,
        };
      },
    };
  }
}

export default CloudProviderKeyManagementService.getInstance();


