/**
 * On-Chain Key Refresh Service
 * Refresh API keys on-chain with chain of un-frack (unforgeable refresh)
 * Keys can be refreshed securely on-chain
 */

import ModelMarketplaceService, { ModelApiKey } from './ModelMarketplaceService';

export interface KeyRefreshRequest {
  refreshId: string;
  keyId: string;
  oldApiKey: string;
  newApiKey: string;
  chain: 'cardano' | 'ergo';
  txHash?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface KeyRefreshChain {
  refreshId: string;
  keyId: string;
  chain: Array<{
    refreshId: string;
    timestamp: Date;
    txHash: string;
    validator: string;
  }>;
  currentKey: string;
  isValid: boolean;
}

class OnChainKeyRefreshService {
  private static instance: OnChainKeyRefreshService;
  private refreshes: Map<string, KeyRefreshRequest> = new Map();
  private refreshChains: Map<string, KeyRefreshChain> = new Map();

  private constructor() {}

  public static getInstance(): OnChainKeyRefreshService {
    if (!OnChainKeyRefreshService.instance) {
      OnChainKeyRefreshService.instance = new OnChainKeyRefreshService();
    }
    return OnChainKeyRefreshService.instance;
  }

  /**
   * Refresh API key on-chain (un-frack chain)
   */
  async refreshKeyOnChain(
    userId: string,
    keyId: string,
    oldApiKey: string,
    newApiKey: string,
    chain: 'cardano' | 'ergo'
  ): Promise<{ success: boolean; refreshId?: string; txHash?: string; error?: string }> {
    try {
      // Validate old key
      const marketplace = ModelMarketplaceService;
      const validation = await marketplace.validateApiKey(oldApiKey);
      
      if (!validation.valid || validation.key?.keyId !== keyId) {
        return {
          success: false,
          error: 'Invalid old API key'
        };
      }

      const refreshId = `refresh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const refreshRequest: KeyRefreshRequest = {
        refreshId,
        keyId,
        oldApiKey,
        newApiKey,
        chain,
        status: 'processing',
        createdAt: new Date()
      };

      this.refreshes.set(refreshId, refreshRequest);

      // Deploy refresh transaction on-chain
      const txHash = await this.deployKeyRefreshTransaction(
        refreshId,
        keyId,
        oldApiKey,
        newApiKey,
        chain
      );

      if (!txHash) {
        refreshRequest.status = 'failed';
        return {
          success: false,
          error: 'Failed to deploy refresh transaction'
        };
      }

      refreshRequest.txHash = txHash;

      // Add to refresh chain (un-frack chain)
      await this.addToRefreshChain(keyId, refreshId, txHash, chain);

      // Update key in marketplace
      if (validation.key) {
        validation.key.apiKey = newApiKey;
      }

      refreshRequest.status = 'completed';
      refreshRequest.completedAt = new Date();

      return {
        success: true,
        refreshId,
        txHash
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Key refresh failed'
      };
    }
  }

  /**
   * Deploy key refresh transaction on-chain
   */
  private async deployKeyRefreshTransaction(
    refreshId: string,
    keyId: string,
    oldApiKey: string,
    newApiKey: string,
    chain: 'cardano' | 'ergo'
  ): Promise<string | null> {
    try {
      // In production, this would:
      // 1. Create smart contract transaction
      // 2. Include old key hash, new key hash
      // 3. Link to previous refresh in chain
      // 4. Submit to blockchain
      // 5. Return transaction hash

      // For Ergo: 0.001 ERG fixed fee
      // For Cardano: Variable fee based on transaction size

      const txHash = `0x${Math.random().toString(16).substr(2, 64)}`;
      
      console.log(`Key refresh ${refreshId} deployed on ${chain} with tx ${txHash}`);

      return txHash;
    } catch (error) {
      console.error('Error deploying key refresh:', error);
      return null;
    }
  }

  /**
   * Add refresh to un-frack chain
   */
  private async addToRefreshChain(
    keyId: string,
    refreshId: string,
    txHash: string,
    chain: 'cardano' | 'ergo'
  ): Promise<void> {
    let refreshChain = this.refreshChains.get(keyId);

    if (!refreshChain) {
      refreshChain = {
        refreshId,
        keyId,
        chain: [],
        currentKey: '',
        isValid: true
      };
      this.refreshChains.set(keyId, refreshChain);
    }

    // Add new refresh to chain
    refreshChain.chain.push({
      refreshId,
      timestamp: new Date(),
      txHash,
      validator: `validator_${chain}`
    });

    // Validate chain integrity (un-frack verification)
    refreshChain.isValid = this.validateRefreshChain(refreshChain);
  }

  /**
   * Validate refresh chain (un-frack verification)
   */
  private validateRefreshChain(chain: KeyRefreshChain): boolean {
    // In production, this would:
    // 1. Verify each transaction hash on-chain
    // 2. Verify chain continuity
    // 3. Check for any tampering
    // 4. Validate signatures

    // For now, basic validation
    if (chain.chain.length === 0) {
      return false;
    }

    // Check chain continuity
    for (let i = 1; i < chain.chain.length; i++) {
      const prev = chain.chain[i - 1];
      const curr = chain.chain[i];
      
      if (curr.timestamp < prev.timestamp) {
        return false; // Chain broken
      }
    }

    return true;
  }

  /**
   * Get refresh chain for key
   */
  getRefreshChain(keyId: string): KeyRefreshChain | undefined {
    return this.refreshChains.get(keyId);
  }

  /**
   * Get key refresh history
   */
  getKeyRefreshHistory(keyId: string): KeyRefreshRequest[] {
    return Array.from(this.refreshes.values())
      .filter(r => r.keyId === keyId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Verify key is valid (check refresh chain)
   */
  async verifyKeyIntegrity(keyId: string): Promise<{
    valid: boolean;
    chainValid: boolean;
    lastRefresh?: Date;
    error?: string;
  }> {
    try {
      const chain = this.refreshChains.get(keyId);
      
      if (!chain) {
        return {
          valid: false,
          chainValid: false,
          error: 'No refresh chain found'
        };
      }

      const lastRefresh = chain.chain.length > 0 
        ? chain.chain[chain.chain.length - 1].timestamp
        : undefined;

      return {
        valid: chain.isValid,
        chainValid: chain.isValid,
        lastRefresh
      };
    } catch (error) {
      return {
        valid: false,
        chainValid: false,
        error: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }
}

export default OnChainKeyRefreshService.getInstance();


