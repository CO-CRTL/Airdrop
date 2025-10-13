import CoinbaseTokenService from './CoinbaseTokenService';

export interface TokenPlatform {
  platform: 'coinbase' | 'wanchain' | 'dexhunter';
  name: string;
  url: string;
  supported: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  description: string;
  warnings: string[];
}

export interface TokenRoute {
  tokenSymbol: string;
  tokenName: string;
  platforms: TokenPlatform[];
  recommendedPlatform: TokenPlatform;
  warnings: string[];
}

class TokenRoutingService {
  private static instance: TokenRoutingService;
  private coinbaseService: CoinbaseTokenService;

  // Coinbase supported tokens
  private readonly COINBASE_TOKENS = [
    'BTC', 'ETH', 'ADA', 'SOL', 'MATIC', 'AVAX', 'DOT', 'LINK', 'UNI', 'AAVE',
    'COMP', 'MKR', 'SNX', 'YFI', 'CRV', 'SUSHI', '1INCH', 'BAL', 'LRC', 'ZRX',
    'USDC', 'USDT', 'DAI', 'WBTC', 'WETH', 'BNB', 'XRP', 'LTC', 'BCH', 'ETC'
  ];

  // Cardano native tokens (use DexHunter)
  private readonly CARDANO_NATIVE_TOKENS = [
    'SNEK', 'MELD', 'SUNDAE', 'MIN', 'WMT', 'HOSKY', 'LQ', 'NEWM', 'AGIX', 'COPI',
    'C3', 'GENS', 'NMKR', 'BOOK', 'PIGY', 'FLAC', 'SPACE', 'CLAY', 'FRACT', 'JPG'
  ];

  private constructor() {
    this.coinbaseService = CoinbaseTokenService.getInstance();
  }

  public static getInstance(): TokenRoutingService {
    if (!TokenRoutingService.instance) {
      TokenRoutingService.instance = new TokenRoutingService();
    }
    return TokenRoutingService.instance;
  }

  /**
   * Get token routing information
   */
  public async getTokenRoute(tokenSymbol: string): Promise<TokenRoute> {
    const symbol = tokenSymbol.toUpperCase();
    
    // Determine platforms based on token type
    const platforms = this.getAvailablePlatforms(symbol);
    const recommendedPlatform = this.getRecommendedPlatform(symbol, platforms);
    const warnings = this.getGeneralWarnings();

    return {
      tokenSymbol: symbol,
      tokenName: await this.getTokenName(symbol),
      platforms: platforms,
      recommendedPlatform: recommendedPlatform,
      warnings: warnings
    };
  }

  /**
   * Get available platforms for a token
   */
  private getAvailablePlatforms(tokenSymbol: string): TokenPlatform[] {
    const platforms: TokenPlatform[] = [];

    // Always include Coinbase (even if not supported)
    platforms.push({
      platform: 'coinbase',
      name: 'Coinbase',
      url: `https://commerce.coinbase.com/checkout?token=${tokenSymbol}`,
      supported: this.COINBASE_TOKENS.includes(tokenSymbol),
      riskLevel: 'low',
      description: 'Centralized exchange with high security and compliance',
      warnings: [
        'Requires KYC verification',
        'Centralized platform',
        'Limited token selection'
      ]
    });

    // Add Wanchain for unsupported tokens
    if (!this.COINBASE_TOKENS.includes(tokenSymbol)) {
      platforms.push({
        platform: 'wanchain',
        name: 'Wanchain',
        url: `https://bridge.wanchain.org/#/transfer/${tokenSymbol}`,
        supported: true,
        riskLevel: 'medium',
        description: 'Cross-chain bridge for unsupported tokens',
        warnings: [
          'Cross-chain bridge risks',
          'Smart contract risks',
          'Bridge failure risks',
          'No customer support',
          'External platform'
        ]
      });
    }

    // Add DexHunter for Cardano native tokens
    if (this.CARDANO_NATIVE_TOKENS.includes(tokenSymbol)) {
      platforms.push({
        platform: 'dexhunter',
        name: 'DexHunter',
        url: `https://dexhunter.io/token/${tokenSymbol}`,
        supported: true,
        riskLevel: 'medium',
        description: 'Decentralized exchange for Cardano native tokens',
        warnings: [
          'Decentralized platform',
          'No customer support',
          'Smart contract risks',
          'Impermanent loss risks',
          'External platform'
        ]
      });
    }

    return platforms;
  }

