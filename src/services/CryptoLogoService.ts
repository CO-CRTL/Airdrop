/**
 * Crypto Logo Service
 * Fetches crypto logos from multiple sources (CoinGecko, CoinMarketCap, etc.)
 * with fallback logic to ensure consistent logo usage across the platform
 * 
 * Similar to how dynamic fees are sorted by providers, logos are fetched
 * from multiple sources and the best quality one is selected
 */

import CoinGeckoService from './CoinGeckoService';

export interface LogoSource {
  id: string;
  name: string;
  priority: number; // Lower = higher priority
  baseUrl: string;
  enabled: boolean;
}

export interface CryptoLogo {
  symbol: string;
  name: string;
  logoUrl: string;
  source: string;
  lastUpdated: Date;
  quality: 'high' | 'medium' | 'low';
}

class CryptoLogoService {
  private static instance: CryptoLogoService;
  private logoCache: Map<string, CryptoLogo> = new Map();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  private sources: Map<string, LogoSource> = new Map();

  private constructor() {
    this.initializeSources();
  }

  public static getInstance(): CryptoLogoService {
    if (!CryptoLogoService.instance) {
      CryptoLogoService.instance = new CryptoLogoService();
    }
    return CryptoLogoService.instance;
  }

  /**
   * Initialize logo sources (sorted by priority)
   */
  private initializeSources(): void {
    const sourceConfigs: LogoSource[] = [
      {
        id: 'coingecko',
        name: 'CoinGecko',
        priority: 1,
        baseUrl: 'https://assets.coingecko.com/coins/images',
        enabled: true
      },
      {
        id: 'coinmarketcap',
        name: 'CoinMarketCap',
        priority: 2,
        baseUrl: 'https://s2.coinmarketcap.com/static/img/coins',
        enabled: true
      },
      {
        id: 'cryptologos',
        name: 'CryptoLogos',
        priority: 3,
        baseUrl: 'https://cryptologos.cc/logos',
        enabled: true
      },
      {
        id: 'trustwallet',
        name: 'Trust Wallet',
        priority: 4,
        baseUrl: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains',
        enabled: true
      }
    ];

    sourceConfigs.forEach(source => {
      this.sources.set(source.id, source);
    });
  }

  /**
   * Get logo for a crypto symbol
   * Tries multiple sources in priority order with fallback
   */
  async getLogo(
    symbol: string,
    coinId?: string, // CoinGecko ID for better matching
    chain?: string // Chain name for Trust Wallet assets
  ): Promise<CryptoLogo | null> {
    const cacheKey = `${symbol.toLowerCase()}_${coinId || ''}_${chain || ''}`;
    const cached = this.logoCache.get(cacheKey);
    
    if (cached && Date.now() - cached.lastUpdated.getTime() < this.CACHE_DURATION) {
      return cached;
    }

    // Try sources in priority order
    const sortedSources = Array.from(this.sources.values())
      .filter(s => s.enabled)
      .sort((a, b) => a.priority - b.priority);

    for (const source of sortedSources) {
      try {
        const logo = await this.fetchLogoFromSource(source, symbol, coinId, chain);
        if (logo) {
          this.logoCache.set(cacheKey, logo);
          return logo;
        }
      } catch (error) {
        console.warn(`Failed to fetch logo from ${source.name}:`, error);
        // Continue to next source
      }
    }

    // If all sources fail, return null
    return null;
  }

  /**
   * Fetch logo from a specific source
   */
  private async fetchLogoFromSource(
    source: LogoSource,
    symbol: string,
    coinId?: string,
    chain?: string
  ): Promise<CryptoLogo | null> {
    let logoUrl: string | null = null;
    let quality: 'high' | 'medium' | 'low' = 'medium';

    switch (source.id) {
      case 'coingecko':
        logoUrl = await this.getCoinGeckoLogo(symbol, coinId);
        quality = 'high';
        break;
      
      case 'coinmarketcap':
        logoUrl = await this.getCoinMarketCapLogo(symbol, coinId);
        quality = 'high';
        break;
      
      case 'cryptologos':
        logoUrl = this.getCryptoLogosUrl(symbol);
        quality = 'medium';
        break;
      
      case 'trustwallet':
        logoUrl = this.getTrustWalletLogo(symbol, chain);
        quality = 'high';
        break;
    }

    if (!logoUrl) {
      return null;
    }

    // Verify the logo URL is accessible
    const isValid = await this.verifyLogoUrl(logoUrl);
    if (!isValid) {
      return null;
    }

    return {
      symbol: symbol.toUpperCase(),
      name: coinId || symbol,
      logoUrl,
      source: source.name,
      lastUpdated: new Date(),
      quality
    };
  }

