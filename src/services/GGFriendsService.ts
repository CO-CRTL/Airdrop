/**
 * GG Friends Service
 * Tracks Got (incoming), Given (outgoing), and Friends (mutual) connections
 * Each wallet counts as one friend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import FriendsService, { Friend, PlatformConnection, PlatformProvider } from './FriendsService';
import OAuthService from './OAuthService';
import WalletProviderService from './WalletProviderService';

export interface GGFriendEdge {
  id: string; // internal user/creator id, or 'wallet:<addr>'
  displayName: string;
  avatar?: string;
  walletAddress?: string; // present for wallet-only
  platforms: PlatformConnection[];
  isFriend: boolean; // mutual in GG model (Got && Given)
  got: boolean; // incoming connection
  given: boolean; // outgoing connection
  popularityScore?: number;
}

export interface PlatformStats {
  platform: PlatformProvider;
  subscribers?: number; // YouTube, Twitch
  followers?: number; // Twitter, Instagram, etc.
  following?: number;
  connections?: number; // Discord, LinkedIn
  friends?: number; // Platform-specific friends
  got: number; // Incoming connections on this platform
  given: number; // Outgoing connections on this platform
  mutual: number; // Mutual connections on this platform
}

export interface GGFriendStats {
  totalFriends: number; // Mutual connections across all platforms + wallet-only
  totalGot: number; // Total incoming (unique ids)
  totalGiven: number; // Total outgoing (unique ids)
  byPlatform: PlatformStats[];
  walletOnly: {
    friends: number; // Mutual wallet-only
    got: number;
    given: number;
  };
  lists: {
    got: GGFriendEdge[];
    given: GGFriendEdge[];
    friends: GGFriendEdge[]; // Mutuals
  };
}

export interface GGFriendConnection {
  targetId: string; // User ID or wallet address
  got: boolean; // They follow/connect to us
  given: boolean; // We follow/connect to them
  platforms: {
    platform: PlatformProvider;
    got: boolean;
    given: boolean;
  }[];
  walletAddress?: string;
  updatedAt: Date;
}

class GGFriendsService {
  private static instance: GGFriendsService;
  private readonly GG_CONNECTIONS_KEY = 'gg_friends_connections';
  private readonly GG_STATS_KEY = 'gg_friends_stats';

  private constructor() {}

  public static getInstance(): GGFriendsService {
    if (!GGFriendsService.instance) {
      GGFriendsService.instance = new GGFriendsService();
    }
    return GGFriendsService.instance;
  }

  /**
   * Get comprehensive GG Friends stats
   */
  async getGGFriendStats(currentUserId: string): Promise<GGFriendStats> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      const friends = await FriendsService.getFriends();
      const connectedWallets = await WalletProviderService.getConnectedWallets();
      
      // Build maps for got/given
      const gotMap = new Map<string, GGFriendEdge>();
      const givenMap = new Map<string, GGFriendEdge>();
      const platformStatsMap = new Map<PlatformProvider, PlatformStats>();

      // 1. Process friend connections (from FriendsService)
      for (const friend of friends) {
        const edge: GGFriendEdge = {
          id: friend.id,
          displayName: friend.displayName,
          avatar: friend.avatar,
          walletAddress: undefined,
          platforms: friend.platforms || [],
          isFriend: false,
          got: false,
          given: false,
          popularityScore: 0,
        };

        // Check platforms for got/given
        for (const platform of friend.platforms || []) {
          if (platform.isFollowing) {
            edge.given = true;
            givenMap.set(friend.id, edge);
          }
          // Check if they follow us (would need OAuth API call)
          // For now, assume got if we have a connection
          edge.got = true;
          gotMap.set(friend.id, edge);
        }

        // Update platform stats
        for (const platform of friend.platforms || []) {
          const platformStat = platformStatsMap.get(platform.platform) || {
            platform: platform.platform,
            got: 0,
            given: 0,
            mutual: 0,
          };
          
          if (platform.isFollowing) {
            platformStat.given++;
          }
          platformStat.got++;
          
          if (platform.isFollowing && edge.got) {
            platformStat.mutual++;
          }
          
          platformStatsMap.set(platform.platform, platformStat);
        }
      }

      // 2. Process wallet-only connections
      const walletConnections: GGFriendEdge[] = [];
      const walletGot: string[] = [];
      const walletGiven: string[] = [];

      for (const wallet of connectedWallets) {
        const walletId = `wallet:${wallet.addresses.cardano || wallet.addresses.ethereum || wallet.addresses.solana}`;
        const connection = connections.find(c => c.targetId === walletId);

        const edge: GGFriendEdge = {
          id: walletId,
          displayName: wallet.walletId,
          avatar: undefined,
          walletAddress: wallet.addresses.cardano || wallet.addresses.ethereum || wallet.addresses.solana,
          platforms: [],
          isFriend: false,
          got: connection?.got || false,
          given: connection?.given || false,
          popularityScore: 0,
        };

        edge.isFriend = edge.got && edge.given;
        
        if (edge.got) {
          walletGot.push(walletId);
          gotMap.set(walletId, edge);
        }
        if (edge.given) {
          walletGiven.push(walletId);
          givenMap.set(walletId, edge);
        }
        
        walletConnections.push(edge);
      }

      // 3. Aggregate totals
      const allIds = new Set<string>([...gotMap.keys(), ...givenMap.keys()]);
      const friendsList: GGFriendEdge[] = [];
      const gotList: GGFriendEdge[] = [];
      const givenList: GGFriendEdge[] = [];

      for (const id of allIds) {
        const g = gotMap.get(id);
        const v = givenMap.get(id);
        const edge: GGFriendEdge = {
          ...(g || v)!,
          got: !!g,
          given: !!v,
          isFriend: !!g && !!v,
        };
        
        if (edge.isFriend) friendsList.push(edge);
        if (edge.got) gotList.push(edge);
        if (edge.given) givenList.push(edge);
      }

      // 4. Get platform stats from OAuth (followers, subscribers, etc.)
      const platformStats: PlatformStats[] = [];
      for (const [platform, stats] of platformStatsMap.entries()) {
        // Try to get platform-specific stats from OAuth
        const oauthStats = await this.getPlatformStats(currentUserId, platform);
        
        platformStats.push({
          ...stats,
          ...oauthStats,
        });
      }

      // Wallet-only summary
      const walletMutual = walletConnections.filter(w => w.isFriend).length;
      const walletGotCount = walletGot.length;
      const walletGivenCount = walletGiven.length;

      const result: GGFriendStats = {
        totalFriends: friendsList.length,
        totalGot: gotList.length,
        totalGiven: givenList.length,
        byPlatform: platformStats,
        walletOnly: {
          friends: walletMutual,
          got: walletGotCount,
          given: walletGivenCount,
        },
        lists: {
          got: gotList,
          given: givenList,
          friends: friendsList,
        },
      };

      // Cache stats
      await AsyncStorage.setItem(this.GG_STATS_KEY, JSON.stringify(result));
      return result;
    } catch (error) {
      console.error('Error getting GG friend stats:', error);
      return {
        totalFriends: 0,
        totalGot: 0,
        totalGiven: 0,
        byPlatform: [],
        walletOnly: { friends: 0, got: 0, given: 0 },
        lists: { got: [], given: [], friends: [] },
      };
    }
  }

  /**
   * Mark a connection as Got (incoming)
   */
  async markGot(currentUserId: string, targetId: string, platform?: PlatformProvider): Promise<{ success: boolean }> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      let connection = connections.find(c => c.targetId === targetId);

      if (!connection) {
        connection = {
          targetId,
          got: false,
          given: false,
          platforms: [],
          updatedAt: new Date(),
        };
        connections.push(connection);
      }

      connection.got = true;
      if (platform) {
        const platformEntry = connection.platforms.find(p => p.platform === platform);
        if (platformEntry) {
          platformEntry.got = true;
        } else {
          connection.platforms.push({ platform, got: true, given: false });
        }
      }
      connection.updatedAt = new Date();

      await this.saveConnections(currentUserId, connections);
      return { success: true };
    } catch (error) {
      console.error('Error marking got:', error);
      return { success: false };
    }
  }

  /**
   * Mark a connection as Given (outgoing)
   */
  async markGiven(currentUserId: string, targetId: string, platform?: PlatformProvider): Promise<{ success: boolean }> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      let connection = connections.find(c => c.targetId === targetId);

      if (!connection) {
        connection = {
          targetId,
          got: false,
          given: false,
          platforms: [],
          updatedAt: new Date(),
        };
        connections.push(connection);
      }

      connection.given = true;
      if (platform) {
        const platformEntry = connection.platforms.find(p => p.platform === platform);
        if (platformEntry) {
          platformEntry.given = true;
        } else {
          connection.platforms.push({ platform, got: false, given: true });
        }
      }
      connection.updatedAt = new Date();

      await this.saveConnections(currentUserId, connections);
      return { success: true };
    } catch (error) {
      console.error('Error marking given:', error);
      return { success: false };
    }
  }

  /**
   * Friend someone (set both got and given)
   */
  async friendUser(currentUserId: string, targetId: string, platform?: PlatformProvider): Promise<{ success: boolean }> {
    try {
      await Promise.all([
        this.markGot(currentUserId, targetId, platform),
        this.markGiven(currentUserId, targetId, platform),
      ]);
      return { success: true };
    } catch (error) {
      console.error('Error friending user:', error);
      return { success: false };
    }
  }

  /**
   * Unfriend someone (remove both got and given)
   */
  async unfriendUser(currentUserId: string, targetId: string, platform?: PlatformProvider): Promise<{ success: boolean }> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => c.targetId === targetId);

      if (connection) {
        if (platform) {
          const platformEntry = connection.platforms.find(p => p.platform === platform);
          if (platformEntry) {
            platformEntry.got = false;
            platformEntry.given = false;
          }
          // Check if any platforms remain
          connection.got = connection.platforms.some(p => p.got);
          connection.given = connection.platforms.some(p => p.given);
        } else {
          connection.got = false;
          connection.given = false;
        }
        
        connection.updatedAt = new Date();
        
        // Remove if no connections remain
        if (!connection.got && !connection.given && connection.platforms.length === 0) {
          connections.splice(connections.indexOf(connection), 1);
        }
        
        await this.saveConnections(currentUserId, connections);
      }
      return { success: true };
    } catch (error) {
      console.error('Error unfriending user:', error);
      return { success: false };
    }
  }

  /**
   * Follow/unfollow on a specific platform
   */
  async togglePlatformFollow(
    currentUserId: string,
    targetId: string,
    platform: PlatformProvider,
    follow: boolean
  ): Promise<{ success: boolean }> {
    try {
      if (follow) {
        await this.markGiven(currentUserId, targetId, platform);
      } else {
        const connections = await this.getAllConnections(currentUserId);
        const connection = connections.find(c => c.targetId === targetId);
        
        if (connection) {
          const platformEntry = connection.platforms.find(p => p.platform === platform);
          if (platformEntry) {
            platformEntry.given = false;
            connection.given = connection.platforms.some(p => p.given);
            connection.updatedAt = new Date();
            await this.saveConnections(currentUserId, connections);
          }
        }
      }
      return { success: true };
    } catch (error) {
      console.error('Error toggling platform follow:', error);
      return { success: false };
    }
  }

  /**
   * Get platform-specific stats (followers, subscribers, etc.)
   */
  private async getPlatformStats(currentUserId: string, platform: PlatformProvider): Promise<Partial<PlatformStats>> {
    try {
      // This would fetch from OAuth APIs in production
      // For now, return mock data structure
      const stats: Partial<PlatformStats> = {};

      // In production, call OAuthService to get:
      // - YouTube: subscribers, views
      // - Twitch: followers, subscribers
      // - Twitter: followers, following
      // - Instagram: followers, following
      // - Discord: members, servers
      // etc.

      return stats;
    } catch (error) {
      console.error('Error getting platform stats:', error);
      return {};
    }
  }

  /**
   * Get all connections for a user
   */
  private async getAllConnections(currentUserId: string): Promise<GGFriendConnection[]> {
    try {
      const key = `${this.GG_CONNECTIONS_KEY}_${currentUserId}`;
      const connectionsJson = await AsyncStorage.getItem(key);
      if (connectionsJson) {
        const connections = JSON.parse(connectionsJson);
        return connections.map((c: any) => ({
          ...c,
          updatedAt: new Date(c.updatedAt),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting connections:', error);
      return [];
    }
  }

  /**
   * Save connections for a user
   */
  private async saveConnections(currentUserId: string, connections: GGFriendConnection[]): Promise<void> {
    try {
      const key = `${this.GG_CONNECTIONS_KEY}_${currentUserId}`;
      await AsyncStorage.setItem(key, JSON.stringify(connections));
    } catch (error) {
      console.error('Error saving connections:', error);
      throw error;
    }
  }

  /**
   * Auto-follow on OAuth connect (when mutual connections detected)
   */
  async syncAutoFollowOnOAuthConnect(currentUserId: string, platform: PlatformProvider): Promise<{ success: boolean; synced: number }> {
    try {
      // This would check OAuth API for mutual connections
      // and mark them as friends in our system
      // For now, return success
      return { success: true, synced: 0 };
    } catch (error) {
      console.error('Error syncing auto-follow:', error);
      return { success: false, synced: 0 };
    }
  }
}

export default GGFriendsService.getInstance();

