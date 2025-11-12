/**
 * Chain-Specific Airdrop Queue Service
 * Any chain can airdrop to their capabilities in their own queue
 * People can add freely, ready for when chains adapt
 */

export interface ChainAirdropCapability {
  chainId: string;
  chainName: string;
  maxRecipients: number; // Chain's max batch size
  costPerRecipient: number; // Cost in native token
  estimatedTime: string; // Time to process
  isEUTXO: boolean; // EUTXO chains (Cardano/Ergo) are core
  queueEnabled: boolean; // Whether queue is active
  addedBy?: string; // User who added this chain
  addedAt?: string; // When chain was added
}

export interface AirdropQueueEntry {
  id: string;
  chainId: string;
  creatorAddress: string;
  recipients: Array<{
    address: string;
    amount: number;
  }>;
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  positionInQueue: number;
  estimatedCompletion: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  transactionHash?: string;
}

export interface ChainQueueStatus {
  chainId: string;
  queueLength: number;
  processingCount: number;
  completedToday: number;
  averageWaitTime: string;
  isActive: boolean;
}

class ChainAirdropQueueService {
  private static instance: ChainAirdropQueueService;
  private chainCapabilities: Map<string, ChainAirdropCapability> = new Map();
  private queues: Map<string, AirdropQueueEntry[]> = new Map();
  private processingQueues: Map<string, Set<string>> = new Map(); // Currently processing entries

  private constructor() {
    this.initializeDefaultChains();
  }

  public static getInstance(): ChainAirdropQueueService {
    if (!ChainAirdropQueueService.instance) {
      ChainAirdropQueueService.instance = new ChainAirdropQueueService();
    }
    return ChainAirdropQueueService.instance;
  }

  /**
   * Initialize default chains (EUTXO core + major chains)
   */
  private initializeDefaultChains(): void {
    // EUTXO Chains (Core - always available)
    this.addChainCapability({
      chainId: 'cardano',
      chainName: 'Cardano',
      maxRecipients: 1500,
      costPerRecipient: 0.17, // ADA
      estimatedTime: '5-10 minutes',
      isEUTXO: true,
      queueEnabled: true
    });

    this.addChainCapability({
      chainId: 'ergo',
      chainName: 'Ergo',
      maxRecipients: 2000,
      costPerRecipient: 0.001, // ERG (800x cheaper!)
      estimatedTime: '2-5 minutes',
      isEUTXO: true,
      queueEnabled: true
    });

    // Account-based chains (can be added by users)
    this.addChainCapability({
      chainId: 'ethereum',
      chainName: 'Ethereum',
      maxRecipients: 100,
      costPerRecipient: 0.01, // ETH
      estimatedTime: '10-15 minutes',
      isEUTXO: false,
      queueEnabled: true
    });

    this.addChainCapability({
      chainId: 'polygon',
      chainName: 'Polygon',
      maxRecipients: 500,
      costPerRecipient: 0.001, // MATIC
      estimatedTime: '3-5 minutes',
      isEUTXO: false,
      queueEnabled: true
    });

    this.addChainCapability({
      chainId: 'solana',
      chainName: 'Solana',
      maxRecipients: 1000,
      costPerRecipient: 0.00025, // SOL
      estimatedTime: '1-3 minutes',
      isEUTXO: false,
      queueEnabled: true
    });

    this.addChainCapability({
      chainId: 'avalanche',
      chainName: 'Avalanche',
      maxRecipients: 500,
      costPerRecipient: 0.001, // AVAX
      estimatedTime: '3-5 minutes',
      isEUTXO: false,
      queueEnabled: true
    });
  }

