import AsyncStorage from '@react-native-async-storage/async-storage';

export type PlatformProvider = 
  | 'discord' 
  | 'snapchat' 
  | 'instagram' 
  | 'twitter' 
  | 'facebook' 
  | 'twitch' 
  | 'youtube' 
  | 'tiktok' 
  | 'telegram' 
  | 'whatsapp'
  | 'other';

export interface PlatformConnection {
  platform: PlatformProvider;
  platformId: string;
  username: string;
  displayName: string;
  avatar?: string;
  profileUrl?: string;
  isFollowing: boolean;
  followedAt?: Date;
}

export interface Friend {
  id: string;
  username: string;
  displayName: string;
  provider: PlatformProvider;
  providerId: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: Date;
  addedAt: Date;
  isActive: boolean; // Active in the last 24 hours
  platforms?: PlatformConnection[]; // All platforms this friend is on
}

export interface FriendsStats {
  totalFriends: number;
  activeFriends: number;
  onlineFriends: number;
  maxFriends: number;
  bonusPercentage: number;
}

export default class FriendsService {
  private static instance: FriendsService;
  private readonly FRIENDS_KEY = 'friends_list';
  private readonly FRIENDS_STATS_KEY = 'friends_stats';
  private readonly MAX_FRIENDS = 100; // 100 friends for max bonus
  private readonly BONUS_PER_FRIEND = 1; // 1% per friend

  private constructor() {}

  public static getInstance(): FriendsService {
    if (!FriendsService.instance) {
      FriendsService.instance = new FriendsService();
    }
    return FriendsService.instance;
  }

  /**
   * Add a friend from Discord or other provider
   */
  async addFriend(friendData: Omit<Friend, 'id' | 'addedAt' | 'isActive'>): Promise<{ success: boolean; friend?: Friend; error?: string }> {
    try {
      const friends = await this.getFriends();
      
      // Check if friend already exists
      const existingFriend = friends.find(f => 
        f.providerId === friendData.providerId && f.provider === friendData.provider
      );
      
      if (existingFriend) {
        return {
          success: false,
          error: 'Friend already exists'
        };
      }

      // Check if we've reached the maximum
      if (friends.length >= this.MAX_FRIENDS) {
        return {
          success: false,
          error: 'Maximum number of friends reached'
        };
      }

      const friend: Friend = {
        ...friendData,
        id: `${friendData.provider}_${friendData.providerId}_${Date.now()}`,
        addedAt: new Date(),
        isActive: true
      };

      friends.push(friend);
      await this.saveFriends(friends);
      await this.updateFriendsStats();

      return {
        success: true,
        friend
      };
    } catch (error) {
      console.error('Error adding friend:', error);
      return {
        success: false,
        error: 'Failed to add friend'
      };
    }
  }

