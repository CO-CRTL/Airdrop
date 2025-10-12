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

  /**
   * Portfolio holdings for a Cardano address
   * Docs: https://openapi.taptools.io/ (portfolio/holdings)
   */
  async getPortfolioHoldings(address: string): Promise<Array<{ unit: string; symbol: string; name?: string; quantity: number; adaValue: number }>> {
    const res = await this.request<any>(`/v1/portfolio/${address}/holdings`);
    const items = Array.isArray(res?.holdings) ? res.holdings : [];
    return items.map((h: any) => ({
      unit: h.unit || h.asset || '',
      symbol: h.ticker || h.symbol || 'TOKEN',
      name: h.name,
      quantity: Number(h.quantity || 0),
      adaValue: Number(h.ada_value || h.adaValue || 0),
    }));
  }

  /**
   * Portfolio history for P/L calculations
   */
  async getPortfolioHistory(address: string, timeframe: '1D'|'7D'|'1M'|'ALL'): Promise<Array<{ ts: number; adaValue: number }>> {
    const tfMap: Record<string, string> = { '1D': '1d', '7D': '7d', '1M': '30d', 'ALL': 'all' };
    const res = await this.request<any>(`/v1/portfolio/${address}/history?range=${tfMap[timeframe]}`);
    const points = Array.isArray(res?.points) ? res.points : [];
    return points.map((p: any) => ({ ts: Number(p.ts || p.time || 0), adaValue: Number(p.ada_value || p.adaValue || 0) }));
  }

  /**
   * Address transactions (summarized ADA in/out)
   */
  async getAddressTransactions(address: string, limit = 50): Promise<Array<{ id: string; type: 'in'|'out'|'claim'; adaAmount: number; timestamp: string }>> {
    const res = await this.request<any>(`/v1/address/${address}/transactions?limit=${limit}`);
    const rows = Array.isArray(res?.transactions) ? res.transactions : [];
    return rows.map((t: any) => ({
      id: t.tx_hash || t.id,
      type: (t.type === 'in' || t.direction === 'in') ? 'in' : (t.type === 'claim' ? 'claim' : 'out'),
      adaAmount: Number(t.ada_amount || t.adaAmount || 0),
      timestamp: t.timestamp || t.time || new Date().toISOString(),
    }));
  }

  /**
   * Holders list for an asset unit (policyId.assetNameHex)
   */
  async getAssetHolders(unit: string, limit = 100): Promise<Array<{ address: string; balance: number }>> {
    const res = await this.request<any>(`/v1/assets/${unit}/holders?limit=${limit}`);
    const rows = Array.isArray(res?.holders) ? res.holders : [];
    return rows.map((h: any) => ({ address: h.address, balance: Number(h.balance || h.quantity || 0) }));
  }

  /**
   * Snek.fun tokens feed (FUN category)
   * Placeholder path; align with TapTools OpenAPI once confirmed.
   */
  async getSnekFunTokens(range: '1D'|'7D'|'1M'|'ALL' = '1D'): Promise<Array<{ id: string; symbol: string; name?: string; priceAda?: number; changePct?: number }>> {
    const tfMap: Record<string, string> = { '1D': '1d', '7D': '7d', '1M': '30d', 'ALL': 'all' };
    const res = await this.request<any>(`/v1/snekfun/tokens?range=${tfMap[range]}`);
    const rows = Array.isArray(res?.tokens) ? res.tokens : [];
    return rows.map((t: any) => ({
      id: t.asset || t.id || t.unit,
      symbol: t.ticker || t.symbol,
      name: t.name,
      priceAda: Number(t.price_ada || t.priceAda || 0),
      changePct: Number(t.change_pct || t.changePct || 0),
    }));
  }

  /**
   * Get SNEK token price in USD
   */
  async getSnekPrice(): Promise<number> {
    try {
      const data = await this.request<any>('/v1/market/price/snek');
      return Number(data.price_usd || data.price || 0);
    } catch (error) {
      console.error('Error fetching SNEK price from TapTools:', error);
      // Fallback price
      return 0.00085;
    }
  }

  /**
   * Get SNEK token data including price, market cap, volume
   */
  async getSnekData(): Promise<{
    price: number;
    priceChange24h: number;
    marketCap: number;
    volume24h: number;
    lastUpdated: string;
  }> {
    try {
      const data = await this.request<any>('/v1/market/asset/snek');
      return {
        price: Number(data.price_usd || data.price || 0),
        priceChange24h: Number(data.price_change_24h || data.change_24h || 0),
        marketCap: Number(data.market_cap || data.marketCap || 0),
        volume24h: Number(data.volume_24h || data.volume || 0),
        lastUpdated: data.last_updated || new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching SNEK data from TapTools:', error);
      // Fallback data
      return {
        price: 0.00085,
        priceChange24h: 0,
        marketCap: 120000000, // $120M
        volume24h: 1000000,
        lastUpdated: new Date().toISOString(),
      };
    }
  }
}

export default TaptoolsService.getInstance();

