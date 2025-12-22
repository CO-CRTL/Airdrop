/**
 * MultiExchangePriceService - Aggregates prices from all exchanges and DEXs
 * - CoinGecko/CoinMarketCap: 30s intervals
 * - CEX & DEX: Fast updates for live hover functionality
 * - Supports TradingView integration for 1-second charts
 */

import CoinGeckoService from './CoinGeckoService';
import CoinbasePriceService from './CoinbasePriceService';
import TapToolsService from './TapToolsService';
import ComprehensiveSwapService from './ComprehensiveSwapService';
import DexHunterService from './DexHunterService';

export interface ExchangePrice {
  exchangeId: string;
  exchangeName: string;
  price: number;
  volume24h?: number;
  priceChange24h?: number;
  priceChangePercent24h?: number;
  lastUpdated: Date;
  type: 'aggregator' | 'cex' | 'dex' | 'bank';
  url?: string;
  oauthRequired?: boolean;
  status: 'active' | 'error' | 'pending';
  error?: string;
}

export interface MultiPriceResult {
  symbol: string;
  prices: ExchangePrice[];
  averagePrice: number;
  minPrice: number;
  maxPrice: number;
  arbitrageOpportunity: {
    buyExchange: string;
    sellExchange: string;
    buyPrice: number;
    sellPrice: number;
    profitPercent: number;
  } | null;
  selectedPrice?: ExchangePrice;
  lastUpdated: Date;
}

export interface PriceProvider {
  id: string;
  name: string;
  type: 'aggregator' | 'cex' | 'dex' | 'bank';
  fetchPrice: (symbol: string) => Promise<ExchangePrice | null>;
  updateInterval: number; // milliseconds
  enabled: boolean;
  oauthRequired?: boolean;
  apiKey?: string;
}

class MultiExchangePriceService {
  private static instance: MultiExchangePriceService;
  private providers: Map<string, PriceProvider> = new Map();
  private priceCache: Map<string, { data: MultiPriceResult; timestamp: number }> = new Map();
  private activeSubscriptions: Map<string, NodeJS.Timeout> = new Map();
  private subscribers: Map<string, Set<(result: MultiPriceResult) => void>> = new Map();
  
