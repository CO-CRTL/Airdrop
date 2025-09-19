export interface CoinGeckoCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  fully_diluted_valuation: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  roi: any;
  last_updated: string;
}

export interface CoinGeckoResponse {
  data: CoinGeckoCoin[];
  error?: string;
}

class CoinGeckoService {
  private static instance: CoinGeckoService;
  private baseUrl: string;
  private apiKey: string;

  private constructor() {
    this.baseUrl = 'https://api.coingecko.com/api/v3';
    this.apiKey = process.env.EXPO_PUBLIC_COIN_GEKO_PRICES || '';
  }

  public static getInstance(): CoinGeckoService {
    if (!CoinGeckoService.instance) {
      CoinGeckoService.instance = new CoinGeckoService();
    }
    return CoinGeckoService.instance;
  }

  private async makeRequest(endpoint: string): Promise<any> {
    try {
      const headers: {[key: string]: string} = {
        'Content-Type': 'application/json',
      };

      // Add API key if available
      if (this.apiKey) {
        headers['x-cg-demo-api-key'] = this.apiKey;
      }

      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers,
      });

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('CoinGecko API request failed:', error);
      throw error;
    }
  }

  async getTopCryptocurrencies(limit: number = 10): Promise<CoinGeckoCoin[]> {
    try {
      const coins = await this.makeRequest(
        `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false&price_change_percentage=24h`
      );
      return coins;
    } catch (error) {
      console.error('Failed to fetch top cryptocurrencies:', error);
      return [];
    }
  }

  async getCoinById(id: string): Promise<CoinGeckoCoin | null> {
    try {
      const coin = await this.makeRequest(`/coins/${id}`);
      return coin;
    } catch (error) {
      console.error(`Failed to fetch coin ${id}:`, error);
      return null;
    }
  }

  async getCoinPrice(coinId: string, vsCurrency: string = 'usd'): Promise<number> {
    try {
      const response = await this.makeRequest(`/simple/price?ids=${coinId}&vs_currencies=${vsCurrency}`);
      return response[coinId][vsCurrency];
    } catch (error) {
      console.error(`Failed to fetch price for ${coinId}:`, error);
      return 0;
    }
  }

  async getTrendingCoins(): Promise<CoinGeckoCoin[]> {
    try {
      const response = await this.makeRequest('/search/trending');
      return response.coins.map((coin: any) => coin.item);
    } catch (error) {
      console.error('Failed to fetch trending coins:', error);
      return [];
    }
  }

  async getCardanoCoins(limit: number = 20): Promise<CoinGeckoCoin[]> {
    try {
      const coins = await this.makeRequest(
        `/coins/markets?vs_currency=usd&category=cardano-ecosystem&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false&price_change_percentage=24h`
      );
      return coins;
    } catch (error) {
      console.error('Failed to fetch Cardano coins:', error);
      return [];
    }
  }

  formatPrice(price: number): string {
    if (price < 0.01) {
      return `$${price.toFixed(6)}`;
    } else if (price < 1) {
      return `$${price.toFixed(4)}`;
    } else if (price < 100) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    }
  }

  formatMarketCap(marketCap: number): string {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    } else if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    } else if (marketCap >= 1e3) {
      return `$${(marketCap / 1e3).toFixed(2)}K`;
    } else {
      return `$${marketCap.toFixed(2)}`;
    }
  }

  formatVolume(volume: number): string {
    if (volume >= 1e12) {
      return `$${(volume / 1e12).toFixed(2)}T`;
    } else if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else if (volume >= 1e3) {
      return `$${(volume / 1e3).toFixed(2)}K`;
    } else {
      return `$${volume.toFixed(2)}`;
    }
  }

  getPriceChangeColor(change: number): string {
    if (change > 0) return '#10B981'; // Green
    if (change < 0) return '#EF4444'; // Red
    return '#6B7280'; // Gray
  }

  formatPriceChange(change: number): string {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
  }
}

export default CoinGeckoService;
