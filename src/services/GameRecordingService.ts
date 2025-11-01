export interface GameSessionRecordMeta {
  userId: string;
  gameTitle: string;
  startedAt: string;
  endedAt?: string;
  provider?: string; // twitch | discord | lichess | steam | custom
  notes?: string;
}

class GameRecordingService {
  private static instance: GameRecordingService;
  private readonly DEFAULT_EXTENSION = '.cd';

  private constructor() {}

  public static getInstance(): GameRecordingService {
    if (!GameRecordingService.instance) {
      GameRecordingService.instance = new GameRecordingService();
    }
    return GameRecordingService.instance;
  }

  /**
   * Save session record to drive using UnifiedCloudService. Default format is .cd
   */
  public async saveSessionToDrive(
    meta: GameSessionRecordMeta,
    data: any,
    fileName?: string
  ): Promise<{ success: boolean; fileUrl?: string; error?: string }> {
    try {
      const UnifiedCloudService = (require('./UnifiedCloudService').default);
      const cloud = UnifiedCloudService.getInstance();

      const payload = {
        meta,
        data,
        version: 1,
        createdAt: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const safeName = (fileName && fileName.trim().length > 0 ? fileName : `${meta.gameTitle}_${meta.startedAt}`)
        .replace(/[^a-zA-Z0-9_-]+/g, '_');
      const finalName = safeName.endsWith(this.DEFAULT_EXTENSION) ? safeName : `${safeName}${this.DEFAULT_EXTENSION}`;

      const result = await cloud.uploadFile(blob as any, finalName, { visibility: 'private' });
      return { success: true, fileUrl: result?.url || '' };
    } catch (e) {
      console.error('Failed to save session to drive', e);
      return { success: false, error: 'Drive save failed' };
    }
  }
}

export default GameRecordingService;




