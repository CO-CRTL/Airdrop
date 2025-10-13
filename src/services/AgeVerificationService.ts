import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AgeVerificationData {
  isVerified: boolean;
  age?: number;
  birthDate?: string;
  verificationMethod?: 'self_declared' | 'document' | 'parental_consent';
  parentalConsent?: boolean;
  restrictionsAccepted: boolean;
  timestamp: string;
}

export interface UserRestrictions {
  canAccessPublicChats: boolean;
  canAccessSwaps: boolean;
  canAccessTrading: boolean;
  canAccessAdvancedFeatures: boolean;
  canAccessCommunityFeatures: boolean;
  canAccessFeed: boolean;
  canAccessMessaging: boolean;
  canAccessMining: boolean;
  canAccessWallet: boolean;
  canAccessDispenser: boolean;
  canAccessPlayrate: boolean;
}

class AgeVerificationService {
  private static instance: AgeVerificationService;
  private readonly STORAGE_KEY = 'age_verification_data';
  private readonly MIN_AGE = 18;

  private constructor() {}

  public static getInstance(): AgeVerificationService {
    if (!AgeVerificationService.instance) {
      AgeVerificationService.instance = new AgeVerificationService();
    }
    return AgeVerificationService.instance;
  }

  /**
   * Verify user age and store verification data
   */
  public async verifyAge(
    birthDate: string,
    verificationMethod: 'self_declared' | 'document' | 'parental_consent' = 'self_declared',
    parentalConsent: boolean = false
  ): Promise<AgeVerificationData> {
    const age = this.calculateAge(birthDate);
    const isVerified = age >= this.MIN_AGE || (age < this.MIN_AGE && parentalConsent);

    const verificationData: AgeVerificationData = {
      isVerified,
      age,
      birthDate,
      verificationMethod,
      parentalConsent,
      restrictionsAccepted: !isVerified,
      timestamp: new Date().toISOString()
    };

    await this.storeVerificationData(verificationData);
    return verificationData;
  }

  /**
   * Get current age verification status
   */
  public async getVerificationStatus(): Promise<AgeVerificationData | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting age verification status:', error);
      return null;
    }
  }

  /**
   * Check if user is under 18 and has restrictions
   */
  public async isUnder18WithRestrictions(): Promise<boolean> {
    const verificationData = await this.getVerificationStatus();
    return verificationData ? !verificationData.isVerified : false;
  }

  /**
   * Get user restrictions based on age verification
   */
  public async getUserRestrictions(): Promise<UserRestrictions> {
    const verificationData = await this.getVerificationStatus();
    const isUnder18 = verificationData ? !verificationData.isVerified : false;

    if (!isUnder18) {
      // Full access for users 18+
      return {
        canAccessPublicChats: true,
        canAccessSwaps: true,
        canAccessTrading: true,
        canAccessAdvancedFeatures: true,
        canAccessCommunityFeatures: true,
        canAccessFeed: true,
        canAccessMessaging: true,
        canAccessMining: true,
        canAccessWallet: true,
        canAccessDispenser: true,
        canAccessPlayrate: true,
      };
    }

    // Restricted access for users under 18
    return {
      canAccessPublicChats: false,
      canAccessSwaps: false,
      canAccessTrading: false,
      canAccessAdvancedFeatures: false,
      canAccessCommunityFeatures: true, // Allow community features with moderation
      canAccessFeed: true, // Feed is allowed with content moderation
      canAccessMessaging: true, // Allow messaging with parental oversight
      canAccessMining: true, // Mining is allowed
      canAccessWallet: true, // Wallet is allowed
      canAccessDispenser: true, // Dispenser is allowed
      canAccessPlayrate: true, // Playrate is allowed
    };
  }

  /**
   * Check if user can access a specific feature
   */
  public async canAccessFeature(feature: keyof UserRestrictions): Promise<boolean> {
    const restrictions = await this.getUserRestrictions();
    return restrictions[feature];
  }

  /**
   * Update parental consent status
   */
  public async updateParentalConsent(hasConsent: boolean): Promise<void> {
    const verificationData = await this.getVerificationStatus();
    if (verificationData) {
      verificationData.parentalConsent = hasConsent;
      verificationData.isVerified = verificationData.age >= this.MIN_AGE || hasConsent;
      verificationData.timestamp = new Date().toISOString();
      await this.storeVerificationData(verificationData);
    }
  }

  /**
   * Clear age verification data (for testing or account reset)
   */
  public async clearVerificationData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing age verification data:', error);
    }
  }

  /**
   * Get age-appropriate content filters
   */
  public async getContentFilters(): Promise<{
    allowMatureContent: boolean;
    allowFinancialAdvice: boolean;
    allowTradingContent: boolean;
    allowCommunityFeatures: boolean;
  }> {
    const verificationData = await this.getVerificationStatus();
    const isUnder18 = verificationData ? !verificationData.isVerified : false;

    return {
      allowMatureContent: !isUnder18,
      allowFinancialAdvice: !isUnder18,
      allowTradingContent: !isUnder18,
      allowCommunityFeatures: !isUnder18,
    };
  }

  /**
   * Get educational content recommendations for under-18 users
   */
  public getEducationalContent(): {
    title: string;
    description: string;
    type: 'info' | 'warning' | 'educational';
  }[] {
    return [
      {
        title: 'Learning About Cryptocurrency',
        description: 'Discover the basics of blockchain technology and digital currencies in a safe, educational environment.',
        type: 'educational'
      },
      {
        title: 'Safe Online Practices',
        description: 'Learn about online safety, privacy, and responsible digital citizenship.',
        type: 'educational'
      },
      {
        title: 'Financial Literacy',
        description: 'Build foundational knowledge about money, savings, and basic financial concepts.',
        type: 'educational'
      },
      {
        title: 'Parental Guidance Recommended',
        description: 'Some features are restricted for users under 18. Parental consent may be required for full access.',
        type: 'info'
      }
    ];
  }

  /**
   * Calculate age from birth date
   */
  private calculateAge(birthDate: string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  }

  /**
   * Store verification data
   */
  private async storeVerificationData(data: AgeVerificationData): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error storing age verification data:', error);
      throw error;
    }
  }

  /**
   * Validate birth date format
   */
  public validateBirthDate(birthDate: string): { isValid: boolean; error?: string } {
    const date = new Date(birthDate);
    const today = new Date();
    
    if (isNaN(date.getTime())) {
      return { isValid: false, error: 'Invalid date format' };
    }
    
    if (date > today) {
      return { isValid: false, error: 'Birth date cannot be in the future' };
    }
    
    const age = this.calculateAge(birthDate);
    if (age < 0) {
      return { isValid: false, error: 'Invalid age' };
    }
    
    if (age > 120) {
      return { isValid: false, error: 'Age seems unrealistic' };
    }
    
    return { isValid: true };
  }

  /**
   * Get age verification requirements
   */
  public getVerificationRequirements(): {
    minAge: number;
    requiredDocuments: string[];
    parentalConsentRequired: boolean;
    restrictions: string[];
  } {
    return {
      minAge: this.MIN_AGE,
      requiredDocuments: ['Birth certificate', 'Government ID'],
      parentalConsentRequired: true,
      restrictions: [
        'No public chat access',
        'No trading or swap features',
        'No advanced financial tools',
        'No community features',
        'Content moderation enabled',
        'Educational content prioritized'
      ]
    };
  }
}

export default AgeVerificationService;
