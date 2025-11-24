/**
 * Live Queue Service
 * Real-time queue tracking with position visibility and wallet address hover details
 * 
 * Features:
 * - Real-time queue updates
 * - Position highlighting for current user
 * - Wallet address details for hover tooltips
 * - Secret sign gate for active window viewing
 * - Compact and full queue views
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import FairAirdropQueueService from './FairAirdropQueueService';
import ActiveSignService from './ActiveSignService';

export interface LiveQueueEntry {
  userId: string;
  cardanoAddress: string;
  ergoAddress: string;
  btcAddress: string;
  walletShort: string; // First 6 chars for display
  walletFull: string; // Full address for hover
  userName?: string; // User's display name
  handle?: string; // User's $handle
  airdropAmount?: number; // Amount airdropped in last 24h
  position: number;
  isOnline: boolean;
  joinedAt: Date;
  isCurrentUser: boolean;
  windowsScore: number;
  preferredChain: 'cardano' | 'ergo' | 'both';
}

export interface LiveQueueData {
  entries: LiveQueueEntry[];
  totalPlayers: number;
  onlinePlayers: number;
  userPosition: number;
  isUserInQueue: boolean;
  lastUpdated: Date;
}

class LiveQueueService {
  private static instance: LiveQueueService;
  private readonly QUEUE_KEY = 'live_queue_data';
  private readonly SECRET_SIGN_KEY = 'secret_sign_verified';
  
  // Refresh intervals
  private readonly REFRESH_INTERVAL_MS = 5000; // 5 seconds
  private lastRefreshTime: Date = new Date();
  
  private constructor() {}

  public static getInstance(): LiveQueueService {
    if (!LiveQueueService.instance) {
      LiveQueueService.instance = new LiveQueueService();
    }
    return LiveQueueService.instance;
  }

  /**
   * Check if user has verified secret sign to view active window
   */
  public async checkSecretSignVerified(userId: string): Promise<boolean> {
    try {
      const stored = await AsyncStorage.getItem(`${this.SECRET_SIGN_KEY}_${userId}`);
      return stored === 'true';
    } catch (error) {
      console.error('Error checking secret sign:', error);
      return false;
    }
  }

  /**
   * Mark secret sign as verified for current user
   */
  public async markSecretSignVerified(userId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.SECRET_SIGN_KEY}_${userId}`, 'true');
    } catch (error) {
      console.error('Error marking secret sign as verified:', error);
    }
  }

  /**
   * Get live queue data for display
   */
  public async getLiveQueue(currentUserId?: string): Promise<LiveQueueData> {
    try {
      const queueService = FairAirdropQueueService.getInstance();
      const queue = await queueService.getQueue();
      
      // Convert to live queue entries
      const entries: LiveQueueEntry[] = queue.map(entry => {
        const isCurrentUser = entry.userId === currentUserId;
        const walletAddress = entry.preferredChain === 'ergo' ? entry.ergoAddress : entry.cardanoAddress;
        
        return {
          userId: entry.userId,
          cardanoAddress: entry.cardanoAddress,
          ergoAddress: entry.ergoAddress,
          btcAddress: entry.btcAddress,
          walletShort: `${walletAddress.substring(0, 6)}...${walletAddress.substring(walletAddress.length - 4)}`,
          walletFull: walletAddress,
          position: entry.queuePosition,
          isOnline: entry.isOnline,
          joinedAt: entry.joinedAt,
          isCurrentUser,
          windowsScore: entry.windowsScore,
          preferredChain: entry.preferredChain
        };
      });

      // Find user position
      const userEntry = entries.find(e => e.isCurrentUser);
      const userPosition = userEntry ? userEntry.position : -1;

      return {
        entries,
        totalPlayers: queue.length,
        onlinePlayers: queue.filter(e => e.isOnline).length,
        userPosition,
        isUserInQueue: userPosition !== -1,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Error getting live queue:', error);
      return {
        entries: [],
        totalPlayers: 0,
        onlinePlayers: 0,
        userPosition: -1,
        isUserInQueue: false,
        lastUpdated: new Date()
      };
    }
  }

  /**
   * Get compact queue summary (for Wallet screen)
   */
  public async getCompactQueue(currentUserId?: string): Promise<{
    totalPlayers: number;
    userPosition: number;
    onlinePlayers: number;
    isInQueue: boolean;
    queueEntries: Array<{
      position: number;
      walletShort: string;
      isYou: boolean;
    }>;
  }> {
    try {
      const liveData = await this.getLiveQueue(currentUserId);
      
      // Get top 5 and user position entries
      const topEntries = liveData.entries.slice(0, 5);
      const userEntry = liveData.entries.find(e => e.isCurrentUser);
      
      const compactEntries = topEntries.map(e => ({
        position: e.position,
        walletShort: e.walletShort,
        isYou: false
      }));

      // Add user entry if not in top 5
      if (userEntry && userEntry.position > 5) {
        compactEntries.push({
          position: userEntry.position,
          walletShort: userEntry.walletShort,
          isYou: true
        });
      } else if (userEntry && userEntry.position <= 5) {
        // Mark as "You" in existing entry
        const found = compactEntries.find(e => e.position === userEntry.position);
        if (found) found.isYou = true;
      }

      return {
        totalPlayers: liveData.totalPlayers,
        userPosition: liveData.userPosition,
        onlinePlayers: liveData.onlinePlayers,
        isInQueue: liveData.isUserInQueue,
        queueEntries: compactEntries.sort((a, b) => a.position - b.position)
      };
    } catch (error) {
      console.error('Error getting compact queue:', error);
      return {
        totalPlayers: 0,
        userPosition: -1,
        onlinePlayers: 0,
        isInQueue: false,
        queueEntries: []
      };
    }
  }

  /**
   * Verify secret sign by checking if user has signed Active recently
   */
  public async verifySecretSign(userId: string): Promise<{
    verified: boolean;
    message: string;
  }> {
    try {
      const activeService = ActiveSignService.getInstance();
      const stats = await activeService.getActiveStats(userId);
      
      if (!stats || !stats.isOnline) {
        return {
          verified: false,
          message: 'You must sign Active to view the live queue'
        };
      }

      // Check if session is recent (within last hour)
      const now = new Date();
      const timeSinceLastActive = now.getTime() - stats.lastActiveAt.getTime();
      const maxTime = 60 * 60 * 1000; // 1 hour

      if (timeSinceLastActive > maxTime) {
        return {
          verified: false,
          message: 'Your Active sign has expired. Please sign Active again.'
        };
      }

      // Mark as verified
      await this.markSecretSignVerified(userId);

      return {
        verified: true,
        message: 'Secret sign verified. You can now view the active window.'
      };
    } catch (error) {
      console.error('Error verifying secret sign:', error);
      return {
        verified: false,
        message: 'Failed to verify secret sign'
      };
    }
  }

  /**
   * Check if queue data needs refresh
   */
  public needsRefresh(): boolean {
    const now = new Date();
    const timeSinceLastRefresh = now.getTime() - this.lastRefreshTime.getTime();
    return timeSinceLastRefresh > this.REFRESH_INTERVAL_MS;
  }

  /**
   * Mark queue as refreshed
   */
  public markRefreshed(): void {
    this.lastRefreshTime = new Date();
  }

  /**
   * Get full wallet address details for hover tooltip
   */
  public async getWalletDetails(userId: string): Promise<{
    cardano: string;
    ergo: string;
    btc: string;
    preferredChain: 'cardano' | 'ergo' | 'both';
    position: number;
    isOnline: boolean;
    joinedAt: Date;
  } | null> {
    try {
      const queueService = FairAirdropQueueService.getInstance();
      const queue = await queueService.getQueue();
      const entry = queue.find(e => e.userId === userId);
      
      if (!entry) return null;

      return {
        cardano: entry.cardanoAddress,
        ergo: entry.ergoAddress,
        btc: entry.btcAddress,
        preferredChain: entry.preferredChain,
        position: entry.queuePosition,
        isOnline: entry.isOnline,
        joinedAt: entry.joinedAt
      };
    } catch (error) {
      console.error('Error getting wallet details:', error);
      return null;
    }
  }
}

export default LiveQueueService;