  /**
   * Get logo from CoinGecko
   */
  private async getCoinGeckoLogo(symbol: string, coinId?: string): Promise<string | null> {
    try {
      const geckoService = CoinGeckoService.getInstance();
      
      // If coinId is provided, use it directly
      if (coinId) {
        const tokenDetails = await geckoService.getTokenDetails(coinId);
        if (tokenDetails?.image) {
          return tokenDetails.image;
        }
        // Try to get from market data
        const markets = await geckoService.getTokenList(1, 250);
        const match = markets.data.find(coin => coin.id === coinId);
        if (match?.image) {
          return match.image;
        }
      }

      // Otherwise, search for the token
      const searchResults = await geckoService.searchTokens(symbol);
      if (searchResults.length > 0) {
        const match = searchResults.find(
          coin => coin.symbol.toLowerCase() === symbol.toLowerCase()
        ) || searchResults[0];
        
        if (match.image) {
          return match.image;
        }
      }

      return null;
    } catch (error) {
      console.error('Error fetching CoinGecko logo:', error);
      return null;
    }
  }

  /**
   * Get logo from CoinMarketCap
   */
  private async getCoinMarketCapLogo(symbol: string, coinId?: string): Promise<string | null> {
    try {
      // CoinMarketCap uses numeric IDs, but we can construct URL from symbol
      // Format: https://s2.coinmarketcap.com/static/img/coins/64x64/{id}.png
      // For now, we'll use a search approach or direct symbol mapping
      
      // Common coin IDs mapping (can be expanded)
      const coinIdMap: { [key: string]: string } = {
        'BTC': '1',
        'ETH': '1027',
        'ADA': '2010',
        'SOL': '4128',
        'DOT': '6636',
        'MATIC': '3890',
        'AVAX': '5805',
        'ATOM': '3794',
        'FIL': '2280',
        'AR': '5632'
      };

      const id = coinIdMap[symbol.toUpperCase()];
      if (id) {
        return `https://s2.coinmarketcap.com/static/img/coins/64x64/${id}.png`;
      }

      // Fallback: try to fetch from CMC API if available
      const apiKey = process.env.COINMARKETCAP_API_KEY;
      if (apiKey) {
        const response = await fetch(
          `https://pro-api.coinmarketcap.com/v1/cryptocurrency/info?symbol=${symbol.toUpperCase()}`,
          {
            headers: {
              'X-CMC_PRO_API_KEY': apiKey,
              'Accept': 'application/json'
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          const coinData = data.data?.[symbol.toUpperCase()];
          if (coinData?.logo) {
            return coinData.logo;
          }
        }
      }

      return null;
    } catch (error) {
      console.error('Error fetching CoinMarketCap logo:', error);
      return null;
    }
  }

  /**
   * Get logo from CryptoLogos.cc
   */
  private getCryptoLogosUrl(symbol: string): string {
    const symbolLower = symbol.toLowerCase();
    return `https://cryptologos.cc/logos/${symbolLower}-${symbolLower}-logo.png`;
  }

  /**
   * Get logo from Trust Wallet assets
   */
  private getTrustWalletLogo(symbol: string, chain?: string): string | null {
    // Trust Wallet uses chain-specific paths
    const chainMap: { [key: string]: string } = {
      'ethereum': 'ethereum',
      'bsc': 'smartchain',
      'polygon': 'polygon',
      'avalanche': 'avalanchec',
      'fantom': 'fantom',
      'arbitrum': 'arbitrum',
      'optimism': 'optimism',
      'cardano': 'cardano',
      'solana': 'solana'
    };

    const chainPath = chain ? chainMap[chain.toLowerCase()] || chain.toLowerCase() : 'ethereum';
    const symbolLower = symbol.toLowerCase();
    
    return `https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/${chainPath}/assets/${symbolLower}/logo.png`;
  }

  /**
   * Verify that a logo URL is accessible
   */
  private async verifyLogoUrl(url: string): Promise<boolean> {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get multiple logos at once
   */
  async getLogos(
    symbols: string[],
    coinIds?: { [symbol: string]: string },
    chains?: { [symbol: string]: string }
  ): Promise<Map<string, CryptoLogo>> {
    const results = new Map<string, CryptoLogo>();
    
    const promises = symbols.map(async (symbol) => {
      const logo = await this.getLogo(
        symbol,
        coinIds?.[symbol],
        chains?.[symbol]
      );
      if (logo) {
        results.set(symbol.toUpperCase(), logo);
      }
    });

    await Promise.allSettled(promises);
    return results;
  }

  /**
   * Clear logo cache
   */
  clearCache(): void {
    this.logoCache.clear();
  }

  /**
   * Get all available sources
   */
  getSources(): LogoSource[] {
    return Array.from(this.sources.values())
      .filter(s => s.enabled)
      .sort((a, b) => a.priority - b.priority);
  }

  /**
   * Enable/disable a logo source
   */
  setSourceEnabled(sourceId: string, enabled: boolean): void {
    const source = this.sources.get(sourceId);
    if (source) {
      source.enabled = enabled;
      this.sources.set(sourceId, source);
    }
  }
}

export default CryptoLogoService;

