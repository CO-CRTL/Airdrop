/**
 * StockDataService - Yahoo Finance API integration for stock data
 * Free API for stock quotes, market data, and financial information
 */

export interface StockQuote {
  symbol: string;
  name: string;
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
  lastUpdated: Date;
}

export interface StockChartData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockNews {
  title: string;
  url: string;
  source: string;
  publishedAt: Date;
  summary?: string;
}

class StockDataService {
  private static instance: StockDataService;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 60 * 1000; // 1 minute cache
  private readonly BASE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';

  private constructor() {}

  public static getInstance(): StockDataService {
    if (!StockDataService.instance) {
      StockDataService.instance = new StockDataService();
    }
    return StockDataService.instance;
  }

  /**
   * Get stock quote from Yahoo Finance
   */
  public async getStockQuote(symbol: string): Promise<StockQuote | null> {
    try {
      const cacheKey = `quote_${symbol.toUpperCase()}`;
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
        return cached.data as StockQuote;
      }

      // Yahoo Finance API endpoint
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
      const quote: StockQuote = {
        symbol: meta.symbol || symbol.toUpperCase(),
        name: meta.longName || meta.shortName || symbol.toUpperCase(),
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
        lastUpdated: new Date()
      };

      this.cache.set(cacheKey, { data: quote, timestamp: Date.now() });
      return quote;
    } catch (error) {
      console.error(`Error fetching stock quote for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Get stock chart data
   */
  public async getStockChart(
    symbol: string,
    interval: '1d' | '5d' | '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' = '1mo'
  ): Promise<StockChartData[]> {
    try {
      const cacheKey = `chart_${symbol.toUpperCase()}_${interval}`;
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
        return cached.data as StockChartData[];
      }

      const url = `${this.BASE_URL}/${symbol.toUpperCase()}?interval=1d&range=${interval}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Yahoo Finance API error: ${response.status}`);
      }

      const data = await response.json();
      const result = data.chart?.result?.[0];
      
      if (!result || !result.timestamp || !result.indicators) {
        return [];
      }

      const timestamps = result.timestamp || [];
      const quote = result.indicators?.quote?.[0];
      
      if (!quote) {
        return [];
      }

      const chartData: StockChartData[] = timestamps.map((timestamp: number, index: number) => ({
        timestamp: timestamp * 1000, // Convert to milliseconds
        open: quote.open?.[index] || 0,
        high: quote.high?.[index] || 0,
        low: quote.low?.[index] || 0,
        close: quote.close?.[index] || 0,
        volume: quote.volume?.[index] || 0
      }));

      this.cache.set(cacheKey, { data: chartData, timestamp: Date.now() });
      return chartData;
    } catch (error) {
      console.error(`Error fetching stock chart for ${symbol}:`, error);
      return [];
    }
  }

  /**
   * Search for stocks
   */
  public async searchStocks(query: string): Promise<StockQuote[]> {
    try {
      // Yahoo Finance search endpoint
      const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Yahoo Finance search error: ${response.status}`);
      }

      const data = await response.json();
      const quotes = data.quotes || [];

      // Fetch full quotes for each result
      const quotePromises = quotes.slice(0, 10).map((quote: any) =>
        this.getStockQuote(quote.symbol)
      );

      const results = await Promise.all(quotePromises);
      return results.filter((q): q is StockQuote => q !== null);
    } catch (error) {
      console.error('Error searching stocks:', error);
      return [];
    }
  }

  /**
   * Get multiple stock quotes at once
   */
  public async getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
    const quotePromises = symbols.map(symbol => this.getStockQuote(symbol));
    const results = await Promise.all(quotePromises);
    return results.filter((q): q is StockQuote => q !== null);
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default StockDataService;

