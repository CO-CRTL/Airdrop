import TapToolsService from './TapToolsService';
import AirdropService from './AirdropService';

export interface LeaderboardEntry {
  id: string;
  addressOrUser: string;
  value: number;
}

class LeaderboardService {
  private static instance: LeaderboardService;
  public static getInstance(): LeaderboardService {
    if (!LeaderboardService.instance) LeaderboardService.instance = new LeaderboardService();
    return LeaderboardService.instance;
  }

  /**
   * On-chain holders leaderboard for a token unit
   */
  async getHolders(unit: string, limit = 100): Promise<LeaderboardEntry[]> {
    const tap = TapToolsService;
    const holders = await tap.getAssetHolders(unit, limit);
    return holders.map((h) => ({ id: h.address, addressOrUser: h.address, value: h.balance }));
  }

  /**
   * Players (virtual holders): users with unclaimed allocations for this token.
   * We approximate by scanning claim build lists and summing by user. In production,
   * we'd query a model keyed by token to avoid N scans.
   */
  async getPlayersForToken(userId: string, address: string, unit: string): Promise<LeaderboardEntry[]> {
    // Build unclaimed for the current user only for now; expand later
    const svc = AirdropService.getInstance();
    const build = await svc.buildClaim(userId, address);
    const all = [...build.preselected, ...build.optional];
    const entries: LeaderboardEntry[] = [];
    for (const a of all) {
      if (a.unit === unit) {
        entries.push({ id: userId, addressOrUser: userId, value: a.valueAda || 0 });
      }
    }
    return entries.sort((a, b) => b.value - a.value);
  }
}

export default LeaderboardService.getInstance();


