/**
 * Pluggable Chain Registry
 * Chains can plug themselves in and people add it if they want
 * Like adding a decentralized coin to a swap
 */

export interface PluggableChain {
  id: string;
  name: string;
  symbol: string;
  type: 'eutxo' | 'account' | 'utxo' | 'hybrid';
  rpcEndpoint: string;
  explorerUrl: string;
  addedBy: string; // User who added this chain
  addedAt: string;
  verified: boolean; // Verified by platform
  status: 'active' | 'pending' | 'inactive';
  capabilities: {
    supportsAirdrops: boolean;
    supportsSwaps: boolean;
    supportsBridges: boolean;
    maxBatchSize?: number;
    costPerTransaction?: number;
  };
  metadata: {
    description?: string;
    website?: string;
    documentation?: string;
    icon?: string;
    color?: string;
  };
  usageCount: number; // How many people use this chain
}

export interface ChainRegistrationRequest {
  name: string;
  symbol: string;
  type: 'eutxo' | 'account' | 'utxo' | 'hybrid';
  rpcEndpoint: string;
  explorerUrl: string;
  addedBy: string;
  capabilities: PluggableChain['capabilities'];
  metadata?: PluggableChain['metadata'];
}

class PluggableChainRegistry {
  private static instance: PluggableChainRegistry;
  private chains: Map<string, PluggableChain> = new Map();
  private userChains: Map<string, Set<string>> = new Map(); // userId -> chainIds

  private constructor() {
    this.initializeCoreChains();
  }

  public static getInstance(): PluggableChainRegistry {
    if (!PluggableChainRegistry.instance) {
      PluggableChainRegistry.instance = new PluggableChainRegistry();
    }
    return PluggableChainRegistry.instance;
  }

  /**
   * Initialize core chains (always available)
   */
  private initializeCoreChains(): void {
    // EUTXO Core Chains
    this.addChain({
      id: 'cardano',
      name: 'Cardano',
      symbol: 'ADA',
      type: 'eutxo',
      rpcEndpoint: 'https://api.cardano.org',
      explorerUrl: 'https://cardanoscan.io',
      addedBy: 'system',
      addedAt: new Date().toISOString(),
      verified: true,
      status: 'active',
      capabilities: {
        supportsAirdrops: true,
        supportsSwaps: true,
        supportsBridges: true,
        maxBatchSize: 1500,
        costPerTransaction: 0.17
      },
      metadata: {
        description: 'Cardano blockchain - EUTXO model',
        website: 'https://cardano.org',
        icon: 'cardano',
        color: '#0033AD'
      },
      usageCount: 0
    });

    this.addChain({
      id: 'ergo',
      name: 'Ergo',
      symbol: 'ERG',
      type: 'eutxo',
      rpcEndpoint: 'https://api.ergoplatform.com',
      explorerUrl: 'https://explorer.ergoplatform.com',
      addedBy: 'system',
      addedAt: new Date().toISOString(),
      verified: true,
      status: 'active',
      capabilities: {
        supportsAirdrops: true,
        supportsSwaps: true,
        supportsBridges: true,
        maxBatchSize: 2000,
        costPerTransaction: 0.001
      },
      metadata: {
        description: 'Ergo blockchain - EUTXO model',
        website: 'https://ergoplatform.org',
        icon: 'ergo',
        color: '#FF6B00'
      },
      usageCount: 0
    });
  }

  /**
   * Add chain (internal)
   */
  private addChain(chain: PluggableChain): void {
    this.chains.set(chain.id, chain);
  }

  /**
   * Register a new chain (users can add their own)
   */
  async registerChain(request: ChainRegistrationRequest): Promise<{
    success: boolean;
    chain?: PluggableChain;
    error?: string;
  }> {
    try {
      // Generate chain ID
      const chainId = request.symbol.toLowerCase().replace(/\s+/g, '_');

      // Check if chain already exists
      if (this.chains.has(chainId)) {
        return {
          success: false,
          error: `Chain ${request.name} already exists`
        };
      }

      // Validate RPC endpoint (basic check)
      if (!this.isValidUrl(request.rpcEndpoint)) {
        return {
          success: false,
          error: 'Invalid RPC endpoint URL'
        };
      }

      const chain: PluggableChain = {
        id: chainId,
        name: request.name,
        symbol: request.symbol,
        type: request.type,
        rpcEndpoint: request.rpcEndpoint,
        explorerUrl: request.explorerUrl,
        addedBy: request.addedBy,
        addedAt: new Date().toISOString(),
        verified: false, // User-added chains need verification
        status: 'pending', // Pending until verified
        capabilities: request.capabilities,
        metadata: request.metadata || {},
        usageCount: 0
      };

      this.chains.set(chainId, chain);

      // Track user's chains
      if (!this.userChains.has(request.addedBy)) {
        this.userChains.set(request.addedBy, new Set());
      }
      this.userChains.get(request.addedBy)!.add(chainId);

      return {
        success: true,
        chain
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register chain'
      };
    }
  }

