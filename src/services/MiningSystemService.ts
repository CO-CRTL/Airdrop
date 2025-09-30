import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import OnlineStatusService from './OnlineStatusService';

export interface BaseRates {
  online: number;
  walking: {
    stepsRequired: number;
    ratePerStep: number;
    total: number;
  };
  clicking: {
    ratePerClick: number;
    clicks: number;
    total: number;
    clicksRequired: number;
  };
}

export interface Boosters {
  online: number;
  circleOfTrust: {
    members: number;
    ratePerMember: number;
    total: number;
  };
  connect: {
    connected: boolean;
    ratePerConnection: number;
    total: number;
    lastConnectedAt?: string;
    expiresAt?: string;
  };
}

export interface Bonuses {
  online: number;
  bonds: {
    count: number;
    ratePerBond: number;
    total: number;
  };
  streak: {
    days: number;
    ratePerDay: number;
    total: number;
    maxBonus: number;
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

  private constructor() {}

  public static getInstance(): MiningSystemService {
    if (!MiningSystemService.instance) {
      MiningSystemService.instance = new MiningSystemService();
    }
    return MiningSystemService.instance;
  }

  // Initialize mining rates with default values
  public initializeMiningRates(): MiningRates {
    const onlineStatus = OnlineStatusService.getCurrentOnlineStatus();
    const isOnline = onlineStatus?.isVerified || false;
    
    const miningRates: MiningRates = {
      baseRates: {
        online: isOnline ? 10 : 0, // 10 CO if online/verified, 0 if not
        walking: {
          stepsRequired: 1000,
          ratePerStep: 0.1,
          total: 0
        },
        clicking: {
          ratePerClick: 0.1,
          clicks: 0,
          total: 0,
          clicksRequired: 1000
        }
      },
      boosters: {
        online: 1, // 100%
        circleOfTrust: {
          members: 0,
          ratePerMember: 0.142857142857, // 14.2857142857%
          total: 0
        },
        connect: {
          connected: false,
          ratePerConnection: 1.0, // 100% boost
          total: 0,
          lastConnectedAt: undefined,
          expiresAt: undefined
        }
      },
      bonuses: {
        online: 1, // 100%
        bonds: {
          count: 0,
          ratePerBond: 0.01,
          total: 0
        },
        streak: {
          days: 0,
          ratePerDay: 0.01, // 1% per day
          total: 0,
          maxBonus: 1.0 // 100% cap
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
    
    if (updates.online !== undefined) {
      this.miningRates!.baseRates.online = updates.online;
    }
    
    if (updates.walking) {
      this.miningRates!.baseRates.walking = {
        ...this.miningRates!.baseRates.walking,
        ...updates.walking
      };
      // Recalculate walking total
      this.miningRates!.baseRates.walking.total = 
        this.miningRates!.baseRates.walking.stepsRequired * 
        this.miningRates!.baseRates.walking.ratePerStep;
    }
    
    if (updates.clicking) {
      this.miningRates!.baseRates.clicking = {
        ...this.miningRates!.baseRates.clicking,
        ...updates.clicking
      };
      // Recalculate clicking total
      this.miningRates!.baseRates.clicking.total = 
        this.miningRates!.baseRates.clicking.clicks * 
        this.miningRates!.baseRates.clicking.ratePerClick;
    }
  }

  // Update boosters
  public updateBoosters(updates: Partial<Boosters>): void {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }
    
    if (updates.online !== undefined) {
      this.miningRates!.boosters.online = updates.online;
    }
    
    if (updates.circleOfTrust) {
      this.miningRates!.boosters.circleOfTrust = {
        ...this.miningRates!.boosters.circleOfTrust,
        ...updates.circleOfTrust
      };
      // Recalculate circle of trust total - activates only at 7/7 online
      const members = this.miningRates!.boosters.circleOfTrust.members;
      this.miningRates!.boosters.circleOfTrust.total = members >= 7 ? 1 : 0;
    }
    
    if (updates.connect) {
      this.miningRates!.boosters.connect = {
        ...this.miningRates!.boosters.connect,
        ...updates.connect
      };
      // Recalculate connect total based on expiration
      this.miningRates!.boosters.connect.total = 
        this.isConnectBoostActive() ? 
        this.miningRates!.boosters.connect.ratePerConnection : 0;
    }
    
  }

  // Update bonuses
  public updateBonuses(updates: Partial<Bonuses>): void {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }
    
    if (updates.online !== undefined) {
      this.miningRates!.bonuses.online = updates.online;
    }
    
    if (updates.bonds) {
      this.miningRates!.bonuses.bonds = {
        ...this.miningRates!.bonuses.bonds,
        ...updates.bonds
      };
      // Recalculate bonds total
      this.miningRates!.bonuses.bonds.total = 
        this.miningRates!.bonuses.bonds.count * 
        this.miningRates!.bonuses.bonds.ratePerBond;
    }
    
    if (updates.streak) {
      this.miningRates!.bonuses.streak = {
        ...this.miningRates!.bonuses.streak,
        ...updates.streak
      };
      // Recalculate streak total (capped at maxBonus)
      const calculatedTotal = this.miningRates!.bonuses.streak.days * 
        this.miningRates!.bonuses.streak.ratePerDay;
      this.miningRates!.bonuses.streak.total = 
        Math.min(calculatedTotal, this.miningRates!.bonuses.streak.maxBonus);
    }
  }

  // Calculate total mining rate
  public calculateTotalMiningRate(): number {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { baseRates, boosters, bonuses } = this.miningRates!;
    
    // Base total = Online + Connect(1 if connected)
    const baseConnect = boosters.connect.total > 0 ? 1 : 0;
    const baseTotal = baseRates.online + baseConnect;
    
    // Booster multiplier = 1 + Circle of Trust + Connect
    const boosterMultiplier = 1 + (boosters.circleOfTrust.total || 0) + (boosters.connect.total || 0);
    
    // Bonus multiplier = 1 + Bonds + Chain
    const bonusMultiplier = 1 + (bonuses.bonds.total || 0) + (bonuses.streak.total || 0);
    
    // Total = Base × Boosters × Bonuses
    return baseTotal * boosterMultiplier * bonusMultiplier;
  }

  // Get calculation breakdown
  public getCalculationBreakdown() {
    if (!this.miningRates) {
      this.initializeMiningRates();
    }

    const { baseRates, boosters, bonuses } = this.miningRates!;
    const baseConnect = boosters.connect.total > 0 ? 1 : 0;
    const baseTotal = baseRates.online + baseConnect;
    const boosterMultiplier = 1 + (boosters.circleOfTrust.total || 0) + (boosters.connect.total || 0);
    const bonusMultiplier = 1 + (bonuses.bonds.total || 0) + (bonuses.streak.total || 0);
    const total = baseTotal * boosterMultiplier * bonusMultiplier;
    
    return {
      baseTotal: baseTotal.toFixed(2),
      boosterMultiplier: boosterMultiplier.toFixed(2),
      bonusMultiplier: bonusMultiplier.toFixed(2),
      total: total.toFixed(2)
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

  // Update walking steps (integrated with real step data)
  public async updateWalkingSteps(steps: number): Promise<void> {
    // Each 1000 steps = 0.1 CO (consistent with HomeScreen: 0.0001 CO per step)
    const stepsForCO = Math.floor(steps / 1000);
    const coEarned = stepsForCO * 0.1;
    
    this.updateBaseRates({
      walking: {
        stepsRequired: stepsForCO,
        ratePerStep: 0.1,
        total: coEarned
      }
    });
  }

  // Get current step data from user stats
  public async loadCurrentStepData(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return 0;
      }

      // Load user's current step data (mock data for now)
      const totalSteps = 0;
        await this.updateWalkingSteps(totalSteps);
        return totalSteps;
      
      return 0;
    } catch (error) {
      console.error('Error loading current step data:', error);
      return 0;
    }
  }

  // Update clicking progress
  public async updateClickingProgress(clicks: number): Promise<void> {
    const clicksForCO = Math.floor(clicks / 1000); // Each 1000 clicks = 0.1 CO
    this.updateBaseRates({
      clicking: {
        clicks: clicksForCO,
        ratePerClick: 0.1,
        total: clicksForCO * 0.1,
        clicksRequired: 1000
      }
    });
  }

  // Update circle of trust members
  public async updateCircleOfTrustMembers(members: number): Promise<void> {
    this.updateBoosters({
      circleOfTrust: {
        members,
        ratePerMember: 0.142857142857,
        total: members * 0.142857142857
      }
    });
  }

  // Check if connect boost is still active (within 7 days)
  private isConnectBoostActive(): boolean {
    if (!this.miningRates?.boosters.connect.connected || !this.miningRates.boosters.connect.expiresAt) {
      return false;
    }
    
    const now = new Date();
    const expiresAt = new Date(this.miningRates.boosters.connect.expiresAt);
    return now < expiresAt;
  }

  // Update wallet connection status with 7-day expiration
  public async updateWalletConnection(connected: boolean, transactionHash?: string): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)); // 7 days from now
    
