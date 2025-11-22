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
   */
  async createMultiCoinPool(params: {
    baseCoin: string; // e.g., "SNEK"
    acceptCoins: Array<{
      coin: string;
      percent: number; // e.g., 1% each
    }>;
    minPoolSize?: number; // e.g., 80%
    auctionThreshold?: number; // e.g., 2%
  }): Promise<{ success: boolean; channelId?: string; error?: string }> {
    try {
      const channelId = `pool_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Generate trading pairs from base coin + accept coins
      const tradingPairs = params.acceptCoins.map(accept => 
        `${params.baseCoin}/${accept.coin}`
      );
      tradingPairs.push(`${params.baseCoin}/USDM`); // Add base/USDM pair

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



