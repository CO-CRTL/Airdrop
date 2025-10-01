export interface DexHunterToken {
  token_id: string;
  ticker: string;
  token_ascii: string;
  is_verified: boolean;
}

export interface DexHunterPool {
  pool_id: string;
  token_in: string;
  token_out: string;
  liquidity: {
    total_in: number;
    total_out: number;
  };
  pool_fee: number;
  price: number;
}

export interface DexHunterEstimate {
  total_input_without_slippage: number;
  total_output_without_slippage: number;
  possible_routes: any[];
  bonus_output: string;
}

export interface DexHunterSwap {
  cbor: string;
  strat_id?: string;
}

export interface DexHunterAveragePrice {
  price_ba: number; // 1 Token = X ADA
  price_ab: number; // 1 ADA = X Token
}

class DexHunterService {
  private static instance: DexHunterService;
  private readonly baseUrl = 'https://api-us.dexhunterv3.app';
  private readonly apiKey: string | undefined;

  private constructor() {
    // Read DexHunter X-Partner-Id from multiple sources
    const env: any = (typeof process !== 'undefined' ? (process as any).env : undefined) || (globalThis as any)?.ENV || {};
    const globalApiKey = (globalThis as any)?.X_Partner_Id || (globalThis as any)?.X_PARTNER_ID;
    this.apiKey = env.X_Partner_Id || env.X_PARTNER_ID || globalApiKey;
  }

  public static getInstance(): DexHunterService {
    if (!DexHunterService.instance) {
      DexHunterService.instance = new DexHunterService();
    }
    return DexHunterService.instance;
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    if (!this.apiKey) {
      throw new Error('DexHunter X-Partner-Id missing. Set X_Partner_Id environment variable.');
    }

    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Partner-Id': this.apiKey,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`DexHunter API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Get list of tokens (verified and unverified)
   */
  async getTokens(query?: string, verified?: boolean): Promise<DexHunterToken[]> {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (verified !== undefined) params.append('verified', verified.toString());
    
    return await this.request(`/swap/tokens?${params.toString()}`);
  }

  /**
   * Get token information by ID
   */
  async getTokenInfo(tokenId: string): Promise<DexHunterToken> {
    return await this.request(`/swap/token/${tokenId}`);
  }

  /**
   * Get liquidity pool information
   */
  async getPoolInfo(tokenIdSell: string, tokenIdBuy: string): Promise<DexHunterPool> {
    return await this.request(`/stats/pools/${tokenIdSell}/${tokenIdBuy}`);
  }

  /**
   * Get average price for token pair
   */
  async getAveragePrice(sellTokenId: string, buyTokenId: string): Promise<DexHunterAveragePrice> {
    return await this.request(`/swap/averagePrice/${sellTokenId}/${buyTokenId}`);
  }

  /**
   * Estimate swap details
   */
  async estimateSwap(params: {
    amount_in: number;
    token_in: string;
    token_out: string;
    slippage: number;
    blacklisted_dexes?: string[];
  }): Promise<DexHunterEstimate> {
    return await this.request('/estimate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Build swap transaction
   */
  async buildSwap(params: {
    buyer_address: string;
    token_in: string;
    token_out: string;
    amount_in: number;
    slippage: number;
    tx_optimization?: boolean;
    blacklisted_dexes?: string[];
  }): Promise<DexHunterSwap> {
    return await this.request('/swap/build', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Sign transaction
   */
  async signTransaction(txCbor: string, signatures: string[]): Promise<DexHunterSwap> {
    return await this.request('/swap/sign', {
      method: 'POST',
      body: JSON.stringify({ txCbor, signatures }),
    });
  }

  /**
   * Map common Cardano tokens to DexHunter token IDs
   */
  getTokenIdForSymbol(symbol: string): string | null {
    const tokenMap: Record<string, string> = {
      'ADA': '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b',
      'SNEK': '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b', // Placeholder - get real SNEK token ID
      'HOSKY': '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b', // Placeholder - get real HOSKY token ID
      'MIN': '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b', // Placeholder - get real MIN token ID
    };
    
    return tokenMap[symbol.toUpperCase()] || null;
  }

  /**
   * Get default ADA token ID
   */
  getDefaultTokenId(): string {
    return '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b';
  }
}

export default DexHunterService;
