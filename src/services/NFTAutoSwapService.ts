/**
 * NFTAutoSwapService - Auto swap NFTs on cheapest marketplace
 * 
 * Features:
 * - Finds cheapest NFT listing across multiple marketplaces
 * - NFT discount detection (JPG coin, Chilled kongs, Funplastic NFTs)
 * - Holder verification for discount eligibility
 * - Automatic swap execution on best price
 */

export interface NFTListing {
  nftId: string;
  nftName: string;
  policyId: string;
  assetId: string;
  marketplace: string;
  marketplaceUrl: string;
  price: number;
  priceCurrency: string; // 'ADA', 'ERG', etc.
  listingUrl: string;
  sellerAddress: string;
  discountEligible: boolean;
  discountType?: 'jpg_coin' | 'chilled_kongs' | 'funplastic';
  discountAmount?: number; // Discount percentage or fixed amount
  finalPrice: number; // Price after discount
}

export interface NFTSwapQuote {
  nftId: string;
  nftName: string;
  bestListing: NFTListing;
  alternativeListings: NFTListing[];
  savings: number; // Amount saved vs. most expensive
  discountApplied: boolean;
  discountType?: string;
  estimatedTotalCost: number; // Including marketplace fees
}

export interface NFTDiscountEligibility {
  hasJPGCoin: boolean;
  hasChilledKongs: boolean;
  hasFunplastic: boolean;
  eligibleDiscounts: Array<{
    type: 'jpg_coin' | 'chilled_kongs' | 'funplastic';
    discount: number;
    description: string;
  }>;
}

// Known NFT discount collections
const DISCOUNT_COLLECTIONS = {
  jpg_coin: {
    policyId: 'JPG_COIN_POLICY_ID', // Replace with actual policy ID
    name: 'JPG Coin',
    discount: 0.1, // 10% discount
    description: '10% discount for JPG coin holders'
  },
  chilled_kongs: {
    policyId: 'CHILLED_KONGS_POLICY_ID', // Replace with actual policy ID
    name: 'Chilled Kongs',
    discount: 0.15, // 15% discount
    description: '15% discount for Chilled Kongs NFT holders'
  },
  funplastic: {
    policyId: 'FUNPLASTIC_POLICY_ID', // Replace with actual policy ID
    name: 'Funplastic NFTs',
    discount: 0.05, // 5% discount or 1 ADA special price
    specialPrice: 1, // 1 ADA special price
    description: '1 ADA special price for Funplastic NFT holders'
  }
};

class NFTAutoSwapService {
  private static instance: NFTAutoSwapService;
  private readonly marketplaces = [
    { id: 'jpg_store', name: 'JPG.Store', apiUrl: 'https://api.jpg.store', fee: 0.025 },
    { id: 'cnft', name: 'CNFT', apiUrl: 'https://api.cnft.io', fee: 0.025 },
    { id: 'jpg_coin', name: 'JPG Coin Marketplace', apiUrl: 'https://api.jpgcoin.io', fee: 0.02 }, // Lower fee for JPG coin holders
    { id: 'tiamonds', name: 'Tiamonds', apiUrl: 'https://api.tiamonds.io', fee: 0.03 },
  ];

  private constructor() {}

  public static getInstance(): NFTAutoSwapService {
    if (!NFTAutoSwapService.instance) {
      NFTAutoSwapService.instance = new NFTAutoSwapService();
    }
    return NFTAutoSwapService.instance;
  }

