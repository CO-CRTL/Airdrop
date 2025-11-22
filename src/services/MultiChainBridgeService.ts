/**
 * Multi-Chain Bridge Service
 * Supports all bridges + allows users to add their own custom bridges
 * Chains stay on their native chain (no burn/sweep)
 * Chains can plug themselves in and people add it if they want
 * ZK proofs for all bridge transactions
 */

import ZKProofService, { ZKProofResult } from './ZKProofService';

export interface ChainBridge {
  id: string;
  chainId: string;
  chainName: string;
  type: 'eutxo' | 'account' | 'utxo' | 'hybrid';
  bridgeProtocol: string; // e.g., 'rosen', 'wanchain', 'custom', 'user_defined'
  apiEndpoint: string;
  isPluggable: boolean; // Can be added dynamically
  isCustom: boolean; // User-defined bridge
  addedBy?: string; // User ID who added this bridge
  cost: number; // 0 = free to add
  supportedAssets: string[];
  transactionSpeed: 'fast' | 'medium' | 'slow';
  fees: {
    base: number;
    percentage: number;
  };
  status: 'active' | 'pending' | 'inactive';
  description?: string;
  website?: string;
  verified: boolean; // Verified bridges vs user-added
}

export interface BridgeConnection {
  fromChain: string;
  toChain: string;
  bridgeProtocol: string;
  bridgeId: string;
  status: 'active' | 'pending' | 'inactive';
  cost: number; // 0 = free
  estimatedTime: string;
  fees: {
    base: number;
    percentage: number;
  };
}

export interface CustomBridgeRequest {
  chainId: string;
  chainName: string;
  bridgeProtocol: string;
  apiEndpoint: string;
  description?: string;
  website?: string;
  supportedAssets: string[];
  addedBy: string;
}

export interface BridgeTransaction {
  id: string;
  fromChain: string;
  toChain: string;
  fromAsset: string;
  toAsset: string;
  fromAmount: number;
  toAmount: number;
  bridgeId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHash?: string;
  estimatedTime?: string;
  createdAt: string;
  completedAt?: string;
  zkProof?: ZKProofResult; // ZK proof for bridge verification
}

class MultiChainBridgeService {
  private static instance: MultiChainBridgeService;
  private bridges: Map<string, ChainBridge> = new Map();
  private connections: Map<string, BridgeConnection> = new Map();
  private transactions: Map<string, BridgeTransaction> = new Map();
  private customBridges: Map<string, ChainBridge> = new Map(); // User-added bridges
  private zkProofService: ZKProofService;

  private constructor() {
    this.initializeDefaultBridges();
    this.zkProofService = ZKProofService.getInstance();
  }

  public static getInstance(): MultiChainBridgeService {
    if (!MultiChainBridgeService.instance) {
      MultiChainBridgeService.instance = new MultiChainBridgeService();
    }
    return MultiChainBridgeService.instance;
  }