  /**
   * Get recommended platform for a token
   */
  private getRecommendedPlatform(tokenSymbol: string, platforms: TokenPlatform[]): TokenPlatform {
    // Priority: Coinbase > DexHunter > Wanchain
    const coinbasePlatform = platforms.find(p => p.platform === 'coinbase' && p.supported);
    if (coinbasePlatform) return coinbasePlatform;

    const dexhunterPlatform = platforms.find(p => p.platform === 'dexhunter');
    if (dexhunterPlatform) return dexhunterPlatform;

    const wanchainPlatform = platforms.find(p => p.platform === 'wanchain');
    if (wanchainPlatform) return wanchainPlatform;

    // Fallback to Coinbase even if not supported
    return platforms[0];
  }

  /**
   * Get general warnings
   */
  private getGeneralWarnings(): string[] {
    return [
      '⚠️ OUT-OF-PLATFORM RISK: You will be redirected to external platforms',
      '⚠️ NO CUSTODY: We do not hold your funds or tokens',
      '⚠️ NO SUPPORT: External platforms have their own support systems',
      '⚠️ NO REFUNDS: All transactions are final on external platforms',
      '⚠️ SECURITY: Use external platforms at your own risk',
      '⚠️ COMPLIANCE: External platforms have their own terms and conditions'
    ];
  }

  /**
   * Get token name
   */
  private async getTokenName(tokenSymbol: string): Promise<string> {
    try {
      const tokenInfo = await this.coinbaseService.getTokenInfo(tokenSymbol);
      return tokenInfo.name;
    } catch (error) {
      return tokenSymbol;
    }
  }

  /**
   * Check if token is supported on Coinbase
   */
  public isCoinbaseSupported(tokenSymbol: string): boolean {
    return this.COINBASE_TOKENS.includes(tokenSymbol.toUpperCase());
  }

  /**
   * Check if token is Cardano native
   */
  public isCardanoNative(tokenSymbol: string): boolean {
    return this.CARDANO_NATIVE_TOKENS.includes(tokenSymbol.toUpperCase());
  }

  /**
   * Get all supported tokens
   */
  public getAllSupportedTokens(): {
    coinbase: string[];
    cardanoNative: string[];
    total: string[];
  } {
    return {
      coinbase: [...this.COINBASE_TOKENS],
      cardanoNative: [...this.CARDANO_NATIVE_TOKENS],
      total: [...new Set([...this.COINBASE_TOKENS, ...this.CARDANO_NATIVE_TOKENS])]
    };
  }

  /**
   * Search tokens across all platforms
   */
  public async searchTokens(query: string): Promise<TokenRoute[]> {
    const allTokens = this.getAllSupportedTokens().total;
    const matchingTokens = allTokens.filter(token => 
      token.toLowerCase().includes(query.toLowerCase())
    );

    const tokenRoutes = await Promise.all(
      matchingTokens.map(token => this.getTokenRoute(token))
    );

    return tokenRoutes;
  }

  /**
   * Get platform-specific warnings
   */
  public getPlatformWarnings(platform: 'coinbase' | 'wanchain' | 'dexhunter'): string[] {
    switch (platform) {
      case 'coinbase':
        return [
          'Centralized exchange',
          'Requires KYC verification',
          'Limited token selection',
          'Higher fees for small amounts'
        ];
      case 'wanchain':
        return [
          'Cross-chain bridge risks',
          'Smart contract vulnerabilities',
          'Bridge failure risks',
          'No customer support',
          'External platform'
        ];
      case 'dexhunter':
        return [
          'Decentralized exchange',
          'Smart contract risks',
          'Impermanent loss risks',
          'No customer support',
          'External platform'
        ];
      default:
        return [];
    }
  }

  /**
   * Get risk level description
   */
  public getRiskDescription(riskLevel: 'low' | 'medium' | 'high'): string {
    switch (riskLevel) {
      case 'low':
        return 'Low risk - Established platform with regulatory compliance';
      case 'medium':
        return 'Medium risk - External platform with some risks';
      case 'high':
        return 'High risk - Use with caution';
      default:
        return 'Unknown risk level';
    }
  }
}

export default TokenRoutingService;