  // Update intervals
  private readonly AGGREGATOR_INTERVAL = 30 * 1000; // 30 seconds for CoinGecko/CoinMarketCap
  private readonly CEX_INTERVAL = 5 * 1000; // 5 seconds for CEX (fast for hover)
  private readonly DEX_INTERVAL = 3 * 1000; // 3 seconds for DEX (fast for hover)
  private readonly CACHE_DURATION = 60 * 1000; // 1 minute cache

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): MultiExchangePriceService {
    if (!MultiExchangePriceService.instance) {
      MultiExchangePriceService.instance = new MultiExchangePriceService();
    }
    return MultiExchangePriceService.instance;
  }

  private initializeProviders(): void {
    const geckoService = CoinGeckoService.getInstance();
    const coinbaseService = CoinbasePriceService.getInstance();
    const tapToolsService = TapToolsService.getInstance();

    // Aggregators (30s intervals)
    this.providers.set('coingecko', {
      id: 'coingecko',
      name: 'CoinGecko',
      type: 'aggregator',
      fetchPrice: async (symbol: string) => {
        try {
          const coinId = this.symbolToCoinGeckoId(symbol);
          if (!coinId) return null;
          
          const details = await geckoService.getCoinDetails(coinId);
          if (!details?.market_data?.current_price?.usd) return null;

          return {
            exchangeId: 'coingecko',
            exchangeName: 'CoinGecko',
            price: details.market_data.current_price.usd,
            volume24h: details.market_data.total_volume?.usd,
            priceChange24h: details.market_data.price_change_24h,
            priceChangePercent24h: details.market_data.price_change_percentage_24h,
            lastUpdated: new Date(),
            type: 'aggregator',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'coingecko',
            exchangeName: 'CoinGecko',
            price: 0,
            lastUpdated: new Date(),
            type: 'aggregator',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.AGGREGATOR_INTERVAL,
      enabled: true
    });

    this.providers.set('coinmarketcap', {
      id: 'coinmarketcap',
      name: 'CoinMarketCap',
      type: 'aggregator',
      fetchPrice: async (symbol: string) => {
        try {
          const apiKey = process.env.COINMARKETCAP_API_KEY || '';
          if (!apiKey) {
            return {
              exchangeId: 'coinmarketcap',
              exchangeName: 'CoinMarketCap',
              price: 0,
              lastUpdated: new Date(),
              type: 'aggregator',
              status: 'error',
              error: 'API key not configured'
            };
          }

          const response = await fetch(
            `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=${symbol.toUpperCase()}`,
            {
              headers: {
                'X-CMC_PRO_API_KEY': apiKey,
                'Accept': 'application/json'
              }
            }
          );

          if (!response.ok) throw new Error(`CMC API error: ${response.status}`);
          
          const data = await response.json();
          const quote = data.data?.[symbol.toUpperCase()]?.quote?.USD;
          if (!quote) return null;

          return {
            exchangeId: 'coinmarketcap',
            exchangeName: 'CoinMarketCap',
            price: quote.price,
            volume24h: quote.volume_24h,
            priceChange24h: quote.price_change_24h,
            priceChangePercent24h: quote.percent_change_24h,
            lastUpdated: new Date(),
            type: 'aggregator',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'coinmarketcap',
            exchangeName: 'CoinMarketCap',
            price: 0,
            lastUpdated: new Date(),
            type: 'aggregator',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.AGGREGATOR_INTERVAL,
      enabled: true
    });

    // CEX Providers (fast updates for hover)
    this.providers.set('coinbase', {
      id: 'coinbase',
      name: 'Coinbase',
      type: 'cex',
      fetchPrice: async (symbol: string) => {
        try {
          const priceData = await coinbaseService.getTokenPrice(symbol);
          return {
            exchangeId: 'coinbase',
            exchangeName: 'Coinbase',
            price: priceData.price,
            priceChange24h: priceData.change24h,
            priceChangePercent24h: priceData.change24hPercent,
            volume24h: priceData.volume24h,
            lastUpdated: new Date(priceData.lastUpdated),
            type: 'cex',
            url: 'https://www.coinbase.com',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'coinbase',
            exchangeName: 'Coinbase',
            price: 0,
            lastUpdated: new Date(),
            type: 'cex',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.CEX_INTERVAL,
      enabled: true
    });

    // Binance
    this.providers.set('binance', {
      id: 'binance',
      name: 'Binance',
      type: 'cex',
      fetchPrice: async (symbol: string) => {
        try {
          const ticker = `${symbol}USDT`;
          const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${ticker}`);
          if (!response.ok) throw new Error(`Binance API error: ${response.status}`);
          
          const data = await response.json();
          return {
            exchangeId: 'binance',
            exchangeName: 'Binance',
            price: parseFloat(data.lastPrice),
            volume24h: parseFloat(data.quoteVolume),
            priceChange24h: parseFloat(data.priceChange),
            priceChangePercent24h: parseFloat(data.priceChangePercent),
            lastUpdated: new Date(),
            type: 'cex',
            url: 'https://www.binance.com',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'binance',
            exchangeName: 'Binance',
            price: 0,
            lastUpdated: new Date(),
            type: 'cex',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.CEX_INTERVAL,
      enabled: true
    });

    // Kraken
    this.providers.set('kraken', {
      id: 'kraken',
      name: 'Kraken',
      type: 'cex',
      fetchPrice: async (symbol: string) => {
        try {
          const pair = this.symbolToKrakenPair(symbol);
          const response = await fetch(`https://api.kraken.com/0/public/Ticker?pair=${pair}`);
          if (!response.ok) throw new Error(`Kraken API error: ${response.status}`);
          
          const data = await response.json();
          const ticker = Object.values(data.result || {})[0] as any;
          if (!ticker) return null;

          return {
            exchangeId: 'kraken',
            exchangeName: 'Kraken',
            price: parseFloat(ticker.c[0]),
            volume24h: parseFloat(ticker.v[1]),
            priceChange24h: parseFloat(ticker.c[0]) - parseFloat(ticker.o),
            priceChangePercent24h: ((parseFloat(ticker.c[0]) - parseFloat(ticker.o)) / parseFloat(ticker.o)) * 100,
            lastUpdated: new Date(),
            type: 'cex',
            url: 'https://www.kraken.com',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'kraken',
            exchangeName: 'Kraken',
            price: 0,
            lastUpdated: new Date(),
            type: 'cex',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.CEX_INTERVAL,
      enabled: true
    });

    // Toolbit
    this.providers.set('toolbit', {
      id: 'toolbit',
      name: 'Toolbit',
      type: 'cex',
      fetchPrice: async (symbol: string) => {
        try {
          // Toolbit API endpoint - adjust based on actual API documentation
          const ticker = `${symbol}USDT`;
          const response = await fetch(`https://api.toolbit.com/v1/ticker/${ticker}`);
          if (!response.ok) throw new Error(`Toolbit API error: ${response.status}`);
          
          const data = await response.json();
          if (!data || !data.price) return null;

          return {
            exchangeId: 'toolbit',
            exchangeName: 'Toolbit',
            price: parseFloat(data.price),
            volume24h: data.volume24h ? parseFloat(data.volume24h) : undefined,
            priceChange24h: data.priceChange24h ? parseFloat(data.priceChange24h) : undefined,
            priceChangePercent24h: data.priceChangePercent24h ? parseFloat(data.priceChangePercent24h) : undefined,
            lastUpdated: new Date(),
            type: 'cex',
            url: 'https://toolbit.com',
            oauthRequired: true,
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'toolbit',
            exchangeName: 'Toolbit',
            price: 0,
            lastUpdated: new Date(),
            type: 'cex',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.CEX_INTERVAL,
      enabled: true,
      oauthRequired: true
    });

    // DEX Providers (Cardano-native)
    this.providers.set('taptools', {
      id: 'taptools',
      name: 'TapTools',
      type: 'dex',
      fetchPrice: async (symbol: string) => {
        try {
          if (symbol.toUpperCase() === 'SNEK') {
            const price = await tapToolsService.getSnekPrice();
            return {
              exchangeId: 'taptools',
              exchangeName: 'TapTools',
              price: price,
              lastUpdated: new Date(),
              type: 'dex',
              url: 'https://taptools.io',
              status: 'active'
            };
          }
          return null;
        } catch (error) {
          return {
            exchangeId: 'taptools',
            exchangeName: 'TapTools',
            price: 0,
            lastUpdated: new Date(),
            type: 'dex',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.DEX_INTERVAL,
      enabled: true
    });

    // ANKR - Free version price provider (for coin markets)
    this.providers.set('ankr', {
      id: 'ankr',
      name: 'ANKR (Free)',
      type: 'aggregator',
      fetchPrice: async (symbol: string) => {
        try {
          // ANKR provides free price data through their multichain API
          const blockchain = this.symbolToAnkrBlockchain(symbol);
          const response = await fetch('https://rpc.ankr.com/multichain', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              jsonrpc: '2.0',
              method: 'ankr_getTokenPrice',
              params: {
                blockchain: blockchain,
                contractAddress: this.symbolToAnkrContract(symbol),
              },
              id: 1
            })
          });

          if (!response.ok) throw new Error(`ANKR API error: ${response.status}`);
          
          const data = await response.json();
          const price = data.result?.usdPrice || data.result?.price?.usd;
          
          if (!price) {
            // Fallback: try to get price from ANKR's price API
            const priceResponse = await fetch(`https://api.ankr.com/prices/v1/${symbol.toUpperCase()}`);
            if (priceResponse.ok) {
              const priceData = await priceResponse.json();
              const usdPrice = priceData.data?.price || priceData.price;
              if (usdPrice) {
                return {
                  exchangeId: 'ankr',
                  exchangeName: 'ANKR (Free)',
                  price: parseFloat(usdPrice),
                  lastUpdated: new Date(),
                  type: 'aggregator',
                  url: 'https://www.ankr.com',
                  status: 'active'
                };
              }
            }
            return null;
          }

          return {
            exchangeId: 'ankr',
            exchangeName: 'ANKR (Free)',
            price: parseFloat(price),
            lastUpdated: new Date(),
            type: 'aggregator',
            url: 'https://www.ankr.com',
            status: 'active'
          };
        } catch (error) {
          return {
            exchangeId: 'ankr',
            exchangeName: 'ANKR (Free)',
            price: 0,
            lastUpdated: new Date(),
            type: 'aggregator',
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      },
      updateInterval: this.AGGREGATOR_INTERVAL,
      enabled: true // Enabled by default for free version
    });

    // DEXHunter - Optional off-platform DEX aggregator (user can enable if needed)
    // Not used as primary - available as optional external option
    this.providers.set('dexhunter', {
      id: 'dexhunter',
      name: 'DEXHunter (Off-Platform)',
      type: 'dex',
      fetchPrice: async (symbol: string) => {
        try {
          const dexHunter = DexHunterService.getInstance();
          const tokenId = dexHunter.getTokenIdForSymbol(symbol);
          
          if (!tokenId) {
            // Try to get token ID from DexHunter token search
            const tokens = await dexHunter.getTokens(symbol, true);
            const token = tokens.find(t => t.ticker.toUpperCase() === symbol.toUpperCase());
            if (!token) {
              // Fallback to TapTools for market data
              return await this.fetchPriceFromTapTools(symbol, 'DEXHunter (via TapTools)');
            }
          }

          // Get average price from DEXHunter (aggregates all DEXs)
          const avgPrice = await dexHunter.getAveragePrice(tokenId || symbol, 'ADA');
          const adaPrice = await tapToolsService.getAdaPrice();
          
          // Convert to USD: price_ba = 1 Token = X ADA
          const priceInAda = avgPrice.price_ba;
          const priceInUsd = priceInAda * adaPrice;
          
          return {
            exchangeId: 'dexhunter',
            exchangeName: 'DEXHunter (Off-Platform - Optional)',
            price: priceInUsd,
            lastUpdated: new Date(),
            type: 'dex',
            url: 'https://dexhunter.io',
            status: 'active'
          };
        } catch (error) {
          // Fallback to TapTools if DEXHunter fails
          console.log(`DEXHunter price failed for ${symbol}, falling back to TapTools`);
          return await this.fetchPriceFromTapTools(symbol, 'DEXHunter (via TapTools)');
        }
      },
      updateInterval: this.DEX_INTERVAL,
      enabled: false // Disabled by default - user can enable if needed
    });
  }

  /**
   * Get prices from all exchanges for a symbol
   */
  public async getMultiExchangePrices(symbol: string, forceRefresh: boolean = false): Promise<MultiPriceResult> {
    const cacheKey = symbol.toUpperCase();
    
    // Check cache
    if (!forceRefresh) {
      const cached = this.priceCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
        return cached.data;
      }
    }

    // Fetch from all enabled providers in parallel
    const enabledProviders = Array.from(this.providers.values()).filter(p => p.enabled);
    const pricePromises = enabledProviders.map(provider => 
      provider.fetchPrice(symbol).catch(error => {
        console.error(`Error fetching price from ${provider.name}:`, error);
        return null;
      })
    );

    const prices = await Promise.all(pricePromises);
    const validPrices = prices.filter((p): p is ExchangePrice => p !== null && p.status === 'active' && p.price > 0);

    // Calculate statistics
    const priceValues = validPrices.map(p => p.price).filter(p => p > 0);
    const averagePrice = priceValues.length > 0 
      ? priceValues.reduce((a, b) => a + b, 0) / priceValues.length 
      : 0;
    const minPrice = priceValues.length > 0 ? Math.min(...priceValues) : 0;
    const maxPrice = priceValues.length > 0 ? Math.max(...priceValues) : 0;

    // Find arbitrage opportunity
    let arbitrageOpportunity: MultiPriceResult['arbitrageOpportunity'] = null;
    if (validPrices.length >= 2) {
      const sortedPrices = [...validPrices].sort((a, b) => a.price - b.price);
      const lowest = sortedPrices[0];
      const highest = sortedPrices[sortedPrices.length - 1];
      const profitPercent = ((highest.price - lowest.price) / lowest.price) * 100;
      
      if (profitPercent > 0.5) { // Only show if > 0.5% difference
        arbitrageOpportunity = {
          buyExchange: lowest.exchangeName,
          sellExchange: highest.exchangeName,
          buyPrice: lowest.price,
          sellPrice: highest.price,
          profitPercent: profitPercent
        };
      }
    }

    const result: MultiPriceResult = {
      symbol: symbol.toUpperCase(),
      prices: validPrices.sort((a, b) => b.price - a.price), // Sort highest first
      averagePrice,
      minPrice,
      maxPrice,
      arbitrageOpportunity,
      lastUpdated: new Date()
    };

    // Cache the result
    this.priceCache.set(cacheKey, { data: result, timestamp: Date.now() });

    return result;
  }

  /**
   * Subscribe to live price updates for a symbol (for hover functionality)
   */
  public subscribeToPriceUpdates(
    symbol: string,
    callback: (result: MultiPriceResult) => void,
    updateInterval?: number
  ): () => void {
    const cacheKey = symbol.toUpperCase();
    
    // Add subscriber
    if (!this.subscribers.has(cacheKey)) {
      this.subscribers.set(cacheKey, new Set());
    }
    this.subscribers.get(cacheKey)!.add(callback);

    // Start updates if not already active
    if (!this.activeSubscriptions.has(cacheKey)) {
      const interval = updateInterval || 3000; // Default 3s for fast hover updates
      
      const updatePrices = async () => {
        const result = await this.getMultiExchangePrices(cacheKey, true);
        // Notify all subscribers
        this.subscribers.get(cacheKey)?.forEach(cb => cb(result));
      };

      // Initial fetch
      updatePrices();
      
      // Set up interval
      const intervalId = setInterval(updatePrices, interval);
      this.activeSubscriptions.set(cacheKey, intervalId);
    }

    // Return unsubscribe function
    return () => {
      const subscribers = this.subscribers.get(cacheKey);
      if (subscribers) {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
          // No more subscribers, stop updates
          const intervalId = this.activeSubscriptions.get(cacheKey);
          if (intervalId) {
            clearInterval(intervalId);
            this.activeSubscriptions.delete(cacheKey);
          }
          this.subscribers.delete(cacheKey);
        }
      }
    };
  }

  /**
   * Set selected price source for display
   */
  public setSelectedPrice(symbol: string, exchangeId: string): void {
    const cacheKey = symbol.toUpperCase();
    const cached = this.priceCache.get(cacheKey);
    if (cached) {
      const selectedPrice = cached.data.prices.find(p => p.exchangeId === exchangeId);
      if (selectedPrice) {
        cached.data.selectedPrice = selectedPrice;
        this.priceCache.set(cacheKey, cached);
      }
    }
  }

  /**
   * Enable/disable a provider
   */
  public setProviderEnabled(providerId: string, enabled: boolean): void {
    const provider = this.providers.get(providerId);
    if (provider) {
      provider.enabled = enabled;
    }
  }

  /**
   * Set API key for a provider
   */
  public setProviderApiKey(providerId: string, apiKey: string): void {
    const provider = this.providers.get(providerId);
    if (provider) {
      provider.apiKey = apiKey;
    }
  }

  /**
   * Get all available providers
   */
  public getProviders(): PriceProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Helper: Convert symbol to CoinGecko ID
   */
  private symbolToCoinGeckoId(symbol: string): string | null {
    const mapping: { [key: string]: string } = {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'ADA': 'cardano',
      'SNEK': 'snek',
      'CO': 'cardano',
      'PY': 'cardano'
    };
    return mapping[symbol.toUpperCase()] || symbol.toLowerCase();
  }

  /**
   * Helper: Convert symbol to Kraken pair
   */
  private symbolToKrakenPair(symbol: string): string {
    const mapping: { [key: string]: string } = {
      'BTC': 'XBTUSD',
      'ETH': 'ETHUSD',
      'ADA': 'ADAUSD',
      'SOL': 'SOLUSD'
    };
    return mapping[symbol.toUpperCase()] || `${symbol.toUpperCase()}USD`;
  }

  /**
   * Helper: Convert symbol to ANKR blockchain
   */
  private symbolToAnkrBlockchain(symbol: string): string {
    const mapping: { [key: string]: string } = {
      'BTC': 'bitcoin',
      'ETH': 'eth',
      'ADA': 'cardano',
      'SOL': 'solana',
      'MATIC': 'polygon',
      'AVAX': 'avalanche',
      'DOT': 'polkadot',
      'ATOM': 'cosmos',
      'BNB': 'bsc',
      'ARB': 'arbitrum',
      'OP': 'optimism',
      'BASE': 'base'
    };
    return mapping[symbol.toUpperCase()] || 'eth';
  }

  /**
   * Helper: Convert symbol to ANKR contract address (for tokens)
   */
  private symbolToAnkrContract(symbol: string): string {
    // For native tokens, return empty string or native token identifier
    const nativeTokens = ['BTC', 'ETH', 'ADA', 'SOL', 'MATIC', 'AVAX', 'DOT', 'ATOM', 'BNB'];
    if (nativeTokens.includes(symbol.toUpperCase())) {
      return ''; // Native tokens don't need contract address
    }
    // For other tokens, would need contract address mapping
    // This is a placeholder - in production would have full token mapping
    return '';
  }

  /**
   * Helper: Fetch price from TapTools (for fallback/market data)
   */
  private async fetchPriceFromTapTools(symbol: string, displayName?: string): Promise<ExchangePrice> {
    try {
      if (symbol.toUpperCase() === 'SNEK') {
        const price = await tapToolsService.getSnekPrice();
        return {
          exchangeId: 'taptools',
          exchangeName: displayName || 'TapTools',
          price: price,
          lastUpdated: new Date(),
          type: 'dex',
          url: 'https://taptools.io',
          status: 'active'
        };
      }
      
      // For other tokens, try to get from TapTools asset metadata
      // This is a fallback - TapTools is better for portfolio/analytics
      return {
        exchangeId: 'taptools',
        exchangeName: displayName || 'TapTools',
        price: 0,
        lastUpdated: new Date(),
        type: 'dex',
        status: 'error',
        error: 'Token not found in TapTools'
      };
    } catch (error) {
      return {
        exchangeId: 'taptools',
        exchangeName: displayName || 'TapTools',
        price: 0,
        lastUpdated: new Date(),
        type: 'dex',
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.priceCache.clear();
  }
}

export default MultiExchangePriceService;

