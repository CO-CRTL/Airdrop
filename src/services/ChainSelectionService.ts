/**
 * Chain Selection Service
 * 
 * Monitors on-chain metrics for ADA and ERG
 * Automatically selects optimal chain based on:
 * - Network congestion (mempool depth)
 * - Transaction fees
 * - Confirmation times
 * - Throughput capacity
 * 
 * ADA = Mainframe (primary)
 * ERG = Backup generator (more efficient, scales over time)
 * Together they keep the lights on
 */

import BlockfrostService from './BlockfrostService';

export interface ChainMetrics {
  chain: 'ada' | 'erg';
  mempoolDepth: number; // Number of pending transactions
  avgFee: number; // Average transaction fee in native currency
  avgConfirmationTime: number; // Average confirmation time in seconds
  throughput: number; // Transactions per second
  capacity: number; // Percentage of capacity used (0-100)
  isHealthy: boolean; // Whether chain is healthy
  lastUpdated: string;
}

export interface ChainSelection {
  primaryChain: 'ada' | 'erg';
  backupChain: 'ada' | 'erg';
  reason: string;
  metrics: {
    ada: ChainMetrics;
    erg: ChainMetrics;
  };
}

export default class ChainSelectionService {
  private static instance: ChainSelectionService;
  private readonly METRICS_CACHE_DURATION = 30000; // 30 seconds
  private metricsCache: {
    ada: ChainMetrics | null;
    erg: ChainMetrics | null;
    timestamp: number;
  } = {
    ada: null,
    erg: null,
    timestamp: 0
  };

  // Thresholds for chain selection
  private readonly ADA_CONGESTION_THRESHOLD = 80; // 80% capacity
  private readonly ADA_MEMPOOL_THRESHOLD = 10000; // 10k pending txs
  private readonly ADA_FEE_THRESHOLD = 0.5; // 0.5 ADA
  private readonly ERG_CONGESTION_THRESHOLD = 70; // 70% capacity
  private readonly ERG_MEMPOOL_THRESHOLD = 5000; // 5k pending txs
  private readonly ERG_FEE_THRESHOLD = 0.001; // 0.001 ERG

  private blockfrost: BlockfrostService;

  private constructor() {
    this.blockfrost = BlockfrostService.getInstance();
  }

  public static getInstance(): ChainSelectionService {
    if (!ChainSelectionService.instance) {
      ChainSelectionService.instance = new ChainSelectionService();
    }
    return ChainSelectionService.instance;
  }

