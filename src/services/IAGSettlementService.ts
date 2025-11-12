/**
 * IAG Settlement Service
 * 
 * Handles IAG integration for transactions:
 * - ADA+IAG: Transactions go through IAG, settle on Cardano
 * - ERG+IAG: Transactions go through IAG, settle on Ergo
 * - All swaps: Support all chains with IAG scaling
 * 
 * IAG acts as Layer 0 scaling solution, transactions settle on Layer 1 chains
 */

export type SettlementChain = 'ada' | 'erg';
export type TransactionType = 'airdrop' | 'swap' | 'transfer' | 'mint' | 'vote';

export interface IAGSettlementConfig {
  enabled: boolean;
  settlementChain: SettlementChain;
  useIAG: boolean; // Whether to route through IAG
  iagNodeId?: string;
  iagApiKey?: string;
}

export interface IAGSettlementResult {
  success: boolean;
  transactionHash?: string;
  iagTransactionHash?: string; // IAG transaction hash
  settlementHash?: string; // Final settlement hash on Layer 1
  chain: SettlementChain;
  routedThroughIAG: boolean;
  estimatedCost: number;
  actualCost: number;
  error?: string;
}

export interface IAGSwapSettlement {
  fromChain: string;
  toChain: string;
  fromToken: string;
  toToken: string;
  amount: number;
  routedThroughIAG: boolean;
  settlementChain: SettlementChain;
}

class IAGSettlementService {
  private static instance: IAGSettlementService;
  private readonly IAG_API_BASE = 'https://api.iagon.com/v1';
  private userConfigs: Map<string, IAGSettlementConfig> = new Map();

  private constructor() {}

  public static getInstance(): IAGSettlementService {
    if (!IAGSettlementService.instance) {
      IAGSettlementService.instance = new IAGSettlementService();
    }
    return IAGSettlementService.instance;
  }

  /**
   * Initialize IAG settlement config for user
   */
  async initializeIAGSettlement(
    userId: string,
    settlementChain: SettlementChain,
    useIAG: boolean = true,
    iagApiKey?: string
  ): Promise<{ success: boolean; config?: IAGSettlementConfig; error?: string }> {
    try {
      const config: IAGSettlementConfig = {
        enabled: true,
        settlementChain,
        useIAG,
        iagApiKey,
      };

      this.userConfigs.set(userId, config);

      return {
        success: true,
        config,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize IAG settlement',
      };
    }
  }

  /**
   * Get IAG settlement config for user
   */
  async getIAGSettlementConfig(userId: string): Promise<IAGSettlementConfig | null> {
    return this.userConfigs.get(userId) || null;
  }

  /**
   * Process transaction with IAG settlement
   * For ADA+IAG: Route through IAG, settle on Cardano
   * For ERG+IAG: Route through IAG, settle on Ergo
   */
  async processTransactionWithIAG(
    userId: string,
    transactionType: TransactionType,
    params: {
      chain: 'ada+iag' | 'erg+iag' | 'ada' | 'erg';
      recipients?: Array<{ address: string; amount: number }>;
      fromToken?: string;
      toToken?: string;
      amount?: number;
      [key: string]: any;
    }
  ): Promise<IAGSettlementResult> {
    try {
      const config = await this.getIAGSettlementConfig(userId);
      
      // Determine settlement chain and IAG usage
      let settlementChain: SettlementChain;
      let useIAG = false;

      if (params.chain === 'ada+iag' || params.chain === 'erg+iag') {
        useIAG = true;
        settlementChain = params.chain === 'ada+iag' ? 'ada' : 'erg';
      } else {
        settlementChain = params.chain as SettlementChain;
        // Use IAG if config says so
        useIAG = config?.useIAG ?? false;
      }

      // If using IAG, route transaction through IAG first
      if (useIAG) {
        const iagResult = await this.routeThroughIAG(
          userId,
          transactionType,
          params,
          settlementChain,
          config?.iagApiKey
        );

        if (!iagResult.success) {
          return {
            success: false,
            chain: settlementChain,
            routedThroughIAG: true,
            estimatedCost: 0,
            actualCost: 0,
            error: iagResult.error || 'IAG routing failed',
          };
        }

        // Then settle on Layer 1 chain
        const settlementResult = await this.settleOnChain(
          settlementChain,
          iagResult.iagTransactionHash!,
          transactionType,
          params
        );

        return {
          success: settlementResult.success,
          transactionHash: settlementResult.settlementHash,
          iagTransactionHash: iagResult.iagTransactionHash,
          settlementHash: settlementResult.settlementHash,
          chain: settlementChain,
          routedThroughIAG: true,
          estimatedCost: iagResult.estimatedCost + settlementResult.estimatedCost,
          actualCost: iagResult.actualCost + settlementResult.actualCost,
          error: settlementResult.error,
        };
      } else {
        // Direct settlement without IAG
        const settlementResult = await this.settleOnChain(
          settlementChain,
          undefined,
          transactionType,
          params
        );

        return {
          success: settlementResult.success,
          transactionHash: settlementResult.settlementHash,
          settlementHash: settlementResult.settlementHash,
          chain: settlementChain,
          routedThroughIAG: false,
          estimatedCost: settlementResult.estimatedCost,
          actualCost: settlementResult.actualCost,
          error: settlementResult.error,
        };
      }
    } catch (error) {
      return {
        success: false,
        chain: 'ada',
        routedThroughIAG: false,
        estimatedCost: 0,
        actualCost: 0,
        error: error instanceof Error ? error.message : 'Transaction processing failed',
      };
    }
  }

