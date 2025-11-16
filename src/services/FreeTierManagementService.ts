/**
 * Free Tier Management Service
 * Manages free tier with upgrade prompts, security tips, auto-cycle
 * OAuth signup is underlying provider, with Iagon for QP
 * Visual display of how decentralized wallet is prominently displayed
 */

export interface FreeTierConfig {
  userId: string;
  oauthProvider: string; // Underlying OAuth provider
  currentTier: string;
  usage: {
    compute: number;
    storage: number;
    requests: number;
  };
  limits: {
    compute: number;
    storage: number;
    requests: number;
  };
  expiresAt: Date;
  willAutoCycle: boolean;
  nextTier?: string;
  iagonQP: number; // QP from Iagon
  decentralizationScore: number; // Visual display of decentralization
}

export interface UpgradePrompt {
  type: 'email' | 'notification' | 'in-app';
  message: string;
  urgency: 'low' | 'medium' | 'high';
  actionUrl?: string;
}

export interface SecurityTip {
  id: string;
  title: string;
  message: string;
  category: 'backup' | 'security' | 'best-practices';
}

export default class FreeTierManagementService {
  private static instance: FreeTierManagementService;
  private freeTiers: Map<string, FreeTierConfig> = new Map();

  private constructor() {}

  public static getInstance(): FreeTierManagementService {
    if (!FreeTierManagementService.instance) {
      FreeTierManagementService.instance = new FreeTierManagementService();
    }
    return FreeTierManagementService.instance;
  }

  /**
   * Setup wallet hosting with free tier
   * OAuth signup is underlying provider, with Iagon for QP
   */
  async setupWalletHosting(params: {
    userId: string;
    oauthProvider: string;
    siteUrl: string;
  }): Promise<{
    success: boolean;
    backendUrl?: string;
    freeTier?: FreeTierConfig;
    error?: string;
  }> {
    try {
      // User hosts site, users log in from landing page
      // Get backend based on OAuth with free tier
      const freeTier: FreeTierConfig = {
        userId: params.userId,
        oauthProvider: params.oauthProvider,
        currentTier: 'free',
        usage: {
          compute: 0,
          storage: 0,
          requests: 0,
        },
        limits: {
          compute: 100, // Free tier limits
          storage: 10, // GB
          requests: 1000, // per month
        },
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        willAutoCycle: true,
        nextTier: 'free_tier_2',
        iagonQP: 0,
        decentralizationScore: 50, // Initial score
      };

      this.freeTiers.set(params.userId, freeTier);

      return {
        success: true,
        backendUrl: `https://backend.${params.siteUrl}`,
        freeTier,
      };
    } catch (error) {
      console.error('Error setting up wallet hosting:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to setup wallet hosting',
      };
    }
  }

