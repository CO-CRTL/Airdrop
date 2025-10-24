/**
 * Party System Service
 * Handles party events when 7+ CO tokens are minted in an hour
 * Provides content boosting algorithm for Circle of Trust members
 */

export interface PartyEvent {
  id: string;
  coMinted: number; // CO tokens minted in the hour
  triggerType: 'co_minting';
  triggerUserId: string;
  participants: string[]; // user IDs receiving airdrops
  circleOfTrustMembers: string[]; // Circle of Trust members get boosted
  totalValue: number;
  startedAt: Date;
  endedAt?: Date;
  duration: number; // minutes
  rewards: {
    baseReward: number;
    partyMultiplier: number;
    circleBoost: number; // Additional boost for Circle of Trust members
    totalReward: number;
  };
  status: 'active' | 'completed' | 'expired';
  contentBoost: {
    algorithmBoost: number; // Content algorithm boost percentage
    circleMemberBoost: number; // Additional boost for Circle of Trust members
    totalBoost: number;
  };
}

export interface PartyReward {
  userId: string;
  partyId: string;
  baseAmount: number;
  partyMultiplier: number;
  circleBoost: number;
  totalReward: number;
  claimedAt?: Date;
  status: 'pending' | 'claimed' | 'expired';
}

export interface ContentBoost {
  userId: string;
  partyId: string;
  algorithmBoost: number;
  circleMemberBoost: number;
  totalBoost: number;
  appliedAt: Date;
  expiresAt: Date;
  status: 'active' | 'expired';
}

class PartySystemService {
  private static instance: PartySystemService;
  private partyEvents: Map<string, PartyEvent> = new Map();
  private partyRewards: Map<string, PartyReward[]> = new Map();
  private contentBoosts: Map<string, ContentBoost[]> = new Map();
  private circleOfTrustMembers: Map<string, string[]> = new Map(); // userId -> memberIds[]

  // Party system constants
  private readonly MIN_CO_TRIGGER = 7; // 7+ CO minted in an hour
  private readonly PARTY_DURATION_MINUTES = 60; // 1 hour party duration
  private readonly BASE_PARTY_MULTIPLIER = 1.5; // 1.5x base multiplier
  private readonly MAX_PARTY_MULTIPLIER = 3.0; // 3x maximum multiplier
  private readonly CIRCLE_BOOST_MULTIPLIER = 2.0; // 2x boost for Circle of Trust members
  private readonly ALGORITHM_BOOST_BASE = 0.2; // 20% base algorithm boost
  private readonly CIRCLE_ALGORITHM_BOOST = 0.5; // 50% additional boost for Circle members

  private constructor() {}

  public static getInstance(): PartySystemService {
    if (!PartySystemService.instance) {
      PartySystemService.instance = new PartySystemService();
    }
    return PartySystemService.instance;
  }

