import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ProModeStatus {
  isPro: boolean;
  educationRank: number;
  requiredRank: number;
  unlockedAt?: Date;
  features: ProModeFeature[];
}

export interface ProModeFeature {
  id: string;
  name: string;
  description: string;
  icon: string;
  isUnlocked: boolean;
  category: 'analytics' | 'trading' | 'education' | 'social' | 'premium';
}

class ProModeService {
  private static instance: ProModeService;
  private readonly PRO_MODE_KEY = 'pro_mode_status';
  private readonly REQUIRED_EDUCATION_RANK = 0; // Deprecated - no longer required

  public static getInstance(): ProModeService {
    if (!ProModeService.instance) {
      ProModeService.instance = new ProModeService();
    }
    return ProModeService.instance;
  }

  /**
   * Check if user has Pro mode access
   */
  public async checkProModeStatus(userId: string): Promise<ProModeStatus> {
    try {
      // Removed education rank requirement - Pro mode now available to all
      // Check if user has manually enabled Pro mode
      const stored = await AsyncStorage.getItem(`${this.PRO_MODE_KEY}_${userId}`);
      if (stored) {
        const status: ProModeStatus = JSON.parse(stored);
        return status;
      }
      
      // Default: Pro mode available (no education requirement)
      const features = this.getProModeFeatures(true);
      
      const status: ProModeStatus = {
        isPro: true,
        educationRank: 0, // Deprecated - kept for compatibility
        requiredRank: 0, // Deprecated - no longer required
        unlockedAt: new Date(),
        features,
      };

      // Save status
      await AsyncStorage.setItem(
        `${this.PRO_MODE_KEY}_${userId}`,
        JSON.stringify(status)
      );

      return status;
    } catch (error) {
      console.error('Error checking Pro mode status:', error);
      return {
        isPro: true, // Default to enabled
        educationRank: 0,
        requiredRank: 0,
        features: this.getProModeFeatures(true),
      };
    }
  }

  /**
   * Get Pro mode features
   */
  private getProModeFeatures(isUnlocked: boolean): ProModeFeature[] {
    return [
      {
        id: 'advanced_analytics',
        name: 'Advanced Analytics',
        description: 'Detailed portfolio analytics and performance metrics',
        icon: 'analytics',
        isUnlocked,
        category: 'analytics',
      },
      {
        id: 'priority_support',
        name: 'Priority Support',
        description: '24/7 priority customer support',
        icon: 'headset',
        isUnlocked,
        category: 'premium',
      },
      {
        id: 'enhanced_trading',
        name: 'Enhanced Trading',
        description: 'Advanced trading tools and features',
        icon: 'trending-up',
        isUnlocked,
        category: 'trading',
      },
      {
        id: 'social_features',
        name: 'Social Features',
        description: 'Advanced social trading and community features',
        icon: 'people',
        isUnlocked,
        category: 'social',
      },
      {
        id: 'custom_themes',
        name: 'Custom Themes',
        description: 'Exclusive themes and customization options',
        icon: 'color-palette',
        isUnlocked,
        category: 'premium',
      },
      {
        id: 'api_access',
        name: 'API Access',
        description: 'Developer API access for integrations',
        icon: 'code',
        isUnlocked,
        category: 'premium',
      },
      {
        id: 'early_access',
        name: 'Early Access',
        description: 'Early access to new features and updates',
        icon: 'rocket',
        isUnlocked,
        category: 'premium',
      },
    ];
  }

  /**
   * Get when Pro mode was unlocked
   */
  private async getUnlockedDate(userId: string): Promise<Date | undefined> {
    try {
      const data = await AsyncStorage.getItem(`${this.PRO_MODE_KEY}_${userId}`);
      if (data) {
        const status = JSON.parse(data);
        return status.unlockedAt ? new Date(status.unlockedAt) : new Date();
      }
      return new Date();
    } catch (error) {
      console.error('Error getting unlocked date:', error);
      return new Date();
    }
  }

  /**
   * Get Pro mode requirements
   */
  public getProModeRequirements(): {
    requiredRank: number;
    description: string;
    benefits: string[];
  } {
    return {
      requiredRank: 0, // No longer required
      description: 'Pro mode is available to all users',
      benefits: [
        'Advanced portfolio analytics',
        'Priority customer support',
        'Enhanced trading tools',
        'Social trading features',
        'Custom themes and customization',
        'Developer API access',
        'Early access to new features',
      ],
    };
  }

  /**
   * Check if a specific feature is unlocked
   */
  public async isFeatureUnlocked(userId: string, featureId: string): Promise<boolean> {
    try {
      const status = await this.checkProModeStatus(userId);
      const feature = status.features.find(f => f.id === featureId);
      return feature?.isUnlocked || false;
    } catch (error) {
      console.error('Error checking feature unlock status:', error);
      return false;
    }
  }

  /**
   * Get progress towards Pro mode (deprecated - Pro mode now available to all)
   */
  public async getProModeProgress(userId: string): Promise<{
    currentRank: number;
    requiredRank: number;
    progress: number;
    pointsNeeded: number;
    nextRankPoints: number;
  }> {
    // Pro mode is now available to all - return 100% progress
    return {
      currentRank: 0,
      requiredRank: 0,
      progress: 100,
      pointsNeeded: 0,
      nextRankPoints: 0,
    };
  }
}

export default ProModeService;