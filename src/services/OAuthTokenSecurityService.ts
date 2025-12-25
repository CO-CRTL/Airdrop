/**
 * OAuth Token Security Service
 * - OAuth token revoke security for sharing keys
 * - Timer on OAuth + NFT
 * - Soul-bound OAuth tokens
 */

import OAuthTokenMintingService, { OAuthTokenMint } from './OAuthTokenMintingService';

export interface OAuthTokenSecurity {
  tokenId: string;
  oauthProvider: string;
  walletAddress: string;
  sharedWith?: string[]; // Wallets that have access via shared keys
  revokedWallets?: string[]; // Wallets that had access revoked
  timer?: {
    expiresAt?: Date; // Token expiration timer
    nftExpiresAt?: Date; // NFT expiration timer
    autoRevokeOnExpiry: boolean;
  };
  soulBound: boolean; // Soul-bound token (cannot be transferred)
  revokeHistory: Array<{
    walletAddress: string;
    revokedAt: Date;
    reason?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export default class OAuthTokenSecurityService {
  private static instance: OAuthTokenSecurityService;
  private securityData: Map<string, OAuthTokenSecurity> = new Map();

  private constructor() {}

  public static getInstance(): OAuthTokenSecurityService {
    if (!OAuthTokenSecurityService.instance) {
      OAuthTokenSecurityService.instance = new OAuthTokenSecurityService();
    }
    return OAuthTokenSecurityService.instance;
  }

  /**
   * Initialize security for an OAuth token
   */
  async initializeTokenSecurity(params: {
    tokenId: string;
    oauthProvider: string;
    walletAddress: string;
    soulBound?: boolean;
    timer?: {
      expiresAt?: Date;
      nftExpiresAt?: Date;
      autoRevokeOnExpiry?: boolean;
    };
  }): Promise<OAuthTokenSecurity> {
    const security: OAuthTokenSecurity = {
      tokenId: params.tokenId,
      oauthProvider: params.oauthProvider,
      walletAddress: params.walletAddress,
      sharedWith: [],
      revokedWallets: [],
      timer: params.timer || {
        autoRevokeOnExpiry: false,
      },
      soulBound: params.soulBound || false,
      revokeHistory: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.securityData.set(params.tokenId, security);
    return security;
  }

  /**
   * Share OAuth token with another wallet (for key sharing)
   */
  async shareToken(params: {
    tokenId: string;
    sharedWithWallet: string;
    reason?: string;
  }): Promise<{ success: boolean; error?: string }> {
    const security = this.securityData.get(params.tokenId);
    if (!security) {
      return { success: false, error: 'Token security not found' };
    }

    // Check if token is soul-bound and cannot be shared
    if (security.soulBound) {
      return { success: false, error: 'Soul-bound tokens cannot be shared' };
    }

    // Check if wallet was previously revoked
    if (security.revokedWallets?.includes(params.sharedWithWallet)) {
      return { success: false, error: 'This wallet had access revoked' };
    }

    if (!security.sharedWith) {
      security.sharedWith = [];
    }

    if (!security.sharedWith.includes(params.sharedWithWallet)) {
      security.sharedWith.push(params.sharedWithWallet);
      security.updatedAt = new Date();
      this.securityData.set(params.tokenId, security);
    }

    return { success: true };
  }

  /**
   * Revoke OAuth token access for a wallet (security for sharing keys)
   */
  async revokeTokenAccess(params: {
    tokenId: string;
    walletAddress: string;
    reason?: string;
  }): Promise<{ success: boolean; error?: string }> {
    const security = this.securityData.get(params.tokenId);
    if (!security) {
      return { success: false, error: 'Token security not found' };
    }

    // Only head wallet or issuer can revoke
    if (security.walletAddress !== params.walletAddress && 
        !security.sharedWith?.includes(params.walletAddress)) {
      return { success: false, error: 'Only head wallet or shared wallets can revoke' };
    }

    // Remove from shared list
    if (security.sharedWith) {
      security.sharedWith = security.sharedWith.filter(w => w !== params.walletAddress);
    }

    // Add to revoked list
    if (!security.revokedWallets) {
      security.revokedWallets = [];
    }
    if (!security.revokedWallets.includes(params.walletAddress)) {
      security.revokedWallets.push(params.walletAddress);
    }

    // Add to revoke history
    security.revokeHistory.push({
      walletAddress: params.walletAddress,
      revokedAt: new Date(),
      reason: params.reason,
    });

    security.updatedAt = new Date();
    this.securityData.set(params.tokenId, security);

    return { success: true };
  }

  /**
   * Set timer on OAuth token and/or NFT
   */
  async setTokenTimer(params: {
    tokenId: string;
    expiresAt?: Date;
    nftExpiresAt?: Date;
    autoRevokeOnExpiry?: boolean;
  }): Promise<{ success: boolean; error?: string }> {
    const security = this.securityData.get(params.tokenId);
    if (!security) {
      return { success: false, error: 'Token security not found' };
    }

    if (!security.timer) {
      security.timer = {};
    }

    if (params.expiresAt) {
      security.timer.expiresAt = params.expiresAt;
    }

    if (params.nftExpiresAt) {
      security.timer.nftExpiresAt = params.nftExpiresAt;
    }

    if (params.autoRevokeOnExpiry !== undefined) {
      security.timer.autoRevokeOnExpiry = params.autoRevokeOnExpiry;
    }

    security.updatedAt = new Date();
    this.securityData.set(params.tokenId, security);

    return { success: true };
  }

  /**
   * Check if token is expired and handle auto-revoke
   */
  async checkTokenExpiry(tokenId: string): Promise<{
    isExpired: boolean;
    nftExpired: boolean;
    autoRevoked: boolean;
  }> {
    const security = this.securityData.get(tokenId);
    if (!security || !security.timer) {
      return { isExpired: false, nftExpired: false, autoRevoked: false };
    }

    const now = new Date();
    const isExpired = security.timer.expiresAt ? security.timer.expiresAt < now : false;
    const nftExpired = security.timer.nftExpiresAt ? security.timer.nftExpiresAt < now : false;
    let autoRevoked = false;

    // Auto-revoke if enabled and expired
    if ((isExpired || nftExpired) && security.timer.autoRevokeOnExpiry) {
      // Revoke all shared wallets
      if (security.sharedWith && security.sharedWith.length > 0) {
        for (const wallet of security.sharedWith) {
          await this.revokeTokenAccess({
            tokenId,
            walletAddress: wallet,
            reason: 'Auto-revoked due to token expiration',
          });
        }
        autoRevoked = true;
      }
    }

    return { isExpired, nftExpired, autoRevoked };
  }

  /**
   * Set token as soul-bound
   */
  async setSoulBound(params: {
    tokenId: string;
    soulBound: boolean;
  }): Promise<{ success: boolean; error?: string }> {
    const security = this.securityData.get(params.tokenId);
    if (!security) {
      return { success: false, error: 'Token security not found' };
    }

    security.soulBound = params.soulBound;
    security.updatedAt = new Date();
    this.securityData.set(params.tokenId, security);

    // Update token in OAuthTokenMintingService
    const oauthService = OAuthTokenMintingService.getInstance();
    await oauthService.setSoulBound({
      tokenId: params.tokenId,
      soulBound: params.soulBound,
    });

    return { success: true };
  }

  /**
   * Get security data for a token
   */
  getTokenSecurity(tokenId: string): OAuthTokenSecurity | undefined {
    return this.securityData.get(tokenId);
  }

  /**
   * Get all tokens for a wallet
   */
  getTokensForWallet(walletAddress: string): OAuthTokenSecurity[] {
    return Array.from(this.securityData.values()).filter(
      security => 
        security.walletAddress === walletAddress ||
        security.sharedWith?.includes(walletAddress)
    );
  }

  /**
   * Get revoke history for a token
   */
  getRevokeHistory(tokenId: string): OAuthTokenSecurity['revokeHistory'] {
    const security = this.securityData.get(tokenId);
    return security?.revokeHistory || [];
  }
}












