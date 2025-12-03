/**
 * X402AcceptService - Manages token acceptance settings for operators
 * 
 * Features:
 * - Accept All button with granular settings
 * - Filter by: Minting Wallet, Marketcap, Views, Volume, Holders, Coin Age, Chain, Stars, Friends
 * - Copy trade functionality
 * - Accept tokens in SNEK, QP, PY, CO, COIN
 * - Flat 1c fee for every tx above 10tx/s (1,000,000)
 * - Reward distribution: 9 (Operators/Lite nodes) -> 1 (Facilitator)
 */

export interface AcceptAllSettings {
  mintingWallet?: string;
  minMarketcap?: number;
  minViews?: number;
  minVolume?: number;
  minHolders?: number;
  minCoinAge?: number; // Days
  allowedChains?: string[];
  minStars?: number;
  requireFriends?: boolean;
  acceptedTokens: string[]; // SNEK, QP, PY, CO, COIN
  useOffChainData?: boolean; // Pay for off-chain data storage or use free on-chain data
}

export interface TokenAcceptance {
  tokenId: string;
  tokenSymbol: string;
  chain: string;
  accepted: boolean;
  reason?: string;
  acceptedAt?: Date;
}

class X402AcceptService {
  private static instance: X402AcceptService;
  private userSettings: Map<string, AcceptAllSettings> = new Map();
  private tokenAcceptances: Map<string, TokenAcceptance[]> = new Map();
  private acceptAllEnabled: Map<string, boolean> = new Map();

  private constructor() {}

  public static getInstance(): X402AcceptService {
    if (!X402AcceptService.instance) {
      X402AcceptService.instance = new X402AcceptService();
    }
    return X402AcceptService.instance;
  }

  /**
   * Get Accept All settings for a user
   */
  async getAcceptAllSettings(userId: string): Promise<AcceptAllSettings> {
    if (!this.userSettings.has(userId)) {
      this.userSettings.set(userId, {
        acceptedTokens: ['SNEK', 'QP', 'PY', 'CO', 'COIN'],
        useOffChainData: false,
      });
    }

    return this.userSettings.get(userId)!;
  }

  /**
   * Update Accept All settings
   */
  async updateAcceptAllSettings(
    userId: string,
    settings: Partial<AcceptAllSettings>
  ): Promise<void> {
    const current = await this.getAcceptAllSettings(userId);
    const updated = { ...current, ...settings };
    this.userSettings.set(userId, updated);
  }

  /**
   * Toggle Accept All
   */
  async toggleAcceptAll(userId: string, enabled: boolean): Promise<void> {
    this.acceptAllEnabled.set(userId, enabled);
  }

  /**
   * Check if Accept All is enabled
   */
  async isAcceptAllEnabled(userId: string): Promise<boolean> {
    return this.acceptAllEnabled.get(userId) || false;
  }

  /**
   * Check if user has cloud connection (OAuth, rent, or hardware)
   */
  async hasCloudConnection(userId: string): Promise<boolean> {
    // Check for OAuth cloud providers
    try {
      const OAuthService = require('./OAuthService').default;
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(userId);
      
      // Check for cloud OAuth providers (Google, AWS, Azure, etc.)
      const cloudProviders = ['google', 'aws', 'azure', 'gcp'];
      const hasOAuthCloud = connectedProviders.some(p => cloudProviders.includes(p.toLowerCase()));
      
      if (hasOAuthCloud) return true;

      // Check for rented compute
      const MultiProviderService = require('./MultiProviderService').default;
      const providerService = MultiProviderService.getInstance();
      const setup = await providerService.getUserProviderSetup(userId);
      
      if (setup.activeProviders.length > 0) return true;

      // Check for hardware operators
      const SelfHostingService = require('./SelfHostingService').default;
      const hostingService = SelfHostingService.getInstance();
      const operators = await hostingService.getUserOperators(userId);
      
      if (operators.length > 0) return true;

      return false;
    } catch (error) {
      console.error('Error checking cloud connection:', error);
      return false;
    }
  }

