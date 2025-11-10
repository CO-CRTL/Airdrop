/**
 * CircleOfTrustVerificationService
 * Privacy-first: Track screen usage (not who) via AsyncStorage
 * 
 * Formula: Energy (O + QP) / Time (ERG + ADA) = Human
 * 4 Quadrants (90-degree blocks) = Full Circle:
 * 1. O = Stake pools + Miners + Cloud (25%)
 * 2. QP = Energy (<Pages components and contributions>) (25%)
 * 3. ERG = CO + PY / 24 hours (25%)
 * 4. ADA = CO + PY / 24 hours (25%)
 * 
 * Color Bands:
 * - Red: 0-29
 * - Orange: 30-49
 * - Green: 50-100 (anything >= 50 is green)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CircleOfTrustScore {
  score: number; // 0-100
  colorBand: 'red' | 'orange' | 'green';
  quadrants: {
    o: number;      // Stake pools + Miners + Cloud (0-25)
    qp: number;    // Energy from Pages/components/contributions (0-25)
    erg: number;   // ERG: CO + PY / 24 hours (0-25)
    ada: number;   // ADA: CO + PY / 24 hours (0-25)
  };
  lastUpdated: Date;
  nextUpdate: Date;
}

export interface ScreenUsageData {
  screenName: string;
  viewCount: number;
  lastViewed: string; // ISO timestamp
  // NO personal data - just screen usage stats
}

export default class CircleOfTrustVerificationService {
  private static instance: CircleOfTrustVerificationService;
  private readonly STORAGE_KEY = 'circle_of_trust_screen_usage'; // Anonymous aggregation
  private readonly USER_SCORE_KEY = 'circle_of_trust_score'; // Per-user score (local only)
  
  public static getInstance(): CircleOfTrustVerificationService {
    if (!CircleOfTrustVerificationService.instance) {
      CircleOfTrustVerificationService.instance = new CircleOfTrustVerificationService();
    }
    return CircleOfTrustVerificationService.instance;
  }

  /**
   * Calculate Circle of Trust Score
   * Energy (O + QP) / Time (ERG + ADA) = Human
   */
  async calculateScore(userId: string): Promise<CircleOfTrustScore> {
    // Quadrant 1: O = Stake pools + Miners + Cloud (0-25)
    const oScore = await this.calculateOScore(userId);
    
    // Quadrant 2: QP = Energy from Pages/components/contributions (0-25)
    const qpScore = await this.calculateQPScore(userId);
    
    // Quadrant 3: ERG = CO + PY / 24 hours (0-25)
    const ergScore = await this.calculateERGScore(userId);
    
    // Quadrant 4: ADA = CO + PY / 24 hours (0-25)
    const adaScore = await this.calculateADAScore(userId);
    
    // Total Score = Sum of 4 quadrants (0-100)
    const totalScore = oScore + qpScore + ergScore + adaScore;
    
    // Color Band (50+ is green)
    const colorBand = totalScore >= 50 ? 'green' : totalScore >= 30 ? 'orange' : 'red';
    
    return {
      score: Math.min(Math.max(totalScore, 0), 100),
      colorBand,
      quadrants: {
        o: Math.min(Math.max(oScore, 0), 25),
        qp: Math.min(Math.max(qpScore, 0), 25),
        erg: Math.min(Math.max(ergScore, 0), 25),
        ada: Math.min(Math.max(adaScore, 0), 25),
      },
      lastUpdated: new Date(),
      nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };
  }

  /**
   * Quadrant 1: O = Stake pools + Miners + Cloud (0-25)
   */
  private async calculateOScore(userId: string): Promise<number> {
    let score = 0;
    
    // Stake Pools (0-10 points)
    const stakePoolScore = await this.getStakePoolScore(userId);
    score += stakePoolScore;
    
    // Miners (0-8 points)
    const minerScore = await this.getMinerScore(userId);
    score += minerScore;
    
    // Cloud (0-7 points)
    const cloudScore = await this.getCloudScore(userId);
    score += cloudScore;
    
    return Math.min(score, 25);
  }

  /**
   * Quadrant 2: QP = Energy from Pages/components/contributions (0-25)
   */
  private async calculateQPScore(userId: string): Promise<number> {
    try {
      const QualityPointsService = require('./QualityPointsService').default;
      const qpService = QualityPointsService.getInstance();
      const userQP = await qpService.getUserQP(userId);
      const totalQP = userQP.manual + userQP.auto;
      
      // QP from Pages/Components (screen interactions)
      const screenQP = await this.getScreenQP(userId);
      
      // QP from Contributions (on-chain actions)
      const contributionQP = await this.getContributionQP(userId);
      
      // Energy saved from appliances
      const HouseholdApplianceService = require('./HouseholdApplianceService').default;
      const applianceService = HouseholdApplianceService.getInstance();
      const appliances = await applianceService.getUserAppliances(userId);
      const energySaved = appliances.reduce((sum, a) => sum + (a.energySaved || 0), 0);
      
      // Calculate score: QP + Energy (0-25)
      // 10 points for QP, 8 points for screen interactions, 7 points for energy
      const qpPoints = Math.min(totalQP / 1000, 10); // 10 points for 1000+ QP
      const screenPoints = Math.min(screenQP / 100, 8); // 8 points for 100+ screen QP
      const energyPoints = Math.min(energySaved / 50, 7); // 7 points for 50+ kWh saved
      
      return Math.min(qpPoints + screenPoints + energyPoints, 25);
    } catch (error) {
      console.error('Error calculating QP score:', error);
      return 0;
    }
  }

  /**
   * Quadrant 3: ERG = CO + PY / 24 hours (0-25)
   */
  private async calculateERGScore(userId: string): Promise<number> {
    try {
      // Get ERG CO + PY tokens in last 24 hours
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const ergoCO = await this.getERGOTokens(userId, 'CO', last24Hours);
      const ergoPY = await this.getERGOTokens(userId, 'PY', last24Hours);
      
      // Calculate score based on CO + PY per 24 hours
      // 15 points for CO, 10 points for PY
      const coPoints = Math.min(ergoCO / 10, 15); // 15 points for 10+ CO tokens
      const pyPoints = Math.min(ergoPY / 24, 10); // 10 points for 24+ PY tokens (1 per hour)
      
      return Math.min(coPoints + pyPoints, 25);
    } catch (error) {
      console.error('Error calculating ERG score:', error);
      return 0;
    }
  }

  /**
   * Quadrant 4: ADA = CO + PY / 24 hours (0-25)
   */
  private async calculateADAScore(userId: string): Promise<number> {
    try {
      // Get ADA CO + PY tokens in last 24 hours
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const adaCO = await this.getADATokens(userId, 'CO', last24Hours);
      const adaPY = await this.getADATokens(userId, 'PY', last24Hours);
      
      // Calculate score based on CO + PY per 24 hours
      // 15 points for CO, 10 points for PY
      const coPoints = Math.min(adaCO / 10, 15); // 15 points for 10+ CO tokens
      const pyPoints = Math.min(adaPY / 24, 10); // 10 points for 24+ PY tokens (1 per hour)
      
      return Math.min(coPoints + pyPoints, 25);
    } catch (error) {
      console.error('Error calculating ADA score:', error);
      return 0;
    }
  }

  /**
   * Track Screen Usage (Privacy-first: No personal data)
   */
  async trackScreenUsage(screenName: string): Promise<void> {
    try {
      // Get anonymous screen usage data
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      const screenUsage: Record<string, ScreenUsageData> = data ? JSON.parse(data) : {};
      
      // Update screen usage (anonymous - no userId)
      if (!screenUsage[screenName]) {
        screenUsage[screenName] = {
          screenName,
          viewCount: 0,
          lastViewed: new Date().toISOString(),
        };
      }
      
      screenUsage[screenName].viewCount += 1;
      screenUsage[screenName].lastViewed = new Date().toISOString();
      
      // Store anonymous data
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(screenUsage));
    } catch (error) {
      console.error('Error tracking screen usage:', error);
    }
  }

  /**
   * Get Screen Usage Stats (Anonymous)
   */
  async getScreenUsageStats(): Promise<ScreenUsageData[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];
      
      const screenUsage: Record<string, ScreenUsageData> = JSON.parse(data);
      return Object.values(screenUsage).sort((a, b) => b.viewCount - a.viewCount);
    } catch (error) {
      console.error('Error getting screen usage stats:', error);
      return [];
    }
  }

  /**
   * Helper Methods
   */
  private async getStakePoolScore(userId: string): Promise<number> {
    try {
      const BlockfrostService = require('./BlockfrostService').default;
      const blockfrostService = BlockfrostService.getInstance();
      
      const walletAddress = await this.getUserWalletAddress(userId);
      if (!walletAddress) return 0;
      
      const delegation = await blockfrostService.getStakeDelegation(walletAddress);
      if (!delegation.isDelegated) return 0;
      
      // Calculate score based on staked amount and epochs
      const stakedAmount = await this.getStakedAmount(walletAddress);
      const epochsActive = await this.getEpochsActive(walletAddress, delegation.poolId!);
      
      const amountScore = Math.min(stakedAmount / 1000, 6); // 6 points for 1000+ ADA
      const epochsScore = Math.min(epochsActive / 10, 4); // 4 points for 10+ epochs
      
      return Math.min(amountScore + epochsScore, 10);
    } catch (error) {
      return 0;
    }
  }

  private async getMinerScore(userId: string): Promise<number> {
    try {
      // Check if user is mining (cloud compute, etc.)
      const MultiProviderService = require('./MultiProviderService').default;
      const providerService = MultiProviderService.getInstance();
      const setup = await providerService.getUserProviderSetup(userId);
      
      // Mining score based on cloud compute usage
      const miningScore = setup.activeProviders.length * 2; // 2 points per provider
      
      return Math.min(miningScore, 8);
    } catch (error) {
      return 0;
    }
  }

  private async getCloudScore(userId: string): Promise<number> {
    try {
      // Cloud storage/compute usage
      const MultiProviderService = require('./MultiProviderService').default;
      const providerService = MultiProviderService.getInstance();
      const setup = await providerService.getUserProviderSetup(userId);
      
      // Cloud score based on active providers
      const cloudProviders = setup.activeProviders.filter(p => 
        ['aws', 'gcp', 'azure', 'supabase'].includes(p.id)
      );
      
      return Math.min(cloudProviders.length * 1.75, 7); // 1.75 points per cloud provider
    } catch (error) {
      return 0;
    }
  }

  private async getScreenQP(userId: string): Promise<number> {
    // QP earned from screen interactions
    // In production, query QP interactions related to screen usage
    return 0; // Placeholder
  }

  private async getContributionQP(userId: string): Promise<number> {
    // QP earned from on-chain contributions
    // In production, query QP interactions related to contributions
    return 0; // Placeholder
  }

  private async getERGOTokens(userId: string, tokenType: 'CO' | 'PY', since: Date): Promise<number> {
    try {
      // Get ERGO tokens from last 24 hours
      // In production, query on-chain transactions
      const ErgoDispenserService = require('./ErgoDispenserService').default;
      const ergoService = ErgoDispenserService.getInstance();
      
      // Query user's ERGO token balance/transactions
      return 0; // Placeholder - would query actual on-chain data
    } catch (error) {
      return 0;
    }
  }

  private async getADATokens(userId: string, tokenType: 'CO' | 'PY', since: Date): Promise<number> {
    try {
      // Get ADA tokens from last 24 hours
      // In production, query on-chain transactions
      const CardanoActiveSignService = require('./CardanoActiveSignService').default;
      const cardanoService = CardanoActiveSignService.getInstance();
      
      // Query user's Cardano token balance/transactions
      return 0; // Placeholder - would query actual on-chain data
    } catch (error) {
      return 0;
    }
  }

  private async getUserWalletAddress(userId: string): Promise<string | null> {
    try {
      const OAuthService = require('./OAuthService').default;
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      return oauthUsers[0]?.walletAddress || null;
    } catch (error) {
      return null;
    }
  }

  private async getStakedAmount(address: string): Promise<number> {
    try {
      const BlockfrostService = require('./BlockfrostService').default;
      const blockfrostService = BlockfrostService.getInstance();
      const account = await blockfrostService.request(`/accounts/${address}`);
      return account.controlled_amount / 1_000_000; // Convert to ADA
    } catch (error) {
      return 0;
    }
  }

  private async getEpochsActive(address: string, poolId: string): Promise<number> {
    // In production, calculate epochs since delegation
    return 0; // Placeholder
  }
}

export default CircleOfTrustVerificationService.getInstance();



