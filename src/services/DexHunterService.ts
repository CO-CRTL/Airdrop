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

  // Partner configuration (see docs: https://dexhunter.gitbook.io/dexhunter-partners)
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly authHeader: string;

  private constructor() {
    // Use partner base if provided, fallback to dhapi swagger base
    this.baseUrl = process.env.DEXHUNTER_PARTNER_BASE || 'https://dhapi.io';
    this.apiKey = process.env.DEXHUNTER_API_KEY || '';
    // Some partners require 'x-api-key'; make configurable
    this.authHeader = process.env.DEXHUNTER_AUTH_HEADER || 'x-api-key';
  }

  public static getInstance(): DexHunterService {
    if (!DexHunterService.instance) {
      DexHunterService.instance = new DexHunterService();
    }
    return DexHunterService.instance;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        [this.authHeader]: this.apiKey,
        'Content-Type': 'application/json',
        ...(init?.headers || {})
      }
    });
    if (!res.ok) throw new Error(`DexHunter ${path} ${res.status}`);
    return res.json();
  }

  /**
   * Partner Tokens listing
   * GET /partners/tokens?query=&verified=
   */
  async getTokens(query?: string, verified?: boolean): Promise<DexHunterToken[]> {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (verified !== undefined) params.append('verified', verified.toString());
    return await this.request(`/partners/tokens?${params.toString()}`);
  }

  /**
   * Partner Token info
   * GET /partners/token/{tokenId}
   */
  async getTokenInfo(tokenId: string): Promise<DexHunterToken> {
    return await this.request(`/partners/token/${tokenId}`);
  }

  /**
   * Average price
   * GET /partners/averagePrice/{sellTokenId}/{buyTokenId}
   */
  async getAveragePrice(sellTokenId: string, buyTokenId: string): Promise<DexHunterAveragePrice> {
    return await this.request(`/partners/averagePrice/${sellTokenId}/${buyTokenId}`);
  }

  /**
   * Quote/Estimate
   * POST /partners/quote
   */
  async estimateSwap(params: {
    amount_in: number;
    token_in: string;
    token_out: string;
    slippage: number;
    blacklisted_dexes?: string[];
  }): Promise<DexHunterEstimate> {
    return await this.request('/partners/quote', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Build swap transaction
   * POST /partners/swap/build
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
    return await this.request('/partners/swap/build', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Sign swap (server-side aggregator step if required by partner flow)
   * POST /partners/swap/sign
   */
  async signTransaction(txCbor: string, signatures: string[]): Promise<DexHunterSwap> {
    return await this.request('/partners/swap/sign', {
      method: 'POST',
      body: JSON.stringify({ txCbor, signatures }),
    });
  }

  /**
   * Submit swap if partner expects aggregator submission
   * POST /partners/swap/submit
   */
  async submitSwap(txCbor: string): Promise<{ txHash: string }> {
    return await this.request('/partners/swap/submit', {
      method: 'POST',
      body: JSON.stringify({ txCbor }),
    });
  }

  /**
   * Map common Cardano tokens to DexHunter token IDs
   * Note: Replace placeholders with canonical IDs from partners registry
   */
  getTokenIdForSymbol(symbol: string): string | null {
    const tokenMap: Record<string, string> = {
      'ADA': 'ADA', // ADA is usually native; partner may use a sentinel ID
      'SNEK': 'SNEK',
      'HOSKY': 'HOSKY',
      'MIN': 'MIN',
    };
    return tokenMap[symbol.toUpperCase()] || null;
  }

  getDefaultTokenId(): string {
    return 'ADA';
  }
}

export default DexHunterService.getInstance();
