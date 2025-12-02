/**
 * Copy Trading Service
 * 
 * Features:
 * - Nunet and Talos register on-chain transactions
 * - On-chain actions from wallets trigger the same move to mirror trade
 * - Copy trading across wallets
 */

export interface CopyTradingConfig {
  id: string;
  followerWallet: string; // Wallet that wants to copy
  leaderWallet: string; // Wallet to copy from
  enabled: boolean;
  copyPercentage: number; // 0-100, percentage of trades to copy
  maxAmount?: number; // Maximum amount per trade
  minAmount?: number; // Minimum amount per trade
  allowedTokens?: string[]; // Only copy trades for these tokens
  excludedTokens?: string[]; // Don't copy trades for these tokens
  createdAt: string;
  lastCopiedAt?: string;
  totalCopied: number;
  totalProfit?: number;
}

export interface OnChainTransaction {
  id: string;
  walletAddress: string;
  transactionHash: string;
  chain: string;
  type: 'buy' | 'sell' | 'swap' | 'stake' | 'unstake' | 'transfer';
  tokenIn?: string;
  tokenOut?: string;
  amountIn?: number;
  amountOut?: number;
  timestamp: string;
  blockNumber?: number;
  registeredBy: 'nunet' | 'talos' | 'manual';
}

export interface MirrorTrade {
  id: string;
  originalTransactionId: string;
  originalWallet: string;
  followerWallet: string;
  copiedTransactionHash?: string;
  status: 'pending' | 'executed' | 'failed' | 'skipped';
  copiedAt?: string;
  amount: number;
  token: string;
  chain: string;
  error?: string;
}

class CopyTradingService {
  private static instance: CopyTradingService;
  private configs: Map<string, CopyTradingConfig> = new Map();
  private transactions: Map<string, OnChainTransaction> = new Map();
  private mirrorTrades: Map<string, MirrorTrade> = new Map();
  private nunetEnabled: boolean = false;
  private talosEnabled: boolean = false;

  private constructor() {}

  public static getInstance(): CopyTradingService {
    if (!CopyTradingService.instance) {
      CopyTradingService.instance = new CopyTradingService();
    }
    return CopyTradingService.instance;
  }

  /**
   * Enable Nunet integration
   */
  enableNunet(): void {
    this.nunetEnabled = true;
  }

  /**
   * Enable Talos integration
   */
  enableTalos(): void {
    this.talosEnabled = true;
  }

  /**
   * Register on-chain transaction from Nunet or Talos
   */
  async registerTransaction(params: {
    walletAddress: string;
    transactionHash: string;
    chain: string;
    type: OnChainTransaction['type'];
    tokenIn?: string;
    tokenOut?: string;
    amountIn?: number;
    amountOut?: number;
    blockNumber?: number;
    registeredBy: 'nunet' | 'talos';
  }): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      if (params.registeredBy === 'nunet' && !this.nunetEnabled) {
        return { success: false, error: 'Nunet not enabled' };
      }

      if (params.registeredBy === 'talos' && !this.talosEnabled) {
        return { success: false, error: 'Talos not enabled' };
      }

      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const transaction: OnChainTransaction = {
        id: transactionId,
        walletAddress: params.walletAddress,
        transactionHash: params.transactionHash,
        chain: params.chain,
        type: params.type,
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        amountIn: params.amountIn,
        amountOut: params.amountOut,
        timestamp: new Date().toISOString(),
        blockNumber: params.blockNumber,
        registeredBy: params.registeredBy,
      };

      this.transactions.set(transactionId, transaction);

      // Check if any wallets are copying this wallet
      await this.processCopyTrading(params.walletAddress, transaction);