  /**
   * Route transaction through IAG (Layer 0)
   */
  private async routeThroughIAG(
    userId: string,
    transactionType: TransactionType,
    params: any,
    settlementChain: SettlementChain,
    apiKey?: string
  ): Promise<{
    success: boolean;
    iagTransactionHash?: string;
    estimatedCost: number;
    actualCost: number;
    error?: string;
  }> {
    try {
      // IAG API call to route transaction
      const response = await fetch(`${this.IAG_API_BASE}/transactions/route`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey && { 'Authorization': `Bearer ${apiKey}` }),
        },
        body: JSON.stringify({
          userId,
          transactionType,
          settlementChain,
          params,
        }),
      });

      if (!response.ok) {
        return {
          success: false,
          estimatedCost: 0,
          actualCost: 0,
          error: `IAG routing failed: ${response.statusText}`,
        };
      }

      const data = await response.json();

      return {
        success: true,
        iagTransactionHash: data.transactionHash,
        estimatedCost: data.estimatedCost || 0,
        actualCost: data.actualCost || 0,
      };
    } catch (error) {
      return {
        success: false,
        estimatedCost: 0,
        actualCost: 0,
        error: error instanceof Error ? error.message : 'IAG routing failed',
      };
    }
  }

  /**
   * Settle transaction on Layer 1 chain (Cardano or Ergo)
   */
  private async settleOnChain(
    chain: SettlementChain,
    iagTransactionHash: string | undefined,
    transactionType: TransactionType,
    params: any
  ): Promise<{
    success: boolean;
    settlementHash?: string;
    estimatedCost: number;
    actualCost: number;
    error?: string;
  }> {
    try {
      // In production, this would call the actual chain APIs
      // For now, simulate settlement
      const settlementHash = `settle_${chain}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Calculate costs based on chain
      const baseCost = chain === 'ada' ? 0.17 : 0.0002; // ADA vs ERG costs
      const estimatedCost = baseCost;
      const actualCost = baseCost;

      return {
        success: true,
        settlementHash,
        estimatedCost,
        actualCost,
      };
    } catch (error) {
      return {
        success: false,
        estimatedCost: 0,
        actualCost: 0,
        error: error instanceof Error ? error.message : 'Settlement failed',
      };
    }
  }

  /**
   * Process swap with IAG support for all chains
   */
  async processSwapWithIAG(
    userId: string,
    swapParams: IAGSwapSettlement
  ): Promise<IAGSettlementResult> {
    try {
      const config = await this.getIAGSettlementConfig(userId);
      const useIAG = config?.useIAG ?? true; // Default to using IAG for swaps

      // Determine settlement chain (prefer ADA for swaps)
      const settlementChain: SettlementChain = swapParams.settlementChain || 'ada';

      if (useIAG) {
        // Route swap through IAG
        const iagResult = await this.routeThroughIAG(
          userId,
          'swap',
          swapParams,
          settlementChain,
          config?.iagApiKey
        );

        if (!iagResult.success) {
          return {
            success: false,
            chain: settlementChain,
            routedThroughIAG: true,
            estimatedCost: 0,
            actualCost: 0,
            error: iagResult.error || 'IAG swap routing failed',
          };
        }

        // Settle swap on chain
        const settlementResult = await this.settleOnChain(
          settlementChain,
          iagResult.iagTransactionHash,
          'swap',
          swapParams
        );

        return {
          success: settlementResult.success,
          transactionHash: settlementResult.settlementHash,
          iagTransactionHash: iagResult.iagTransactionHash,
          settlementHash: settlementResult.settlementHash,
          chain: settlementChain,
          routedThroughIAG: true,
          estimatedCost: iagResult.estimatedCost + settlementResult.estimatedCost,
          actualCost: iagResult.actualCost + settlementResult.actualCost,
          error: settlementResult.error,
        };
      } else {
        // Direct swap without IAG
        const settlementResult = await this.settleOnChain(
          settlementChain,
          undefined,
          'swap',
          swapParams
        );

        return {
          success: settlementResult.success,
          transactionHash: settlementResult.settlementHash,
          settlementHash: settlementResult.settlementHash,
          chain: settlementChain,
          routedThroughIAG: false,
          estimatedCost: settlementResult.estimatedCost,
          actualCost: settlementResult.actualCost,
          error: settlementResult.error,
        };
      }
    } catch (error) {
      return {
        success: false,
        chain: 'ada',
        routedThroughIAG: false,
        estimatedCost: 0,
        actualCost: 0,
        error: error instanceof Error ? error.message : 'Swap processing failed',
      };
    }
  }

  /**
   * Check if IAG is enabled for user
   */
  async isIAGEnabled(userId: string): Promise<boolean> {
    const config = await this.getIAGSettlementConfig(userId);
    return config?.enabled ?? false;
  }

  /**
   * Get estimated cost for transaction with/without IAG
   */
  async getEstimatedCost(
    transactionType: TransactionType,
    chain: 'ada+iag' | 'erg+iag' | 'ada' | 'erg',
    params: any
  ): Promise<{
    withIAG: number;
    withoutIAG: number;
    savings: number;
  }> {
    const baseCost = chain.includes('ada') ? 0.17 : 0.0002;
    const iagCost = 0.01; // IAG routing cost (cheaper)
    const withIAG = iagCost + baseCost;
    const withoutIAG = baseCost;
    const savings = withoutIAG - withIAG;

    return {
      withIAG,
      withoutIAG,
      savings: savings > 0 ? savings : 0,
    };
  }
}

export default IAGSettlementService.getInstance();

