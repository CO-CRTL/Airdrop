/**
 * Command Usage Service
 * Tracks command usage for autocomplete suggestions
 */

export interface CommandUsage {
  command: string;
  userId: string;
  chatId?: string;
  timestamp: Date;
  count: number;
}

class CommandUsageService {
  private static instance: CommandUsageService;
  private usageHistory: Map<string, CommandUsage[]> = new Map(); // userId -> CommandUsage[]
  private readonly MAX_HISTORY = 1000;

  private constructor() {}

  public static getInstance(): CommandUsageService {
    if (!CommandUsageService.instance) {
      CommandUsageService.instance = new CommandUsageService();
    }
    return CommandUsageService.instance;
  }

  /**
   * Track command usage
   */
  public trackCommand(userId: string, command: string, chatId?: string): void {
    const key = `${userId}_${chatId || 'global'}`;
    let history = this.usageHistory.get(key) || [];

    // Find existing usage for this command
    const existing = history.find(u => u.command === command);
    if (existing) {
      existing.count++;
      existing.timestamp = new Date();
    } else {
      history.push({
        command,
        userId,
        chatId,
        timestamp: new Date(),
        count: 1,
      });
    }

    // Sort by count (descending) and timestamp (recent first)
    history.sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    // Keep only top commands
    if (history.length > this.MAX_HISTORY) {
      history = history.slice(0, this.MAX_HISTORY);
    }

    this.usageHistory.set(key, history);
  }

  /**
   * Get top N most used commands for a user
   */
  public getTopCommands(userId: string, chatId?: string, limit: number = 3): string[] {
    const key = `${userId}_${chatId || 'global'}`;
    const history = this.usageHistory.get(key) || [];
    
    return history
      .slice(0, limit)
      .map(u => u.command);
  }

  /**
   * Get command usage stats
   */
  public getCommandStats(userId: string, command: string, chatId?: string): CommandUsage | null {
    const key = `${userId}_${chatId || 'global'}`;
    const history = this.usageHistory.get(key) || [];
    
    return history.find(u => u.command === command) || null;
  }

  /**
   * Clear usage history for a user
   */
  public clearHistory(userId: string, chatId?: string): void {
    const key = `${userId}_${chatId || 'global'}`;
    this.usageHistory.delete(key);
  }
}

export default CommandUsageService.getInstance();


