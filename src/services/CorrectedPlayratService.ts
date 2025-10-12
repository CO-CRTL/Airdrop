import GuildService from './GuildService';
import FriendsService from './FriendsService';

export interface PlayratCalculation {
  base: {
    connect: number;        // 1 x 1 = 10 Py
    active: number;         // 1 x 1 = 10 Py  
    guild: number;          // +100 Py (one-time reward)
    total: number;          // 20 Py base + 100 Py guild = 120 Py
  };
  buffs: {
    party: number;          // 7 x 14.285714285% = 100%
    stake: number;          // 1 x 100% = 100%
    total: number;          // 200% total buff
  };
  benefits: {
    friends: number;        // 100 x 1% = 100%
    chain: number;          // 100 x 1% = 100%
    total: number;          // 200% total benefit
  };
  final: {
    dailyPy: number;        // Base Py after buffs and benefits
    guildReward: number;    // Guild reward (separate)
    totalPy: number;        // Total Py for the day
  };
}

export interface BaseStats {
  isConnected: boolean;     // Login to AD, verifying wallet holder
  isActive: boolean;        // Sign on-chain transaction
  guildReward: number;      // +100 Py one-time reward
}

export interface BuffsStats {
  partyMembers: number;     // Must have 7 party members
  isStaked: boolean;        // Delegate wallet to stake pool
}

export interface BenefitsStats {
  activeFriends: number;    // 100 friends for max bonus
  chainDays: number;        // Consecutive days verified
}

export default class CorrectedPlayratService {
  private static instance: CorrectedPlayratService;
  private guildService: GuildService;
  private friendsService: FriendsService;

  // BASE COMPONENTS (as specified) - ZEROED FOR LAUNCH
  private readonly CONNECT_BASE_PY = 0;       // 0 x 1 = 0 Py
  private readonly ACTIVE_BASE_PY = 0;        // 0 x 1 = 0 Py
  private readonly GUILD_REWARD_PY = 0;       // +0 Py one-time reward

  // BUFFS COMPONENTS (as specified)
  private readonly PARTY_MAX_MEMBERS = 7;     // Must have 7 party members
  private readonly PARTY_MULTIPLIER_PER_MEMBER = 14.285714285; // 100% / 7 = 14.285714285%
  private readonly STAKE_MULTIPLIER = 100;    // 1 x 100% = 100%

  // BENEFITS COMPONENTS (as specified)
  private readonly FRIENDS_MAX = 100;         // 100 friends for max bonus
  private readonly FRIENDS_MULTIPLIER_PER_FRIEND = 1; // 1% per friend
  private readonly CHAIN_MULTIPLIER_PER_DAY = 1;      // 1% per day

  private constructor() {
    this.guildService = GuildService.getInstance();
    this.friendsService = FriendsService.getInstance();
  }

  public static getInstance(): CorrectedPlayratService {
    if (!CorrectedPlayratService.instance) {
      CorrectedPlayratService.instance = new CorrectedPlayratService();
    }
    return CorrectedPlayratService.instance;
  }

  /**
   * Calculate daily Py rewards using the CORRECTED formula:
   * BASE(Connect+Active+Guild) x BUFFS(Party+Stake) x BENEFITS(Friends+Chain) = Py/day
   * 
   * BASE: Connect(10) + Active(10) + Guild(100) = 120 Py
   * BUFFS: Party(100%) + Stake(100%) = 200% = 2.0x multiplier
   * BENEFITS: Friends(100%) + Chain(100%) = 200% = 2.0x multiplier
   * 
   * Final: 120 Py x 2.0 x 2.0 = 480 Py + 100 Py Guild = 580 Py total
   */
  async calculatePlayrat(
    baseStats: BaseStats,
    buffsStats: BuffsStats,
    benefitsStats: BenefitsStats
  ): Promise<PlayratCalculation> {
    try {
      // Calculate BASE components
      const base = this.calculateBase(baseStats);
      
      // Calculate BUFFS components
      const buffs = this.calculateBuffs(buffsStats);
      
      // Calculate BENEFITS components
      const benefits = this.calculateBenefits(benefitsStats);
      
      // Calculate final Py
      const final = this.calculateFinal(base, buffs, benefits);

      return {
        base,
        buffs,
        benefits,
        final
      };
    } catch (error) {
      console.error('Error calculating playrat:', error);
      throw error;
    }
  }

  /**
   * Calculate BASE components
   * Connect: 1 x 1 = 1 Py
   * Active: 1 x 1 = 1 Py
   * Guild: +10 Py (one-time reward, separate from base calculation)
   */
  private calculateBase(stats: BaseStats): PlayratCalculation['base'] {
    const connect = stats.isConnected ? this.CONNECT_BASE_PY : 0;  // 1 Py
    const active = stats.isActive ? this.ACTIVE_BASE_PY : 0;       // 1 Py
    const guild = stats.guildReward > 0 ? this.GUILD_REWARD_PY : 0; // 10 Py (separate)
    
    return {
      connect,
      active,
      guild,
      total: connect + active // Guild is separate, not part of base total
    };
  }

