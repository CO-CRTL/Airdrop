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

class TapToolsService {
  private static instance: TapToolsService;
  private readonly baseUrl = 'https://openapi.taptools.io/api/v1';
  // In client apps, do NOT expose secrets. Prefer backend proxy. Here we attempt to read from env,
  // and if not present we expect callers to use a server-side proxy.
  private readonly apiKey: string | undefined = (process as any).env?.TAPTOOLS_API_KEY || (global as any)?.TAPTOOLS_API_KEY || (globalThis as any)?.TAPTOOLS_API_KEY || (globalThis as any)?.ENV?.TAPTOOLS_API_KEY;
  private cache: Map<string, { data: any; ts: number }> = new Map();
  private readonly CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

  static getInstance(): TapToolsService {
    if (!TapToolsService.instance) {
      TapToolsService.instance = new TapToolsService();
    }
    return TapToolsService.instance;
  }

  private async request(path: string, params?: Record<string, string | number>): Promise<any> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, String(v)));
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['x-api-key'] = this.apiKey;
    if (!this.apiKey) {
      throw new Error('TapTools API key missing');
    }
    const cacheKey = `${url.toString()}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < this.CACHE_DURATION) {
      return cached.data;
    }
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error(`TapTools API error: ${res.status}`);
    const json = await res.json();
    this.cache.set(cacheKey, { data: json, ts: Date.now() });
    return json;
  }

  // Fetch top Cardano ecosystem assets by market cap or movers
  async getTopCardanoAssets(limit: number = 20, sort: SortMode = 'market_cap'): Promise<TapToolsAsset[]> {
    try {
      // Placeholder endpoints – adjust to TapTools docs once available.
      // Example: /markets/cardano/top?limit=...&sort=...
      const data = await this.request('/markets/cardano/top', { limit, sort });
      const items = Array.isArray(data?.data) ? data.data : [];
      return items.map((i: any) => ({
        id: i.id || i.unit || i.policyId || i.symbol,
        policyId: i.policyId,
        unit: i.unit,
        name: i.name || i.symbol || 'Asset',
        symbol: i.symbol || i.ticker || '',
        image: i.image,
        price: typeof i.price === 'number' ? i.price : Number(i.price || 0),
        priceChange24h: typeof i.pricePctChg === 'number' ? i.pricePctChg : Number(i.pricePctChg || i.price_change_percentage_24h || 0),
        marketCap: typeof i.marketCap === 'number' ? i.marketCap : Number(i.marketCap || 0),
        volume24h: typeof i.volume24h === 'number' ? i.volume24h : Number(i.volume || 0),
      }));
    } catch (e) {
      // Return empty list on failure. Callers should fallback to CoinGeckoService if desired.
      return [];
    }
  }

  async getAssetDetails(unitOrPolicyId: string): Promise<TapToolsAsset | null> {
    try {
      const data = await this.request('/asset/details', { id: unitOrPolicyId });
      const i = data?.data;
      if (!i) return null;
      return {
        id: i.id || i.unit || i.policyId || i.symbol,
        policyId: i.policyId,
        unit: i.unit,
        name: i.name || i.symbol || 'Asset',
        symbol: i.symbol || i.ticker || '',
        image: i.image,
        price: typeof i.price === 'number' ? i.price : Number(i.price || 0),
        priceChange24h: typeof i.pricePctChg === 'number' ? i.pricePctChg : Number(i.pricePctChg || i.price_change_percentage_24h || 0),
        marketCap: typeof i.marketCap === 'number' ? i.marketCap : Number(i.marketCap || 0),
        volume24h: typeof i.volume24h === 'number' ? i.volume24h : Number(i.volume || 0),
      };
    } catch (e) {
      return null;
    }
  }
}

export default TapToolsService;

