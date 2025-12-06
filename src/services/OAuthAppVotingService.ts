/**
 * OAuth App Voting Service
 * Enables voting across all OAuth providers per app
 * Users can vote for apps using any connected OAuth provider
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import OAuthService from './OAuthService';
import AppsService from './AppsService';

export interface OAuthAppVote {
  id: string;
  userId: string;
  appId: string;
  oauthProvider: string;
  voteWeight: number; // Can vary based on OAuth provider
  timestamp: Date;
}

export interface AppOAuthVoteStats {
  appId: string;
  totalVotes: number;
  votesByProvider: Map<string, number>; // provider -> vote count
  uniqueVoters: Set<string>;
}

class OAuthAppVotingService {
  private static instance: OAuthAppVotingService;
  private votes: Map<string, OAuthAppVote[]> = new Map(); // appId -> votes
  private voteStats: Map<string, AppOAuthVoteStats> = new Map(); // appId -> stats

  private constructor() {}

  public static getInstance(): OAuthAppVotingService {
    if (!OAuthAppVotingService.instance) {
      OAuthAppVotingService.instance = new OAuthAppVotingService();
    }
    return OAuthAppVotingService.instance;
  }

  /**
   * Vote for an app using a specific OAuth provider
   */
  async voteForAppWithOAuth(
    userId: string,
    appId: string,
    oauthProvider: string
  ): Promise<{ success: boolean; voteId?: string; error?: string }> {
    try {
      // Verify user has connected this OAuth provider
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(userId);
      
      if (!connectedProviders.includes(oauthProvider)) {
        return {
          success: false,
          error: `OAuth provider ${oauthProvider} is not connected. Please connect it first.`,
        };
      }

      // Check if user already voted for this app with this provider
      const existingVotes = this.votes.get(appId) || [];
      const userVoteForProvider = existingVotes.find(
        v => v.userId === userId && v.oauthProvider === oauthProvider
      );

      if (userVoteForProvider) {
        return {
          success: false,
          error: 'You have already voted for this app with this OAuth provider',
        };
      }

      // Calculate vote weight (can vary by provider)
      const voteWeight = this.calculateVoteWeight(oauthProvider);

      // Create vote
      const voteId = `oauth_vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const vote: OAuthAppVote = {
        id: voteId,
        userId,
        appId,
        oauthProvider,
        voteWeight,
        timestamp: new Date(),
      };

      // Store vote
      existingVotes.push(vote);
      this.votes.set(appId, existingVotes);
      await this.saveVote(vote);

      // Update stats
      await this.updateVoteStats(appId);

      // Also update AppsService ticker votes
      const appsService = AppsService.getInstance();
      await appsService.voteForApp(appId);

      return { success: true, voteId };
    } catch (error) {
      console.error('Error voting for app with OAuth:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to vote',
      };
    }
  }

  /**
   * Vote for an app using all connected OAuth providers
   */
  async voteForAppWithAllOAuth(
    userId: string,
    appId: string
  ): Promise<{ success: boolean; votesCreated: number; errors: string[] }> {
    try {
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(userId);

      if (connectedProviders.length === 0) {
        return {
          success: false,
          votesCreated: 0,
          errors: ['No OAuth providers connected'],
        };
      }

      let votesCreated = 0;
      const errors: string[] = [];

      // Vote with each connected provider
      for (const provider of connectedProviders) {
        const result = await this.voteForAppWithOAuth(userId, appId, provider);
        if (result.success) {
          votesCreated++;
        } else {
          errors.push(`${provider}: ${result.error}`);
        }
      }

      return {
        success: votesCreated > 0,
        votesCreated,
        errors,
      };
    } catch (error) {
      console.error('Error voting with all OAuth:', error);
      return {
        success: false,
        votesCreated: 0,
        errors: [error instanceof Error ? error.message : 'Failed to vote'],
      };
    }
  }

  /**
   * Get vote stats for an app
   */
  async getAppVoteStats(appId: string): Promise<AppOAuthVoteStats | null> {
    try {
      if (this.voteStats.has(appId)) {
        return this.voteStats.get(appId)!;
      }

      // Calculate stats from votes
      const votes = this.votes.get(appId) || [];
      const stats: AppOAuthVoteStats = {
        appId,
        totalVotes: votes.length,
        votesByProvider: new Map(),
        uniqueVoters: new Set(),
      };

      votes.forEach(vote => {
        stats.uniqueVoters.add(vote.userId);
        const currentCount = stats.votesByProvider.get(vote.oauthProvider) || 0;
        stats.votesByProvider.set(vote.oauthProvider, currentCount + 1);
      });

      this.voteStats.set(appId, stats);
      return stats;
    } catch (error) {
      console.error('Error getting vote stats:', error);
      return null;
    }
  }

  /**
   * Get user's votes for an app
   */
  async getUserVotesForApp(userId: string, appId: string): Promise<OAuthAppVote[]> {
    try {
      const votes = this.votes.get(appId) || [];
      return votes.filter(v => v.userId === userId);
    } catch (error) {
      console.error('Error getting user votes:', error);
      return [];
    }
  }

  /**
   * Calculate vote weight based on OAuth provider
   * Some providers may have higher weight
   */
  private calculateVoteWeight(oauthProvider: string): number {
    // Base weight is 1, but can be adjusted per provider
    const weightMap: Record<string, number> = {
      'google': 1.0,
      'discord': 1.0,
      'github': 1.0,
      'microsoft': 1.0,
      'lingvano': 1.0,
      'vexo': 1.0,
      'mta': 1.0,
      // Add more providers as needed
    };

    return weightMap[oauthProvider] || 1.0;
  }

  /**
   * Update vote statistics for an app
   */
  private async updateVoteStats(appId: string): Promise<void> {
    const votes = this.votes.get(appId) || [];
    const stats: AppOAuthVoteStats = {
      appId,
      totalVotes: votes.length,
      votesByProvider: new Map(),
      uniqueVoters: new Set(),
    };

    votes.forEach(vote => {
      stats.uniqueVoters.add(vote.userId);
      const currentCount = stats.votesByProvider.get(vote.oauthProvider) || 0;
      stats.votesByProvider.set(vote.oauthProvider, currentCount + 1);
    });

    this.voteStats.set(appId, stats);
    await this.saveVoteStats(appId, stats);
  }

  // Storage methods
  private async saveVote(vote: OAuthAppVote): Promise<void> {
    try {
      const key = `oauth_app_vote_${vote.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(vote));

      // Also save to app's vote list
      const appVotesKey = `oauth_app_votes_${vote.appId}`;
      const existingVotes = await AsyncStorage.getItem(appVotesKey);
      const votes = existingVotes ? JSON.parse(existingVotes) : [];
      votes.push(vote.id);
      await AsyncStorage.setItem(appVotesKey, JSON.stringify(votes));
    } catch (error) {
      console.error('Error saving vote:', error);
    }
  }

  private async saveVoteStats(appId: string, stats: AppOAuthVoteStats): Promise<void> {
    try {
      const key = `oauth_app_vote_stats_${appId}`;
      const statsData = {
        ...stats,
        votesByProvider: Array.from(stats.votesByProvider.entries()),
        uniqueVoters: Array.from(stats.uniqueVoters),
      };
      await AsyncStorage.setItem(key, JSON.stringify(statsData));
    } catch (error) {
      console.error('Error saving vote stats:', error);
    }
  }
}

export default OAuthAppVotingService.getInstance();