  /**
   * Validate URL
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get all chains
   */
  getAllChains(): PluggableChain[] {
    return Array.from(this.chains.values());
  }

  /**
   * Get verified chains only
   */
  getVerifiedChains(): PluggableChain[] {
    return Array.from(this.chains.values())
      .filter(c => c.verified);
  }

  /**
   * Get active chains
   */
  getActiveChains(): PluggableChain[] {
    return Array.from(this.chains.values())
      .filter(c => c.status === 'active');
  }

  /**
   * Get user-added chains
   */
  getUserChains(userId: string): PluggableChain[] {
    const userChainIds = this.userChains.get(userId) || new Set();
    return Array.from(userChainIds)
      .map(id => this.chains.get(id))
      .filter((chain): chain is PluggableChain => chain !== undefined);
  }

  /**
   * Get chain by ID
   */
  getChain(chainId: string): PluggableChain | null {
    return this.chains.get(chainId) || null;
  }

  /**
   * Add chain to user's list (when user adds it)
   */
  async addChainToUser(chainId: string, userId: string): Promise<boolean> {
    const chain = this.chains.get(chainId);
    if (!chain || chain.status !== 'active') {
      return false;
    }

    if (!this.userChains.has(userId)) {
      this.userChains.set(userId, new Set());
    }

    this.userChains.get(userId)!.add(chainId);
    chain.usageCount++;

    return true;
  }

  /**
   * Remove chain from user's list
   */
  async removeChainFromUser(chainId: string, userId: string): Promise<boolean> {
    const userChains = this.userChains.get(userId);
    if (!userChains || !userChains.has(chainId)) {
      return false;
    }

    userChains.delete(chainId);
    const chain = this.chains.get(chainId);
    if (chain) {
      chain.usageCount = Math.max(0, chain.usageCount - 1);
    }

    return true;
  }

  /**
   * Verify chain (admin function)
   */
  async verifyChain(chainId: string): Promise<boolean> {
    const chain = this.chains.get(chainId);
    if (!chain) return false;

    chain.verified = true;
    chain.status = 'active';
    this.chains.set(chainId, chain);

    return true;
  }

  /**
   * Get chains by type
   */
  getChainsByType(type: PluggableChain['type']): PluggableChain[] {
    return Array.from(this.chains.values())
      .filter(c => c.type === type);
  }

  /**
   * Get EUTXO chains (core)
   */
  getEUTXOChains(): PluggableChain[] {
    return this.getChainsByType('eutxo');
  }

  /**
   * Search chains
   */
  searchChains(query: string): PluggableChain[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.chains.values())
      .filter(c => 
        c.name.toLowerCase().includes(lowerQuery) ||
        c.symbol.toLowerCase().includes(lowerQuery) ||
        c.id.toLowerCase().includes(lowerQuery)
      );
  }

  /**
   * Get most popular chains (by usage count)
   */
  getPopularChains(limit: number = 10): PluggableChain[] {
    return Array.from(this.chains.values())
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit);
  }

  /**
   * Remove user's registered chain
   */
  async removeUserChain(chainId: string, userId: string): Promise<boolean> {
    const chain = this.chains.get(chainId);
    if (!chain || chain.addedBy !== userId) {
      return false;
    }

    // Don't allow removal of core chains
    if (chain.addedBy === 'system') {
      return false;
    }

    this.chains.delete(chainId);
    const userChains = this.userChains.get(userId);
    if (userChains) {
      userChains.delete(chainId);
    }

    return true;
  }
}

export default PluggableChainRegistry.getInstance();

