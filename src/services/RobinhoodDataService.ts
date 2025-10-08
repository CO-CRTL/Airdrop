import RobinhoodAuthService, { RobinhoodUser } from './RobinhoodAuthService';

export interface RobinhoodQuote {
  symbol: string;
  lastTradePrice: number;
  lastExtendedHoursTradePrice: number;
  previousClose: number;
  adjustedPreviousClose: number;
  previousCloseDate: string;
  open: number;
  high: number;
  low: number;
  askPrice: number;
  askSize: number;
  bidPrice: number;
  bidSize: number;
  volume: number;
  averageVolume: number;
  high52Weeks: number;
  low52Weeks: number;
  marketCap: number;
  peRatio: number;
  dividendYield: number;
  description: string;
  instrument: string;
}

export interface RobinhoodHolding {
  id: string;
  symbol: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  marketValue: number;
  unrealizedGainLoss: number;
  unrealizedGainLossPercent: number;
  instrument: string;
}

export interface RobinhoodOrder {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  state: 'filled' | 'cancelled' | 'pending' | 'confirmed';
  type: 'market' | 'limit' | 'stop' | 'stop_limit';
  timeInForce: 'gfd' | 'gtc' | 'ioc' | 'opg';
  createdAt: string;
  updatedAt: string;
  executedQuantity: number;
  averagePrice: number;
}

export interface RobinhoodPortfolio {
  totalValue: number;
  dayChange: number;
  dayChangePercent: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  holdings: RobinhoodHolding[];
}

export default class RobinhoodDataService {
  private static instance: RobinhoodDataService;
  private authService: RobinhoodAuthService;
  // IMPORTANT: This service is for demonstration purposes only.
  // For production use, ensure compliance with Robinhood's API Terms of Service
  // and implement proper rate limiting, error handling, and data security.
  private readonly BASE_URL = 'https://api.robinhood.com';

  private constructor() {
    this.authService = RobinhoodAuthService.getInstance();
  }

  public static getInstance(): RobinhoodDataService {
    if (!RobinhoodDataService.instance) {
      RobinhoodDataService.instance = new RobinhoodDataService();
    }
    return RobinhoodDataService.instance;
  }

