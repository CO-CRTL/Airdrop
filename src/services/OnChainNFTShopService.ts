/**
 * OnChainNFTShopService - In-house CNFT and ENFT shop with 0 fees
 * 
 * Features:
 * - On-chain NFT listings (Cardano CNFT, Ergo ENFT)
 * - 0 platform fees (only on-chain transaction fees)
 * - Direct peer-to-peer trading
 * - Star/Favorite functionality
 * - Most recent starred first sorting
 */

export interface OnChainNFTListing {
  id: string;
  assetId: string;
  policyId: string;
  chain: 'cardano' | 'ergo';
  sellerAddress: string;
  price: number;
  priceCurrency: string; // 'ADA', 'ERG', etc.
  nftName: string;
  nftImage?: string;
  nftMetadata?: any;
  listedAt: Date;
  expiresAt?: Date; // Optional expiration
  txHash: string; // On-chain transaction hash
  isActive: boolean;
  favoriteCount: number;
  viewCount: number;
  starredBy: string[]; // User IDs who starred
  lastStarredAt?: Date; // Most recent star timestamp
}

export interface CreateListingParams {
  assetId: string;
  policyId: string;
  chain: 'cardano' | 'ergo';
  sellerAddress: string;
  price: number;
  priceCurrency: string;
  nftName: string;
  nftImage?: string;
  nftMetadata?: any;
  expiresAt?: Date;
}

export interface ListingSearchFilters {
  chain?: 'cardano' | 'ergo' | 'both';
  priceMin?: number;
  priceMax?: number;
  currency?: string;
  sellerAddress?: string;
  policyId?: string;
  sortBy?: 'price' | 'date' | 'favorites' | 'recent_starred';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

class OnChainNFTShopService {
  private static instance: OnChainNFTShopService;
  private listings: Map<string, OnChainNFTListing> = new Map();
  private favorites: Map<string, Set<string>> = new Map(); // userId -> Set<listingId>
  private starTimestamps: Map<string, Date> = new Map(); // listingId -> lastStarredAt

  private constructor() {}

  public static getInstance(): OnChainNFTShopService {
    if (!OnChainNFTShopService.instance) {
      OnChainNFTShopService.instance = new OnChainNFTShopService();
    }
    return OnChainNFTShopService.instance;
  }

