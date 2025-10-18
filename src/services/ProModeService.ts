import AsyncStorage from '@react-native-async-storage/async-storage';
import EducationService from './EducationService';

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
  private readonly REQUIRED_EDUCATION_RANK = 10;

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
      const educationService = EducationService.getInstance();
      const educationRank = await educationService.getEducationRank(userId);
      
      const isPro = educationRank >= this.REQUIRED_EDUCATION_RANK;
      
      const features = this.getProModeFeatures(isPro);
      
      const status: ProModeStatus = {
        isPro,
        educationRank,
        requiredRank: this.REQUIRED_EDUCATION_RANK,
        unlockedAt: isPro ? await this.getUnlockedDate(userId) : undefined,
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
        isPro: false,
        educationRank: 0,
        requiredRank: this.REQUIRED_EDUCATION_RANK,
        features: this.getProModeFeatures(false),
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
        id: 'premium_courses',
        name: 'Premium Courses',
        description: 'Access to exclusive educational content',
        icon: 'school',
        isUnlocked,
        category: 'education',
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
      requiredRank: this.REQUIRED_EDUCATION_RANK,
      description: 'Reach Education Rank 10 to unlock Pro mode features',
      benefits: [
        'Advanced portfolio analytics',
        'Priority customer support',
        'Enhanced trading tools',
        'Premium educational content',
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
   * Get progress towards Pro mode
   */
  public async getProModeProgress(userId: string): Promise<{
    currentRank: number;
    requiredRank: number;
    progress: number;
    pointsNeeded: number;
    nextRankPoints: number;
  }> {
    try {
      const educationService = EducationService.getInstance();
      const currentRank = await educationService.getEducationRank(userId);
      const requiredRank = this.REQUIRED_EDUCATION_RANK;
      
      const progress = Math.min((currentRank / requiredRank) * 100, 100);
      const pointsNeeded = Math.max(0, requiredRank - currentRank);
      const nextRankPoints = requiredRank;
    
    return {
        currentRank,
        requiredRank,
        progress,
        pointsNeeded,
        nextRankPoints,
      };
    } catch (error) {
      console.error('Error getting Pro mode progress:', error);
      return {
        currentRank: 0,
        requiredRank: this.REQUIRED_EDUCATION_RANK,
        progress: 0,
        pointsNeeded: this.REQUIRED_EDUCATION_RANK,
        nextRankPoints: this.REQUIRED_EDUCATION_RANK,
      };
    }
  }
}

export default ProModeService;