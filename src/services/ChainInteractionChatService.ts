/**
 * Chain Interaction Chat Service
 * Shows how a coin/token interacts with other chains
 * Custom chat on coin page showing chain relationships
 */

export interface ChainInteraction {
  chainId: string;
  chainName: string;
  interactionType: 'bridge' | 'swap' | 'airdrop' | 'migration' | 'wrapped';
  description: string;
  bridgeProtocol?: string;
  volume24h?: number;
  transactionCount?: number;
  lastInteraction?: string;
}

export interface ChainInteractionMessage {
  id: string;
  chainId: string;
  chainName: string;
  message: string;
  timestamp: string;
  interactionType: ChainInteraction['interactionType'];
  data?: {
    volume?: number;
    transactions?: number;
    bridgeProtocol?: string;
  };
}

export interface CoinChainInteractions {
  coinId: string;
  coinSymbol: string;
  interactions: ChainInteraction[];
  totalVolume24h: number;
  totalTransactions: number;
  activeChains: string[];
}

class ChainInteractionChatService {
  private static instance: ChainInteractionChatService;
  private interactions: Map<string, CoinChainInteractions> = new Map();
  private messages: Map<string, ChainInteractionMessage[]> = new Map();

  private constructor() {
    this.initializeDefaultInteractions();
  }

  public static getInstance(): ChainInteractionChatService {
    if (!ChainInteractionChatService.instance) {
      ChainInteractionChatService.instance = new ChainInteractionChatService();
    }
    return ChainInteractionChatService.instance;
  }

  /**
   * Initialize default interactions for major coins
   */
  private initializeDefaultInteractions(): void {
    // ADA interactions
    this.setInteractions('ADA', {
      coinId: 'ADA',
      coinSymbol: 'ADA',
      interactions: [
        {
          chainId: 'ethereum',
          chainName: 'Ethereum',
          interactionType: 'wrapped',
          description: 'Wrapped as WADA on Ethereum',
          volume24h: 1000000,
          transactionCount: 5000
        },
        {
          chainId: 'polygon',
          chainName: 'Polygon',
          interactionType: 'bridge',
          description: 'Bridged via Wanchain',
          bridgeProtocol: 'wanchain',
          volume24h: 500000,
          transactionCount: 2500
        },
        {
          chainId: 'solana',
          chainName: 'Solana',
          interactionType: 'bridge',
          description: 'Bridged via Rosen',
          bridgeProtocol: 'rosen',
          volume24h: 250000,
          transactionCount: 1200
        }
      ],
      totalVolume24h: 1750000,
      totalTransactions: 8700,
      activeChains: ['ethereum', 'polygon', 'solana', 'cardano']
    });

    // CO token interactions
    this.setInteractions('CO', {
      coinId: 'CO',
      coinSymbol: 'CO',
      interactions: [
        {
          chainId: 'ergo',
          chainName: 'Ergo',
          interactionType: 'airdrop',
          description: 'Airdropped on Ergo via EUTXO',
          volume24h: 50000,
          transactionCount: 2000
        },
        {
          chainId: 'cardano',
          chainName: 'Cardano',
          interactionType: 'native',
          description: 'Native token on Cardano',
          volume24h: 200000,
          transactionCount: 8000
        }
      ],
      totalVolume24h: 250000,
      totalTransactions: 10000,
      activeChains: ['cardano', 'ergo']
    });
  }

  /**
   * Set interactions for a coin
   */
  private setInteractions(symbol: string, interactions: CoinChainInteractions): void {
    this.interactions.set(symbol, interactions);
  }

  /**
   * Get chain interactions for a coin
   */
  async getCoinInteractions(coinSymbol: string): Promise<CoinChainInteractions | null> {
    return this.interactions.get(coinSymbol) || null;
  }

