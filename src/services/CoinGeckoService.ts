export interface CoinGeckoAsset {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number;
  circulating_supply: number;
  total_supply: number;
  ath: number;
  ath_change_percentage: number;
  hasChat?: boolean; // Cardano coins have chat
}

class CoinGeckoService {
  private static instance: CoinGeckoService;
  private readonly baseUrl = 'https://api.coingecko.com/api/v3';
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

  static getInstance(): CoinGeckoService {
    if (!CoinGeckoService.instance) {
      CoinGeckoService.instance = new CoinGeckoService();
    }
    return CoinGeckoService.instance;
  }

  private async request(endpoint: string, params?: Record<string, string>): Promise<any> {
    const cacheKey = `${endpoint}${params ? JSON.stringify(params) : ''}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    const url = new URL(`${this.baseUrl}${endpoint}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
    }

    const res = await fetch(url.toString(), {
      headers: { 'Accept': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`CoinGecko API error: ${res.status}`);
    }

    const data = await res.json();
    this.cache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  }

  /**
   * Get Cardano ecosystem coins with chat support
   */
  async getCardanoCoins(limit: number = 50): Promise<CoinGeckoAsset[]> {
    try {
      // These Cardano coins have chat support
      const cardanoCoinsWithChat = ['cardano', 'snek', 'iagon', 'hosky-token', 'minswap'];
      
      // Get top coins by market cap
      const coins = await this.request('/coins/markets', {
        vs_currency: 'usd',
        category: 'cardano-ecosystem',
        order: 'market_cap_desc',
        per_page: limit.toString(),
        page: '1',
        sparkline: 'false',
        price_change_percentage: '7d'
      });

      return coins.map((coin: any) => ({
        ...coin,
        hasChat: cardanoCoinsWithChat.includes(coin.id)
      }));
    } catch (error) {
      console.error('Error fetching Cardano coins:', error);
      return this.getMockCardanoCoins();
    }
  }

  /**
   * Get top global coins across multiple pages (no category filter)
   * This aggregates the first N pages of the /coins/markets endpoint.
   */
  async getGlobalCoinsAcrossPages(pages: number = 10, perPage: number = 100): Promise<CoinGeckoAsset[]> {
    const all: CoinGeckoAsset[] = [];
    const safePages = Math.max(1, Math.min(pages, 10));
    const safePerPage = Math.max(1, Math.min(perPage, 250));
    for (let page = 1; page <= safePages; page++) {
      try {
        const coins = await this.request('/coins/markets', {
          vs_currency: 'usd',
          order: 'market_cap_desc',
          per_page: String(safePerPage),
          page: String(page),
          sparkline: 'false',
          price_change_percentage: '7d'
        });
        all.push(...coins);
      } catch (error) {
        console.error('Error fetching global coins page', page, error);
        break;
      }
    }
    return all as CoinGeckoAsset[];
  }

  /**
   * Get detailed coin data
   */
  async getCoinDetails(coinId: string): Promise<any> {
    try {
      return await this.request(`/coins/${coinId}`, {
        localization: 'false',
        tickers: 'false',
        community_data: 'true',
        developer_data: 'false',
        sparkline: 'true'
      });
    } catch (error) {
      console.error(`Error fetching coin details for ${coinId}:`, error);
      return null;
    }
  }

  /**
   * Get coin market chart data
   */
  async getCoinMarketChart(coinId: string, days: number = 7): Promise<any> {
    try {
      return await this.request(`/coins/${coinId}/market_chart`, {
        vs_currency: 'usd',
        days: days.toString(),
        interval: days <= 1 ? 'hourly' : 'daily'
      });
    } catch (error) {
      console.error(`Error fetching market chart for ${coinId}:`, error);
      return null;
    }
  }

  /**
   * Mock data fallback
   */
  private getMockCardanoCoins(): CoinGeckoAsset[] {
    return [
      {
        id: 'cardano',
        symbol: 'ada',
        name: 'Cardano',
        image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
        current_price: 0.45,
        market_cap: 15800000000,
        market_cap_rank: 9,
        total_volume: 285000000,
        price_change_percentage_24h: 2.5,
        price_change_percentage_7d_in_currency: 5.2,
        circulating_supply: 35000000000,
        total_supply: 45000000000,
        ath: 3.10,
        ath_change_percentage: -85.5,
        hasChat: true
      },
      {
        id: 'snek',
        symbol: 'snek',
        name: 'Snek',
        image: 'https://assets.coingecko.com/coins/images/30303/large/snek.png',
        current_price: 0.0038,
        market_cap: 285000000,
        market_cap_rank: 142,
        total_volume: 3580000,
        price_change_percentage_24h: 15.8,
        price_change_percentage_7d_in_currency: 25.3,
        circulating_supply: 75000000000,
        total_supply: 75000000000,
        ath: 0.0082,
        ath_change_percentage: -53.7,
        hasChat: true
      },
      {
        id: 'iagon',
        symbol: 'iag',
        name: 'Iagon',
        image: 'https://assets.coingecko.com/coins/images/15100/large/iagon.png',
        current_price: 0.085,
        market_cap: 68000000,
        market_cap_rank: 520,
        total_volume: 1200000,
        price_change_percentage_24h: -3.2,
        price_change_percentage_7d_in_currency: 8.5,
        circulating_supply: 800000000,
        total_supply: 1000000000,
        ath: 0.75,
        ath_change_percentage: -88.7,
        hasChat: true
      }
    ];
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export default CoinGeckoService;


