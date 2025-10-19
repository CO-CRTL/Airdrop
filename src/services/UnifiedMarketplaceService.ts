import TicketProviderService, { type UnifiedTicket, type TicketSearchFilters, type TicketSearchResult } from './TicketProviderService';
import DevelopmentPlatformService, { type UnifiedService, type ServiceSearchFilters, type ServiceSearchResult } from './DevelopmentPlatformService';

export type MarketplaceItem = UnifiedTicket | UnifiedService;

export interface UnifiedSearchFilters {
  query?: string;
  category?: string;
  subcategory?: string;
  type?: 'tickets' | 'services' | 'all';
  priceMin?: number;
  priceMax?: number;
  free?: boolean;
  city?: string;
  state?: string;
  country?: string;
  dateFrom?: string;
  dateTo?: string;
  providers?: string[];
  platforms?: string[];
  sortBy?: 'price' | 'date' | 'popularity' | 'rating' | 'recent';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface UnifiedSearchResult {
  items: MarketplaceItem[];
  total: number;
  types: {
    tickets: number;
    services: number;
  };
  providers: string[];
  platforms: string[];
  filters: UnifiedSearchFilters;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

class UnifiedMarketplaceService {
  private static instance: UnifiedMarketplaceService;
  private ticketService: TicketProviderService;
  private devService: DevelopmentPlatformService;

  private constructor() {
    this.ticketService = TicketProviderService.getInstance();
    this.devService = DevelopmentPlatformService.getInstance();
  }

  public static getInstance(): UnifiedMarketplaceService {
    if (!UnifiedMarketplaceService.instance) {
      UnifiedMarketplaceService.instance = new UnifiedMarketplaceService();
    }
    return UnifiedMarketplaceService.instance;
  }

  /**
   * Search across all marketplaces
   */
  public async searchAll(filters: UnifiedSearchFilters): Promise<UnifiedSearchResult> {
    const searchPromises: Promise<any>[] = [];
    const results: { tickets: UnifiedTicket[]; services: UnifiedService[] } = {
      tickets: [],
      services: []
    };

    // Search tickets if requested
    if (filters.type === 'all' || filters.type === 'tickets' || !filters.type) {
      const ticketFilters: TicketSearchFilters = {
        query: filters.query,
        category: filters.category,
        subcategory: filters.subcategory,
        city: filters.city,
        state: filters.state,
        country: filters.country,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        providers: filters.providers,
        priceMin: filters.priceMin,
        priceMax: filters.priceMax,
        sortBy: filters.sortBy as any,
        sortOrder: filters.sortOrder,
        limit: filters.limit,
        offset: filters.offset
      };

      searchPromises.push(
        this.ticketService.searchTickets(ticketFilters)
          .then(result => {
            results.tickets = result.tickets;
          })
      );
    }

    // Search services if requested
    if (filters.type === 'all' || filters.type === 'services' || !filters.type) {
      const serviceFilters: ServiceSearchFilters = {
        query: filters.query,
        category: filters.category,
        subcategory: filters.subcategory,
        platform: filters.platforms?.[0],
        pricingModel: filters.free ? 'freemium' : undefined,
        priceMin: filters.priceMin,
        priceMax: filters.priceMax,
        sortBy: filters.sortBy as any,
        sortOrder: filters.sortOrder,
        limit: filters.limit,
        offset: filters.offset
      };

      searchPromises.push(
        this.devService.searchServices(serviceFilters)
          .then(result => {
            results.services = result.services;
          })
      );
    }

    await Promise.all(searchPromises);

    // Combine and sort results
    const allItems = [...results.tickets, ...results.services];
    const sortedItems = this.sortUnifiedItems(allItems, filters.sortBy, filters.sortOrder);
    const paginatedItems = this.paginateItems(sortedItems, filters.limit || 20, filters.offset || 0);

    // Extract unique providers and platforms
    const providers = new Set<string>();
    const platforms = new Set<string>();
    
    results.tickets.forEach(ticket => {
      providers.add(ticket.provider);
    });
    
    results.services.forEach(service => {
      platforms.add(service.platform);
    });

    return {
      items: paginatedItems,
      total: allItems.length,
      types: {
        tickets: results.tickets.length,
        services: results.services.length
      },
      providers: Array.from(providers),
      platforms: Array.from(platforms),
      filters,
      pagination: {
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        limit: filters.limit || 20,
        totalPages: Math.ceil(allItems.length / (filters.limit || 20)),
        hasNext: (filters.offset || 0) + (filters.limit || 20) < allItems.length,
        hasPrev: (filters.offset || 0) > 0
      }
    };
  }

  /**
   * Search only tickets
   */
  public async searchTickets(filters: UnifiedSearchFilters): Promise<UnifiedSearchResult> {
    const ticketFilters: TicketSearchFilters = {
      query: filters.query,
      category: filters.category,
      subcategory: filters.subcategory,
      city: filters.city,
      state: filters.state,
      country: filters.country,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      providers: filters.providers,
      priceMin: filters.priceMin,
      priceMax: filters.priceMax,
      sortBy: filters.sortBy as any,
      sortOrder: filters.sortOrder,
      limit: filters.limit,
      offset: filters.offset
    };

    const result = await this.ticketService.searchTickets(ticketFilters);
    
    return {
      items: result.tickets,
      total: result.total,
      types: {
        tickets: result.total,
        services: 0
      },
      providers: result.providers,
      platforms: [],
      filters,
      pagination: result.pagination
    };
  }

  /**
   * Search only services
   */
  public async searchServices(filters: UnifiedSearchFilters): Promise<UnifiedSearchResult> {
    const serviceFilters: ServiceSearchFilters = {
      query: filters.query,
      category: filters.category,
      subcategory: filters.subcategory,
      platform: filters.platforms?.[0],
      pricingModel: filters.free ? 'freemium' : undefined,
      priceMin: filters.priceMin,
      priceMax: filters.priceMax,
      sortBy: filters.sortBy as any,
      sortOrder: filters.sortOrder,
      limit: filters.limit,
      offset: filters.offset
    };

    const result = await this.devService.searchServices(serviceFilters);
    
    return {
      items: result.services,
      total: result.total,
      types: {
        tickets: 0,
        services: result.total
      },
      providers: [],
      platforms: result.platforms,
      filters,
      pagination: result.pagination
    };
  }

  /**
   * Get featured items from all marketplaces
   */
  public async getFeaturedItems(limit: number = 10): Promise<UnifiedSearchResult> {
    const filters: UnifiedSearchFilters = {
      limit,
      sortBy: 'popularity',
      sortOrder: 'desc'
    };

    return this.searchAll(filters);
  }

  /**
   * Get trending items from all marketplaces
   */
  public async getTrendingItems(limit: number = 10): Promise<UnifiedSearchResult> {
    // This would filter for trending items across all platforms
    const filters: UnifiedSearchFilters = {
      limit,
      sortBy: 'recent',
      sortOrder: 'desc'
    };

    return this.searchAll(filters);
  }

  /**
   * Get categories available across all marketplaces
   */
  public getAvailableCategories(): { [key: string]: string[] } {
    const ticketCategories = this.ticketService.getEnabledProviders()
      .flatMap(provider => provider.categories);
    
    const serviceCategories = this.devService.getEnabledPlatforms()
      .flatMap(platform => platform.categories);

    return {
      tickets: [...new Set(ticketCategories)],
      services: [...new Set(serviceCategories)]
    };
  }

  /**
   * Get available providers and platforms
   */
  public getAvailableProviders(): { providers: string[]; platforms: string[] } {
    return {
      providers: this.ticketService.getEnabledProviders().map(p => p.id),
      platforms: this.devService.getEnabledPlatforms().map(p => p.id)
    };
  }

  /**
   * Set API keys for specific providers/platforms
   */
  public setApiKey(providerId: string, apiKey: string): void {
    // Try to set for ticket providers first
    try {
      this.ticketService.setApiKey(providerId, apiKey);
    } catch {
      // If not a ticket provider, try development platforms
      this.devService.setApiKey(providerId, apiKey);
    }
  }

  /**
   * Enable/disable specific providers/platforms
   */
  public setProviderEnabled(providerId: string, enabled: boolean): void {
    // Try to set for ticket providers first
    try {
      this.ticketService.setProviderEnabled(providerId, enabled);
    } catch {
      // If not a ticket provider, try development platforms
      this.devService.setPlatformEnabled(providerId, enabled);
    }
  }

  /**
   * Sort unified items
   */
  private sortUnifiedItems(items: MarketplaceItem[], sortBy?: string, sortOrder?: string): MarketplaceItem[] {
    return items.sort((a, b) => {
      let comparison = 0;
      
      // Extract comparable values based on item type
      const getValue = (item: MarketplaceItem, field: string) => {
        if ('provider' in item) {
          // UnifiedTicket
          switch (field) {
            case 'price': return item.price;
            case 'date': return new Date(item.event.date).getTime();
            case 'popularity': return item.metadata.popularity;
            case 'rating': return item.seller.rating;
            case 'recent': return new Date(item.metadata.lastUpdated).getTime();
            default: return 0;
          }
        } else {
          // UnifiedService
          switch (field) {
            case 'price': return item.price;
            case 'date': return new Date(item.metadata.lastUpdated).getTime();
            case 'popularity': return item.metadata.popularity;
            case 'rating': return item.provider.rating;
            case 'recent': return new Date(item.metadata.lastUpdated).getTime();
            default: return 0;
          }
        }
      };

      const aValue = getValue(a, sortBy || 'popularity');
      const bValue = getValue(b, sortBy || 'popularity');
      
      comparison = aValue - bValue;
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }

  /**
   * Paginate items
   */
  private paginateItems(items: MarketplaceItem[], limit: number, offset: number): MarketplaceItem[] {
    return items.slice(offset, offset + limit);
  }

  /**
   * Check if an item is a ticket
   */
  public isTicket(item: MarketplaceItem): item is UnifiedTicket {
    return 'provider' in item && 'event' in item;
  }

  /**
   * Check if an item is a service
   */
  public isService(item: MarketplaceItem): item is UnifiedService {
    return 'platform' in item && 'technical' in item;
  }
}

export default UnifiedMarketplaceService;
