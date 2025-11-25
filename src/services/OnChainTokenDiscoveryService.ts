/**
 * On-Chain Token Discovery Service
 * 
 * Automatically discovers tokens from on-chain data
 * Coins automatically appear when detected on-chain
 * Integrates with login screen to show OAuth tokens/coins
 */

import OAuthTokenCoinIntegrationService from './OAuthTokenCoinIntegrationService';

export interface DiscoveredToken {
  symbol: string;
  name: string;
  chain: 'cardano' | 'ergo' | 'coti' | 'ethereum' | 'polygon';
  policyId?: string; // For Cardano
  contractAddress?: string; // For EVM chains
  balance: number;
  source: 'on-chain' | 'oauth' | 'manual';
  discoveredAt: string;
}

export interface TokenDiscoveryResult {
  success: boolean;
  tokens: DiscoveredToken[];
  error?: string;
}

class OnChainTokenDiscoveryService {
  private static instance: OnChainTokenDiscoveryService;
  private oauthTokenService: OAuthTokenCoinIntegrationService;

  private constructor() {
    this.oauthTokenService = OAuthTokenCoinIntegrationService.getInstance();
  }

  public static getInstance(): OnChainTokenDiscoveryService {
    if (!OnChainTokenDiscoveryService.instance) {
      OnChainTokenDiscoveryService.instance = new OnChainTokenDiscoveryService();
    }
    return OnChainTokenDiscoveryService.instance;
  }

  /**
   * Discover tokens from wallet address (on-chain)
   */
  async discoverTokensFromWallet(
    walletAddress: string,
    chain: 'cardano' | 'ergo' | 'coti' | 'ethereum' | 'polygon'
  ): Promise<TokenDiscoveryResult> {
    try {
      const tokens: DiscoveredToken[] = [];

      // In production, this would query the blockchain for tokens
      // For now, return empty array as placeholder
      // Example: Query Cardano for native tokens, Ergo for tokens, etc.

      return {
        success: true,
        tokens,
      };
    } catch (error) {
      console.error('Error discovering tokens from wallet:', error);
      return {
        success: false,
        tokens: [],
        error: error instanceof Error ? error.message : 'Token discovery failed',
      };
    }
  }

  /**
   * Discover tokens from OAuth providers
   * Automatically appears on login screen when OAuth provider is connected
   */
  async discoverTokensFromOAuth(connectedProviders: string[]): Promise<TokenDiscoveryResult> {
    try {
      const oauthTokens = this.oauthTokenService.getAutoAppearingTokens(connectedProviders);
      
      const tokens: DiscoveredToken[] = oauthTokens.map(token => ({
        symbol: token.tokenSymbol,
        name: token.tokenName,
        chain: token.chain,
        policyId: token.policyId,
        contractAddress: token.contractAddress,
        balance: 0, // Will be loaded from wallet
        source: 'oauth',
        discoveredAt: new Date().toISOString(),
      }));

      return {
        success: true,
        tokens,
      };
    } catch (error) {
      console.error('Error discovering OAuth tokens:', error);
      return {
        success: false,
        tokens: [],
        error: error instanceof Error ? error.message : 'OAuth token discovery failed',
      };
    }
  }

  /**
   * Get all discovered tokens (on-chain + OAuth)
   * Used by login screen to show available tokens/coins
   */
  async getAllDiscoveredTokens(
    walletAddress?: string,
    chain?: 'cardano' | 'ergo' | 'coti' | 'ethereum' | 'polygon',
    connectedProviders: string[] = []
  ): Promise<TokenDiscoveryResult> {
    try {
      const allTokens: DiscoveredToken[] = [];

      // Discover OAuth tokens (always available if providers are connected)
      if (connectedProviders.length > 0) {
        const oauthResult = await this.discoverTokensFromOAuth(connectedProviders);
        allTokens.push(...oauthResult.tokens);
      }

      // Discover on-chain tokens (if wallet address provided)
      if (walletAddress && chain) {
        const onChainResult = await this.discoverTokensFromWallet(walletAddress, chain);
        allTokens.push(...onChainResult.tokens);
      }

      // Remove duplicates (same symbol + chain)
      const uniqueTokens = allTokens.filter((token, index, self) =>
        index === self.findIndex(t => t.symbol === token.symbol && t.chain === token.chain)
      );

      return {
        success: true,
        tokens: uniqueTokens,
      };
    } catch (error) {
      console.error('Error getting all discovered tokens:', error);
      return {
        success: false,
        tokens: [],
        error: error instanceof Error ? error.message : 'Token discovery failed',
      };
    }
  }
}

export default OnChainTokenDiscoveryService;