  /**
   * Calculate BUFFS components
   * Party: 7 x 14.285714285% = 100%
   * Stake: 1 x 100% = 100%
   * Total: 200% = 2.0x multiplier
   */
  private calculateBuffs(stats: BuffsStats): PlayratCalculation['buffs'] {
    // Party calculation: 7 members = 100% bonus
    const partyPercentage = Math.min(
      stats.partyMembers * this.PARTY_MULTIPLIER_PER_MEMBER,
      100
    );
    const party = partyPercentage / 100; // Convert to multiplier (1.0 = 100%)

    // Stake calculation: 1 stake = 100% bonus
    const stake = stats.isStaked ? this.STAKE_MULTIPLIER / 100 : 0; // Convert to multiplier (1.0 = 100%)

    return {
      party,
      stake,
      total: 1.0 + party + stake // 1.0 base + 1.0 party + 1.0 stake = 3.0x total multiplier
    };
  }

  /**
   * Calculate BENEFITS components
   * Friends: 100 x 1% = 100%
   * Chain: 100 x 1% = 100%
   * Total: 200% = 2.0x multiplier
   */
  private calculateBenefits(stats: BenefitsStats): PlayratCalculation['benefits'] {
    // Friends calculation: 100 friends = 100% bonus
    const friendsPercentage = Math.min(
      stats.activeFriends * this.FRIENDS_MULTIPLIER_PER_FRIEND,
      100
    );
    const friends = friendsPercentage / 100; // Convert to multiplier (1.0 = 100%)

    // Chain calculation: 100 days = 100% bonus
    const chainPercentage = Math.min(
      stats.chainDays * this.CHAIN_MULTIPLIER_PER_DAY,
      100
    );
    const chain = chainPercentage / 100; // Convert to multiplier (1.0 = 100%)

    return {
      friends,
      chain,
      total: 1.0 + friends + chain // 1.0 base + 1.0 friends + 1.0 chain = 3.0x total multiplier
    };
  }

  /**
   * Calculate final Py rewards
   * Formula: BASE x BUFFS x BENEFITS = Py/day
   * 
   * BASE: Connect (10) + Active (10) + Guild (100) = 120 Py
   * BUFFS: Party (100%) + Stake (100%) = 3.0x multiplier (1.0 base + 1.0 party + 1.0 stake)
   * BENEFITS: Friends (100%) + Chain (100%) = 3.0x multiplier (1.0 base + 1.0 friends + 1.0 chain)
   * 
   * Daily Py: 120 x 3.0 x 3.0 = 1080 Py
   * Note: Guild is now included in BASE and affected by multipliers
   */
  private calculateFinal(
    base: PlayratCalculation['base'],
    buffs: PlayratCalculation['buffs'],
    benefits: PlayratCalculation['benefits']
  ): PlayratCalculation['final'] {
    // Base Py calculation (Connect + Active + Guild)
    const basePy = base.connect + base.active + base.guild; // 120 Py max
    
    // Apply buffs multiplier: BASE x BUFFS
    const buffedPy = basePy * buffs.total; // 120 x 3.0 = 360 Py
    
    // Apply benefits multiplier: BUFFED x BENEFITS
    const dailyPy = Math.floor(buffedPy * benefits.total); // 360 x 3.0 = 1080 Py
    
    // Guild is now part of BASE, so no separate guild reward
    const guildReward = 0; // Guild is included in dailyPy calculation
    
    // Total Py for the day
    const totalPy = dailyPy; // 1080 Py total

    return {
      dailyPy,
      guildReward,
      totalPy
    };
  }

  /**
   * Get current base stats
   */
  async getCurrentBaseStats(): Promise<BaseStats> {
    try {
      // Check if user is connected (has wallet)
      const isConnected = true; // This would be determined by wallet connection status
      
      // Check if user is active (signed transaction today)
      const isActive = await this.checkIfActiveToday();
      
      // Get guild reward status
      const guildStatus = await this.guildService.getGuildStatus();
      const guildReward = guildStatus.hasClaimedGuild ? this.GUILD_REWARD_PY : 0;

      return {
        isConnected,
        isActive,
        guildReward
      };
    } catch (error) {
      console.error('Error getting base stats:', error);
      return {
        isConnected: false,
        isActive: false,
        guildReward: 0
      };
    }
  }

  /**
   * Get current buffs stats
   */
  async getCurrentBuffsStats(): Promise<BuffsStats> {
    try {
      // Get party members count (this would come from your party system)
      const partyMembers = await this.getPartyMembersCount();
      
      // Check if user is staked (this would come from your staking system)
      const isStaked = await this.checkIfStaked();

      return {
        partyMembers,
        isStaked
      };
    } catch (error) {
      console.error('Error getting buffs stats:', error);
      return {
        partyMembers: 0,
        isStaked: false
      };
    }
  }

  /**
   * Get current benefits stats
   */
  async getCurrentBenefitsStats(): Promise<BenefitsStats> {
    try {
      // Get active friends count
      const activeFriends = await this.friendsService.getActiveFriends();
      const activeFriendsCount = activeFriends.length;
      
      // Get chain days (consecutive days verified)
      const chainDays = await this.getChainDays();

      return {
        activeFriends: activeFriendsCount,
        chainDays
      };
    } catch (error) {
      console.error('Error getting benefits stats:', error);
      return {
        activeFriends: 0,
        chainDays: 0
      };
    }
  }

