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
   * Query pool data via Iagon across all chains
   * Iagon provides unified access to on-chain pool data regardless of chain
   * Batcher fee rates are determined on-chain and accessed via Iagon
   */
  private async queryPoolDataViaIagon(poolId: string, chain: string): Promise<{ batcherFeeRate?: number } | null> {
    try {
      // Use Iagon to query on-chain pool contract/script data
      // Iagon can access pool data from Cardano, Ergo, Ethereum, Solana, etc.
      // The batcher fee rate is stored in the pool's on-chain contract/script
      
      // Query pool data via Iagon's cross-chain data access
      // In production, this would use Iagon's CLI/interface to query the pool's on-chain data
      // The batcher fee rate is read from the pool contract/script on the respective chain
      
      // For Cardano: Query pool UTXO for batcher fee rate in metadata/register
      // For Ergo: Query pool box for batcher fee rate in register
      // For Ethereum: Query pool contract for batcher fee rate
      // For Solana: Query pool account for batcher fee rate
      // Iagon provides unified access across all these chains
      
      // Placeholder: In production, this would use Iagon's cross-chain query capabilities
      // to read the batcher fee rate from the on-chain pool contract/script
      // The actual implementation would depend on Iagon's specific API/CLI for querying pool data
      
      // For now, return null to indicate data needs to be fetched
      // The batcher fee rate will be fetched when the pool is actually queried from on-chain
      return null;
    } catch (error) {
      console.error('Error querying pool data via Iagon:', error);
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