    this.updateBoosters({
      connect: {
        connected,
        ratePerConnection: 1.0, // 100% boost
        total: connected ? 1.0 : 0,
        lastConnectedAt: connected ? now.toISOString() : this.miningRates?.boosters.connect.lastConnectedAt,
        expiresAt: connected ? expiresAt.toISOString() : this.miningRates?.boosters.connect.expiresAt
      }
    });
  }

  // Get time remaining for connect boost
  public getConnectBoostTimeRemaining(): { days: number; hours: number; minutes: number; isActive: boolean } {
    if (!this.miningRates?.boosters.connect.expiresAt) {
      return { days: 0, hours: 0, minutes: 0, isActive: false };
    }

    const now = new Date();
    const expiresAt = new Date(this.miningRates.boosters.connect.expiresAt);
    const timeDiff = expiresAt.getTime() - now.getTime();

    if (timeDiff <= 0) {
      return { days: 0, hours: 0, minutes: 0, isActive: false };
    }

    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

    return { days, hours, minutes, isActive: true };
  }

  // Check if user needs to reconnect (boost expired)
  public needsReconnection(): boolean {
    return this.miningRates?.boosters.connect.connected === true && !this.isConnectBoostActive();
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

  // Update daily streak
  public async updateDailyStreak(days: number): Promise<void> {
    this.updateBonuses({
      streak: {
        days,
        ratePerDay: 0.01,
        total: Math.min(days * 0.01, 1.0),
        maxBonus: 1.0
      }
    });
  }

  // Load user mining data from database
  public async loadUserMiningData(): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return;
      }

      // Load user stats (mock data for now)
      const userData = {
        totalClicks: 0,
        totalSteps: 0,
      };
        
        // Update with user's actual data
        this.updateBaseRates({
          clicking: {
          clicks: userData.totalClicks || 0,
            ratePerClick: 0.1,
          total: (userData.totalClicks || 0) * 0.1,
            clicksRequired: 1000
          }
        });

        this.updateBaseRates({
          walking: {
          stepsRequired: userData.totalSteps || 0,
            ratePerStep: 0.1,
          total: (userData.totalSteps || 0) * 0.1
      }
      });

      // Load activity stats for streak calculation (mock data for now)
      // const activityStats: any[] = [];
      
        // Calculate streak from activity stats
        let streak = 0;
        this.updateDailyStreak(streak);
    } catch (error) {
      console.error('Error loading user mining data:', error);
    }
  }
}

export default MiningSystemService.getInstance();