  /**
   * Calculate current playrat with all current stats
   */
  async calculateCurrentPlayrat(): Promise<PlayratCalculation> {
    try {
      const baseStats = await this.getCurrentBaseStats();
      const buffsStats = await this.getCurrentBuffsStats();
      const benefitsStats = await this.getCurrentBenefitsStats();

      return await this.calculatePlayrat(baseStats, buffsStats, benefitsStats);
    } catch (error) {
      console.error('Error calculating current playrat:', error);
      throw error;
    }
  }

  /**
   * Get playrat breakdown for display
   */
  async getPlayratBreakdown(): Promise<{
    base: string;
    buffs: string;
    benefits: string;
    total: string;
    explanation: string;
  }> {
    try {
      const calculation = await this.calculateCurrentPlayrat();
      
      return {
        base: `BASE: Connect(${calculation.base.connect}) + Active(${calculation.base.active}) = ${calculation.base.total} Py`,
        buffs: `BUFFS: Party(${(calculation.buffs.party * 100).toFixed(2)}%) + Stake(${(calculation.buffs.stake * 100).toFixed(2)}%) = ${(calculation.buffs.total * 100).toFixed(2)}%`,
        benefits: `BENEFITS: Friends(${(calculation.benefits.friends * 100).toFixed(2)}%) + Chain(${(calculation.benefits.chain * 100).toFixed(2)}%) = ${(calculation.benefits.total * 100).toFixed(2)}%`,
        total: `TOTAL: ${calculation.final.dailyPy} Py/day + ${calculation.final.guildReward} Py Guild = ${calculation.final.totalPy} Py`,
        explanation: `Formula: ${calculation.base.total} Py × ${(1 + calculation.buffs.total).toFixed(1)}x × ${(1 + calculation.benefits.total).toFixed(1)}x + ${calculation.final.guildReward} Py Guild = ${calculation.final.totalPy} Py`
      };
    } catch (error) {
      console.error('Error getting playrat breakdown:', error);
      return {
        base: 'BASE: Error calculating',
        buffs: 'BUFFS: Error calculating',
        benefits: 'BENEFITS: Error calculating',
        total: 'TOTAL: Error calculating',
        explanation: 'Error calculating playrat'
      };
    }
  }

  /**
   * Get maximum possible Py per day
   */
  getMaxPossiblePy(): number {
    // Max base: 10 + 10 = 20 Py
    const maxBase = this.CONNECT_BASE_PY + this.ACTIVE_BASE_PY;
    
    // Max buffs: 100% + 100% = 200% = 2.0x
    const maxBuffs = 2.0;
    
    // Max benefits: 100% + 100% = 200% = 2.0x
    const maxBenefits = 2.0;
    
    // Max daily Py: 20 × 2.0 × 2.0 = 80 Py
    const maxDailyPy = Math.floor(maxBase * maxBuffs * maxBenefits);
    
    // Max guild reward: 100 Py
    const maxGuildReward = this.GUILD_REWARD_PY;
    
    // Total max: 80 + 100 = 180 Py
    return maxDailyPy + maxGuildReward;
  }

  /**
   * Get reward system explanation
   */
  getRewardSystemExplanation(): string {
    return `
REWARD SYSTEM BREAKDOWN:

BASE COMPONENTS:
• Connect: 1 × 1 = 10 Py (Login to AD, verifying wallet holder)
• Active: 1 × 1 = 10 Py (Sign on-chain transaction, covering network fee)
• Guild: +100 Py (One-time reward per OAuth provider)

BUFFS COMPONENTS:
• Party: 7 × 14.285714285% = 100% (Must have 7 party members)
• Stake: 1 × 100% = 100% (Delegate wallet to stake pool)

BENEFITS COMPONENTS:
• Friends: 100 × 1% = 100% (100 friends for max bonus)
• Chain: 100 × 1% = 100% (100 consecutive days verified)

FORMULA:
BASE(Connect+Active) × (1 + BUFFS) × (1 + BENEFITS) + Guild = Py/day

MAXIMUM REWARD:
20 Py × 2.0 × 2.0 + 100 Py = 180 Py/day
    `.trim();
  }

  // Helper methods (these would integrate with your existing systems)
  private async checkIfActiveToday(): Promise<boolean> {
    // This would check if user signed a transaction today
    // Implementation depends on your transaction tracking system
    return false; // Placeholder
  }

  private async getPartyMembersCount(): Promise<number> {
    // This would get the current party members count
    // Implementation depends on your party system
    return 0; // Placeholder
  }

  private async checkIfStaked(): Promise<boolean> {
    // This would check if user has staked their ADA
    // Implementation depends on your staking system
    return false; // Placeholder
  }

  private async getChainDays(): Promise<number> {
    // This would get the consecutive days verified
    // Implementation depends on your chain tracking system
    return 0; // Placeholder
  }
}
