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
import MultiChainWalletService from './MultiChainWalletService';
import FairAirdropQueueService from './FairAirdropQueueService';
import PlutsTxBuilder from './PlutsTxBuilder';
import WindowsHighscoreService from './WindowsHighscoreService';
import CustomQueueService from './CustomQueueService';

export interface ActiveSignSession {
  userId: string;
  cardanoAddress: string;
  ergoAddress: string;
  btcAddress: string;
  isConnected: boolean;
  isActive: boolean;
  secretPhrase: string;
  pyEarned: number;
  ergEarned: number; // ERGO rewards
  queuePosition: number;
  windowsScore: number;
  lastActiveAt: Date;
  sessionExpiresAt: Date;
  currentWindowStart?: Date; // When current 24-hour window started
  currentWindowEarnings: number; // PY earned in current window
  preferredChain: 'cardano' | 'ergo' | 'both';
}

export interface PyDistribution {
  distributionId: string;
  userId: string;
  cardanoAddress: string;
  ergoAddress: string;
  pyAmount: number;
  ergAmount: number; // ERGO rewards
  cardanoTxHash: string;
  ergoTxHash: string;
  distributedAt: Date;
  queuePosition: number;
  windowsScore: number;
}

export interface MultiChainDistribution {
  distributionId: string;
  userId: string;
  cardanoAddress: string;
  ergoAddress: string;
  pyAmount: number;
  ergAmount: number;
  cardanoTxHash?: string;
  ergoTxHash?: string;
  distributedAt: Date;
  queuePosition: number;
  windowsScore: number;
  preferredChain: 'cardano' | 'ergo' | 'both';
}

export interface ActiveSignStats {
  totalPyDistributed: number;
  totalErgDistributed: number; // ERGO rewards
  totalActiveSigns: number;
  currentQueuePosition: number;
  isOnline: boolean;
  windowsScore: number;
  lastActiveAt: Date;
  sessionExpiresAt: Date;
  preferredChain: 'cardano' | 'ergo' | 'both';
  multiChainAddresses: {
    cardano: string;
    ergo: string;
    btc: string;
  };
}

class ActiveSignService {
  private static instance: ActiveSignService;
  private readonly SESSION_KEY = 'active_sign_session';
  private readonly DISTRIBUTIONS_KEY = 'py_distributions';
  private readonly STATS_KEY = 'active_sign_stats';
  
  // Economic constants
  private readonly PY_PER_ACTIVE_SIGN = 1; // 1 PY per Active sign
  private readonly ERG_PER_ACTIVE_SIGN = 0.001; // 0.001 ERG per Active sign (800x cheaper!)
  private readonly SESSION_TIMEOUT_HOURS = 1; // 1 hour session timeout
  private readonly ACTIVE_SIGN_FEE = 0.17; // ADA fee for Active sign
  private readonly MIN_WINDOWS_SCORE = 0; // Minimum score to participate
  
  // Multi-chain support
  private readonly SUPPORTED_CHAINS = ['cardano', 'ergo', 'btc'];

  private constructor() {}

  public static getInstance(): ActiveSignService {
    if (!ActiveSignService.instance) {
      ActiveSignService.instance = new ActiveSignService();
    }
    return ActiveSignService.instance;
  }

