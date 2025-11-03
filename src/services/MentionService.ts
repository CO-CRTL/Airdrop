/**
 * Mention Service
 * Handles @mention autocomplete for friends and content creators
 */

import FriendsService, { Friend, PlatformConnection } from './FriendsService';
import ContentCreatorDonationService, { ContentCreator } from './ContentCreatorDonationService';
import OAuthService from './OAuthService';
import UnifiedGamingService from './UnifiedGamingService';

export interface MentionableUser {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  type: 'friend' | 'creator';
  isFriend: boolean;
  walletAddress?: string;
  platforms: PlatformConnection[];
  totalFollowers?: number; // Total followers across platforms
  oauthConnected: boolean;
  isGaming?: boolean; // Currently playing game
  gameTitle?: string;
  popularityScore: number; // For sorting
}

export interface MentionResult {
  friends: MentionableUser[];
  creators: MentionableUser[];
  all: MentionableUser[];
}

class MentionService {
  private static instance: MentionService;
  private friendsService: FriendsService;
  private creatorService: ContentCreatorDonationService;
  private oauthService: OAuthService;
  private gamingService: UnifiedGamingService;

  private constructor() {
    this.friendsService = FriendsService.getInstance();
    this.creatorService = ContentCreatorDonationService.getInstance();
    this.oauthService = OAuthService.getInstance();
    this.gamingService = UnifiedGamingService.getInstance();
  }

  public static getInstance(): MentionService {
    if (!MentionService.instance) {
      MentionService.instance = new MentionService();
    }
    return MentionService.instance;
  }

  /**
   * Search for mentionable users (friends and creators)
   */
  public async searchMentions(
    query: string,
    currentUserId: string,
    limit: number = 20
  ): Promise<MentionResult> {
    try {
      const lowerQuery = query.toLowerCase();

      // Get friends
      const friends = await this.friendsService.getFriends();
      const filteredFriends = friends.filter(f =>
        f.username.toLowerCase().includes(lowerQuery) ||
        f.displayName.toLowerCase().includes(lowerQuery)
      );

      // Get content creators
      const creators = await this.creatorService.getContentCreators();
      const filteredCreators = (creators || []).filter(c =>
        c.name.toLowerCase().includes(lowerQuery)
      );

      // Convert to MentionableUser format
      const mentionableFriends = await Promise.all(
        filteredFriends.map(f => this.convertFriendToMentionable(f, currentUserId))
      );

      const mentionableCreators = await Promise.all(
        filteredCreators.map(c => this.convertCreatorToMentionable(c, currentUserId))
      );

      // Sort by popularity (friends first, then creators by followers)
      const sortedFriends = mentionableFriends.sort((a, b) => b.popularityScore - a.popularityScore);
      const sortedCreators = mentionableCreators
        .filter(c => !c.isFriend) // Exclude creators who are already friends
        .sort((a, b) => (b.totalFollowers || 0) - (a.totalFollowers || 0));

      // Combine: friends at top, then popular creators
      const all = [...sortedFriends.slice(0, limit), ...sortedCreators.slice(0, limit - sortedFriends.length)];

      return {
        friends: sortedFriends.slice(0, limit),
        creators: sortedCreators.slice(0, limit),
        all: all.slice(0, limit)
      };
    } catch (error) {
      console.error('Error searching mentions:', error);
      return { friends: [], creators: [], all: [] };
    }
  }

  /**
   * Get most popular/relevant mentions (no query)
   */
  public async getPopularMentions(
    currentUserId: string,
    limit: number = 20
  ): Promise<MentionResult> {
    try {
      // Get all friends
      const friends = await this.friendsService.getFriends();

      // Get popular creators
      const creators = await this.creatorService.getContentCreators();

      // Convert and sort
      const mentionableFriends = await Promise.all(
        friends.map(f => this.convertFriendToMentionable(f, currentUserId))
      );

      const mentionableCreators = await Promise.all(
        (creators || []).map(c => this.convertCreatorToMentionable(c, currentUserId))
      );

      // Sort by popularity
      const sortedFriends = mentionableFriends.sort((a, b) => b.popularityScore - a.popularityScore);
      const sortedCreators = mentionableCreators
        .filter(c => !c.isFriend)
        .sort((a, b) => (b.totalFollowers || 0) - (a.totalFollowers || 0));

      // Friends first, then popular creators
      const all = [...sortedFriends, ...sortedCreators].slice(0, limit);

      return {
        friends: sortedFriends.slice(0, limit),
        creators: sortedCreators.slice(0, limit),
        all
      };
    } catch (error) {
      console.error('Error getting popular mentions:', error);
      return { friends: [], creators: [], all: [] };
    }
  }

