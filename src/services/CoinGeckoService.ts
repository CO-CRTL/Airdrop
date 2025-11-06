/**
 * CoinGecko Service
 * 
 * Integrates with CoinGecko API for:
 * - Price data for all tokens
 * - Token lists and metadata
 * - Market data
 * - Historical prices
 */

export interface CoinGeckoToken {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  current_price?: number;
  market_cap?: number;
  market_cap_rank?: number;
  fully_diluted_valuation?: number;
  total_volume?: number;
  high_24h?: number;
  low_24h?: number;
  price_change_24h?: number;
  price_change_percentage_24h?: number;
  market_cap_change_24h?: number;
  market_cap_change_percentage_24h?: number;
  circulating_supply?: number;
  total_supply?: number;
  max_supply?: number;
  ath?: number;
  ath_change_percentage?: number;
  ath_date?: string;
  atl?: number;
  atl_change_percentage?: number;
  atl_date?: string;
  last_updated?: string;
}

export interface PriceData {
  [tokenId: string]: {
    usd?: number;
    usd_24h_change?: number;
    btc?: number;
    eth?: number;
    ada?: number;
    erg?: number;
  };
}

export interface TokenListResponse {
  data: CoinGeckoToken[];
  total: number;
}

export default class CoinGeckoService {
  private static instance: CoinGeckoService;
  private readonly BASE_URL = 'https://api.coingecko.com/api/v3';
  private readonly API_KEY: string | undefined;
  private readonly CACHE_DURATION = 60000; // 1 minute cache
  private priceCache: Map<string, { data: PriceData; timestamp: number }> = new Map();
  private tokenListCache: { data: CoinGeckoToken[]; timestamp: number } | null = null;

  private constructor() {
    this.API_KEY = process.env.COINGECKO_API_KEY;
  }

  public static getInstance(): CoinGeckoService {
    if (!CoinGeckoService.instance) {
      CoinGeckoService.instance = new CoinGeckoService();
    }
    return CoinGeckoService.instance;
  }

  /**
   * Get price data for multiple tokens
   */
  async getPrices(tokenIds: string[]): Promise<PriceData> {
    const cacheKey = tokenIds.sort().join(',');
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const ids = tokenIds.join(',');
      const url = `${this.BASE_URL}/simple/price?ids=${ids}&vs_currencies=usd,btc,eth,cardano,ergo&include_24hr_change=true`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
      };
      
      if (this.API_KEY) {
        headers['x-cg-demo-api-key'] = this.API_KEY;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Cache the result
      this.priceCache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      console.error('Error fetching prices from CoinGecko:', error);
      
      // Return cached data if available, even if expired
      if (cached) {
        return cached.data;
      }
      
      throw error;
    }
  }

  /**
   * Get all supported tokens (paginated)
   */
  async getTokenList(page: number = 1, perPage: number = 250): Promise<TokenListResponse> {
    // Check cache
    if (this.tokenListCache && Date.now() - this.tokenListCache.timestamp < 3600000) { // 1 hour cache
      const start = (page - 1) * perPage;
      const end = start + perPage;
      return {
        data: this.tokenListCache.data.slice(start, end),
        total: this.tokenListCache.data.length
      };
    }

    try {
      const url = `${this.BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=false`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
      };
      
      if (this.API_KEY) {
        headers['x-cg-demo-api-key'] = this.API_KEY;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data: CoinGeckoToken[] = await response.json();

      // Cache full list
      if (page === 1) {
        this.tokenListCache = {
          data,
          timestamp: Date.now()
        };
      }

      return {
        data,
        total: data.length
      };
    } catch (error) {
      console.error('Error fetching token list from CoinGecko:', error);
      throw error;
    }
  }

  /**
   * Get token details by ID
   */
  async getTokenDetails(tokenId: string): Promise<CoinGeckoToken | null> {
    try {
      const url = `${this.BASE_URL}/coins/${tokenId}`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
      };
      
      if (this.API_KEY) {
        headers['x-cg-demo-api-key'] = this.API_KEY;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching token details from CoinGecko:', error);
      return null;
    }
  }

  /**
   * Search tokens by name or symbol
   */
  async searchTokens(query: string): Promise<CoinGeckoToken[]> {
    try {
      const url = `${this.BASE_URL}/search?query=${encodeURIComponent(query)}`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
      };
      
      if (this.API_KEY) {
        headers['x-cg-demo-api-key'] = this.API_KEY;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      return data.coins || [];
    } catch (error) {
      console.error('Error searching tokens from CoinGecko:', error);
      return [];
    }
  }

  /**
   * Get price for a specific token
   */
  async getTokenPrice(tokenId: string, vsCurrency: 'usd' | 'btc' | 'eth' | 'cardano' | 'ergo' = 'usd'): Promise<number | null> {
    try {
      const prices = await this.getPrices([tokenId]);
      const tokenData = prices[tokenId];
      
      if (!tokenData) return null;

      switch (vsCurrency) {
        case 'usd':
          return tokenData.usd || null;
        case 'btc':
          return tokenData.btc || null;
        case 'eth':
          return tokenData.eth || null;
        case 'cardano':
          return tokenData.ada || null;
        case 'ergo':
          return tokenData.erg || null;
        default:
          return tokenData.usd || null;
      }
    } catch (error) {
      console.error('Error getting token price:', error);
      return null;
    }
  }

  /**
   * Convert amount between tokens
   */
  async convertAmount(
    amount: number,
    fromTokenId: string,
    toTokenId: string
  ): Promise<number | null> {
    try {
      const prices = await this.getPrices([fromTokenId, toTokenId]);
      const fromPrice = prices[fromTokenId]?.usd;
      const toPrice = prices[toTokenId]?.usd;

      if (!fromPrice || !toPrice) return null;

      const usdValue = amount * fromPrice;
      return usdValue / toPrice;
    } catch (error) {
      console.error('Error converting amount:', error);
      return null;
    }
  }

  /**
   * Get trending tokens
   */
  async getTrendingTokens(): Promise<CoinGeckoToken[]> {
    try {
      const url = `${this.BASE_URL}/search/trending`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
      };
      
      if (this.API_KEY) {
        headers['x-cg-demo-api-key'] = this.API_KEY;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      return data.coins?.map((coin: any) => coin.item) || [];
    } catch (error) {
      console.error('Error fetching trending tokens:', error);
      return [];
    }
  }
}