  /**
   * Check free tier status and auto-cycle if needed
   */
  async checkFreeTierStatus(userId: string): Promise<{
    currentTier: string;
    usage: FreeTierConfig['usage'];
    limit: FreeTierConfig['limits'];
    willAutoCycle: boolean;
    nextTier?: string;
    daysRemaining: number;
  }> {
    const freeTier = this.freeTiers.get(userId);
    if (!freeTier) {
      throw new Error('Free tier not found');
    }

    const daysRemaining = Math.ceil(
      (freeTier.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
    );

    // Check if needs auto-cycle
    if (daysRemaining <= 0 && freeTier.willAutoCycle) {
      await this.autoCycleToNextFreeTier(userId);
      const updatedTier = this.freeTiers.get(userId);
      if (updatedTier) {
        return {
          currentTier: updatedTier.currentTier,
          usage: updatedTier.usage,
          limit: updatedTier.limits,
          willAutoCycle: updatedTier.willAutoCycle,
          nextTier: updatedTier.nextTier,
          daysRemaining: Math.ceil(
            (updatedTier.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
          ),
        };
      }
    }

    return {
      currentTier: freeTier.currentTier,
      usage: freeTier.usage,
      limit: freeTier.limits,
      willAutoCycle: freeTier.willAutoCycle,
      nextTier: freeTier.nextTier,
      daysRemaining,
    };
  }

  /**
   * Auto-cycle to next free tier if not topped up
   * Keeps them on cloud but teaches them about it
   */
  async autoCycleToNextFreeTier(userId: string): Promise<void> {
    const freeTier = this.freeTiers.get(userId);
    if (!freeTier) return;

    // Cycle to next free tier
    const nextTier = freeTier.nextTier || 'free_tier_2';
    
    freeTier.currentTier = nextTier;
    freeTier.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Another 30 days
    freeTier.nextTier = 'free_tier_3'; // Next tier in cycle
    freeTier.usage = {
      compute: 0,
      storage: 0,
      requests: 0,
    };

    this.freeTiers.set(userId, freeTier);

    // Send notification about auto-cycle
    await this.sendUpgradePrompt(userId, {
      type: 'notification',
      message: `Your free tier has auto-cycled to ${nextTier}. Free tier running out - consider upgrading for more features!`,
      urgency: 'medium',
    });
  }

  /**
   * Send upgrade prompts (emails, notifications)
   * Providers need to encourage them to upgrade
   */
  async sendUpgradePrompt(userId: string, prompt: UpgradePrompt): Promise<void> {
    // TODO: Integrate with notification/email service
    console.log('Upgrade prompt:', prompt);
  }

  /**
   * Get security tips for backup
   * User side: encourage backup with security tips, free version running out
   */
  async getSecurityTips(userId: string): Promise<SecurityTip[]> {
    const freeTier = this.freeTiers.get(userId);
    const tips: SecurityTip[] = [];

    if (freeTier) {
      const daysRemaining = Math.ceil(
        (freeTier.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
      );

      if (daysRemaining <= 7) {
        tips.push({
          id: 'backup_urgent',
          title: 'Backup Your Wallet',
          message: 'Your free tier is running out. Make sure to backup your wallet securely!',
          category: 'backup',
        });
      }

      tips.push({
        id: 'backup_general',
        title: 'Secure Your Seed',
        message: 'Always backup your seed phrase in a secure location. Never share it with anyone.',
        category: 'backup',
      });

      tips.push({
        id: 'security_oauth',
        title: 'Multiple OAuth Backups',
        message: 'Connect multiple OAuth providers for additional recovery options.',
        category: 'security',
      });
    }

    return tips;
  }

  /**
   * Get decentralization score for visual display
   * Prominently displayed - shows how decentralized the wallet is
   */
  async getDecentralizationScore(userId: string): Promise<{
    score: number;
    factors: Array<{
      name: string;
      contribution: number;
    }>;
    visualDisplay: 'low' | 'medium' | 'high' | 'very-high';
  }> {
    const freeTier = this.freeTiers.get(userId);
    if (!freeTier) {
      return {
        score: 0,
        factors: [],
        visualDisplay: 'low',
      };
    }

    // Calculate decentralization based on:
    // - Number of OAuth providers
    // - Iagon QP contribution
    // - Multiple cloud solutions
    // - Cross-chain support
    const factors = [
      {
        name: 'OAuth Providers',
        contribution: 20, // Base contribution
      },
      {
        name: 'Iagon QP',
        contribution: freeTier.iagonQP > 0 ? 30 : 0,
      },
      {
        name: 'Cloud Solutions',
        contribution: 25,
      },
      {
        name: 'Cross-Chain',
        contribution: 25,
      },
    ];

    const score = factors.reduce((sum, f) => sum + f.contribution, 0);

    let visualDisplay: 'low' | 'medium' | 'high' | 'very-high';
    if (score < 30) visualDisplay = 'low';
    else if (score < 60) visualDisplay = 'medium';
    else if (score < 85) visualDisplay = 'high';
    else visualDisplay = 'very-high';

    return {
      score,
      factors,
      visualDisplay,
    };
  }

  /**
   * Reward QP for more solutions
   * Users get rewarded QP for adding more solutions
   */
  async rewardQPForSolutions(userId: string, solutionCount: number): Promise<number> {
    const freeTier = this.freeTiers.get(userId);
    if (!freeTier) return 0;

    // Reward QP based on number of solutions
    const qpReward = solutionCount * 10; // 10 QP per solution
    freeTier.iagonQP += qpReward;

    // Update decentralization score
    freeTier.decentralizationScore = Math.min(100, freeTier.decentralizationScore + solutionCount * 5);

    this.freeTiers.set(userId, freeTier);

    return qpReward;
  }
}

