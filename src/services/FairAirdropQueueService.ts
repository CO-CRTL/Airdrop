/**
 * Fair Airdrop Queue Service
 * Manages the back-to-front queue system for fair airdrop distribution
 * 
 * Key Features:
 * - Back-to-front distribution (newest players get airdrops first)
 * - 24-hour online status tracking
 * - Queue position management
 * - Multi-token support
 * - Windows (local highscore) integration
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface QueueEntry {
  userId: string;
  walletAddress: string;
  lastActive: Date;
  isOnline: boolean;
  priority: number; // For fair ordering
  tokensRequested: string[]; // Which tokens they want
  queuePosition: number;
  windowsScore: number; // Local player highscore
  joinedAt: Date;
}

export interface QueueStatus {
  totalPlayers: number;
  onlinePlayers: number;
  queueLength: number;
  nextAirdropPosition: number;
  isProcessing: boolean;
  lastProcessedAt?: Date;
}

export interface AirdropBatch {
  batchId: string;
  recipients: QueueEntry[];
  tokens: Array<{
    policyId: string;
    assetName: string;
    quantity: number;
  }>;
  maxRecipients: number;
  estimatedFee: number;
  donatorAddress: string;
  createdAt: Date;
}

class FairAirdropQueueService {
  private static instance: FairAirdropQueueService;
  private readonly QUEUE_KEY = 'fair_airdrop_queue';
  private readonly STATUS_KEY = 'queue_status';
  private readonly BATCH_KEY = 'airdrop_batches';
  
  // Queue constants
  private readonly ONLINE_TIMEOUT_HOURS = 24; // 24 hours to stay online
  private readonly MAX_QUEUE_SIZE = 10000; // Maximum queue size
  private readonly BATCH_SIZES = {
    simple: 1500, // Simple outputs (just address + amount)
    complex: 500,  // Complex outputs (with metadata, datums)
    mixed: 1000    // Mixed complexity
  };

  private constructor() {}

  public static getInstance(): FairAirdropQueueService {
    if (!FairAirdropQueueService.instance) {
      FairAirdropQueueService.instance = new FairAirdropQueueService();
    }
    return FairAirdropQueueService.instance;
  }

  /**
   * Add player to queue (FRONT of queue when they become Active)
   * Players start at the front when they sign Active, back gets filled
   */
  public async addToQueue(
    userId: string,
    walletAddress: string,
    tokensRequested: string[],
    windowsScore: number = 0
  ): Promise<{ success: boolean; queuePosition: number; message: string }> {
    try {
      const queue = await this.getQueue();
      const status = await this.getQueueStatus();

      // Check if user already in queue
      const existingEntry = queue.find(entry => entry.userId === userId);
      if (existingEntry) {
        return {
          success: false,
          queuePosition: existingEntry.queuePosition,
          message: 'Already in queue'
        };
      }

      // Check queue size limit
      if (queue.length >= this.MAX_QUEUE_SIZE) {
        return {
          success: false,
          queuePosition: -1,
          message: 'Queue is full'
        };
      }

      // Create new queue entry at FRONT of queue
      const newEntry: QueueEntry = {
        userId,
        walletAddress,
        lastActive: new Date(),
        isOnline: true,
        priority: 0, // Windows score doesn't affect priority
        tokensRequested,
        queuePosition: 0, // Start at FRONT
        windowsScore,
        joinedAt: new Date()
      };

      // Shift existing entries back to make room at front
      queue.forEach(entry => entry.queuePosition += 1);
      queue.unshift(newEntry); // Add to front
      
      await this.saveQueue(queue);

      // Update status
      status.totalPlayers = queue.length;
      status.onlinePlayers = queue.filter(entry => entry.isOnline).length;
      status.queueLength = queue.length;
      await this.saveQueueStatus(status);

      return {
        success: true,
        queuePosition: newEntry.queuePosition,
        message: `Added to queue at FRONT position ${newEntry.queuePosition}`
      };
    } catch (error) {
      console.error('Error adding to queue:', error);
      return {
        success: false,
        queuePosition: -1,
        message: 'Failed to add to queue'
      };
    }
  }

  /**
   * Update player's online status (Active sign)
   */
  public async updateOnlineStatus(
    userId: string,
    isOnline: boolean = true
  ): Promise<{ success: boolean; message: string }> {
    try {
      const queue = await this.getQueue();
      const entry = queue.find(e => e.userId === userId);
      
      if (!entry) {
        return { success: false, message: 'Not in queue' };
      }

      entry.isOnline = isOnline;
      entry.lastActive = new Date();
      
      await this.saveQueue(queue);
      await this.updateQueueStatus();

      return {
        success: true,
        message: isOnline ? 'Marked as online' : 'Marked as offline'
      };
    } catch (error) {
      console.error('Error updating online status:', error);
      return { success: false, message: 'Failed to update status' };
    }
  }

  /**
   * Get next batch of recipients for airdrop (back-to-front)
   * Airdrops go to people at the BACK of the queue first, then work forward
   * If queue is full, it wraps around to the back again
   */
  public async getNextRecipients(
    maxRecipients: number,
    tokenTypes: string[]
  ): Promise<{ recipients: QueueEntry[]; batchId: string }> {
    try {
      const queue = await this.getQueue();
      const status = await this.getQueueStatus();

      // Filter online players who want the specified tokens
      const eligiblePlayers = queue.filter(entry => 
        entry.isOnline && 
        this.isPlayerOnline(entry) &&
        entry.tokensRequested.some(token => tokenTypes.includes(token))
      );

      // Sort by queue position (back-to-front: highest position numbers first)
      eligiblePlayers.sort((a, b) => b.queuePosition - a.queuePosition);

      // Get next batch starting from the back
      const recipients = eligiblePlayers.slice(0, maxRecipients);
      const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Mark as processing
      status.isProcessing = true;
      status.lastProcessedAt = new Date();
      await this.saveQueueStatus(status);

      return { recipients, batchId };
    } catch (error) {
      console.error('Error getting next recipients:', error);
      return { recipients: [], batchId: '' };
    }
  }

  /**
   * Mark batch as processed
   */
  public async markBatchProcessed(
    batchId: string,
    recipients: QueueEntry[],
    transactionHash: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const status = await this.getQueueStatus();
      status.isProcessing = false;
      status.nextAirdropPosition += recipients.length;
      await this.saveQueueStatus(status);

      // Record batch
      const batch: AirdropBatch = {
        batchId,
        recipients,
        tokens: [], // Will be filled by airdrop service
        maxRecipients: recipients.length,
        estimatedFee: 0, // Will be calculated
        donatorAddress: '', // Will be set by donator
        createdAt: new Date()
      };

      await this.saveBatch(batch);

      return {
        success: true,
        message: `Batch ${batchId} processed successfully`
      };
    } catch (error) {
      console.error('Error marking batch processed:', error);
      return { success: false, message: 'Failed to mark batch processed' };
    }
  }

  /**
   * Get queue status
   */
  public async getQueueStatus(): Promise<QueueStatus> {
    try {
      const stored = await AsyncStorage.getItem(this.STATUS_KEY);
      if (stored) {
        const status = JSON.parse(stored);
        status.lastProcessedAt = status.lastProcessedAt ? new Date(status.lastProcessedAt) : undefined;
        return status;
      }

      // Initialize default status
      const defaultStatus: QueueStatus = {
        totalPlayers: 0,
        onlinePlayers: 0,
        queueLength: 0,
        nextAirdropPosition: 0,
        isProcessing: false
      };

      await this.saveQueueStatus(defaultStatus);
      return defaultStatus;
    } catch (error) {
      console.error('Error getting queue status:', error);
      return {
        totalPlayers: 0,
        onlinePlayers: 0,
        queueLength: 0,
        nextAirdropPosition: 0,
        isProcessing: false
      };
    }
  }

  /**
   * Get player's queue position
   */
  public async getPlayerPosition(userId: string): Promise<{
    position: number;
    totalPlayers: number;
    isOnline: boolean;
    lastActive: Date;
  }> {
    try {
      const queue = await this.getQueue();
      const entry = queue.find(e => e.userId === userId);
      
      if (!entry) {
        return {
          position: -1,
          totalPlayers: queue.length,
          isOnline: false,
          lastActive: new Date(0)
        };
      }

      return {
        position: entry.queuePosition,
        totalPlayers: queue.length,
        isOnline: entry.isOnline && this.isPlayerOnline(entry),
        lastActive: entry.lastActive
      };
    } catch (error) {
      console.error('Error getting player position:', error);
      return {
        position: -1,
        totalPlayers: 0,
        isOnline: false,
        lastActive: new Date(0)
      };
    }
  }

  /**
   * Clean up offline players (remove after 24+ hours offline)
   */
  public async cleanupOfflinePlayers(): Promise<{ removed: number; message: string }> {
    try {
      const queue = await this.getQueue();
      const now = new Date();
      const timeoutMs = this.ONLINE_TIMEOUT_HOURS * 60 * 60 * 1000;

      const initialLength = queue.length;
      const filteredQueue = queue.filter(entry => {
        const timeSinceLastActive = now.getTime() - entry.lastActive.getTime();
        return timeSinceLastActive < timeoutMs;
      });

      const removed = initialLength - filteredQueue.length;
      
      if (removed > 0) {
        // Recalculate queue positions
        filteredQueue.forEach((entry, index) => {
          entry.queuePosition = index;
        });
        
        await this.saveQueue(filteredQueue);
        await this.updateQueueStatus();
      }

      return {
        removed,
        message: `Removed ${removed} offline players`
      };
    } catch (error) {
      console.error('Error cleaning up offline players:', error);
      return { removed: 0, message: 'Failed to cleanup offline players' };
    }
  }

  // Private helper methods
  private async getQueue(): Promise<QueueEntry[]> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_KEY);
      if (!stored) return [];

      const queue = JSON.parse(stored);
      return queue.map((entry: any) => ({
        ...entry,
        lastActive: new Date(entry.lastActive),
        joinedAt: new Date(entry.joinedAt)
      }));
    } catch (error) {
      console.error('Error getting queue:', error);
      return [];
    }
  }

  private async saveQueue(queue: QueueEntry[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error saving queue:', error);
      throw error;
    }
  }

  private async saveQueueStatus(status: QueueStatus): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STATUS_KEY, JSON.stringify(status));
    } catch (error) {
      console.error('Error saving queue status:', error);
      throw error;
    }
  }

  private async saveBatch(batch: AirdropBatch): Promise<void> {
    try {
      const batches = await this.getBatches();
      batches.push(batch);
      await AsyncStorage.setItem(this.BATCH_KEY, JSON.stringify(batches));
    } catch (error) {
      console.error('Error saving batch:', error);
      throw error;
    }
  }

  private async getBatches(): Promise<AirdropBatch[]> {
    try {
      const stored = await AsyncStorage.getItem(this.BATCH_KEY);
      if (!stored) return [];

      const batches = JSON.parse(stored);
      return batches.map((batch: any) => ({
        ...batch,
        createdAt: new Date(batch.createdAt)
      }));
    } catch (error) {
      console.error('Error getting batches:', error);
      return [];
    }
  }

  private async updateQueueStatus(): Promise<void> {
    try {
      const queue = await this.getQueue();
      const status = await this.getQueueStatus();
      
      status.totalPlayers = queue.length;
      status.onlinePlayers = queue.filter(entry => 
        entry.isOnline && this.isPlayerOnline(entry)
      ).length;
      status.queueLength = queue.length;
      
      await this.saveQueueStatus(status);
    } catch (error) {
      console.error('Error updating queue status:', error);
    }
  }

  private isPlayerOnline(entry: QueueEntry): boolean {
    const now = new Date();
    const timeSinceLastActive = now.getTime() - entry.lastActive.getTime();
    const timeoutMs = this.ONLINE_TIMEOUT_HOURS * 60 * 60 * 1000;
    return timeSinceLastActive < timeoutMs;
  }

  // Windows score is for display only - does not affect queue priority
}

export default FairAirdropQueueService;