  /**
   * Check if wallet holds discount-eligible NFTs
   */
  async checkDiscountEligibility(walletAddress: string): Promise<NFTDiscountEligibility> {
    try {
      // Query wallet for discount-eligible NFTs
      const holdings = await this.queryWalletNFTs(walletAddress);
      
      const hasJPGCoin = holdings.some(nft => 
        nft.policyId === DISCOUNT_COLLECTIONS.jpg_coin.policyId
      );
      
      const hasChilledKongs = holdings.some(nft => 
        nft.policyId === DISCOUNT_COLLECTIONS.chilled_kongs.policyId
      );
      
      const hasFunplastic = holdings.some(nft => 
        nft.policyId === DISCOUNT_COLLECTIONS.funplastic.policyId
      );

      const eligibleDiscounts = [];
      if (hasJPGCoin) {
        eligibleDiscounts.push({
          type: 'jpg_coin' as const,
          discount: DISCOUNT_COLLECTIONS.jpg_coin.discount,
          description: DISCOUNT_COLLECTIONS.jpg_coin.description
        });
      }
      if (hasChilledKongs) {
        eligibleDiscounts.push({
          type: 'chilled_kongs' as const,
          discount: DISCOUNT_COLLECTIONS.chilled_kongs.discount,
          description: DISCOUNT_COLLECTIONS.chilled_kongs.description
        });
      }
      if (hasFunplastic) {
        eligibleDiscounts.push({
          type: 'funplastic' as const,
          discount: DISCOUNT_COLLECTIONS.funplastic.discount,
          description: DISCOUNT_COLLECTIONS.funplastic.description
        });
      }

      return {
        hasJPGCoin,
        hasChilledKongs,
        hasFunplastic,
        eligibleDiscounts
      };
    } catch (error) {
      console.error('Error checking discount eligibility:', error);
      return {
        hasJPGCoin: false,
        hasChilledKongs: false,
        hasFunplastic: false,
        eligibleDiscounts: []
      };
    }
  }

  /**
   * Query wallet NFTs (via TapTools or similar)
   */
  private async queryWalletNFTs(walletAddress: string): Promise<Array<{ policyId: string; assetId: string }>> {
    try {
      // Use TapTools API or similar to query wallet NFTs
      const response = await fetch(`https://api.taptools.io/api/v1/wallet/${walletAddress}/assets`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to query wallet NFTs: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Filter for NFTs only (assets with quantity 1)
      return (data.assets || [])
        .filter((asset: any) => asset.quantity === 1 && asset.policyId)
        .map((asset: any) => ({
          policyId: asset.policyId,
          assetId: asset.assetId || asset.unit
        }));
    } catch (error) {
      console.error('Error querying wallet NFTs:', error);
      return [];
    }
  }

  /**
   * Find cheapest NFT listing across all marketplaces
   */
  async findCheapestListing(
    nftId: string,
    walletAddress?: string
  ): Promise<NFTSwapQuote | null> {
    try {
      const allListings: NFTListing[] = [];
      const discountEligibility = walletAddress 
        ? await this.checkDiscountEligibility(walletAddress)
        : null;

      // Query all marketplaces in parallel
      const marketplaceQueries = this.marketplaces.map(marketplace =>
        this.queryMarketplaceListings(marketplace, nftId, discountEligibility)
      );

      const marketplaceResults = await Promise.allSettled(marketplaceQueries);
      
      marketplaceResults.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allListings.push(...result.value);
        } else {
          console.error(`Error querying ${this.marketplaces[index].name}:`, result.status === 'rejected' ? result.reason : 'Unknown error');
        }
      });

      if (allListings.length === 0) {
        return null;
      }

      // Sort by final price (after discount)
      allListings.sort((a, b) => a.finalPrice - b.finalPrice);
      
      const bestListing = allListings[0];
      const alternativeListings = allListings.slice(1, 4); // Top 3 alternatives
      
      const mostExpensive = allListings[allListings.length - 1];
      const savings = mostExpensive.finalPrice - bestListing.finalPrice;

