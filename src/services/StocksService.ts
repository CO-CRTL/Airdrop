/**
 * StocksService - Stock and NFT marketplace providers
 * Supports NMKR, JPG.STORE, TIAMONDS for Cardano stocks and NFTs
 */

export interface StockProvider {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: 'redirect' | 'embedded';
  url?: string;
  available: boolean;
  fees: string;
  defaultToken: string;
  rating: number;
  features: string[];
  supportedTokens: string[];
  category: 'stocks' | 'nfts' | 'marketplace';
}

export interface StockOption {
  provider: StockProvider;
  token: string;
  estimatedFees: string;
  timeEstimate: string;
  riskLevel: 'low' | 'medium' | 'high';
}

class StocksService {
  private static instance: StocksService;
  private providers: Map<string, StockProvider> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): StocksService {
    if (!StocksService.instance) {
      StocksService.instance = new StocksService();
    }
    return StocksService.instance;
  }

  private initializeProviders(): void {
    // Stock and NFT Providers
    this.providers.set('nmkr', {
      id: 'nmkr',
      name: 'NMKR',
      description: 'Cardano token and NFT minting platform',
      icon: 'diamond',
      type: 'redirect',
      url: 'https://nmkr.io',
      available: true,
      fees: '2.5%',
      defaultToken: 'ADA',
      rating: 4.5,
      features: ['Token minting', 'NFT minting', 'Cardano native', 'Easy to use'],
      supportedTokens: ['ADA', 'CO', 'PY', 'SNEK'],
      category: 'stocks'
    });

    this.providers.set('jpg_store', {
      id: 'jpg_store',
      name: 'JPG.STORE',
      description: 'Cardano token and NFT minting platform',
      icon: 'images',
      type: 'redirect',
      url: 'https://jpg.store',
      available: true,
      fees: '2.5%',
      defaultToken: 'ADA',
      rating: 4.6,
      features: ['Token minting', 'NFT minting', 'Advanced features', 'Marketplace'],
      supportedTokens: ['ADA', 'CO', 'PY', 'SNEK', 'HOSKY'],
      category: 'stocks'
    });

    this.providers.set('tiamonds', {
      id: 'tiamonds',
      name: 'TIAMONDS',
      description: 'Real-world assets through NFTs on Cardano',
      icon: 'diamond',
      type: 'redirect',
      url: 'https://tiamonds.io',
      available: true,
      fees: '3%',
      defaultToken: 'ADA',
      rating: 4.3,
      features: ['Real-world assets', 'NFT minting', 'Cardano native', 'RWA tokens'],
      supportedTokens: ['ADA', 'CO', 'PY'],
      category: 'stocks'
    });

    this.providers.set('snekx', {
      id: 'snekx',
      name: 'SNEKX',
      description: 'Cardano meme token and NFT platform',
      icon: 'flame',
      type: 'redirect',
      url: 'https://snekx.io',
      available: true,
      fees: '2%',
      defaultToken: 'SNEK',
      rating: 4.4,
      features: ['Meme tokens', 'NFT minting', 'Community focused', 'Fun interface'],
      supportedTokens: ['SNEK', 'CO', 'PY', 'ADA'],
      category: 'stocks'
    });

    // Stock Trading Platforms
    this.providers.set('robinhood', {
      id: 'robinhood',
      name: 'Robinhood',
      description: 'Commission-free stock and crypto trading platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://robinhood.com',
      available: true,
      fees: '0% commission',
      defaultToken: 'USD',
      rating: 4.2,
      features: ['Commission-free', 'Mobile app', 'Stocks', 'Crypto', 'Options', 'Fractional shares'],
      supportedTokens: ['USD', 'BTC', 'ETH', 'ADA', 'DOGE', 'SOL'],
      category: 'stocks'
    });

    this.providers.set('tradingview', {
      id: 'tradingview',
      name: 'TradingView',
      description: 'Advanced charting and stock analysis platform',
      icon: 'stats-chart',
      type: 'redirect',
      url: 'https://tradingview.com',
      available: true,
      fees: 'Free tier available',
      defaultToken: 'USD',
      rating: 4.8,
      features: ['Advanced charts', 'Technical analysis', 'Social trading', 'Screening', 'Alerts', '1-second charts'],
      supportedTokens: ['USD'],
      category: 'stocks'
    });

    this.providers.set('yahoo_finance', {
      id: 'yahoo_finance',
      name: 'Yahoo Finance',
      description: 'Free stock market data and financial news',
      icon: 'bar-chart',
      type: 'redirect',
      url: 'https://finance.yahoo.com',
      available: true,
      fees: 'Free',
      defaultToken: 'USD',
      rating: 4.5,
      features: ['Free API', 'Real-time quotes', 'Financial news', 'Portfolio tracking', 'Market data'],
      supportedTokens: ['USD'],
      category: 'stocks'
    });
  }

  /**
   * Get stock options for a specific token
   */
  public getStockOptionsForToken(tokenSymbol: string): StockOption[] {
    const options: StockOption[] = [];
    const symbol = tokenSymbol.toUpperCase();

    // Get all providers that support this token
    const supportedProviders = Array.from(this.providers.values()).filter(provider => 
      provider.supportedTokens.includes(symbol)
    );

    supportedProviders.forEach(provider => {
      options.push({
        provider: provider,
        token: symbol,
        estimatedFees: provider.fees,
        timeEstimate: '1-5 minutes',
        riskLevel: 'low'
      });
    });

    return options;
  }

  /**
   * Get providers by category
   */
  public getProvidersByCategory(category: 'stocks' | 'nfts' | 'marketplace'): StockProvider[] {
    return Array.from(this.providers.values()).filter(provider => 
      provider.category === category
    );
  }

  /**
   * Get all providers
   */
  public getAllProviders(): StockProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get provider by ID
   */
  public getProvider(providerId: string): StockProvider | null {
    return this.providers.get(providerId) || null;
  }
}

export default StocksService.getInstance();
