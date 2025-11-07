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
  nftTab?: 'all' | 'mint'; // For NFTs section
  dispenserEnabled?: boolean; // Available via dispenser mint page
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

    this.providers.set('ergo_minter', {
      id: 'ergo_minter',
      name: 'ERGO Minter',
      description: 'ERGO chain token and NFT minting (0% to platform)',
      icon: 'flash',
      type: 'redirect',
      url: 'https://ergoplatform.com',
      available: true,
      fees: '0%',
      defaultToken: 'ERG',
      rating: 4.7,
      features: ['Token minting', 'NFT minting', 'ERGO native', 'Free minting'],
      supportedTokens: ['ERG', 'PY'],
      category: 'stocks'
    });

    // Ada Anvil - NFT minting platform
    this.providers.set('ada_anvil', {
      id: 'ada_anvil',
      name: 'Ada Anvil',
      description: 'Cardano NFT minting and marketplace platform',
      icon: 'hammer',
      type: 'redirect',
      url: 'https://adaanvil.com',
      available: true,
      fees: '2.5%',
      defaultToken: 'ADA',
      rating: 4.5,
      features: ['NFT minting', 'Marketplace', 'Cardano native', 'Dispenser integration'],
      supportedTokens: ['ADA', 'CO', 'PY'],
      category: 'nfts',
      nftTab: 'mint',
      dispenserEnabled: true // Available via dispenser
    });

    // WayUp - NFT minting platform
    this.providers.set('wayup', {
      id: 'wayup',
      name: 'WayUp',
      description: 'Cardano NFT minting and launch platform',
      icon: 'rocket',
      type: 'redirect',
      url: 'https://wayup.io',
      available: true,
      fees: '2%',
      defaultToken: 'ADA',
      rating: 4.4,
      features: ['NFT minting', 'Launch platform', 'Cardano native', 'Dispenser integration'],
      supportedTokens: ['ADA', 'CO', 'PY'],
      category: 'nfts',
      nftTab: 'mint',
      dispenserEnabled: true // Available via dispenser
    });

    // Tournament Builder - Tournament and NFT platform
    this.providers.set('tournament_builder', {
      id: 'tournament_builder',
      name: 'Tournament Builder',
      description: 'Tournament platform with NFT minting capabilities',
      icon: 'trophy',
      type: 'redirect',
      url: 'https://tournamentbuilder.io',
      available: true,
      fees: '2.5%',
      defaultToken: 'ADA',
      rating: 4.3,
      features: ['Tournament platform', 'NFT minting', 'Cardano native', 'Gaming integration'],
      supportedTokens: ['ADA', 'CO', 'PY'],
      category: 'nfts',
      nftTab: 'mint'
    });

    // Levvy - Leverage and options trading on Cardano
    this.providers.set('levvy', {
      id: 'levvy',
      name: 'Levvy',
      description: 'Leverage and options trading on Cardano',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://levvy.io',
      available: true,
      fees: 'Variable',
      defaultToken: 'ADA',
      rating: 4.0,
      features: ['Leverage', 'Options', 'Cardano native', 'DeFi'],
      supportedTokens: ['ADA', 'USDC'],
      category: 'nfts',
      nftTab: 'mint'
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

    // Trading Platforms
    this.providers.set('etoro', {
      id: 'etoro',
      name: 'eToro',
      description: 'Social trading and investment platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.etoro.com',
      available: true,
      fees: 'Variable spreads',
      defaultToken: 'USD',
      rating: 4.3,
      features: ['Social trading', 'Copy trading', 'Stocks', 'Crypto', 'CFDs', 'Commodities'],
      supportedTokens: ['USD', 'EUR', 'GBP', 'BTC', 'ETH'],
      category: 'stocks'
    });

    this.providers.set('plus500', {
      id: 'plus500',
      name: 'Plus500',
      description: 'CFD trading platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.plus500.com',
      available: true,
      fees: 'Variable spreads',
      defaultToken: 'USD',
      rating: 4.2,
      features: ['CFD trading', 'Stocks', 'Forex', 'Commodities', 'Indices', 'Crypto'],
      supportedTokens: ['USD', 'EUR', 'GBP'],
      category: 'stocks'
    });

    this.providers.set('ig', {
      id: 'ig',
      name: 'IG',
      description: 'IG Markets trading platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.ig.com',
      available: true,
      fees: 'Variable',
      defaultToken: 'USD',
      rating: 4.6,
      features: ['CFD trading', 'Spread betting', 'Stocks', 'Forex', 'Indices', 'Commodities'],
      supportedTokens: ['USD', 'EUR', 'GBP'],
      category: 'stocks'
    });

    this.providers.set('interactive-brokers', {
      id: 'interactive-brokers',
      name: 'Interactive Brokers',
      description: 'Professional trading platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.interactivebrokers.com',
      available: true,
      fees: 'Low commission',
      defaultToken: 'USD',
      rating: 4.7,
      features: ['Global markets', 'Stocks', 'Options', 'Futures', 'Forex', 'Bonds', 'ETFs'],
      supportedTokens: ['USD', 'EUR', 'GBP', 'JPY', 'CNY'],
      category: 'stocks'
    });

    this.providers.set('td-ameritrade', {
      id: 'td-ameritrade',
      name: 'TD Ameritrade',
      description: 'TD Ameritrade trading (now Charles Schwab)',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.tdameritrade.com',
      available: true,
      fees: 'Commission-free stocks',
      defaultToken: 'USD',
      rating: 4.5,
      features: ['Commission-free stocks', 'Options', 'ETFs', 'Mutual funds', 'Research'],
      supportedTokens: ['USD'],
      category: 'stocks'
    });

    this.providers.set('charles-schwab', {
      id: 'charles-schwab',
      name: 'Charles Schwab',
      description: 'Charles Schwab investment platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.schwab.com',
      available: true,
      fees: 'Commission-free',
      defaultToken: 'USD',
      rating: 4.6,
      features: ['Commission-free trading', 'ETFs', 'Mutual funds', 'Options', 'Research tools'],
      supportedTokens: ['USD'],
      category: 'stocks'
    });

    this.providers.set('fidelity', {
      id: 'fidelity',
      name: 'Fidelity',
      description: 'Fidelity Investments platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://www.fidelity.com',
      available: true,
      fees: 'Commission-free',
      defaultToken: 'USD',
      rating: 4.7,
      features: ['Commission-free trading', 'ETFs', 'Mutual funds', 'Retirement accounts', 'Research'],
      supportedTokens: ['USD'],
      category: 'stocks'
    });

    this.providers.set('etrade', {
      id: 'etrade',
      name: 'E*TRADE',
      description: 'E*TRADE online trading platform',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://us.etrade.com',
      available: true,
      fees: 'Commission-free',
      defaultToken: 'USD',
      rating: 4.5,
      features: ['Commission-free trading', 'Stocks', 'Options', 'ETFs', 'Mutual funds', 'Research'],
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
   * Get providers for NFTs MINT tab
   */
  public getMintProviders(): StockProvider[] {
    return Array.from(this.providers.values()).filter(provider => 
      provider.category === 'nfts' && provider.nftTab === 'mint'
    );
  }

  /**
   * Get providers available via dispenser (mint page)
   */
  public getDispenserProviders(): StockProvider[] {
    return Array.from(this.providers.values()).filter(provider => 
      provider.dispenserEnabled === true
    );
  }

  /**
   * Get providers for stocks and NFTs mint landing page
   * (Next to Levvy and jpg.store)
   */
  public getLandingPageProviders(): StockProvider[] {
    // Return Ada Anvil, WayUp, Tournament Builder, Levvy, jpg.store
    const landingPageIds = ['ada_anvil', 'wayup', 'tournament_builder', 'levvy', 'jpg_store'];
    return Array.from(this.providers.values()).filter(provider => 
      landingPageIds.includes(provider.id)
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
