/**
 * Enhanced Fair Airdrop Queue Service - Multi-Chain Support
 * Manages the back-to-front queue system for fair airdrop distribution
 * 
 * Key Features:
 * - Multi-chain support (Cardano + ERGO)
 * - Back-to-front distribution (newest players get airdrops first)
 * - 7-on-7 snapshot rewards
 * - 24-hour online status tracking
 * - Queue position management
 * - Multi-token support
 * - Windows (local highscore) integration
 * - Optimal chain selection for cost efficiency
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import MultiChainWalletService from './MultiChainWalletService';
import PlutsTxBuilder from './PlutsTxBuilder';

export interface MultiChainQueueEntry {
  userId: string;
  cardanoAddress: string;
  ergoAddress: string;
  btcAddress: string; // Wallet support only
  lastActive: Date;
  isOnline: boolean;
  priority: number; // For fair ordering
  tokensRequested: string[]; // Which tokens they want
  queuePosition: number;
  windowsScore: number; // Local player highscore
  joinedAt: Date;
  preferredChain: 'cardano' | 'ergo' | 'both';
  snapshotEligible: boolean; // For 7-on-7 snapshots
}

export interface QueueStatus {
  totalPlayers: number;
  onlinePlayers: number;
  queueLength: number;
  nextAirdropPosition: number;
  isProcessing: boolean;
  lastProcessedAt?: Date;
  lastSnapshotAt?: Date;
  snapshotCount: number;
}

export interface MultiChainAirdropBatch {
  batchId: string;
  recipients: MultiChainQueueEntry[];
  tokens: Array<{
    policyId: string;
    assetName: string;
    quantity: number;
  }>;
  maxRecipients: number;
  estimatedFee: number;
  donatorAddress: string;
  createdAt: Date;
  chainDistribution: {
    cardano: { recipients: number; amount: number };
    ergo: { recipients: number; amount: number };
  };
}

export interface QueueSnapshot {
  snapshotId: string;
  timestamp: Date;
  totalPlayers: number;
  onlinePlayers: number;
  eligiblePlayers: number;
  distributionChains: {
    cardano: { recipients: number; totalAmount: number };
    ergo: { recipients: number; totalAmount: number };
  };
  batchSizes: {
    cardano: number;
    ergo: number;
  };
  totalCost: number;
  costSavings: number; // Savings from using ERGO
}

class FairAirdropQueueService {
  private static instance: FairAirdropQueueService;
  private readonly QUEUE_KEY = 'fair_airdrop_queue';
  private readonly STATUS_KEY = 'queue_status';
  private readonly BATCH_KEY = 'airdrop_batches';
  private readonly SNAPSHOT_KEY = 'queue_snapshots';
  
  // Queue constants
  private readonly ONLINE_TIMEOUT_HOURS = 24; // 24 hours to stay online
  private readonly MAX_QUEUE_SIZE = 10000; // Maximum queue size
  private readonly SNAPSHOT_INTERVAL = 7; // 7-on-7 snapshots
  private readonly SNAPSHOT_THRESHOLD = 7; // Minimum players for snapshot
  
  // Multi-chain batch sizes
  private readonly BATCH_SIZES = {
    cardano: 1500, // Cardano simple outputs
    ergo: 2000,    // ERGO can handle more outputs
    btc: 1000      // BTC UTXO limit (wallet only)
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
    cardanoAddress: string,
    ergoAddress: string,
    btcAddress: string,
    tokensRequested: string[],
    windowsScore: number = 0,
    preferredChain: 'cardano' | 'ergo' | 'both' = 'both'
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
      const newEntry: MultiChainQueueEntry = {
        userId,
        cardanoAddress,
        ergoAddress,
        btcAddress,
        lastActive: new Date(),
        isOnline: true,
        priority: 0, // Windows score doesn't affect priority
        tokensRequested,
        queuePosition: 0, // Start at FRONT
        windowsScore,
        joinedAt: new Date(),
        preferredChain,
        snapshotEligible: true // Eligible for 7-on-7 snapshots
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

      // Record join time in QueueTimerService
      const queueTimerService = await import('./QueueTimerService').then(m => m.default.getInstance());
      await queueTimerService.recordJoinTime(
        'main_queue_default',
        'Main Queue',
        cardanoAddress,
        true, // This is main queue
        false // Not allocated
      );

      return {
        success: true,
        queuePosition: newEntry.queuePosition,
        message: `Added to queue at FRONT position ${newEntry.queuePosition} with multi-chain support`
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
   * Take queue snapshot for 7-on-7 rewards
   */
  async takeQueueSnapshot(): Promise<{
    success: boolean;
    snapshot?: QueueSnapshot;
    message: string;
  }> {
    try {
      const queue = await this.getQueue();
      const onlinePlayers = queue.filter(entry => 
        entry.isOnline && this.isPlayerOnline(entry) && entry.snapshotEligible
      );

      // Check if we have enough players for snapshot
      if (onlinePlayers.length < this.SNAPSHOT_THRESHOLD) {
        return {
          success: false,
          message: `Need ${this.SNAPSHOT_THRESHOLD} online players for snapshot, have ${onlinePlayers.length}`
        };
      }

      // Create snapshot
      const snapshot: QueueSnapshot = {
        snapshotId: `snapshot_${Date.now()}`,
        timestamp: new Date(),
        totalPlayers: queue.length,
        onlinePlayers: onlinePlayers.length,
        eligiblePlayers: onlinePlayers.length,
        distributionChains: {
          cardano: { recipients: 0, totalAmount: 0 },
          ergo: { recipients: 0, totalAmount: 0 }
        },
        batchSizes: {
          cardano: this.BATCH_SIZES.cardano,
          ergo: this.BATCH_SIZES.ergo
        },
        totalCost: 0,
        costSavings: 0
      };

      // Determine optimal distribution strategy (dynamic caps)
      const strategy = await this.calculateOptimalDistribution(onlinePlayers.length);
      
      // Process snapshot rewards
      await this.processSnapshotRewards(snapshot, onlinePlayers, strategy);

      // Update status
      const status = await this.getQueueStatus();
      status.lastSnapshotAt = new Date();
      status.snapshotCount += 1;
      await this.saveQueueStatus(status);

      // Save snapshot
      await this.saveSnapshot(snapshot);

      return {
        success: true,
        snapshot,
        message: `Snapshot taken: ${onlinePlayers.length} players rewarded across ${strategy.chains.length} chains`
      };
    } catch (error) {
      console.error('Error taking queue snapshot:', error);
      return { success: false, message: 'Failed to take queue snapshot' };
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
  ): Promise<{ recipients: MultiChainQueueEntry[]; batchId: string }> {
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
    recipients: MultiChainQueueEntry[],
    transactionHashes: { cardano?: string; ergo?: string },
    chainDistribution?: {
      cardano?: { recipients: number; amount: number };
      ergo?: { recipients: number; amount: number };
    }
  ): Promise<{ success: boolean; message: string }> {
    try {
      const status = await this.getQueueStatus();
      status.isProcessing = false;
      // Allow cycling through queue multiple times - wrap around instead of stopping
      const currentQueueLength = (await this.getQueue()).length;
      status.nextAirdropPosition = (status.nextAirdropPosition + recipients.length) % Math.max(1, currentQueueLength);
      await this.saveQueueStatus(status);

      // Calculate unique wallets and holders
      const uniqueWallets = new Set(recipients.map(r => r.userId)).size;
      const uniqueCardanoWallets = new Set(
        recipients.filter(r => r.preferredChain === 'cardano' || r.preferredChain === 'both')
          .map(r => r.cardanoAddress)
      ).size;
      const uniqueErgoWallets = new Set(
        recipients.filter(r => r.preferredChain === 'ergo' || r.preferredChain === 'both')
          .map(r => r.ergoAddress)
      ).size;

      // Record batch
      const batch: MultiChainAirdropBatch = {
        batchId,
        recipients,
        tokens: [], // Will be filled by airdrop service
        maxRecipients: recipients.length,
        estimatedFee: 0, // Will be calculated
        donatorAddress: '', // Will be set by donator
        createdAt: new Date(),
        chainDistribution: chainDistribution || {
          cardano: { recipients: uniqueCardanoWallets, amount: 0 },
          ergo: { recipients: uniqueErgoWallets, amount: 0 }
        }
      };

      await this.saveBatch(batch);

      return {
        success: true,
        message: `Multi-chain batch ${batchId} processed successfully`
      };
    } catch (error) {
      console.error('Error marking batch processed:', error);
      return { success: false, message: 'Failed to mark batch processed' };
    }
  }

  /**
   * Calculate optimal distribution strategy across chains
   */
  private async calculateOptimalDistribution(playerCount: number): Promise<{
    chains: Array<{
      chain: string;
      recipients: number;
      batchSize: number;
      estimatedCost: number;
    }>;
    totalCost: number;
    costSavings: number;
  }> {
    const multiChainService = MultiChainWalletService.getInstance();
    const chains = ['ergo', 'cardano']; // Prioritize ERGO for cost efficiency
    
    const distribution: any[] = [];
    let remainingPlayers = playerCount;
    let totalCost = 0;
    let cardanoCost = 0;

    for (const chain of chains) {
      if (remainingPlayers <= 0) break;
      
      const capabilities = await multiChainService.getDynamicChainCapabilities(chain as any);
      if (!capabilities) continue;
      
      const recipients = Math.min(remainingPlayers, capabilities.maxBatchSize);
      
      distribution.push({
        chain,
        recipients,
        batchSize: recipients,
        estimatedCost: capabilities.costPerRecipient * recipients
      });
      
      totalCost += capabilities.costPerRecipient * recipients;
      if (chain === 'cardano') cardanoCost = capabilities.costPerRecipient * recipients;
      remainingPlayers -= recipients;
    }

    // Calculate cost savings from using ERGO instead of Cardano only
    const cardanoOnlyCost = playerCount * 0.17; // Cardano cost for all players
    const costSavings = cardanoOnlyCost - totalCost;

    return { chains: distribution, totalCost, costSavings };
  }

  /**
   * Process snapshot rewards across multiple chains
   */
  private async processSnapshotRewards(
    snapshot: QueueSnapshot,
    players: MultiChainQueueEntry[],
    strategy: any
  ): Promise<void> {
    let playerIndex = 0;

    for (const chainDistribution of strategy.chains) {
      const chainPlayers = players.slice(playerIndex, playerIndex + chainDistribution.recipients);
      
      // Process rewards for this chain
      await this.processChainRewards(chainDistribution.chain, chainPlayers, snapshot);
      
      playerIndex += chainDistribution.recipients;
    }

    // Update snapshot with final costs
    snapshot.totalCost = strategy.totalCost;
    snapshot.costSavings = strategy.costSavings;
  }

  /**
   * Process rewards for a specific chain
   */
  private async processChainRewards(
    chain: string,
    players: MultiChainQueueEntry[],
    snapshot: QueueSnapshot
  ): Promise<void> {
    try {
      const txBuilder = PlutsTxBuilder.getInstance();
      const amountPerPlayer = 0.001; // 0.001 tokens per player

      if (chain === 'ergo') {
        // Process ERGO rewards (cheapest option)
        const recipients = players.map(p => ({
          cardanoAddress: p.cardanoAddress,
          ergoAddress: p.ergoAddress,
          amount: amountPerPlayer
        }));

        const result = await txBuilder.executeMultiChainAirdrop(recipients);
        
        if (result.success && result.ergoTxHash) {
          snapshot.distributionChains.ergo = {
            recipients: players.length,
            totalAmount: players.length * amountPerPlayer
          };
          
          console.log(`ERGO rewards sent: ${players.length} players, tx: ${result.ergoTxHash}`);
        }
      } else if (chain === 'cardano') {
        // Process Cardano rewards (premium option)
        const recipients = players.map(p => ({
          cardanoAddress: p.cardanoAddress,
          ergoAddress: p.ergoAddress,
          amount: amountPerPlayer
        }));

        const result = await txBuilder.executeMultiChainAirdrop(recipients);
        
        if (result.success && result.cardanoTxHash) {
          snapshot.distributionChains.cardano = {
            recipients: players.length,
            totalAmount: players.length * amountPerPlayer
          };
          
          console.log(`Cardano rewards sent: ${players.length} players, tx: ${result.cardanoTxHash}`);
        }
      }
    } catch (error) {
      console.error(`Error processing ${chain} rewards:`, error);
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
        status.lastSnapshotAt = status.lastSnapshotAt ? new Date(status.lastSnapshotAt) : undefined;
        return status;
      }

      // Initialize default status
      const defaultStatus: QueueStatus = {
        totalPlayers: 0,
        onlinePlayers: 0,
        queueLength: 0,
        nextAirdropPosition: 0,
        isProcessing: false,
        snapshotCount: 0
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
        isProcessing: false,
        snapshotCount: 0
      };
    }
  }

  /**
   * Get player's queue position for a specific chain
   */
  public async getPlayerPositionByChain(
    userId: string,
    chain: 'cardano' | 'ergo' | 'both' | 'all'
  ): Promise<{
    position: number;
    totalPlayers: number;
    chainPosition?: number; // Position in chain-specific queue
    chainTotalPlayers?: number; // Total players in chain-specific queue
    isOnline: boolean;
    lastActive: Date;
    multiChainAddresses: {
      cardano: string;
      ergo: string;
      btc: string;
    };
  }> {
    try {
      const queue = await this.getQueue();
      const entry = queue.find(e => e.userId === userId);
      
      if (!entry) {
        // Get chain-specific totals
        let chainTotal = 0;
        if (chain === 'cardano') {
          chainTotal = queue.filter(e => e.preferredChain === 'cardano' || e.preferredChain === 'both').length;
        } else if (chain === 'ergo') {
          chainTotal = queue.filter(e => e.preferredChain === 'ergo' || e.preferredChain === 'both').length;
        }

        return {
          position: -1,
          totalPlayers: queue.length,
          chainPosition: -1,
          chainTotalPlayers: chainTotal,
          isOnline: false,
          lastActive: new Date(),
          multiChainAddresses: {
            cardano: '',
            ergo: '',
            btc: ''
          }
        };
      }

      // Get chain-specific position
      let chainPosition = -1;
      let chainTotalPlayers = 0;
      
      if (chain === 'cardano' || chain === 'all') {
        const cardanoQueue = queue.filter(e => 
          e.preferredChain === 'cardano' || e.preferredChain === 'both'
        ).sort((a, b) => a.queuePosition - b.queuePosition);
        chainTotalPlayers = cardanoQueue.length;
        const cardanoIndex = cardanoQueue.findIndex(e => e.userId === userId);
        if (cardanoIndex !== -1) {
          chainPosition = cardanoIndex + 1;
        }
      }
      
      if (chain === 'ergo' || chain === 'all') {
        const ergoQueue = queue.filter(e => 
          e.preferredChain === 'ergo' || e.preferredChain === 'both'
        ).sort((a, b) => a.queuePosition - b.queuePosition);
        chainTotalPlayers = ergoQueue.length;
        const ergoIndex = ergoQueue.findIndex(e => e.userId === userId);
        if (ergoIndex !== -1 && chainPosition === -1) {
          chainPosition = ergoIndex + 1;
        }
      }

      return {
        position: entry.queuePosition,
        totalPlayers: queue.length,
        chainPosition,
        chainTotalPlayers,
        isOnline: entry.isOnline,
        lastActive: entry.lastActive,
        multiChainAddresses: {
          cardano: entry.cardanoAddress,
          ergo: entry.ergoAddress,
          btc: entry.btcAddress
        }
      };
    } catch (error) {
      console.error('Error getting player position by chain:', error);
      return {
        position: -1,
        totalPlayers: 0,
        chainPosition: -1,
        chainTotalPlayers: 0,
        isOnline: false,
        lastActive: new Date(),
        multiChainAddresses: {
          cardano: '',
          ergo: '',
          btc: ''
        }
      };
    }
  }

  /**
   * Get player's queue position (original method - kept for compatibility)
   */
  public async getPlayerPosition(userId: string): Promise<{
    position: number;
    totalPlayers: number;
    isOnline: boolean;
    lastActive: Date;
    multiChainAddresses: {
      cardano: string;
      ergo: string;
      btc: string;
    };
  }> {
    try {
      const queue = await this.getQueue();
      const entry = queue.find(e => e.userId === userId);
      
      if (!entry) {
        return {
          position: -1,
          totalPlayers: queue.length,
          isOnline: false,
          lastActive: new Date(),
          multiChainAddresses: {
            cardano: '',
            ergo: '',
            btc: ''
          }
        };
      }

      return {
        position: entry.queuePosition,
        totalPlayers: queue.length,
        isOnline: entry.isOnline,
        lastActive: entry.lastActive,
        multiChainAddresses: {
          cardano: entry.cardanoAddress,
          ergo: entry.ergoAddress,
          btc: entry.btcAddress
        }
      };
    } catch (error) {
      console.error('Error getting player position:', error);
      return {
        position: -1,
        totalPlayers: 0,
        isOnline: false,
        lastActive: new Date(),
        multiChainAddresses: {
          cardano: '',
          ergo: '',
          btc: ''
        }
      };
    }
  }

  /**
   * Get recent snapshots
   */
  public async getRecentSnapshots(limit: number = 10): Promise<QueueSnapshot[]> {
    try {
      const stored = await AsyncStorage.getItem(this.SNAPSHOT_KEY);
      if (!stored) return [];

      const snapshots = JSON.parse(stored);
      return snapshots
        .sort((a: QueueSnapshot, b: QueueSnapshot) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )
        .slice(0, limit)
        .map((snapshot: any) => ({
          ...snapshot,
          timestamp: new Date(snapshot.timestamp)
        }));
    } catch (error) {
      console.error('Error getting recent snapshots:', error);
      return [];
    }
  }

  /**
   * Get cost comparison for all chains
   */
  public getCostComparison(recipientCount: number): Array<{
    chain: string;
    name: string;
    totalCost: number;
    costPerRecipient: number;
    batches: number;
    isViable: boolean;
    savings: number;
  }> {
    const multiChainService = MultiChainWalletService.getInstance();
    const comparison = multiChainService.getCostComparison(recipientCount);
    
    return comparison.map(item => ({
      ...item,
      savings: item.chain === 'ergo' ? 
        (comparison.find(c => c.chain === 'cardano')?.totalCost || 0) - item.totalCost : 0
    }));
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
  private async getQueue(): Promise<MultiChainQueueEntry[]> {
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

  private async saveQueue(queue: MultiChainQueueEntry[]): Promise<void> {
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

  private async saveBatch(batch: MultiChainAirdropBatch): Promise<void> {
    try {
      const batches = await this.getBatches();
      batches.push(batch);
      await AsyncStorage.setItem(this.BATCH_KEY, JSON.stringify(batches));
    } catch (error) {
      console.error('Error saving batch:', error);
      throw error;
    }
  }

  private async saveSnapshot(snapshot: QueueSnapshot): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.SNAPSHOT_KEY);
      const snapshots = stored ? JSON.parse(stored) : [];
      snapshots.push(snapshot);
      await AsyncStorage.setItem(this.SNAPSHOT_KEY, JSON.stringify(snapshots));
    } catch (error) {
      console.error('Error saving snapshot:', error);
    }
  }

  private async getBatches(): Promise<MultiChainAirdropBatch[]> {
    try {
      const stored = await AsyncStorage.getItem(this.BATCH_KEY);
      if (!stored) return [];

      const batches = JSON.parse(stored);
      return batches.map((batch: any) => ({
        ...batch,
        createdAt: new Date(batch.createdAt),
        recipients: batch.recipients.map((recipient: any) => ({
          ...recipient,
          lastActive: new Date(recipient.lastActive),
          joinedAt: new Date(recipient.joinedAt)
        }))
      }));
    } catch (error) {
      console.error('Error getting batches:', error);
      return [];
    }
  }

  /**
   * Get recent airdrop batches (public method)
   */
  public async getRecentBatches(limit: number = 10): Promise<MultiChainAirdropBatch[]> {
    try {
      const batches = await this.getBatches();
      return batches
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting recent batches:', error);
      return [];
    }
  }

  /**
   * Get airdrop progress in queue (how far a batch reached)
   */
  public async getAirdropQueueProgress(batchId: string): Promise<{
    startPosition: number;
    endPosition: number;
    totalRecipients: number;
    maxQueuePosition: number;
  } | null> {
    try {
      const batches = await this.getBatches();
      const batch = batches.find(b => b.batchId === batchId);
      
      if (!batch || batch.recipients.length === 0) {
        return null;
      }

      const positions = batch.recipients.map(r => r.queuePosition);
      const maxQueuePosition = Math.max(...positions);
      const minQueuePosition = Math.min(...positions);

      return {
        startPosition: minQueuePosition,
        endPosition: maxQueuePosition,
        totalRecipients: batch.recipients.length,
        maxQueuePosition: maxQueuePosition
      };
    } catch (error) {
      console.error('Error getting airdrop queue progress:', error);
      return null;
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

  private isPlayerOnline(entry: MultiChainQueueEntry): boolean {
    const now = new Date();
    const timeSinceLastActive = now.getTime() - entry.lastActive.getTime();
    const timeoutMs = this.ONLINE_TIMEOUT_HOURS * 60 * 60 * 1000;
    return timeSinceLastActive < timeoutMs;
  }

  // Windows score is for display only - does not affect queue priority
}

export default FairAirdropQueueService;