      return { success: true, transactionId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register transaction',
      };
    }
  }

  /**
   * Process copy trading for a transaction
   */
  private async processCopyTrading(
    leaderWallet: string,
    transaction: OnChainTransaction
  ): Promise<void> {
    // Find all configs that follow this wallet
    const followerConfigs = Array.from(this.configs.values()).filter(
      c => c.leaderWallet === leaderWallet && c.enabled
    );

    for (const config of followerConfigs) {
      // Check if we should copy this trade
      if (!this.shouldCopyTrade(config, transaction)) {
        continue;
      }

      // Create mirror trade
      await this.createMirrorTrade(config, transaction);
    }
  }

  /**
   * Check if a trade should be copied
   */
  private shouldCopyTrade(
    config: CopyTradingConfig,
    transaction: OnChainTransaction
  ): boolean {
    // Only copy buy/sell/swap transactions
    if (!['buy', 'sell', 'swap'].includes(transaction.type)) {
      return false;
    }

    // Check copy percentage (random chance)
    const shouldCopy = Math.random() * 100 <= config.copyPercentage;
    if (!shouldCopy) {
      return false;
    }

    // Check token filters
    const token = transaction.tokenOut || transaction.tokenIn;
    if (!token) {
      return false;
    }

    if (config.allowedTokens && config.allowedTokens.length > 0) {
      if (!config.allowedTokens.includes(token)) {
        return false;
      }
    }

    if (config.excludedTokens && config.excludedTokens.includes(token)) {
      return false;
    }

    // Check amount limits
    const amount = transaction.amountIn || transaction.amountOut || 0;
    if (config.maxAmount && amount > config.maxAmount) {
      return false;
    }

    if (config.minAmount && amount < config.minAmount) {
      return false;
    }

    return true;
  }

  /**
   * Create a mirror trade
   */
  private async createMirrorTrade(
    config: CopyTradingConfig,
    originalTransaction: OnChainTransaction
  ): Promise<void> {
    try {
      const mirrorTradeId = `mirror_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const mirrorTrade: MirrorTrade = {
        id: mirrorTradeId,
        originalTransactionId: originalTransaction.id,
        originalWallet: originalTransaction.walletAddress,
        followerWallet: config.followerWallet,
        status: 'pending',
        amount: originalTransaction.amountIn || originalTransaction.amountOut || 0,
        token: originalTransaction.tokenOut || originalTransaction.tokenIn || '',
        chain: originalTransaction.chain,
      };

      this.mirrorTrades.set(mirrorTradeId, mirrorTrade);

      // Execute the mirror trade
      await this.executeMirrorTrade(mirrorTrade, config);
    } catch (error) {
      console.error('Error creating mirror trade:', error);
    }
  }

  /**
   * Execute a mirror trade
   */
  private async executeMirrorTrade(
    mirrorTrade: MirrorTrade,
    config: CopyTradingConfig
  ): Promise<void> {
    try {
      // In production, would execute the actual trade on-chain
      // For now, simulate execution

      mirrorTrade.status = 'executed';
      mirrorTrade.copiedAt = new Date().toISOString();
      mirrorTrade.copiedTransactionHash = `copied_tx_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;

      this.mirrorTrades.set(mirrorTrade.id, mirrorTrade);

      // Update config stats
      config.lastCopiedAt = new Date().toISOString();
      config.totalCopied += 1;
      this.configs.set(config.id, config);
    } catch (error) {
      mirrorTrade.status = 'failed';
      mirrorTrade.error = error instanceof Error ? error.message : 'Execution failed';
      this.mirrorTrades.set(mirrorTrade.id, mirrorTrade);
    }
  }

  /**
   * Create copy trading config
   */
  async createConfig(params: {
    followerWallet: string;
    leaderWallet: string;
    copyPercentage: number;
    maxAmount?: number;
    minAmount?: number;
    allowedTokens?: string[];
    excludedTokens?: string[];
  }): Promise<{ success: boolean; config?: CopyTradingConfig; error?: string }> {
    try {
      if (params.copyPercentage < 0 || params.copyPercentage > 100) {
        return { success: false, error: 'Copy percentage must be between 0 and 100' };
      }

      const configId = `config_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const config: CopyTradingConfig = {
        id: configId,
        followerWallet: params.followerWallet,
        leaderWallet: params.leaderWallet,
        enabled: true,
        copyPercentage: params.copyPercentage,
        maxAmount: params.maxAmount,
        minAmount: params.minAmount,
        allowedTokens: params.allowedTokens,
        excludedTokens: params.excludedTokens,
        createdAt: new Date().toISOString(),
        totalCopied: 0,
      };

      this.configs.set(configId, config);

      return { success: true, config };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create config',
      };
    }
  }

  /**
   * Get configs for a follower wallet
   */
  getFollowerConfigs(followerWallet: string): CopyTradingConfig[] {
    return Array.from(this.configs.values()).filter(
      c => c.followerWallet === followerWallet
    );
  }

  /**
   * Get configs for a leader wallet
   */
  getLeaderConfigs(leaderWallet: string): CopyTradingConfig[] {
    return Array.from(this.configs.values()).filter(
      c => c.leaderWallet === leaderWallet
    );
  }

  /**
   * Enable/disable a config
   */
  setConfigEnabled(configId: string, enabled: boolean): void {
    const config = this.configs.get(configId);
    if (config) {
      config.enabled = enabled;
      this.configs.set(configId, config);
    }
  }

  /**
   * Get mirror trades for a wallet
   */
  getMirrorTrades(walletAddress: string): MirrorTrade[] {
    return Array.from(this.mirrorTrades.values()).filter(
      t => t.followerWallet === walletAddress || t.originalWallet === walletAddress
    );
  }

  /**
   * Get transactions for a wallet
   */
  getWalletTransactions(walletAddress: string): OnChainTransaction[] {
    return Array.from(this.transactions.values()).filter(
      t => t.walletAddress === walletAddress
    );
  }
}

export default CopyTradingService.getInstance();

