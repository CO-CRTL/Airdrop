/**
 * ViewOnlyTicketService - Premium data, no cookies policy
 * Integrates with ticket systems for view-only browsing
 * No payment processing, no revenue sharing, no compliance issues
 */

export interface ViewOnlyEvent {
  id: string;
  provider: string;
  providerId: string;
  title: string;
  description: string;
  eventDate: string; // ISO string
  eventTime: string;
  venue: string;
  venueAddress: string;
  city: string;
  state: string;
  country: string;
  image: string;
  images: string[];
  category: string;
  subcategory?: string;
  priceRange: {
    min: number;
    max: number;
    currency: string;
  };
  ticketTypes: ViewOnlyTicketType[];
  availability: {
    totalTickets: number;
    availableTickets: number;
    lastUpdated: string;
  };
  externalUrl: string; // Event page URL
  bookingUrl?: string; // Direct booking URL
  seller: {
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

export interface ViewOnlyTicketType {
  id: string;
  name: string;
  price: number;
  currency: string;
  available: boolean;
  quantity?: number;
  description?: string;
  benefits?: string[];
  restrictions?: string[];
}

export interface ViewOnlyEventFilters {
  query?: string;
  category?: string;
  city?: string;
  state?: string;
  country?: string;
  dateFrom?: string;
  dateTo?: string;
  priceMin?: number;
  priceMax?: number;
  sortBy?: 'date' | 'price' | 'popularity' | 'relevance';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  providers?: string[]; // Filter by specific providers
}

export interface ViewOnlyEventResult {
  events: ViewOnlyEvent[];
  total: number;
  page: number;
  hasMore: boolean;
  providers: {
    ticketmaster: number;
    eventbrite: number;
  };
  categories: { [key: string]: number };
}

export interface ViewOnlyTicketProvider {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  baseUrl: string;
  rateLimit: number; // requests per minute
  lastRequest?: number;
}

class ViewOnlyTicketService {
  private static instance: ViewOnlyTicketService;
  private providers: Map<string, ViewOnlyTicketProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();
  
  // No cookies policy - premium data approach
  private readonly NO_COOKIES_POLICY = true;
  private readonly PREMIUM_DATA_APPROACH = true;

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): ViewOnlyTicketService {
    if (!ViewOnlyTicketService.instance) {
      ViewOnlyTicketService.instance = new ViewOnlyTicketService();
    }
    return ViewOnlyTicketService.instance;
  }

  private initializeProviders(): void {
    // Ticketmaster - Discovery API
    this.providers.set('ticketmaster', {
      id: 'ticketmaster',
      name: 'Ticketmaster',
      enabled: false,
      baseUrl: 'https://app.ticketmaster.com/discovery/v2',
      rateLimit: 5000
    });

    // Eventbrite - Public API
    this.providers.set('eventbrite', {
      id: 'eventbrite',
      name: 'Eventbrite',
      enabled: false,
      baseUrl: 'https://www.eventbriteapi.com/v3',
      rateLimit: 10000
    });

    // Removed StubHub and Viagogo - No public APIs, web scraping not allowed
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
   * Search events across all enabled providers
   * No cookies, no tracking, premium data approach
   */
  public async searchEvents(filters: ViewOnlyEventFilters): Promise<ViewOnlyEventResult> {
    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      console.warn('No ticket providers enabled');
      return this.getEmptyResult();
    }

    try {
      // Search all enabled providers in parallel
      const searchPromises = enabledProviders.map(provider => 
        this.searchProvider(provider, filters)
      );

      const results = await Promise.allSettled(searchPromises);
      const allEvents: ViewOnlyEvent[] = [];
      const providers = {
        ticketmaster: 0,
        eventbrite: 0
      };
      const categories: { [key: string]: number } = {};

      // Process results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allEvents.push(...result.value);
          const provider = enabledProviders[index];
          if (provider in providers) {
            providers[provider as keyof typeof providers] = result.value.length;
          }
          
          // Count categories (no personal data)
          result.value.forEach(event => {
            categories[event.category] = (categories[event.category] || 0) + 1;
          });
        }
      });

      // Sort and paginate results
      const sortedEvents = this.sortEvents(allEvents, filters.sortBy || 'date', filters.sortOrder || 'asc');
      const paginatedEvents = this.paginateEvents(sortedEvents, filters.limit || 20, filters.offset || 0);

