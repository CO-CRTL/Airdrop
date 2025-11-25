/**
 * OAuth Token/Coin Integration Service
 * 
 * Ties OAuth tokens/coins to components, pages, systems across coins and tokens
 * Allows OAuth providers to have associated tokens/coins that appear automatically
 */

export interface OAuthTokenCoin {
  provider: string;
  tokenSymbol: string;
  tokenName: string;
  chain: 'cardano' | 'ergo' | 'coti' | 'ethereum' | 'polygon' | 'multi';
  policyId?: string; // For Cardano native tokens
  contractAddress?: string; // For EVM chains
  autoAppear: boolean; // Automatically appear when OAuth provider is connected
  components: string[]; // Component IDs where this token appears
  pages: string[]; // Page IDs where this token appears
  systems: string[]; // System IDs where this token is integrated
}

export interface OAuthTokenCoinIntegration {
  oauthProvider: string;
  tokens: OAuthTokenCoin[];
}

class OAuthTokenCoinIntegrationService {
  private static instance: OAuthTokenCoinIntegrationService;
  private integrations: Map<string, OAuthTokenCoin[]> = new Map();

  private constructor() {
    this.initializeDefaultIntegrations();
  }

  public static getInstance(): OAuthTokenCoinIntegrationService {
    if (!OAuthTokenCoinIntegrationService.instance) {
      OAuthTokenCoinIntegrationService.instance = new OAuthTokenCoinIntegrationService();
    }
    return OAuthTokenCoinIntegrationService.instance;
  }

  /**
   * Initialize default OAuth token/coin integrations
   */
  private initializeDefaultIntegrations(): void {
    // COTI integration
    this.integrations.set('coti', [
      {
        provider: 'coti',
        tokenSymbol: 'COTI',
        tokenName: 'COTI Network',
        chain: 'coti',
        autoAppear: true,
        components: ['wallet', 'market', 'swap'],
        pages: ['wallet', 'market', 'swap'],
        systems: ['staking', 'liquidity', 'governance'],
      },
      {
        provider: 'coti',
        tokenSymbol: 'DJED',
        tokenName: 'DJED Stablecoin',
        chain: 'cardano',
        autoAppear: true,
        components: ['wallet', 'market', 'swap', 'stablecoin'],
        pages: ['wallet', 'market', 'swap'],
        systems: ['stablecoin', 'liquidity', 'governance'],
      },
    ]);

    // Moneta integration
    this.integrations.set('moneta', [
      {
        provider: 'moneta',
        tokenSymbol: 'USDM',
        tokenName: 'USDM Stablecoin',
        chain: 'multi',
        autoAppear: true,
        components: ['wallet', 'market', 'swap', 'stablecoin', 'mint'],
        pages: ['wallet', 'market', 'swap', 'mint'],
        systems: ['stablecoin', 'minting', 'liquidity', 'governance'],
      },
    ]);

    // Google integration (example)
    this.integrations.set('google', [
      {
        provider: 'google',
        tokenSymbol: 'GOOG',
        tokenName: 'Google Token',
        chain: 'multi',
        autoAppear: false, // Manual opt-in
        components: ['wallet', 'market'],
        pages: ['wallet', 'market'],
        systems: ['governance'],
      },
    ]);
  }

  /**
   * Get tokens/coins for an OAuth provider
   */
  getTokensForProvider(provider: string): OAuthTokenCoin[] {
    return this.integrations.get(provider) || [];
  }

  /**
   * Get all auto-appearing tokens for connected OAuth providers
   */
  getAutoAppearingTokens(connectedProviders: string[]): OAuthTokenCoin[] {
    const tokens: OAuthTokenCoin[] = [];
    
    connectedProviders.forEach(provider => {
      const providerTokens = this.getTokensForProvider(provider);
      const autoAppearTokens = providerTokens.filter(token => token.autoAppear);
      tokens.push(...autoAppearTokens);
    });

    return tokens;
  }

  /**
   * Add custom token/coin integration for an OAuth provider
   */
  addTokenIntegration(integration: OAuthTokenCoin): void {
    const provider = integration.provider;
    if (!this.integrations.has(provider)) {
      this.integrations.set(provider, []);
    }
    this.integrations.get(provider)!.push(integration);
  }

  /**
   * Check if token should appear in a component
   */
  shouldAppearInComponent(tokenSymbol: string, componentId: string, connectedProviders: string[]): boolean {
    const tokens = this.getAutoAppearingTokens(connectedProviders);
    const token = tokens.find(t => t.tokenSymbol === tokenSymbol);
    
    if (!token) return false;
    
    return token.components.includes(componentId) || token.components.includes('*');
  }

  /**
   * Check if token should appear on a page
   */
  shouldAppearOnPage(tokenSymbol: string, pageId: string, connectedProviders: string[]): boolean {
    const tokens = this.getAutoAppearingTokens(connectedProviders);
    const token = tokens.find(t => t.tokenSymbol === tokenSymbol);
    
    if (!token) return false;
    
    return token.pages.includes(pageId) || token.pages.includes('*');
  }

  /**
   * Get all tokens integrated with a system
   */
  getTokensForSystem(systemId: string, connectedProviders: string[]): OAuthTokenCoin[] {
    const tokens = this.getAutoAppearingTokens(connectedProviders);
    return tokens.filter(token => 
      token.systems.includes(systemId) || token.systems.includes('*')
    );
  }
}

export default OAuthTokenCoinIntegrationService;


