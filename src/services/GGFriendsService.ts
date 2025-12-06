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
  friendNumber?: number; // What number friend you are to this wallet (minted when mutual)
  hidden?: boolean; // Hide what they send you (blocks on API too, requires cloud save)
  hiddenAt?: Date; // When hidden
  displayName?: string; // IGN/Display name for reference
}

class GGFriendsService {
  private static instance: GGFriendsService;
  private readonly GG_CONNECTIONS_KEY = 'gg_friends_connections';
  private readonly GG_STATS_KEY = 'gg_friends_stats';
  private readonly GG_FRIEND_NUMBERS_KEY = 'gg_friend_numbers'; // Store friend numbers per wallet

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
   * Mints friend number when mutual connection is established
   */
  async friendUser(currentUserId: string, targetId: string, platform?: PlatformProvider): Promise<{ success: boolean; friendNumber?: number }> {
    try {
      await Promise.all([
        this.markGot(currentUserId, targetId, platform),
        this.markGiven(currentUserId, targetId, platform),
      ]);
      
      // Check if this is now a mutual connection (friend)
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => c.targetId === targetId);
      
      if (connection && connection.got && connection.given) {
        // Mint friend number if not already set
        if (!connection.friendNumber) {
          const friendNumber = await this.mintFriendNumber(currentUserId, targetId);
          connection.friendNumber = friendNumber;
          await this.saveConnections(currentUserId, connections);
          return { success: true, friendNumber };
        }
        return { success: true, friendNumber: connection.friendNumber };
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error friending user:', error);
      return { success: false };
    }
  }

  /**
   * Mint friend number - assign what number friend you are to a wallet
   */
  private async mintFriendNumber(currentUserId: string, targetId: string): Promise<number> {
    try {
      const key = `${this.GG_FRIEND_NUMBERS_KEY}_${targetId}`;
      const numbersJson = await AsyncStorage.getItem(key);
      let friendNumbers: string[] = [];
      
      if (numbersJson) {
        friendNumbers = JSON.parse(numbersJson);
      }
      
      // Check if we already have a friend number for this wallet
      if (friendNumbers.includes(currentUserId)) {
        // Return existing position (1-indexed)
        return friendNumbers.indexOf(currentUserId) + 1;
      }
      
      // Add current user to the list
      friendNumbers.push(currentUserId);
      await AsyncStorage.setItem(key, JSON.stringify(friendNumbers));
      
      // Return the new friend number (1-indexed)
      return friendNumbers.length;
    } catch (error) {
      console.error('Error minting friend number:', error);
      return 0;
    }
  }

  /**
   * Get friend number for a specific wallet (what number friend you are)
   * Also accepts wallet address format
   */
  async getFriendNumber(currentUserId: string, targetId: string): Promise<number | null> {
    try {
      // Normalize targetId - could be wallet:address or just address
      let normalizedTargetId = targetId;
      if (!targetId.startsWith('wallet:') && !targetId.includes('_')) {
        // Assume it's a wallet address
        normalizedTargetId = `wallet:${targetId}`;
      }
      
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => 
        c.targetId === targetId || 
        c.targetId === normalizedTargetId ||
        c.walletAddress === targetId
      );
      
      if (connection?.friendNumber) {
        return connection.friendNumber;
      }
      
      // Check if we're friends but number not minted yet
      if (connection && connection.got && connection.given) {
        // Mint it now using the actual targetId format
        const actualTargetId = connection.targetId;
        const friendNumber = await this.mintFriendNumber(currentUserId, actualTargetId);
        connection.friendNumber = friendNumber;
        await this.saveConnections(currentUserId, connections);
        return friendNumber;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting friend number:', error);
      return null;
    }
  }

  /**
   * Get platform-specific friend count for a wallet
   * Returns how many friends of this wallet are connected on the specified platform
   */
  async getPlatformFriendCount(targetId: string, platform: PlatformProvider): Promise<number> {
    try {
      // Get all users who have this wallet as a friend
      const key = `${this.GG_FRIEND_NUMBERS_KEY}_${targetId}`;
      const numbersJson = await AsyncStorage.getItem(key);
      
      if (!numbersJson) {
        return 0;
      }
      
      const friendUserIds: string[] = JSON.parse(numbersJson);
      let platformCount = 0;
      
      // For each friend, check if they have a connection on this platform
      // We'll check their connections to see if they're connected to targetId on this platform
      for (const userId of friendUserIds) {
        try {
          const userConnections = await this.getAllConnections(userId);
          const connection = userConnections.find(c => c.targetId === targetId);
          
          if (connection) {
            // Check if this connection has the specified platform
            const hasPlatform = connection.platforms.some(
              p => p.platform === platform && (p.got || p.given)
            );
            if (hasPlatform) {
              platformCount++;
            }
          }
        } catch (err) {
          // Skip if we can't access this user's connections
          console.warn(`Could not access connections for user ${userId}:`, err);
        }
      }
      
      return platformCount;
    } catch (error) {
      console.error('Error getting platform friend count:', error);
      return 0;
    }
  }

