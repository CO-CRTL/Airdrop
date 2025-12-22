/**
 * Dynamic Fee Tracking Service
 * Tracks dynamic fees for ERGO, IAG, QP and other chains
 * ERGO default is 0.01 ERG, but miners can change it
 * QP chain is the cheapest chain and is the main option
 * IAG chain supported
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
  defaultFee: 0.01; // Default ERGO fee (0.01 ERG)
  feeCurrency: 'ERG';
  minerFee?: number; // If miners choose to change it
}

export interface QPFeeInfo extends ChainFeeInfo {
  chain: 'qp';
  defaultFee: 0.0001; // QP chain is the cheapest chain
  feeCurrency: 'QP';
}

export interface IAGFeeInfo extends ChainFeeInfo {
  chain: 'iag';
  defaultFee: 0.001; // IAG fee
  feeCurrency: 'IAG';
}

class DynamicFeeTrackingService {
  private static instance: DynamicFeeTrackingService;
  private feeInfo: Map<string, ChainFeeInfo> = new Map();
  private readonly ERGO_DEFAULT_FEE = 0.01; // Default ERGO fee (0.01 ERG)
  private readonly QP_DEFAULT_FEE = 0.0001; // QP chain is the cheapest chain
  private readonly IAG_DEFAULT_FEE = 0.001; // IAG fee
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
    // QP chain - cheapest chain and main option
    this.feeInfo.set('qp', {
      chain: 'qp',
      defaultFee: this.QP_DEFAULT_FEE,
      currentFee: this.QP_DEFAULT_FEE,
      feeCurrency: 'QP',
      lastUpdated: new Date(),
      feeSource: 'default',
      minFee: 0.00001,
      maxFee: 0.001,
    });

    // IAG - Iagon chain
    this.feeInfo.set('iag', {
      chain: 'iag',
      defaultFee: this.IAG_DEFAULT_FEE,
      currentFee: this.IAG_DEFAULT_FEE,
      feeCurrency: 'IAG',
      lastUpdated: new Date(),
      feeSource: 'default',
      minFee: 0.0001,
      maxFee: 0.01,
    });

    // ERGO - default 0.01, but miners can change it
    this.feeInfo.set('ergo', {
      chain: 'ergo',
      defaultFee: this.ERGO_DEFAULT_FEE,
      currentFee: this.ERGO_DEFAULT_FEE,
      feeCurrency: 'ERG',
      lastUpdated: new Date(),
      feeSource: 'default',
      minFee: 0.001,
      maxFee: 0.1,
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
      // Update QP chain fee (cheapest chain, main option)
      await this.updateQPFee();
      
      // Update ERGO fee (miners can change it from default 0.01)
      await this.updateErgoFee();
      
      // Update IAG fee
      await this.updateIAGFee();
      
      // Update other chain fees
      await this.updateOtherChainFees();
    } catch (error) {
      console.error('Error updating dynamic fees:', error);
    }
  }
  
  /**
   * Update IAG fee
   */
  private async updateIAGFee(): Promise<void> {
    try {
      const iagFeeInfo = this.feeInfo.get('iag');
      if (!iagFeeInfo) return;

      // Query IAG network for current fee
      const currentFee = await this.queryIAGNetworkFee();
      
      if (currentFee && currentFee !== iagFeeInfo.currentFee) {
        if (!iagFeeInfo.feeHistory) {
          iagFeeInfo.feeHistory = [];
        }
        iagFeeInfo.feeHistory.push({
          fee: currentFee,
          timestamp: new Date(),
          source: 'network',
        });

        if (iagFeeInfo.feeHistory.length > 100) {
          iagFeeInfo.feeHistory = iagFeeInfo.feeHistory.slice(-100);
        }

        iagFeeInfo.currentFee = currentFee;
        iagFeeInfo.lastUpdated = new Date();
        this.feeInfo.set('iag', iagFeeInfo);
      }
    } catch (error) {
      console.error('Error updating IAG fee:', error);
    }
  }
  
  /**
   * Query IAG network for current fee
   */
  private async queryIAGNetworkFee(): Promise<number | null> {
    try {
      // In production, would query IAG network API
      const iagFeeInfo = this.feeInfo.get('iag');
      return iagFeeInfo?.currentFee || this.IAG_DEFAULT_FEE;
    } catch (error) {
      console.error('Error querying IAG network fee:', error);
      return null;
    }
  }

  /**
   * Update ERGO fee (miners can change it from default 0.01)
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
   * Update QP chain fee (cheapest chain)
   */
  private async updateQPFee(): Promise<void> {
    try {
      const qpFeeInfo = this.feeInfo.get('qp');
      if (!qpFeeInfo) return;

      // Query QP network for current fee
      const currentFee = await this.queryQPNetworkFee();
      
      if (currentFee && currentFee !== qpFeeInfo.currentFee) {
        if (!qpFeeInfo.feeHistory) {
          qpFeeInfo.feeHistory = [];
        }
        qpFeeInfo.feeHistory.push({
          fee: currentFee,
          timestamp: new Date(),
          source: 'network',
        });

        if (qpFeeInfo.feeHistory.length > 100) {
          qpFeeInfo.feeHistory = qpFeeInfo.feeHistory.slice(-100);
        }

        qpFeeInfo.currentFee = currentFee;
        qpFeeInfo.lastUpdated = new Date();
        this.feeInfo.set('qp', qpFeeInfo);
      }
    } catch (error) {
      console.error('Error updating QP fee:', error);
    }
  }
  
  /**
   * Query QP network for current fee
   */
  private async queryQPNetworkFee(): Promise<number | null> {
    try {
      // In production, would query QP network API
      const qpFeeInfo = this.feeInfo.get('qp');
      return qpFeeInfo?.currentFee || this.QP_DEFAULT_FEE;
    } catch (error) {
      console.error('Error querying QP network fee:', error);
      return null;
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
   * Get QP chain fee info (cheapest chain, main option)
   */
  async getQPFeeInfo(): Promise<QPFeeInfo | null> {
    const feeInfo = this.feeInfo.get('qp');
    return feeInfo as QPFeeInfo | null;
  }

  /**
   * Get IAG fee info
   */
  async getIAGFeeInfo(): Promise<IAGFeeInfo | null> {
    const feeInfo = this.feeInfo.get('iag');
    return feeInfo as IAGFeeInfo | null;
  }

  /**
   * Get ERGO fee info (with dynamic tracking)
   */
  async getErgoFeeInfo(): Promise<ErgoFeeInfo | null> {
    const feeInfo = this.feeInfo.get('ergo');
    return feeInfo as ErgoFeeInfo | null;
  }
  
  /**
   * Get cheapest chain (QP is the main option)
   */
  async getCheapestChain(): Promise<{ chain: string; fee: number }> {
    const qpFee = await this.getChainFee('qp');
    const iagFee = await this.getChainFee('iag');
    const ergoFee = await this.getChainFee('ergo');
    
    // QP chain is the cheapest chain and main option
    const chains = [
      { chain: 'qp', fee: qpFee },
      { chain: 'iag', fee: iagFee },
      { chain: 'ergo', fee: ergoFee },
    ];
    
    chains.sort((a, b) => a.fee - b.fee);
    return chains[0]; // QP should be cheapest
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


