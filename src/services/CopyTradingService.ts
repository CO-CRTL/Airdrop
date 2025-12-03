/**
 * CopyTradingService - Handles copy trading functionality
 * 
 * Features:
 * - Copy: Copy whole wallet (all trades)
 * - Call: Apply to x402 (single transaction)
 * - AI-based transaction registration: Any AI can register on-chain transactions
 * - On-chain actions from wallets trigger mirror trades
 */

export interface CopyTradeSettings {
  walletAddress: string;
  autoCopy: boolean; // Automatically copy all trades
  notifyOnCopy: boolean; // Notify when trades are copied
  royalties?: number; // Royalty percentage (0-100)
}

export interface CallTrade {
  transactionHash: string;
  tokenSymbol: string;
  amount: number;
  action: 'buy' | 'sell';
  timestamp: Date;
}

export interface OnChainTransaction {
  walletAddress: string;
  transactionHash: string;
  chain: string;
  type: 'buy' | 'sell' | 'swap' | 'stake' | 'unstake' | 'transfer';
  tokenIn?: string;
  tokenOut?: string;
  amountIn?: number;
  amountOut?: number;
  registeredBy: string; // AI service name (e.g., 'openai', 'anthropic', 'custom-ai')
  timestamp: string;
}

class CopyTradingService {
  private static instance: CopyTradingService;
  private copySettings: Map<string, CopyTradeSettings> = new Map();
  private copiedTrades: Map<string, CallTrade[]> = new Map(); // userId -> trades
  private registeredTransactions: Map<string, OnChainTransaction> = new Map(); // txHash -> transaction
  private mirrorTrades: Map<string, OnChainTransaction[]> = new Map(); // followerWallet -> trades

  private constructor() {}

  public static getInstance(): CopyTradingService {
    if (!CopyTradingService.instance) {
      CopyTradingService.instance = new CopyTradingService();
    }
    return CopyTradingService.instance;
  }

  /**
   * Copy whole wallet (all trades)
   */
  async copyWallet(params: {
    userId: string;
    sourceWalletAddress: string;
    autoCopy?: boolean;
    notifyOnCopy?: boolean;
    royalties?: number;
  }): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const settings: CopyTradeSettings = {
        walletAddress: params.sourceWalletAddress,
        autoCopy: params.autoCopy ?? false,
        notifyOnCopy: params.notifyOnCopy ?? true,
        royalties: params.royalties,
      };

      this.copySettings.set(params.userId, settings);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to copy wallet',
      };
    }
  }

  /**
   * Call a transaction (apply to x402)
   */
  async callTransaction(params: {
    userId: string;
    transactionHash: string;
    tokenSymbol: string;
    amount: number;
    action: 'buy' | 'sell';
  }): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const callTrade: CallTrade = {
        transactionHash: params.transactionHash,
        tokenSymbol: params.tokenSymbol,
        amount: params.amount,
        action: params.action,
        timestamp: new Date(),
      };

      const trades = this.copiedTrades.get(params.userId) || [];
      trades.push(callTrade);
      this.copiedTrades.set(params.userId, trades);

      // Apply to x402 if user has cloud connection
      const X402AcceptService = require('./X402AcceptService').default;
      const x402Service = X402AcceptService.getInstance();
      const hasCloud = await x402Service.hasCloudConnection(params.userId);

      if (!hasCloud) {
        return {
          success: false,
          error: 'Cloud connection required for x402',
        };
      }

      // Check if token should be accepted
      const shouldAccept = await x402Service.shouldAcceptToken(params.userId, {
        tokenId: params.transactionHash,
        tokenSymbol: params.tokenSymbol,
        chain: 'qp', // Default to QP chain
      });

      if (!shouldAccept.accepted) {
        return {
          success: false,
          error: shouldAccept.reason || 'Token not accepted',
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to call transaction',
      };
    }
  }

  /**
   * Get copy settings for a user
   */
  async getCopySettings(userId: string): Promise<CopyTradeSettings | null> {
    return this.copySettings.get(userId) || null;
  }

  /**
   * Get copied trades for a user
   */
  async getCopiedTrades(userId: string): Promise<CallTrade[]> {
    return this.copiedTrades.get(userId) || [];
  }

  /**
   * Stop copying wallet
   */
  async stopCopying(userId: string): Promise<void> {
    this.copySettings.delete(userId);
  }

  /**
   * Update copy settings
   */
  async updateCopySettings(
    userId: string,
    updates: Partial<CopyTradeSettings>
  ): Promise<void> {
    const current = await this.getCopySettings(userId);
    if (current) {
      const updated = { ...current, ...updates };
      this.copySettings.set(userId, updated);
    }
  }

  /**
   * Register on-chain transaction from any AI
   * AI services can register transactions they detect on-chain
   */
  async registerAITransaction(params: {
    walletAddress: string;
    transactionHash: string;
    chain: string;
    type: OnChainTransaction['type'];
    tokenIn?: string;
    tokenOut?: string;
    amountIn?: number;
    amountOut?: number;
    aiServiceName: string; // Name of the AI service registering this
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const transaction: OnChainTransaction = {
        walletAddress: params.walletAddress,
        transactionHash: params.transactionHash,
        chain: params.chain,
        type: params.type,
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        amountIn: params.amountIn,
        amountOut: params.amountOut,
        registeredBy: params.aiServiceName,
        timestamp: new Date().toISOString(),
      };

      this.registeredTransactions.set(params.transactionHash, transaction);

      // Check if any wallets are copying this wallet and trigger mirror trades
      await this.processMirrorTrades(params.walletAddress, transaction);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register transaction',
      };
    }
  }

  /**
   * Process mirror trades for followers
   */
  private async processMirrorTrades(
    leaderWallet: string,
    transaction: OnChainTransaction
  ): Promise<void> {
    // Find all users copying this wallet
    const followers = Array.from(this.copySettings.entries()).filter(
      ([_, settings]) => settings.walletAddress === leaderWallet && settings.autoCopy
    );

    for (const [userId, settings] of followers) {
      // Only mirror buy/sell/swap transactions
      if (!['buy', 'sell', 'swap'].includes(transaction.type)) {
        continue;
      }

      // Create mirror trade
      const mirrorTrades = this.mirrorTrades.get(userId) || [];
      mirrorTrades.push(transaction);
      this.mirrorTrades.set(userId, mirrorTrades);

      // In production, would execute the actual mirror trade on-chain
      // For now, just record it
    }
  }

  /**
   * Get registered transactions for a wallet
   */
  getWalletTransactions(walletAddress: string): OnChainTransaction[] {
    return Array.from(this.registeredTransactions.values()).filter(
      t => t.walletAddress === walletAddress
    );
  }

  /**
   * Get mirror trades for a user
   */
  getMirrorTrades(userId: string): OnChainTransaction[] {
    return this.mirrorTrades.get(userId) || [];
  }
}

export default CopyTradingService.getInstance();

