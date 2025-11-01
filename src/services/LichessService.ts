export interface LichessProfile {
  id: string;
  username: string;
  title?: string;
  perfs?: any;
}

export interface LichessGame {
  id: string;
  createdAt: number;
  lastMoveAt: number;
  speed: string;
  perf: string;
  rated: boolean;
  status: string;
  white: { user?: { name: string } };
  black: { user?: { name: string } };
}

class LichessService {
  private static instance: LichessService;

  private readonly API_BASE = 'https://lichess.org';

  private constructor() {}

  public static getInstance(): LichessService {
    if (!LichessService.instance) {
      LichessService.instance = new LichessService();
    }
    return LichessService.instance;
  }

  /**
   * OAuth login using PKCE (handled by app/server). This placeholder returns an access token string.
   */
  public async loginWithOAuthPKCE(): Promise<{ success: boolean; accessToken?: string; error?: string }> {
    try {
      // Implement your OAuth flow externally; store token securely
      return { success: true, accessToken: '' };
    } catch (e) {
      return { success: false, error: 'Failed to login to Lichess' };
    }
  }

  public async getProfile(accessToken: string): Promise<LichessProfile | null> {
    try {
      const res = await fetch(`${this.API_BASE}/api/account`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  public async createChallenge(accessToken: string, opponent: string, timeLimitMin = 5, incrementSec = 0): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const form = new URLSearchParams();
      form.set('rated', 'false');
      form.set('clock.limit', String(timeLimitMin * 60));
      form.set('clock.increment', String(incrementSec));
      const res = await fetch(`${this.API_BASE}/api/challenge/${encodeURIComponent(opponent)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
      const data = await res.json();
      return { success: true, url: data?.url };
    } catch (e) {
      return { success: false, error: 'Challenge failed' };
    }
  }

  public async getRecentGames(accessToken: string, max = 10): Promise<LichessGame[]> {
    try {
      const res = await fetch(`${this.API_BASE}/api/games/user/me?max=${max}&clocks=false&evals=false&opening=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) return [];
      // The API can return NDJSON/PGN; here we assume JSON via format param if enabled on server proxy
      try {
        return await res.json();
      } catch {
        return [];
      }
    } catch (e) {
      return [];
    }
  }

  public async streamGameEvents(accessToken: string, gameId: string, onEvent: (evt: any) => void): Promise<void> {
    // In a real implementation, use EventSource or fetch stream for NDJSON
    console.log('Streaming events for game', gameId);
  }
}

export default LichessService;