  /**
   * Get interaction messages (chat format)
   */
  async getInteractionMessages(coinSymbol: string): Promise<ChainInteractionMessage[]> {
    const cached = this.messages.get(coinSymbol);
    if (cached) {
      return cached;
    }

    const interactions = await this.getCoinInteractions(coinSymbol);
    if (!interactions) {
      return [];
    }

    // Convert interactions to chat messages
    const messages: ChainInteractionMessage[] = interactions.interactions.map((interaction, index) => ({
      id: `msg_${coinSymbol}_${interaction.chainId}_${index}`,
      chainId: interaction.chainId,
      chainName: interaction.chainName,
      message: this.formatInteractionMessage(interaction),
      timestamp: interaction.lastInteraction || new Date().toISOString(),
      interactionType: interaction.interactionType,
      data: {
        volume: interaction.volume24h,
        transactions: interaction.transactionCount,
        bridgeProtocol: interaction.bridgeProtocol
      }
    }));

    // Sort by timestamp (most recent first)
    messages.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    this.messages.set(coinSymbol, messages);
    return messages;
  }

  /**
   * Format interaction as chat message
   */
  private formatInteractionMessage(interaction: ChainInteraction): string {
    switch (interaction.interactionType) {
      case 'bridge':
        return `${interaction.chainName}: Bridged via ${interaction.bridgeProtocol || 'bridge protocol'}. ${interaction.description}`;
      case 'swap':
        return `${interaction.chainName}: Available for swapping. ${interaction.description}`;
      case 'airdrop':
        return `${interaction.chainName}: Airdropped via EUTXO. ${interaction.description}`;
      case 'migration':
        return `${interaction.chainName}: Migrated from another chain. ${interaction.description}`;
      case 'wrapped':
        return `${interaction.chainName}: Wrapped version available. ${interaction.description}`;
      default:
        return `${interaction.chainName}: ${interaction.description}`;
    }
  }

  /**
   * Add new interaction (when new chain connects)
   */
  async addInteraction(
    coinSymbol: string,
    interaction: ChainInteraction
  ): Promise<boolean> {
    const existing = await this.getCoinInteractions(coinSymbol);
    
    if (!existing) {
      // Create new interactions object
      const newInteractions: CoinChainInteractions = {
        coinId: coinSymbol,
        coinSymbol,
        interactions: [interaction],
        totalVolume24h: interaction.volume24h || 0,
        totalTransactions: interaction.transactionCount || 0,
        activeChains: [interaction.chainId]
      };
      this.setInteractions(coinSymbol, newInteractions);
    } else {
      // Add to existing
      existing.interactions.push(interaction);
      existing.totalVolume24h += interaction.volume24h || 0;
      existing.totalTransactions += interaction.transactionCount || 0;
      if (!existing.activeChains.includes(interaction.chainId)) {
        existing.activeChains.push(interaction.chainId);
      }
      this.setInteractions(coinSymbol, existing);
    }

    // Clear cached messages to regenerate
    this.messages.delete(coinSymbol);

    return true;
  }

  /**
   * Get all chains that interact with a coin
   */
  async getInteractingChains(coinSymbol: string): Promise<string[]> {
    const interactions = await this.getCoinInteractions(coinSymbol);
    if (!interactions) {
      return [];
    }
    return interactions.activeChains;
  }

  /**
   * Get interaction statistics
   */
  async getInteractionStats(coinSymbol: string): Promise<{
    totalChains: number;
    totalVolume24h: number;
    totalTransactions: number;
    bridgeProtocols: string[];
  }> {
    const interactions = await this.getCoinInteractions(coinSymbol);
    if (!interactions) {
      return {
      totalChains: 0,
      totalVolume24h: 0,
      totalTransactions: 0,
      bridgeProtocols: []
    };
    }

    const bridgeProtocols = interactions.interactions
      .map(i => i.bridgeProtocol)
      .filter((p): p is string => !!p);

    return {
      totalChains: interactions.activeChains.length,
      totalVolume24h: interactions.totalVolume24h,
      totalTransactions: interactions.totalTransactions,
      bridgeProtocols: [...new Set(bridgeProtocols)]
    };
  }
}

export default ChainInteractionChatService.getInstance();

