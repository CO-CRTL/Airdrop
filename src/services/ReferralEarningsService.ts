/**
 * Referral Earnings Service
 * 
 * Tracks earnings across all brands
 * Onboards to development spheres
 * Self-custody integration
 * 
 * New people joining and referrals baked in should cover costs
 */

import ReferralCodeService from './ReferralCodeService';
import { ReferralEarnings } from './ReferralCodeService';

export interface EarningsBreakdown {
  totalEarnings: number;
  currency: string;
  byProvider: Array<{
    providerId: string;
    providerName: string;
    earnings: number;
    referralCount: number; // Wallet count
    volume: number; // Volume = earnings
    category: string;
  }>;
  byCategory: Record<string, {
    earnings: number;
    count: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    earnings: number;
  }>;
  topEarningProviders: Array<{
    providerId: string;
    providerName: string;
    earnings: number;
    walletCount: number;
    volume: number;
  }>;
  lastUpdated: string;
}

export interface DevelopmentOnboarding {
  userId: string;
  currentTier: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  earningsThreshold: number;
  nextTierThreshold: number;
  progress: number; // 0-100
  unlockedFeatures: string[];
  recommendedActions: string[];
}

class ReferralEarningsService {
  private static instance: ReferralEarningsService;
  private referralCodeService: ReferralCodeService;

  private constructor() {
    this.referralCodeService = ReferralCodeService.getInstance();
  }

  public static getInstance(): ReferralEarningsService {
    if (!ReferralEarningsService.instance) {
      ReferralEarningsService.instance = new ReferralEarningsService();
    }
    return ReferralEarningsService.instance;
  }

  /**
   * Get comprehensive earnings breakdown
   */
  async getEarningsBreakdown(userId: string): Promise<EarningsBreakdown> {
    const earnings = await this.referralCodeService.getTotalEarnings(userId);
    
    // Calculate monthly trend (last 6 months)
    const monthlyTrend = this.calculateMonthlyTrend(earnings);
    
    // Get top earning providers
    const topEarningProviders = earnings.byProvider
      .sort((a, b) => b.earnings - a.earnings)
      .slice(0, 5)
      .map(p => ({
        providerId: p.providerId,
        providerName: p.providerName,
        earnings: p.earnings,
        walletCount: p.referralCount || 0,
        volume: p.earnings,
      }));

    // Enhanced by category with counts
    const byCategoryEnhanced: Record<string, { earnings: number; count: number }> = {};
    Object.keys(earnings.byCategory).forEach(category => {
      byCategoryEnhanced[category] = {
        earnings: earnings.byCategory[category],
        count: earnings.byProvider.filter(p => p.providerId.includes(category)).length,
      };
    });

    return {
      totalEarnings: earnings.totalEarnings,
      currency: earnings.currency,
      byProvider: earnings.byProvider.map(p => ({
        ...p,
        category: 'unknown', // Would be determined from provider
        referralCount: p.referralCount || 0, // Wallet count
        volume: p.earnings, // Volume = earnings
      })),
      byCategory: byCategoryEnhanced,
      monthlyTrend,
      topEarningProviders,
      lastUpdated: earnings.lastUpdated,
    };
  }

  /**
   * Calculate monthly trend
   */
  private calculateMonthlyTrend(earnings: ReferralEarnings): Array<{ month: string; earnings: number }> {
    // Placeholder - would calculate from historical data
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        earnings: Math.random() * earnings.totalEarnings * 0.2, // Placeholder
      });
    }
    return months;
  }

  /**
   * Get development onboarding status
   * Onboards to development spheres based on earnings
   */
  async getDevelopmentOnboarding(userId: string): Promise<DevelopmentOnboarding> {
    const earnings = await this.referralCodeService.getTotalEarnings(userId);
    
    const tiers = [
      { name: 'beginner', threshold: 0 },
      { name: 'intermediate', threshold: 100 },
      { name: 'advanced', threshold: 500 },
      { name: 'expert', threshold: 2000 },
    ];

    let currentTier: DevelopmentOnboarding['currentTier'] = 'beginner';
    let nextTierThreshold = 100;

    for (let i = tiers.length - 1; i >= 0; i--) {
      if (earnings.totalEarnings >= tiers[i].threshold) {
        currentTier = tiers[i].name as DevelopmentOnboarding['currentTier'];
        if (i < tiers.length - 1) {
          nextTierThreshold = tiers[i + 1].threshold;
        } else {
          nextTierThreshold = tiers[i].threshold * 2; // Double for expert+
        }
        break;
      }
    }

    const progress = currentTier === 'expert' 
      ? 100 
      : ((earnings.totalEarnings - tiers.find(t => t.name === currentTier)!.threshold) / 
         (nextTierThreshold - tiers.find(t => t.name === currentTier)!.threshold)) * 100);

    const unlockedFeatures = this.getUnlockedFeatures(currentTier);
    const recommendedActions = this.getRecommendedActions(currentTier, earnings.totalEarnings);

    return {
      userId,
      currentTier,
      earningsThreshold: tiers.find(t => t.name === currentTier)!.threshold,
      nextTierThreshold,
      progress: Math.max(0, Math.min(100, progress)),
      unlockedFeatures,
      recommendedActions,
    };
  }

  /**
   * Get unlocked features based on tier
   */
  private getUnlockedFeatures(tier: DevelopmentOnboarding['currentTier']): string[] {
    const features: Record<string, string[]> = {
      beginner: [
        'Basic referral tracking',
        'Earnings dashboard',
        '7 favorite referrals',
      ],
      intermediate: [
        'Advanced analytics',
        'Multi-provider tracking',
        'Earnings export',
        'Referral code management',
      ],
      advanced: [
        'API access',
        'Custom referral links',
        'Bulk operations',
        'Development tools',
      ],
      expert: [
        'Full platform access',
        'Self-custody integration',
        'Seed phrase management',
        'Advanced development features',
      ],
    };
    return features[tier] || [];
  }

  /**
   * Get recommended actions
   */
  private getRecommendedActions(
    tier: DevelopmentOnboarding['currentTier'],
    currentEarnings: number
  ): string[] {
    const actions: string[] = [];
    
    if (tier === 'beginner') {
      actions.push('Set up referral codes for your favorite providers');
      actions.push('Share your referral links with friends');
      actions.push('Track your earnings in the dashboard');
    } else if (tier === 'intermediate') {
      actions.push('Explore advanced analytics');
      actions.push('Set up multiple referral codes');
      actions.push('Start tracking earnings by category');
    } else if (tier === 'advanced') {
      actions.push('Integrate with development tools');
      actions.push('Set up self-custody wallet');
      actions.push('Explore API access');
    } else {
      actions.push('Pass down seed phrase knowledge');
      actions.push('Help others onboard to development');
      actions.push('Contribute to ecosystem growth');
    }

    return actions;
  }

  /**
   * Track referral conversion
   * When someone uses your referral
   */
  async trackReferralConversion(
    userId: string,
    providerId: string,
    referredUserId: string,
    conversionValue: number
  ): Promise<boolean> {
    // Update earnings
    await this.referralCodeService.updateEarnings(
      userId,
      providerId,
      conversionValue,
      'USD'
    );

    // Track usage
    await this.referralCodeService.trackReferralUsage(
      userId,
      providerId,
      referredUserId
    );

    return true;
  }
}

export default ReferralEarningsService;