  /**
   * Get quote for a specific symbol
   */
  public async getQuote(symbol: string): Promise<RobinhoodQuote | null> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const response = await fetch(`${this.BASE_URL}/quotes/${symbol}/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch quote for ${symbol}`);
      }

      const data = await response.json();
      return this.mapQuoteData(data);
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Get multiple quotes at once
   */
  public async getQuotes(symbols: string[]): Promise<RobinhoodQuote[]> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const symbolsParam = symbols.join(',');
      const response = await fetch(`${this.BASE_URL}/quotes/?symbols=${symbolsParam}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch quotes');
      }

      const data = await response.json();
      return data.results.map((item: any) => this.mapQuoteData(item));
    } catch (error) {
      console.error('Error fetching quotes:', error);
      return [];
    }
  }

  /**
   * Get user's portfolio holdings
   */
  public async getHoldings(): Promise<RobinhoodHolding[]> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const response = await fetch(`${this.BASE_URL}/positions/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch holdings');
      }

      const data = await response.json();
      return data.results
        .filter((position: any) => parseFloat(position.quantity) > 0)
        .map((position: any) => this.mapHoldingData(position));
    } catch (error) {
      console.error('Error fetching holdings:', error);
      return [];
    }
  }

  /**
   * Get user's portfolio summary
   */
  public async getPortfolio(): Promise<RobinhoodPortfolio | null> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const response = await fetch(`${this.BASE_URL}/portfolios/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch portfolio');
      }

      const data = await response.json();
      const portfolio = data.results[0]; // Get the first (and usually only) portfolio
      
      const holdings = await this.getHoldings();
      
      return {
        totalValue: parseFloat(portfolio.equity),
        dayChange: parseFloat(portfolio.equity_previous_close) - parseFloat(portfolio.equity),
        dayChangePercent: parseFloat(portfolio.equity_previous_close) > 0 
          ? ((parseFloat(portfolio.equity) - parseFloat(portfolio.equity_previous_close)) / parseFloat(portfolio.equity_previous_close)) * 100 
          : 0,
        totalGainLoss: parseFloat(portfolio.equity) - parseFloat(portfolio.adjusted_equity_previous_close),
        totalGainLossPercent: parseFloat(portfolio.adjusted_equity_previous_close) > 0 
          ? ((parseFloat(portfolio.equity) - parseFloat(portfolio.adjusted_equity_previous_close)) / parseFloat(portfolio.adjusted_equity_previous_close)) * 100 
          : 0,
        holdings
      };
    } catch (error) {
      console.error('Error fetching portfolio:', error);
      return null;
    }
  }

  /**
   * Get user's orders
   */
  public async getOrders(limit: number = 50): Promise<RobinhoodOrder[]> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const response = await fetch(`${this.BASE_URL}/orders/?limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch orders');
      }

      const data = await response.json();
      return data.results.map((order: any) => this.mapOrderData(order));
    } catch (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
  }

  /**
   * Get user's watchlist
   */
  public async getWatchlist(): Promise<string[]> {
    try {
      const accessToken = await this.authService.getValidAccessToken();
      if (!accessToken) {
        throw new Error('Not authenticated with Robinhood');
      }

      const response = await fetch(`${this.BASE_URL}/watchlists/Default/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch watchlist');
      }

      const data = await response.json();
      return data.results.map((item: any) => item.symbol);
    } catch (error) {
      console.error('Error fetching watchlist:', error);
      return [];
    }
  }

  /**
   * Map quote data from API response
   */
  private mapQuoteData(data: any): RobinhoodQuote {
    return {
      symbol: data.symbol,
      lastTradePrice: parseFloat(data.last_trade_price || '0'),
      lastExtendedHoursTradePrice: parseFloat(data.last_extended_hours_trade_price || '0'),
      previousClose: parseFloat(data.previous_close || '0'),
      adjustedPreviousClose: parseFloat(data.adjusted_previous_close || '0'),
      previousCloseDate: data.previous_close_date,
      open: parseFloat(data.open || '0'),
      high: parseFloat(data.high || '0'),
      low: parseFloat(data.low || '0'),
      askPrice: parseFloat(data.ask_price || '0'),
      askSize: parseInt(data.ask_size || '0'),
      bidPrice: parseFloat(data.bid_price || '0'),
      bidSize: parseInt(data.bid_size || '0'),
      volume: parseInt(data.volume || '0'),
      averageVolume: parseFloat(data.average_volume || '0'),
      high52Weeks: parseFloat(data.high_52_weeks || '0'),
      low52Weeks: parseFloat(data.low_52_weeks || '0'),
      marketCap: parseFloat(data.market_cap || '0'),
      peRatio: parseFloat(data.pe_ratio || '0'),
      dividendYield: parseFloat(data.dividend_yield || '0'),
      description: data.description || '',
      instrument: data.instrument
    };
  }

  /**
   * Map holding data from API response
   */
  private mapHoldingData(data: any): RobinhoodHolding {
    const quantity = parseFloat(data.quantity);
    const averageBuyPrice = parseFloat(data.average_buy_price);
    const currentPrice = parseFloat(data.current_price);
    const marketValue = quantity * currentPrice;
    const costBasis = quantity * averageBuyPrice;
    const unrealizedGainLoss = marketValue - costBasis;
    const unrealizedGainLossPercent = costBasis > 0 ? (unrealizedGainLoss / costBasis) * 100 : 0;

    return {
      id: data.id,
      symbol: data.symbol,
      quantity,
      averageBuyPrice,
      currentPrice,
      marketValue,
      unrealizedGainLoss,
      unrealizedGainLossPercent,
      instrument: data.instrument
    };
  }

  /**
   * Map order data from API response
   */
  private mapOrderData(data: any): RobinhoodOrder {
    return {
      id: data.id,
      symbol: data.symbol,
      side: data.side,
      quantity: parseFloat(data.quantity),
      price: parseFloat(data.price || '0'),
      state: data.state,
      type: data.type,
      timeInForce: data.time_in_force,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      executedQuantity: parseFloat(data.executed_quantity || '0'),
      averagePrice: parseFloat(data.average_price || '0')
    };
  }
}

export default RobinhoodDataService.getInstance();
