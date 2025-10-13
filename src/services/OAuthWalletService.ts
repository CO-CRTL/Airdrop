import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import CoinbasePriceService from './CoinbasePriceService';

const client = generateClient<Schema>();

export interface OAuthWallet {
  id: string;
  userId: string;
  address: string;
  adaBalance: number;
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: 'deposit' | 'withdrawal' | 'airdrop' | 'payment';
  amount: number;
  tokenSymbol?: string;
  txHash?: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: string;
  description?: string;
}

export interface AirdropRequest {
  recipientAddress: string;
  tokenSymbol: string;
  amount: number;
  message?: string;
}

class OAuthWalletService {
  private static instance: OAuthWalletService;
  private coinbaseService: CoinbasePriceService;
  private cache: Map<string, OAuthWallet> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {
    this.coinbaseService = CoinbasePriceService.getInstance();
  }

  public static getInstance(): OAuthWalletService {
    if (!OAuthWalletService.instance) {
      OAuthWalletService.instance = new OAuthWalletService();
    }
    return OAuthWalletService.instance;
  }

  /**
   * Get or create OAuth+ wallet for user
   */
  public async getOAuthWallet(userId: string): Promise<OAuthWallet> {
    const cacheKey = `oauth_wallet_${userId}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!;
      if (Date.now() - new Date(cached.lastUpdated).getTime() < this.CACHE_DURATION) {
        return cached;
      }
    }

    try {
      // Try to get existing wallet
      const existingWallet = await this.getExistingWallet(userId);
      if (existingWallet) {
        this.cache.set(cacheKey, existingWallet);
        return existingWallet;
      }

      // Create new wallet
      const newWallet = await this.createOAuthWallet(userId);
      this.cache.set(cacheKey, newWallet);
      return newWallet;
    } catch (error) {
      console.error('Error getting OAuth wallet:', error);
      throw error;
    }
  }

  /**
   * Get existing wallet from database
   */
  private async getExistingWallet(userId: string): Promise<OAuthWallet | null> {
    try {
      const result = await client.models.OAuthWallet.list({
        filter: { userId: { eq: userId } }
      });

      if (result.data && result.data.length > 0) {
        const wallet = result.data[0];
        return {
          id: wallet.id,
          userId: wallet.userId,
          address: wallet.address,
          adaBalance: wallet.adaBalance || 0,
          isActive: wallet.isActive || false,
          createdAt: wallet.createdAt,
          lastUpdated: wallet.updatedAt
        };
      }

      return null;
    } catch (error) {
      console.error('Error fetching existing wallet:', error);
      return null;
    }
  }

  /**
   * Create new OAuth+ wallet
   */
  private async createOAuthWallet(userId: string): Promise<OAuthWallet> {
    try {
      // Generate Cardano address (simplified - in production use proper key generation)
      const address = await this.generateCardanoAddress(userId);
      
      const result = await client.models.OAuthWallet.create({
        userId: userId,
        address: address,
        adaBalance: 0,
        isActive: true
      });

      if (!result.data) {
        throw new Error('Failed to create OAuth wallet');
      }

      return {
        id: result.data.id,
        userId: result.data.userId,
        address: result.data.address,
        adaBalance: result.data.adaBalance || 0,
        isActive: result.data.isActive || false,
        createdAt: result.data.createdAt,
        lastUpdated: result.data.updatedAt
      };
    } catch (error) {
      console.error('Error creating OAuth wallet:', error);
      throw error;
    }
  }

  /**
   * Generate Cardano address for user
   */
  private async generateCardanoAddress(userId: string): Promise<string> {
    // Simplified address generation - in production use proper Cardano address generation
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    return `addr1${userId.substring(0, 8)}${timestamp}${randomSuffix}`;
  }

  /**
   * Send ADA to OAuth+ wallet
   */
  public async sendAdaToWallet(userId: string, amount: number, source: string = 'coinbase'): Promise<WalletTransaction> {
    try {
      const wallet = await this.getOAuthWallet(userId);
      
      // Create transaction record
      const transaction = await client.models.WalletTransaction.create({
        walletId: wallet.id,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        description: `ADA deposit from ${source}`
      });

      if (!transaction.data) {
        throw new Error('Failed to create transaction record');
      }

      // Update wallet balance
      await this.updateWalletBalance(wallet.id, wallet.adaBalance + amount);

      // Simulate transaction confirmation (in production, wait for on-chain confirmation)
      setTimeout(async () => {
        await this.confirmTransaction(transaction.data!.id);
      }, 5000);

      return {
        id: transaction.data.id,
        walletId: wallet.id,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        timestamp: transaction.data.createdAt,
        description: `ADA deposit from ${source}`
      };
    } catch (error) {
      console.error('Error sending ADA to wallet:', error);
      throw error;
    }
  }

  /**
   * Update wallet balance
   */
  private async updateWalletBalance(walletId: string, newBalance: number): Promise<void> {
    try {
      await client.models.OAuthWallet.update({
        id: walletId,
        adaBalance: newBalance
      });

      // Update cache
      const cacheKey = Array.from(this.cache.keys()).find(key => 
        this.cache.get(key)?.id === walletId
      );
      if (cacheKey) {
        const wallet = this.cache.get(cacheKey)!;
        wallet.adaBalance = newBalance;
        wallet.lastUpdated = new Date().toISOString();
        this.cache.set(cacheKey, wallet);
      }
    } catch (error) {
      console.error('Error updating wallet balance:', error);
      throw error;
    }
  }

  /**
   * Confirm transaction
   */
  private async confirmTransaction(transactionId: string): Promise<void> {
    try {
      await client.models.WalletTransaction.update({
        id: transactionId,
        status: 'confirmed',
        txHash: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
      });
    } catch (error) {
      console.error('Error confirming transaction:', error);
    }
  }

  /**
   * Process airdrop request
   */
  public async processAirdrop(userId: string, airdropRequest: AirdropRequest): Promise<WalletTransaction> {
    try {
      const wallet = await this.getOAuthWallet(userId);
      
      // Check if user has enough balance
      if (wallet.adaBalance < airdropRequest.amount) {
        throw new Error('Insufficient balance for airdrop');
      }

      // Create airdrop transaction
      const transaction = await client.models.WalletTransaction.create({
        walletId: wallet.id,
        type: 'airdrop',
        amount: airdropRequest.amount,
        tokenSymbol: airdropRequest.tokenSymbol,
        status: 'pending',
        description: `Airdrop to ${airdropRequest.recipientAddress}${airdropRequest.message ? `: ${airdropRequest.message}` : ''}`
      });

      if (!transaction.data) {
        throw new Error('Failed to create airdrop transaction');
      }

      // Update wallet balance
      await this.updateWalletBalance(wallet.id, wallet.adaBalance - airdropRequest.amount);

      // Simulate airdrop processing
      setTimeout(async () => {
        await this.confirmTransaction(transaction.data!.id);
      }, 3000);

      return {
        id: transaction.data.id,
        walletId: wallet.id,
        type: 'airdrop',
        amount: airdropRequest.amount,
        tokenSymbol: airdropRequest.tokenSymbol,
        status: 'pending',
        timestamp: transaction.data.createdAt,
        description: `Airdrop to ${airdropRequest.recipientAddress}`
      };
    } catch (error) {
      console.error('Error processing airdrop:', error);
      throw error;
    }
  }

  /**
   * Get wallet transactions
   */
  public async getWalletTransactions(userId: string, limit: number = 50): Promise<WalletTransaction[]> {
    try {
      const wallet = await this.getOAuthWallet(userId);
      
      const result = await client.models.WalletTransaction.list({
        filter: { walletId: { eq: wallet.id } },
        limit: limit
      });

      if (!result.data) {
        return [];
      }

      return result.data.map(tx => ({
        id: tx.id,
        walletId: tx.walletId,
        type: tx.type as 'deposit' | 'withdrawal' | 'airdrop' | 'payment',
        amount: tx.amount,
        tokenSymbol: tx.tokenSymbol,
        txHash: tx.txHash,
        status: tx.status as 'pending' | 'confirmed' | 'failed',
        timestamp: tx.createdAt,
        description: tx.description
      }));
    } catch (error) {
      console.error('Error getting wallet transactions:', error);
      return [];
    }
  }

  /**
   * Get wallet balance in USD
   */
  public async getWalletBalanceUSD(userId: string): Promise<number> {
    try {
      const wallet = await this.getOAuthWallet(userId);
      const adaPrice = await this.coinbaseService.getTokenPrice('ADA');
      return wallet.adaBalance * adaPrice.price;
    } catch (error) {
      console.error('Error getting wallet balance in USD:', error);
      return 0;
    }
  }

  /**
   * Enable airdrop option for user
   */
  public async enableAirdropOption(userId: string, tokenSymbol: string, amount: number): Promise<void> {
    try {
      // This would typically update user preferences or create a notification
      // For now, we'll just log the action
      console.log(`Airdrop option enabled for user ${userId}: ${amount} ${tokenSymbol}`);
      
      // In production, this might:
      // - Update user preferences
      // - Send push notification
      // - Update UI state
      // - Create airdrop queue
    } catch (error) {
      console.error('Error enabling airdrop option:', error);
    }
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache status
   */
  public getCacheStatus(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

export default OAuthWalletService;
