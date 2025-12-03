/**
 * OAuth Data Ownership Service
 * 
 * Features:
 * - OAuth tokens can carry OAuth across sites after connecting once
 * - OAuth token unlocks owned data
 * - Advert service from analytics - people can sell their account data to anyone paying
 * - Make offers on OAuth data for adverts (for people without subscriptions and to personalize)
 */

export interface OAuthToken {
  id: string;
  userId: string;
  provider: string; // e.g., 'google', 'twitter', etc.
  token: string;
  refreshToken?: string;
  expiresAt?: string;
  scopes: string[];
  crossSiteEnabled: boolean; // Can carry OAuth across sites
  createdAt: string;
  lastUsedAt?: string;
}

export interface OAuthDataAccess {
  id: string;
  userId: string;
  provider: string;
  dataType: 'profile' | 'analytics' | 'activity' | 'preferences' | 'all';
  accessLevel: 'read' | 'write' | 'full';
  grantedTo?: string; // Wallet or service that has access
  expiresAt?: string;
  createdAt: string;
  revokedAt?: string; // When access was revoked
  isRevoked: boolean; // Whether access has been revoked for future data
}

export interface DataOffer {
  id: string;
  offererWallet: string; // Person making the offer
  targetUserId: string; // Person whose data is being offered on
  provider: string;
  dataType: OAuthDataAccess['dataType'];
  offerAmount: number;
  currency: string;
  duration?: number; // days
  purpose: 'advertising' | 'personalization' | 'analytics' | 'research';
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  createdAt: string;
  expiresAt?: string;
  acceptedAt?: string;
}

export interface AdvertDataSale {
  id: string;
  sellerUserId: string;
  buyerWallet: string;
  dataType: OAuthDataAccess['dataType'];
  price: number;
  currency: string;
  duration: number; // days
  dataDelivered: boolean;
  createdAt: string;
  deliveredAt?: string;
}

export interface AnalyticsData {
  userId: string;
  provider: string;
  profile?: any;
  activity?: any[];
  preferences?: any;
  analytics?: {
    views?: number;
    clicks?: number;
    engagement?: number;
    demographics?: any;
  };
  lastUpdated: string;
}

class OAuthDataOwnershipService {
  private static instance: OAuthDataOwnershipService;
  private tokens: Map<string, OAuthToken> = new Map();
  private dataAccess: Map<string, OAuthDataAccess[]> = new Map();
  private offers: Map<string, DataOffer> = new Map();
  private sales: Map<string, AdvertDataSale> = new Map();
  private analyticsData: Map<string, AnalyticsData> = new Map();

  private constructor() {}

  public static getInstance(): OAuthDataOwnershipService {
    if (!OAuthDataOwnershipService.instance) {
      OAuthDataOwnershipService.instance = new OAuthDataOwnershipService();
    }
    return OAuthDataOwnershipService.instance;
  }

  /**
   * Store OAuth token with cross-site capability
   */
  async storeOAuthToken(params: {
    userId: string;
    provider: string;
    token: string;
    refreshToken?: string;
    expiresAt?: string;
    scopes: string[];
    crossSiteEnabled?: boolean;
  }): Promise<{ success: boolean; tokenId?: string; error?: string }> {
    try {
      const tokenId = `oauth_${params.userId}_${params.provider}_${Date.now()}`;
      
      const oauthToken: OAuthToken = {
        id: tokenId,
        userId: params.userId,
        provider: params.provider,
        token: params.token,
        refreshToken: params.refreshToken,
        expiresAt: params.expiresAt,
        scopes: params.scopes,
        crossSiteEnabled: params.crossSiteEnabled ?? true, // Default enabled
        createdAt: new Date().toISOString(),
      };

      this.tokens.set(tokenId, oauthToken);

      return { success: true, tokenId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to store token',
      };
    }
  }

  /**
   * Get OAuth token for cross-site use
   */
  async getCrossSiteToken(userId: string, provider: string): Promise<OAuthToken | null> {
    const tokens = Array.from(this.tokens.values()).filter(
      t => t.userId === userId && t.provider === provider && t.crossSiteEnabled
    );

    if (tokens.length === 0) {
      return null;
    }

    // Return most recent token
    tokens.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return tokens[0];
  }

