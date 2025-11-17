/**
 * Model Marketplace Service
 * Sell API keys to access on-chain AI models
 * Crypto-native payments (Cardano, Ergo)
 */

import ModelBuilderService, { OnChainModel } from './ModelBuilderService';

export interface ModelKeyListing {
  listingId: string;
  modelId: string;
  sellerId: string;
  model: OnChainModel;
  price: {
    ada?: number;
    erg?: number;
    usd?: number;
  };
  keyType: 'single_use' | 'multi_use' | 'unlimited' | 'time_based';
  usageLimit?: number; // For multi_use
  expiryDays?: number; // For time_based
  description: string;
  features: string[];
  status: 'active' | 'paused' | 'sold_out' | 'expired';
  totalKeys: number;
  soldKeys: number;
  revenue: number;
  createdAt: Date;
}

export interface ModelApiKey {
  keyId: string;
  listingId: string;
  buyerId: string;
  modelId: string;
  apiKey: string;
  keyType: ModelKeyListing['keyType'];
  usageCount: number;
  usageLimit?: number;
  expiresAt?: Date;
  createdAt: Date;
  isActive: boolean;
}

export interface PurchaseKeyRequest {
  listingId: string;
  buyerId: string;
  paymentCurrency: 'ada' | 'erg' | 'usd';
  transactionHash: string; // On-chain payment proof
}

export interface PurchaseKeyResult {
  success: boolean;
  apiKey?: ModelApiKey;
  error?: string;
}

class ModelMarketplaceService {
  private static instance: ModelMarketplaceService;
  private listings: Map<string, ModelKeyListing> = new Map();
  private apiKeys: Map<string, ModelApiKey> = new Map();
  private keyToModel: Map<string, string> = new Map(); // apiKey -> modelId

  private constructor() {}

  public static getInstance(): ModelMarketplaceService {
    if (!ModelMarketplaceService.instance) {
      ModelMarketplaceService.instance = new ModelMarketplaceService();
    }
    return ModelMarketplaceService.instance;
  }

