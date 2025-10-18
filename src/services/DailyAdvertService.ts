export interface DailyAdvertData {
  id: string;
  title: string;
  message: string;
  packages: CreditPackage[];
  showDate: string;
  isShown: boolean;
  userId: string;
}

export interface CreditPackage {
  id: string;
  name: string;
  price: number;
  credits: number;
  bonus?: number;
  description: string;
  popular?: boolean;
  icon: string;
}

export interface AdvertAnalytics {
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

class DailyAdvertService {
  private static instance: DailyAdvertService;
  
  // Credit packages for daily advert
  private readonly CREDIT_PACKAGES: CreditPackage[] = [
    {
      id: 'daily_10',
      name: 'Quick Boost',
      price: 10,
      credits: 200,
      description: '200 AI Credits - Perfect for daily use',
      icon: '⚡',
      popular: false
    },
    {
      id: 'daily_25',
      name: 'Power Pack',
      price: 25,
      credits: 600,
      bonus: 100,
      description: '600 AI Credits + 100 Bonus (40% more!)',
      icon: '💪',
      popular: true
    },
    {
      id: 'daily_50',
      name: 'Mega Bundle',
      price: 50,
      credits: 1400,
      bonus: 400,
      description: '1400 AI Credits + 400 Bonus (40% more!)',
      icon: '🚀',
      popular: false
    }
  ];

  private constructor() {}

  public static getInstance(): DailyAdvertService {
    if (!DailyAdvertService.instance) {
      DailyAdvertService.instance = new DailyAdvertService();
    }
    return DailyAdvertService.instance;
  }

  /**
   * Check if user should see daily advert
   */
  public async shouldShowDailyAdvert(userId: string): Promise<{
    shouldShow: boolean;
    advertData?: DailyAdvertData;
    reason?: string;
  }> {
    try {
      // Check if user has seen advert today
      const today = new Date().toISOString().split('T')[0];
      const lastShown = await this.getLastAdvertShown(userId);
      
      if (lastShown === today) {
        return {
          shouldShow: false,
          reason: 'Already shown today'
        };
      }

      // Check if user has credits (don't show if they have plenty)
      const userCredits = await this.getUserCredits(userId);
      if (userCredits > 50) {
        return {
          shouldShow: false,
          reason: 'User has sufficient credits'
        };
      }

      // Check if user is active (has used credits recently)
      const isActive = await this.isUserActive(userId);
      if (!isActive) {
        return {
          shouldShow: false,
          reason: 'User not active'
        };
      }

      // Generate advert data
      const advertData: DailyAdvertData = {
        id: `advert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: this.generateAdvertTitle(),
        message: this.generateAdvertMessage(userCredits),
        packages: this.CREDIT_PACKAGES,
        showDate: today,
        isShown: false,
        userId
      };

      return {
        shouldShow: true,
        advertData
      };
    } catch (error) {
      console.error('Error checking daily advert:', error);
      return {
        shouldShow: false,
        reason: 'Error checking advert eligibility'
      };
    }
  }

  /**
   * Mark advert as shown
   */
  public async markAdvertShown(userId: string, advertId: string): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      await this.setLastAdvertShown(userId, today);
      await this.recordAdvertImpression(advertId);
    } catch (error) {
      console.error('Error marking advert as shown:', error);
    }
  }

  /**
   * Record package click
   */
  public async recordPackageClick(advertId: string, packageId: string): Promise<void> {
    try {
      await this.recordAdvertClick(advertId, packageId);
    } catch (error) {
      console.error('Error recording package click:', error);
    }
  }

  /**
   * Record package purchase
   */
  public async recordPackagePurchase(
    advertId: string, 
    packageId: string, 
    amount: number
  ): Promise<void> {
    try {
      await this.recordAdvertConversion(advertId, packageId, amount);
    } catch (error) {
      console.error('Error recording package purchase:', error);
    }
  }

  /**
   * Get advert analytics
   */
  public async getAdvertAnalytics(advertId: string): Promise<AdvertAnalytics> {
    try {
      // This would query analytics data
      return {
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0
      };
    } catch (error) {
      console.error('Error getting advert analytics:', error);
      return {
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0
      };
    }
  }

  /**
   * Generate advert title
   */
  private generateAdvertTitle(): string {
    const titles = [
      "🚀 Boost Your AI Power!",
      "⚡ Get More Claude+ Credits",
      "💎 Unlock Premium AI Features",
      "🎯 Supercharge Your Searches",
      "🔥 Don't Run Out of Credits!",
      "✨ Upgrade Your AI Experience"
    ];
    
    return titles[Math.floor(Math.random() * titles.length)];
  }

  /**
   * Generate advert message based on user's credit level
   */
  private generateAdvertMessage(userCredits: number): string {
    if (userCredits === 0) {
      return "You're out of credits! Get back to searching with our best deals.";
    } else if (userCredits < 10) {
      return "Running low on credits? Stock up now and never miss a search.";
    } else if (userCredits < 25) {
      return "Keep the AI magic going! Top up your credits with our special offers.";
    } else {
      return "Want even more AI power? Check out our premium credit packages.";
    }
  }

  /**
   * Get user's current credits
   */
  private async getUserCredits(userId: string): Promise<number> {
    try {
      // This would integrate with the credit system
      // For now, return a random number for demo
      return Math.floor(Math.random() * 30);
    } catch (error) {
      console.error('Error getting user credits:', error);
      return 0;
    }
  }

  /**
   * Check if user is active (has used credits recently)
   */
  private async isUserActive(userId: string): Promise<boolean> {
    try {
      // Check if user has used credits in the last 7 days
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Error checking user activity:', error);
      return false;
    }
  }

  /**
   * Get last advert shown date for user
   */
  private async getLastAdvertShown(userId: string): Promise<string | null> {
    try {
      // This would check user's last advert shown date
      // For now, return null (never shown)
      return null;
    } catch (error) {
      console.error('Error getting last advert shown:', error);
      return null;
    }
  }

  /**
   * Set last advert shown date for user
   */
  private async setLastAdvertShown(userId: string, date: string): Promise<void> {
    try {
      // This would store the last advert shown date
      console.log(`Marking advert shown for user ${userId} on ${date}`);
    } catch (error) {
      console.error('Error setting last advert shown:', error);
    }
  }

  /**
   * Record advert impression
   */
  private async recordAdvertImpression(advertId: string): Promise<void> {
    try {
      // This would record the impression in analytics
      console.log(`Recording impression for advert ${advertId}`);
    } catch (error) {
      console.error('Error recording advert impression:', error);
    }
  }

  /**
   * Record advert click
   */
  private async recordAdvertClick(advertId: string, packageId: string): Promise<void> {
    try {
      // This would record the click in analytics
      console.log(`Recording click for advert ${advertId}, package ${packageId}`);
    } catch (error) {
      console.error('Error recording advert click:', error);
    }
  }

  /**
   * Record advert conversion
   */
  private async recordAdvertConversion(
    advertId: string, 
    packageId: string, 
    amount: number
  ): Promise<void> {
    try {
      // This would record the conversion in analytics
      console.log(`Recording conversion for advert ${advertId}, package ${packageId}, amount ${amount}`);
    } catch (error) {
      console.error('Error recording advert conversion:', error);
    }
  }

  /**
   * Get available credit packages
   */
  public getCreditPackages(): CreditPackage[] {
    return this.CREDIT_PACKAGES;
  }

  /**
   * Generate personalized advert based on user behavior
   */
  public async generatePersonalizedAdvert(userId: string): Promise<DailyAdvertData> {
    try {
      const userCredits = await this.getUserCredits(userId);
      const userActivity = await this.getUserActivityPattern(userId);
      
      const advertData: DailyAdvertData = {
        id: `personalized_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: this.generatePersonalizedTitle(userActivity),
        message: this.generatePersonalizedMessage(userCredits, userActivity),
        packages: this.CREDIT_PACKAGES,
        showDate: new Date().toISOString().split('T')[0],
        isShown: false,
        userId
      };

      return advertData;
    } catch (error) {
      console.error('Error generating personalized advert:', error);
      throw error;
    }
  }