      return {
        nftId,
        nftName: bestListing.nftName,
        bestListing,
        alternativeListings,
        savings,
        discountApplied: bestListing.discountEligible,
        discountType: bestListing.discountType,
        estimatedTotalCost: bestListing.finalPrice * (1 + this.marketplaces.find(m => m.id === bestListing.marketplace)?.fee || 0.025)
      };
    } catch (error) {
      console.error('Error finding cheapest listing:', error);
      return null;
    }
  }

  /**
   * Query listings from a specific marketplace
   */
  private async queryMarketplaceListings(
    marketplace: { id: string; name: string; apiUrl: string; fee: number },
    nftId: string,
    discountEligibility: NFTDiscountEligibility | null
  ): Promise<NFTListing[]> {
    try {
      // Query marketplace API (example structure)
      const response = await fetch(`${marketplace.apiUrl}/listings/${nftId}`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Marketplace API error: ${response.statusText}`);
      }

      const data = await response.json();
      const listings = data.listings || [];

      return listings.map((listing: any) => {
        let discountEligible = false;
        let discountType: 'jpg_coin' | 'chilled_kongs' | 'funplastic' | undefined;
        let discountAmount: number | undefined;
        let finalPrice = listing.price;

        // Check discount eligibility
        if (discountEligibility) {
          // JPG Coin discount (especially on JPG Coin marketplace)
          if (discountEligibility.hasJPGCoin && marketplace.id === 'jpg_coin') {
            discountEligible = true;
            discountType = 'jpg_coin';
            discountAmount = DISCOUNT_COLLECTIONS.jpg_coin.discount;
            finalPrice = listing.price * (1 - discountAmount);
          }
          
          // Chilled Kongs discount
          if (discountEligibility.hasChilledKongs) {
            discountEligible = true;
            discountType = 'chilled_kongs';
            discountAmount = DISCOUNT_COLLECTIONS.chilled_kongs.discount;
            finalPrice = listing.price * (1 - discountAmount);
          }
          
          // Funplastic special price (1 ADA)
          if (discountEligibility.hasFunplastic && listing.price >= 1) {
            discountEligible = true;
            discountType = 'funplastic';
            discountAmount = listing.price - DISCOUNT_COLLECTIONS.funplastic.specialPrice!;
            finalPrice = DISCOUNT_COLLECTIONS.funplastic.specialPrice!;
          }
        }

        return {
          nftId: listing.nftId || nftId,
          nftName: listing.name || listing.nftName || 'Unknown NFT',
          policyId: listing.policyId,
          assetId: listing.assetId,
          marketplace: marketplace.id,
          marketplaceUrl: marketplace.apiUrl,
          price: listing.price,
          priceCurrency: listing.currency || 'ADA',
          listingUrl: listing.url || `${marketplace.apiUrl}/listing/${listing.id}`,
          sellerAddress: listing.sellerAddress,
          discountEligible,
          discountType,
          discountAmount,
          finalPrice
        };
      });
    } catch (error) {
      console.error(`Error querying ${marketplace.name}:`, error);
      return [];
    }
  }

  /**
   * Execute auto-swap on cheapest marketplace
   */
  async executeAutoSwap(
    quote: NFTSwapQuote,
    walletAddress: string,
    paymentMethod: 'ADA' | 'CO' | 'PY' = 'ADA'
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const listing = quote.bestListing;
      
      // Build transaction for NFT purchase
      // This would integrate with the marketplace's purchase API
      const purchaseResponse = await fetch(`${listing.marketplaceUrl}/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          listingId: listing.assetId,
          buyerAddress: walletAddress,
          paymentMethod,
          discountApplied: listing.discountEligible,
          discountType: listing.discountType
        })
      });

      if (!purchaseResponse.ok) {
        throw new Error(`Purchase failed: ${purchaseResponse.statusText}`);
      }

      const purchaseData = await purchaseResponse.json();

      return {
        success: true,
        txHash: purchaseData.txHash || purchaseData.transactionHash
      };
    } catch (error) {
      console.error('Error executing auto-swap:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to execute auto-swap'
      };
    }
  }
}

export default NFTAutoSwapService.getInstance();

