import TapToolsService from './TapToolsService';
import AirdropService from './AirdropService';
import DailyEarningsService from './DailyEarningsService';
import DispenserTokensService from './DispenserTokensService';

export type Timeframe = '1D' | '7D' | '1M' | 'ALL';
export type PortfolioFilterType = 'CO' | 'PY' | 'FUN';

export interface PortfolioOverviewData {
  adaPrice: number;
  totalAdaValue: number;
  pnlAda: number; // profit/loss for selected timeframe
  lifetimeInterestAda: number;
  totalPlay: number;
  timesClaimed: number;
}

export interface DailyEntry {
  dateUtc: string; // YYYY-MM-DD
  totalAda: number;
  items: Array<{
    id: string;
    label: string;
    adaAmount: number;
    by?: string;
    at: string; // ISO
  }>;
}

class PortfolioService {
  private static instance: PortfolioService;

  public static getInstance(): PortfolioService {
    if (!PortfolioService.instance) {
      PortfolioService.instance = new PortfolioService();
    }
    return PortfolioService.instance;
  }

  /**
   * Build overview data. For now, accepts balances from caller and enriches with price.
   */
  public async getOverview(params: {
    walletAdaBalance: number;
    lifetimeInterestAda?: number;
    totalPlay?: number;
    timesClaimed?: number;
    timeframe: Timeframe;
  }): Promise<PortfolioOverviewData> {
    const tap = TapToolsService.getInstance();
    const adaPrice = await tap.getAdaPrice();

    // Placeholder PnL logic until historical portfolio values are wired (TapTools history endpoint)
    // We show 0 PnL to avoid misleading users.
    const pnlAda = 0;

    return {
      adaPrice,
      totalAdaValue: params.walletAdaBalance,
      pnlAda,
      lifetimeInterestAda: params.lifetimeInterestAda ?? 0,
      totalPlay: params.totalPlay ?? 0,
      timesClaimed: params.timesClaimed ?? 0,
    };
  }

  /**
   * Build daily entries from airdrop claims and yesterday earnings for PLAY.
   */
  public async getDailyBreakdown(userId: string): Promise<DailyEntry[]> {
    const airdropSvc = AirdropService.getInstance();
    const earningsSvc = DailyEarningsService.getInstance();

    const [claims, yday] = await Promise.all([
      airdropSvc.getUserAirdropClaims(userId),
      earningsSvc.getYesterdayEarnings(),
    ]);

    const byDay: Record<string, DailyEntry> = {};

    // Airdrop claims
    for (const c of claims) {
      const dateUtc = new Date(c.claimedAt).toISOString().slice(0, 10);
      if (!byDay[dateUtc]) {
        byDay[dateUtc] = { dateUtc, totalAda: 0, items: [] };
      }
      byDay[dateUtc].items.push({
        id: c.id,
        label: 'Airdrop Claim',
        adaAmount: c.amount,
        at: new Date(c.claimedAt).toISOString(),
      });
      byDay[dateUtc].totalAda += c.amount;
    }

    // Yesterday PLAY earnings (optional)
    if (yday?.date) {
      const dateUtc = yday.date;
      if (!byDay[dateUtc]) {
        byDay[dateUtc] = { dateUtc, totalAda: 0, items: [] };
      }
      byDay[dateUtc].items.unshift({
        id: `play-${dateUtc}`,
        label: 'PLAY Mining',
        adaAmount: yday.adaValue,
        at: new Date().toISOString(),
      });
      byDay[dateUtc].totalAda += yday.adaValue;
    }

    const rows = Object.values(byDay).sort((a, b) => (a.dateUtc < b.dateUtc ? 1 : -1));
    return rows;
  }

  /**
   * Get wallet holdings as pie slices using TapTools
   */
  public async getWalletHoldingsSlices(address: string): Promise<Array<{ label: string; value: number }>> {
    if (!address) return [];
    const tap = TapToolsService.getInstance();
    const holdings = await tap.getPortfolioHoldings(address);
    // Map to ADA value; collapse very small values
    const slices = holdings
      .filter(h => h.adaValue > 0)
      .map(h => ({ label: h.symbol || 'ASSET', value: h.adaValue }));
    return slices;
  }