  /**
   * Remove a friend
   */
  async removeFriend(friendId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const friends = await this.getFriends();
      const filteredFriends = friends.filter(f => f.id !== friendId);
      
      if (filteredFriends.length === friends.length) {
        return {
          success: false,
          error: 'Friend not found'
        };
      }

      await this.saveFriends(filteredFriends);
      await this.updateFriendsStats();

      return { success: true };
    } catch (error) {
      console.error('Error removing friend:', error);
      return {
        success: false,
        error: 'Failed to remove friend'
      };
    }
  }

  /**
   * Get all friends
   */
  async getFriends(): Promise<Friend[]> {
    try {
      const friendsJson = await AsyncStorage.getItem(this.FRIENDS_KEY);
      if (friendsJson) {
        const friends = JSON.parse(friendsJson);
        return friends.map((f: any) => ({
          ...f,
          addedAt: new Date(f.addedAt),
          lastSeen: f.lastSeen ? new Date(f.lastSeen) : undefined
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting friends:', error);
      return [];
    }
  }

  /**
   * Get active friends (active in last 24 hours)
   */
  async getActiveFriends(): Promise<Friend[]> {
    try {
      const friends = await this.getFriends();
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      return friends.filter(friend => {
        if (!friend.lastSeen) return friend.isActive;
        return friend.lastSeen > twentyFourHoursAgo;
      });
    } catch (error) {
      console.error('Error getting active friends:', error);
      return [];
    }
  }

  /**
   * Get online friends
   */
  async getOnlineFriends(): Promise<Friend[]> {
    try {
      const friends = await this.getFriends();
      return friends.filter(friend => friend.isOnline);
    } catch (error) {
      console.error('Error getting online friends:', error);
      return [];
    }
  }

  /**
   * Update friend status
   */
  async updateFriendStatus(friendId: string, isOnline: boolean, lastSeen?: Date): Promise<{ success: boolean; error?: string }> {
    try {
      const friends = await this.getFriends();
      const friendIndex = friends.findIndex(f => f.id === friendId);
      
      if (friendIndex === -1) {
        return {
          success: false,
          error: 'Friend not found'
        };
      }

      friends[friendIndex].isOnline = isOnline;
      if (lastSeen) {
        friends[friendIndex].lastSeen = lastSeen;
      }

      await this.saveFriends(friends);
      await this.updateFriendsStats();

      return { success: true };
    } catch (error) {
      console.error('Error updating friend status:', error);
      return {
        success: false,
        error: 'Failed to update friend status'
      };
    }
  }

  /**
   * Get friends statistics
   */
  async getFriendsStats(): Promise<FriendsStats> {
    try {
      const statsJson = await AsyncStorage.getItem(this.FRIENDS_STATS_KEY);
      if (statsJson) {
        return JSON.parse(statsJson);
      }

      // Calculate stats if not cached
      return await this.calculateFriendsStats();
    } catch (error) {
      console.error('Error getting friends stats:', error);
      return {
        totalFriends: 0,
        activeFriends: 0,
        onlineFriends: 0,
        maxFriends: this.MAX_FRIENDS,
        bonusPercentage: 0
      };
    }
  }

  /**
   * Calculate friends bonus percentage
   */
  async getFriendsBonusPercentage(): Promise<number> {
    try {
      const activeFriends = await this.getActiveFriends();
      const bonusPercentage = Math.min(activeFriends.length * this.BONUS_PER_FRIEND, 100);
      return bonusPercentage;
    } catch (error) {
      console.error('Error calculating friends bonus:', error);
      return 0;
    }
  }

  /**
   * Sync friends from Discord
   */
  async syncDiscordFriends(discordFriends: any[]): Promise<{ success: boolean; added: number; error?: string }> {
    try {
      let addedCount = 0;
      
      for (const discordFriend of discordFriends) {
        const friendData = {
          username: discordFriend.username,
          displayName: discordFriend.global_name || discordFriend.username,
          provider: 'discord' as const,
          providerId: discordFriend.id,
          avatar: discordFriend.avatar ? `https://cdn.discordapp.com/avatars/${discordFriend.id}/${discordFriend.avatar}.png` : undefined,
          isOnline: false // Will be updated when we get real-time status
        };

        const result = await this.addFriend(friendData);
        if (result.success) {
          addedCount++;
        }
      }

      return {
        success: true,
        added: addedCount
      };
    } catch (error) {
      console.error('Error syncing Discord friends:', error);
      return {
        success: false,
        added: 0,
        error: 'Failed to sync Discord friends'
      };
    }
  }

  /**
   * Search friends
   */
  async searchFriends(query: string): Promise<Friend[]> {
    try {
      const friends = await this.getFriends();
      const lowercaseQuery = query.toLowerCase();
      
      return friends.filter(friend => 
        friend.username.toLowerCase().includes(lowercaseQuery) ||
        friend.displayName.toLowerCase().includes(lowercaseQuery)
      );
    } catch (error) {
      console.error('Error searching friends:', error);
      return [];
    }
  }

  /**
   * Get friend by ID
   */
  async getFriendById(friendId: string): Promise<Friend | null> {
    try {
      const friends = await this.getFriends();
      return friends.find(f => f.id === friendId) || null;
    } catch (error) {
      console.error('Error getting friend by ID:', error);
      return null;
    }
  }

  /**
   * Update friends activity status
   */
  async updateFriendsActivity(): Promise<void> {
    try {
      const friends = await this.getFriends();
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      for (const friend of friends) {
        friend.isActive = friend.lastSeen ? friend.lastSeen > twentyFourHoursAgo : true;
      }

      await this.saveFriends(friends);
      await this.updateFriendsStats();
    } catch (error) {
      console.error('Error updating friends activity:', error);
    }
  }

  /**
   * Clear all friends (for testing or reset)
   */
  async clearAllFriends(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.FRIENDS_KEY);
      await AsyncStorage.removeItem(this.FRIENDS_STATS_KEY);
    } catch (error) {
      console.error('Error clearing friends:', error);
    }
  }

  /**
   * Save friends to storage
   */
  private async saveFriends(friends: Friend[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.FRIENDS_KEY, JSON.stringify(friends));
    } catch (error) {
      console.error('Error saving friends:', error);
      throw error;
    }
  }

  /**
   * Calculate and cache friends statistics
   */
  private async calculateFriendsStats(): Promise<FriendsStats> {
    try {
      const friends = await this.getFriends();
      const activeFriends = await this.getActiveFriends();
      const onlineFriends = await this.getOnlineFriends();
      const bonusPercentage = await this.getFriendsBonusPercentage();

      const stats: FriendsStats = {
        totalFriends: friends.length,
        activeFriends: activeFriends.length,
        onlineFriends: onlineFriends.length,
        maxFriends: this.MAX_FRIENDS,
        bonusPercentage
      };

      await AsyncStorage.setItem(this.FRIENDS_STATS_KEY, JSON.stringify(stats));
      return stats;
    } catch (error) {
      console.error('Error calculating friends stats:', error);
      throw error;
    }
  }

  /**
   * Update friends statistics
   */
  private async updateFriendsStats(): Promise<void> {
    try {
      await this.calculateFriendsStats();
    } catch (error) {
      console.error('Error updating friends stats:', error);
    }
  }

  /**
   * Follow friend on all platforms
   */
  async followOnAllPlatforms(friendId: string, platforms: PlatformConnection[]): Promise<{ success: boolean; followed: number; error?: string }> {
    try {
      const friends = await this.getFriends();
      const friendIndex = friends.findIndex(f => f.id === friendId);
      
      if (friendIndex === -1) {
        return {
          success: false,
          followed: 0,
          error: 'Friend not found'
        };
      }

      const friend = friends[friendIndex];
      
      // Update platforms with follow status
      const updatedPlatforms = (friend.platforms || []).map(platform => {
        const updatedPlatform = platforms.find(p => p.platform === platform.platform && p.platformId === platform.platformId);
        if (updatedPlatform) {
          return {
            ...platform,
            isFollowing: true,
            followedAt: new Date(),
          };
        }
        return platform;
      });

      // Add new platforms that aren't in the list
      platforms.forEach(platform => {
        const exists = updatedPlatforms.find(p => p.platform === platform.platform && p.platformId === platform.platformId);
        if (!exists) {
          updatedPlatforms.push({
            ...platform,
            isFollowing: true,
            followedAt: new Date(),
          });
        }
      });

      friends[friendIndex].platforms = updatedPlatforms;
      await this.saveFriends(friends);
      await this.updateFriendsStats();

      const followedCount = updatedPlatforms.filter(p => p.isFollowing).length;

      return {
        success: true,
        followed: followedCount
      };
    } catch (error) {
      console.error('Error following on all platforms:', error);
      return {
        success: false,
        followed: 0,
        error: 'Failed to follow on all platforms'
      };
    }
  }

  /**
   * Add platform connection to friend
   */
  async addPlatformToFriend(friendId: string, platform: PlatformConnection): Promise<{ success: boolean; error?: string }> {
    try {
      const friends = await this.getFriends();
      const friendIndex = friends.findIndex(f => f.id === friendId);
      
      if (friendIndex === -1) {
        return {
          success: false,
          error: 'Friend not found'
        };
      }

      const friend = friends[friendIndex];
      const existingPlatforms = friend.platforms || [];
      
      // Check if platform already exists
      const platformExists = existingPlatforms.find(
        p => p.platform === platform.platform && p.platformId === platform.platformId
      );

      if (platformExists) {
        // Update existing platform
        existingPlatforms.forEach(p => {
          if (p.platform === platform.platform && p.platformId === platform.platformId) {
            Object.assign(p, platform);
          }
        });
      } else {
        // Add new platform
        existingPlatforms.push(platform);
      }

      friends[friendIndex].platforms = existingPlatforms;
      await this.saveFriends(friends);
      await this.updateFriendsStats();

      return { success: true };
    } catch (error) {
      console.error('Error adding platform to friend:', error);
      return {
        success: false,
        error: 'Failed to add platform'
      };
    }
  }

  /**
   * Get friend platforms
   */
  async getFriendPlatforms(friendId: string): Promise<PlatformConnection[]> {
    try {
      const friends = await this.getFriends();
      const friend = friends.find(f => f.id === friendId);
      return friend?.platforms || [];
    } catch (error) {
      console.error('Error getting friend platforms:', error);
      return [];
    }
  }
}