  /**
   * List model for sale with API keys
   */
  async listModelForSale(
    sellerId: string,
    modelId: string,
    price: ModelKeyListing['price'],
    keyType: ModelKeyListing['keyType'],
    description: string,
    features: string[],
    totalKeys: number = 100,
    usageLimit?: number,
    expiryDays?: number
  ): Promise<{ success: boolean; listingId?: string; error?: string }> {
    try {
      const modelBuilder = ModelBuilderService;
      const model = modelBuilder.getModel(modelId);

      if (!model) {
        return {
          success: false,
          error: 'Model not found'
        };
      }

      if (model.userId !== sellerId) {
        return {
          success: false,
          error: 'You do not own this model'
        };
      }

      const listingId = `listing_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const listing: ModelKeyListing = {
        listingId,
        modelId,
        sellerId,
        model,
        price,
        keyType,
        usageLimit,
        expiryDays,
        description,
        features,
        status: 'active',
        totalKeys,
        soldKeys: 0,
        revenue: 0,
        createdAt: new Date()
      };

      this.listings.set(listingId, listing);

      return {
        success: true,
        listingId
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create listing'
      };
    }
  }

  /**
   * Purchase API key for model
   */
  async purchaseKey(
    request: PurchaseKeyRequest
  ): Promise<PurchaseKeyResult> {
    try {
      const listing = this.listings.get(request.listingId);
      if (!listing) {
        return {
          success: false,
          error: 'Listing not found'
        };
      }

      if (listing.status !== 'active') {
        return {
          success: false,
          error: `Listing is ${listing.status}`
        };
      }

      if (listing.soldKeys >= listing.totalKeys) {
        return {
          success: false,
          error: 'All keys sold out'
        };
      }

      // Verify payment transaction
      const paymentVerified = await this.verifyPayment(
        request.transactionHash,
        request.paymentCurrency,
        listing.price
      );

      if (!paymentVerified) {
        return {
          success: false,
          error: 'Payment verification failed'
        };
      }

      // Generate API key
      const apiKey = this.generateApiKey(listing.modelId);
      const keyId = `key_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      let expiresAt: Date | undefined;
      if (listing.keyType === 'time_based' && listing.expiryDays) {
        expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + listing.expiryDays);
      }

      const modelKey: ModelApiKey = {
        keyId,
        listingId: request.listingId,
        buyerId: request.buyerId,
        modelId: listing.modelId,
        apiKey,
        keyType: listing.keyType,
        usageCount: 0,
        usageLimit: listing.usageLimit,
        expiresAt,
        createdAt: new Date(),
        isActive: true
      };

      this.apiKeys.set(keyId, modelKey);
      this.keyToModel.set(apiKey, listing.modelId);

      // Update listing
      listing.soldKeys++;
      const priceAmount = listing.price[request.paymentCurrency] || listing.price.usd || 0;
      listing.revenue += priceAmount;

      // If all keys sold, mark as sold out
      if (listing.soldKeys >= listing.totalKeys) {
        listing.status = 'sold_out';
      }

      return {
        success: true,
        apiKey: modelKey
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to purchase key'
      };
    }
  }

  /**
   * Verify payment transaction on blockchain
   */
  private async verifyPayment(
    txHash: string,
    currency: 'ada' | 'erg' | 'usd',
    expectedPrice: ModelKeyListing['price']
  ): Promise<boolean> {
    try {
      // In production, this would:
      // 1. Query blockchain for transaction
      // 2. Verify amount matches expected price
      // 3. Verify transaction is confirmed
      // 4. Verify recipient address is correct

      // For now, validate format
      return txHash.length > 20 && expectedPrice[currency] !== undefined;
    } catch {
      return false;
    }
  }

  /**
   * Generate secure API key
   */
  private generateApiKey(modelId: string): string {
    const prefix = `model_${modelId.substring(0, 8)}`;
    const random = Math.random().toString(36).substr(2, 32);
    return `${prefix}_${random}`;
  }

  /**
   * Validate API key and get model ID
   */
  async validateApiKey(apiKey: string): Promise<{
    valid: boolean;
    modelId?: string;
    key?: ModelApiKey;
    error?: string;
  }> {
    try {
      const modelId = this.keyToModel.get(apiKey);
      if (!modelId) {
        return {
          valid: false,
          error: 'Invalid API key'
        };
      }

      // Find the key
      const key = Array.from(this.apiKeys.values()).find(k => k.apiKey === apiKey);
      if (!key) {
        return {
          valid: false,
          error: 'API key not found'
        };
      }

      // Check if key is active
      if (!key.isActive) {
        return {
          valid: false,
          error: 'API key is inactive'
        };
      }

      // Check expiry
      if (key.expiresAt && key.expiresAt < new Date()) {
        return {
          valid: false,
          error: 'API key has expired'
        };
      }

      // Check usage limit
      if (key.usageLimit && key.usageCount >= key.usageLimit) {
        return {
          valid: false,
          error: 'API key usage limit reached'
        };
      }

      return {
        valid: true,
        modelId,
        key
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Validation failed'
      };
    }
  }

  /**
   * Record API key usage
   */
  async recordUsage(apiKey: string): Promise<{ success: boolean; error?: string }> {
    try {
      const validation = await this.validateApiKey(apiKey);
      if (!validation.valid || !validation.key) {
        return {
          success: false,
          error: validation.error || 'Invalid API key'
        };
      }

      const key = validation.key;
      key.usageCount++;

      // Check if key should be deactivated
      if (key.usageLimit && key.usageCount >= key.usageLimit) {
        key.isActive = false;
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record usage'
      };
    }
  }

  /**
   * Get all active listings
   */
  getActiveListings(): ModelKeyListing[] {
    return Array.from(this.listings.values()).filter(l => l.status === 'active');
  }

  /**
   * Get listings by seller
   */
  getSellerListings(sellerId: string): ModelKeyListing[] {
    return Array.from(this.listings.values()).filter(l => l.sellerId === sellerId);
  }

  /**
   * Get buyer's API keys
   */
  getBuyerKeys(buyerId: string): ModelApiKey[] {
    return Array.from(this.apiKeys.values()).filter(k => k.buyerId === buyerId && k.isActive);
  }

  /**
   * Get listing by ID
   */
  getListing(listingId: string): ModelKeyListing | undefined {
    return this.listings.get(listingId);
  }
}

export default ModelMarketplaceService.getInstance();


