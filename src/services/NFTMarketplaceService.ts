/**
 * NFTMarketplaceService - NFT marketplace integration
 * 
 * Supports:
 * - TapTools NFTs (Cardano) → jpg.store redirect
 * - ErgoAuctions NFTs (ERGO) → ergoauctions.org redirect
 */

export interface NFTCategory {
  id: string;
  name: string;
  chain: 'cardano' | 'ergo' | 'both';
  marketplace: string;
  marketplaceUrl: string;
  icon: string;
  description: string;
}

export interface NFTCollection {
  id: string;
  name: string;
  chain: 'cardano' | 'ergo';
  marketplace: string;
  url: string;
  icon: string;
  description: string;
  floorPrice: number;
  floorPriceCurrency: string;
  itemCount: number;
  ownerCount: number;
}

export interface NFTSearchResult {
  collections: NFTCollection[];
  totalCount: number;
}

class NFTMarketplaceService {
  private static instance: NFTMarketplaceService;
  
  private readonly CATEGORIES: NFTCategory[] = [
    {
      id: 'cardano_nfts',
      name: 'Cardano NFTs',
      chain: 'cardano',
      marketplace: 'TapTools',
      marketplaceUrl: 'https://jpg.store',
      icon: 'diamond',
      description: 'Cardano NFT collections on jpg.store (TapTools)'
    },
    {
      id: 'ergo_nfts',
      name: 'ERGO NFTs',
      chain: 'ergo',
      marketplace: 'ErgoAuctions',
      marketplaceUrl: 'https://ergoauctions.org',
      icon: 'cube',
      description: 'ERGO NFT collections on ErgoAuctions'
    }
  ];
  
  private readonly COLLECTIONS: NFTCollection[] = [
    // Cardano NFT Collections (jpg.store via TapTools)
    {
      id: 'cardano-dex_nft',
      name: 'Cardano DEX NFTs',
      chain: 'cardano',
      marketplace: 'TapTools',
      url: 'https://jpg.store/collection/cardano-dex',
      icon: 'swap-horizontal',
      description: 'Official Cardano DEX NFT collection',
      floorPrice: 50,
      floorPriceCurrency: 'ADA',
      itemCount: 1000,
      ownerCount: 450
    },
    {
      id: 'spacebudz',
      name: 'SpaceBudz',
      chain: 'cardano',
      marketplace: 'TapTools',
      url: 'https://jpg.store/collection/spacebudz',
      icon: 'rocket',
      description: 'SpaceBudz NFT collection on Cardano',
      floorPrice: 100,
      floorPriceCurrency: 'ADA',
      itemCount: 10000,
      ownerCount: 2000
    },
    // ERGO NFT Collections (ergoauctions.org)
    {
      id: 'ergo_ape_society',
      name: 'Ergo Ape Society',
      chain: 'ergo',
      marketplace: 'ErgoAuctions',
      url: 'https://ergoauctions.org/collection/ergo-ape-society',
      icon: 'flame',
      description: 'Ergo Ape Society NFT collection',
      floorPrice: 10,
      floorPriceCurrency: 'ERG',
      itemCount: 5000,
      ownerCount: 800
    },
    {
      id: 'sig_rsv_nfts',
      name: 'SIGMA RSV NFTs',
      chain: 'ergo',
      marketplace: 'ErgoAuctions',
      url: 'https://ergoauctions.org/collection/sigma-rsv',
      icon: 'cube',
      description: 'SIGMA Reserve NFT collection on ERGO',
      floorPrice: 5,
      floorPriceCurrency: 'ERG',
      itemCount: 2000,
      ownerCount: 400
    }
  ];
  
  private constructor() {}
  
  public static getInstance(): NFTMarketplaceService {
    if (!NFTMarketplaceService.instance) {
      NFTMarketplaceService.instance = new NFTMarketplaceService();
    }
    return NFTMarketplaceService.instance;
  }
  
  /**
   * Get all NFT categories
   */
  getCategories(): NFTCategory[] {
    return this.CATEGORIES;
  }
  
  /**
   * Get NFT collections for a specific chain
   */
  getCollectionsByChain(chain: 'cardano' | 'ergo'): NFTCollection[] {
    return this.COLLECTIONS.filter(collection => collection.chain === chain);
  }
  
  /**
   * Search NFT collections
   */
  searchCollections(query: string): NFTSearchResult {
    const searchTerm = query.toLowerCase();
    
    const collections = this.COLLECTIONS.filter(collection => 
      collection.name.toLowerCase().includes(searchTerm) ||
      collection.description.toLowerCase().includes(searchTerm) ||
      collection.marketplace.toLowerCase().includes(searchTerm)
    );
    
    return {
      collections,
      totalCount: collections.length
    };
  }
  
  /**
   * Get recommended collections
   */
  getRecommendedCollections(): NFTCollection[] {
    // Return collections sorted by popularity (itemCount * ownerCount)
    return [...this.COLLECTIONS].sort((a, b) => {
      const scoreA = a.itemCount * a.ownerCount;
      const scoreB = b.itemCount * b.ownerCount;
      return scoreB - scoreA;
    }).slice(0, 5);
  }
  
  /**
   * Get collection by ID
   */
  getCollectionById(id: string): NFTCollection | undefined {
    return this.COLLECTIONS.find(collection => collection.id === id);
  }
  
  /**
   * Get marketplace URL for a chain
   */
  getMarketplaceUrl(chain: 'cardano' | 'ergo'): string {
    const category = this.CATEGORIES.find(cat => cat.chain === chain);
    return category?.marketplaceUrl || '';
  }
  
  /**
   * Open NFT marketplace
   */
  openMarketplace(chain: 'cardano' | 'ergo'): void {
    const url = this.getMarketplaceUrl(chain);
    if (url) {
      // In production, use Linking.openURL(url)
      console.log(`Opening ${chain} NFT marketplace: ${url}`);
    }
  }
  
  /**
   * Open specific collection
   */
  openCollection(collection: NFTCollection): void {
    if (collection.url) {
      // In production, use Linking.openURL(collection.url)
      console.log(`Opening collection: ${collection.url}`);
    }
  }
  
  /**
   * Get all collections
   */
  getAllCollections(): NFTCollection[] {
    return this.COLLECTIONS;
  }

  /**
   * Get collections with auto-swap support
   * Integrates with NFTAutoSwapService for cheapest marketplace finding
   */
  async getCollectionsWithAutoSwap(walletAddress?: string): Promise<Array<NFTCollection & { autoSwapAvailable: boolean; bestPrice?: number }>> {
    const collections = this.getAllCollections();
    const NFTAutoSwapService = (await import('./NFTAutoSwapService')).default;
    
    return Promise.all(
      collections.map(async (collection) => {
        // Check if auto-swap is available for this collection
        const swapQuote = walletAddress 
          ? await NFTAutoSwapService.findCheapestListing(collection.id, walletAddress)
          : null;
        
        return {
          ...collection,
          autoSwapAvailable: swapQuote !== null,
          bestPrice: swapQuote?.bestListing.finalPrice
        };
      })
    );
  }
}

export default NFTMarketplaceService.getInstance();
