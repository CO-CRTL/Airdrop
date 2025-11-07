/**
 * Referral Code Service
 * 
 * Manages referral codes for all providers
 * Similar to API key management - users can set referral codes for everything
 * Tracks earnings across all brands
 * Supports 7 favorite referrals display
 * 
 * All commerce is via providers - referral only
 */

import * as SecureStore from 'expo-secure-store';

export interface ReferralCode {
  providerId: string;
  providerName: string;
  referralCode: string;
  category: 'exchange' | 'cloud' | 'shopping' | 'payment' | 'education' | 'gaming' | 'travel' | 'insurance' | 'trading' | 'telecom' | 'subscription' | 'oauth';
  isFavorite: boolean; // For 7 favorite display
  earnings: {
    total: number;
    currency: string;
    lastUpdated: string;
  };
  addedAt: string;
  lastUsed?: string;
}

export interface ReferralEarnings {
  totalEarnings: number;
  currency: string;
  byProvider: Array<{
    providerId: string;
    providerName: string;
    earnings: number;
    referralCount: number;
  }>;
  byCategory: Record<string, number>;
  lastUpdated: string;
}

class ReferralCodeService {
  private static instance: ReferralCodeService;
  private readonly STORAGE_KEY = 'user_referral_codes';
  private readonly EARNINGS_KEY = 'referral_earnings';

  private constructor() {}

  public static getInstance(): ReferralCodeService {
    if (!ReferralCodeService.instance) {
      ReferralCodeService.instance = new ReferralCodeService();
    }
    return ReferralCodeService.instance;
  }

  /**
   * Save referral code for a provider
   */
  async saveReferralCode(userId: string, referralCode: ReferralCode): Promise<boolean> {
    try {
      const codes = await this.getReferralCodes(userId);
      const existingIndex = codes.findIndex(c => c.providerId === referralCode.providerId);
      
      if (existingIndex >= 0) {
        codes[existingIndex] = referralCode;
      } else {
        codes.push(referralCode);
      }

      await SecureStore.setItemAsync(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(codes)
      );

      return true;
    } catch (error) {
      console.error('Error saving referral code:', error);
      return false;
    }
  }

  /**
   * Get all referral codes for user
   */
  async getReferralCodes(userId: string): Promise<ReferralCode[]> {
    try {
      const data = await SecureStore.getItemAsync(`${this.STORAGE_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting referral codes:', error);
      return [];
    }
  }

  /**
   * Get referral code for specific provider
   */
  async getReferralCode(userId: string, providerId: string): Promise<ReferralCode | null> {
    const codes = await this.getReferralCodes(userId);
    return codes.find(c => c.providerId === providerId) || null;
  }

  /**
   * Get 7 favorite referral codes
   */
  async getFavoriteReferrals(userId: string): Promise<ReferralCode[]> {
    const codes = await this.getReferralCodes(userId);
    const favorites = codes.filter(c => c.isFavorite);
    // Sort by earnings (highest first), then by last used
    return favorites
      .sort((a, b) => {
        if (b.earnings.total !== a.earnings.total) {
          return b.earnings.total - a.earnings.total;
        }
        if (b.lastUsed && a.lastUsed) {
          return new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime();
        }
        return 0;
      })
      .slice(0, 7);
  }

  /**
   * Set favorite status for referral code
   */
  async setFavorite(userId: string, providerId: string, isFavorite: boolean): Promise<boolean> {
    const codes = await this.getReferralCodes(userId);
    const code = codes.find(c => c.providerId === providerId);
    
    if (!code) return false;

    // If setting to favorite and already have 7 favorites, remove oldest
    if (isFavorite) {
      const favorites = codes.filter(c => c.isFavorite);
      if (favorites.length >= 7 && !code.isFavorite) {
        // Remove least used favorite
        const leastUsed = favorites
          .sort((a, b) => {
            const aTime = a.lastUsed ? new Date(a.lastUsed).getTime() : 0;
            const bTime = b.lastUsed ? new Date(b.lastUsed).getTime() : 0;
            return aTime - bTime;
          })[0];
        leastUsed.isFavorite = false;
      }
    }

    code.isFavorite = isFavorite;
    return await this.saveReferralCode(userId, code);
  }

  /**
   * Delete referral code
   */
  async deleteReferralCode(userId: string, providerId: string): Promise<boolean> {
    try {
      const codes = await this.getReferralCodes(userId);
      const filtered = codes.filter(c => c.providerId !== providerId);
      
      await SecureStore.setItemAsync(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(filtered)
      );

      return true;
    } catch (error) {
      console.error('Error deleting referral code:', error);
      return false;
    }
  }

  /**
   * Update earnings for a referral code
   */
  async updateEarnings(
    userId: string,
    providerId: string,
    earnings: number,
    currency: string = 'USD'
  ): Promise<boolean> {
    const code = await this.getReferralCode(userId, providerId);
    if (!code) return false;

    code.earnings = {
      total: (code.earnings.total || 0) + earnings,
      currency,
      lastUpdated: new Date().toISOString(),
    };
    code.lastUsed = new Date().toISOString();

    return await this.saveReferralCode(userId, code);
  }

  /**
   * Get total referral earnings across all brands
   */
  async getTotalEarnings(userId: string): Promise<ReferralEarnings> {
    const codes = await this.getReferralCodes(userId);
    
    const totalEarnings = codes.reduce((sum, code) => sum + (code.earnings.total || 0), 0);
    const byProvider = codes
      .filter(code => code.earnings.total > 0)
      .map(code => ({
        providerId: code.providerId,
        providerName: code.providerName,
        earnings: code.earnings.total,
        referralCount: 0, // Would be tracked separately
      }))
      .sort((a, b) => b.earnings - a.earnings);

    const byCategory: Record<string, number> = {};
    codes.forEach(code => {
      byCategory[code.category] = (byCategory[code.category] || 0) + (code.earnings.total || 0);
    });

    return {
      totalEarnings,
      currency: 'USD', // Default, could be multi-currency
      byProvider,
      byCategory,
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Track referral usage (when someone uses your referral)
   */
  async trackReferralUsage(
    userId: string,
    providerId: string,
    referredUserId: string
  ): Promise<boolean> {
    // This would integrate with the referral tracking system
    // Update earnings, increment referral count, etc.
    const code = await this.getReferralCode(userId, providerId);
    if (!code) return false;

    code.lastUsed = new Date().toISOString();
    return await this.saveReferralCode(userId, code);
  }

  /**
   * Get referral URL with code
   */
  async getReferralUrl(userId: string, providerId: string, baseUrl: string): Promise<string> {
    const code = await this.getReferralCode(userId, providerId);
    if (!code) return baseUrl;

    // Replace YOUR_REFERRAL_CODE placeholder or append
    if (baseUrl.includes('YOUR_REFERRAL_CODE')) {
      return baseUrl.replace('YOUR_REFERRAL_CODE', code.referralCode);
    }
    
    // Append referral code
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}ref=${code.referralCode}`;
  }
}

export default ReferralCodeService;