  /**
   * Convert Friend to MentionableUser
   */
  private async convertFriendToMentionable(
    friend: Friend,
    currentUserId: string
  ): Promise<MentionableUser> {
    // Calculate total followers across all platforms
    const totalFollowers = (friend.platforms || []).reduce((sum, p) => {
      // Try to get follower count from platform connection
      // This would come from OAuth API in production
      return sum + (p.followers || 0);
    }, 0);

    // Get gaming status - check if user is actively gaming
    const gamingProfile = this.gamingService.getGamingProfile(friend.id);
    const isGaming = false; // Would check active gaming session
    const gameTitle = undefined; // Would get from active session

    // Calculate popularity score
    // Friends get higher base score + follower bonus
    const popularityScore = 1000 + totalFollowers + (friend.platforms?.length || 0) * 10;

    // Get OAuth connection status
    const oauthConnected = (friend.platforms || []).length > 0;

    return {
      id: friend.id,
      username: friend.username,
      displayName: friend.displayName,
      avatar: friend.avatar,
      type: 'friend',
      isFriend: true,
      walletAddress: undefined, // Friend wallet address would come from user profile
      platforms: friend.platforms || [],
      totalFollowers,
      oauthConnected,
      isGaming,
      gameTitle,
      popularityScore
    };
  }

  /**
   * Convert ContentCreator to MentionableUser
   */
  private async convertCreatorToMentionable(
    creator: ContentCreator,
    currentUserId: string
  ): Promise<MentionableUser> {
    // Check if creator is also a friend
    const friends = await this.friendsService.getFriends();
    const isFriend = friends.some(f => f.id === creator.id);

    // Get OAuth platforms for creator (if available)
    // In production, this would query creator's OAuth connections
    const platforms: PlatformConnection[] = [];

    // Calculate popularity score based on followers/donations
    const popularityScore = (creator.totalViewers || 0) + (creator.totalDonations || 0) * 10;

    return {
      id: creator.id,
      username: creator.name.toLowerCase().replace(/\s+/g, '_'),
      displayName: creator.name,
      avatar: undefined, // Would come from creator profile
      type: 'creator',
      isFriend,
      walletAddress: creator.walletAddress,
      platforms,
      totalFollowers: creator.totalViewers || 0,
      oauthConnected: platforms.length > 0,
      isGaming: false,
      popularityScore
    };
  }

  /**
   * Follow user on all platforms
   */
  public async followOnAllPlatforms(
    mentionableUser: MentionableUser,
    currentUserId: string
  ): Promise<{ success: boolean; followed: number; error?: string }> {
    if (mentionableUser.type === 'friend') {
      return await this.friendsService.followOnAllPlatforms(
        mentionableUser.id,
        mentionableUser.platforms
      );
    } else {
      // For creators, would need to implement creator follow logic
      // For now, return success with mock data
      return { success: true, followed: mentionableUser.platforms.length };
    }
  }

  /**
   * Toggle follow on specific platform
   */
  public async togglePlatformFollow(
    mentionableUser: MentionableUser,
    platform: PlatformConnection,
    currentUserId: string
  ): Promise<{ success: boolean; isFollowing: boolean }> {
    if (mentionableUser.type === 'friend') {
      // Update platform follow status
      const updatedPlatforms = mentionableUser.platforms.map(p => {
        if (p.platform === platform.platform && p.platformId === platform.platformId) {
          return { ...p, isFollowing: !p.isFollowing };
        }
        return p;
      });

      await this.friendsService.addPlatformToFriend(mentionableUser.id, {
        ...platform,
        isFollowing: !platform.isFollowing
      });

      return { success: true, isFollowing: !platform.isFollowing };
    }

    return { success: false, isFollowing: false };
  }
}

export default MentionService;

