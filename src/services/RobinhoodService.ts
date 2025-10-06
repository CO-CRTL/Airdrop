import { client } from '../aws-config';

export interface RobinhoodQuote {
  symbol: string;
  last_trade_price: string;
  previous_close: string;
  open: string;
  high: string;
  low: string;
  volume: string;
  market_cap?: string;
  pe_ratio?: string;
  dividend_yield?: string;
  year_high: string;
  year_low: string;
  average_volume: string;
}

export interface RobinhoodHolding {
  symbol: string;
  quantity: string;
  average_buy_price: string;
  current_price: string;
  equity: string;
  equity_change: string;
  equity_change_percentage: string;
}

class RobinhoodService {
  private static instance: RobinhoodService;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: number | null = null;

  static getInstance(): RobinhoodService {
    if (!RobinhoodService.instance) {
      RobinhoodService.instance = new RobinhoodService();
    }
    return RobinhoodService.instance;
  }

  // Check if user has valid Robinhood tokens
  isAuthenticated(): boolean {
    return this.accessToken !== null && 
           this.tokenExpiry !== null && 
           Date.now() < this.tokenExpiry;
  }

  // Set authentication tokens (called after OAuth)
  setTokens(accessToken: string, refreshToken: string, expiresIn: number) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.tokenExpiry = Date.now() + (expiresIn * 1000);
    
