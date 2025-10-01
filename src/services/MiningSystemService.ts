import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import OnlineStatusService from './OnlineStatusService';

export interface BaseRates {
  connect: number;  // 10 CO for wallet login/signature
  active: number;   // 10 CO for on-chain transaction
  total: number;    // Max 20 CO
}

export interface Boosters {
  connect: {
    connected: boolean;
    rate: number;  // 1x baseline (100%)
    lastConnectedAt?: string;
    expiresAt?: string;  // 5-day expiration
    activatedEpoch?: number;  // Epoch when boost was activated
    transactionHash?: string;
  };
  circleOfTrust: {
    members: number;
    ratePerMember: number;  // 0.14285714285
    total: number;          // 1x if exactly 7 members
  };
  active: {
    hasTransaction: boolean;  // Same transaction as base Active
    rate: number;             // 1x if active
    total: number;
    lastTransactionAt?: string;
    expiresAt?: string;  // 5-day expiration (one per epoch)
    activatedEpoch?: number;  // Epoch when active was activated
    transactionHash?: string;
  };
}

export interface Bonuses {
  connect: number;  // 1.0 (100% baseline)
  bonds: {
    count: number;
    ratePerBond: number;  // 0.01 (1% per bond)
    total: number;        // Max 1.0 (100%)
  };
  chain: {
    consecutiveWindows: number;
    ratePerWindow: number;  // 0.01 (1% per window)
    total: number;          // Max 1.0 (100%)
    maxBonus: number;
  };
  streak: {
    days: number;
    ratePerDay: number;  // Could be used for future enhancements
    total: number;
  };
}

export interface MiningRates {
  baseRates: BaseRates;
  boosters: Boosters;
  bonuses: Bonuses;
}

export interface MiningSession {
  userId: string;
  startTime: string;
  endTime?: string;
  baseRates: BaseRates;
  boosters: Boosters;
  bonuses: Bonuses;
  totalRate: number;
  coEarned: number;
  isActive: boolean;
}

class MiningSystemService {
  private static instance: MiningSystemService;
  private currentSession: MiningSession | null = null;
  private miningRates: MiningRates | null = null;
  
  // Memoization cache for calculations
  private cachedCalculation: { 
    ratesSnapshot: string; 
    total: number; 
    breakdown: any 
  } | null = null;

  private constructor() {}

  public static getInstance(): MiningSystemService {
    if (!MiningSystemService.instance) {
      MiningSystemService.instance = new MiningSystemService();
    }
    return MiningSystemService.instance;
  }

  // Initialize mining rates with default values
  public initializeMiningRates(): MiningRates {
    const miningRates: MiningRates = {
      baseRates: {
        connect: 0,   // 10 CO when wallet connected
        active: 0,    // 10 CO when on-chain transaction made
        total: 0
      },
      boosters: {
        connect: {
          connected: false,
          rate: 1.0,   // 1x baseline (100%)
          lastConnectedAt: undefined,
          expiresAt: undefined,
          activatedEpoch: undefined,
          transactionHash: undefined
        },
        circleOfTrust: {
          members: 0,
          ratePerMember: 0.14285714285, // ~14.29%
          total: 0
        },
        active: {
          hasTransaction: false,
          rate: 1.0,    // 1x when active
          total: 0,
          lastTransactionAt: undefined,
          expiresAt: undefined,
          activatedEpoch: undefined,
          transactionHash: undefined
        }
      },
      bonuses: {
        connect: 1.0, // 100% baseline
        bonds: {
          count: 0,
          ratePerBond: 0.01,  // 1% per bond
          total: 0
        },
        chain: {
          consecutiveWindows: 0,
          ratePerWindow: 0.01,  // 1% per window
          total: 0,
          maxBonus: 1.0         // 100% cap
        },
        streak: {
          days: 0,
          ratePerDay: 0.01,  // Could be used for future enhancements
          total: 0
        }
      }
    };

    this.miningRates = miningRates;
    return miningRates;
  }