  /**
   * Check if a token should be accepted based on settings
   */
  async shouldAcceptToken(
    userId: string,
    token: {
      tokenId: string;
      tokenSymbol: string;
      chain: string;
      marketcap?: number;
      views?: number;
      volume?: number;
      holders?: number;
      coinAge?: number;
      stars?: number;
      mintingWallet?: string;
      hasFriends?: boolean;
    }
  ): Promise<{
    accepted: boolean;
    reason?: string;
  }> {
    // Check if user has cloud connection (required for x402)
    const hasCloud = await this.hasCloudConnection(userId);
    if (!hasCloud) {
      return { accepted: false, reason: 'Cloud connection required (OAuth, rent, or hardware)' };
    }

    const settings = await this.getAcceptAllSettings(userId);
    const isEnabled = await this.isAcceptAllEnabled(userId);

    if (!isEnabled) {
      return { accepted: false, reason: 'Accept All is disabled' };
    }

    // Check accepted tokens
    if (!settings.acceptedTokens.includes(token.tokenSymbol)) {
      return { accepted: false, reason: `Token ${token.tokenSymbol} not in accepted list` };
    }

    // Check chain
    if (settings.allowedChains && !settings.allowedChains.includes(token.chain)) {
      return { accepted: false, reason: `Chain ${token.chain} not allowed` };
    }

    // Check marketcap
    if (settings.minMarketcap && token.marketcap && token.marketcap < settings.minMarketcap) {
      return { accepted: false, reason: `Marketcap ${token.marketcap} below minimum ${settings.minMarketcap}` };
    }

    // Check views
    if (settings.minViews && token.views && token.views < settings.minViews) {
      return { accepted: false, reason: `Views ${token.views} below minimum ${settings.minViews}` };
    }

    // Check volume
    if (settings.minVolume && token.volume && token.volume < settings.minVolume) {
      return { accepted: false, reason: `Volume ${token.volume} below minimum ${settings.minVolume}` };
    }

    // Check holders
    if (settings.minHolders && token.holders && token.holders < settings.minHolders) {
      return { accepted: false, reason: `Holders ${token.holders} below minimum ${settings.minHolders}` };
    }

    // Check coin age
    if (settings.minCoinAge && token.coinAge && token.coinAge < settings.minCoinAge) {
      return { accepted: false, reason: `Coin age ${token.coinAge} days below minimum ${settings.minCoinAge} days` };
    }

    // Check stars
    if (settings.minStars && token.stars && token.stars < settings.minStars) {
      return { accepted: false, reason: `Stars ${token.stars} below minimum ${settings.minStars}` };
    }

    // Check minting wallet
    if (settings.mintingWallet && token.mintingWallet !== settings.mintingWallet) {
      return { accepted: false, reason: 'Minting wallet does not match' };
    }

    // Check friends requirement
    if (settings.requireFriends && !token.hasFriends) {
      return { accepted: false, reason: 'Token does not have friends requirement' };
    }

    return { accepted: true };
  }

  /**
   * Accept a token
   */
  async acceptToken(
    userId: string,
    token: {
      tokenId: string;
      tokenSymbol: string;
      chain: string;
    }
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const acceptance: TokenAcceptance = {
        tokenId: token.tokenId,
        tokenSymbol: token.tokenSymbol,
        chain: token.chain,
        accepted: true,
        acceptedAt: new Date(),
      };

      const acceptances = this.tokenAcceptances.get(userId) || [];
      acceptances.push(acceptance);
      this.tokenAcceptances.set(userId, acceptances);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to accept token',
      };
    }
  }

  /**
   * Get accepted tokens for a user
   */
  async getAcceptedTokens(userId: string): Promise<TokenAcceptance[]> {
    return this.tokenAcceptances.get(userId) || [];
  }

  /**
   * Copy trade settings from another user
   */
  async copyTradeSettings(
    userId: string,
    sourceUserId: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const sourceSettings = await this.getAcceptAllSettings(sourceUserId);
      await this.updateAcceptAllSettings(userId, sourceSettings);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to copy trade settings',
      };
    }
  }

  /**
   * Get public Accept All settings (for copy trading)
   */
  async getPublicAcceptAllSettings(userId: string): Promise<Partial<AcceptAllSettings>> {
    const settings = await this.getAcceptAllSettings(userId);
    // Return only public settings (no sensitive data)
    return {
      acceptedTokens: settings.acceptedTokens,
      allowedChains: settings.allowedChains,
      minMarketcap: settings.minMarketcap,
      minViews: settings.minViews,
      minVolume: settings.minVolume,
      minHolders: settings.minHolders,
      minCoinAge: settings.minCoinAge,
      minStars: settings.minStars,
      requireFriends: settings.requireFriends,
    };
  }
}

export default X402AcceptService.getInstance();

