/**
 * ViewOnlyMarketplaceService - Premium data, no cookies policy
 * Integrates with multiple stores for view-only browsing
 * No payment processing, no revenue sharing, no compliance issues
 */

export interface ViewOnlyProduct {
  id: string;
  provider: string;
  providerId: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  currency: string;
  discount?: number;
  image: string;
  images: string[];
  brand?: string;
  category: string;
  subcategory?: string;
  inStock: boolean;
  rating?: number;
  reviews?: number;
  externalUrl: string; // Product page URL
  checkoutUrl?: string; // Direct checkout URL
  shipping?: {
    free: boolean;
    cost: number;
    estimatedDays: number;
  };
  seller?: {
    name: string;
    rating: number;
    verified: boolean;
  };
  metadata: {
    lastUpdated: string;
    popularity: number;
    trending: boolean;
    featured: boolean;
  };
}

export interface ViewOnlySearchFilters {
  query?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  freeShipping?: boolean;
  rating?: number;
  sortBy?: 'relevance' | 'price' | 'rating' | 'popularity' | 'newest';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  providers?: string[]; // Filter by specific providers
}

export interface ViewOnlySearchResult {
  products: ViewOnlyProduct[];
  total: number;
  page: number;
  hasMore: boolean;
  providers: {
    amazon: number;
    ebay: number;
    etsy: number;
    walmart: number;
    target: number;
    shopify: number;
    bestbuy: number;
    homedepot: number;
    lowes: number;
    newegg: number;
    overstock: number;
    wayfair: number;
    steam: number;
    gamestop: number;
    microcenter: number;
    officedepot: number;
    staples: number;
    bedbathbeyond: number;
  };
  categories: { [key: string]: number };
}

export interface ViewOnlyProvider {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  baseUrl: string;
  rateLimit: number; // requests per minute
  lastRequest?: number;
}

class ViewOnlyMarketplaceService {
  private static instance: ViewOnlyMarketplaceService;
  private providers: Map<string, ViewOnlyProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();
  