  /**
   * Get unclaimed assets total and slices using Claim builder
   */
  public async getUnclaimedSlices(userId: string, address: string): Promise<{ totalAda: number; slices: Array<{ label: string; value: number }> }> {
    if (!userId || !address) return { totalAda: 0, slices: [] };
    const svc = AirdropService.getInstance();
    const build = await svc.buildClaim(userId, address);
    const all = [...build.preselected, ...build.optional];
    const byToken: Record<string, number> = {};
    let total = 0;
    for (const a of all) {
      const ada = a.valueAda || 0;
      total += ada;
      const key = a.tokenName || 'Token';
      byToken[key] = (byToken[key] || 0) + ada;
    }
    const slices = Object.entries(byToken)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => ({ label: k, value: v }))
      .sort((a, b) => b.value - a.value);
    return { totalAda: total, slices };
  }

  /**
   * Filter a set of slices to only CO (dispenser) tokens the user earned/holds
   */
  public async filterToCOAssets(slices: Array<{ label: string; value: number }>): Promise<Array<{ label: string; value: number }>> {
    try {
      const disp = DispenserTokensService.getInstance ? DispenserTokensService.getInstance() : (DispenserTokensService as any);
      // Pull top tokens across a reasonable window to create a symbol allowlist
      const result = await disp.getTopDispenserTokens('1D');
      const allow = new Set((result.tokens || []).map((t: any) => (t.symbol || t.ticker || t.name)).filter(Boolean));
      return slices.filter(s => allow.has(s.label));
    } catch {
      // Fallback: return as-is if dispenser list not available
      return slices;
    }
  }

  /**
   * Filter portfolio tokens by type (CO/PY/FUN)
   */
  public filterTokensByType(tokens: Array<{ label: string; value: number }>, filterType: PortfolioFilterType): Array<{ label: string; value: number }> {
    return tokens.filter(token => {
      const symbol = token.label.toLowerCase();
      
      switch (filterType) {
        case 'CO':
          // Cardano Native Assets - all tokens held in wallet (excluding Py and snek.fun tokens)
          return !symbol.includes('py') && 
                 !symbol.includes('snek') && 
                 !symbol.includes('fun') &&
                 !symbol.includes('play');
        
        case 'PY':
          // Airdropped tokens - Py and other airdropped tokens
          return symbol.includes('py') || 
                 symbol.includes('play') ||
                 this.isAirdroppedToken(symbol);
        
        case 'FUN':
          // snek.fun tokens
          return symbol.includes('snek') || 
                 symbol.includes('fun') ||
                 this.isSnekFunToken(symbol);
        
        default:
          return true;
      }
    });
  }

  /**
   * Check if token is airdropped (earned via platform)
   */
  private isAirdroppedToken(symbol: string): boolean {
    const airdroppedTokens = ['py', 'play', 'reward', 'bonus', 'claim'];
    return airdroppedTokens.some(token => symbol.includes(token));
  }

  /**
   * Check if token is from snek.fun
   */
  private isSnekFunToken(symbol: string): boolean {
    const snekFunTokens = ['snek', 'fun', 'meme'];
    return snekFunTokens.some(token => symbol.includes(token));
  }

  /**
   * Get filtered wallet holdings by type
   */
  public async getFilteredWalletHoldings(address: string, filterType: PortfolioFilterType): Promise<Array<{ label: string; value: number }>> {
    const allHoldings = await this.getWalletHoldingsSlices(address);
    return this.filterTokensByType(allHoldings, filterType);
  }

  /**
   * Get filtered unclaimed assets by type
   */
  public async getFilteredUnclaimedAssets(userId: string, address: string, filterType: PortfolioFilterType): Promise<{ totalAda: number; slices: Array<{ label: string; value: number }> }> {
    const unclaimed = await this.getUnclaimedSlices(userId, address);
    const filteredSlices = this.filterTokensByType(unclaimed.slices, filterType);
    const filteredTotal = filteredSlices.reduce((sum, slice) => sum + slice.value, 0);
    
    return {
      totalAda: filteredTotal,
      slices: filteredSlices
    };
  }
}

export default PortfolioService.getInstance();


