import FriendsService from './FriendsService';

export interface PlayratCalculation {
  base: {
    connect: number;        // 1 Py for being connected
    active: number;         // 1 Py for being active  
    total: number;          // 2 Py base total (Connect + Active)
  };
  buffs: {
    party: number;          // Removed - no multipliers
    stake: number;          // Removed - no multipliers
    total: number;          // 1.0x base multiplier only
  };
  benefits: {
    friends: number;        // Removed - no multipliers
    chain: number;          // Removed - no multipliers
    total: number;          // 1.0x base multiplier only
  };
  final: {
    dailyPy: number;        // 2 Py total (1+1=2)
    totalPy: number;        // 2 Py total for the day
  };
}

export interface BaseStats {
  isConnected: boolean;     // Login to AD, verifying wallet holder
  isActive: boolean;        // Sign on-chain transaction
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
  private friendsService: FriendsService;

  // BASE COMPONENTS - On-chain only, 1 Py each (Connect, Active)
  private readonly CONNECT_BASE_PY = 1;       // 1 Py for being connected
  private readonly ACTIVE_BASE_PY = 1;        // 1 Py for being active

  // BUFFS COMPONENTS (as specified)
  private readonly PARTY_MAX_MEMBERS = 7;     // Must have 7 party members
  private readonly PARTY_MULTIPLIER_PER_MEMBER = 14.285714285; // 100% / 7 = 14.285714285%
  private readonly STAKE_MULTIPLIER = 100;    // 1 x 100% = 100%

  // BENEFITS COMPONENTS (as specified)
  private readonly FRIENDS_MAX = 100;         // 100 friends for max bonus
  private readonly FRIENDS_MULTIPLIER_PER_FRIEND = 1; // 1% per friend
  private readonly CHAIN_MULTIPLIER_PER_DAY = 1;      // 1% per day

  private constructor() {
    this.friendsService = FriendsService.getInstance();
  }

  public static getInstance(): CorrectedPlayratService {
    if (!CorrectedPlayratService.instance) {
      CorrectedPlayratService.instance = new CorrectedPlayratService();
    }
    return CorrectedPlayratService.instance;
  }

  // On-chain reward model: BASE only, no multipliers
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
   * Connect: 10 Py
   * Active: 10 Py
   * Guilds removed - only Connect and Active levels
   */
  private calculateBase(stats: BaseStats): PlayratCalculation['base'] {
    const connect = stats.isConnected ? this.CONNECT_BASE_PY : 0;  // 10 Py
    const active = stats.isActive ? this.ACTIVE_BASE_PY : 0;       // 10 Py
    
    return {
      connect,
      active,
      total: connect + active // Guilds removed
    };
  }

  // Multipliers removed (off-chain). Return neutral (no effect).
  private calculateBuffs(_stats: BuffsStats): PlayratCalculation['buffs'] {
    return {
      party: 0,
      stake: 0,
      total: 1.0
    };
  }

  // Multipliers removed (off-chain). Return neutral (no effect).
  private calculateBenefits(_stats: BenefitsStats): PlayratCalculation['benefits'] {
    return {
      friends: 0,
      chain: 0,
      total: 1.0
    };
  }

  // Final = BASE only (no multipliers)
  private calculateFinal(
    base: PlayratCalculation['base'],
    buffs: PlayratCalculation['buffs'],
    benefits: PlayratCalculation['benefits']
  ): PlayratCalculation['final'] {
    const dailyPy = base.connect + base.active;
    const totalPy = dailyPy;

    return {
      dailyPy,
      totalPy
    };
  }

  /**
   * Get current base stats
   * Guilds removed - only Connect and Active levels
   */
  async getCurrentBaseStats(): Promise<BaseStats> {
    try {
      // Check if user is connected (has wallet)
      const isConnected = true; // This would be determined by wallet connection status
      
      // Check if user is active (signed transaction today)
      const isActive = await this.checkIfActiveToday();

      return {
        isConnected,
        isActive
      };
    } catch (error) {
      console.error('Error getting base stats:', error);
      return {
        isConnected: false,
        isActive: false
      };
    }
  }

  /**
   * Get current buffs stats
   */
  async getCurrentBuffsStats(): Promise<BuffsStats> {
    return { partyMembers: 0, isStaked: false };
  }

  /**
   * Get current benefits stats
   */
  async getCurrentBenefitsStats(): Promise<BenefitsStats> {
    return { activeFriends: 0, chainDays: 0 };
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
    return this.CONNECT_BASE_PY + this.ACTIVE_BASE_PY; // 2 Py
  }

  /**
   * Get reward system explanation
   */
  getRewardSystemExplanation(): string {
    return `On-chain reward model: Connect = 1 Py, Active = 1 Py. No multipliers.`;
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