  /**
   * Add chain capability (users can add their own chains)
   */
  async addChainCapability(
    capability: ChainAirdropCapability,
    addedBy?: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Check if chain already exists
      if (this.chainCapabilities.has(capability.chainId)) {
        return {
          success: false,
          error: `Chain ${capability.chainName} already exists`
        };
      }

      // Add user info if provided
      if (addedBy) {
        capability.addedBy = addedBy;
        capability.addedAt = new Date().toISOString();
      }

      this.chainCapabilities.set(capability.chainId, capability);
      
      // Initialize queue for this chain
      this.queues.set(capability.chainId, []);
      this.processingQueues.set(capability.chainId, new Set());

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add chain capability'
      };
    }
  }

  /**
   * Get chain capability
   */
  getChainCapability(chainId: string): ChainAirdropCapability | null {
    return this.chainCapabilities.get(chainId) || null;
  }

  /**
   * Get all chain capabilities
   */
  getAllChainCapabilities(): ChainAirdropCapability[] {
    return Array.from(this.chainCapabilities.values());
  }

  /**
   * Get EUTXO chains (core)
   */
  getEUTXOChains(): ChainAirdropCapability[] {
    return Array.from(this.chainCapabilities.values())
      .filter(c => c.isEUTXO);
  }

  /**
   * Get user-added chains
   */
  getUserAddedChains(userId: string): ChainAirdropCapability[] {
    return Array.from(this.chainCapabilities.values())
      .filter(c => c.addedBy === userId);
  }

  /**
   * Add airdrop to queue
   */
  async addToQueue(
    chainId: string,
    creatorAddress: string,
    recipients: Array<{ address: string; amount: number }>,
    totalAmount: number
  ): Promise<{
    success: boolean;
    queueEntry?: AirdropQueueEntry;
    error?: string;
  }> {
    try {
      const capability = this.chainCapabilities.get(chainId);
      if (!capability) {
        return {
          success: false,
          error: `Chain ${chainId} not supported`
        };
      }

      if (!capability.queueEnabled) {
        return {
          success: false,
          error: `Queue for ${capability.chainName} is disabled`
        };
      }

      // Check if recipients exceed chain capability
      if (recipients.length > capability.maxRecipients) {
        return {
          success: false,
          error: `Chain ${capability.chainName} supports max ${capability.maxRecipients} recipients, but ${recipients.length} provided`
        };
      }

      const queue = this.queues.get(chainId) || [];
      const positionInQueue = queue.length + 1;

      const entry: AirdropQueueEntry = {
        id: `queue_${chainId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        chainId,
        creatorAddress,
        recipients,
        totalAmount,
        status: 'pending',
        positionInQueue,
        estimatedCompletion: this.calculateEstimatedCompletion(chainId, positionInQueue),
        createdAt: new Date().toISOString()
      };

      queue.push(entry);
      this.queues.set(chainId, queue);

      // Start processing if queue was empty
      if (queue.length === 1) {
        this.processQueue(chainId);
      }

      return {
        success: true,
        queueEntry: entry
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add to queue'
      };
    }
  }

  /**
   * Calculate estimated completion time
   */
  private calculateEstimatedCompletion(chainId: string, position: number): string {
    const capability = this.chainCapabilities.get(chainId);
    if (!capability) return 'Unknown';

    // Estimate based on chain's processing time and queue position
    const baseTime = this.parseEstimatedTime(capability.estimatedTime);
    const totalMinutes = baseTime * position;
    
    const completionTime = new Date(Date.now() + totalMinutes * 60 * 1000);
    return completionTime.toISOString();
  }

  /**
   * Parse estimated time string to minutes
   */
  private parseEstimatedTime(timeStr: string): number {
    // Parse "5-10 minutes" or "2-5 minutes" to average
    const match = timeStr.match(/(\d+)-(\d+)/);
    if (match) {
      return (parseInt(match[1]) + parseInt(match[2])) / 2;
    }
    return 5; // Default
  }

  /**
   * Process queue for a chain
   */
  private async processQueue(chainId: string): Promise<void> {
    const queue = this.queues.get(chainId);
    if (!queue || queue.length === 0) {
      return;
    }

    const processing = this.processingQueues.get(chainId) || new Set();
    
    // Find next pending entry
    const nextEntry = queue.find(e => e.status === 'pending' && !processing.has(e.id));
    if (!nextEntry) {
      return;
    }

    processing.add(nextEntry.id);
    this.processingQueues.set(chainId, processing);

    try {
      // Update status
      nextEntry.status = 'processing';
      nextEntry.startedAt = new Date().toISOString();

      // Execute airdrop based on chain type
      if (nextEntry.chainId === 'cardano' || nextEntry.chainId === 'ergo') {
        // EUTXO chains - use existing services
        await this.executeEUTXOAirdrop(nextEntry);
      } else {
        // Other chains - use their native capabilities
        await this.executeChainAirdrop(nextEntry);
      }

      // Mark as completed
      nextEntry.status = 'completed';
      nextEntry.completedAt = new Date().toISOString();
      
      // Update queue positions
      this.updateQueuePositions(chainId);

      // Process next entry
      processing.delete(nextEntry.id);
      this.processingQueues.set(chainId, processing);
      this.processQueue(chainId);
    } catch (error) {
      nextEntry.status = 'failed';
      processing.delete(nextEntry.id);
      this.processingQueues.set(chainId, processing);
      console.error(`Error processing airdrop on ${chainId}:`, error);
    }
  }

  /**
   * Execute EUTXO airdrop (Cardano/Ergo)
   */
  private async executeEUTXOAirdrop(entry: AirdropQueueEntry): Promise<void> {
    // Use existing EUTXO airdrop services
    // This would call CardanoBlockchainService or ErgoBlockchainService
    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 2000));
    entry.transactionHash = `eutxo_tx_${entry.id}_${Date.now()}`;
  }

  /**
   * Execute chain-specific airdrop
   */
  private async executeChainAirdrop(entry: AirdropQueueEntry): Promise<void> {
    // Execute airdrop using chain's native capabilities
    // This would integrate with each chain's API/SDK
    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 3000));
    entry.transactionHash = `${entry.chainId}_tx_${entry.id}_${Date.now()}`;
  }

  /**
   * Update queue positions after completion
   */
  private updateQueuePositions(chainId: string): void {
    const queue = this.queues.get(chainId);
    if (!queue) return;

    let position = 1;
    queue.forEach(entry => {
      if (entry.status === 'pending') {
        entry.positionInQueue = position;
        entry.estimatedCompletion = this.calculateEstimatedCompletion(chainId, position);
        position++;
      }
    });
  }

  /**
   * Get queue status for a chain
   */
  async getQueueStatus(chainId: string): Promise<ChainQueueStatus | null> {
    const queue = this.queues.get(chainId);
    if (!queue) return null;

    const processing = this.processingQueues.get(chainId) || new Set();
    const completedToday = queue.filter(e => {
      if (!e.completedAt) return false;
      const completed = new Date(e.completedAt);
      const today = new Date();
      return completed.toDateString() === today.toDateString();
    }).length;

    const capability = this.chainCapabilities.get(chainId);
    const averageWaitTime = capability 
      ? capability.estimatedTime 
      : 'Unknown';

    return {
      chainId,
      queueLength: queue.filter(e => e.status === 'pending').length,
      processingCount: processing.size,
      completedToday,
      averageWaitTime,
      isActive: capability?.queueEnabled || false
    };
  }

  /**
   * Get queue entries for a chain
   */
  getQueueEntries(chainId: string, status?: AirdropQueueEntry['status']): AirdropQueueEntry[] {
    const queue = this.queues.get(chainId) || [];
    if (status) {
      return queue.filter(e => e.status === status);
    }
    return queue;
  }

  /**
   * Get user's queue entries
   */
  getUserQueueEntries(creatorAddress: string): AirdropQueueEntry[] {
    const allEntries: AirdropQueueEntry[] = [];
    
    for (const queue of this.queues.values()) {
      const userEntries = queue.filter(e => e.creatorAddress === creatorAddress);
      allEntries.push(...userEntries);
    }

    return allEntries.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  /**
   * Remove chain capability (user can remove their added chains)
   */
  async removeChainCapability(chainId: string, userId: string): Promise<boolean> {
    const capability = this.chainCapabilities.get(chainId);
    if (!capability || capability.addedBy !== userId) {
      return false;
    }

    // Don't allow removal of EUTXO chains (core)
    if (capability.isEUTXO) {
      return false;
    }

    this.chainCapabilities.delete(chainId);
    this.queues.delete(chainId);
    this.processingQueues.delete(chainId);

    return true;
  }
}

export default ChainAirdropQueueService.getInstance();

