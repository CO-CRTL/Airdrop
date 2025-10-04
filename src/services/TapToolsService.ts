export interface TapToolsAsset {
  id: string;
  policyId?: string;
  unit?: string;
  name: string;
  symbol: string;
  image?: string;
  price?: number;
  priceChange24h?: number;
  marketCap?: number;
  volume24h?: number;
}

type SortMode = 'market_cap' | 'movers';

class TaptoolsService {
  private static instance: TaptoolsService;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  private constructor() {
    this.baseUrl = process.env.TAPTOOLS_URL || 'https://api.taptools.io';
    this.apiKey = process.env.TAPTOOLS_API_KEY || '';
  }

  public static getInstance(): TaptoolsService {
    if (!TaptoolsService.instance) {
      TaptoolsService.instance = new TaptoolsService();
    }
    return TaptoolsService.instance;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        'Authorization': this.apiKey ? `Bearer ${this.apiKey}` : '',
        'Content-Type': 'application/json',
        ...(init?.headers || {})
      }
    });
    if (!res.ok) throw new Error(`TapTools ${path} ${res.status}`);
    return res.json();
  }

  async getAdaPrice(): Promise<number> {
    const data = await this.request<any>('/v1/market/price/ada');
    return data?.price ?? 0;
  }

  async getAssetMetadata(policyId: string, assetNameHex: string): Promise<any> {
    return this.request<any>(`/v1/assets/${policyId}${assetNameHex ? '.' + assetNameHex : ''}`);
  }
}

export default TaptoolsService.getInstance();