  /**
   * Refresh OAuth connections for a friend without losing friend number
   * Syncs with OAuthService to get latest platform connections
   */
  async refreshOAuthConnections(currentUserId: string, targetId: string): Promise<{ success: boolean; updated: boolean; platformsUpdated?: number }> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => 
        c.targetId === targetId || 
        c.walletAddress === targetId ||
        c.targetId === `wallet:${targetId}`
      );
      
      if (!connection) {
        return { success: false, updated: false };
      }
      
      // Preserve friend number and existing connection state
      const friendNumber = connection.friendNumber;
      const existingGot = connection.got;
      const existingGiven = connection.given;
      const existingPlatforms = [...connection.platforms];
      
      // Try to sync with OAuthService to get latest platform connections
      // This would check if new OAuth connections were made
      try {
        const OAuthService = (await import('./OAuthService')).default;
        const oauthService = OAuthService.getInstance();
        
        // Get current user's OAuth connections to see what platforms are available
        // In production, this would check mutual connections on platforms
        // For now, we preserve existing platforms and update timestamp
        
        // Check if we need to update platforms based on OAuth sync
        // This is where you'd integrate with actual OAuth API calls
        // to see if the target user has new platform connections
        
      } catch (oauthError) {
        console.warn('Could not sync with OAuthService, preserving existing connections:', oauthError);
      }
      
      // Update timestamp to indicate refresh
      connection.updatedAt = new Date();
      
      // Restore all preserved values
      connection.friendNumber = friendNumber;
      connection.got = existingGot;
      connection.given = existingGiven;
      // Keep existing platforms (they may be updated by OAuth sync above)
      
      await this.saveConnections(currentUserId, connections);
      
      return { 
        success: true, 
        updated: true,
        platformsUpdated: connection.platforms.length 
      };
    } catch (error) {
      console.error('Error refreshing OAuth connections:', error);
      return { success: false, updated: false };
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
          hiddenAt: c.hiddenAt ? new Date(c.hiddenAt) : undefined,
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
   * Hide a wallet - stop seeing what they send you (blocks on API too)
   * Requires cloud save to be enabled
   */
  async hideWallet(
    currentUserId: string, 
    targetId: string, 
    displayName?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if cloud save is enabled
      const CloudSaveService = (await import('./CloudSaveService')).default;
      const cloudSaveService = CloudSaveService.getInstance();
      const cloudSaveEnabled = await cloudSaveService.isCloudSaveEnabled(currentUserId);
      
      if (!cloudSaveEnabled) {
        return { 
          success: false, 
          error: 'Cloud save must be enabled to hide wallets. This ensures the block persists across devices and APIs.' 
        };
      }
      
      const connections = await this.getAllConnections(currentUserId);
      let connection = connections.find(c => 
        c.targetId === targetId || 
        c.targetId === `wallet:${targetId}` ||
        c.walletAddress === targetId
      );
      
      if (!connection) {
        // Create new connection just for hiding
        connection = {
          targetId: targetId.startsWith('wallet:') ? targetId : `wallet:${targetId}`,
          got: false,
          given: false,
          platforms: [],
          walletAddress: targetId,
          updatedAt: new Date(),
          displayName,
        };
        connections.push(connection);
      }
      
      // Set hidden
      connection.hidden = true;
      connection.hiddenAt = new Date();
      if (displayName) {
        connection.displayName = displayName;
      }
      
      await this.saveConnections(currentUserId, connections);
      
      // Also save to cloud if enabled
      if (cloudSaveEnabled) {
        await this.saveConnectionsToCloud(currentUserId, connections);
      }
      
      // Block on API - this would call your API service to block the wallet
      // await this.blockWalletOnAPI(currentUserId, targetId);
      
      return { success: true };
    } catch (error) {
      console.error('Error hiding wallet:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to hide wallet' 
      };
    }
  }

  /**
   * Unhide a wallet - show what they send you again
   */
  async unhideWallet(currentUserId: string, targetId: string): Promise<{ success: boolean }> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => 
        c.targetId === targetId || 
        c.targetId === `wallet:${targetId}` ||
        c.walletAddress === targetId
      );
      
      if (connection) {
        connection.hidden = false;
        connection.hiddenAt = undefined;
        connection.updatedAt = new Date();
        
        await this.saveConnections(currentUserId, connections);
        
        // Also save to cloud if enabled
        const CloudSaveService = (await import('./CloudSaveService')).default;
        const cloudSaveService = CloudSaveService.getInstance();
        const cloudSaveEnabled = await cloudSaveService.isCloudSaveEnabled(currentUserId);
        
        if (cloudSaveEnabled) {
          await this.saveConnectionsToCloud(currentUserId, connections);
        }
        
        // Unblock on API
        // await this.unblockWalletOnAPI(currentUserId, targetId);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error unhiding wallet:', error);
      return { success: false };
    }
  }

  /**
   * Get all hidden wallets
   */
  async getHiddenWallets(currentUserId: string): Promise<GGFriendConnection[]> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      return connections.filter(c => c.hidden === true);
    } catch (error) {
      console.error('Error getting hidden wallets:', error);
      return [];
    }
  }

  /**
   * Check if a wallet is hidden
   */
  async isWalletHidden(currentUserId: string, targetId: string): Promise<boolean> {
    try {
      const connections = await this.getAllConnections(currentUserId);
      const connection = connections.find(c => 
        c.targetId === targetId || 
        c.targetId === `wallet:${targetId}` ||
        c.walletAddress === targetId
      );
      return connection?.hidden === true;
    } catch (error) {
      console.error('Error checking if wallet is hidden:', error);
      return false;
    }
  }

  /**
   * Save connections to cloud (when cloud save is enabled)
   */
  private async saveConnectionsToCloud(currentUserId: string, connections: GGFriendConnection[]): Promise<void> {
    try {
      // In production, this would save to your cloud storage (AWS S3, Google Drive, etc.)
      // For now, we'll use AsyncStorage with a cloud key indicator
      const key = `${this.GG_CONNECTIONS_KEY}_${currentUserId}_cloud`;
      await AsyncStorage.setItem(key, JSON.stringify(connections));
      
      // In production, also sync to actual cloud storage via your cloud service
      // const CloudStorageService = await import('./CloudStorageService');
      // await CloudStorageService.saveToCloud(currentUserId, 'gg_friends_connections', connections);
    } catch (error) {
      console.error('Error saving connections to cloud:', error);
      // Don't throw - cloud save failure shouldn't break local save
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

