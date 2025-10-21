import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

interface Season {
  id: string;
  startsAt: Date;
  endsAt: Date;
}

const client = generateClient<Schema>();

export default class SeasonService {
  private static instance: SeasonService;
  private readonly SEASON_LENGTH_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
  private readonly BURN_WALLET = '$snekburn';

  static getInstance(): SeasonService {
    if (!SeasonService.instance) SeasonService.instance = new SeasonService();
    return SeasonService.instance;
  }

  /**
   * Get current season; create one aligned to 30d windows if missing.
   */
  async getCurrentSeason(): Promise<Season> {
    const now = new Date();
    // Attempt to read from backend model if exists; fallback to deterministic window
    try {
      const { data } = await client.models.Season?.list?.({
        filter: { startsAt: { le: now.toISOString() }, endsAt: { ge: now.toISOString() } },
        limit: 1,
      } as any);
      if (data && data.length > 0) {
        const s = data[0] as any;
        return { id: s.id, startsAt: new Date(s.startsAt), endsAt: new Date(s.endsAt) };
      }
    } catch {}

    // Deterministic rolling 30-day season based on epoch
    const epoch0 = new Date('2024-01-01T00:00:00Z').getTime();
    const nowMs = now.getTime();
    const offset = Math.floor((nowMs - epoch0) / this.SEASON_LENGTH_MS) * this.SEASON_LENGTH_MS;
    const startsAt = new Date(epoch0 + offset);
    const endsAt = new Date(startsAt.getTime() + this.SEASON_LENGTH_MS);
    return { id: `season_${Math.floor((nowMs - epoch0) / this.SEASON_LENGTH_MS)}`, startsAt, endsAt };
  }

  /**
   * Get next season
   */
  async getNextSeason(): Promise<Season> {
    const current = await this.getCurrentSeason();
    const startsAt = new Date(current.endsAt.getTime());
    const endsAt = new Date(startsAt.getTime() + this.SEASON_LENGTH_MS);
    return { id: `season_${parseInt(current.id.split('_')[1] || '0', 10) + 1}`, startsAt, endsAt };
  }

  /**
   * Hook: burn PY instantly on-chain at season end for trophy points
   * This should be called by a scheduler; integrates with on-chain burn.
   */
  async burnSeasonPYForUser(userId: string, amountPy: number): Promise<{ ok: boolean; burnedPy: number }>{
    try {
      // Instant on-chain PY burn transaction
      // TODO: Replace with actual on-chain burn call
      console.log(`[SeasonService] Instantly burning PY on-chain for user ${userId}: ${amountPy}`);
      
      // Simulate instant on-chain burn
      const burnTx = await this.executeOnChainBurn(userId, amountPy);
      return { ok: burnTx.success, burnedPy: burnTx.success ? amountPy : 0 };
    } catch (e) {
      console.error('Instant on-chain PY burn failed', e);
      return { ok: false, burnedPy: 0 };
    }
  }

  /**
   * Execute instant on-chain PY burn transaction
   */
  private async executeOnChainBurn(userId: string, amountPy: number): Promise<{ success: boolean; txHash?: string }> {
    try {
      // TODO: Implement actual on-chain burn transaction
      // This would call your smart contract's burn/burnTo function
      console.log(`[SeasonService] Executing on-chain burn: ${amountPy} PY for ${userId} -> ${this.BURN_WALLET}`);
      
      // Mock successful transaction
      return { success: true, txHash: `0x${Math.random().toString(16).substr(2, 64)}` };
    } catch (error) {
      console.error('On-chain burn transaction failed:', error);
      return { success: false };
    }
  }
}


