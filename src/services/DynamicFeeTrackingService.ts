/**
 * Dynamic Fee Tracking Service
 * Tracks dynamic fees for ERGO and other chains
 * ERGO default is 0.001 ERG, but miners can change it
 * Provides real-time fee information for all chains
 */

export interface ChainFeeInfo {
  chain: string;
  defaultFee: number;
  currentFee: number; // Dynamic fee (can change)
  feeCurrency: string; // 'ERG', 'ADA', etc.
  lastUpdated: Date;
  feeSource: 'network' | 'miner' | 'default';
  minFee?: number;
  maxFee?: number;
  feeHistory?: Array<{
    fee: number;
    timestamp: Date;
    source: 'network' | 'miner';
  }>;
}

export interface ErgoFeeInfo extends ChainFeeInfo {
  chain: 'ergo';
  defaultFee: 0.001; // Default ERGO fee
  feeCurrency: 'ERG';
  minerFee?: number; // If miners choose to change it
}

class DynamicFeeTrackingService {
  private static instance: DynamicFeeTrackingService;
  private feeInfo: Map<string, ChainFeeInfo> = new Map();
  private readonly ERGO_DEFAULT_FEE = 0.001; // Default ERGO fee
  private readonly FEE_UPDATE_INTERVAL_MS = 60000; // Update every minute

  private constructor() {
    this.initializeDefaultFees();
    this.startFeeTracking();
  }

  public static getInstance(): DynamicFeeTrackingService {
    if (!DynamicFeeTrackingService.instance) {
      DynamicFeeTrackingService.instance = new DynamicFeeTrackingService();
    }
    return DynamicFeeTrackingService.instance;
  }

  /**
   * Initialize default fees for all chains
   */
  private initializeDefaultFees(): void {
    // ERGO - default 0.001, but miners can change it
    this.feeInfo.set('ergo', {
      chain: 'ergo',
      defaultFee: this.ERGO_DEFAULT_FEE,
      currentFee: this.ERGO_DEFAULT_FEE,
      feeCurrency: 'ERG',
      lastUpdated: new Date(),
      feeSource: 'default',
      minFee: 0.0001,
      maxFee: 0.01,
    });

    // Cardano
    this.feeInfo.set('cardano', {
      chain: 'cardano',
      defaultFee: 0.17,
      currentFee: 0.17,
      feeCurrency: 'ADA',
      lastUpdated: new Date(),
      feeSource: 'network',
    });

    // Other chains
    const defaultFees: Array<{ chain: string; fee: number; currency: string }> = [
      { chain: 'ethereum', fee: 0.01, currency: 'ETH' },
      { chain: 'polygon', fee: 0.001, currency: 'MATIC' },
      { chain: 'solana', fee: 0.00025, currency: 'SOL' },
      { chain: 'bitcoin', fee: 0.0001, currency: 'BTC' },
    ];

    defaultFees.forEach(({ chain, fee, currency }) => {
      this.feeInfo.set(chain, {
        chain,
        defaultFee: fee,
        currentFee: fee,
        feeCurrency: currency,
        lastUpdated: new Date(),
        feeSource: 'network',
      });
    });
  }

  /**
   * Start tracking dynamic fees
   */
  private startFeeTracking(): void {
    // Update fees periodically
    setInterval(() => {
      this.updateDynamicFees();
    }, this.FEE_UPDATE_INTERVAL_MS);
  }

  /**
   * Update dynamic fees from network/miners
   */
  private async updateDynamicFees(): Promise<void> {
    try {
      // Update ERGO fee (miners can change it)
      await this.updateErgoFee();
      
      // Update other chain fees
      await this.updateOtherChainFees();
    } catch (error) {
      console.error('Error updating dynamic fees:', error);
    }
  }