  // No cookies policy - premium data approach
  private readonly NO_COOKIES_POLICY = true;
  private readonly PREMIUM_DATA_APPROACH = true;

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): ViewOnlyMarketplaceService {
    if (!ViewOnlyMarketplaceService.instance) {
      ViewOnlyMarketplaceService.instance = new ViewOnlyMarketplaceService();
    }
    return ViewOnlyMarketplaceService.instance;
  }

  private initializeProviders(): void {
    // Amazon - Product Advertising API
    this.providers.set('amazon', {
      id: 'amazon',
      name: 'Amazon',
      enabled: false,
      baseUrl: 'https://webservices.amazon.com',
      rateLimit: 5000 // Scales automatically with sales volume and API tier
    });

    // eBay - Finding API
    this.providers.set('ebay', {
      id: 'ebay',
      name: 'eBay',
      enabled: false,
      baseUrl: 'https://api.ebay.com',
      rateLimit: 5000
    });

    // Etsy - Public API
    this.providers.set('etsy', {
      id: 'etsy',
      name: 'Etsy',
      enabled: false,
      baseUrl: 'https://openapi.etsy.com',
      rateLimit: 10000
    });

    // Walmart - Open API
    this.providers.set('walmart', {
      id: 'walmart',
      name: 'Walmart',
      enabled: false,
      baseUrl: 'https://developer.walmartlabs.com',
      rateLimit: 5000
    });

    // Target - RedCircle API
    this.providers.set('target', {
      id: 'target',
      name: 'Target',
      enabled: false,
      baseUrl: 'https://redcircle.target.com',
      rateLimit: 1000
    });

    // Shopify - Admin API
    this.providers.set('shopify', {
      id: 'shopify',
      name: 'Shopify',
      enabled: false,
      baseUrl: 'https://your-shop.myshopify.com/admin/api/2023-10',
      rateLimit: 10000 // Scales automatically with usage and API tier
    });

    // Best Buy - Best Buy API
    this.providers.set('bestbuy', {
      id: 'bestbuy',
      name: 'Best Buy',
      enabled: false,
      baseUrl: 'https://api.bestbuy.com/v1',
      rateLimit: 1000
    });

    // Home Depot - Home Depot API
    this.providers.set('homedepot', {
      id: 'homedepot',
      name: 'Home Depot',
      enabled: false,
      baseUrl: 'https://api.homedepot.com',
      rateLimit: 1000
    });

    // Lowe's - Lowe's API
    this.providers.set('lowes', {
      id: 'lowes',
      name: 'Lowe\'s',
      enabled: false,
      baseUrl: 'https://api.lowes.com',
      rateLimit: 1000
    });

    // Newegg - Newegg API
    this.providers.set('newegg', {
      id: 'newegg',
      name: 'Newegg',
      enabled: false,
      baseUrl: 'https://api.newegg.com',
      rateLimit: 1000
    });

    // Overstock - Overstock API
    this.providers.set('overstock', {
      id: 'overstock',
      name: 'Overstock',
      enabled: false,
      baseUrl: 'https://api.overstock.com',
      rateLimit: 1000
    });

    // Wayfair - Wayfair API
    this.providers.set('wayfair', {
      id: 'wayfair',
      name: 'Wayfair',
      enabled: false,
      baseUrl: 'https://api.wayfair.com',
      rateLimit: 1000
    });

    // Steam - Steam Web API (Gaming)
    this.providers.set('steam', {
      id: 'steam',
      name: 'Steam',
      enabled: false,
      baseUrl: 'https://store.steampowered.com/api',
      rateLimit: 200 // 200 requests per 5 minutes
    });

    // GameStop - GameStop API
    this.providers.set('gamestop', {
      id: 'gamestop',
      name: 'GameStop',
      enabled: false,
      baseUrl: 'https://api.gamestop.com',
      rateLimit: 1000
    });

    // Micro Center - Micro Center API
    this.providers.set('microcenter', {
      id: 'microcenter',
      name: 'Micro Center',
      enabled: false,
      baseUrl: 'https://api.microcenter.com',
      rateLimit: 1000
    });

    // Office Depot - Office Depot API
    this.providers.set('officedepot', {
      id: 'officedepot',
      name: 'Office Depot',
      enabled: false,
      baseUrl: 'https://api.officedepot.com',
      rateLimit: 1000
    });

    // Staples - Staples API
    this.providers.set('staples', {
      id: 'staples',
      name: 'Staples',
      enabled: false,
      baseUrl: 'https://api.staples.com',
      rateLimit: 1000
    });

    // Bed Bath & Beyond - Bed Bath & Beyond API
    this.providers.set('bedbathbeyond', {
      id: 'bedbathbeyond',
      name: 'Bed Bath & Beyond',
      enabled: false,
      baseUrl: 'https://api.bedbathandbeyond.com',
      rateLimit: 1000
    });

    // Additional Gaming & Tech APIs
    this.providers.set('epicgames', {
      id: 'epicgames',
      name: 'Epic Games Store',
      enabled: false,
      baseUrl: 'https://store.epicgames.com/api',
      rateLimit: 1000
    });

    this.providers.set('gog', {
      id: 'gog',
      name: 'GOG',
      enabled: false,
      baseUrl: 'https://api.gog.com',
      rateLimit: 1000
    });

    this.providers.set('humblebundle', {
      id: 'humblebundle',
      name: 'Humble Bundle',
      enabled: false,
      baseUrl: 'https://api.humblebundle.com',
      rateLimit: 1000
    });

    // Fashion & Beauty APIs
    this.providers.set('nordstrom', {
      id: 'nordstrom',
      name: 'Nordstrom',
      enabled: false,
      baseUrl: 'https://api.nordstrom.com',
      rateLimit: 1000
    });

    this.providers.set('macys', {
      id: 'macys',
      name: 'Macy\'s',
      enabled: false,
      baseUrl: 'https://api.macys.com',
      rateLimit: 1000
    });

    this.providers.set('sephora', {
      id: 'sephora',
      name: 'Sephora',
      enabled: false,
      baseUrl: 'https://api.sephora.com',
      rateLimit: 1000
    });

    this.providers.set('ulta', {
      id: 'ulta',
      name: 'Ulta Beauty',
      enabled: false,
      baseUrl: 'https://api.ulta.com',
      rateLimit: 1000
    });

    // Sports & Outdoor APIs
    this.providers.set('dickssportinggoods', {
      id: 'dickssportinggoods',
      name: 'Dick\'s Sporting Goods',
      enabled: false,
      baseUrl: 'https://api.dickssportinggoods.com',
      rateLimit: 1000
    });

    this.providers.set('rei', {
      id: 'rei',
      name: 'REI',
      enabled: false,
      baseUrl: 'https://api.rei.com',
      rateLimit: 1000
    });

    this.providers.set('academy', {
      id: 'academy',
      name: 'Academy Sports',
      enabled: false,
      baseUrl: 'https://api.academy.com',
      rateLimit: 1000
    });

    // Pet & Baby APIs
    this.providers.set('petco', {
      id: 'petco',
      name: 'Petco',
      enabled: false,
      baseUrl: 'https://api.petco.com',
      rateLimit: 1000
    });

    this.providers.set('petsmart', {
      id: 'petsmart',
      name: 'PetSmart',
      enabled: false,
      baseUrl: 'https://api.petsmart.com',
      rateLimit: 1000
    });

    this.providers.set('buybuybaby', {
      id: 'buybuybaby',
      name: 'Buy Buy Baby',
      enabled: false,
      baseUrl: 'https://api.buybuybaby.com',
      rateLimit: 1000
    });

    // Auto & Tools APIs
    this.providers.set('autozone', {
      id: 'autozone',
      name: 'AutoZone',
      enabled: false,
      baseUrl: 'https://api.autozone.com',
      rateLimit: 1000
    });

    this.providers.set('oreilly', {
      id: 'oreilly',
      name: 'O\'Reilly Auto Parts',
      enabled: false,
      baseUrl: 'https://api.oreillyauto.com',
      rateLimit: 1000
    });

    this.providers.set('harborfreight', {
      id: 'harborfreight',
      name: 'Harbor Freight',
      enabled: false,
      baseUrl: 'https://api.harborfreight.com',
      rateLimit: 1000
    });

    // Additional Fashion & Beauty APIs
    this.providers.set('zara', {
      id: 'zara',
      name: 'Zara',
      enabled: false,
      baseUrl: 'https://api.zara.com',
      rateLimit: 1000
    });

    this.providers.set('uniqlo', {
      id: 'uniqlo',
      name: 'Uniqlo',
      enabled: false,
      baseUrl: 'https://api.uniqlo.com',
      rateLimit: 1000
    });

    this.providers.set('hollister', {
      id: 'hollister',
      name: 'Hollister',
      enabled: false,
      baseUrl: 'https://api.hollister.com',
      rateLimit: 1000
    });

    this.providers.set('abercrombie', {
      id: 'abercrombie',
      name: 'Abercrombie & Fitch',
      enabled: false,
      baseUrl: 'https://api.abercrombie.com',
      rateLimit: 1000
    });

    // Additional Electronics & Tech APIs
    this.providers.set('bose', {
      id: 'bose',
      name: 'Bose',
      enabled: false,
      baseUrl: 'https://api.bose.com',
      rateLimit: 1000
    });

    this.providers.set('sony', {
      id: 'sony',
      name: 'Sony',
      enabled: false,
      baseUrl: 'https://api.sony.com',
      rateLimit: 1000
    });

    this.providers.set('samsung', {
      id: 'samsung',
      name: 'Samsung',
      enabled: false,
      baseUrl: 'https://api.samsung.com',
      rateLimit: 1000
    });

    this.providers.set('apple', {
      id: 'apple',
      name: 'Apple Store',
      enabled: false,
      baseUrl: 'https://api.apple.com',
      rateLimit: 1000
    });

    // Additional Home & Garden APIs
    this.providers.set('ikea', {
      id: 'ikea',
      name: 'IKEA',
      enabled: false,
      baseUrl: 'https://api.ikea.com',
      rateLimit: 1000
    });

    this.providers.set('crateandbarrel', {
      id: 'crateandbarrel',
      name: 'Crate & Barrel',
      enabled: false,
      baseUrl: 'https://api.crateandbarrel.com',
      rateLimit: 1000
    });

    this.providers.set('westelm', {
      id: 'westelm',
      name: 'West Elm',
      enabled: false,
      baseUrl: 'https://api.westelm.com',
      rateLimit: 1000
    });

    // Additional Sports & Outdoor APIs
    this.providers.set('nike', {
      id: 'nike',
      name: 'Nike',
      enabled: false,
      baseUrl: 'https://api.nike.com',
      rateLimit: 1000
    });

    this.providers.set('adidas', {
      id: 'adidas',
      name: 'Adidas',
      enabled: false,
      baseUrl: 'https://api.adidas.com',
      rateLimit: 1000
    });

    this.providers.set('underarmour', {
      id: 'underarmour',
      name: 'Under Armour',
      enabled: false,
      baseUrl: 'https://api.underarmour.com',
      rateLimit: 1000
    });

    this.providers.set('patagonia', {
      id: 'patagonia',
      name: 'Patagonia',
      enabled: false,
      baseUrl: 'https://api.patagonia.com',
      rateLimit: 1000
    });

    // Additional Gaming & Entertainment APIs
    this.providers.set('xbox', {
      id: 'xbox',
      name: 'Xbox Store',
      enabled: false,
      baseUrl: 'https://api.xbox.com',
      rateLimit: 1000
    });

    this.providers.set('playstation', {
      id: 'playstation',
      name: 'PlayStation Store',
      enabled: false,
      baseUrl: 'https://api.playstation.com',
      rateLimit: 1000
    });

    this.providers.set('nintendo', {
      id: 'nintendo',
      name: 'Nintendo Store',
      enabled: false,
      baseUrl: 'https://api.nintendo.com',
      rateLimit: 1000
    });

    // Additional Food & Grocery APIs
    this.providers.set('wholefoods', {
      id: 'wholefoods',
      name: 'Whole Foods',
      enabled: false,
      baseUrl: 'https://api.wholefoods.com',
      rateLimit: 1000
    });

    this.providers.set('traderjoes', {
      id: 'traderjoes',
      name: 'Trader Joe\'s',
      enabled: false,
      baseUrl: 'https://api.traderjoes.com',
      rateLimit: 1000
    });

    this.providers.set('sprouts', {
      id: 'sprouts',
      name: 'Sprouts',
      enabled: false,
      baseUrl: 'https://api.sprouts.com',
      rateLimit: 1000
    });

    // Shein - View-only integration (when API available)
    this.providers.set('shein', {
      id: 'shein',
      name: 'Shein',
      enabled: false,
      baseUrl: 'https://api.shein.com',
      rateLimit: 1000
    });

    // Removed Tesco, Temu, Primark, H&M - No official APIs, web scraping not allowed
  }

  /**
   * Set API key for a provider
   */
  public setApiKey(provider: string, apiKey: string): void {
    this.apiKeys.set(provider, apiKey);
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = true;
      providerConfig.apiKey = apiKey;
    }
  }

  /**
   * Search products across all enabled providers
   * No cookies, no tracking, premium data approach
   */
  public async searchProducts(filters: ViewOnlySearchFilters): Promise<ViewOnlySearchResult> {
    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      console.warn('No marketplace providers enabled');
      return this.getEmptyResult();
    }

    try {
      // Search all enabled providers in parallel
      const searchPromises = enabledProviders.map(provider => 
        this.searchProvider(provider, filters)
      );

      const results = await Promise.allSettled(searchPromises);
      const allProducts: ViewOnlyProduct[] = [];
      const providers = {
        amazon: 0,
        ebay: 0,
        etsy: 0,
        walmart: 0,
        target: 0,
        shopify: 0,
        bestbuy: 0,
        homedepot: 0,
        lowes: 0,
        newegg: 0,
        overstock: 0,
        wayfair: 0
      };
      const categories: { [key: string]: number } = {};

      // Process results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allProducts.push(...result.value);
          const provider = enabledProviders[index];
          if (provider in providers) {
            providers[provider as keyof typeof providers] = result.value.length;
          }
          
          // Count categories (no personal data)
          result.value.forEach(product => {
            categories[product.category] = (categories[product.category] || 0) + 1;
          });
        }
      });

      // Sort and paginate results
      const sortedProducts = this.sortProducts(allProducts, filters.sortBy || 'relevance', filters.sortOrder || 'desc');
      const paginatedProducts = this.paginateProducts(sortedProducts, filters.limit || 20, filters.offset || 0);

      return {
        products: paginatedProducts,
        total: allProducts.length,
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        hasMore: (filters.offset || 0) + (filters.limit || 20) < allProducts.length,
        providers,
        categories
      };
    } catch (error) {
      console.error('Error searching products:', error);
      return this.getEmptyResult();
    }
  }

  /**
   * Search products from a specific provider
   */
  private async searchProvider(provider: string, filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    // Check rate limiting
    if (!this.checkRateLimit(provider)) {
      console.warn(`Rate limit exceeded for ${provider}`);
      return [];
    }

    switch (provider) {
      case 'amazon':
        return this.searchAmazon(filters);
      case 'ebay':
        return this.searchEbay(filters);
      case 'etsy':
        return this.searchEtsy(filters);
      case 'walmart':
        return this.searchWalmart(filters);
      case 'target':
        return this.searchTarget(filters);
      case 'shopify':
        return this.searchShopify(filters);
      case 'bestbuy':
        return this.searchBestBuy(filters);
      case 'homedepot':
        return this.searchHomeDepot(filters);
      case 'lowes':
        return this.searchLowes(filters);
      case 'newegg':
        return this.searchNewegg(filters);
      case 'overstock':
        return this.searchOverstock(filters);
      case 'wayfair':
        return this.searchWayfair(filters);
      // Removed Costco and Tesco - No official APIs
      default:
        return [];
    }
  }

  /**
   * Amazon Product Advertising API
   */
  private async searchAmazon(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('amazon');
      if (!apiKey) {
        console.warn('Amazon API key not set');
        return [];
      }

      // Amazon Product Advertising API implementation
      // This would make actual API calls to Amazon
      return [];
    } catch (error) {
      console.error('Amazon API error:', error);
      return [];
    }
  }

  /**
   * eBay Finding API
   */
  private async searchEbay(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('ebay');
      if (!apiKey) {
        console.warn('eBay API key not set');
        return [];
      }

      // eBay Finding API implementation
      return [];
    } catch (error) {
      console.error('eBay API error:', error);
      return [];
    }
  }

  /**
   * Etsy Public API
   */
  private async searchEtsy(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('etsy');
      if (!apiKey) {
        console.warn('Etsy API key not set');
        return [];
      }

      // Etsy API implementation
      return [];
    } catch (error) {
      console.error('Etsy API error:', error);
      return [];
    }
  }

  /**
   * Walmart Open API
   */
  private async searchWalmart(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('walmart');
      if (!apiKey) {
        console.warn('Walmart API key not set');
        return [];
      }

      // Walmart Open API implementation
      return [];
    } catch (error) {
      console.error('Walmart API error:', error);
      return [];
    }
  }

  /**
   * Target RedCircle API
   */
  private async searchTarget(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('target');
      if (!apiKey) {
        console.warn('Target API key not set');
        return [];
      }

      // Target API implementation
      return [];
    } catch (error) {
      console.error('Target API error:', error);
      return [];
    }
  }

  /**
   * Shopify Admin API
   */
  private async searchShopify(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('shopify');
      if (!apiKey) {
        console.warn('Shopify API key not set');
        return [];
      }

      // Shopify Admin API implementation
      return [];
    } catch (error) {
      console.error('Shopify API error:', error);
      return [];
    }
  }

  /**
   * Best Buy API
   */
  private async searchBestBuy(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('bestbuy');
      if (!apiKey) {
        console.warn('Best Buy API key not set');
        return [];
      }

      // Best Buy API implementation
      return [];
    } catch (error) {
      console.error('Best Buy API error:', error);
      return [];
    }
  }

  /**
   * Home Depot API
   */
  private async searchHomeDepot(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('homedepot');
      if (!apiKey) {
        console.warn('Home Depot API key not set');
        return [];
      }

      // Home Depot API implementation
      return [];
    } catch (error) {
      console.error('Home Depot API error:', error);
      return [];
    }
  }

  /**
   * Lowe's API
   */
  private async searchLowes(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('lowes');
      if (!apiKey) {
        console.warn('Lowe\'s API key not set');
        return [];
      }

      // Lowe's API implementation
      return [];
    } catch (error) {
      console.error('Lowe\'s API error:', error);
      return [];
    }
  }

  /**
   * Newegg API
   */
  private async searchNewegg(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('newegg');
      if (!apiKey) {
        console.warn('Newegg API key not set');
        return [];
      }

      // Newegg API implementation
      return [];
    } catch (error) {
      console.error('Newegg API error:', error);
      return [];
    }
  }

  /**
   * Overstock API
   */
  private async searchOverstock(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('overstock');
      if (!apiKey) {
        console.warn('Overstock API key not set');
        return [];
      }

      // Overstock API implementation
      return [];
    } catch (error) {
      console.error('Overstock API error:', error);
      return [];
    }
  }

  /**
   * Wayfair API
   */
  private async searchWayfair(filters: ViewOnlySearchFilters): Promise<ViewOnlyProduct[]> {
    try {
      const apiKey = this.apiKeys.get('wayfair');
      if (!apiKey) {
        console.warn('Wayfair API key not set');
        return [];
      }

      // Wayfair API implementation
      return [];
    } catch (error) {
      console.error('Wayfair API error:', error);
      return [];
    }
  }

  // Removed Tesco - No official API, web scraping not allowed

  /**
   * Check rate limiting for provider
   */
  private checkRateLimit(provider: string): boolean {
    const providerConfig = this.providers.get(provider);
    if (!providerConfig) return false;

    const now = Date.now();
    const timeSinceLastRequest = now - (providerConfig.lastRequest || 0);
    const minInterval = 60000 / providerConfig.rateLimit; // Convert to milliseconds

    if (timeSinceLastRequest < minInterval) {
      return false;
    }

    providerConfig.lastRequest = now;
    return true;
  }

  /**
   * Sort products based on criteria
   */
  private sortProducts(products: ViewOnlyProduct[], sortBy: string, sortOrder: string): ViewOnlyProduct[] {
    return products.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'rating':
          comparison = (a.rating || 0) - (b.rating || 0);
          break;
        case 'popularity':
          comparison = a.metadata.popularity - b.metadata.popularity;
          break;
        case 'newest':
          comparison = new Date(a.metadata.lastUpdated).getTime() - new Date(b.metadata.lastUpdated).getTime();
          break;
        case 'relevance':
        default:
          comparison = b.metadata.popularity - a.metadata.popularity;
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }

  /**
   * Paginate product results
   */
  private paginateProducts(products: ViewOnlyProduct[], limit: number, offset: number): ViewOnlyProduct[] {
    return products.slice(offset, offset + limit);
  }

  /**
   * Get empty result
   */
  private getEmptyResult(): ViewOnlySearchResult {
    return {
      products: [],
      total: 0,
      page: 1,
      hasMore: false,
      providers: {
        amazon: 0,
        ebay: 0,
        etsy: 0,
        walmart: 0,
        target: 0,
        shopify: 0,
        bestbuy: 0,
        homedepot: 0,
        lowes: 0,
        newegg: 0,
        overstock: 0,
        wayfair: 0
      },
      categories: {}
    };
  }

  /**
   * Get available categories
   */
  public getCategories(): string[] {
    return [
      'Electronics',
      'Clothing & Accessories',
      'Home & Garden',
      'Sports & Outdoors',
      'Health & Beauty',
      'Books & Media',
      'Toys & Games',
      'Automotive',
      'Food & Grocery',
      'Office Supplies',
      'Jewelry & Watches',
      'Furniture',
      'Tools & Hardware',
      'Baby & Kids',
      'Pet Supplies',
      'Art & Crafts',
      'Musical Instruments',
      'Collectibles',
      'Industrial & Scientific',
      'Everything Else'
    ];
  }

  /**
   * Get subcategories for a category
   */
  public getSubcategories(category: string): string[] {
    const subcategories: { [key: string]: string[] } = {
      'Electronics': [
        'Smartphones', 'Laptops', 'Tablets', 'Headphones', 'Cameras',
        'TVs', 'Gaming', 'Audio', 'Computers', 'Accessories'
      ],
      'Clothing & Accessories': [
        'Men\'s Clothing', 'Women\'s Clothing', 'Shoes', 'Bags',
        'Jewelry', 'Watches', 'Sunglasses', 'Hats'
      ],
      'Home & Garden': [
        'Furniture', 'Kitchen', 'Bathroom', 'Bedding', 'Decor',
        'Garden Tools', 'Outdoor Furniture', 'Lighting'
      ],
      'Sports & Outdoors': [
        'Fitness', 'Outdoor Gear', 'Team Sports', 'Water Sports',
        'Winter Sports', 'Cycling', 'Running', 'Camping'
      ]
    };

    return subcategories[category] || [];
  }

  /**
   * Get provider information
   */
  public getProviderInfo(provider: string): ViewOnlyProvider | null {
    return this.providers.get(provider) || null;
  }

  /**
   * Get all providers
   */
  public getAllProviders(): ViewOnlyProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Enable/disable provider
   */
  public setProviderEnabled(provider: string, enabled: boolean): void {
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = enabled;
    }
  }
}

export default ViewOnlyMarketplaceService;
