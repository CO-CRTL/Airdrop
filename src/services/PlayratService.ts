import GuildService from './GuildService';
import FriendsService from './FriendsService';

export interface PlayratCalculation {
  base: {
    connect: number;
    active: number;
    guild: number;
    total: number;
  };
  buffs: {
    party: number;
    stake: number;
    total: number;
  };
  benefits: {
    friends: number;
    chain: number;
    total: number;
  };
  final: {
    dailyPy: number;
    guildReward: number;
    totalPy: number;
  };
}

export interface BaseStats {
  isConnected: boolean;
  isActive: boolean;
  guildReward: number;
}

export interface BuffsStats {
  partyMembers: number;
  isStaked: boolean;
}

export interface BenefitsStats {
  activeFriends: number;
  chainDays: number;
}

export default class PlayratService {
  private static instance: PlayratService;
  private guildService: GuildService;
  private friendsService: FriendsService;

  // Base multipliers - ZEROED FOR LAUNCH
  private readonly CONNECT_MULTIPLIER = 0;
  private readonly ACTIVE_MULTIPLIER = 0;
  private readonly GUILD_BASE_REWARD = 0;

  // Buffs multipliers
  private readonly PARTY_MAX_MEMBERS = 7;
  private readonly PARTY_MULTIPLIER_PER_MEMBER = 14.285714285; // 100% / 7 members
  private readonly STAKE_MULTIPLIER = 1; // 100%

  // Benefits multipliers
  private readonly FRIENDS_MAX = 100;
  private readonly FRIENDS_MULTIPLIER_PER_FRIEND = 1; // 1% per friend
  private readonly CHAIN_MULTIPLIER_PER_DAY = 1; // 1% per day

  private constructor() {
    this.guildService = GuildService.getInstance();
    this.friendsService = FriendsService.getInstance();
  }

  public static getInstance(): PlayratService {
    if (!PlayratService.instance) {
      PlayratService.instance = new PlayratService();
    }
    return PlayratService.instance;
  }

  /**
   * Calculate daily Py rewards using the new formula:
   * BASE(Connect+Active+Guild) x BUFFS(Party+Stake) x BENEFITS(Friends+Chain) = Py/day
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
      const benefits = await this.calculateBenefits(benefitsStats);
      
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
   */
  private calculateBase(stats: BaseStats): PlayratCalculation['base'] {
    const connect = stats.isConnected ? this.CONNECT_MULTIPLIER : 0;
    const active = stats.isActive ? this.ACTIVE_MULTIPLIER : 0;
    const guild = stats.guildReward > 0 ? 1 : 0; // Guild is a one-time +100 Py reward
    
    return {
      connect,
      active,
      guild,
      total: connect + active + guild
    };
  }

  /**
   * Calculate BUFFS components
   */
  private calculateBuffs(stats: BuffsStats): PlayratCalculation['buffs'] {
    // Party calculation: 7 members = 100% bonus
    const partyPercentage = Math.min(
      stats.partyMembers * this.PARTY_MULTIPLIER_PER_MEMBER,
      100
    );
    const party = partyPercentage / 100; // Convert to multiplier

    // Stake calculation: 1 stake = 100% bonus
    const stake = stats.isStaked ? this.STAKE_MULTIPLIER : 0;

    return {
      party,
      stake,
      total: party + stake
    };
  }

  /**
   * Calculate BENEFITS components
   */
  private async calculateBenefits(stats: BenefitsStats): Promise<PlayratCalculation['benefits']> {
    // Friends calculation: 100 friends = 100% bonus
    const friendsPercentage = Math.min(
      stats.activeFriends * this.FRIENDS_MULTIPLIER_PER_FRIEND,
      100
    );
    const friends = friendsPercentage / 100; // Convert to multiplier

    // Chain calculation: 100 days = 100% bonus
    const chainPercentage = Math.min(
      stats.chainDays * this.CHAIN_MULTIPLIER_PER_DAY,
      100
    );
    const chain = chainPercentage / 100; // Convert to multiplier

    return {
      friends,
      chain,
      total: friends + chain
    };
  }

  /**
   * Calculate final Py rewards
   */
  private calculateFinal(
    base: PlayratCalculation['base'],
    buffs: PlayratCalculation['buffs'],
    benefits: PlayratCalculation['benefits']
  ): PlayratCalculation['final'] {
    // Base Py calculation (Connect + Active = 20 Py base)
    const basePy = (base.connect + base.active) * 10; // 10 Py per component
    
    // Apply buffs multiplier
    const buffedPy = basePy * (1 + buffs.total);
    
    // Apply benefits multiplier
    const dailyPy = Math.floor(buffedPy * (1 + benefits.total));
    
    // Guild reward is separate (+100 Py one-time)
    const guildReward = base.guild * this.GUILD_BASE_REWARD;
    
    // Total Py for the day
    const totalPy = dailyPy + guildReward;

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
      const guildReward = guildStatus.hasClaimedGuild ? this.GUILD_BASE_REWARD : 0;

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
  }> {
    try {
      const calculation = await this.calculateCurrentPlayrat();
      
      return {
        base: `BASE (${calculation.base.connect}+${calculation.base.active}+${calculation.base.guild}) = ${calculation.base.total}`,
        buffs: `BUFFS (${calculation.buffs.party.toFixed(2)}+${calculation.buffs.stake.toFixed(2)}) = ${calculation.buffs.total.toFixed(2)}`,
        benefits: `BENEFITS (${calculation.benefits.friends.toFixed(2)}+${calculation.benefits.chain.toFixed(2)}) = ${calculation.benefits.total.toFixed(2)}`,
        total: `TOTAL: ${calculation.final.dailyPy} Py/day + ${calculation.final.guildReward} Guild = ${calculation.final.totalPy} Py`
      };
    } catch (error) {
      console.error('Error getting playrat breakdown:', error);
      return {
        base: 'BASE: Error calculating',
        buffs: 'BUFFS: Error calculating',
        benefits: 'BENEFITS: Error calculating',
        total: 'TOTAL: Error calculating'
      };
    }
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
