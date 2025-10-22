/**
 * Windows Highscore Service
 * Tracks each player's 24-hour windows chronologically
 * 
 * Features:
 * - Chronological window tracking (no gaps)
 * - Dropdown view of all windows
 * - Highscore system based on window earnings
 * - Player profile integration
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PlayerWindow {
  windowId: string;
  userId: string;
  windowNumber: number; // Chronological order (1, 2, 3, etc.)
  windowStart: Date;
  windowEnd: Date;
  pyEarned: number;
  airdropsReceived: number;
  queuePosition: number;
  isCompleted: boolean;
  createdAt: Date;
}

export interface WindowsHighscore {
  userId: string;
  totalWindows: number;
  totalPyEarned: number;
  totalAirdropsReceived: number;
  bestWindow: PlayerWindow | null;
  averagePyPerWindow: number;
  windows: PlayerWindow[];
  rank: number; // Global rank based on total PY earned
}

export interface GlobalHighscore {
  playerId: string;
  playerName: string;
  totalPyEarned: number;
  totalWindows: number;
  bestWindowPy: number;
  rank: number;
}

class WindowsHighscoreService {
  private static instance: WindowsHighscoreService;
  private readonly WINDOWS_KEY = 'player_windows';
  private readonly HIGHSCORES_KEY = 'windows_highscores';
  
  private constructor() {}

  public static getInstance(): WindowsHighscoreService {
    if (!WindowsHighscoreService.instance) {
      WindowsHighscoreService.instance = new WindowsHighscoreService();
    }
    return WindowsHighscoreService.instance;
  }

  /**
   * Start a new window for a player
   */
  public async startNewWindow(
    userId: string,
    windowStart: Date = new Date()
  ): Promise<{ success: boolean; windowId: string; windowNumber: number }> {
    try {
      const existingWindows = await this.getPlayerWindows(userId);
      const nextWindowNumber = existingWindows.length + 1;
      
      const windowEnd = new Date(windowStart.getTime() + 24 * 60 * 60 * 1000);
      const windowId = `window_${userId}_${nextWindowNumber}_${Date.now()}`;
      
      const newWindow: PlayerWindow = {
        windowId,
        userId,
        windowNumber: nextWindowNumber,
        windowStart,
        windowEnd,
        pyEarned: 0,
        airdropsReceived: 0,
        queuePosition: 0,
        isCompleted: false,
        createdAt: new Date()
      };

      existingWindows.push(newWindow);
      await this.savePlayerWindows(userId, existingWindows);
      
      // Update highscores
      await this.updateHighscores(userId);

      return {
        success: true,
        windowId,
        windowNumber: nextWindowNumber
      };
    } catch (error) {
      console.error('Error starting new window:', error);
      return {
        success: false,
        windowId: '',
        windowNumber: 0
      };
    }
  }

  /**
   * Update window with earnings
   */
  public async updateWindowEarnings(
    userId: string,
    windowId: string,
    pyEarned: number,
    airdropsReceived: number = 0
  ): Promise<{ success: boolean; message: string }> {
    try {
      const windows = await this.getPlayerWindows(userId);
      const window = windows.find(w => w.windowId === windowId);
      
      if (!window) {
        return { success: false, message: 'Window not found' };
      }

      window.pyEarned += pyEarned;
      window.airdropsReceived += airdropsReceived;
      
      await this.savePlayerWindows(userId, windows);
      await this.updateHighscores(userId);

      return {
        success: true,
        message: `Updated window ${window.windowNumber} with ${pyEarned} PY`
      };
    } catch (error) {
      console.error('Error updating window earnings:', error);
      return { success: false, message: 'Failed to update window earnings' };
    }
  }

  /**
   * Complete a window
   */
  public async completeWindow(
    userId: string,
    windowId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const windows = await this.getPlayerWindows(userId);
      const window = windows.find(w => w.windowId === windowId);
      
      if (!window) {
        return { success: false, message: 'Window not found' };
      }

      window.isCompleted = true;
      window.windowEnd = new Date();
      
      await this.savePlayerWindows(userId, windows);
      await this.updateHighscores(userId);

      return {
        success: true,
        message: `Completed window ${window.windowNumber}`
      };
    } catch (error) {
      console.error('Error completing window:', error);
      return { success: false, message: 'Failed to complete window' };
    }
  }

  /**
   * Get player's windows highscore
   */
  public async getPlayerHighscore(userId: string): Promise<WindowsHighscore> {
    try {
      const windows = await this.getPlayerWindows(userId);
      const totalPyEarned = windows.reduce((sum, w) => sum + w.pyEarned, 0);
      const totalAirdropsReceived = windows.reduce((sum, w) => sum + w.airdropsReceived, 0);
      const bestWindow = windows.reduce((best, current) => 
        current.pyEarned > best.pyEarned ? current : best, windows[0] || null
      );
      const averagePyPerWindow = windows.length > 0 ? totalPyEarned / windows.length : 0;

      // Get global rank
      const globalHighscores = await this.getGlobalHighscores();
      const playerRank = globalHighscores.findIndex(h => h.playerId === userId) + 1;

      return {
        userId,
        totalWindows: windows.length,
        totalPyEarned,
        totalAirdropsReceived,
        bestWindow,
        averagePyPerWindow,
        windows: windows.sort((a, b) => a.windowNumber - b.windowNumber), // Chronological order
        rank: playerRank
      };
    } catch (error) {
      console.error('Error getting player highscore:', error);
      return {
        userId,
        totalWindows: 0,
        totalPyEarned: 0,
        totalAirdropsReceived: 0,
        bestWindow: null,
        averagePyPerWindow: 0,
        windows: [],
        rank: 0
      };
    }
  }

  /**
   * Get global highscores
   */
  public async getGlobalHighscores(limit: number = 100): Promise<GlobalHighscore[]> {
    try {
      const stored = await AsyncStorage.getItem(this.HIGHSCORES_KEY);
      if (!stored) return [];

      const highscores = JSON.parse(stored);
      return highscores
        .sort((a: GlobalHighscore, b: GlobalHighscore) => b.totalPyEarned - a.totalPyEarned)
        .slice(0, limit)
        .map((h: GlobalHighscore, index: number) => ({
          ...h,
          rank: index + 1
        }));
    } catch (error) {
      console.error('Error getting global highscores:', error);
      return [];
    }
  }

  /**
   * Get player's windows for dropdown view
   */
  public async getPlayerWindows(userId: string): Promise<PlayerWindow[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.WINDOWS_KEY}_${userId}`);
      if (!stored) return [];

      const windows = JSON.parse(stored);
      return windows.map((window: any) => ({
        ...window,
        windowStart: new Date(window.windowStart),
        windowEnd: new Date(window.windowEnd),
        createdAt: new Date(window.createdAt)
      }));
    } catch (error) {
      console.error('Error getting player windows:', error);
      return [];
    }
  }

  /**
   * Get window by ID
   */
  public async getWindowById(userId: string, windowId: string): Promise<PlayerWindow | null> {
    try {
      const windows = await this.getPlayerWindows(userId);
      return windows.find(w => w.windowId === windowId) || null;
    } catch (error) {
      console.error('Error getting window by ID:', error);
      return null;
    }
  }

  /**
   * Get current active window
   */
  public async getCurrentWindow(userId: string): Promise<PlayerWindow | null> {
    try {
      const windows = await this.getPlayerWindows(userId);
      const now = new Date();
      
      return windows.find(w => 
        !w.isCompleted && 
        w.windowStart <= now && 
        w.windowEnd > now
      ) || null;
    } catch (error) {
      console.error('Error getting current window:', error);
      return null;
    }
  }

  /**
   * Get windows statistics
   */
  public async getWindowsStats(): Promise<{
    totalWindows: number;
    totalPlayers: number;
    averageWindowsPerPlayer: number;
    totalPyDistributed: number;
  }> {
    try {
      const globalHighscores = await this.getGlobalHighscores();
      const totalWindows = globalHighscores.reduce((sum, h) => sum + h.totalWindows, 0);
      const totalPyDistributed = globalHighscores.reduce((sum, h) => sum + h.totalPyEarned, 0);
      
      return {
        totalWindows,
        totalPlayers: globalHighscores.length,
        averageWindowsPerPlayer: globalHighscores.length > 0 ? totalWindows / globalHighscores.length : 0,
        totalPyDistributed
      };
    } catch (error) {
      console.error('Error getting windows stats:', error);
      return {
        totalWindows: 0,
        totalPlayers: 0,
        averageWindowsPerPlayer: 0,
        totalPyDistributed: 0
      };
    }
  }

  // Private helper methods
  private async savePlayerWindows(userId: string, windows: PlayerWindow[]): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.WINDOWS_KEY}_${userId}`, JSON.stringify(windows));
    } catch (error) {
      console.error('Error saving player windows:', error);
      throw error;
    }
  }

  private async updateHighscores(userId: string): Promise<void> {
    try {
      const playerHighscore = await this.getPlayerHighscore(userId);
      const globalHighscores = await this.getGlobalHighscores();
      
      // Update or add player to global highscores
      const existingIndex = globalHighscores.findIndex(h => h.playerId === userId);
      const playerEntry: GlobalHighscore = {
        playerId: userId,
        playerName: `Player ${userId}`, // Would be replaced with actual player name
        totalPyEarned: playerHighscore.totalPyEarned,
        totalWindows: playerHighscore.totalWindows,
        bestWindowPy: playerHighscore.bestWindow?.pyEarned || 0,
        rank: 0 // Will be calculated when sorted
      };

      if (existingIndex >= 0) {
        globalHighscores[existingIndex] = playerEntry;
      } else {
        globalHighscores.push(playerEntry);
      }

      // Sort by total PY earned
      globalHighscores.sort((a, b) => b.totalPyEarned - a.totalPyEarned);
      
      // Update ranks
      globalHighscores.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      await AsyncStorage.setItem(this.HIGHSCORES_KEY, JSON.stringify(globalHighscores));
    } catch (error) {
      console.error('Error updating highscores:', error);
    }
  }
}

export default WindowsHighscoreService;