  /**
   * Initialize default bridges (all major blockchains)
   */
  private initializeDefaultBridges(): void {
    // EUTXO Chains (Core)
    this.addBridge({
      id: 'cardano',
      chainId: 'cardano',
      chainName: 'Cardano',
      type: 'eutxo',
      bridgeProtocol: 'native',
      apiEndpoint: 'https://api.cardano.org',
      isPluggable: false,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ADA', 'CO', 'PY', 'SNEK', 'HOSKY', 'MIN', 'SUNDAE'],
      transactionSpeed: 'medium',
      fees: { base: 0.17, percentage: 0 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'ergo',
      chainId: 'ergo',
      chainName: 'Ergo',
      type: 'eutxo',
      bridgeProtocol: 'native',
      apiEndpoint: 'https://api.ergoplatform.com',
      isPluggable: false,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ERG', 'CO', 'PY'],
      transactionSpeed: 'fast',
      fees: { base: 0.001, percentage: 0 },
      status: 'active',
      verified: true
    });

    // Major Account-Based Chains
    this.addBridge({
      id: 'ethereum',
      chainId: 'ethereum',
      chainName: 'Ethereum',
      type: 'account',
      bridgeProtocol: 'rosen',
      apiEndpoint: 'https://api.ethereum.org',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ETH', 'USDT', 'USDC', 'DAI', 'WBTC'],
      transactionSpeed: 'slow',
      fees: { base: 0.01, percentage: 0.1 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'polygon',
      chainId: 'polygon',
      chainName: 'Polygon',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.polygon.io',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['MATIC', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.001, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'solana',
      chainId: 'solana',
      chainName: 'Solana',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.solana.com',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['SOL', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.00025, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'avalanche',
      chainId: 'avalanche',
      chainName: 'Avalanche',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.avax.network',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['AVAX', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.001, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'arbitrum',
      chainId: 'arbitrum',
      chainName: 'Arbitrum',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.arbitrum.io',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ETH', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.0001, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'optimism',
      chainId: 'optimism',
      chainName: 'Optimism',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.optimism.io',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ETH', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.0001, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    this.addBridge({
      id: 'base',
      chainId: 'base',
      chainName: 'Base',
      type: 'account',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.base.org',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ETH', 'USDT', 'USDC'],
      transactionSpeed: 'fast',
      fees: { base: 0.0001, percentage: 0.05 },
      status: 'active',
      verified: true
    });

    // UTXO Chains
    this.addBridge({
      id: 'bitcoin',
      chainId: 'bitcoin',
      chainName: 'Bitcoin',
      type: 'utxo',
      bridgeProtocol: 'wanchain',
      apiEndpoint: 'https://api.blockchain.info',
      isPluggable: true,
      isCustom: false,
      cost: 0,
      supportedAssets: ['BTC', 'WBTC'],
      transactionSpeed: 'slow',
      fees: { base: 0.0001, percentage: 0.1 },
      status: 'active',
      verified: true
    });

    // Add Iagon bridge for all networks with 0 fees
    this.addBridge({
      id: 'iagon',
      chainId: 'iagon',
      chainName: 'Iagon Bridge',
      type: 'hybrid',
      bridgeProtocol: 'iagon',
      apiEndpoint: 'https://api.iagon.com',
      isPluggable: false,
      isCustom: false,
      cost: 0,
      supportedAssets: ['ALL'], // Supports all assets
      transactionSpeed: 'fast',
      fees: { base: 0, percentage: 0 }, // 0 fees
      status: 'active',
      verified: true,
      description: 'Iagon bridge for all networks with 0 fees',
    });

    // Build connections between all chains
    this.buildBridgeConnections();
    
    // Add Iagon connections for all chains (0 fees)
    const allChains = ['cardano', 'ergo', 'ethereum', 'polygon', 'solana', 'avalanche', 'bitcoin', 'arbitrum', 'optimism', 'base'];
    for (const from of allChains) {
      for (const to of allChains) {
        if (from !== to) {
          this.connections.set(`${from}_${to}`, {
            fromChain: from,
            toChain: to,
            bridgeProtocol: 'iagon',
            bridgeId: 'iagon',
            status: 'active',
            cost: 0,
            estimatedTime: '5-10 min',
            fees: { base: 0, percentage: 0 }, // 0 fees
          });
        }
      }
    }
  }

  /**
   * Add a bridge (for default bridges)
   */
  private addBridge(bridge: ChainBridge): void {
    this.bridges.set(bridge.id, bridge);
  }

  /**
   * Add custom bridge (user-defined)
   */
  async addCustomBridge(request: CustomBridgeRequest): Promise<{
    success: boolean;
    bridge?: ChainBridge;
    error?: string;
  }> {
    try {
      const bridgeId = `custom_${request.chainId}_${Date.now()}`;
      
      const bridge: ChainBridge = {
        id: bridgeId,
        chainId: request.chainId,
        chainName: request.chainName,
        type: 'hybrid', // Default for custom bridges
        bridgeProtocol: request.bridgeProtocol,
        apiEndpoint: request.apiEndpoint,
        isPluggable: true,
        isCustom: true,
        addedBy: request.addedBy,
        cost: 0, // Free to add
        supportedAssets: request.supportedAssets,
        transactionSpeed: 'medium',
        fees: { base: 0.001, percentage: 0.1 }, // Default fees
        status: 'pending', // Needs verification
        description: request.description,
        website: request.website,
        verified: false
      };

      this.customBridges.set(bridgeId, bridge);
      this.bridges.set(bridgeId, bridge);

      // Build connections for new bridge
      this.buildBridgeConnections();

      return {
        success: true,
        bridge
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add custom bridge'
      };
    }
  }

  /**
   * Build bridge connections between all chains
   */
  private buildBridgeConnections(): void {
    const allBridges = Array.from(this.bridges.values());
    
    // Clear existing connections
    this.connections.clear();

    // Create connections between all chains
    for (let i = 0; i < allBridges.length; i++) {
      for (let j = i + 1; j < allBridges.length; j++) {
        const fromBridge = allBridges[i];
        const toBridge = allBridges[j];

        // Determine best bridge protocol for this connection
        const bridgeProtocol = this.selectBridgeProtocol(fromBridge, toBridge);

        const connectionId = `${fromBridge.chainId}_${toBridge.chainId}`;
        const connection: BridgeConnection = {
          fromChain: fromBridge.chainId,
          toChain: toBridge.chainId,
          bridgeProtocol,
          bridgeId: `${fromBridge.id}_${toBridge.id}`,
          status: 'active',
          cost: 0, // Free to use
          estimatedTime: this.estimateBridgeTime(fromBridge, toBridge),
          fees: {
            base: Math.max(fromBridge.fees.base, toBridge.fees.base),
            percentage: Math.max(fromBridge.fees.percentage, toBridge.fees.percentage)
          }
        };

        this.connections.set(connectionId, connection);
      }
    }
  }

  /**
   * Select best bridge protocol for connection
   */
  private selectBridgeProtocol(from: ChainBridge, to: ChainBridge): string {
    // If both are EUTXO, use native protocol
    if (from.type === 'eutxo' && to.type === 'eutxo') {
      return 'native';
    }

    // Prefer Rosen for Cardano/Ergo connections
    if ((from.chainId === 'cardano' || from.chainId === 'ergo') &&
        (to.chainId === 'cardano' || to.chainId === 'ergo')) {
      return 'rosen';
    }

    // Use Wanchain for most cross-chain
    return 'wanchain';
  }

  /**
   * Estimate bridge time
   */
  private estimateBridgeTime(from: ChainBridge, to: ChainBridge): string {
    const speeds = {
      fast: 1,
      medium: 5,
      slow: 15
    };

    const maxTime = Math.max(speeds[from.transactionSpeed], speeds[to.transactionSpeed]);
    return `${maxTime}-${maxTime + 5} minutes`;
  }

  /**
   * Get all bridges
   */
  getAllBridges(): ChainBridge[] {
    return Array.from(this.bridges.values());
  }

  /**
   * Get verified bridges only
   */
  getVerifiedBridges(): ChainBridge[] {
    return Array.from(this.bridges.values()).filter(b => b.verified);
  }

  /**
   * Get custom bridges (user-added)
   */
  getCustomBridges(userId?: string): ChainBridge[] {
    const custom = Array.from(this.customBridges.values());
    if (userId) {
      return custom.filter(b => b.addedBy === userId);
    }
    return custom;
  }

  /**
   * Get bridge by ID
   */
  getBridge(bridgeId: string): ChainBridge | null {
    return this.bridges.get(bridgeId) || null;
  }

  /**
   * Check if wallet is operator on both chains (enables internal bridging)
   * When operator on both chains, can bridge internally (no pool fees, just on-chain fees)
   */
  async isOperatorOnBothChains(
    walletAddress: string,
    fromChain: string,
    toChain: string
  ): Promise<boolean> {
    try {
      // Check if wallet is operator on both chains
      // In production, this would query operator status from chain validators/operators
      const CloudNetworkService = (await import('./CloudNetworkService')).default;
      const cloudService = CloudNetworkService.getInstance();
      
      // Get operators for both chains
      const fromChainOperators = await cloudService.getCloudOperators('default'); // Would need chain-specific cloud
      const toChainOperators = await cloudService.getCloudOperators('default');
      
      // Check if wallet is operator on both chains
      const isOperatorOnFrom = fromChainOperators.some(
        op => op.chains.includes(fromChain) && 
        (op.id === walletAddress || op.name === walletAddress)
      );
      const isOperatorOnTo = toChainOperators.some(
        op => op.chains.includes(toChain) && 
        (op.id === walletAddress || op.name === walletAddress)
      );
      
      return isOperatorOnFrom && isOperatorOnTo;
    } catch (error) {
      console.error('Error checking operator status:', error);
      return false;
    }
  }

  /**
   * Get bridge options with prices
   * Fees are just on-chain fees and dynamic pool fees (no platform fees)
   * Shows fees per pool
   * When operator on both chains, can bridge internally (no pool fees)
   */
  async getBridgeOptionsWithPrices(
    fromChain: string,
    toChain: string,
    amount: number,
    walletAddress?: string // For checking operator status
  ): Promise<Array<{
    id: string;
    name: string;
    onChainFees: number;
    poolFees: number;
    estimatedTime: string;
    isIagon: boolean;
    isInternal: boolean; // Internal bridging (operator on both chains)
    totalCost: number;
    feesPerPool?: Array<{
      poolId: string;
      poolName: string;
      onChainFees: number;
      poolFees: number;
    }>;
  }>> {
    const options: Array<{
      id: string;
      name: string;
      onChainFees: number;
      poolFees: number;
      estimatedTime: string;
      isIagon: boolean;
      isInternal: boolean;
      totalCost: number;
      feesPerPool?: Array<{
        poolId: string;
        poolName: string;
        onChainFees: number;
        poolFees: number;
      }>;
    }> = [];

    // Check if wallet is operator on both chains (enables internal bridging)
    let isInternalBridge = false;
    if (walletAddress) {
      isInternalBridge = await this.isOperatorOnBothChains(walletAddress, fromChain, toChain);
    }

    // If operator on both chains, add internal bridge option (no pool fees, just on-chain fees)
    if (isInternalBridge) {
      const internalOnChainFees = await this.getOnChainFees(fromChain, toChain, amount);
      options.push({
        id: 'internal',
        name: 'Internal Bridge (Your Nodes)',
        onChainFees: internalOnChainFees,
        poolFees: 0, // No pool fees for internal bridging
        estimatedTime: '1-2 min',
        isIagon: false,
        isInternal: true,
        totalCost: internalOnChainFees,
        feesPerPool: [
          {
            poolId: fromChain,
            poolName: `${fromChain} (on-chain)`,
            onChainFees: internalOnChainFees / 2, // Split between chains
            poolFees: 0,
          },
          {
            poolId: toChain,
            poolName: `${toChain} (on-chain)`,
            onChainFees: internalOnChainFees / 2,
            poolFees: 0,
          },
        ],
      });
    }

    // Always include Iagon bridge (just on-chain network fees, pool fees can be 0)
    const iagonOnChainFees = await this.getOnChainFees(fromChain, toChain, amount);
    const iagonPoolFees = await this.getDynamicPoolFees('iagon', amount); // Can be 0 with full validator participation
    options.push({
      id: 'iagon',
      name: 'Iagon Bridge',
      onChainFees: iagonOnChainFees,
      poolFees: iagonPoolFees, // Can be 0 - gravitates to 0 with more validators
      estimatedTime: '5-10 min',
      isIagon: true,
      isInternal: false,
      totalCost: iagonOnChainFees + iagonPoolFees,
      feesPerPool: [
        {
          poolId: 'iagon',
          poolName: 'Iagon Pool',
          onChainFees: iagonOnChainFees,
          poolFees: iagonPoolFees,
        },
      ],
    });

    // Get other bridge options with on-chain and dynamic pool fees
    const connections = this.getBridgeConnections(fromChain, toChain);
    for (const connection of connections) {
      if (connection.bridgeId !== 'iagon' && connection.bridgeId !== 'iagon_iagon') {
        // Try to find bridge by connection bridgeId or chain
        let bridge = this.bridges.get(connection.bridgeId);
        if (!bridge) {
          // Try to find by chain name
          bridge = Array.from(this.bridges.values()).find(
            b => b.chainId === fromChain || b.chainId === toChain
          );
        }
        if (bridge) {
          const onChainFees = await this.getOnChainFees(fromChain, toChain, amount);
          const poolFees = await this.getDynamicPoolFees(connection.bridgeId, amount);
          const totalCost = onChainFees + poolFees;
          
          options.push({
            id: bridge.id,
            name: bridge.chainName,
            onChainFees,
            poolFees,
            estimatedTime: connection.estimatedTime,
            isIagon: false,
            isInternal: false,
            totalCost,
            feesPerPool: [
              {
                poolId: connection.bridgeId,
                poolName: bridge.chainName,
                onChainFees,
                poolFees,
              },
            ],
          });
        }
      }
    }

    return options;
  }

  /**
   * Get on-chain fees for a bridge transaction
   */
  private async getOnChainFees(fromChain: string, toChain: string, amount: number): Promise<number> {
    // On-chain fees are network fees (gas, transaction fees, etc.)
    // These are dynamic based on network conditions
    try {
      // In production, would query actual network fees
      // For now, return estimated on-chain fees
      const baseFees: { [key: string]: number } = {
        'cardano': 0.17,
        'ergo': 0.001,
        'ethereum': 0.01,
        'polygon': 0.001,
        'solana': 0.00025,
        'avalanche': 0.001,
        'bitcoin': 0.0001,
      };
      
      const fromFee = baseFees[fromChain] || 0.001;
      const toFee = baseFees[toChain] || 0.001;
      return fromFee + toFee;
    } catch (error) {
      console.error('Error getting on-chain fees:', error);
      return 0.001; // Default fallback
    }
  }

  /**
   * Get dynamic pool fees for a bridge
   * Pool fees can be 0 - when everyone's validators participate, this becomes a huge incentive
   * Pool fees will gravitate to 0 over time as more validators join
   */
  private async getDynamicPoolFees(bridgeId: string, amount: number): Promise<number> {
    // Dynamic pool fees are based on liquidity pool conditions and validator participation
    // As more validators participate, pool fees gravitate toward 0
    try {
      // In production, would query actual pool fees from the bridge protocol
      // Pool fees decrease as validator participation increases
      // When everyone's validators participate, pool fees can be 0
      const poolFeeRate = 0; // Can be 0, especially with high validator participation
      // In production, this would be calculated based on:
      // - Number of active validators
      // - Pool utilization
      // - Validator incentives (more validators = lower fees toward 0)
      return amount * poolFeeRate;
    } catch (error) {
      console.error('Error getting dynamic pool fees:', error);
      return 0; // Default to 0 (no pool fees)
    }
  }

  /**
   * Get bridge connections
   */
  getBridgeConnections(fromChain?: string, toChain?: string): BridgeConnection[] {
    const allConnections = Array.from(this.connections.values());
    
    if (fromChain && toChain) {
      return allConnections.filter(
        c => c.fromChain === fromChain && c.toChain === toChain
      );
    }
    
    if (fromChain) {
      return allConnections.filter(c => c.fromChain === fromChain);
    }
    
    if (toChain) {
      return allConnections.filter(c => c.toChain === toChain);
    }
    
    return allConnections;
  }

  /**
   * Bridge from multiple chains to one chain at once (same way as pool staking)
   */
  async bridgeMultipleChainsToOne(
    userId: string,
    fromChains: Array<{
      chain: string;
      asset: string;
      amount: number;
    }>,
    toChain: string,
    toAsset: string
  ): Promise<{
    success: boolean;
    transactions?: BridgeTransaction[];
    batchId?: string;
    error?: string;
  }> {
    try {
      const batchId = `batch_bridge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const transactions: BridgeTransaction[] = [];

      // Create bridge transactions for each chain in parallel
      const bridgePromises = fromChains.map(async (from) => {
        const result = await this.createBridgeTransaction(
          userId,
          from.chain,
          toChain,
          from.asset,
          toAsset,
          from.amount
        );
        return result.transaction;
      });

      const results = await Promise.all(bridgePromises);
      const successfulTransactions = results.filter(t => t !== undefined) as BridgeTransaction[];

      // Mark all transactions as part of the same batch
      successfulTransactions.forEach(tx => {
        tx.id = `${batchId}_${tx.id}`;
        this.transactions.set(tx.id, tx);
      });

      return {
        success: successfulTransactions.length > 0,
        transactions: successfulTransactions,
        batchId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to bridge multiple chains',
      };
    }
  }

  /**
   * Create bridge transaction
   */
  async createBridgeTransaction(
    userId: string,
    fromChain: string,
    toChain: string,
    fromAsset: string,
    toAsset: string,
    fromAmount: number
  ): Promise<{
    success: boolean;
    transaction?: BridgeTransaction;
    error?: string;
  }> {
    try {
      const connection = this.connections.get(`${fromChain}_${toChain}`);
      if (!connection) {
        return {
          success: false,
          error: `No bridge connection found between ${fromChain} and ${toChain}`
        };
      }

      // Calculate fees and output amount
      const fees = fromAmount * (connection.fees.percentage / 100) + connection.fees.base;
      const toAmount = fromAmount - fees;

      const transactionId = `bridge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const transaction: BridgeTransaction = {
        id: transactionId,
        fromChain,
        toChain,
        fromAsset,
        toAsset,
        fromAmount,
        toAmount,
        bridgeId: connection.bridgeId,
        status: 'pending',
        estimatedTime: connection.estimatedTime,
        createdAt: new Date().toISOString()
      };

      this.transactions.set(transactionId, transaction);

      // Process bridge transaction (async)
      this.processBridgeTransaction(transactionId);

      return {
        success: true,
        transaction
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create bridge transaction'
      };
    }
  }

  /**
   * Process bridge transaction
   */
  private async processBridgeTransaction(transactionId: string): Promise<void> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) return;

    try {
      // Update status to processing
      transaction.status = 'processing';
      this.transactions.set(transactionId, transaction);

      // Execute bridge (mock implementation - replace with actual bridge protocol)
      // This would interact with the actual bridge protocol (Rosen, Wanchain, etc.)
      await this.executeBridge(transaction);

      // Update to completed (ZK proof already added in executeBridge)
      transaction.status = 'completed';
      transaction.completedAt = new Date().toISOString();
      this.transactions.set(transactionId, transaction);
    } catch (error) {
      transaction.status = 'failed';
      this.transactions.set(transactionId, transaction);
      console.error('Error processing bridge transaction:', error);
    }
  }

  /**
   * Execute bridge (mock - replace with actual bridge protocol)
   */
  private async executeBridge(transaction: BridgeTransaction): Promise<void> {
    // Mock implementation
    // In production, this would:
    // 1. Lock assets on source chain
    // 2. Mint/release on destination chain
    // 3. Update transaction hash
    await new Promise(resolve => setTimeout(resolve, 2000));
    transaction.transactionHash = `tx_${transaction.id}_${Date.now()}`;
    
    // Generate ZK proof for bridge verification
    const zkProof = await this.zkProofService.generateZKProof({
      operationType: 'bridge',
      operationId: transaction.id,
      data: {
        fromChain: transaction.fromChain,
        toChain: transaction.toChain,
        fromAsset: transaction.fromAsset,
        toAsset: transaction.toAsset,
        fromAmount: transaction.fromAmount,
        toAmount: transaction.toAmount,
        bridgeId: transaction.bridgeId,
        transactionHash: transaction.transactionHash,
      },
      chainsIncluded: [transaction.fromChain, transaction.toChain],
      enablePrivacy: true,
      enableBatching: true,
    });
    
    transaction.zkProof = zkProof;
  }

  /**
   * Get transaction by ID
   */
  getTransaction(transactionId: string): BridgeTransaction | null {
    return this.transactions.get(transactionId) || null;
  }

  /**
   * Get user's bridge transactions
   */
  getUserTransactions(userId: string): BridgeTransaction[] {
    // In production, filter by userId
    return Array.from(this.transactions.values());
  }

  /**
   * Remove custom bridge
   */
  async removeCustomBridge(bridgeId: string, userId: string): Promise<boolean> {
    const bridge = this.customBridges.get(bridgeId);
    if (!bridge || bridge.addedBy !== userId) {
      return false;
    }

    this.customBridges.delete(bridgeId);
    this.bridges.delete(bridgeId);
    this.buildBridgeConnections(); // Rebuild connections

    return true;
  }

  /**
   * Verify custom bridge (admin function)
   */
  async verifyCustomBridge(bridgeId: string): Promise<boolean> {
    const bridge = this.customBridges.get(bridgeId);
    if (!bridge) return false;

    bridge.verified = true;
    bridge.status = 'active';
    this.customBridges.set(bridgeId, bridge);
    this.bridges.set(bridgeId, bridge);

    return true;
  }
}

export default MultiChainBridgeService.getInstance();

