/**
 * Multi-Provider Service
 * Manages primary + backup providers with OAuth-based switching
 * Option 2: Safe approach - Twitter keeps AWS+GCP, doesn't add Groq
 * Supports Supabase payment model integration
 * Allows both OAuth and manual API key configuration
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CloudProviderKeyManagementService from './CloudProviderKeyManagementService';
import OAuthProviderRequirementService from './OAuthProviderRequirementService';

const client = generateClient<Schema>();

export type CloudProvider = 'aws' | 'gcp' | 'azure' | 'supabase' | 'huawei';
export type OAuthProvider = 'google' | 'twitter' | 'groq' | 'mongodb' | 'netlify' | 'huawei';

export interface ProviderConfig {
  providerId: CloudProvider;
  type: 'primary' | 'backup';
  priority: number; // Lower = higher priority
  enabled: boolean;
  credentials?: {
    apiKey?: string;
    clientId?: string;
    clientSecret?: string;
    endpoint?: string;
    accessToken?: string;
    refreshToken?: string;
  };
  connectedVia?: OAuthProvider | 'manual'; // Which OAuth triggered this or manual setup
  connectedAt?: Date;
  requiresPayment?: boolean; // For Supabase payment tiers
  paymentTier?: 'free' | 'pro' | 'team' | 'enterprise';
}

export interface UserProviderSetup {
  userId: string;
  primaryProvider: CloudProvider;
  backupProviders: CloudProvider[];
  activeProviders: ProviderConfig[];
  oauthConnections: OAuthProvider[];
  unlockedOAuthProviders?: string[]; // All OAuth providers unlocked (when Google OAuth is connected)
  manualProviders: CloudProvider[]; // Providers added manually via API keys
  lastSync: Date;
  syncStrategy: 'merge' | 'primary' | 'backup' | 'conflict-resolution';
  supabasePaymentStatus?: {
    tier: 'free' | 'pro' | 'team' | 'enterprise';
    isActive: boolean;
    expiresAt?: Date;
  };
}

class MultiProviderService {
  private static instance: MultiProviderService;
  
  // OAuth to Provider mapping (Option 2: Safe approach)
  private readonly OAUTH_PROVIDER_MAP: Record<OAuthProvider, CloudProvider[]> = {
    google: ['gcp'], // Google OAuth → adds GCP
    twitter: [], // Twitter OAuth → keeps AWS+GCP (doesn't add new provider)
    groq: [], // Groq can be added manually via API keys
    huawei: ['huawei'], // Huawei OAuth → adds Huawei Cloud (Parent provider)
    mongodb: [], // MongoDB can be added manually via API keys
    netlify: [], // Netlify can be added manually via API keys
  };

  // Supabase payment tiers
  private readonly SUPABASE_TIERS = {
    free: { storage: 500, bandwidth: 2, requests: 50000 },
    pro: { storage: 100, bandwidth: 250, requests: 1000000 },
    team: { storage: 500, bandwidth: 1000, requests: 10000000 },
    enterprise: { storage: -1, bandwidth: -1, requests: -1 }, // Unlimited
  };

  private constructor() {}

  public static getInstance(): MultiProviderService {
    if (!MultiProviderService.instance) {
      MultiProviderService.instance = new MultiProviderService();
    }
    return MultiProviderService.instance;
  }

  /**
   * Initialize providers for new user (wallet creation)
   * All 7 providers initialized: AWS (Primary) + Supabase, GCP, Azure (Backups) + Groq, MongoDB, Netlify (Manual/Disabled)
   */
  async initializeUserProviders(userId: string): Promise<UserProviderSetup> {
    const setup: UserProviderSetup = {
      userId,
      primaryProvider: 'aws',
      backupProviders: ['supabase', 'gcp', 'azure'],
      activeProviders: [
        // AWS (Primary) - Free tier
        {
          providerId: 'aws',
          type: 'primary',
          priority: 1,
          enabled: true,
          connectedVia: 'manual',
          connectedAt: new Date(),
        },
        // Supabase (Backup 1) - Free tier forever
        {
          providerId: 'supabase',
          type: 'backup',
          priority: 2,
          enabled: true,
          connectedVia: 'manual',
          connectedAt: new Date(),
          requiresPayment: false,
          paymentTier: 'free',
        },
        // GCP (Backup 2) - Free tier + $300 credit
        {
          providerId: 'gcp',
          type: 'backup',
          priority: 3,
          enabled: true,
          connectedVia: 'manual',
          connectedAt: new Date(),
        },
        // Azure (Backup 3) - Free tier + always free services
        {
          providerId: 'azure',
          type: 'backup',
          priority: 4,
          enabled: true,
          connectedVia: 'manual',
          connectedAt: new Date(),
        },
        // Groq (Manual - User provides keys)
        {
          providerId: 'groq' as any,
          type: 'backup',
          priority: 5,
          enabled: false, // Disabled until user adds keys
          connectedVia: 'manual',
        },
        // MongoDB (Manual - User provides keys)
        {
          providerId: 'mongodb' as any,
          type: 'backup',
          priority: 6,
          enabled: false, // Disabled until user adds keys
          connectedVia: 'manual',
        },
        // Netlify (Manual - User provides keys)
        {
          providerId: 'netlify' as any,
          type: 'backup',
          priority: 7,
          enabled: false, // Disabled until user adds keys
          connectedVia: 'manual',
        },
      ],
      oauthConnections: [],
      manualProviders: ['aws', 'supabase', 'gcp', 'azure'],
      lastSync: new Date(),
      syncStrategy: 'merge',
      supabasePaymentStatus: {
        tier: 'free',
        isActive: true,
      },
    };

    // Store initial setup
    await this.saveProviderSetup(setup);
    return setup;
  }

  /**
   * Handle OAuth connection and update providers (Option 2 logic)
   * Google OAuth → adds GCP and unlocks all other OAuth providers
   * Twitter OAuth → keeps AWS+GCP (no new provider added)
   */
  async handleOAuthConnection(
    userId: string,
    oauthProvider: OAuthProvider
  ): Promise<UserProviderSetup> {
    const setup = await this.getUserProviderSetup(userId);
    
    // Don't add if already connected
    if (setup.oauthConnections.includes(oauthProvider)) {
      return setup;
    }

    // If Google OAuth is connected, unlock all other OAuth providers
    // This means users can connect to any OAuth provider after connecting Google
    const hasGoogleOAuth = oauthProvider === 'google' || setup.oauthConnections.includes('google');
    if (hasGoogleOAuth) {
      // Define all available OAuth providers (from OAuthService/OAuthProviderConfig)
      const allOAuthProviders = [
        'google', 'microsoft', 'discord', 'github', 'gitbook', 'itch', 'stripe',
        'paypal', 'shopify', 'square', 'twitter', 'facebook', 'instagram', 'threads',
        'messenger', 'whatsapp', 'snapchat', 'reddit', 'twitch', 'unity', 'apple',
        'nordvpn', 'expressvpn', 'protonvpn', 'surfshark', 'mullvad', 'cyberghost',
        // Add all other OAuth providers that exist in the system
      ];
      
      setup.unlockedOAuthProviders = allOAuthProviders;
    }

    // Get providers associated with this OAuth
    const newProviders = this.OAUTH_PROVIDER_MAP[oauthProvider] || [];
    
    // Option 2: Twitter doesn't add new providers, just maintains AWS+GCP
    if (oauthProvider === 'twitter') {
      // Ensure GCP exists if Google was connected
      if (setup.oauthConnections.includes('google')) {
        // Already have AWS+GCP, just add Twitter to connections
        const updatedSetup: UserProviderSetup = {
          ...setup,
          oauthConnections: [...setup.oauthConnections, oauthProvider],
          lastSync: new Date(),
        };
        await this.saveProviderSetup(updatedSetup);
        return updatedSetup;
      }
      // If Google not connected, Twitter alone doesn't add providers
      const updatedSetup: UserProviderSetup = {
        ...setup,
        oauthConnections: [...setup.oauthConnections, oauthProvider],
        lastSync: new Date(),
      };
      await this.saveProviderSetup(updatedSetup);
      return updatedSetup;
    }

    // Add new providers based on OAuth (e.g., Google → GCP)
    const updatedProviders: ProviderConfig[] = [...setup.activeProviders];
    
    for (const providerId of newProviders) {
      // Check if provider already exists
      const exists = updatedProviders.find(p => p.providerId === providerId);
      
      if (!exists) {
        // Determine type: if first OAuth, add as backup; if second, keep as backup
        const isFirstOAuth = setup.oauthConnections.length === 0;
        const newProvider: ProviderConfig = {
          providerId: providerId as CloudProvider,
          type: 'backup', // Always add as backup in Option 2
          priority: updatedProviders.length + 1,
          enabled: true,
          connectedVia: oauthProvider,
          connectedAt: new Date(),
        };
        
        updatedProviders.push(newProvider);
      }
    }

    // Update setup
    const updatedSetup: UserProviderSetup = {
      ...setup,
      activeProviders: updatedProviders,
      oauthConnections: [...setup.oauthConnections, oauthProvider],
      lastSync: new Date(),
    };

    // Reorder providers: AWS primary, others as backups
    this.reorderProviders(updatedSetup);

    await this.saveProviderSetup(updatedSetup);
    return updatedSetup;
  }

  /**
   * Reorder providers based on Option 2 logic
   * AWS always primary, others as backups
   */
  private reorderProviders(setup: UserProviderSetup): void {
    // Ensure AWS is always primary
    setup.activeProviders = setup.activeProviders.map(p => {
      if (p.providerId === 'aws') {
        return { ...p, type: 'primary', priority: 1 };
      }
      return { ...p, type: 'backup', priority: p.priority };
    });

    // Sort by priority
    setup.activeProviders.sort((a, b) => a.priority - b.priority);
    
    // Update primary and backup lists
    const primary = setup.activeProviders.find(p => p.type === 'primary');
    setup.primaryProvider = primary?.providerId || 'aws';
    setup.backupProviders = setup.activeProviders
      .filter(p => p.type === 'backup' && p.enabled)
      .map(p => p.providerId);
  }

  /**
   * Get user's provider setup
   */
  async getUserProviderSetup(userId: string): Promise<UserProviderSetup> {
    try {
      // Try to load from AWS DynamoDB
      const result = await client.models.UserProviderSetup.list({
        filter: { userId: { eq: userId } },
      });

      if (result.data && result.data.length > 0) {
        const data = result.data[0];
        return {
          userId: data.userId,
          primaryProvider: data.primaryProvider as CloudProvider,
          backupProviders: (data.backupProviders || []) as CloudProvider[],
          activeProviders: (data.activeProviders || []) as ProviderConfig[],
          oauthConnections: (data.oauthConnections || []) as OAuthProvider[],
          manualProviders: (data.manualProviders || []) as CloudProvider[],
          lastSync: new Date(data.lastSync),
          syncStrategy: (data.syncStrategy || 'merge') as any,
          supabasePaymentStatus: data.supabasePaymentStatus as any,
        };
      }

      // Initialize if doesn't exist
      return await this.initializeUserProviders(userId);
    } catch (error) {
      console.error('Error getting provider setup:', error);
      // Fallback to local storage
      try {
        const stored = await AsyncStorage.getItem(`provider_setup_${userId}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          return {
            ...parsed,
            lastSync: new Date(parsed.lastSync),
          };
        }
      } catch (e) {
        console.error('Error loading from local storage:', e);
      }
      
      return await this.initializeUserProviders(userId);
    }
  }

  /**
   * Get active providers (primary + backups)
   */
  async getActiveProviders(userId: string): Promise<ProviderConfig[]> {
    const setup = await this.getUserProviderSetup(userId);
    return setup.activeProviders.filter(p => p.enabled);
  }

  /**
   * Get primary provider
   */
  async getPrimaryProvider(userId: string): Promise<CloudProvider> {
    const setup = await this.getUserProviderSetup(userId);
    return setup.primaryProvider || 'aws';
  }

  /**
   * Get backup providers
   */
  async getBackupProviders(userId: string): Promise<CloudProvider[]> {
    const setup = await this.getUserProviderSetup(userId);
    return setup.backupProviders || [];
  }

  /**
   * Add provider via API keys (integrated with key management)
   * Can use existing key OR generate via OAuth
   */
  async addProviderWithKey(params: {
    userId: string;
    providerId: CloudProvider | 'groq' | 'mongodb' | 'netlify';
    method: 'existing_key' | 'oauth_generated';
    apiKey?: string; // For existing_key
    oauthProvider?: string; // For oauth_generated
    lifecycle?: 'standard' | 'extended' | 'operator';
  }): Promise<ProviderConfig> {
    const setup = await this.getUserProviderSetup(params.userId);
    const keyService = CloudProviderKeyManagementService.getInstance();
    
    // Add key through key management service
    const keyResult = await keyService.addProviderKey({
      userId: params.userId,
      provider: params.providerId as any,
      method: params.method,
      apiKey: params.apiKey,
      oauthProvider: params.oauthProvider,
      lifecycle: params.lifecycle,
    });
    
    if (!keyResult.success) {
      throw new Error(keyResult.error || 'Failed to add provider key');
    }
    
    // Check if provider already exists
    const existing = setup.activeProviders.find(
      p => p.providerId === params.providerId
    );

    const credentials = {
      apiKey: keyResult.apiKey || params.apiKey,
    };

    if (existing) {
      // Update credentials and enable provider
      existing.credentials = credentials;
      existing.connectedVia = params.method === 'oauth_generated' 
        ? (params.oauthProvider as OAuthProvider) 
        : 'manual';
      existing.connectedAt = new Date();
      existing.enabled = true;
    } else {
      // Add new provider
      const newProvider: ProviderConfig = {
        providerId: params.providerId as CloudProvider,
        type: 'backup',
        priority: setup.activeProviders.length + 1,
        enabled: true,
        credentials,
        connectedVia: params.method === 'oauth_generated' 
          ? (params.oauthProvider as OAuthProvider) 
          : 'manual',
        connectedAt: new Date(),
      };
      
      setup.activeProviders.push(newProvider);
      if (params.method === 'manual') {
        setup.manualProviders.push(params.providerId as CloudProvider);
      }
    }

    await this.saveProviderSetup(setup);
    
    // Track referral if user signs up via our link
    await this.trackProviderReferral(params.userId, params.providerId as CloudProvider);
    
    return setup.activeProviders.find(p => p.providerId === params.providerId)!;
  }

  /**
   * Add provider manually via API keys (deprecated - use addProviderWithKey)
   * @deprecated Use addProviderWithKey instead
   */
  async addManualProvider(
    userId: string,
    providerId: CloudProvider | 'groq' | 'mongodb' | 'netlify',
    credentials: {
      apiKey?: string;
      clientId?: string;
      clientSecret?: string;
      endpoint?: string;
    }
  ): Promise<ProviderConfig> {
    return this.addProviderWithKey({
      userId,
      providerId,
      method: 'existing_key',
      apiKey: credentials.apiKey,
    });
  }

  /**
   * Update Supabase payment tier
   */
  async updateSupabasePaymentTier(
    userId: string,
    tier: 'free' | 'pro' | 'team' | 'enterprise',
    expiresAt?: Date
  ): Promise<void> {
    const setup = await this.getUserProviderSetup(userId);
    
    // Update Supabase provider config
    const supabaseProvider = setup.activeProviders.find(
      p => p.providerId === 'supabase'
    );
    
    if (supabaseProvider) {
      supabaseProvider.paymentTier = tier;
      supabaseProvider.requiresPayment = tier !== 'free';
    }

    // Update payment status
    setup.supabasePaymentStatus = {
      tier,
      isActive: true,
      expiresAt,
    };

    await this.saveProviderSetup(setup);
  }

  /**
   * Check Supabase limits based on payment tier
   */
  getSupabaseLimits(tier: 'free' | 'pro' | 'team' | 'enterprise') {
    return this.SUPABASE_TIERS[tier];
  }

  /**
   * Check for key expirations and requirement issues
   */
  async checkProviderHealth(userId: string): Promise<{
    expiringKeys: number;
    expiredKeys: number;
    requirementIssues: number;
  }> {
    const keyService = CloudProviderKeyManagementService.getInstance();
    const requirementService = OAuthProviderRequirementService.getInstance();
    
    // Check key expirations
    const expiringNotifications = await keyService.checkKeyExpirations(userId);
    const expiredKeys = expiringNotifications.filter(n => n.daysRemaining <= 0).length;
    const expiringKeys = expiringNotifications.filter(n => n.daysRemaining > 0).length;
    
    // Check requirement issues
    const requirements = await requirementService.getUserRequirementStatus(userId);
    const requirementIssues = requirements.filter(
      r => r.status === 'non_compliant' || r.status === 'suspended'
    ).length;
    
    return {
      expiringKeys,
      expiredKeys,
      requirementIssues,
    };
  }

  /**
   * Save provider setup to storage
   */
  private async saveProviderSetup(setup: UserProviderSetup): Promise<void> {
    try {
      // Save to AWS DynamoDB
      const existing = await client.models.UserProviderSetup.list({
        filter: { userId: { eq: setup.userId } },
      });

      if (existing.data && existing.data.length > 0) {
        await client.models.UserProviderSetup.update({
          id: existing.data[0].id,
          primaryProvider: setup.primaryProvider,
          backupProviders: setup.backupProviders,
          activeProviders: setup.activeProviders,
          oauthConnections: setup.oauthConnections,
          manualProviders: setup.manualProviders,
          lastSync: setup.lastSync.toISOString(),
          syncStrategy: setup.syncStrategy,
          supabasePaymentStatus: setup.supabasePaymentStatus,
        });
      } else {
        await client.models.UserProviderSetup.create({
          userId: setup.userId,
          primaryProvider: setup.primaryProvider,
          backupProviders: setup.backupProviders,
          activeProviders: setup.activeProviders,
          oauthConnections: setup.oauthConnections,
          manualProviders: setup.manualProviders,
          lastSync: setup.lastSync.toISOString(),
          syncStrategy: setup.syncStrategy,
          supabasePaymentStatus: setup.supabasePaymentStatus,
        });
      }
    } catch (error) {
      console.error('Error saving provider setup to AWS:', error);
      // Fallback to local storage
      try {
        await AsyncStorage.setItem(
          `provider_setup_${setup.userId}`,
          JSON.stringify(setup)
        );
      } catch (e) {
        console.error('Error saving to local storage:', e);
      }
    }
  }

  /**
   * Remove provider
   */
  async removeProvider(
    userId: string,
    providerId: CloudProvider
  ): Promise<void> {
    const setup = await this.getUserProviderSetup(userId);
    
    // Don't remove AWS (always required)
    if (providerId === 'aws') {
      throw new Error('Cannot remove AWS provider');
    }

    setup.activeProviders = setup.activeProviders.filter(
      p => p.providerId !== providerId
    );
    
    setup.manualProviders = setup.manualProviders.filter(
      p => p !== providerId
    );

    this.reorderProviders(setup);
    await this.saveProviderSetup(setup);
  }

  /**
   * Swap primary provider (user chooses)
   */
  async swapPrimaryProvider(
    userId: string,
    newPrimary: CloudProvider
  ): Promise<void> {
    const setup = await this.getUserProviderSetup(userId);
    
    // Validate new primary is available
    const available = setup.activeProviders.find(
      p => p.providerId === newPrimary && p.enabled
    );
    
    if (!available) {
      throw new Error(`Provider ${newPrimary} not available or not enabled`);
    }
    
    // Swap providers
    setup.activeProviders = setup.activeProviders.map(p => {
      if (p.providerId === newPrimary) {
        return { ...p, type: 'primary', priority: 1 };
      } else if (p.type === 'primary') {
        return { ...p, type: 'backup', priority: p.priority + 1 };
      }
      return p;
    });
    
    setup.primaryProvider = newPrimary;
    
    // Reorder backups
    this.reorderProviders(setup);
    
    await this.saveProviderSetup(setup);
    
    // Trigger sync to new primary
    const MultiProviderSyncService = require('./MultiProviderSyncService').default;
    const syncService = MultiProviderSyncService.getInstance();
    await syncService.syncUserData(userId, true);
  }

  /**
   * Get referral URL for provider
   */
  getReferralUrl(providerId: CloudProvider | string): string {
    const referralCodes: Record<string, string> = {
      aws: process.env.AWS_REFERRAL_CODE || 'YOUR_AWS_REFERRAL_CODE',
      gcp: process.env.GCP_REFERRAL_CODE || 'YOUR_GCP_REFERRAL_CODE',
      azure: process.env.AZURE_REFERRAL_CODE || 'YOUR_AZURE_REFERRAL_CODE',
      supabase: process.env.SUPABASE_REFERRAL_CODE || 'YOUR_SUPABASE_REFERRAL_CODE',
      groq: process.env.GROQ_REFERRAL_CODE || 'YOUR_GROQ_REFERRAL_CODE',
      mongodb: process.env.MONGODB_REFERRAL_CODE || 'YOUR_MONGODB_REFERRAL_CODE',
      netlify: process.env.NETLIFY_REFERRAL_CODE || 'YOUR_NETLIFY_REFERRAL_CODE',
    };
    
    const baseUrls: Record<string, string> = {
      aws: 'https://aws.amazon.com/activate/',
      gcp: 'https://cloud.google.com/free/',
      azure: 'https://azure.microsoft.com/free/',
      supabase: 'https://supabase.com/dashboard/signup',
      groq: 'https://console.groq.com/signup',
      mongodb: 'https://www.mongodb.com/cloud/atlas/register',
      netlify: 'https://app.netlify.com/signup',
    };
    
    const code = referralCodes[providerId] || '';
    const baseUrl = baseUrls[providerId] || '';
    
    return code && !code.includes('YOUR_') 
      ? `${baseUrl}?ref=${code}` 
      : baseUrl;
  }

  /**
   * Track provider referral signup
   */
  async trackProviderReferral(
    userId: string,
    providerId: CloudProvider,
    referralCode?: string
  ): Promise<void> {
    try {
      await client.models.ProviderReferral.create({
        userId,
        providerId,
        referralCode: referralCode || this.getReferralUrl(providerId).split('ref=')[1] || '',
        signedUpAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error tracking referral:', error);
      // Don't throw - referral tracking shouldn't break flow
    }
  }

  /**
   * Get free tier limits by provider
   */
  getProviderFreeTierLimits(providerId: CloudProvider | string): {
    storage: number; // GB
    requests: number; // per month
    bandwidth: number; // GB per month
  } {
    const limits: Record<string, { storage: number; requests: number; bandwidth: number }> = {
      aws: { storage: 5, requests: 1000000, bandwidth: 20 },
      gcp: { storage: 5, requests: 2000000, bandwidth: 1 },
      azure: { storage: 5, requests: 1000000, bandwidth: 5 },
      supabase: { storage: 0.5, requests: 50000, bandwidth: 2 },
      groq: { storage: 0, requests: 10000, bandwidth: 0 }, // API-based
      mongodb: { storage: 0.512, requests: 0, bandwidth: 0 }, // 512MB free
      netlify: { storage: 0, requests: 125000, bandwidth: 100 }, // 100GB bandwidth
    };
    
    return limits[providerId] || { storage: 0, requests: 0, bandwidth: 0 };
  }

  /**
   * Calculate estimated cost if user exceeds free tier
   */
  calculateEstimatedCost(
    providerId: CloudProvider | string,
    usage: { storage: number; requests: number; bandwidth: number }
  ): number {
    const limits = this.getProviderFreeTierLimits(providerId);
    const pricing: Record<string, { storage: number; requests: number; bandwidth: number }> = {
      aws: { storage: 0.023, requests: 0.25, bandwidth: 0.09 }, // per GB, per million requests, per GB
      gcp: { storage: 0.020, requests: 0.40, bandwidth: 0.12 },
      azure: { storage: 0.018, requests: 0.50, bandwidth: 0.081 },
      supabase: { storage: 0.025, requests: 0.003, bandwidth: 0.09 }, // per GB, per request, per GB
      groq: { storage: 0, requests: 0.00027, bandwidth: 0 }, // per request
      mongodb: { storage: 0.08, requests: 0, bandwidth: 0 }, // per GB
      netlify: { storage: 0, requests: 0.00025, bandwidth: 0 }, // per request
    };
    
    const prices = pricing[providerId] || { storage: 0, requests: 0, bandwidth: 0 };
    
    const storageCost = Math.max(0, (usage.storage - limits.storage) * prices.storage);
    const requestsCost = Math.max(0, ((usage.requests - limits.requests) / 1000000) * prices.requests);
    const bandwidthCost = Math.max(0, (usage.bandwidth - limits.bandwidth) * prices.bandwidth);
    
    return storageCost + requestsCost + bandwidthCost;
  }
}

export default MultiProviderService;

