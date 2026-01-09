/**
 * Friend Referral Service
 * Manages referrals based on friend stars and order of addition
 * Longest stars get referrals first
 */

export interface FriendReferral {
  friendId: string;
  friendName: string;
  stars: number; // Number of stars (longest relationship)
  addedAt: Date;
  referralPriority: number; // Calculated priority
  oauthReferrals: Map<string, string>; // provider -> referralCode
}

export interface ReferralAssignment {
  friendId: string;
  provider: string;
  referralCode: string;
  assignedAt: Date;
}

class FriendReferralService {
  private static instance: FriendReferralService;
  private friendReferrals: Map<string, FriendReferral[]> = new Map(); // userId -> FriendReferral[]

  private constructor() {}

  public static getInstance(): FriendReferralService {
    if (!FriendReferralService.instance) {
      FriendReferralService.instance = new FriendReferralService();
    }
    return FriendReferralService.instance;
  }

  /**
   * Get friends sorted by referral priority (stars first, then order added)
   */
  public async getFriendsByPriority(userId: string): Promise<FriendReferral[]> {
    const friends = this.friendReferrals.get(userId) || [];
    
    // Sort by: stars (descending), then by addedAt (ascending - oldest first)
    return friends.sort((a, b) => {
      if (b.stars !== a.stars) {
        return b.stars - a.stars; // More stars = higher priority
      }
      return a.addedAt.getTime() - b.addedAt.getTime(); // Older = higher priority
    });
  }

  /**
   * Assign OAuth referrals to friends based on priority
   */
  public async assignOAuthReferrals(
    userId: string,
    provider: string,
    referralCode: string
  ): Promise<ReferralAssignment[]> {
    const friends = await this.getFriendsByPriority(userId);
    const assignments: ReferralAssignment[] = [];

    for (const friend of friends) {
      // Check if friend already has referral for this provider
      if (!friend.oauthReferrals.has(provider)) {
        friend.oauthReferrals.set(provider, referralCode);
        assignments.push({
          friendId: friend.friendId,
          provider,
          referralCode,
          assignedAt: new Date(),
        });
      }
    }

    return assignments;
  }

  /**
   * Add or update friend referral info
   */
  public async addFriend(
    userId: string,
    friendId: string,
    friendName: string,
    stars: number = 0
  ): Promise<void> {
    let friends = this.friendReferrals.get(userId) || [];
    
    const existing = friends.find(f => f.friendId === friendId);
    if (existing) {
      existing.stars = stars;
      existing.friendName = friendName;
    } else {
      friends.push({
        friendId,
        friendName,
        stars,
        addedAt: new Date(),
        referralPriority: 0, // Will be calculated on sort
        oauthReferrals: new Map(),
      });
    }

    this.friendReferrals.set(userId, friends);
  }

  /**
   * Update friend stars
   */
  public async updateFriendStars(
    userId: string,
    friendId: string,
    stars: number
  ): Promise<void> {
    const friends = this.friendReferrals.get(userId) || [];
    const friend = friends.find(f => f.friendId === friendId);
    
    if (friend) {
      friend.stars = stars;
    }
  }

  /**
   * Get friend referral info
   */
  public getFriendReferral(userId: string, friendId: string): FriendReferral | null {
    const friends = this.friendReferrals.get(userId) || [];
    return friends.find(f => f.friendId === friendId) || null;
  }
}

export default FriendReferralService.getInstance();