      return {
        events: paginatedEvents,
        total: allEvents.length,
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        hasMore: (filters.offset || 0) + (filters.limit || 20) < allEvents.length,
        providers,
        categories
      };
    } catch (error) {
      console.error('Error searching events:', error);
      return this.getEmptyResult();
    }
  }

  /**
   * Search events from a specific provider
   */
  private async searchProvider(provider: string, filters: ViewOnlyEventFilters): Promise<ViewOnlyEvent[]> {
    // Check rate limiting
    if (!this.checkRateLimit(provider)) {
      console.warn(`Rate limit exceeded for ${provider}`);
      return [];
    }

    switch (provider) {
      case 'ticketmaster':
        return this.searchTicketmaster(filters);
      case 'eventbrite':
        return this.searchEventbrite(filters);
      // Removed StubHub and Viagogo - No public APIs
      default:
        return [];
    }
  }

  /**
   * Ticketmaster Discovery API
   */
  private async searchTicketmaster(filters: ViewOnlyEventFilters): Promise<ViewOnlyEvent[]> {
    try {
      const apiKey = this.apiKeys.get('ticketmaster');
      if (!apiKey) {
        console.warn('Ticketmaster API key not set');
        return [];
      }

      // Ticketmaster Discovery API implementation
      // This would make actual API calls to Ticketmaster
      return [];
    } catch (error) {
      console.error('Ticketmaster API error:', error);
      return [];
    }
  }

  /**
   * Eventbrite Public API
   */
  private async searchEventbrite(filters: ViewOnlyEventFilters): Promise<ViewOnlyEvent[]> {
    try {
      const apiKey = this.apiKeys.get('eventbrite');
      if (!apiKey) {
        console.warn('Eventbrite API key not set');
        return [];
      }

      // Eventbrite API implementation
      return [];
    } catch (error) {
      console.error('Eventbrite API error:', error);
      return [];
    }
  }

  // Removed StubHub and Viagogo - No public APIs, web scraping not allowed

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
   * Sort events based on criteria
   */
  private sortEvents(events: ViewOnlyEvent[], sortBy: string, sortOrder: string): ViewOnlyEvent[] {
    return events.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
          break;
        case 'price':
          comparison = a.priceRange.min - b.priceRange.min;
          break;
        case 'popularity':
          comparison = a.metadata.popularity - b.metadata.popularity;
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
   * Paginate event results
   */
  private paginateEvents(events: ViewOnlyEvent[], limit: number, offset: number): ViewOnlyEvent[] {
    return events.slice(offset, offset + limit);
  }

  /**
   * Get empty result
   */
  private getEmptyResult(): ViewOnlyEventResult {
    return {
      events: [],
      total: 0,
      page: 1,
      hasMore: false,
      providers: {
        ticketmaster: 0,
        eventbrite: 0
      },
      categories: {}
    };
  }

  /**
   * Get available categories
   */
  public getCategories(): string[] {
    return [
      'Music',
      'Sports',
      'Theater',
      'Comedy',
      'Dance',
      'Family',
      'Film',
      'Food & Drink',
      'Health & Wellness',
      'Business',
      'Technology',
      'Education',
      'Art',
      'Fashion',
      'Gaming',
      'Outdoor',
      'Religious',
      'Political',
      'Other'
    ];
  }

  /**
   * Get subcategories for a category
   */
  public getSubcategories(category: string): string[] {
    const subcategories: { [key: string]: string[] } = {
      'Music': [
        'Rock', 'Pop', 'Hip Hop', 'Electronic', 'Jazz', 'Classical',
        'Country', 'R&B', 'Reggae', 'Alternative', 'Indie'
      ],
      'Sports': [
        'Football', 'Basketball', 'Baseball', 'Soccer', 'Hockey',
        'Tennis', 'Golf', 'Boxing', 'MMA', 'Racing'
      ],
      'Theater': [
        'Musical', 'Drama', 'Comedy', 'Tragedy', 'Opera',
        'Ballet', 'Dance', 'Improv', 'Stand-up'
      ],
      'Comedy': [
        'Stand-up', 'Improv', 'Sketch', 'Satire', 'Observational',
        'Political', 'Dark Comedy', 'Clean Comedy'
      ]
    };

    return subcategories[category] || [];
  }

  /**
   * Get provider information
   */
  public getProviderInfo(provider: string): ViewOnlyTicketProvider | null {
    return this.providers.get(provider) || null;
  }

  /**
   * Get all providers
   */
  public getAllProviders(): ViewOnlyTicketProvider[] {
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

  /**
   * Get events by location
   */
  public async getEventsByLocation(
    city: string,
    state?: string,
    country?: string,
    radiusKm?: number
  ): Promise<ViewOnlyEvent[]> {
    const filters: ViewOnlyEventFilters = {
      city,
      state,
      country,
      limit: 50
    };

    const result = await this.searchEvents(filters);
    return result.events;
  }

  /**
   * Get events by date range
   */
  public async getEventsByDateRange(
    startDate: string,
    endDate: string,
    filters?: Partial<ViewOnlyEventFilters>
  ): Promise<ViewOnlyEvent[]> {
    const searchFilters: ViewOnlyEventFilters = {
      dateFrom: startDate,
      dateTo: endDate,
      limit: 50,
      ...filters
    };

    const result = await this.searchEvents(searchFilters);
    return result.events;
  }

  /**
   * Get trending events
   */
  public async getTrendingEvents(limit: number = 20): Promise<ViewOnlyEvent[]> {
    const filters: ViewOnlyEventFilters = {
      sortBy: 'popularity',
      sortOrder: 'desc',
      limit
    };

    const result = await this.searchEvents(filters);
    return result.events.filter(event => event.metadata.trending);
  }
}

export default ViewOnlyTicketService;