  /**
   * Get current chain metrics for ADA
   */
  async getADAMetrics(): Promise<ChainMetrics> {
    try {
      // Check cache
      if (this.metricsCache.ada && Date.now() - this.metricsCache.timestamp < this.METRICS_CACHE_DURATION) {
        return this.metricsCache.ada;
      }

      // Fetch metrics from Cardano network
      const mempoolDepth = await this.getCardanoMempoolDepth();
      const avgFee = await this.getCardanoAvgFee();
      const avgConfirmationTime = await this.getCardanoAvgConfirmationTime();
      const throughput = await this.getCardanoThroughput();
      const capacity = await this.getCardanoCapacity();

      const metrics: ChainMetrics = {
        chain: 'ada',
        mempoolDepth,
        avgFee,
        avgConfirmationTime,
        throughput,
        capacity,
        isHealthy: capacity < this.ADA_CONGESTION_THRESHOLD && mempoolDepth < this.ADA_MEMPOOL_THRESHOLD,
        lastUpdated: new Date().toISOString()
      };

      this.metricsCache.ada = metrics;
      this.metricsCache.timestamp = Date.now();

      return metrics;
    } catch (error) {
      console.error('Error fetching ADA metrics:', error);
      
      // Return cached metrics if available
      if (this.metricsCache.ada) {
        return this.metricsCache.ada;
      }

      // Return default metrics if no cache
      return {
        chain: 'ada',
        mempoolDepth: 0,
        avgFee: 0.17, // ~0.17 ADA average
        avgConfirmationTime: 20, // ~20 seconds
        throughput: 7, // ~7 TPS
        capacity: 50,
        isHealthy: true,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Get current chain metrics for ERG
   */
  async getERGMetrics(): Promise<ChainMetrics> {
    try {
      // Check cache
      if (this.metricsCache.erg && Date.now() - this.metricsCache.timestamp < this.METRICS_CACHE_DURATION) {
        return this.metricsCache.erg;
      }

      // Fetch metrics from Ergo network
      const mempoolDepth = await this.getErgoMempoolDepth();
      const avgFee = await this.getErgoAvgFee();
      const avgConfirmationTime = await this.getErgoAvgConfirmationTime();
      const throughput = await this.getErgoThroughput();
      const capacity = await this.getErgoCapacity();

      const metrics: ChainMetrics = {
        chain: 'erg',
        mempoolDepth,
        avgFee,
        avgConfirmationTime,
        throughput,
        capacity,
        isHealthy: capacity < this.ERG_CONGESTION_THRESHOLD && mempoolDepth < this.ERG_MEMPOOL_THRESHOLD,
        lastUpdated: new Date().toISOString()
      };

      this.metricsCache.erg = metrics;
      this.metricsCache.timestamp = Date.now();

      return metrics;
    } catch (error) {
      console.error('Error fetching ERG metrics:', error);
      
      // Return cached metrics if available
      if (this.metricsCache.erg) {
        return this.metricsCache.erg;
      }

      // Return default metrics if no cache
      return {
        chain: 'erg',
        mempoolDepth: 0,
        avgFee: 0.001, // ~0.001 ERG average
        avgConfirmationTime: 120, // ~2 minutes
        throughput: 50, // ~50 TPS (higher than ADA)
        capacity: 30,
        isHealthy: true,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Select optimal chain based on metrics
   */
  async selectChain(): Promise<ChainSelection> {
    const adaMetrics = await this.getADAMetrics();
    const ergMetrics = await this.getERGMetrics();

    // Determine primary chain
    let primaryChain: 'ada' | 'erg' = 'ada';
    let reason = 'ADA is healthy and within capacity';

    // Check if ADA is congested
    if (!adaMetrics.isHealthy || adaMetrics.capacity >= this.ADA_CONGESTION_THRESHOLD) {
      // Switch to ERG if it's healthier
      if (ergMetrics.isHealthy && ergMetrics.capacity < adaMetrics.capacity) {
        primaryChain = 'erg';
        reason = `ADA is congested (${adaMetrics.capacity}% capacity, ${adaMetrics.mempoolDepth} pending). ERG is healthier (${ergMetrics.capacity}% capacity).`;
      } else {
        reason = `ADA is congested but ERG is also busy. Using ERG as backup (${ergMetrics.capacity}% capacity vs ${adaMetrics.capacity}% capacity).`;
        primaryChain = 'erg';
      }
    } else if (!ergMetrics.isHealthy && adaMetrics.isHealthy) {
      primaryChain = 'ada';
      reason = `ERG is congested (${ergMetrics.capacity}% capacity). ADA is healthy (${adaMetrics.capacity}% capacity).`;
    } else if (ergMetrics.capacity < adaMetrics.capacity && ergMetrics.isHealthy) {
      // ERG is more efficient
      primaryChain = 'erg';
      reason = `ERG is more efficient (${ergMetrics.capacity}% capacity vs ${adaMetrics.capacity}% capacity).`;
    }

    const backupChain: 'ada' | 'erg' = primaryChain === 'ada' ? 'erg' : 'ada';

    return {
      primaryChain,
      backupChain,
      reason,
      metrics: {
        ada: adaMetrics,
        erg: ergMetrics
      }
    };
  }

  /**
   * Get recommended chain for a transaction type
   */
  async getRecommendedChain(transactionType: 'migration' | 'transfer' | 'mint' | 'swap'): Promise<'ada' | 'erg'> {
    const selection = await this.selectChain();
    
    // For migrations, prefer ADA (mainframe)
    if (transactionType === 'migration') {
      if (selection.metrics.ada.isHealthy) {
        return 'ada';
      }
      return 'erg';
    }

    // For other operations, use selected primary chain
    return selection.primaryChain;
  }

  // ==================== Cardano Metrics ====================

  private async getCardanoMempoolDepth(): Promise<number> {
    // Query Cardano mempool depth
    // This would use Blockfrost or direct node connection
    // Placeholder
    return 5000;
  }

  private async getCardanoAvgFee(): Promise<number> {
    // Query average Cardano transaction fee
    // Placeholder
    return 0.17;
  }

  private async getCardanoAvgConfirmationTime(): Promise<number> {
    // Query average confirmation time
    // Placeholder
    return 20;
  }

  private async getCardanoThroughput(): Promise<number> {
    // Query Cardano TPS
    // Placeholder
    return 7;
  }

  private async getCardanoCapacity(): Promise<number> {
    // Calculate capacity percentage
    // Placeholder
    const mempoolDepth = await this.getCardanoMempoolDepth();
    const maxCapacity = 20000; // Estimated max mempool
    return Math.min(100, (mempoolDepth / maxCapacity) * 100);
  }

  // ==================== Ergo Metrics ====================

  private async getErgoMempoolDepth(): Promise<number> {
    // Query Ergo mempool depth
    // This would use Ergo API
    // Placeholder
    return 2000;
  }

  private async getErgoAvgFee(): Promise<number> {
    // Query average Ergo transaction fee
    // Placeholder
    return 0.001;
  }

  private async getErgoAvgConfirmationTime(): Promise<number> {
    // Query average confirmation time
    // Placeholder
    return 120;
  }

  private async getErgoThroughput(): Promise<number> {
    // Query Ergo TPS
    // Placeholder
    return 50;
  }

  private async getErgoCapacity(): Promise<number> {
    // Calculate capacity percentage
    // Placeholder
    const mempoolDepth = await this.getErgoMempoolDepth();
    const maxCapacity = 10000; // Estimated max mempool
    return Math.min(100, (mempoolDepth / maxCapacity) * 100);
  }
}

