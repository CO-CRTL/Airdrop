/**
 * OAuth Tokens/Coins Service
 * Similar to Collab sites list - people can make OAuth tokens/coins under their header
 * and list here for signups
 */

export interface OAuthToken {
  id: string;
  userId: string;
  providerId: string;
  providerName: string;
  tokenName: string;
  tokenSymbol: string;
  description?: string;
  referralCode?: string;
  qrCodeUrl?: string;
  signupUrl: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
  signupCount: number;
  metadata?: {
    icon?: string;
    color?: string;
    category?: string;
  };
}

export interface OAuthTokenListFilters {
  userId?: string;
  providerId?: string;
  isActive?: boolean;
  sortBy?: 'signups' | 'date' | 'name';
  sortOrder?: 'asc' | 'desc';
}

class OAuthTokensService {
  private static instance: OAuthTokensService;
  private tokens: Map<string, OAuthToken> = new Map();

  private constructor() {
    // Initialize with some mock data
    this.initializeMockData();
  }

  public static getInstance(): OAuthTokensService {
    if (!OAuthTokensService.instance) {
      OAuthTokensService.instance = new OAuthTokensService();
    }
    return OAuthTokensService.instance;
  }

  private initializeMockData(): void {
    // Mock data for demonstration
    const mockTokens: OAuthToken[] = [
      {
        id: 'token_1',
        userId: 'user_1',
        providerId: 'discord',
        providerName: 'Discord',
        tokenName: 'Discord Token',
        tokenSymbol: 'DISC',
        description: 'Discord OAuth token for signups',
        referralCode: 'DISC123',
        signupUrl: 'https://discord.com/oauth2/authorize?client_id=123&redirect_uri=...',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: true,
        signupCount: 42,
        metadata: {
          icon: 'logo-discord',
          color: '#5865F2',
          category: 'social',
        },
      },
    ];

    mockTokens.forEach(token => {
      this.tokens.set(token.id, token);
    });
  }

  /**
   * Create a new OAuth token/coin
   */
  async createToken(
    userId: string,
    providerId: string,
    providerName: string,
    tokenName: string,
    tokenSymbol: string,
    signupUrl: string,
    referralCode?: string,
    description?: string
  ): Promise<OAuthToken> {
    const token: OAuthToken = {
      id: `token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      providerId,
      providerName,
      tokenName,
      tokenSymbol,
      description,
      referralCode,
      signupUrl,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
      signupCount: 0,
      metadata: {
        icon: `logo-${providerId}`,
        color: '#3154A5',
        category: 'oauth',
      },
    };

    this.tokens.set(token.id, token);
    return token;
  }

  /**
   * Get all tokens with filters
   */
  async getTokens(filters?: OAuthTokenListFilters): Promise<OAuthToken[]> {
    let tokens = Array.from(this.tokens.values());

    // Apply filters
    if (filters?.userId) {
      tokens = tokens.filter(t => t.userId === filters.userId);
    }
    if (filters?.providerId) {
      tokens = tokens.filter(t => t.providerId === filters.providerId);
    }
    if (filters?.isActive !== undefined) {
      tokens = tokens.filter(t => t.isActive === filters.isActive);
    }

    // Apply sorting
    if (filters?.sortBy) {
      tokens.sort((a, b) => {
        let comparison = 0;
        switch (filters.sortBy) {
          case 'signups':
            comparison = a.signupCount - b.signupCount;
            break;
          case 'date':
            comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            break;
          case 'name':
            comparison = a.tokenName.localeCompare(b.tokenName);
            break;
        }
        return filters.sortOrder === 'asc' ? comparison : -comparison;
      });
    }

    return tokens;
  }

  /**
   * Get token by ID
   */
  async getToken(tokenId: string): Promise<OAuthToken | null> {
    return this.tokens.get(tokenId) || null;
  }

  /**
   * Update token
   */
  async updateToken(tokenId: string, updates: Partial<OAuthToken>): Promise<OAuthToken | null> {
    const token = this.tokens.get(tokenId);
    if (!token) return null;

    const updated: OAuthToken = {
      ...token,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.tokens.set(tokenId, updated);
    return updated;
  }

  /**
   * Increment signup count
   */
  async incrementSignupCount(tokenId: string): Promise<void> {
    const token = this.tokens.get(tokenId);
    if (token) {
      token.signupCount += 1;
      token.updatedAt = new Date().toISOString();
      this.tokens.set(tokenId, token);
    }
  }

  /**
   * Delete token
   */
  async deleteToken(tokenId: string): Promise<boolean> {
    return this.tokens.delete(tokenId);
  }

  /**
   * Generate QR code for token signup
   */
  generateQRCodeUrl(token: OAuthToken): string {
    const qrData = {
      type: 'oauth_token_signup',
      tokenId: token.id,
      providerId: token.providerId,
      signupUrl: token.signupUrl,
      referralCode: token.referralCode,
    };
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(JSON.stringify(qrData))}`;
  }

  /**
   * Mass push referrals - push max referrals and choose to host
   */
  async massPushReferrals(
    userId: string,
    tokenIds: string[],
    maxPush: number = 100,
    hostOption: boolean = false
  ): Promise<{ success: boolean; pushed: number; errors: string[] }> {
    const errors: string[] = [];
    let pushed = 0;

    for (const tokenId of tokenIds) {
      if (pushed >= maxPush) break;

      try {
        const token = this.tokens.get(tokenId);
        if (!token || !token.isActive) {
          errors.push(`Token ${tokenId} not found or inactive`);
          continue;
        }

        // Increment signup count
        await this.incrementSignupCount(tokenId);
        pushed++;

        // If host option is enabled, would handle hosting logic here
        if (hostOption) {
          // Hosting logic would be implemented here
          console.log(`Hosting referral for token ${tokenId}`);
        }
      } catch (error) {
        errors.push(`Error pushing referral for ${tokenId}: ${error}`);
      }
    }

    return {
      success: errors.length === 0,
      pushed,
      errors,
    };
  }
}

export default OAuthTokensService;

