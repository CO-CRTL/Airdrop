/**
 * GlobalMarketsService - Yahoo Finance API integration
 * Fetches all ETFs, global stock markets, and market data
 * Transparent aggregation via Yahoo Finance API
 */

export interface MarketData {
  symbol: string;
  name: string;
  exchange: string;
  type: 'stock' | 'etf' | 'crypto' | 'forex' | 'commodity';
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  previousClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  yearHigh: number;
  yearLow: number;
  currency: string;
  lastUpdated: Date;
}

export interface ETFData {
  symbol: string;
  name: string;
  category: string;
  exchange: string;
  price: number;
  change: number;
  changePercent: number;
  assets: number; // Assets under management
  expenseRatio: number;
}

export interface ExchangeData {
  exchange: string;
  name: string;
  region: string;
  timezone: string;
  currency: string;
  stocks: number;
  isOpen: boolean;
}

class GlobalMarketsService {
  private static instance: GlobalMarketsService;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 60 * 1000; // 1 minute cache
  private readonly BASE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';

  private constructor() {}

  public static getInstance(): GlobalMarketsService {
    if (!GlobalMarketsService.instance) {
      GlobalMarketsService.instance = new GlobalMarketsService();
    }
    return GlobalMarketsService.instance;
  }

  /**
   * Get market data for a symbol (stock, ETF, etc.)
   */
  async getMarketData(symbol: string): Promise<MarketData | null> {
    try {
      const cacheKey = `market_${symbol.toUpperCase()}`;
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
        return cached.data as MarketData;
      }

      const url = `${this.BASE_URL}/${symbol.toUpperCase()}?interval=1d&range=1d`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Yahoo Finance API error: ${response.status}`);
      }

      const data = await response.json();
      const result = data.chart?.result?.[0];
      
      if (!result || !result.meta) {
        return null;
      }

      const meta = result.meta;
      const marketData: MarketData = {
        symbol: meta.symbol || symbol.toUpperCase(),
        name: meta.longName || meta.shortName || symbol.toUpperCase(),
        exchange: meta.exchangeName || 'N/A',
        type: this.determineType(meta.symbol || symbol),
        price: meta.regularMarketPrice || meta.previousClose || 0,
        change: (meta.regularMarketPrice || 0) - (meta.previousClose || 0),
        changePercent: meta.regularMarketPrice && meta.previousClose
          ? ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100
          : 0,
        volume: meta.regularMarketVolume || 0,
        marketCap: meta.marketCap,
        previousClose: meta.previousClose || 0,
        open: meta.regularMarketOpen || meta.previousClose || 0,
        dayHigh: meta.regularMarketDayHigh || meta.previousClose || 0,
        dayLow: meta.regularMarketDayLow || meta.previousClose || 0,
        yearHigh: meta.fiftyTwoWeekHigh || 0,
        yearLow: meta.fiftyTwoWeekLow || 0,
        currency: meta.currency || 'USD',
        lastUpdated: new Date()
      };

      this.cache.set(cacheKey, { data: marketData, timestamp: Date.now() });
      return marketData;
    } catch (error) {
      console.error(`Error fetching market data for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Search for ETFs, stocks, or markets
   */
  async searchMarkets(query: string): Promise<MarketData[]> {
    try {
      // Yahoo Finance search endpoint
      const searchUrl = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=20&newsCount=0`;
      const response = await fetch(searchUrl);

      if (!response.ok) {
        throw new Error(`Yahoo Finance search error: ${response.status}`);
      }

      const data = await response.json();
      const quotes = data.quotes || [];

      // Fetch detailed data for each result
      const marketDataPromises = quotes.map((quote: any) => 
        this.getMarketData(quote.symbol)
      );

      const results = await Promise.all(marketDataPromises);
      return results.filter((data): data is MarketData => data !== null);
    } catch (error) {
      console.error('Error searching markets:', error);
      return [];
    }
  }

  /**
   * Get all ETFs (popular ETFs)
   */
  async getAllETFs(): Promise<ETFData[]> {
    try {
      // Popular ETF symbols
      const popularETFs = [
        'SPY', 'QQQ', 'DIA', 'VTI', 'VOO', 'GLD', 'SLV', 'IAU', 'GDX', 'TLT',
        'IWM', 'EFA', 'EEM', 'FXI', 'EWJ', 'EWZ', 'VEA', 'VWO', 'VGK', 'VPL',
        'IBIT', 'FBTC', 'BITO', 'ARKK', 'ARKQ', 'ARKG', 'ARKF', 'ARKW',
        'DBA', 'DBC', 'DJP', 'PDBC', 'GSG', 'USO', 'UNG', 'DJP'
      ];

      const etfPromises = popularETFs.map(symbol => this.getMarketData(symbol));
      const results = await Promise.all(etfPromises);
      
      return results
        .filter((data): data is MarketData => data !== null && data.type === 'etf')
        .map(data => ({
          symbol: data.symbol,
          name: data.name,
          category: this.getETFCategory(data.symbol),
          exchange: data.exchange,
          price: data.price,
          change: data.change,
          changePercent: data.changePercent,
          assets: data.marketCap || 0,
          expenseRatio: 0.1 // Default, would need to fetch from ETF provider
        }));
    } catch (error) {
      console.error('Error fetching ETFs:', error);
      return [];
    }
  }

  /**
   * Get market data for multiple symbols
   */
  async getMultipleMarketData(symbols: string[]): Promise<MarketData[]> {
    try {
      const promises = symbols.map(symbol => this.getMarketData(symbol));
      const results = await Promise.all(promises);
      return results.filter((data): data is MarketData => data !== null);
    } catch (error) {
      console.error('Error fetching multiple market data:', error);
      return [];
    }
  }

  /**
   * Get stock price for search results (transparent aggregation)
   */
  async getStockPrice(symbol: string): Promise<number | null> {
    try {
      const marketData = await this.getMarketData(symbol);
      return marketData?.price || null;
    } catch (error) {
      console.error(`Error fetching stock price for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Determine asset type from symbol
   */
  private determineType(symbol: string): MarketData['type'] {
    const sym = symbol.toUpperCase();
    
    // Crypto
    if (['BTC', 'ETH', 'ADA', 'SOL', 'DOGE', 'XRP', 'MATIC', 'AVAX', 'LINK', 'UNI'].includes(sym)) {
      return 'crypto';
    }
    
    // ETF patterns
    if (sym.includes('ETF') || ['SPY', 'QQQ', 'DIA', 'GLD', 'SLV', 'TLT'].includes(sym)) {
      return 'etf';
    }
    
    // Default to stock
    return 'stock';
  }

  /**
   * Get ETF category
   */
  private getETFCategory(symbol: string): string {
    const sym = symbol.toUpperCase();
    
    if (['SPY', 'QQQ', 'DIA', 'VTI', 'VOO'].includes(sym)) return 'US Equity';
    if (['GLD', 'SLV', 'IAU', 'GDX'].includes(sym)) return 'Commodities';
    if (['IBIT', 'FBTC', 'BITO'].includes(sym)) return 'Crypto';
    if (['EFA', 'EEM', 'FXI', 'EWJ', 'EWZ'].includes(sym)) return 'International';
    if (['TLT', 'DBA', 'DBC'].includes(sym)) return 'Bonds/Commodities';
    
    return 'Other';
  }

  /**
   * Get exchanges info
   */
  async getExchanges(): Promise<ExchangeData[]> {
    return [
      { exchange: 'NYSE', name: 'New York Stock Exchange', region: 'US', timezone: 'America/New_York', currency: 'USD', stocks: 2400, isOpen: true },
      { exchange: 'NASDAQ', name: 'NASDAQ', region: 'US', timezone: 'America/New_York', currency: 'USD', stocks: 3200, isOpen: true },
      { exchange: 'LSE', name: 'London Stock Exchange', region: 'UK', timezone: 'Europe/London', currency: 'GBP', stocks: 2400, isOpen: true },
      { exchange: 'TSE', name: 'Tokyo Stock Exchange', region: 'JP', timezone: 'Asia/Tokyo', currency: 'JPY', stocks: 3700, isOpen: true },
      { exchange: 'HKEX', name: 'Hong Kong Stock Exchange', region: 'HK', timezone: 'Asia/Hong_Kong', currency: 'HKD', stocks: 2100, isOpen: true },
      { exchange: 'EURONEXT', name: 'Euronext', region: 'EU', timezone: 'Europe/Paris', currency: 'EUR', stocks: 1500, isOpen: true },
      { exchange: 'XETR', name: 'XETRA', region: 'DE', timezone: 'Europe/Berlin', currency: 'EUR', stocks: 1300, isOpen: true },
      { exchange: 'TSX', name: 'Toronto Stock Exchange', region: 'CA', timezone: 'America/Toronto', currency: 'CAD', stocks: 1500, isOpen: true },
      { exchange: 'ASX', name: 'Australian Securities Exchange', region: 'AU', timezone: 'Australia/Sydney', currency: 'AUD', stocks: 2000, isOpen: true },
    ];
  }
}

export default GlobalMarketsService;