  // Get current mining rates
  public getMiningRates(): MiningRates {
    if (!this.miningRates) {
      return this.initializeMiningRates();
    }
    return this.miningRates;
  }

  // Update base rates
  public updateBaseRates(updates: Partial<BaseRates>): void {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }
    
    if (updates.connect !== undefined) {
      this.miningRates!.baseRates.connect = updates.connect;
    }
    
    if (updates.active !== undefined) {
      this.miningRates!.baseRates.active = updates.active;
    }
    
    // Recalculate total
    this.miningRates!.baseRates.total = 
      this.miningRates!.baseRates.connect + 
      this.miningRates!.baseRates.active;
  }

  // Update boosters
  public updateBoosters(updates: Partial<Boosters>): void {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }
    
    if (updates.connect) {
      this.miningRates!.boosters.connect = {
        ...this.miningRates!.boosters.connect,
        ...updates.connect
      };
    }
    
    if (updates.circleOfTrust) {
      this.miningRates!.boosters.circleOfTrust = {
        ...this.miningRates!.boosters.circleOfTrust,
        ...updates.circleOfTrust
      };
      // Recalculate circle of trust total - activates only at exactly 7 online
      const members = this.miningRates!.boosters.circleOfTrust.members;
      this.miningRates!.boosters.circleOfTrust.total = members === 7 ? 1 : 0;
    }
    
    if (updates.active) {
      this.miningRates!.boosters.active = {
        ...this.miningRates!.boosters.active,
        ...updates.active
      };
      // Recalculate active total
      this.miningRates!.boosters.active.total = 
        this.miningRates!.boosters.active.hasTransaction ? 
        this.miningRates!.boosters.active.rate : 0;
    }
  }

  // Update bonuses
  public updateBonuses(updates: Partial<Bonuses>): void {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }
    
    if (updates.connect !== undefined) {
      this.miningRates!.bonuses.connect = updates.connect;
    }
    
    if (updates.bonds) {
      this.miningRates!.bonuses.bonds = {
        ...this.miningRates!.bonuses.bonds,
        ...updates.bonds
      };
      // Recalculate bonds total (max 1.0 = 100%)
      this.miningRates!.bonuses.bonds.total = Math.min(
        this.miningRates!.bonuses.bonds.count * 
        this.miningRates!.bonuses.bonds.ratePerBond,
        1.0
      );
    }
    
    if (updates.chain) {
      this.miningRates!.bonuses.chain = {
        ...this.miningRates!.bonuses.chain,
        ...updates.chain
      };
      // Recalculate chain total (capped at maxBonus = 1.0)
      const calculatedTotal = this.miningRates!.bonuses.chain.consecutiveWindows * 
        this.miningRates!.bonuses.chain.ratePerWindow;
      this.miningRates!.bonuses.chain.total = 
        Math.min(calculatedTotal, this.miningRates!.bonuses.chain.maxBonus);
    }
    
    if (updates.streak) {
      this.miningRates!.bonuses.streak = {
        ...this.miningRates!.bonuses.streak,
        ...updates.streak
      };
    }
  }

  // Calculate total mining rate (with memoization)
  // Formula: Base × Boosters × Bonuses
  public calculateTotalMiningRate(): number {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    // Create a snapshot of current rates for cache comparison
    const ratesSnapshot = JSON.stringify(this.miningRates);

    // Return cached result if rates haven't changed
    if (this.cachedCalculation && this.cachedCalculation.ratesSnapshot === ratesSnapshot) {
      return this.cachedCalculation.total;
    }

    const { baseRates, boosters, bonuses } = this.miningRates!;
    
    // Base total = Connect (10) + Active (10) = 0 to 20 CO
    const baseTotal = baseRates.connect + baseRates.active;
    
    // Booster multiplier = Connect (1) + Circle of Trust (0 or 1) + Active (0 or 1) = 1x to 3x
    const connectBoost = boosters.connect.connected ? boosters.connect.rate : 0;
    const boosterMultiplier = connectBoost + 
                             (boosters.circleOfTrust.total || 0) + 
                             (boosters.active.total || 0);
    
    // Bonus multiplier = Connect (1) + Bonds (0 to 1) + Chain (0 to 1) = 1x to 3x
    const bonusMultiplier = bonuses.connect + 
                           (bonuses.bonds.total || 0) + 
                           (bonuses.chain.total || 0);
    
    // Total = Base × Boosters × Bonuses
    // Max: 20 × 3 × 3 = 180 CO per window
    const total = baseTotal * boosterMultiplier * bonusMultiplier;

    // Cache the result
    this.cachedCalculation = {
      ratesSnapshot,
      total,
      breakdown: { baseTotal, boosterMultiplier, bonusMultiplier }
    };

    return total;
  }

  // Get calculation breakdown (uses cached calculation when available)
  public getCalculationBreakdown() {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    // Calculate total (will use cache if available)
    const total = this.calculateTotalMiningRate();

    // Use cached breakdown if available
    if (this.cachedCalculation && this.cachedCalculation.breakdown) {
      const { baseTotal, boosterMultiplier, bonusMultiplier } = this.cachedCalculation.breakdown;
      const { baseRates, boosters, bonuses } = this.miningRates!;
      const connectBoost = boosters.connect.connected ? boosters.connect.rate : 0;

      return {
        baseTotal,
        boosterMultiplier,
        bonusMultiplier,
        total,
        base: {
          connect: baseRates.connect,
          active: baseRates.active,
          total: baseTotal
        },
        boosters: {
          connect: connectBoost,
          circleOfTrust: boosters.circleOfTrust.total || 0,
          active: boosters.active.total || 0,
          total: boosterMultiplier
        },
        bonuses: {
          connect: bonuses.connect,
          bonds: bonuses.bonds.total || 0,
          chain: bonuses.chain.total || 0,
          total: bonusMultiplier
        },
        totalRate: total.toFixed(2)
      };
    }

    // Fallback to recalculation (shouldn't happen often)
    const { baseRates, boosters, bonuses } = this.miningRates!;
    const baseTotal = baseRates.connect + baseRates.active;
    const connectBoost = boosters.connect.connected ? boosters.connect.rate : 0;
    const boosterMultiplier = connectBoost + 
                             (boosters.circleOfTrust.total || 0) + 
                             (boosters.active.total || 0);
    const bonusMultiplier = bonuses.connect + 
                           (bonuses.bonds.total || 0) + 
                           (bonuses.chain.total || 0);
    
    return {
      baseTotal,
      boosterMultiplier,
      bonusMultiplier,
      total,
      base: {
        connect: baseRates.connect,
        active: baseRates.active,
        total: baseTotal
      },
      boosters: {
        connect: connectBoost,
        circleOfTrust: boosters.circleOfTrust.total || 0,
        active: boosters.active.total || 0,
        total: boosterMultiplier
      },
      bonuses: {
        connect: bonuses.connect,
        bonds: bonuses.bonds.total || 0,
        chain: bonuses.chain.total || 0,
        total: bonusMultiplier
      },
      totalRate: total.toFixed(2)
    };
  }

  // Start mining session
  public async startMiningSession(): Promise<MiningSession> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const miningRates = this.getMiningRates();
      const totalRate = this.calculateTotalMiningRate();

      const session: MiningSession = {
        userId: user.userId,
        startTime: new Date().toISOString(),
        baseRates: { ...miningRates.baseRates },
        boosters: { ...miningRates.boosters },
        bonuses: { ...miningRates.bonuses },
        totalRate,
        coEarned: 0,
        isActive: true
      };

      // Save to database (mock for now)
      console.log('Mining session started:', session);

      this.currentSession = session;
      return session;
    } catch (error) {
      console.error('Error starting mining session:', error);
      throw error;
    }
  }

  // End mining session
  public async endMiningSession(): Promise<MiningSession | null> {
    if (!this.currentSession) {
      return null;
    }

    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const endTime = new Date().toISOString();
      const startTime = new Date(this.currentSession.startTime);
      const duration = (new Date(endTime).getTime() - startTime.getTime()) / (1000 * 60 * 60); // hours
      
      // Calculate CO earned based on duration and rate
      const coEarned = this.currentSession.totalRate * duration;

      const updatedSession: MiningSession = {
        ...this.currentSession,
        endTime,
        coEarned,
        isActive: false
      };

      // Update database (mock for now)
      console.log('Mining session ended:', updatedSession);

      this.currentSession = null;
      return updatedSession;
    } catch (error) {
      console.error('Error ending mining session:', error);
      throw error;
    }
  }

  // Get current session
  public getCurrentSession(): MiningSession | null {
    return this.currentSession;
  }

  // Check if user can access mining rates (must be online/verified)
  public async canAccessMiningRates(): Promise<boolean> {
    const onlineStatus = await OnlineStatusService.checkOnlineStatus();
    return onlineStatus.canAccessMiningRates;
  }

  // Get online status for display
  public async getOnlineStatus() {
    return await OnlineStatusService.checkOnlineStatus();
  }

  // Update Connect base - wallet login/signature
  public async updateConnect(connected: boolean): Promise<void> {
    this.updateBaseRates({
      connect: connected ? 10 : 0 // 10 CO if wallet connected
    });
  }

  // Update wallet connection with 5-day expiration (one per epoch)
  public async updateWalletConnection(connected: boolean, transactionHash?: string, currentEpoch?: number): Promise<void> {
    const now = new Date();
    const expiresAt = connected ? new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000)) : undefined; // 5 days
    
    this.updateBoosters({
      connect: {
        connected,
        rate: 1.0,
        lastConnectedAt: connected ? now.toISOString() : this.miningRates?.boosters.connect.lastConnectedAt,
        expiresAt: expiresAt?.toISOString(),
        activatedEpoch: connected && currentEpoch !== undefined ? currentEpoch : this.miningRates?.boosters.connect.activatedEpoch,
        transactionHash: transactionHash || this.miningRates?.boosters.connect.transactionHash
      }
    });
    
    // Also update base rate
    await this.updateConnect(connected);
  }

  // Check if user can activate Connect boost this epoch
  public canActivateBoostThisEpoch(currentEpoch: number): boolean {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { connect } = this.miningRates!.boosters;
    
    // If no previous activation, can activate
    if (!connect.activatedEpoch) {
      return true;
    }

    // Can only activate if current epoch is different from activation epoch
    return currentEpoch !== connect.activatedEpoch;
  }

  // Check if user can activate Active boost this epoch
  public canActivateActiveThisEpoch(currentEpoch: number): boolean {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { active } = this.miningRates!.boosters;
    
    // If no previous activation, can activate
    if (!active.activatedEpoch) {
      return true;
    }

    // Can only activate if current epoch is different from activation epoch
    return currentEpoch !== active.activatedEpoch;
  }

  // Get remaining time for connect boost (5-day expiration)
  public getConnectBoostTimeRemaining(): { isActive: boolean; days: number; hours: number; minutes: number } {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { connect } = this.miningRates!.boosters;
    
    if (!connect.connected || !connect.expiresAt) {
      return { isActive: false, days: 0, hours: 0, minutes: 0 };
    }

    const now = new Date();
    const expiresAt = new Date(connect.expiresAt);
    const diffMs = expiresAt.getTime() - now.getTime();

    if (diffMs <= 0) {
      // Boost has expired, update state
      this.updateBoosters({
        connect: {
          ...connect,
          connected: false
        }
      });
      return { isActive: false, days: 0, hours: 0, minutes: 0 };
    }

    const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));

    return { isActive: true, days, hours, minutes };
  }

  // Get remaining time for active boost (5-day expiration)
  public getActiveBoostTimeRemaining(): { isActive: boolean; days: number; hours: number; minutes: number } {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { active } = this.miningRates!.boosters;
    
    if (!active.hasTransaction || !active.expiresAt) {
      return { isActive: false, days: 0, hours: 0, minutes: 0 };
    }

    const now = new Date();
    const expiresAt = new Date(active.expiresAt);
    const diffMs = expiresAt.getTime() - now.getTime();

    if (diffMs <= 0) {
      // Boost has expired, update state
      this.updateBoosters({
        active: {
          ...active,
          hasTransaction: false
        }
      });
      // Also update base rate
      this.updateBaseRates({
        active: 0
      });
      return { isActive: false, days: 0, hours: 0, minutes: 0 };
    }

    const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));

    return { isActive: true, days, hours, minutes };
  }

  // Update Active base and booster - on-chain transaction (one per epoch)
  public async updateActive(hasTransaction: boolean, transactionHash?: string, currentEpoch?: number): Promise<void> {
    const now = new Date();
    const expiresAt = hasTransaction ? new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000)) : undefined; // 5 days
    
    // Update base (10 CO)
    this.updateBaseRates({
      active: hasTransaction ? 10 : 0
    });
    
    // Update booster (1x multiplier)
    this.updateBoosters({
      active: {
        hasTransaction,
        rate: 1.0,
        total: hasTransaction ? 1.0 : 0,
        lastTransactionAt: hasTransaction ? now.toISOString() : this.miningRates?.boosters.active.lastTransactionAt,
        expiresAt: expiresAt?.toISOString(),
        activatedEpoch: hasTransaction && currentEpoch !== undefined ? currentEpoch : this.miningRates?.boosters.active.activatedEpoch,
        transactionHash: transactionHash || this.miningRates?.boosters.active.transactionHash
      }
    });
  }

  // Update circle of trust members
  public async updateCircleOfTrustMembers(members: number): Promise<void> {
    this.updateBoosters({
      circleOfTrust: {
        members,
        ratePerMember: 0.14285714285,
        total: members === 7 ? 1 : 0  // Only active at exactly 7
      }
    });
  }

  // Update bonds count
  public async updateBondsCount(count: number): Promise<void> {
    this.updateBonuses({
      bonds: {
        count,
        ratePerBond: 0.01,
        total: count * 0.01
      }
    });
  }

  // Update chain (consecutive windows)
  public async updateChain(consecutiveWindows: number): Promise<void> {
    this.updateBonuses({
      chain: {
        consecutiveWindows,
        ratePerWindow: 0.01,  // 1% per window
        total: Math.min(consecutiveWindows * 0.01, 1.0),  // Max 100%
        maxBonus: 1.0
      }
    });
  }

  // Break the chain (user missed a window)
  public async breakChain(): Promise<void> {
    this.updateChain(0);
  }

  // Load user mining data from database
  public async loadUserMiningData(): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return;
      }

      // Load wallet connection status
      // const walletConnected = await checkWalletConnection();
      // this.updateConnect(walletConnected);

      // Load active transaction status
      // const hasActiveTransaction = await checkActiveTransaction();
      // this.updateActive(hasActiveTransaction);

      // Load circle of trust members
      // const cotMembers = await getCircleOfTrustMembers();
      // this.updateCircleOfTrustMembers(cotMembers.length);

      // Load bonds count
      // const bondsCount = await getBondsCount();
      // this.updateBondsCount(bondsCount);

      // Load chain (consecutive windows)
      // const chainWindows = await getConsecutiveWindows();
      // this.updateChain(chainWindows);

    } catch (error) {
      console.error('Error loading user mining data:', error);
    }
  }
}

export default MiningSystemService.getInstance();
