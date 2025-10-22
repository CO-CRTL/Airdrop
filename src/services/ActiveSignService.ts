/**
 * Active Sign Service
 * Handles PY distribution and queue management for the Fair Airdrop System
 * 
 * Key Features:
 * - Instant PY distribution to Cardano wallet
 * - No 24-hour burn (PY goes directly to wallet)
 * - Queue management integration
 * - Windows (local highscore) tracking
 * - Active sign verification
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import FairAirdropQueueService from './FairAirdropQueueService';
import WindowsHighscoreService from './WindowsHighscoreService';

export interface ActiveSignSession {
  userId: string;
  walletAddress: string;
  isConnected: boolean;
  isActive: boolean;
  pyEarned: number;
  queuePosition: number;
  windowsScore: number;
  lastActiveAt: Date;
  sessionExpiresAt: Date;
  currentWindowStart?: Date; // When current 24-hour window started
  currentWindowEarnings: number; // PY earned in current window
}

export interface PyDistribution {
  distributionId: string;
  userId: string;
  walletAddress: string;
  pyAmount: number;
  transactionHash: string;
  distributedAt: Date;
  queuePosition: number;
  windowsScore: number;
}

export interface ActiveSignStats {
  totalPyDistributed: number;
  totalActiveSigns: number;
  currentQueuePosition: number;
  isOnline: boolean;
  windowsScore: number;
  lastActiveAt: Date;
  sessionExpiresAt: Date;
}

class ActiveSignService {
  private static instance: ActiveSignService;
  private readonly SESSION_KEY = 'active_sign_session';
  private readonly DISTRIBUTIONS_KEY = 'py_distributions';
  private readonly STATS_KEY = 'active_sign_stats';
  
  // Economic constants
  private readonly PY_PER_ACTIVE_SIGN = 1; // 1 PY per Active sign
  private readonly SESSION_TIMEOUT_HOURS = 1; // 1 hour session timeout
  private readonly ACTIVE_SIGN_FEE = 0.17; // ADA fee for Active sign
  private readonly MIN_WINDOWS_SCORE = 0; // Minimum score to participate

  private constructor() {}

  public static getInstance(): ActiveSignService {
    if (!ActiveSignService.instance) {
      ActiveSignService.instance = new ActiveSignService();
    }
    return ActiveSignService.instance;
  }

  /**
   * Start Active sign session
   */
  public async startActiveSession(
    userId: string,
    walletAddress: string,
    windowsScore: number = 0
  ): Promise<{ success: boolean; session?: ActiveSignSession; error?: string }> {
    try {
      // Check if user meets minimum requirements
      if (windowsScore < this.MIN_WINDOWS_SCORE) {
        return {
          success: false,
          error: 'Minimum Windows score required to participate'
        };
      }

      // Create new session
      const session: ActiveSignSession = {
        userId,
        walletAddress,
        isConnected: false,
        isActive: false,
        pyEarned: 0,
        queuePosition: -1,
        windowsScore,
        lastActiveAt: new Date(),
        sessionExpiresAt: new Date(Date.now() + this.SESSION_TIMEOUT_HOURS * 60 * 60 * 1000),
        currentWindowStart: undefined,
        currentWindowEarnings: 0
      };

      // Save session
      await this.saveSession(session);

      return {
        success: true,
        session
      };
    } catch (error) {
      console.error('Error starting Active session:', error);
      return {
        success: false,
        error: 'Failed to start Active session'
      };
    }
  }

  /**
   * Connect wallet (free message signing)
   */
  public async connectWallet(
    userId: string,
    signature: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const session = await this.getSession(userId);
      if (!session) {
        return { success: false, message: 'No active session' };
      }

      if (new Date() > session.sessionExpiresAt) {
        return { success: false, message: 'Session expired' };
      }

      // Verify signature (basic validation)
      if (!signature || signature.length < 64) {
        return { success: false, message: 'Invalid signature' };
      }

      // Update session
      session.isConnected = true;
      session.lastActiveAt = new Date();
      await this.saveSession(session);

      return {
        success: true,
        message: 'Wallet connected successfully! You can now sign Active to earn PY and join the airdrop queue.'
      };
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return { success: false, message: 'Failed to connect wallet' };
    }
  }

  /**
   * Sign Active (paid transaction for PY + queue entry)
   */
  public async signActive(
    userId: string,
    secretSignature: string,
    tokensRequested: string[] = ['PY']
  ): Promise<{ success: boolean; pyEarned: number; queuePosition: number; message: string }> {
    try {
      const session = await this.getSession(userId);
      if (!session) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: 'No active session' };
      }

      if (!session.isConnected) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: 'Must connect wallet first' };
      }

      if (new Date() > session.sessionExpiresAt) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: 'Session expired' };
      }

      // Verify signature (basic validation)
      if (!secretSignature || secretSignature.length < 64) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: 'Invalid signature' };
      }

      // Check if we need to start a new 24-hour window
      const now = new Date();
      const shouldStartNewWindow = !session.currentWindowStart || 
        (now.getTime() - session.currentWindowStart.getTime()) >= 24 * 60 * 60 * 1000;

      if (shouldStartNewWindow) {
        // Start new 24-hour window
        session.currentWindowStart = now;
        session.currentWindowEarnings = 0;
        session.windowsScore += 1; // Increment Windows score (Active sign count)
        
        // Create new window in highscore system
        const windowsService = WindowsHighscoreService.getInstance();
        await windowsService.startNewWindow(userId, now);
      }

      // Distribute PY instantly to Cardano wallet
      const pyDistribution = await this.distributePy(
        userId,
        session.walletAddress,
        this.PY_PER_ACTIVE_SIGN,
        session.windowsScore
      );

      if (!pyDistribution.success) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: pyDistribution.error || 'Failed to distribute PY' };
      }

      // Add to airdrop queue (starts at FRONT)
      const queueService = FairAirdropQueueService.getInstance();
      const queueResult = await queueService.addToQueue(
        userId,
        session.walletAddress,
        tokensRequested,
        session.windowsScore
      );

      if (!queueResult.success) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: queueResult.message };
      }

      // Update session
      session.isActive = true;
      session.pyEarned += this.PY_PER_ACTIVE_SIGN;
      session.currentWindowEarnings += this.PY_PER_ACTIVE_SIGN;
      session.queuePosition = queueResult.queuePosition;
      session.lastActiveAt = now;
      await this.saveSession(session);

      // Update window earnings in highscore system
      const windowsService = WindowsHighscoreService.getInstance();
      const currentWindow = await windowsService.getCurrentWindow(userId);
      if (currentWindow) {
        await windowsService.updateWindowEarnings(
          userId,
          currentWindow.windowId,
          this.PY_PER_ACTIVE_SIGN,
          0 // No airdrops received yet
        );
      }

      // Update online status in queue
      await queueService.updateOnlineStatus(userId, true);

      return {
        success: true,
        pyEarned: this.PY_PER_ACTIVE_SIGN,
        queuePosition: queueResult.queuePosition,
        message: `Active signed! Earned ${this.PY_PER_ACTIVE_SIGN} PY (sent to ${session.walletAddress}) and added to airdrop queue at position ${queueResult.queuePosition}.`
      };
    } catch (error) {
      console.error('Error signing Active:', error);
      return { success: false, pyEarned: 0, queuePosition: -1, message: 'Failed to sign Active' };
    }
  }

  /**
   * Distribute PY to Cardano wallet
   */
  private async distributePy(
    userId: string,
    walletAddress: string,
    pyAmount: number,
    windowsScore: number
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      // Create PY distribution record
      const distribution: PyDistribution = {
        distributionId: `py_dist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        walletAddress,
        pyAmount,
        transactionHash: '', // Will be filled after Cardano transaction
        distributedAt: new Date(),
        queuePosition: -1, // Will be updated
        windowsScore
      };

      // Submit to Cardano (mock for now)
      const transactionHash = await this.submitPyToCardano(walletAddress, pyAmount);
      
      if (transactionHash) {
        distribution.transactionHash = transactionHash;
        await this.saveDistribution(distribution);
        
        return {
          success: true,
          transactionHash
        };
      } else {
        return {
          success: false,
          error: 'Failed to submit PY to Cardano'
        };
      }
    } catch (error) {
      console.error('Error distributing PY:', error);
      return {
        success: false,
        error: 'Failed to distribute PY'
      };
    }
  }

  /**
   * Get user's Active sign statistics
   */
  public async getActiveStats(userId: string): Promise<ActiveSignStats> {
    try {
      const session = await this.getSession(userId);
      const distributions = await this.getUserDistributions(userId);
      const queueService = FairAirdropQueueService.getInstance();
      const queuePosition = await queueService.getPlayerPosition(userId);

      return {
        totalPyDistributed: distributions.reduce((sum, dist) => sum + dist.pyAmount, 0),
        totalActiveSigns: distributions.length,
        currentQueuePosition: queuePosition.position,
        isOnline: queuePosition.isOnline,
        windowsScore: session?.windowsScore || 0,
        lastActiveAt: session?.lastActiveAt || new Date(0),
        sessionExpiresAt: session?.sessionExpiresAt || new Date(0)
      };
    } catch (error) {
      console.error('Error getting Active stats:', error);
      return {
        totalPyDistributed: 0,
        totalActiveSigns: 0,
        currentQueuePosition: -1,
        isOnline: false,
        windowsScore: 0,
        lastActiveAt: new Date(0),
        sessionExpiresAt: new Date(0)
      };
    }
  }

  /**
   * Get current window information
   */
  public async getCurrentWindowInfo(userId: string): Promise<{
    windowStart: Date;
    windowEarnings: number;
    timeRemaining: number; // in hours
    isActive: boolean;
  }> {
    try {
      const session = await this.getSession(userId);
      if (!session || !session.currentWindowStart) {
        return {
          windowStart: new Date(0),
          windowEarnings: 0,
          timeRemaining: 0,
          isActive: false
        };
      }

      const now = new Date();
      const windowEnd = new Date(session.currentWindowStart.getTime() + 24 * 60 * 60 * 1000);
      const timeRemaining = Math.max(0, (windowEnd.getTime() - now.getTime()) / (1000 * 60 * 60));

      return {
        windowStart: session.currentWindowStart,
        windowEarnings: session.currentWindowEarnings,
        timeRemaining,
        isActive: session.isActive
      };
    } catch (error) {
      console.error('Error getting current window info:', error);
      return {
        windowStart: new Date(0),
        windowEarnings: 0,
        timeRemaining: 0,
        isActive: false
      };
    }
  }

  /**
   * Get user's PY distributions
   */
  public async getUserDistributions(userId: string): Promise<PyDistribution[]> {
    try {
      const distributions = await this.getDistributions();
      return distributions.filter(dist => dist.userId === userId);
    } catch (error) {
      console.error('Error getting user distributions:', error);
      return [];
    }
  }

  /**
   * Update Windows score (display only - does not affect queue priority)
   * Windows score shows how many times player has signed Active
   */
  public async updateWindowsScore(
    userId: string,
    newScore: number
  ): Promise<{ success: boolean; message: string }> {
    try {
      const session = await this.getSession(userId);
      if (!session) {
        return { success: false, message: 'No active session' };
      }

      session.windowsScore = newScore;
      session.lastActiveAt = new Date();
      await this.saveSession(session);

      // Update queue entry with new score (for display only)
      const queueService = FairAirdropQueueService.getInstance();
      await queueService.updateOnlineStatus(userId, true);

      return {
        success: true,
        message: `Windows score updated to ${newScore} (display only)`
      };
    } catch (error) {
      console.error('Error updating Windows score:', error);
      return { success: false, message: 'Failed to update Windows score' };
    }
  }

  // Private helper methods
  private async getSession(userId: string): Promise<ActiveSignSession | null> {
    try {
      const stored = await AsyncStorage.getItem(`${this.SESSION_KEY}_${userId}`);
      if (!stored) return null;

      const session = JSON.parse(stored);
      return {
        ...session,
        lastActiveAt: new Date(session.lastActiveAt),
        sessionExpiresAt: new Date(session.sessionExpiresAt)
      };
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  private async saveSession(session: ActiveSignSession): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.SESSION_KEY}_${session.userId}`, JSON.stringify(session));
    } catch (error) {
      console.error('Error saving session:', error);
      throw error;
    }
  }

  private async getDistributions(): Promise<PyDistribution[]> {
    try {
      const stored = await AsyncStorage.getItem(this.DISTRIBUTIONS_KEY);
      if (!stored) return [];

      const distributions = JSON.parse(stored);
      return distributions.map((dist: any) => ({
        ...dist,
        distributedAt: new Date(dist.distributedAt)
      }));
    } catch (error) {
      console.error('Error getting distributions:', error);
      return [];
    }
  }

  private async saveDistribution(distribution: PyDistribution): Promise<void> {
    try {
      const distributions = await this.getDistributions();
      distributions.push(distribution);
      await AsyncStorage.setItem(this.DISTRIBUTIONS_KEY, JSON.stringify(distributions));
    } catch (error) {
      console.error('Error saving distribution:', error);
      throw error;
    }
  }

  private async submitPyToCardano(walletAddress: string, pyAmount: number): Promise<string | null> {
    // Mock submission to Cardano
    // In production, this would use Cardano libraries to send PY tokens
    const mockHash = `py_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('Submitting PY to Cardano:', {
      walletAddress,
      pyAmount,
      transactionHash: mockHash
    });

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return mockHash;
  }
}

export default ActiveSignService;