  /**
   * Get user activity pattern
   */
  private async getUserActivityPattern(userId: string): Promise<{
    mostUsedSpecialization: string;
    averageCreditsPerDay: number;
    peakUsageTime: string;
  }> {
    try {
      // This would analyze user's activity patterns
      // For now, return placeholder data
      return {
        mostUsedSpecialization: 'claude_plus',
        averageCreditsPerDay: 5,
        peakUsageTime: 'evening'
      };
    } catch (error) {
      console.error('Error getting user activity pattern:', error);
      return {
        mostUsedSpecialization: 'claude_plus',
        averageCreditsPerDay: 5,
        peakUsageTime: 'evening'
      };
    }
  }

  /**
   * Generate personalized title
   */
  private generatePersonalizedTitle(activity: any): string {
    const titles = [
      "🎯 Perfect for Your Usage!",
      "⚡ Tailored Just for You",
      "💎 Your AI Upgrade Awaits",
      "🚀 Boost Your Productivity",
      "✨ Enhance Your Experience"
    ];
    
    return titles[Math.floor(Math.random() * titles.length)];
  }

  /**
   * Generate personalized message
   */
  private generatePersonalizedMessage(credits: number, activity: any): string {
    const messages = [
      `Based on your ${activity.mostUsedSpecialization} usage, you'll love these credits!`,
      `Your peak usage is in the ${activity.peakUsageTime} - stay powered up!`,
      `With ${activity.averageCreditsPerDay} credits per day, this package is perfect for you.`,
      `Don't let your AI journey pause - keep the momentum going!`
    ];
    
    return messages[Math.floor(Math.random() * messages.length)];
  }
}

export default DailyAdvertService;