    // Store in secure storage
    // TODO: Store in secure storage (Keychain/Keystore)
  }

  // Get popular stocks quotes
  async getPopularStocks(): Promise<RobinhoodQuote[]> {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with Robinhood');
    }

    try {
      // Popular stock symbols
      const symbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'NFLX', 'AMD', 'INTC'];
      
      // TODO: Replace with real Robinhood API call
      // const response = await fetch(`https://api.robinhood.com/quotes/?symbols=${symbols.join(',')}`, {
      //   headers: {
      //     'Authorization': `Bearer ${this.accessToken}`,
      //     'Accept': 'application/json'
      //   }
      // });
      
      // For now, return mock data that matches Robinhood format
      return this.getMockQuotes(symbols);
    } catch (error) {
      console.error('Error fetching Robinhood quotes:', error);
      throw error;
    }
  }

  // Get user's holdings
  async getUserHoldings(): Promise<RobinhoodHolding[]> {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with Robinhood');
    }

    try {
      // TODO: Replace with real Robinhood API call
      // const response = await fetch('https://api.robinhood.com/positions/', {
      //   headers: {
      //     'Authorization': `Bearer ${this.accessToken}`,
      //     'Accept': 'application/json'
      //   }
      // });
      
      // For now, return mock data
      return this.getMockHoldings();
    } catch (error) {
      console.error('Error fetching Robinhood holdings:', error);
      throw error;
    }
  }

  // Get specific stock quote
  async getStockQuote(symbol: string): Promise<RobinhoodQuote> {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with Robinhood');
    }

    try {
      // TODO: Replace with real Robinhood API call
      // const response = await fetch(`https://api.robinhood.com/quotes/${symbol}/`, {
      //   headers: {
      //     'Authorization': `Bearer ${this.accessToken}`,
      //     'Accept': 'application/json'
      //   }
      // });
      
      // For now, return mock data
      return this.getMockQuote(symbol);
    } catch (error) {
      console.error('Error fetching stock quote:', error);
      throw error;
    }
  }

  // Mock data methods (to be replaced with real API calls)
  private getMockQuotes(symbols: string[]): RobinhoodQuote[] {
    const mockData: { [key: string]: RobinhoodQuote } = {
      'AAPL': {
        symbol: 'AAPL',
        last_trade_price: '175.43',
        previous_close: '173.28',
        open: '174.50',
        high: '176.20',
        low: '173.10',
        volume: '45000000',
        market_cap: '2800000000000',
        pe_ratio: '28.5',
        dividend_yield: '0.45',
        year_high: '198.23',
        year_low: '124.17',
        average_volume: '52000000'
      },
      'MSFT': {
        symbol: 'MSFT',
        last_trade_price: '378.85',
        previous_close: '375.65',
        open: '376.20',
        high: '380.10',
        low: '374.80',
        volume: '25000000',
        market_cap: '2800000000000',
        pe_ratio: '32.1',
        dividend_yield: '0.68',
        year_high: '384.30',
        year_low: '309.45',
        average_volume: '28000000'
      },
      'GOOGL': {
        symbol: 'GOOGL',
        last_trade_price: '142.56',
        previous_close: '143.36',
        open: '143.80',
        high: '144.20',
        low: '141.90',
        volume: '18000000',
        market_cap: '1800000000000',
        pe_ratio: '24.8',
        dividend_yield: '0.00',
        year_high: '151.55',
        year_low: '102.21',
        average_volume: '22000000'
      },
      'AMZN': {
        symbol: 'AMZN',
        last_trade_price: '155.22',
        previous_close: '153.72',
        open: '154.50',
        high: '156.80',
        low: '153.20',
        volume: '32000000',
        market_cap: '1600000000000',
        pe_ratio: '45.2',
        dividend_yield: '0.00',
        year_high: '170.83',
        year_low: '101.15',
        average_volume: '35000000'
      },
      'TSLA': {
        symbol: 'TSLA',
        last_trade_price: '248.87',
        previous_close: '241.05',
        open: '242.50',
        high: '250.20',
        low: '240.80',
        volume: '55000000',
        market_cap: '790000000000',
        pe_ratio: '65.3',
        dividend_yield: '0.00',
        year_high: '299.29',
        year_low: '138.80',
        average_volume: '48000000'
      }
    };

    return symbols.map(symbol => mockData[symbol] || this.getMockQuote(symbol));
  }

  private getMockQuote(symbol: string): RobinhoodQuote {
    return {
      symbol,
      last_trade_price: (Math.random() * 200 + 50).toFixed(2),
      previous_close: (Math.random() * 200 + 50).toFixed(2),
      open: (Math.random() * 200 + 50).toFixed(2),
      high: (Math.random() * 200 + 50).toFixed(2),
      low: (Math.random() * 200 + 50).toFixed(2),
      volume: Math.floor(Math.random() * 50000000 + 10000000).toString(),
      market_cap: Math.floor(Math.random() * 2000000000000 + 100000000000).toString(),
      pe_ratio: (Math.random() * 30 + 15).toFixed(1),
      dividend_yield: (Math.random() * 3).toFixed(2),
      year_high: (Math.random() * 200 + 100).toFixed(2),
      year_low: (Math.random() * 100 + 20).toFixed(2),
      average_volume: Math.floor(Math.random() * 40000000 + 20000000).toString()
    };
  }

  private getMockHoldings(): RobinhoodHolding[] {
    return [
      {
        symbol: 'AAPL',
        quantity: '10.0000',
        average_buy_price: '150.00',
        current_price: '175.43',
        equity: '1754.30',
        equity_change: '254.30',
        equity_change_percentage: '16.95'
      },
      {
        symbol: 'TSLA',
        quantity: '5.0000',
        average_buy_price: '200.00',
        current_price: '248.87',
        equity: '1244.35',
        equity_change: '244.35',
        equity_change_percentage: '24.44'
      }
    ];
  }

  // Convert Robinhood quote to app format
  convertQuoteToAsset(quote: RobinhoodQuote, index: number): any {
    const currentPrice = parseFloat(quote.last_trade_price);
    const previousClose = parseFloat(quote.previous_close);
    const priceChange24h = ((currentPrice - previousClose) / previousClose) * 100;

    return {
      id: quote.symbol,
      name: this.getCompanyName(quote.symbol),
      symbol: quote.symbol,
      image: `https://logo.clearbit.com/${this.getCompanyDomain(quote.symbol)}`,
      price: currentPrice,
      priceChange24h: priceChange24h,
      priceChange7d: (Math.random() * 20 - 10), // Mock 7d change
      priceChange1M: (Math.random() * 30 - 15), // Mock 1M change
      priceChangeAll: (Math.random() * 50 - 25), // Mock all time change
      marketCap: quote.market_cap ? parseFloat(quote.market_cap) : 0,
      volume24h: parseFloat(quote.volume),
      rank: index + 1,
      // Stock-specific fields
      peRatio: quote.pe_ratio ? parseFloat(quote.pe_ratio) : null,
      dividendYield: quote.dividend_yield ? parseFloat(quote.dividend_yield) : null,
      yearHigh: parseFloat(quote.year_high),
      yearLow: parseFloat(quote.year_low),
      averageVolume: parseFloat(quote.average_volume),
    };
  }

  private getCompanyName(symbol: string): string {
    const names: { [key: string]: string } = {
      'AAPL': 'Apple Inc.',
      'MSFT': 'Microsoft Corporation',
      'GOOGL': 'Alphabet Inc.',
      'AMZN': 'Amazon.com Inc.',
      'TSLA': 'Tesla Inc.',
      'META': 'Meta Platforms Inc.',
      'NVDA': 'NVIDIA Corporation',
      'NFLX': 'Netflix Inc.',
      'AMD': 'Advanced Micro Devices Inc.',
      'INTC': 'Intel Corporation'
    };
    return names[symbol] || `${symbol} Corporation`;
  }

  private getCompanyDomain(symbol: string): string {
    const domains: { [key: string]: string } = {
      'AAPL': 'apple.com',
      'MSFT': 'microsoft.com',
      'GOOGL': 'google.com',
      'AMZN': 'amazon.com',
      'TSLA': 'tesla.com',
      'META': 'meta.com',
      'NVDA': 'nvidia.com',
      'NFLX': 'netflix.com',
      'AMD': 'amd.com',
      'INTC': 'intel.com'
    };
    return domains[symbol] || 'example.com';
  }
}

export default RobinhoodService;