  /**
   * Unlock owned data using OAuth token
   */
  async unlockData(params: {
    userId: string;
    provider: string;
    tokenId: string;
  }): Promise<{ success: boolean; data?: AnalyticsData; error?: string }> {
    try {
      const token = this.tokens.get(params.tokenId);
      if (!token) {
        return { success: false, error: 'Token not found' };
      }

      if (token.userId !== params.userId || token.provider !== params.provider) {
        return { success: false, error: 'Token mismatch' };
      }

      // Check if token is expired
      if (token.expiresAt && new Date(token.expiresAt) < new Date()) {
        return { success: false, error: 'Token expired' };
      }

      // Get analytics data
      const dataKey = `${params.userId}_${params.provider}`;
      const data = this.analyticsData.get(dataKey);

      if (!data) {
        return { success: false, error: 'Data not found' };
      }

      // Update last used
      token.lastUsedAt = new Date().toISOString();
      this.tokens.set(params.tokenId, token);

      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to unlock data',
      };
    }
  }

  /**
   * Create data offer (make offers on OAuth data for adverts)
   */
  async createDataOffer(params: {
    offererWallet: string;
    targetUserId: string;
    provider: string;
    dataType: OAuthDataAccess['dataType'];
    offerAmount: number;
    currency: string;
    duration?: number;
    purpose: DataOffer['purpose'];
    expiresIn?: number; // hours
  }): Promise<{ success: boolean; offerId?: string; error?: string }> {
    try {
      const offerId = `offer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const expiresAt = params.expiresIn
        ? new Date(Date.now() + params.expiresIn * 60 * 60 * 1000).toISOString()
        : undefined;

      const offer: DataOffer = {
        id: offerId,
        offererWallet: params.offererWallet,
        targetUserId: params.targetUserId,
        provider: params.provider,
        dataType: params.dataType,
        offerAmount: params.offerAmount,
        currency: params.currency,
        duration: params.duration,
        purpose: params.purpose,
        status: 'pending',
        createdAt: new Date().toISOString(),
        expiresAt,
      };

      this.offers.set(offerId, offer);

      return { success: true, offerId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create offer',
      };
    }
  }

  /**
   * Accept data offer
   */
  async acceptDataOffer(
    offerId: string,
    userId: string
  ): Promise<{ success: boolean; saleId?: string; error?: string }> {
    try {
      const offer = this.offers.get(offerId);
      if (!offer) {
        return { success: false, error: 'Offer not found' };
      }

      if (offer.targetUserId !== userId) {
        return { success: false, error: 'Not authorized' };
      }

      if (offer.status !== 'pending') {
        return { success: false, error: 'Offer not pending' };
      }

      if (offer.expiresAt && new Date(offer.expiresAt) < new Date()) {
        offer.status = 'expired';
        this.offers.set(offerId, offer);
        return { success: false, error: 'Offer expired' };
      }

      // Create data sale
      const saleId = `sale_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const sale: AdvertDataSale = {
        id: saleId,
        sellerUserId: userId,
        buyerWallet: offer.offererWallet,
        dataType: offer.dataType,
        price: offer.offerAmount,
        currency: offer.currency,
        duration: offer.duration || 30,
        dataDelivered: false,
        createdAt: new Date().toISOString(),
      };

      this.sales.set(saleId, sale);

      // Update offer
      offer.status = 'accepted';
      offer.acceptedAt = new Date().toISOString();
      this.offers.set(offerId, offer);

      // Grant data access (can be revoked anytime for future data)
      await this.grantDataAccess({
        userId,
        provider: offer.provider,
        dataType: offer.dataType,
        accessLevel: 'read',
        grantedTo: offer.offererWallet,
        duration: offer.duration,
      });

      return { success: true, saleId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to accept offer',
      };
    }
  }

  /**
   * Grant data access
   */
  private async grantDataAccess(params: {
    userId: string;
    provider: string;
    dataType: OAuthDataAccess['dataType'];
    accessLevel: OAuthDataAccess['accessLevel'];
    grantedTo?: string;
    duration?: number;
  }): Promise<void> {
    const accessId = `access_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const expiresAt = params.duration
      ? new Date(Date.now() + params.duration * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    const access: OAuthDataAccess = {
      id: accessId,
      userId: params.userId,
      provider: params.provider,
      dataType: params.dataType,
      accessLevel: params.accessLevel,
      grantedTo: params.grantedTo,
      expiresAt,
      createdAt: new Date().toISOString(),
      isRevoked: false,
    };

    const userAccess = this.dataAccess.get(params.userId) || [];
    userAccess.push(access);
    this.dataAccess.set(params.userId, userAccess);
  }

  /**
   * Get offers for a user
   */
  getUserOffers(userId: string): DataOffer[] {
    return Array.from(this.offers.values()).filter(o => o.targetUserId === userId);
  }

  /**
   * Get offers made by a wallet
   */
  getOffersByWallet(wallet: string): DataOffer[] {
    return Array.from(this.offers.values()).filter(o => o.offererWallet === wallet);
  }

  /**
   * Get data sales for a user
   */
  getUserSales(userId: string): AdvertDataSale[] {
    return Array.from(this.sales.values()).filter(s => s.sellerUserId === userId);
  }

  /**
   * Store analytics data
   */
  async storeAnalyticsData(params: {
    userId: string;
    provider: string;
    data: Partial<AnalyticsData>;
  }): Promise<void> {
    const dataKey = `${params.userId}_${params.provider}`;
    const existing = this.analyticsData.get(dataKey) || {
      userId: params.userId,
      provider: params.provider,
      lastUpdated: new Date().toISOString(),
    };

    const updated: AnalyticsData = {
      ...existing,
      ...params.data,
      lastUpdated: new Date().toISOString(),
    };

    this.analyticsData.set(dataKey, updated);
  }

  /**
   * Get analytics data (if access is granted)
   */
  async getAnalyticsData(
    userId: string,
    provider: string,
    requesterWallet?: string
  ): Promise<AnalyticsData | null> {
    const dataKey = `${userId}_${provider}`;
    const data = this.analyticsData.get(dataKey);

    if (!data) {
      return null;
    }

    // Check if requester has access (including revocation check)
    if (requesterWallet) {
      if (!this.hasActiveAccess(userId, provider, requesterWallet)) {
        return null;
      }
    }

    return data;
  }

  /**
   * Revoke data access (stops future data access, but past data already delivered remains)
   * Users can revoke access anytime for future data
   */
  async revokeDataAccess(
    userId: string,
    accessId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const userAccess = this.dataAccess.get(userId) || [];
      const access = userAccess.find(a => a.id === accessId);

      if (!access) {
        return { success: false, error: 'Access not found' };
      }

      if (access.userId !== userId) {
        return { success: false, error: 'Not authorized' };
      }

      // Revoke access for future data
      access.isRevoked = true;
      access.revokedAt = new Date().toISOString();

      // Update in map
      const updatedAccess = userAccess.map(a => (a.id === accessId ? access : a));
      this.dataAccess.set(userId, updatedAccess);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to revoke access',
      };
    }
  }

  /**
   * Revoke all data access for a specific buyer/wallet
   */
  async revokeAllAccessForBuyer(
    userId: string,
    buyerWallet: string
  ): Promise<{ success: boolean; revokedCount?: number; error?: string }> {
    try {
      const userAccess = this.dataAccess.get(userId) || [];
      let revokedCount = 0;

      const updatedAccess = userAccess.map(access => {
        if (access.grantedTo === buyerWallet && !access.isRevoked) {
          access.isRevoked = true;
          access.revokedAt = new Date().toISOString();
          revokedCount++;
        }
        return access;
      });

      this.dataAccess.set(userId, updatedAccess);

      return { success: true, revokedCount };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to revoke access',
      };
    }
  }

  /**
   * Get active (non-revoked) data access for a user
   */
  getActiveDataAccess(userId: string): OAuthDataAccess[] {
    const userAccess = this.dataAccess.get(userId) || [];
    return userAccess.filter(
      a =>
        !a.isRevoked &&
        (!a.expiresAt || new Date(a.expiresAt) > new Date())
    );
  }

  /**
   * Check if requester has active access (updated to check revocation)
   */
  private hasActiveAccess(
    userId: string,
    provider: string,
    requesterWallet: string
  ): boolean {
    const userAccess = this.dataAccess.get(userId) || [];
    return userAccess.some(
      a =>
        a.provider === provider &&
        a.grantedTo === requesterWallet &&
        !a.isRevoked && // Check revocation
        (!a.expiresAt || new Date(a.expiresAt) > new Date())
    );
  }
}

export default OAuthDataOwnershipService.getInstance();