  /**
   * Create on-chain NFT listing (0 platform fees)
   */
  async createListing(params: CreateListingParams): Promise<{ success: boolean; listingId?: string; txHash?: string; error?: string }> {
    try {
      // Build on-chain transaction for listing
      // This would create a transaction that locks the NFT with listing metadata
      const listingId = `listing_${params.chain}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // For Cardano: Use CIP-68 or similar standard for on-chain metadata
      // For Ergo: Use EIP-4 token standard with listing metadata in registers
      
      let txHash: string;
      
      if (params.chain === 'cardano') {
        // Build Cardano transaction with listing metadata
        txHash = await this.createCardanoListing(params, listingId);
      } else {
        // Build Ergo transaction with listing metadata
        txHash = await this.createErgoListing(params, listingId);
      }

      const listing: OnChainNFTListing = {
        id: listingId,
        assetId: params.assetId,
        policyId: params.policyId,
        chain: params.chain,
        sellerAddress: params.sellerAddress,
        price: params.price,
        priceCurrency: params.priceCurrency,
        nftName: params.nftName,
        nftImage: params.nftImage,
        nftMetadata: params.nftMetadata,
        listedAt: new Date(),
        expiresAt: params.expiresAt,
        txHash,
        isActive: true,
        favoriteCount: 0,
        viewCount: 0,
        starredBy: []
      };

      this.listings.set(listingId, listing);

      return {
        success: true,
        listingId,
        txHash
      };
    } catch (error) {
      console.error('Error creating listing:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create listing'
      };
    }
  }

  /**
   * Create Cardano on-chain listing
   */
  private async createCardanoListing(params: CreateListingParams, listingId: string): Promise<string> {
    // Build Cardano transaction with CIP-68 metadata
    // This would use CardanoBlockchainService to create a transaction
    // that includes listing metadata in the NFT's metadata
    
    const listingMetadata = {
      listingId,
      price: params.price,
      currency: params.priceCurrency,
      sellerAddress: params.sellerAddress,
      listedAt: new Date().toISOString(),
      expiresAt: params.expiresAt?.toISOString()
    };

    // In production, this would:
    // 1. Build transaction using CardanoBlockchainService
    // 2. Include listing metadata in NFT's metadata
    // 3. Lock NFT in a smart contract or escrow
    // 4. Submit transaction to Cardano network
    
    // Placeholder - would use actual Cardano transaction building
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    // const txHash = await CardanoBlockchainService.buildListingTransaction(...);
    
    // For now, return mock txHash
    return `cardano_tx_${Date.now()}`;
  }

  /**
   * Create Ergo on-chain listing
   */
  private async createErgoListing(params: CreateListingParams, listingId: string): Promise<string> {
    // Build Ergo transaction with EIP-4 metadata
    // Store listing info in R4-R9 registers
    
    const listingMetadata = {
      listingId,
      price: params.price,
      currency: params.priceCurrency,
      sellerAddress: params.sellerAddress,
      listedAt: new Date().toISOString(),
      expiresAt: params.expiresAt?.toISOString()
    };

    // In production, this would:
    // 1. Build Ergo transaction with listing metadata in registers
    // 2. Lock NFT in ErgoScript contract
    // 3. Submit transaction to Ergo network
    
    // Placeholder - would use actual Ergo transaction building
    return `ergo_tx_${Date.now()}`;
  }

  /**
   * Search listings
   */
  async searchListings(filters: ListingSearchFilters): Promise<OnChainNFTListing[]> {
    let results = Array.from(this.listings.values())
      .filter(listing => listing.isActive);

    // Filter by chain
    if (filters.chain && filters.chain !== 'both') {
      results = results.filter(l => l.chain === filters.chain);
    }

    // Filter by price
    if (filters.priceMin !== undefined) {
      results = results.filter(l => l.price >= filters.priceMin!);
    }
    if (filters.priceMax !== undefined) {
      results = results.filter(l => l.price <= filters.priceMax!);
    }

    // Filter by currency
    if (filters.currency) {
      results = results.filter(l => l.priceCurrency === filters.currency);
    }

    // Filter by seller
    if (filters.sellerAddress) {
      results = results.filter(l => l.sellerAddress === filters.sellerAddress);
    }

    // Filter by policy ID
    if (filters.policyId) {
      results = results.filter(l => l.policyId === filters.policyId);
    }

    // Sort
    const sortBy = filters.sortBy || 'date';
    const sortOrder = filters.sortOrder || 'desc';

    results.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'date':
          comparison = a.listedAt.getTime() - b.listedAt.getTime();
          break;
        case 'favorites':
          comparison = a.favoriteCount - b.favoriteCount;
          break;
        case 'recent_starred':
          // Most recent starred first
          const aStarTime = a.lastStarredAt?.getTime() || 0;
          const bStarTime = b.lastStarredAt?.getTime() || 0;
          comparison = aStarTime - bStarTime;
          break;
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Paginate
    const offset = filters.offset || 0;
    const limit = filters.limit || 20;
    
    return results.slice(offset, offset + limit);
  }

  /**
   * Star/Favorite a listing
   */
  async starListing(userId: string, listingId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const listing = this.listings.get(listingId);
      if (!listing) {
        return { success: false, error: 'Listing not found' };
      }

      if (!this.favorites.has(userId)) {
        this.favorites.set(userId, new Set());
      }

      const userFavorites = this.favorites.get(userId)!;
      
      if (userFavorites.has(listingId)) {
        // Unstar
        userFavorites.delete(listingId);
        listing.favoriteCount = Math.max(0, listing.favoriteCount - 1);
        listing.starredBy = listing.starredBy.filter(id => id !== userId);
      } else {
        // Star
        userFavorites.add(listingId);
        listing.favoriteCount += 1;
        listing.starredBy.push(userId);
        listing.lastStarredAt = new Date();
        this.starTimestamps.set(listingId, new Date());
      }

      this.listings.set(listingId, listing);
      return { success: true };
    } catch (error) {
      console.error('Error starring listing:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to star listing'
      };
    }
  }

  /**
   * Get user's starred listings (most recent starred first)
   */
  async getUserStarredListings(userId: string): Promise<OnChainNFTListing[]> {
    const userFavorites = this.favorites.get(userId);
    if (!userFavorites || userFavorites.size === 0) {
      return [];
    }

    const starredListings = Array.from(userFavorites)
      .map(id => this.listings.get(id))
      .filter((listing): listing is OnChainNFTListing => listing !== undefined && listing.isActive)
      .sort((a, b) => {
        // Most recent starred first
        const aTime = a.lastStarredAt?.getTime() || 0;
        const bTime = b.lastStarredAt?.getTime() || 0;
        return bTime - aTime; // Descending (newest first)
      });

    return starredListings;
  }

  /**
   * Purchase NFT (execute on-chain transaction)
   */
  async purchaseNFT(
    listingId: string,
    buyerAddress: string,
    paymentAmount: number,
    paymentCurrency: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const listing = this.listings.get(listingId);
      if (!listing || !listing.isActive) {
        return { success: false, error: 'Listing not found or inactive' };
      }

      if (listing.price !== paymentAmount || listing.priceCurrency !== paymentCurrency) {
        return { success: false, error: 'Payment amount or currency mismatch' };
      }

      // Build on-chain purchase transaction
      // This would transfer NFT to buyer and payment to seller
      let purchaseTxHash: string;

      if (listing.chain === 'cardano') {
        purchaseTxHash = await this.executeCardanoPurchase(listing, buyerAddress, paymentAmount, paymentCurrency);
      } else {
        purchaseTxHash = await this.executeErgoPurchase(listing, buyerAddress, paymentAmount, paymentCurrency);
      }

      // Mark listing as inactive
      listing.isActive = false;
      this.listings.set(listingId, listing);

      return {
        success: true,
        txHash: purchaseTxHash
      };
    } catch (error) {
      console.error('Error purchasing NFT:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to purchase NFT'
      };
    }
  }

  /**
   * Execute Cardano purchase
   */
  private async executeCardanoPurchase(
    listing: OnChainNFTListing,
    buyerAddress: string,
    paymentAmount: number,
    paymentCurrency: string
  ): Promise<string> {
    // Build Cardano transaction:
    // 1. Transfer NFT from escrow to buyer
    // 2. Transfer payment from buyer to seller
    // 3. Only on-chain fees (0 platform fees)
    
    // Placeholder
    return `cardano_purchase_tx_${Date.now()}`;
  }

  /**
   * Execute Ergo purchase
   */
  private async executeErgoPurchase(
    listing: OnChainNFTListing,
    buyerAddress: string,
    paymentAmount: number,
    paymentCurrency: string
  ): Promise<string> {
    // Build Ergo transaction:
    // 1. Transfer NFT from contract to buyer
    // 2. Transfer payment from buyer to seller
    // 3. Only on-chain fees (0 platform fees)
    
    // Placeholder
    return `ergo_purchase_tx_${Date.now()}`;
  }

  /**
   * Get listings for a specific wallet (for wallet view toggle)
   */
  async getWalletListings(walletAddress: string, onSaleOnly: boolean = false): Promise<OnChainNFTListing[]> {
    let listings = Array.from(this.listings.values())
      .filter(l => l.sellerAddress === walletAddress);

    if (onSaleOnly) {
      listings = listings.filter(l => l.isActive);
    }

    return listings.sort((a, b) => b.listedAt.getTime() - a.listedAt.getTime());
  }

  /**
   * Cancel listing
   */
  async cancelListing(listingId: string, sellerAddress: string): Promise<{ success: boolean; error?: string }> {
    try {
      const listing = this.listings.get(listingId);
      if (!listing) {
        return { success: false, error: 'Listing not found' };
      }

      if (listing.sellerAddress !== sellerAddress) {
        return { success: false, error: 'Unauthorized' };
      }

      // Build on-chain cancellation transaction (unlock NFT)
      listing.isActive = false;
      this.listings.set(listingId, listing);

      return { success: true };
    } catch (error) {
      console.error('Error canceling listing:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel listing'
      };
    }
  }
}

export default OnChainNFTShopService.getInstance();

