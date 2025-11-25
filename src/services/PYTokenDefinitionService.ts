/**
 * PY Token Definition Service
 * 
 * PY = 1 play per day
 * 1 play per day = 1 PY token
 */

export interface PYTokenDefinition {
  playPerDay: number; // 1 play = 1 PY
  pyPerPlay: number; // Always 1
  definition: string;
}

class PYTokenDefinitionService {
  private static instance: PYTokenDefinitionService;
  private readonly PY_PER_PLAY = 1; // 1 play = 1 PY
  private readonly PLAYS_PER_DAY = 1; // 1 play per day

  private constructor() {}

  public static getInstance(): PYTokenDefinitionService {
    if (!PYTokenDefinitionService.instance) {
      PYTokenDefinitionService.instance = new PYTokenDefinitionService();
    }
    return PYTokenDefinitionService.instance;
  }

  /**
   * Get PY token definition
   */
  getPYDefinition(): PYTokenDefinition {
    return {
      playPerDay: this.PLAYS_PER_DAY,
      pyPerPlay: this.PY_PER_PLAY,
      definition: '1 play per day = 1 PY',
    };
  }

  /**
   * Calculate PY tokens from plays
   * @param plays Number of plays
   * @returns PY tokens (1 play = 1 PY)
   */
  calculatePYFromPlays(plays: number): number {
    return plays * this.PY_PER_PLAY;
  }

  /**
   * Calculate plays needed for PY tokens
   * @param pyTokens Desired PY tokens
   * @returns Number of plays needed
   */
  calculatePlaysForPY(pyTokens: number): number {
    return pyTokens / this.PY_PER_PLAY;
  }

  /**
   * Check if user has played today (for daily PY calculation)
   */
  async hasPlayedToday(userId: string): Promise<boolean> {
    try {
      // In production, this would check if user has played today
      // For now, return false as placeholder
      return false;
    } catch (error) {
      console.error('Error checking daily play:', error);
      return false;
    }
  }

  /**
   * Award PY for daily play
   * 1 play per day = 1 PY
   */
  async awardDailyPY(userId: string): Promise<{ success: boolean; pyAwarded: number }> {
    try {
      const hasPlayed = await this.hasPlayedToday(userId);
      
      if (hasPlayed) {
        // User already played today, award 1 PY
        return {
          success: true,
          pyAwarded: this.PY_PER_PLAY, // 1 PY
        };
      }

      // User hasn't played today yet
      return {
        success: false,
        pyAwarded: 0,
      };
    } catch (error) {
      console.error('Error awarding daily PY:', error);
      return {
        success: false,
        pyAwarded: 0,
      };
    }
  }
}

export default PYTokenDefinitionService;


