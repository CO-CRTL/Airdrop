/**
 * Transaction Fee Service
 * 
 * Manages transaction fees with free/paid system:
 * - Free transactions: Wait time based on position and network rate
 * - Paid transactions: Instant (1s)
 * - Batching: 1000 free transactions per block, paid transactions processed immediately
 * - Priority: Unique Plays leapfrog free transactions
 * - Fee structure: 0.01c + 0.01c per coin, NFTs (1c), Showcases (1c)
 * - Free mode capped at 1 coin or showcase per tx (not recipients)
 * - 10tx can be posted in prolonged state per wallet before asking to pay
 * - Free band: 20% (instead of 10%)
 * - Fallback fee: 10,000 lovelace in PY or equivalent in accepted coins when price cannot be determined
 * - On-chain fee tied to on-chain value at time of launch
 * - Using CIP-30 wallet for pricing tx at 0.01c per coin
 * - 0.01 ADA (10,000 Lovelace) so once there's ($)1,000,000 ALL in circulation the fee can go to 0.01c
 * - Set fee if no ALL in circulation
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TransactionFeeConfig {
  baseFee: number; // 0.01c base fee
  perCoinFee: number; // 0.01c per coin
  nftFee: number; // 1c for NFTs
  showcaseFee: number; // 1c for Showcases
  freeTxLimit: number; // 10 free transactions before requiring payment
  freeBand: number; // 20% free band (instead of 10%)
  fallbackFeeLovelace: number; // 10,000 lovelace fallback fee
  allCirculationThreshold: number; // $1,000,000 ALL in circulation threshold
  launchPriceADA: number; // On-chain value at time of launch (in ADA)
}

export interface TransactionRequest {
  id: string;
  walletAddress: string;
  type: 'coin' | 'nft' | 'showcase';
  coins: string[]; // Coin symbols
  recipients: number; // Number of recipients
  isPaid: boolean;
  isUniquePlay?: boolean; // First play activating a window
  priority: 'free' | 'paid' | 'sponsored' | 'future';
  submittedAt: Date;
  processedAt?: Date;
  waitTime?: number; // Estimated wait time in seconds
  position?: number; // Position in queue
  batchId?: string;
}

export interface TransactionBatch {
  id: string;
  type: 'free' | 'paid';
  transactions: TransactionRequest[];
  createdAt: Date;
  processedAt?: Date;
  blockNumber?: number;
}

export interface WaitTimeEstimate {
  freeWaitTime: number; // Seconds
  paidWaitTime: number; // Always 1 second (instant)
  position: number;
  totalFreeTx: number;
  totalPaidTx: number;
  batchRate: number; // Transactions per second
}

class TransactionFeeService {
  private static instance: TransactionFeeService;
  private readonly STORAGE_KEY_PREFIX = 'tx_fee_';
  private readonly TX_QUEUE_KEY = 'tx_queue';
  private readonly BATCH_KEY_PREFIX = 'tx_batch_';
  private readonly FREE_TX_LIMIT = 10; // 10 free transactions before requiring payment
  private readonly BATCH_SIZE = 1000; // Free transactions per batch
  private readonly PAID_BATCH_DELAY_MS = 100; // 0.1s for paid batch processing
  private readonly BLOCK_TIME_MS = 1000; // 1 second per block
  private readonly FREE_BAND = 0.20; // 20% free band (instead of 10%)
  private readonly FALLBACK_FEE_LOVELACE = 10000; // 10,000 lovelace fallback fee (0.01 ADA)
  private readonly ALL_CIRCULATION_THRESHOLD = 1000000; // $1,000,000 ALL in circulation threshold
  private readonly LOVELACE_PER_ADA = 1000000; // 1 ADA = 1,000,000 lovelace

  private config: TransactionFeeConfig = {
    baseFee: 0.01,
    perCoinFee: 0.01,
    nftFee: 1.0,
    showcaseFee: 1.0,
    freeTxLimit: 10,
    freeBand: 0.20, // 20% free band
    fallbackFeeLovelace: 10000, // 10,000 lovelace (0.01 ADA)
    allCirculationThreshold: 1000000, // $1,000,000
    launchPriceADA: 0.01, // On-chain value at time of launch (0.01 ADA = 10,000 lovelace)
  };

  private constructor() {}

  public static getInstance(): TransactionFeeService {
    if (!TransactionFeeService.instance) {
      TransactionFeeService.instance = new TransactionFeeService();
    }
    return TransactionFeeService.instance;
  }

  /**
   * Calculate transaction fee
   * Uses CIP-30 wallet for pricing tx at 0.01c per coin
   * On-chain fee tied to on-chain value at time of launch
   * Fallback: 10,000 lovelace in PY or equivalent in accepted coins when price cannot be determined
   */
  public async calculateFee(request: {
    type: 'coin' | 'nft' | 'showcase';
    coins: string[];
    recipients: number;
    walletAddress?: string; // For CIP-30 pricing
  }): Promise<{
    fee: number;
    feeInLovelace: number;
    feeInPY?: number;
    feeInAcceptedCoins?: Record<string, number>;
    usedFallback: boolean;
    allCirculation?: number;
  }> {
    try {
      // Get ALL token circulation
      const allCirculation = await this.getAllTokenCirculation();
      
      // Calculate fee based on ALL circulation
      let fee = this.config.baseFee; // 0.01c base
      let usedFallback = false;

      // If no ALL in circulation, use set fee (0.01 ADA = 10,000 lovelace)
      if (!allCirculation || allCirculation === 0) {
        fee = this.config.launchPriceADA; // 0.01 ADA
        usedFallback = true;
      } else {
        // Once there's ($)1,000,000 ALL in circulation, fee can go to 0.01c
        if (allCirculation >= this.ALL_CIRCULATION_THRESHOLD) {
          fee = this.config.baseFee; // 0.01c
        } else {
          // Scale fee based on circulation (between launch price and 0.01c)
          const circulationRatio = allCirculation / this.ALL_CIRCULATION_THRESHOLD;
          fee = this.config.launchPriceADA - (this.config.launchPriceADA - this.config.baseFee) * circulationRatio;
        }
      }

      // Calculate type-specific fees
      if (request.type === 'coin') {
        // Multicoin: +0.01c per coin (using CIP-30 wallet for pricing)
        const perCoinFee = await this.getPerCoinFeeViaCIP30(request.walletAddress);
        fee += request.coins.length * perCoinFee;
        
        // Free mode capped at 1 coin per tx (not recipients)
        if (request.coins.length > 1 && request.recipients > 1) {
          // Additional fee for multicoin multi-recipient
          fee += (request.coins.length - 1) * perCoinFee;
        }
      } else if (request.type === 'nft') {
        // NFT: 1c based on ALL+USDM
        fee = this.config.nftFee;
      } else if (request.type === 'showcase') {
        // Showcase: 1c (Trophies, Queues, Calendar slots, Loans)
        fee = this.config.showcaseFee;
      }

      // Convert to lovelace (0.01 ADA = 10,000 lovelace)
      const feeInLovelace = fee * this.LOVELACE_PER_ADA;

      // Get fee in PY or equivalent in accepted coins (fallback)
      let feeInPY: number | undefined;
      let feeInAcceptedCoins: Record<string, number> | undefined;

      if (usedFallback || !request.walletAddress) {
        // Use fallback: 10,000 lovelace in PY or equivalent in accepted coins
        const fallbackResult = await this.getFallbackFeeInAcceptedCoins();
        feeInPY = fallbackResult.py;
        feeInAcceptedCoins = fallbackResult.acceptedCoins;
      }

      return {
        fee,
        feeInLovelace,
        feeInPY,
        feeInAcceptedCoins,
        usedFallback,
        allCirculation,
      };
    } catch (error) {
      console.error('Error calculating fee, using fallback:', error);
      // Fallback: 10,000 lovelace in PY or equivalent
      const fallbackResult = await this.getFallbackFeeInAcceptedCoins();
      return {
        fee: this.config.launchPriceADA, // 0.01 ADA
        feeInLovelace: this.FALLBACK_FEE_LOVELACE, // 10,000 lovelace
        feeInPY: fallbackResult.py,
        feeInAcceptedCoins: fallbackResult.acceptedCoins,
        usedFallback: true,
      };
    }
  }

  /**
   * Get per-coin fee via CIP-30 wallet pricing
   * Using CIP-30 wallet for pricing tx at 0.01c per coin
   */
  private async getPerCoinFeeViaCIP30(walletAddress?: string): Promise<number> {
    try {
      if (walletAddress) {
        // Use CIP-30 wallet for pricing
        const CardanoPluTsService = (await import('./CardanoPluTsService')).default;
        // In production, would query CIP-30 wallet for current pricing
        // For now, return default 0.01c per coin
        return this.config.perCoinFee; // 0.01c per coin
      }
      return this.config.perCoinFee;
    } catch (error) {
      console.error('Error getting per-coin fee via CIP-30:', error);
      return this.config.perCoinFee; // Fallback to default
    }
  }

  /**
   * Get ALL token circulation (in USD)
   */
  private async getAllTokenCirculation(): Promise<number> {
    try {
      // In production, would query on-chain for ALL token circulation
      // This would check the total supply and current price
      const CoinGeckoService = (await import('./CoinGeckoService')).default;
      // TODO: Query ALL token circulation from on-chain or CoinGecko
      // For now, return 0 (no circulation)
      return 0;
    } catch (error) {
      console.error('Error getting ALL token circulation:', error);
      return 0;
    }
  }

  /**
   * Get fallback fee in PY or equivalent in accepted coins
   * Fallback: 10,000 lovelace in PY or equivalent in accepted coins when price cannot be determined
   */
  private async getFallbackFeeInAcceptedCoins(): Promise<{
    py: number;
    acceptedCoins: Record<string, number>;
  }> {
    try {
      // Fallback fee: 10,000 lovelace (0.01 ADA)
      const fallbackFeeADA = this.FALLBACK_FEE_LOVELACE / this.LOVELACE_PER_ADA; // 0.01 ADA

      // Get PY price (in USD)
      const CoinGeckoService = (await import('./CoinGeckoService')).default;
      // TODO: Get PY price from CoinGecko or on-chain
      const pyPriceUSD = 0.002; // Placeholder - would get from CoinGecko

      // Convert to PY (assuming ADA price ~$0.45)
      const adaPriceUSD = 0.45; // Placeholder
      const fallbackFeeUSD = fallbackFeeADA * adaPriceUSD;
      const feeInPY = fallbackFeeUSD / pyPriceUSD;

      // Get equivalent in accepted coins
      const acceptedCoins: Record<string, number> = {
        PY: feeInPY,
        ADA: fallbackFeeADA,
        // Add other accepted coins as needed
      };

      return {
        py: feeInPY,
        acceptedCoins,
      };
    } catch (error) {
      console.error('Error getting fallback fee in accepted coins:', error);
      // Ultimate fallback: return lovelace equivalent
      return {
        py: this.FALLBACK_FEE_LOVELACE, // Return in lovelace if PY price unavailable
        acceptedCoins: {
          ADA: this.FALLBACK_FEE_LOVELACE / this.LOVELACE_PER_ADA,
        },
      };
    }
  }

  /**
   * Submit transaction
   */
  public async submitTransaction(request: {
    walletAddress: string;
    type: 'coin' | 'nft' | 'showcase';
    coins: string[];
    recipients: number;
    isPaid: boolean;
    isUniquePlay?: boolean;
    priority?: 'free' | 'paid' | 'sponsored' | 'future';
  }): Promise<{
    success: boolean;
    transactionId?: string;
    waitTime?: number;
    position?: number;
    error?: string;
  }> {
    try {
      // Check free transaction limit
      const freeTxCount = await this.getFreeTransactionCount(request.walletAddress);
      if (!request.isPaid && freeTxCount >= this.FREE_TX_LIMIT) {
        return {
          success: false,
          error: `Free transaction limit reached (${this.FREE_TX_LIMIT}). Please pay for pending transactions or fast track current one.`,
        };
      }

      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const feeResult = await this.calculateFee({
        ...request,
        walletAddress: request.walletAddress,
      });
      const fee = feeResult.fee;

      const txRequest: TransactionRequest = {
        id: transactionId,
        walletAddress: request.walletAddress,
        type: request.type,
        coins: request.coins,
        recipients: request.recipients,
        isPaid: request.isPaid,
        isUniquePlay: request.isUniquePlay || false,
        priority: request.priority || (request.isPaid ? 'paid' : 'free'),
        submittedAt: new Date(),
      };

      if (request.isPaid) {
        // Paid transactions: Instant (1s)
        txRequest.waitTime = 1;
        txRequest.position = 0;
        await this.processPaidTransaction(txRequest);
      } else {
        // Free transactions: Calculate wait time
        const waitTime = await this.calculateWaitTime(txRequest);
        txRequest.waitTime = waitTime.waitTime;
        txRequest.position = waitTime.position;
        await this.addToFreeQueue(txRequest);
      }

      // Track free transaction count
      if (!request.isPaid) {
        await this.incrementFreeTransactionCount(request.walletAddress);
      }

      return {
        success: true,
        transactionId,
        waitTime: txRequest.waitTime,
        position: txRequest.position,
      };
    } catch (error) {
      console.error('Error submitting transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to submit transaction',
      };
    }
  }

  /**
   * Calculate wait time for free transaction
   */
  private async calculateWaitTime(tx: TransactionRequest): Promise<{
    waitTime: number;
    position: number;
  }> {
    const queue = await this.getFreeQueue();
    
    // Get position in queue
    let position = queue.length + 1;

    // Unique Plays leapfrog other free transactions
    if (tx.isUniquePlay) {
      // Find position after last unique play
      const lastUniquePlayIndex = queue.findLastIndex(t => t.isUniquePlay);
      position = lastUniquePlayIndex >= 0 ? lastUniquePlayIndex + 1 : 1;
    }

    // Calculate wait time based on:
    // - Position in queue
    // - Rate of Future tx, Sponsored tx, Launches
    // - Windows/24 hours and total Tx/24 hours
    const networkStats = await this.getNetworkStats();
    const batchRate = networkStats.transactionsPerSecond;
    const batchesAhead = Math.floor(position / this.BATCH_SIZE);
    const positionInBatch = position % this.BATCH_SIZE;

    // Wait time = batches ahead * block time + position in batch / batch rate
    const waitTime = batchesAhead * (this.BATCH_SIZE / batchRate) + (positionInBatch / batchRate);

    return {
      waitTime: Math.ceil(waitTime),
      position,
    };
  }

  /**
   * Process paid transaction (instant)
   */
  private async processPaidTransaction(tx: TransactionRequest): Promise<void> {
    // Create paid batch
    const batch: TransactionBatch = {
      id: `batch_paid_${Date.now()}`,
      type: 'paid',
      transactions: [tx],
      createdAt: new Date(),
    };

    // Process immediately (0.1s delay)
    setTimeout(async () => {
      batch.processedAt = new Date();
      batch.blockNumber = await this.getNextBlockNumber();
      await this.saveBatch(batch);
      
      // Process transaction
      await this.executeTransaction(tx);
    }, this.PAID_BATCH_DELAY_MS);
  }

  /**
   * Add to free queue
   */
  private async addToFreeQueue(tx: TransactionRequest): Promise<void> {
    const queue = await this.getFreeQueue();
    
    // Insert based on priority
    if (tx.isUniquePlay) {
      // Insert after last unique play
      const lastUniquePlayIndex = queue.findLastIndex(t => t.isUniquePlay);
      queue.splice(lastUniquePlayIndex + 1, 0, tx);
    } else {
      queue.push(tx);
    }

    await this.saveFreeQueue(queue);

    // Check if batch is ready
    if (queue.length >= this.BATCH_SIZE) {
      await this.processFreeBatch();
    }
  }

  /**
   * Process free batch (1000 transactions)
   */
  private async processFreeBatch(): Promise<void> {
    const queue = await this.getFreeQueue();
    
    if (queue.length < this.BATCH_SIZE) return;

    // Take first 1000 transactions
    const batchTransactions = queue.splice(0, this.BATCH_SIZE);
    
    // Sort: Unique Plays first, then FIFO
    batchTransactions.sort((a, b) => {
      if (a.isUniquePlay && !b.isUniquePlay) return -1;
      if (!a.isUniquePlay && b.isUniquePlay) return 1;
      return a.submittedAt.getTime() - b.submittedAt.getTime();
    });

    const batch: TransactionBatch = {
      id: `batch_free_${Date.now()}`,
      type: 'free',
      transactions: batchTransactions,
      createdAt: new Date(),
    };

    // Process batch
    batch.processedAt = new Date();
    batch.blockNumber = await this.getNextBlockNumber();
    await this.saveBatch(batch);
    await this.saveFreeQueue(queue);

    // Execute all transactions in batch
    for (const tx of batchTransactions) {
      await this.executeTransaction(tx);
    }
  }

  /**
   * Execute transaction
   */
  private async executeTransaction(tx: TransactionRequest): Promise<void> {
    // TODO: Integrate with actual transaction execution service
    tx.processedAt = new Date();
    await this.saveTransaction(tx);
  }

  /**
   * Get wait time estimate
   */
  public async getWaitTimeEstimate(walletAddress: string): Promise<WaitTimeEstimate> {
    const queue = await this.getFreeQueue();
    const networkStats = await this.getNetworkStats();
    
    const userTxCount = queue.filter(tx => tx.walletAddress === walletAddress).length;
    const position = userTxCount > 0 ? queue.findIndex(tx => tx.walletAddress === walletAddress) + 1 : queue.length + 1;

    const batchesAhead = Math.floor(position / this.BATCH_SIZE);
    const positionInBatch = position % this.BATCH_SIZE;
    const freeWaitTime = batchesAhead * (this.BATCH_SIZE / networkStats.transactionsPerSecond) + (positionInBatch / networkStats.transactionsPerSecond);

    return {
      freeWaitTime: Math.ceil(freeWaitTime),
      paidWaitTime: 1, // Always instant
      position,
      totalFreeTx: queue.length,
      totalPaidTx: networkStats.paidTransactions24h,
      batchRate: networkStats.transactionsPerSecond,
    };
  }

  /**
   * Get free transaction count for wallet
   */
  private async getFreeTransactionCount(walletAddress: string): Promise<number> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}free_count_${walletAddress}`;
      const count = await AsyncStorage.getItem(key);
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Increment free transaction count
   */
  private async incrementFreeTransactionCount(walletAddress: string): Promise<void> {
    try {
      const count = await this.getFreeTransactionCount(walletAddress);
      const key = `${this.STORAGE_KEY_PREFIX}free_count_${walletAddress}`;
      await AsyncStorage.setItem(key, (count + 1).toString());
    } catch (error) {
      console.error('Error incrementing free transaction count:', error);
    }
  }

  /**
   * Reset free transaction count (after payment)
   */
  public async resetFreeTransactionCount(walletAddress: string): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}free_count_${walletAddress}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error resetting free transaction count:', error);
    }
  }

  /**
   * Get free queue
   */
  private async getFreeQueue(): Promise<TransactionRequest[]> {
    try {
      const data = await AsyncStorage.getItem(this.TX_QUEUE_KEY);
      if (!data) return [];

      const queue: TransactionRequest[] = JSON.parse(data);
      return queue.map(tx => ({
        ...tx,
        submittedAt: new Date(tx.submittedAt),
        processedAt: tx.processedAt ? new Date(tx.processedAt) : undefined,
      }));
    } catch (error) {
      return [];
    }
  }

  /**
   * Save free queue
   */
  private async saveFreeQueue(queue: TransactionRequest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.TX_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error saving free queue:', error);
    }
  }

  /**
   * Save batch
   */
  private async saveBatch(batch: TransactionBatch): Promise<void> {
    try {
      const key = `${this.BATCH_KEY_PREFIX}${batch.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(batch));
    } catch (error) {
      console.error('Error saving batch:', error);
    }
  }

  /**
   * Save transaction
   */
  private async saveTransaction(tx: TransactionRequest): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}tx_${tx.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(tx));
    } catch (error) {
      console.error('Error saving transaction:', error);
    }
  }

  /**
   * Get network stats
   */
  private async getNetworkStats(): Promise<{
    transactionsPerSecond: number;
    paidTransactions24h: number;
    freeTransactions24h: number;
  }> {
    // TODO: Integrate with actual network stats
    return {
      transactionsPerSecond: 1000, // 1000 tx/s (1 block per second with 1000 tx)
      paidTransactions24h: 0,
      freeTransactions24h: 0,
    };
  }

  /**
   * Get next block number
   */
  private async getNextBlockNumber(): Promise<number> {
    // TODO: Integrate with actual blockchain service
    return Date.now();
  }
}

export default TransactionFeeService;