  /**
   * Start Active sign session with multi-chain support
   */
  public async startActiveSession(
    userId: string,
    cardanoAddress: string,
    ergoAddress: string,
    btcAddress: string,
    windowsScore: number = 0,
    preferredChain: 'cardano' | 'ergo' | 'both' = 'both'
  ): Promise<{ success: boolean; session?: ActiveSignSession; error?: string }> {
    try {
      // Check if user meets minimum requirements
      if (windowsScore < this.MIN_WINDOWS_SCORE) {
        return {
          success: false,
          error: 'Minimum Windows score required to participate'
        };
      }

      // Generate secret phrase for Active sign
      const secretPhrase = this.generateSecretPhrase(userId, cardanoAddress);

      // Create new session with multi-chain support
      const session: ActiveSignSession = {
        userId,
        cardanoAddress,
        ergoAddress,
        btcAddress,
        isConnected: true,
        isActive: false,
        secretPhrase,
        pyEarned: 0,
        ergEarned: 0,
        queuePosition: -1,
        windowsScore,
        lastActiveAt: new Date(),
        sessionExpiresAt: new Date(Date.now() + this.SESSION_TIMEOUT_HOURS * 60 * 60 * 1000),
        currentWindowStart: undefined,
        currentWindowEarnings: 0,
        preferredChain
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

      // Distribute rewards on both chains simultaneously
      const multiChainDistribution = await this.distributeMultiChainRewards(
        userId,
        session.cardanoAddress,
        session.ergoAddress,
        session.windowsScore,
        tokensRequested
      );

      if (!multiChainDistribution.success) {
        return { 
          success: false, 
          pyEarned: 0, 
          ergEarned: 0,
          queuePosition: -1, 
          message: multiChainDistribution.error || 'Failed to distribute rewards',
          transactionHashes: {}
        };
      }

      // Add to airdrop queue (starts at FRONT) with multi-chain addresses
      // Check user's local main queue first, then global main queue, then default
      const customQueueService = CustomQueueService.getInstance();
      let queueResult: { success: boolean; queuePosition: number; message: string };

      // Check user's local main queue preference first
      const localMainQueue = customQueueService.getLocalMainQueue(userId);
      const effectiveMainQueue = localMainQueue || (customQueueService.isCustomQueueMain() ? customQueueService.getMainQueueId() : null);

      if (effectiveMainQueue) {
        // Use custom queue as main queue
        queueResult = await customQueueService.addToMainQueue(
          userId,
          session.cardanoAddress,
          session.ergoAddress,
          session.btcAddress,
          tokensRequested,
          session.windowsScore,
          session.preferredChain
        );
      } else {
        // Use default FairAirdropQueueService
        const queueService = FairAirdropQueueService.getInstance();
        queueResult = await queueService.addToQueue(
          userId,
          session.cardanoAddress,
          session.ergoAddress,
          session.btcAddress,
          tokensRequested,
          session.windowsScore,
          session.preferredChain
        );
      }

      if (!queueResult.success) {
        return { success: false, pyEarned: 0, queuePosition: -1, message: queueResult.message };
      }

      // Update session
      session.isActive = true;
      session.pyEarned += multiChainDistribution.pyAmount;
      session.ergEarned += multiChainDistribution.ergAmount;
      session.currentWindowEarnings += multiChainDistribution.pyAmount + multiChainDistribution.ergAmount;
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
          multiChainDistribution.pyAmount + multiChainDistribution.ergAmount,
          0 // No airdrops received yet
        );
      }

      // Update online status in queue
      if (customQueueService.isCustomQueueMain()) {
        await customQueueService.updateMainQueueOnlineStatus(userId, true);
      } else {
        const queueService = FairAirdropQueueService.getInstance();
        await queueService.updateOnlineStatus(userId, true);
      }

      return {
        success: true,
        pyEarned: multiChainDistribution.pyAmount,
        ergEarned: multiChainDistribution.ergAmount,
        queuePosition: queueResult.queuePosition,
        message: `Active signed! Earned ${multiChainDistribution.pyAmount} PY (Cardano) + ${multiChainDistribution.ergAmount} ERG (ERGO) and added to airdrop queue at position ${queueResult.queuePosition}.`,
        transactionHashes: {
          cardano: multiChainDistribution.cardanoTxHash,
          ergo: multiChainDistribution.ergoTxHash
        }
      };
    } catch (error) {
      console.error('Error signing Active:', error);
      return { success: false, pyEarned: 0, queuePosition: -1, message: 'Failed to sign Active' };
    }
  }

  /**
   * Sign Active with custom queue integration
   * Allows users to sign Active and include their custom queue entries
   */
  public async signActiveWithCustomQueue(
    userId: string,
    secretSignature: string,
    customQueueIds: string[],
    tokensRequested: string[] = ['PY']
  ): Promise<{
    success: boolean;
    pyEarned: number;
    queuePosition: number;
    customQueuesSigned: number;
    message: string;
  }> {
    try {
      // First, do the normal Active sign
      const activeSignResult = await this.signActive(userId, secretSignature, tokensRequested);
      
      if (!activeSignResult.success) {
        return {
          success: false,
          pyEarned: 0,
          queuePosition: -1,
          customQueuesSigned: 0,
          message: activeSignResult.message,
        };
      }

      // Then, sign custom queues to main queue
      const customQueueService = CustomQueueService.getInstance();
      let queuesSigned = 0;

      for (const queueId of customQueueIds) {
        const signResult = await customQueueService.signToMainQueue(queueId, userId);
        if (signResult.success) {
          queuesSigned++;
          
          // Get the custom queue entry to apply buffs/shares
          const entry = await customQueueService.getEntryForMainSign(queueId, userId);
          if (entry) {
            // Apply custom queue buffs to main queue position if needed
            // This could adjust the user's position based on their custom queue entry
            // For now, we just track that they're signed
          }
        }
      }

      return {
        success: true,
        pyEarned: activeSignResult.pyEarned,
        queuePosition: activeSignResult.queuePosition,
        customQueuesSigned: queuesSigned,
        message: `Active signed! Earned ${activeSignResult.pyEarned} PY and signed ${queuesSigned} custom queue(s) to main queue.`,
      };
    } catch (error) {
      console.error('Error signing Active with custom queue:', error);
      return {
        success: false,
        pyEarned: 0,
        queuePosition: -1,
        customQueuesSigned: 0,
        message: 'Failed to sign Active with custom queue',
      };
    }
  }

  /**
   * Distribute rewards on both Cardano and ERGO chains
   */
  private async distributeMultiChainRewards(
    userId: string,
    cardanoAddress: string,
    ergoAddress: string,
    windowsScore: number,
    tokensRequested: string[]
  ): Promise<{
    success: boolean;
    pyAmount: number;
    ergAmount: number;
    cardanoTxHash?: string;
    ergoTxHash?: string;
    error?: string;
  }> {
    try {
      const pyAmount = tokensRequested.includes('PY') ? this.PY_PER_ACTIVE_SIGN : 0;
      const ergAmount = tokensRequested.includes('ERG') ? this.ERG_PER_ACTIVE_SIGN : 0;

      // Use Plu-ts transaction builder for multi-chain distribution
      const txBuilder = PlutsTxBuilder.getInstance();
      
      const recipients = [{
        cardanoAddress,
        ergoAddress,
        amount: pyAmount + ergAmount // Total amount
      }];

      const result = await txBuilder.executeMultiChainAirdrop(recipients);

      if (result.success) {
        // Create multi-chain distribution record
        const distribution: MultiChainDistribution = {
          distributionId: `multi_dist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId,
          cardanoAddress,
          ergoAddress,
          pyAmount,
          ergAmount,
          cardanoTxHash: result.cardanoTxHash,
          ergoTxHash: result.ergoTxHash,
          distributedAt: new Date(),
          queuePosition: -1, // Will be updated
          windowsScore,
          preferredChain: 'both'
        };

        await this.saveMultiChainDistribution(distribution);

        return {
          success: true,
          pyAmount,
          ergAmount,
          cardanoTxHash: result.cardanoTxHash,
          ergoTxHash: result.ergoTxHash
        };
      } else {
        return {
          success: false,
          pyAmount: 0,
          ergAmount: 0,
          error: result.error || 'Failed to distribute multi-chain rewards'
        };
      }
    } catch (error) {
      console.error('Error distributing multi-chain rewards:', error);
      return {
        success: false,
        pyAmount: 0,
        ergAmount: 0,
        error: 'Failed to distribute multi-chain rewards'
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

  private async saveMultiChainDistribution(distribution: MultiChainDistribution): Promise<void> {
    try {
      const distributions = await this.getMultiChainDistributions();
      distributions.push(distribution);
      await AsyncStorage.setItem('multi_chain_distributions', JSON.stringify(distributions));
    } catch (error) {
      console.error('Error saving multi-chain distribution:', error);
      throw error;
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

  private async getMultiChainDistributions(): Promise<MultiChainDistribution[]> {
    try {
      const stored = await AsyncStorage.getItem('multi_chain_distributions');
      if (!stored) return [];

      const distributions = JSON.parse(stored);
      return distributions.map((dist: any) => ({
        ...dist,
        distributedAt: new Date(dist.distributedAt)
      }));
    } catch (error) {
      console.error('Error getting multi-chain distributions:', error);
      return [];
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
