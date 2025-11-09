/**
 * LoyaltyPointsService - Track loyalty points (not mint)
 * Similar to bank balances - display only, no minting
 * Supports: Airlines, Supermarkets, Energy = Currency
 * Points are tracked in app (not minted) - like bank balances
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface LoyaltyPointsBalance {
  providerId: string;
  providerName: string;
  points: number; // Total points available
  mintedPoints: number; // Points already minted (deducted from total)
  availableToMint: number; // points - mintedPoints
  currency?: string; // e.g., "miles", "points", "rewards"
  lastUpdated: Date;
  oauthConnected: boolean;
  connectionType?: 'oauth' | 'rss' | 'api' | 'referral';
}

export default class LoyaltyPointsService {
  private static instance: LoyaltyPointsService;
  private balances: Map<string, LoyaltyPointsBalance> = new Map();
  
  private constructor() {}
  
  public static getInstance(): LoyaltyPointsService {
    if (!LoyaltyPointsService.instance) {
      LoyaltyPointsService.instance = new LoyaltyPointsService();
    }
    return LoyaltyPointsService.instance;
  }
  
  /**
   * Get loyalty points balance (tracked, not minted)
   * Similar to bank balance display
   */
  async getLoyaltyPointsBalance(
    userId: string, 
    providerId: string
  ): Promise<LoyaltyPointsBalance | null> {
    try {
      const key = `${userId}_${providerId}`;
      const cached = this.balances.get(key);
      
      if (cached) {
        return cached;
      }
      
      // In production, query from database
      // For now, return null (not connected)
      return null;
    } catch (error) {
      console.error('Error getting loyalty points balance:', error);
      return null;
    }
  }
  
  /**
   * Track points from OAuth provider or RSS/API
   * Points are displayed but not minted (like bank balances)
   */
  async trackLoyaltyPoints(
    userId: string,
    providerId: string,
    points: number,
    currency: string = 'points',
    connectionType: 'oauth' | 'rss' | 'api' | 'referral' = 'referral'
  ): Promise<void> {
    try {
      const ReferralRedirectService = require('./ReferralRedirectService').default;
      const referralService = ReferralRedirectService.getInstance();
      const provider = referralService.getReferralLink(providerId);
      
      const key = `${userId}_${providerId}`;
      const existing = this.balances.get(key);
      
      // If deducting points (negative), update mintedPoints
      if (points < 0) {
        const balance: LoyaltyPointsBalance = {
          providerId,
          providerName: existing?.providerName || provider?.name || providerId,
          points: existing?.points || 0,
          mintedPoints: (existing?.mintedPoints || 0) + Math.abs(points),
          availableToMint: (existing?.points || 0) - ((existing?.mintedPoints || 0) + Math.abs(points)),
          currency: existing?.currency || currency,
          lastUpdated: new Date(),
          oauthConnected: existing?.oauthConnected || connectionType === 'oauth',
          connectionType: existing?.connectionType || connectionType
        };
        this.balances.set(key, balance);
      } else {
        // Adding/tracking new points
        const balance: LoyaltyPointsBalance = {
          providerId,
          providerName: provider?.name || providerId,
          points: (existing?.points || 0) + points,
          mintedPoints: existing?.mintedPoints || 0,
          availableToMint: ((existing?.points || 0) + points) - (existing?.mintedPoints || 0),
          currency,
          lastUpdated: new Date(),
          oauthConnected: connectionType === 'oauth',
          connectionType
        };
        this.balances.set(key, balance);
      }
      
      // In production, store in database
      // Points are tracked, not minted
    } catch (error) {
      console.error('Error tracking loyalty points:', error);
    }
  }

  /**
   * Get all loyalty points balances for user
   */
  async getAllLoyaltyPoints(userId: string): Promise<LoyaltyPointsBalance[]> {
    const userBalances: LoyaltyPointsBalance[] = [];
    
    this.balances.forEach((balance, key) => {
      if (key.startsWith(`${userId}_`)) {
        userBalances.push(balance);
      }
    });
    
    return userBalances;
  }

  /**
   * Sync points from provider (via RSS/API if available)
   * Future feature: Can mint points if provider allows
   */
  async syncPointsFromProvider(
    userId: string,
    providerId: string
  ): Promise<{ success: boolean; points?: number; error?: string }> {
    try {
      const ProviderIntegrationService = require('./ProviderIntegrationService').default;
      const integrationService = ProviderIntegrationService.getInstance();
      const integration = integrationService.getIntegration(userId, providerId);
      
      if (!integration) {
        return { success: false, error: 'Provider not connected' };
      }
      
      // In production, fetch points from provider's RSS/API
      // For now, return placeholder
      return { success: true, points: 0 };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if points can be minted (future feature)
   * Most providers don't allow minting (points are tracked, not minted)
   */
  async canMintPoints(providerId: string): Promise<boolean> {
    // Future feature: Check provider's terms
    // Most providers: points are tracked, not minted
    // This is a future feature if providers allow it
    return false;
  }
}


