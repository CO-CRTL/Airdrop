/**
 * PlatformAnalyticsService - Comprehensive platform analytics
 * Tracks: On-chain data, Provider stats, Energy analytics, Platform interactions, Sign-ups
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import { getCurrentUser } from 'aws-amplify/auth';
import BlockfrostService from './BlockfrostService';
import TaptoolsService from './TapToolsService';
import WalletStatsService from './WalletStatsService';
import GlobalStatsService from './GlobalStatsService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface PlatformAnalytics {
  // On-chain data
  onChain: {
    cardano: {
      totalTransactions: number;
      totalVolumeADA: number;
      activeAddresses: number;
      stakePoolCount: number;
      totalStakedADA: number;
      epochProgress: number;
      treasuryBalanceADA: number;
      blockHeight: number;
      avgBlockTime: number;
    };
    ergo: {
      totalTransactions: number;
      totalVolume: number;
      activeAddresses: number;
      networkHashrate: number;
      blockHeight: number;
      avgBlockTime: number;
      treasuryBalance: number;
    };
    otherChains: Record<string, {
      name: string;
      transactions: number;
      volume: number;
      activeAddresses: number;
      status: 'active' | 'inactive' | 'maintenance';
    }>;
  };
  
  // Provider stats
  providers: {
    energy: {
      totalProviders: number;
      activeConnections: number;
      totalEnergySaved: number; // kWh
      totalQPEarned: number;
      byProvider: Record<string, {
        name: string;
        connections: number;
        energySaved: number;
        qpEarned: number;
      }>;
    };
    oauth: {
      totalProviders: number;
      activeConnections: number;
      allTimeConnections: number;
      byProvider: Record<string, {
        name: string;
        connections: number;
        last24hConnections: number;
        popularityRank: number;
        percentageOfTotal: number;
      }>;
      top5: Array<{
        providerId: string;
        name: string;
        connections: number;
        percentage: number;
      }>;
      realTimeStats: {
        connectionsLastHour: number;
        trendingProviders: string[];
      };
      epochStats?: {
        currentEpoch: number;
        epochConnections: number;
        byProvider: Record<string, number>;
      };
    };
    health: {
      totalProviders: number;
      activeConnections: number;
      byProvider: Record<string, {
        name: string;
        connections: number;
        dataPoints: number;
      }>;
    };
    music: {
      totalProviders: number;
      activeConnections: number;
      totalMinutesListened: number;
      byProvider: Record<string, {
        name: string;
        connections: number;
        minutesListened: number;
      }>;
    };
  };
  
  // Platform analytics
  platform: {
    interactions: {
      totalInteractions: number;
      last24hInteractions: number;
      byType: Record<string, number>;
      byCategory: Record<string, number>;
    };
    signUps: {
      totalSignUps: number;
      last24hSignUps: number;
      last7dSignUps: number;
      last30dSignUps: number;
      byMethod: Record<string, number>;
      byProvider: Record<string, number>;
    };
    wallets: {
      allTimeWalletsCreated: number;
      walletsConnectedLast24h: number;
      byChain: Record<string, number>;
      byWalletType: Record<string, number>;
    };
    users: {
      totalActiveUsers: number;
      last24hActiveUsers: number;
      totalMiningSessions: number;
      totalOnlineTime: number; // minutes
    };
  };
  
  // Energy analytics
  energy: {
    totalQPEarned: number;
    totalEnergySaved: number; // kWh
    totalAppliances: number;
    activeAppliances: number;
    byApplianceType: Record<string, {
      count: number;
      totalQPEarned: number;
      energySaved: number;
    }>;
    byProvider: Record<string, {
      connections: number;
      totalQPEarned: number;
      energySaved: number;
    }>;
  };
  
  lastUpdated: string;
}

export interface InteractionLog {
  userId: string;
  interactionType: string;
  category: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface SignUpLog {
  userId: string;
  signUpMethod: 'email' | 'oauth' | 'wallet';
  provider?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

class PlatformAnalyticsService {
  private static instance: PlatformAnalyticsService;
  private readonly CACHE_KEY = 'platform_analytics_cache';
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): PlatformAnalyticsService {
    if (!PlatformAnalyticsService.instance) {
      PlatformAnalyticsService.instance = new PlatformAnalyticsService();
    }
    return PlatformAnalyticsService.instance;
  }

  /**
   * Get comprehensive platform analytics
   */
  async getPlatformAnalytics(): Promise<PlatformAnalytics> {
    try {
      // Check cache first
      const cached = await this.getCachedAnalytics();
      if (cached) {
        return cached;
      }

      // Fetch all analytics in parallel
      const [
        onChainData,
        providerStats,
        platformMetrics,
        energyAnalytics,
      ] = await Promise.all([
        this.getOnChainAnalytics(),
        this.getProviderStats(),
        this.getPlatformMetrics(),
        this.getEnergyAnalytics(),
      ]);

      const analytics: PlatformAnalytics = {
        onChain: onChainData,
        providers: providerStats,
        platform: platformMetrics,
        energy: energyAnalytics,
        lastUpdated: new Date().toISOString(),
      };

      // Cache the results
      await this.setCachedAnalytics(analytics);

      return analytics;
    } catch (error) {
      console.error('Error getting platform analytics:', error);
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Get on-chain analytics from Blockfrost and TapTools
   */
  private async getOnChainAnalytics(): Promise<PlatformAnalytics['onChain']> {
    try {
      // Get Cardano data from Blockfrost
      const [latestEpoch, latestBlock] = await Promise.all([
        BlockfrostService.getLatestEpoch().catch(() => null),
        BlockfrostService.getLatestBlock().catch(() => null),
      ]);

      // Get Cardano analytics
      const cardano = {
        totalTransactions: latestBlock?.tx_count || 0,
        totalVolumeADA: 0, // Would need to aggregate from transaction history
        activeAddresses: 0, // Would need to query unique addresses
        stakePoolCount: 3000, // From Blockfrost or known data
        totalStakedADA: 15000000000, // Approximate
        epochProgress: latestEpoch ? await this.calculateEpochProgress(latestEpoch) : 0,
        treasuryBalanceADA: 1500000000, // Approximate
        blockHeight: latestBlock?.height || 0,
        avgBlockTime: 20, // Cardano average block time in seconds
      };

      // Ergo analytics (would need Ergo API integration)
      const ergo = {
        totalTransactions: 0,
        totalVolume: 0,
        activeAddresses: 0,
        networkHashrate: 0,
        blockHeight: 0,
        avgBlockTime: 120, // Ergo average block time
        treasuryBalance: 0,
      };

      // Other chains
      const otherChains: PlatformAnalytics['onChain']['otherChains'] = {
        ethereum: {
          name: 'Ethereum',
          transactions: 0,
          volume: 0,
          activeAddresses: 0,
          status: 'active',
        },
        solana: {
          name: 'Solana',
          transactions: 0,
          volume: 0,
          activeAddresses: 0,
          status: 'active',
        },
      };

      return { cardano, ergo, otherChains };
    } catch (error) {
      console.error('Error getting on-chain analytics:', error);
      return this.getDefaultOnChainAnalytics();
    }
  }

  /**
   * Calculate epoch progress from epoch data
   */
  private async calculateEpochProgress(epoch: any): Promise<number> {
    try {
      const now = Date.now();
      const startTime = epoch.start_time * 1000;
      const endTime = epoch.end_time * 1000;
      const progress = ((now - startTime) / (endTime - startTime)) * 100;
      return Math.min(100, Math.max(0, progress));
    } catch {
      return 0;
    }
  }

  /**
   * Get provider statistics
   */
  private async getProviderStats(): Promise<PlatformAnalytics['providers']> {
    try {
      // Import services dynamically
      const { default: UtilityProviderService } = await import('./UtilityProviderService');
      const { default: HealthService } = await import('./HealthService');
      const { default: MusicStreamingService } = await import('./MusicStreamingService');

      const utilityService = UtilityProviderService.getInstance();
      const healthService = HealthService.getInstance();
      const musicService = MusicStreamingService.getInstance();

      // Get OAuth connections
      const oauthConnections = await this.getOAuthConnections();
      
      // Get energy providers
      const energyProviders = await this.getEnergyProviderStats(utilityService);
      
      // Get health providers
      const healthProviders = await this.getHealthProviderStats(healthService);
      
      // Get music providers
      const musicProviders = await this.getMusicProviderStats(musicService);

      return {
        energy: energyProviders,
        oauth: oauthConnections,
        health: healthProviders,
        music: musicProviders,
      };
    } catch (error) {
      console.error('Error getting provider stats:', error);
      return this.getDefaultProviderStats();
    }
  }

  /**
   * Get OAuth provider connections with popularity tracking
   */
  private async getOAuthConnections(): Promise<PlatformAnalytics['providers']['oauth']> {
    try {
      const connections = await client.models.OAuthConnection.list({
        limit: 10000,
      });

      const byProvider: Record<string, {
        name: string;
        connections: number;
        last24hConnections: number;
        popularityRank: number;
        percentageOfTotal: number;
      }> = {};

      const now = Date.now();
      const last24h = now - 24 * 60 * 60 * 1000;
      const lastHour = now - 60 * 60 * 1000;

      let allTimeConnections = 0;
      let connectionsLastHour = 0;
      const hourlyConnections: Record<string, number> = {};

      connections.data?.forEach((conn) => {
        const provider = conn.provider || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            name: provider,
            connections: 0,
            last24hConnections: 0,
            popularityRank: 0,
            percentageOfTotal: 0,
          };
          hourlyConnections[provider] = 0;
        }
        
        byProvider[provider].connections += 1;
        allTimeConnections += 1;
        
        const connectedAt = new Date(conn.connectedAt).getTime();
        if (connectedAt >= last24h) {
          byProvider[provider].last24hConnections += 1;
        }
        if (connectedAt >= lastHour) {
          connectionsLastHour += 1;
          hourlyConnections[provider] = (hourlyConnections[provider] || 0) + 1;
        }
      });

      // Calculate percentages and rank
      const providerArray = Object.entries(byProvider).map(([id, data]) => ({
        id,
        ...data,
      }));

      // Sort by connections (descending) and assign rank
      providerArray.sort((a, b) => b.connections - a.connections);
      
      providerArray.forEach((provider, index) => {
        byProvider[provider.id] = {
          ...provider,
          popularityRank: index + 1,
          percentageOfTotal: allTimeConnections > 0 ? (provider.connections / allTimeConnections) * 100 : 0,
        };
      });

      // Get top 5
      const top5 = providerArray.slice(0, 5).map(p => ({
        providerId: p.id,
        name: p.name,
        connections: p.connections,
        percentage: p.percentageOfTotal,
      }));

      // Get trending providers (most connections in last hour)
      const trendingProviders = Object.entries(hourlyConnections)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id]) => id);

      // Get current epoch stats
      const epochService = await import('./RealTimeEpochService');
      const epochData = epochService.default.getInstance().getEpochData();
      const currentEpoch = epochData?.currentEpoch || 0;

      // Count connections in current epoch (5-day window)
      const epochStart = epochData?.epochStartTime || (now - 5 * 24 * 60 * 60 * 1000);
      const epochConnections = connections.data?.filter(conn => {
        const connectedAt = new Date(conn.connectedAt).getTime();
        return connectedAt >= epochStart;
      }).length || 0;

      const epochByProvider: Record<string, number> = {};
      connections.data?.forEach((conn) => {
        const connectedAt = new Date(conn.connectedAt).getTime();
        if (connectedAt >= epochStart) {
          const provider = conn.provider || 'unknown';
          epochByProvider[provider] = (epochByProvider[provider] || 0) + 1;
        }
      });

      const totalProviders = Object.keys(byProvider).length;
      const activeConnections = connections.data?.length || 0;

      return {
        totalProviders,
        activeConnections,
        allTimeConnections,
        byProvider,
        top5,
        realTimeStats: {
          connectionsLastHour,
          trendingProviders,
        },
        epochStats: {
          currentEpoch,
          epochConnections,
          byProvider: epochByProvider,
        },
      };
    } catch (error) {
      console.error('Error getting OAuth connections:', error);
      return {
        totalProviders: 0,
        activeConnections: 0,
        allTimeConnections: 0,
        byProvider: {},
        top5: [],
        realTimeStats: {
          connectionsLastHour: 0,
          trendingProviders: [],
        },
      };
    }
  }

  /**
   * Get energy provider stats
   */
  private async getEnergyProviderStats(utilityService: any): Promise<PlatformAnalytics['providers']['energy']> {
    try {
      const utilities = await utilityService.getConnectedUtilities();
      const energyUtilities = utilities.filter((u: any) => u.type === 'energy');

      const byProvider: Record<string, {
        name: string;
        connections: number;
        energySaved: number;
        qpEarned: number;
      }> = {};

      energyUtilities.forEach((util: any) => {
        const provider = util.providerId || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            name: util.providerName || provider,
            connections: 0,
            energySaved: 0,
            qpEarned: 0,
          };
        }
        byProvider[provider].connections += 1;
      });

      // Get total QP and energy saved from HouseholdApplianceService
      const { default: HouseholdApplianceService } = await import('./HouseholdApplianceService');
      const applianceService = HouseholdApplianceService.getInstance();
      
      // Aggregate from appliances (would need to query all users' appliances)
      // For now, return structure
      return {
        totalProviders: Object.keys(byProvider).length,
        activeConnections: energyUtilities.length,
        totalEnergySaved: 0, // Would aggregate from appliances
        totalQPEarned: 0, // Would aggregate from appliances
        byProvider,
      };
    } catch (error) {
      console.error('Error getting energy provider stats:', error);
      return {
        totalProviders: 0,
        activeConnections: 0,
        totalEnergySaved: 0,
        totalQPEarned: 0,
        byProvider: {},
      };
    }
  }

  /**
   * Get health provider stats
   */
  private async getHealthProviderStats(healthService: any): Promise<PlatformAnalytics['providers']['health']> {
    try {
      // Get all health data sources
      const healthData = await healthService.getHealthData('user1'); // Would need to aggregate across all users
      
      const byProvider: Record<string, {
        name: string;
        connections: number;
        dataPoints: number;
      }> = {};

      healthData.forEach((data: any) => {
        const provider = data.provider || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            name: provider,
            connections: 0,
            dataPoints: 0,
          };
        }
        byProvider[provider].dataPoints += 1;
      });

      // Count unique connections per provider
      const uniqueConnections = new Set<string>();
      healthData.forEach((data: any) => {
        if (data.sourceId) {
          uniqueConnections.add(`${data.provider}_${data.sourceId}`);
        }
      });

      Object.keys(byProvider).forEach((provider) => {
        byProvider[provider].connections = Array.from(uniqueConnections).filter(
          (conn) => conn.startsWith(provider)
        ).length;
      });

      return {
        totalProviders: Object.keys(byProvider).length,
        activeConnections: uniqueConnections.size,
        byProvider,
      };
    } catch (error) {
      console.error('Error getting health provider stats:', error);
      return {
        totalProviders: 0,
        activeConnections: 0,
        byProvider: {},
      };
    }
  }

  /**
   * Get music provider stats
   */
  private async getMusicProviderStats(musicService: any): Promise<PlatformAnalytics['providers']['music']> {
    try {
      const platforms = await musicService.getConnectedPlatforms('user1'); // Would need to aggregate
      
      const byProvider: Record<string, {
        name: string;
        connections: number;
        minutesListened: number;
      }> = {};

      platforms.forEach((platform: any) => {
        const provider = platform.platform || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            name: provider,
            connections: 0,
            minutesListened: 0,
          };
        }
        byProvider[provider].connections += 1;
      });

      return {
        totalProviders: Object.keys(byProvider).length,
        activeConnections: platforms.length,
        totalMinutesListened: 0, // Would aggregate from listening sessions
        byProvider,
      };
    } catch (error) {
      console.error('Error getting music provider stats:', error);
      return {
        totalProviders: 0,
        activeConnections: 0,
        totalMinutesListened: 0,
        byProvider: {},
      };
    }
  }

  /**
   * Get platform metrics (interactions, sign-ups, users, wallets)
   */
  private async getPlatformMetrics(): Promise<PlatformAnalytics['platform']> {
    try {
      const [
        walletStats,
        globalStats,
        interactions,
        signUps,
      ] = await Promise.all([
        WalletStatsService.getInstance().getWalletStats(),
        GlobalStatsService.getInstance().getGlobalStats(),
        this.getInteractionStats(),
        this.getSignUpStats(),
      ]);

      // Get user stats
      const users = await this.getUserStats();

      return {
        interactions,
        signUps,
        wallets: {
          allTimeWalletsCreated: walletStats.allTimeWalletsCreated,
          walletsConnectedLast24h: walletStats.walletsConnectedLast24h,
          byChain: walletStats.byChain || {},
          byWalletType: walletStats.byWalletType || {},
        },
        users,
      };
    } catch (error) {
      console.error('Error getting platform metrics:', error);
      return this.getDefaultPlatformMetrics();
    }
  }

  /**
   * Get interaction statistics
   */
  private async getInteractionStats(): Promise<PlatformAnalytics['platform']['interactions']> {
    try {
      // Get interactions from ActivityLog
      const now = Date.now();
      const last24h = new Date(now - 24 * 60 * 60 * 1000);

      const allLogs = await client.models.ActivityLog.list({
        limit: 10000,
      });

      const byType: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      let last24hCount = 0;

      allLogs.data?.forEach((log) => {
        const activity = log.activity || 'unknown';
        const category = this.categorizeActivity(activity);
        
        byType[activity] = (byType[activity] || 0) + 1;
        byCategory[category] = (byCategory[category] || 0) + 1;

        const createdAt = new Date(log.createdAt).getTime();
        if (createdAt >= last24h.getTime()) {
          last24hCount += 1;
        }
      });

      return {
        totalInteractions: allLogs.data?.length || 0,
        last24hInteractions: last24hCount,
        byType,
        byCategory,
      };
    } catch (error) {
      console.error('Error getting interaction stats:', error);
      return {
        totalInteractions: 0,
        last24hInteractions: 0,
        byType: {},
        byCategory: {},
      };
    }
  }

  /**
   * Categorize activity into categories
   */
  private categorizeActivity(activity: string): string {
    const lower = activity.toLowerCase();
    if (lower.includes('mining') || lower.includes('mine')) return 'mining';
    if (lower.includes('login') || lower.includes('sign')) return 'authentication';
    if (lower.includes('upload') || lower.includes('content')) return 'content';
    if (lower.includes('wallet') || lower.includes('connect')) return 'wallet';
    if (lower.includes('oauth') || lower.includes('provider')) return 'provider';
    if (lower.includes('health') || lower.includes('fitness')) return 'health';
    if (lower.includes('music') || lower.includes('listen')) return 'music';
    if (lower.includes('energy') || lower.includes('appliance')) return 'energy';
    return 'other';
  }

  /**
   * Get sign-up statistics
   */
  private async getSignUpStats(): Promise<PlatformAnalytics['platform']['signUps']> {
    try {
      // Get all users
      const allUsers = await client.models.User.list({
        limit: 10000,
      });

      const now = Date.now();
      const last24h = now - 24 * 60 * 60 * 1000;
      const last7d = now - 7 * 24 * 60 * 60 * 1000;
      const last30d = now - 30 * 24 * 60 * 60 * 1000;

      const byMethod: Record<string, number> = {};
      const byProvider: Record<string, number> = {};
      let last24hCount = 0;
      let last7dCount = 0;
      let last30dCount = 0;

      // Also check WalletConnectionLog for wallet-based sign-ups
      const walletLogs = await client.models.WalletConnectionLog.list({
        limit: 10000,
      });

      // Track unique wallet addresses as sign-ups
      const uniqueWallets = new Set<string>();
      walletLogs.data?.forEach((log) => {
        if (log.walletAddress) {
          uniqueWallets.add(log.walletAddress);
          const connectedAt = new Date(log.connectedAt).getTime();
          if (connectedAt >= last24h) {
            last24hCount += 1;
          }
          if (connectedAt >= last7d) {
            last7dCount += 1;
          }
          if (connectedAt >= last30d) {
            last30dCount += 1;
          }

          // Track by wallet type
          const walletType = log.walletType || 'unknown';
          byMethod[walletType] = (byMethod[walletType] || 0) + 1;
        }
      });

      // Count email sign-ups from User model (users without wallet are email sign-ups)
      const emailSignUps = allUsers.data?.filter((user) => !user.walletAddress).length || 0;
      byMethod['email'] = emailSignUps;

      // Count OAuth sign-ups from OAuthConnection
      const oauthConnections = await client.models.OAuthConnection.list({
        limit: 10000,
      });

      oauthConnections.data?.forEach((conn) => {
        const provider = conn.provider || 'unknown';
        byProvider[provider] = (byProvider[provider] || 0) + 1;
        byMethod['oauth'] = (byMethod['oauth'] || 0) + 1;
      });

      return {
        totalSignUps: uniqueWallets.size + emailSignUps + (byMethod['oauth'] || 0),
        last24hSignUps: last24hCount,
        last7dSignUps: last7dCount,
        last30dSignUps: last30dCount,
        byMethod,
        byProvider,
      };
    } catch (error) {
      console.error('Error getting sign-up stats:', error);
      return {
        totalSignUps: 0,
        last24hSignUps: 0,
        last7dSignUps: 0,
        last30dSignUps: 0,
        byMethod: {},
        byProvider: {},
      };
    }
  }

  /**
   * Get user statistics
   */
  private async getUserStats(): Promise<PlatformAnalytics['platform']['users']> {
    try {
      const allUsers = await client.models.User.list({
        limit: 10000,
      });

      const now = Date.now();
      const last24h = now - 24 * 60 * 60 * 1000;

      // Get active users (users with recent activity)
      const activeUsers = new Set<string>();
      const miningSessions = await client.models.MiningSession.list({
        limit: 10000,
      });

      let totalOnlineTime = 0;
      miningSessions.data?.forEach((session) => {
        if (session.userId) {
          activeUsers.add(session.userId);
          if (session.onlineTime) {
            totalOnlineTime += session.onlineTime;
          }
        }
      });

      // Count users active in last 24h
      const last24hActive = new Set<string>();
      const activityLogs = await client.models.ActivityLog.list({
        filter: {
          createdAt: {
            ge: new Date(last24h).toISOString(),
          },
        },
        limit: 10000,
      });

      activityLogs.data?.forEach((log) => {
        if (log.userId) {
          last24hActive.add(log.userId);
        }
      });

      return {
        totalActiveUsers: activeUsers.size,
        last24hActiveUsers: last24hActive.size,
        totalMiningSessions: miningSessions.data?.length || 0,
        totalOnlineTime, // in minutes
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        totalActiveUsers: 0,
        last24hActiveUsers: 0,
        totalMiningSessions: 0,
        totalOnlineTime: 0,
      };
    }
  }

  /**
   * Get energy analytics
   */
  private async getEnergyAnalytics(): Promise<PlatformAnalytics['energy']> {
    try {
      const { default: HouseholdApplianceService } = await import('./HouseholdApplianceService');
      const { default: UtilityProviderService } = await import('./UtilityProviderService');
      const applianceService = HouseholdApplianceService.getInstance();
      const utilityService = UtilityProviderService.getInstance();

      // Get all users (would need pagination in production)
      const allUsers = await client.models.User.list({
        limit: 10000,
      });

      const byApplianceType: Record<string, {
        count: number;
        totalQPEarned: number;
        energySaved: number;
      }> = {};

      const byProvider: Record<string, {
        connections: number;
        totalQPEarned: number;
        energySaved: number;
      }> = {};

      let totalQPEarned = 0;
      let totalEnergySaved = 0;
      let totalAppliances = 0;
      let activeAppliances = 0;

      // Aggregate from all users' appliances
      for (const user of allUsers.data || []) {
        if (!user.userId) continue;

        try {
          const appliances = await applianceService.getUserAppliances(user.userId);
          totalAppliances += appliances.length;
          activeAppliances += appliances.filter(a => a.isConnected && a.status === 'active').length;

          for (const appliance of appliances) {
            // Aggregate by appliance type
            const type = appliance.type || 'unknown';
            if (!byApplianceType[type]) {
              byApplianceType[type] = {
                count: 0,
                totalQPEarned: 0,
                energySaved: 0,
              };
            }
            byApplianceType[type].count += 1;
            byApplianceType[type].totalQPEarned += appliance.totalQPEarned;
            byApplianceType[type].energySaved += 0; // Would need to aggregate from activities

            totalQPEarned += appliance.totalQPEarned;

            // Aggregate by provider
            if (appliance.metadata?.integration) {
              const provider = appliance.metadata.integration;
              if (!byProvider[provider]) {
                byProvider[provider] = {
                  connections: 0,
                  totalQPEarned: 0,
                  energySaved: 0,
                };
              }
              byProvider[provider].connections += 1;
              byProvider[provider].totalQPEarned += appliance.totalQPEarned;
            }
          }

          // Get appliance earnings for more accurate data
          const earnings = await applianceService.getApplianceEarnings(user.userId, 'monthly');
          earnings.forEach((earning) => {
            totalEnergySaved += earning.energySaved || 0;
          });
        } catch (error) {
          console.error(`Error processing appliances for user ${user.userId}:`, error);
          // Continue with next user
        }
      }

      // Also get provider stats from utility connections
      const utilities = await utilityService.getConnectedUtilities();
      const energyUtilities = utilities.filter((u: any) => u.type === 'energy');
      
      energyUtilities.forEach((util: any) => {
        const provider = util.providerId || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            connections: 0,
            totalQPEarned: 0,
            energySaved: 0,
          };
        }
        byProvider[provider].connections += 1;
      });

      return {
        totalQPEarned,
        totalEnergySaved,
        totalAppliances,
        activeAppliances,
        byApplianceType,
        byProvider,
      };
    } catch (error) {
      console.error('Error getting energy analytics:', error);
      return {
        totalQPEarned: 0,
        totalEnergySaved: 0,
        totalAppliances: 0,
        activeAppliances: 0,
        byApplianceType: {},
        byProvider: {},
      };
    }
  }

  /**
   * Log a platform interaction
   */
  async logInteraction(
    userId: string,
    interactionType: string,
    category?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      await client.models.ActivityLog.create({
        userId,
        activity: interactionType,
        createdAt: new Date().toISOString(),
      });

      // Invalidate cache
      await this.clearCache();
    } catch (error) {
      console.error('Error logging interaction:', error);
    }
  }

  /**
   * Log a sign-up
   */
  async logSignUp(
    userId: string,
    signUpMethod: 'email' | 'oauth' | 'wallet',
    provider?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      // Update GlobalStats
      await GlobalStatsService.getInstance().incrementStats({
        totalNewUsers: 1,
      });

      // Removed OAuth connection logging - no user data storage
      // OAuth connections are handled by partner providers

      // Invalidate cache
      await this.clearCache();
    } catch (error) {
      console.error('Error logging sign-up:', error);
    }
  }

  /**
   * Cache management
   */
  private async getCachedAnalytics(): Promise<PlatformAnalytics | null> {
    try {
      const cached = await AsyncStorage.getItem(this.CACHE_KEY);
      if (!cached) return null;

      const parsed = JSON.parse(cached);
      const age = Date.now() - parsed.timestamp;

      if (age < this.CACHE_TTL_MS) {
        return parsed.analytics;
      }

      return null;
    } catch {
      return null;
    }
  }

  private async setCachedAnalytics(analytics: PlatformAnalytics): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.CACHE_KEY,
        JSON.stringify({
          analytics,
          timestamp: Date.now(),
        })
      );
    } catch {
      // AsyncStorage might fail
    }
  }

  private async clearCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.CACHE_KEY);
    } catch {
      // AsyncStorage might fail
    }
  }

  /**
   * Default analytics (fallback)
   */
  private getDefaultAnalytics(): PlatformAnalytics {
    return {
      onChain: this.getDefaultOnChainAnalytics(),
      providers: this.getDefaultProviderStats(),
      platform: this.getDefaultPlatformMetrics(),
      energy: {
        totalQPEarned: 0,
        totalEnergySaved: 0,
        totalAppliances: 0,
        activeAppliances: 0,
        byApplianceType: {},
        byProvider: {},
      },
      lastUpdated: new Date().toISOString(),
    };
  }

  private getDefaultOnChainAnalytics(): PlatformAnalytics['onChain'] {
    return {
      cardano: {
        totalTransactions: 0,
        totalVolumeADA: 0,
        activeAddresses: 0,
        stakePoolCount: 0,
        totalStakedADA: 0,
        epochProgress: 0,
        treasuryBalanceADA: 0,
        blockHeight: 0,
        avgBlockTime: 20,
      },
      ergo: {
        totalTransactions: 0,
        totalVolume: 0,
        activeAddresses: 0,
        networkHashrate: 0,
        blockHeight: 0,
        avgBlockTime: 120,
        treasuryBalance: 0,
      },
      otherChains: {},
    };
  }

  private getDefaultProviderStats(): PlatformAnalytics['providers'] {
    return {
      energy: {
        totalProviders: 0,
        activeConnections: 0,
        totalEnergySaved: 0,
        totalQPEarned: 0,
        byProvider: {},
      },
      oauth: {
        totalProviders: 0,
        activeConnections: 0,
        allTimeConnections: 0,
        byProvider: {},
        top5: [],
        realTimeStats: {
          connectionsLastHour: 0,
          trendingProviders: [],
        },
        epochStats: {
          currentEpoch: 0,
          epochConnections: 0,
          byProvider: {},
        },
      },
      health: {
        totalProviders: 0,
        activeConnections: 0,
        byProvider: {},
      },
      music: {
        totalProviders: 0,
        activeConnections: 0,
        totalMinutesListened: 0,
        byProvider: {},
      },
    };
  }

  private getDefaultPlatformMetrics(): PlatformAnalytics['platform'] {
    return {
      interactions: {
        totalInteractions: 0,
        last24hInteractions: 0,
        byType: {},
        byCategory: {},
      },
      signUps: {
        totalSignUps: 0,
        last24hSignUps: 0,
        last7dSignUps: 0,
        last30dSignUps: 0,
        byMethod: {},
        byProvider: {},
      },
      wallets: {
        allTimeWalletsCreated: 0,
        walletsConnectedLast24h: 0,
        byChain: {},
        byWalletType: {},
      },
      users: {
        totalActiveUsers: 0,
        last24hActiveUsers: 0,
        totalMiningSessions: 0,
        totalOnlineTime: 0,
      },
    };
  }
}

export default PlatformAnalyticsService.getInstance();