  /**
   * Trigger party event when 7+ CO tokens are minted in an hour
   */
  public async triggerPartyEvent(
    triggerUserId: string,
    coMinted: number,
    airdropRecipients: string[] = []
  ): Promise<{ success: boolean; partyId?: string; error?: string }> {
    try {
      if (coMinted < this.MIN_CO_TRIGGER) {
        return { success: false, error: 'CO minted below party trigger threshold' };
      }

      const partyId = `party_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Calculate party multiplier based on CO minted
      const partyMultiplier = Math.min(
        this.MAX_PARTY_MULTIPLIER,
        this.BASE_PARTY_MULTIPLIER + (coMinted / 10) // +0.1x per CO minted
      );

      // Get Circle of Trust members for the trigger user
      const circleMembers = this.circleOfTrustMembers.get(triggerUserId) || [];
      
      // Calculate content boost
      const algorithmBoost = this.ALGORITHM_BOOST_BASE + (coMinted / 100); // +1% per CO minted
      const circleMemberBoost = circleMembers.length > 0 ? this.CIRCLE_ALGORITHM_BOOST : 0;
      const totalBoost = algorithmBoost + circleMemberBoost;

      // Get airdrop recipients (people at the back of the queue)
      const participants = airdropRecipients.length > 0 ? airdropRecipients : [triggerUserId];

      const partyEvent: PartyEvent = {
        id: partyId,
        coMinted,
        triggerType: 'co_minting',
        triggerUserId,
        participants,
        circleOfTrustMembers: circleMembers,
        totalValue: coMinted * 2000, // CO value in ADA (1 CO = 2000 ADA)
        startedAt: new Date(),
        duration: this.PARTY_DURATION_MINUTES,
        rewards: {
          baseReward: coMinted,
          partyMultiplier,
          circleBoost: circleMembers.length > 0 ? this.CIRCLE_BOOST_MULTIPLIER : 1.0,
          totalReward: coMinted * partyMultiplier * (circleMembers.length > 0 ? this.CIRCLE_BOOST_MULTIPLIER : 1.0)
        },
        status: 'active',
        contentBoost: {
          algorithmBoost,
          circleMemberBoost,
          totalBoost
        }
      };

      this.partyEvents.set(partyId, partyEvent);

      // Create rewards for all participants
      await this.createPartyRewards(partyEvent);

      // Apply content boosts
      await this.applyContentBoosts(partyEvent);

      // Set expiration timer
      setTimeout(() => {
        this.expirePartyEvent(partyId);
      }, this.PARTY_DURATION_MINUTES * 60 * 1000);

      console.log(`🎉 PARTY EVENT TRIGGERED! ${coMinted} CO tokens minted, triggering party with ${partyMultiplier}x multiplier and ${(totalBoost * 100).toFixed(1)}% content boost!`);

      return { success: true, partyId };
    } catch (error) {
      console.error('Error triggering party event:', error);
      return { success: false, error: 'Failed to trigger party event' };
    }
  }

  /**
   * Create party rewards for all participants
   */
  private async createPartyRewards(partyEvent: PartyEvent): Promise<void> {
    const rewards: PartyReward[] = [];

    for (const participantId of partyEvent.participants) {
      const isCircleMember = partyEvent.circleOfTrustMembers.includes(participantId);
      const circleBoost = isCircleMember ? partyEvent.rewards.circleBoost : 1.0;
      
      const reward: PartyReward = {
        userId: participantId,
        partyId: partyEvent.id,
        baseAmount: partyEvent.rewards.baseReward,
        partyMultiplier: partyEvent.rewards.partyMultiplier,
        circleBoost,
        totalReward: partyEvent.rewards.baseReward * partyEvent.rewards.partyMultiplier * circleBoost,
        status: 'pending'
      };

      rewards.push(reward);
    }

    this.partyRewards.set(partyEvent.id, rewards);
  }

  /**
   * Apply content boosts to Circle of Trust members
   */
  private async applyContentBoosts(partyEvent: PartyEvent): Promise<void> {
    const boosts: ContentBoost[] = [];
    const expiresAt = new Date(Date.now() + partyEvent.duration * 60 * 1000);

    for (const memberId of partyEvent.circleOfTrustMembers) {
      const boost: ContentBoost = {
        userId: memberId,
        partyId: partyEvent.id,
        algorithmBoost: partyEvent.contentBoost.algorithmBoost,
        circleMemberBoost: partyEvent.contentBoost.circleMemberBoost,
        totalBoost: partyEvent.contentBoost.totalBoost,
        appliedAt: new Date(),
        expiresAt,
        status: 'active'
      };

      boosts.push(boost);
    }

    // Store boosts for each member
    for (const boost of boosts) {
      const existingBoosts = this.contentBoosts.get(boost.userId) || [];
      existingBoosts.push(boost);
      this.contentBoosts.set(boost.userId, existingBoosts);
    }
  }

  /**
   * Add member to Circle of Trust
   */
  public async addCircleOfTrustMember(userId: string, memberId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const currentMembers = this.circleOfTrustMembers.get(userId) || [];
      
      if (currentMembers.length >= 7) {
        return { success: false, error: 'Circle of Trust is full (7 members maximum)' };
      }

      if (currentMembers.includes(memberId)) {
        return { success: false, error: 'Member already in Circle of Trust' };
      }

      currentMembers.push(memberId);
      this.circleOfTrustMembers.set(userId, currentMembers);

      return { success: true };
    } catch (error) {
      console.error('Error adding Circle of Trust member:', error);
      return { success: false, error: 'Failed to add member' };
    }
  }

  /**
   * Remove member from Circle of Trust
   */
  public async removeCircleOfTrustMember(userId: string, memberId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const currentMembers = this.circleOfTrustMembers.get(userId) || [];
      const updatedMembers = currentMembers.filter(id => id !== memberId);
      
      this.circleOfTrustMembers.set(userId, updatedMembers);

      return { success: true };
    } catch (error) {
      console.error('Error removing Circle of Trust member:', error);
      return { success: false, error: 'Failed to remove member' };
    }
  }

  /**
   * Get Circle of Trust members
   */
  public getCircleOfTrustMembers(userId: string): string[] {
    return this.circleOfTrustMembers.get(userId) || [];
  }

  /**
   * Get active party events
   */
  public getActivePartyEvents(): PartyEvent[] {
    return Array.from(this.partyEvents.values())
      .filter(event => event.status === 'active')
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Get party rewards for user
   */
  public getPartyRewards(userId: string): PartyReward[] {
    const allRewards: PartyReward[] = [];
    
    for (const rewards of this.partyRewards.values()) {
      const userRewards = rewards.filter(reward => reward.userId === userId);
      allRewards.push(...userRewards);
    }

    return allRewards.sort((a, b) => b.partyId.localeCompare(a.partyId));
  }

  /**
   * Get active content boosts for user
   */
  public getActiveContentBoosts(userId: string): ContentBoost[] {
    const userBoosts = this.contentBoosts.get(userId) || [];
    const now = new Date();
    
    return userBoosts.filter(boost => 
      boost.status === 'active' && boost.expiresAt > now
    );
  }

  /**
   * Calculate total content boost for user
   */
  public getTotalContentBoost(userId: string): number {
    const activeBoosts = this.getActiveContentBoosts(userId);
    
    if (activeBoosts.length === 0) return 0;

    // Sum all active boosts
    return activeBoosts.reduce((total, boost) => total + boost.totalBoost, 0);
  }

  /**
   * Claim party reward
   */
  public async claimPartyReward(userId: string, partyId: string): Promise<{ success: boolean; amount?: number; error?: string }> {
    try {
      const rewards = this.partyRewards.get(partyId) || [];
      const userReward = rewards.find(reward => reward.userId === userId && reward.status === 'pending');
      
      if (!userReward) {
        return { success: false, error: 'No pending reward found' };
      }

      userReward.status = 'claimed';
      userReward.claimedAt = new Date();

      return { success: true, amount: userReward.totalReward };
    } catch (error) {
      console.error('Error claiming party reward:', error);
      return { success: false, error: 'Failed to claim reward' };
    }
  }

  /**
   * Expire party event
   */
  private expirePartyEvent(partyId: string): void {
    const partyEvent = this.partyEvents.get(partyId);
    if (!partyEvent) return;

    partyEvent.status = 'expired';
    partyEvent.endedAt = new Date();

    // Expire all associated content boosts
    for (const memberId of partyEvent.circleOfTrustMembers) {
      const userBoosts = this.contentBoosts.get(memberId) || [];
      const updatedBoosts = userBoosts.map(boost => 
        boost.partyId === partyId ? { ...boost, status: 'expired' as const } : boost
      );
      this.contentBoosts.set(memberId, updatedBoosts);
    }

    console.log(`Party event ${partyId} expired`);
  }

  /**
   * Get party statistics
   */
  public getPartyStatistics(): {
    totalParties: number;
    activeParties: number;
    totalValue: number;
    averagePartyValue: number;
    circleMembersBoosted: number;
  } {
    const allParties = Array.from(this.partyEvents.values());
    const activeParties = allParties.filter(party => party.status === 'active');
    
    const totalValue = allParties.reduce((sum, party) => sum + party.totalValue, 0);
    const averagePartyValue = allParties.length > 0 ? totalValue / allParties.length : 0;
    
    const circleMembersBoosted = allParties.reduce((sum, party) => sum + party.circleOfTrustMembers.length, 0);

    return {
      totalParties: allParties.length,
      activeParties: activeParties.length,
      totalValue,
      averagePartyValue,
      circleMembersBoosted
    };
  }
}

export default PartySystemService;



