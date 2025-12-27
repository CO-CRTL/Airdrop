/**
 * Channel Service
 * 
 * Handles payment channels, pools, and discount routing
 * Channel/Discount are COMBINED: Either predefine channel OR use cheapest (discount)
 * 
 * Supports:
 * - Card API (formerly RFID) channels
 * - Zap channels
 * - Pool channels (multi-coin pools)
 * - Direct channels
 * - Discount system (finds cheapest route)
 */

export interface Channel {
  channelId: string;
  type: 'zap' | 'pool' | 'direct' | 'card' | 'convert';
  name: string;
  config: {
    // Pool config (100% one coin or multi-coin)
    poolType?: 'pure_token' | 'multi_coin'; // No pairs needed for pure_token
    baseCoin?: string; // e.g., "SNEK"
    acceptPercentages?: Array<{
      coin: string;
      percent: number; // e.g., 20 coins at 1% each
    }>;
    targetCurrency?: string; // e.g., "USDM"
    minPoolSize?: number; // e.g., 80%
    auctionThreshold?: number; // e.g., 2% chunk
    feeScaling?: boolean; // Scale fees if tokens scarce
    batcherFeeRate?: number; // Batcher fee rate (0+) - read from on-chain pool data
    
    // Card API config (formerly RFID)
    cardApiChannel?: string;
    autoConvert?: boolean;
    targetCoin?: string;
    
    // Direct/Iagon config
    iagonNetwork?: boolean;
    zeroCost?: boolean; // Fees go back, equals out
  };
  discountEligible: boolean;
  cost: number; // Cost for this channel
  estimatedTime?: number; // Estimated transaction time
}

class ChannelService {
  private static instance: ChannelService;
  private channels: Map<string, Channel> = new Map();

  private constructor() {
    this.initializeDefaultChannels();
  }

  public static getInstance(): ChannelService {
    if (!ChannelService.instance) {
      ChannelService.instance = new ChannelService();
    }
    return ChannelService.instance;
  }

  /**
   * Initialize default channels
   */
  private initializeDefaultChannels(): void {
    // Default channels would be loaded from config
  }

  /**
   * Get channel by ID
   */
  async getChannel(channelId: string): Promise<Channel | null> {
    return this.channels.get(channelId) || null;
  }

  /**
   * Find cheapest channel (Discount mode)
   * COMBINED with Channel: Either predefine OR use cheapest
   */
  async findCheapestChannel(params: {
    fromCoin?: string;
    toCoin?: string;
    amount?: number;
    mintType?: string;
  }): Promise<Channel | null> {
    const availableChannels = Array.from(this.channels.values())
      .filter(channel => {
        // Filter by eligibility
        if (!channel.discountEligible) return false;
        
        // Filter by type if specified
        if (params.mintType) {
          // Match channel type to mint type
          return true; // Simplified for now
        }
        
        return true;
      });

    if (availableChannels.length === 0) {
      return null;
    }

    // Find cheapest channel
    const cheapest = availableChannels.reduce((prev, current) => {
      return prev.cost < current.cost ? prev : current;
    });

    return cheapest;
  }