  /**
   * Update ERGO fee (miners can change it from default 0.001)
   */
  private async updateErgoFee(): Promise<void> {
    try {
      // In production, would query ERGO network for current fee
      // Miners can change the fee, so we need to track it dynamically
      const ergoFeeInfo = this.feeInfo.get('ergo') as ErgoFeeInfo;
      if (!ergoFeeInfo) return;

      // Query ERGO network for current fee
      // This would use ErgoBlockchainService or direct API call
      const currentFee = await this.queryErgoNetworkFee();
      
      if (currentFee && currentFee !== ergoFeeInfo.currentFee) {
        // Update fee history
        if (!ergoFeeInfo.feeHistory) {
          ergoFeeInfo.feeHistory = [];
        }
        ergoFeeInfo.feeHistory.push({
          fee: currentFee,
          timestamp: new Date(),
          source: 'network',
        });

        // Keep only last 100 entries
        if (ergoFeeInfo.feeHistory.length > 100) {
          ergoFeeInfo.feeHistory = ergoFeeInfo.feeHistory.slice(-100);
        }

        // Update current fee
        ergoFeeInfo.currentFee = currentFee;
        ergoFeeInfo.lastUpdated = new Date();
        ergoFeeInfo.feeSource = currentFee !== this.ERGO_DEFAULT_FEE ? 'miner' : 'network';
        
        this.feeInfo.set('ergo', ergoFeeInfo);
      }
    } catch (error) {
      console.error('Error updating ERGO fee:', error);
    }
  }

  /**
   * Query ERGO network for current fee
   */
  private async queryErgoNetworkFee(): Promise<number | null> {
    try {
      // In production, would query ERGO API for current network fee
      // For now, return default or cached value
      const ergoFeeInfo = this.feeInfo.get('ergo');
      return ergoFeeInfo?.currentFee || this.ERGO_DEFAULT_FEE;
    } catch (error) {
      console.error('Error querying ERGO network fee:', error);
      return null;
    }
  }

  /**
   * Update fees for other chains
   */
  private async updateOtherChainFees(): Promise<void> {
    // In production, would query each chain's network for current fees
    // For now, keep default values
  }

  /**
   * Get current fee for a chain
   */
  async getChainFee(chain: string): Promise<number> {
    const feeInfo = this.feeInfo.get(chain.toLowerCase());
    if (!feeInfo) {
      // Return default for unknown chains
      return 0.001;
    }
    return feeInfo.currentFee;
  }

  /**
   * Get ERGO fee info (with dynamic tracking)
   */
  async getErgoFeeInfo(): Promise<ErgoFeeInfo | null> {
    const feeInfo = this.feeInfo.get('ergo');
    return feeInfo as ErgoFeeInfo | null;
  }

  /**
   * Get fee info for any chain
   */
  async getFeeInfo(chain: string): Promise<ChainFeeInfo | null> {
    return this.feeInfo.get(chain.toLowerCase()) || null;
  }

  /**
   * Update fee manually (for testing or manual overrides)
   */
  async updateFee(chain: string, fee: number, source: 'network' | 'miner' | 'default' = 'network'): Promise<void> {
    const feeInfo = this.feeInfo.get(chain.toLowerCase());
    if (!feeInfo) {
      // Create new fee info
      this.feeInfo.set(chain.toLowerCase(), {
        chain: chain.toLowerCase(),
        defaultFee: fee,
        currentFee: fee,
        feeCurrency: chain.toLowerCase(),
        lastUpdated: new Date(),
        feeSource: source,
      });
      return;
    }

    // Update fee history
    if (!feeInfo.feeHistory) {
      feeInfo.feeHistory = [];
    }
    feeInfo.feeHistory.push({
      fee,
      timestamp: new Date(),
      source,
    });

    // Keep only last 100 entries
    if (feeInfo.feeHistory.length > 100) {
      feeInfo.feeHistory = feeInfo.feeHistory.slice(-100);
    }

    // Update current fee
    feeInfo.currentFee = fee;
    feeInfo.lastUpdated = new Date();
    feeInfo.feeSource = source;
    
    this.feeInfo.set(chain.toLowerCase(), feeInfo);
  }

  /**
   * Get all chain fees
   */
  async getAllChainFees(): Promise<ChainFeeInfo[]> {
    return Array.from(this.feeInfo.values());
  }
}

export default DynamicFeeTrackingService.getInstance();