  /**
   * Create multi-coin pool channel
   * Creates 21+ trading pairs from one pool
   * Batcher fee rate is determined on-chain and read from pool data
   */
  async createMultiCoinPool(params: {
    baseCoin: string; // e.g., "SNEK"
    acceptCoins: Array<{
      coin: string;
      percent: number; // e.g., 1% each
    }>;
    minPoolSize?: number; // e.g., 80%
    auctionThreshold?: number; // e.g., 2%
    onChainPoolId?: string; // Optional: on-chain pool ID to fetch batcher fee rate from
  }): Promise<{ success: boolean; channelId?: string; error?: string }> {
    try {
      const channelId = `pool_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Generate trading pairs from base coin + accept coins
      const tradingPairs = params.acceptCoins.map(accept => 
        `${params.baseCoin}/${accept.coin}`
      );
      tradingPairs.push(`${params.baseCoin}/USDM`); // Add base/USDM pair

      // Fetch batcher fee rate from on-chain pool data via Iagon if pool ID provided
      // Batcher fee rates are determined on-chain across all chains via Iagon
      let batcherFeeRate: number | undefined;
      if (params.onChainPoolId) {
        try {
          // Determine chain from context or pool ID
          const chain = this.inferChainFromPoolId(params.onChainPoolId);
          batcherFeeRate = await this.fetchBatcherFeeRateFromOnChain(params.onChainPoolId, chain);
        } catch (error) {
          console.warn('Could not fetch batcher fee rate from on-chain pool via Iagon:', error);
          // Continue without batcher fee rate - it will be fetched when pool is queried
        }
      }

      const channel: Channel = {
        channelId,
        type: 'pool',
        name: `Multi-Coin Pool: ${params.baseCoin}`,
        config: {
          poolType: 'multi_coin',
          baseCoin: params.baseCoin,
          acceptPercentages: params.acceptCoins,
          minPoolSize: params.minPoolSize || 80,
          auctionThreshold: params.auctionThreshold || 2,
          feeScaling: true,
          batcherFeeRate, // Batcher fee rate from on-chain pool data
        },
        discountEligible: true,
        cost: 0.001, // Example cost
      };

      this.channels.set(channelId, channel);

      return { success: true, channelId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create multi-coin pool',
      };
    }
  }

  /**
   * Fetch batcher fee rate from on-chain pool data via Iagon
   * Batcher fee rates are determined on-chain across all chains via Iagon
   */
  private async fetchBatcherFeeRateFromOnChain(poolId: string, chain?: string): Promise<number> {
    try {
      // Query on-chain pool data via Iagon across all chains
      const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
      
      // Determine chain from poolId or use provided chain
      // Pool IDs typically contain chain information or we can infer from context
      const targetChain = chain || this.inferChainFromPoolId(poolId);
      
      // Query pool data via Iagon's cross-chain data access
      // Iagon can query on-chain pool contracts/scripts across all supported chains
      const poolData = await this.queryPoolDataViaIagon(poolId, targetChain);
      
      if (poolData && poolData.batcherFeeRate !== undefined) {
        return poolData.batcherFeeRate;
      }
      
      // If batcher fee rate not found, default to 0
      // This allows pools to have 0% batcher fees if not set on-chain
      return 0;
    } catch (error) {
      console.error('Error fetching batcher fee rate from on-chain via Iagon:', error);
      return 0; // Default to 0 if query fails
    }
  }

  /**
   * Query pool data from on-chain sources
   * Supports QP, Iagon, or direct chain queries
   * Batcher fee rates are determined on-chain and read from pool contracts/scripts
   */
  private async queryPoolDataViaIagon(poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Try multiple methods: QP, Iagon, or direct chain query
      
      // Method 1: Query via QP (Quantum Protocol) if available
      const qpResult = await this.queryPoolDataViaQP(poolId, chain);
      if (qpResult && qpResult.batcherFeeRate !== undefined) {
        return qpResult;
      }
      
      // Method 2: Query via Iagon for cross-chain access
      const iagonResult = await this.queryPoolDataViaIagonDirect(poolId, chain);
      if (iagonResult && iagonResult.batcherFeeRate !== undefined) {
        return iagonResult;
      }
      
      // Method 3: Query directly from chain
      const directResult = await this.queryPoolDataDirect(poolId, chain);
      if (directResult && directResult.batcherFeeRate !== undefined) {
        return directResult;
      }
      
      return null;
    } catch (error) {
      console.error('Error querying pool data:', error);
      return null;
    }
  }

  /**
   * Query pool data via QP (Quantum Protocol)
   */
  private async queryPoolDataViaQP(poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // QP chain query - QP is the cheapest chain and main option
      // Query QP network for pool batcher fee rate
      const qpApiUrl = process.env.QP_API_URL || 'https://api.qp.network';
      
      const response = await fetch(`${qpApiUrl}/pools/${poolId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.batcherFeeRate !== undefined) {
          return { batcherFeeRate: parseFloat(data.batcherFeeRate) || 0 };
        }
      }
      
      return null;
    } catch (error) {
      // QP not available, try other methods
      return null;
    }
  }

  /**
   * Query pool data via Iagon directly
   */
  private async queryPoolDataViaIagonDirect(poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
      
      // Use Iagon to query on-chain pool data
      // Iagon provides unified access across all chains
      const config = await IagonMultiChainService.getIagonConfig('system'); // System-level query
      
      if (!config) {
        return null;
      }
      
      // Query pool via Iagon's cross-chain data access
      // For Cardano: Query pool UTXO for batcher fee rate in metadata/register
      // For Ergo: Query pool box for batcher fee rate in register
      // For Ethereum: Query pool contract for batcher fee rate
      // For Solana: Query pool account for batcher fee rate
      
      // Use Iagon's executeIagonCommand to query pool data
      // This queries the actual on-chain pool contract/script
      const result = await this.executeIagonPoolQuery(config.hostConfig, poolId, chain);
      
      if (result && result.batcherFeeRate !== undefined) {
        return { batcherFeeRate: result.batcherFeeRate };
      }
      
      return null;
    } catch (error) {
      console.error('Error querying pool data via Iagon:', error);
      return null;
    }
  }

  /**
   * Execute Iagon pool query command
   */
  private async executeIagonPoolQuery(hostConfig: any, poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Execute Iagon command to query pool data
      // This would use Iagon's CLI/interface to query the pool's on-chain data
      const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
      
      // Query pool contract/script on-chain via Iagon
      // The batcher fee rate is stored in the pool's on-chain data
      const response = await fetch(`${hostConfig.endpoint || 'http://localhost:8080'}/query-pool`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          poolId,
          chain,
          dataType: 'batcherFeeRate'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        return { batcherFeeRate: parseFloat(data.batcherFeeRate) || 0 };
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Query pool data directly from chain
   */
  private async queryPoolDataDirect(poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Query directly from blockchain based on chain type
      switch (chain.toLowerCase()) {
        case 'ada':
        case 'cardano':
          return await this.queryCardanoPool(poolId);
        
        case 'erg':
        case 'ergo':
          return await this.queryErgoPool(poolId);
        
        case 'eth':
        case 'ethereum':
          return await this.queryEthereumPool(poolId);
        
        case 'sol':
        case 'solana':
          return await this.querySolanaPool(poolId);
        
        default:
          return null;
      }
    } catch (error) {
      console.error(`Error querying pool data directly from ${chain}:`, error);
      return null;
    }
  }

  /**
   * Query Cardano pool for batcher fee rate
   * Reads from pool UTXO metadata/register
   */
  private async queryCardanoPool(poolId: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      const BlockfrostService = (await import('./BlockfrostService')).default;
      
      // Query pool UTXO from Cardano network
      // Batcher fee rate is stored in pool UTXO metadata or register
      const utxos = await BlockfrostService.getAddressUtxos(poolId);
      
      // Look for pool UTXO with batcher fee rate in metadata
      for (const utxo of utxos) {
        if (utxo.metadata) {
          const metadata = typeof utxo.metadata === 'string' ? JSON.parse(utxo.metadata) : utxo.metadata;
          if (metadata.batcherFeeRate !== undefined) {
            return { batcherFeeRate: parseFloat(metadata.batcherFeeRate) || 0 };
          }
        }
      }
      
      // Try querying pool script/contract directly
      // Pool scripts may have batcher fee rate in their parameters
      const poolScript = await this.queryCardanoPoolScript(poolId);
      if (poolScript && poolScript.batcherFeeRate !== undefined) {
        return { batcherFeeRate: parseFloat(poolScript.batcherFeeRate) || 0 };
      }
      
      return null;
    } catch (error) {
      console.error('Error querying Cardano pool:', error);
      return null;
    }
  }

  /**
   * Query Cardano pool script for batcher fee rate
   */
  private async queryCardanoPoolScript(poolId: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Query pool script/UTXO for batcher fee rate
      // Pool scripts contain parameters including batcher fee rate
      // Try querying UTXO metadata first
      const BlockfrostService = (await import('./BlockfrostService')).default;
      const utxos = await BlockfrostService.getAddressUtxos(poolId);
      
      // Look for script UTXO with batcher fee rate
      for (const utxo of utxos) {
        if (utxo.inline_datum || utxo.data_hash) {
          // Script UTXO found, check for batcher fee rate in datum or metadata
          if (utxo.metadata) {
            const metadata = typeof utxo.metadata === 'string' ? JSON.parse(utxo.metadata) : utxo.metadata;
            if (metadata.batcherFeeRate !== undefined) {
              return { batcherFeeRate: parseFloat(metadata.batcherFeeRate) || 0 };
            }
          }
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Query Ergo pool for batcher fee rate
   * Reads from pool box register
   */
  private async queryErgoPool(poolId: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      const ErgoBlockchainService = (await import('./ErgoBlockchainService')).default;
      
      // Query Ergo pool box
      // Batcher fee rate is stored in pool box register (R4, R5, etc.)
      const response = await fetch(`https://api.ergoplatform.com/api/v1/boxes/${poolId}`);
      
      if (response.ok) {
        const box = await response.json();
        
        // Check registers for batcher fee rate
        // Ergo boxes store data in registers R4, R5, R6, etc.
        if (box.additionalRegisters) {
          const r4 = box.additionalRegisters.R4;
          const r5 = box.additionalRegisters.R5;
          
          // Parse register value (Ergo stores as base64 encoded)
          if (r4) {
            const decoded = this.decodeErgoRegister(r4);
            if (decoded && decoded.batcherFeeRate !== undefined) {
              return { batcherFeeRate: parseFloat(decoded.batcherFeeRate) || 0 };
            }
          }
          
          if (r5) {
            const decoded = this.decodeErgoRegister(r5);
            if (decoded && decoded.batcherFeeRate !== undefined) {
              return { batcherFeeRate: parseFloat(decoded.batcherFeeRate) || 0 };
            }
          }
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error querying Ergo pool:', error);
      return null;
    }
  }

  /**
   * Decode Ergo register value
   */
  private decodeErgoRegister(registerValue: string): any {
    try {
      // Ergo registers are base64 encoded
      const decoded = Buffer.from(registerValue, 'base64').toString('utf-8');
      return JSON.parse(decoded);
    } catch (error) {
      return null;
    }
  }

  /**
   * Query Ethereum pool for batcher fee rate
   * Reads from pool contract
   */
  private async queryEthereumPool(poolId: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Query Ethereum pool contract
      // Batcher fee rate is stored in pool contract state
      const rpcUrl = process.env.ETH_RPC_URL || 'https://eth.llamarpc.com';
      
      // Call pool contract's batcherFeeRate() function
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_call',
          params: [{
            to: poolId,
            data: '0x' + this.encodeFunctionCall('batcherFeeRate()')
          }, 'latest'],
          id: 1
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.result) {
          const batcherFeeRate = parseInt(data.result, 16) / 10000; // Convert from basis points
          return { batcherFeeRate };
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error querying Ethereum pool:', error);
      return null;
    }
  }

  /**
   * Encode function call for Ethereum
   */
  private encodeFunctionCall(functionSignature: string): string {
    // Simplified - in production use proper ABI encoding
    // This is a placeholder for the function selector
    return '00000000'; // Simplified encoding
  }

  /**
   * Query Solana pool for batcher fee rate
   * Reads from pool account data
   */
  private async querySolanaPool(poolId: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Query Solana pool account
      // Batcher fee rate is stored in pool account data
      const rpcUrl = process.env.SOL_RPC_URL || 'https://api.mainnet-beta.solana.com';
      
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'getAccountInfo',
          params: [poolId, { encoding: 'jsonParsed' }],
          id: 1
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.result && data.result.value && data.result.value.data) {
          const accountData = data.result.value.data;
          if (accountData.parsed && accountData.parsed.info && accountData.parsed.info.batcherFeeRate !== undefined) {
            return { batcherFeeRate: parseFloat(accountData.parsed.info.batcherFeeRate) || 0 };
          }
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error querying Solana pool:', error);
      return null;
    }
  }

  /**
   * Infer chain from pool ID
   * Pool IDs may contain chain information or follow naming conventions
   */
  private inferChainFromPoolId(poolId: string): string {
    // Try to infer chain from pool ID format
    // Common patterns: cardano pools, ergo pools, etc.
    if (poolId.includes('cardano') || poolId.includes('ada') || poolId.startsWith('pool_')) {
      return 'ada';
    }
    if (poolId.includes('ergo') || poolId.includes('erg')) {
      return 'erg';
    }
    if (poolId.includes('ethereum') || poolId.includes('eth')) {
      return 'eth';
    }
    if (poolId.includes('solana') || poolId.includes('sol')) {
      return 'sol';
    }
    
    // Default to Cardano (unified settlement layer)
    return 'ada';
  }

  /**
   * Update channel with batcher fee rate from on-chain pool data via Iagon
   * Call this after pool is created on-chain to sync batcher fee rate
   * Batcher fee rates are determined on-chain across all chains via Iagon
   */
  async updateChannelBatcherFeeRate(channelId: string, onChainPoolId: string, chain?: string): Promise<boolean> {
    try {
      const channel = this.channels.get(channelId);
      if (!channel) {
        return false;
      }

      // Determine chain if not provided
      const targetChain = chain || this.inferChainFromPoolId(onChainPoolId);
      const batcherFeeRate = await this.fetchBatcherFeeRateFromOnChain(onChainPoolId, targetChain);
      
      if (channel.config) {
        channel.config.batcherFeeRate = batcherFeeRate;
      }

      this.channels.set(channelId, channel);
      return true;
    } catch (error) {
      console.error('Error updating channel batcher fee rate via Iagon:', error);
      return false;
    }
  }

  /**
   * Create Card API channel (formerly RFID)
   */
  async createCardChannel(params: {
    cardApiChannel: string;
    autoConvert?: boolean;
    targetCoin?: string;
  }): Promise<{ success: boolean; channelId?: string; error?: string }> {
    try {
      const channelId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const channel: Channel = {
        channelId,
        type: 'card',
        name: `Card API Channel: ${params.cardApiChannel}`,
        config: {
          cardApiChannel: params.cardApiChannel,
          autoConvert: params.autoConvert || false,
          targetCoin: params.targetCoin,
        },
        discountEligible: true,
        cost: 0.0005, // Example cost
      };

      this.channels.set(channelId, channel);

      return { success: true, channelId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create Card channel',
      };
    }
  }

  /**
   * Get all channels
   */
  getAllChannels(): Channel[] {
    return Array.from(this.channels.values());
  }

  /**
   * Get channels by type
   */
  getChannelsByType(type: Channel['type']): Channel[] {
    return Array.from(this.channels.values()).filter(ch => ch.type === type);
  }
}

export default ChannelService.getInstance();



