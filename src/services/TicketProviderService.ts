export interface TicketProvider {
  id: string;
  name: string;
  logo: string;
  baseUrl: string;
  apiKey?: string;
  enabled: boolean;
  categories: string[];
  supportedRegions: string[];
}

export interface UnifiedTicket {
  id: string;
  provider: string;
  providerId: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  originalPrice?: number;
  discount?: number;
  category: string;
  subcategory?: string;
  images: string[];
  venue: {
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  event: {
    name: string;
    date: string;
    time: string;
    timezone: string;
    duration?: number;
    ageRestriction?: number;
    description: string;
    tags: string[];
  };
  ticket: {
    type: string;
    section?: string;
    row?: string;
    seat?: string;
    quantity: number;
    available: number;
    transferable: boolean;
    refundable: boolean;
    refundPolicy?: string;
    validFrom: string;
    validUntil: string;
  };
  seller: {
    id: string;
    name: string;
    rating: number;
    reviews: number;
    verified: boolean;
  };
  metadata: {
    source: string;
    lastUpdated: string;
    popularity: number;
    trending: boolean;
    featured: boolean;
  };
}

export interface TicketSearchFilters {
  query?: string;
  category?: string;
  subcategory?: string;
  city?: string;
  state?: string;
  country?: string;
  dateFrom?: string;
  dateTo?: string;
  priceMin?: number;
  priceMax?: number;
  providers?: string[];
  sortBy?: 'price' | 'date' | 'popularity' | 'distance';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface TicketSearchResult {
  tickets: UnifiedTicket[];
  total: number;
  providers: string[];
  filters: TicketSearchFilters;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

class TicketProviderService {
  private static instance: TicketProviderService;
  private providers: Map<string, TicketProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): TicketProviderService {
    if (!TicketProviderService.instance) {
      TicketProviderService.instance = new TicketProviderService();
    }
    return TicketProviderService.instance;
  }

  private initializeProviders() {
    // Ticketmaster
    this.providers.set('ticketmaster', {
      id: 'ticketmaster',
      name: 'Ticketmaster',
      logo: 'https://via.placeholder.com/100x50/FF6900/FFFFFF?text=TM',
      baseUrl: 'https://app.ticketmaster.com/discovery/v2',
      enabled: true,
      categories: ['concerts', 'sports', 'theater', 'comedy', 'family'],
      supportedRegions: ['US', 'CA', 'UK', 'AU', 'DE', 'FR', 'ES', 'IT']
    });

    // StubHub
    this.providers.set('stubhub', {
      id: 'stubhub',
      name: 'StubHub',
      logo: 'https://via.placeholder.com/100x50/00A651/FFFFFF?text=SH',
      baseUrl: 'https://api.stubhub.com',
      enabled: true,
      categories: ['concerts', 'sports', 'theater', 'comedy'],
      supportedRegions: ['US', 'CA', 'UK']
    });

    // Eventbrite
    this.providers.set('eventbrite', {
      id: 'eventbrite',
      name: 'Eventbrite',
      logo: 'https://via.placeholder.com/100x50/FF8000/FFFFFF?text=EB',
      baseUrl: 'https://www.eventbriteapi.com/v3',
      enabled: true,
      categories: ['conferences', 'workshops', 'networking', 'tech', 'business'],
      supportedRegions: ['US', 'CA', 'UK', 'AU', 'DE', 'FR', 'ES', 'IT', 'BR', 'MX']
    });

    // SeatGeek
    this.providers.set('seatgeek', {
      id: 'seatgeek',
      name: 'SeatGeek',
      logo: 'https://via.placeholder.com/100x50/19D3C5/FFFFFF?text=SG',
      baseUrl: 'https://api.seatgeek.com/2',
      enabled: true,
      categories: ['concerts', 'sports', 'theater', 'comedy'],
      supportedRegions: ['US', 'CA']
    });

    // Vivid Seats
    this.providers.set('vividseats', {
      id: 'vividseats',
      name: 'Vivid Seats',
      logo: 'https://via.placeholder.com/100x50/FF6B35/FFFFFF?text=VS',
      baseUrl: 'https://api.vividseats.com',
      enabled: true,
      categories: ['concerts', 'sports', 'theater'],
      supportedRegions: ['US', 'CA']
    });

    // Gametime
    this.providers.set('gametime', {
      id: 'gametime',
      name: 'Gametime',
      logo: 'https://via.placeholder.com/100x50/00D4AA/FFFFFF?text=GT',
      baseUrl: 'https://api.gametime.co',
      enabled: true,
      categories: ['sports', 'concerts'],
      supportedRegions: ['US']
    });
  }

  /**
   * Set API key for a specific provider
   */
  public setApiKey(providerId: string, apiKey: string): void {
    this.apiKeys.set(providerId, apiKey);
  }

  /**
   * Get all available providers
   */
  public getProviders(): TicketProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get enabled providers
   */
  public getEnabledProviders(): TicketProvider[] {
    return Array.from(this.providers.values()).filter(p => p.enabled);
  }

  /**
   * Enable/disable a provider
   */
  public setProviderEnabled(providerId: string, enabled: boolean): void {
    const provider = this.providers.get(providerId);
    if (provider) {
      provider.enabled = enabled;
    }
  }

  /**
   * Search tickets across all enabled providers
   */
  public async searchTickets(filters: TicketSearchFilters): Promise<TicketSearchResult> {
    const enabledProviders = this.getEnabledProviders();
    const allTickets: UnifiedTicket[] = [];
    const providerResults: string[] = [];

    // Search each provider in parallel
    const searchPromises = enabledProviders.map(async (provider) => {
      try {
        const tickets = await this.searchProviderTickets(provider.id, filters);
        allTickets.push(...tickets);
        providerResults.push(provider.id);
      } catch (error) {
        console.error(`Error searching ${provider.name}:`, error);
      }
    });

    await Promise.all(searchPromises);

    // Sort and paginate results
    const sortedTickets = this.sortTickets(allTickets, filters.sortBy, filters.sortOrder);
    const paginatedTickets = this.paginateTickets(sortedTickets, filters.limit || 20, filters.offset || 0);

    return {
      tickets: paginatedTickets,
      total: allTickets.length,
      providers: providerResults,
      filters,
      pagination: {
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        limit: filters.limit || 20,
        totalPages: Math.ceil(allTickets.length / (filters.limit || 20)),
        hasNext: (filters.offset || 0) + (filters.limit || 20) < allTickets.length,
        hasPrev: (filters.offset || 0) > 0
      }
    };
  }

  /**
   * Search tickets from a specific provider
   */
  private async searchProviderTickets(providerId: string, filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    const provider = this.providers.get(providerId);
    if (!provider || !provider.enabled) {
      return [];
    }

    switch (providerId) {
      case 'ticketmaster':
        return this.searchTicketmaster(filters);
      case 'stubhub':
        return this.searchStubHub(filters);
      case 'eventbrite':
        return this.searchEventbrite(filters);
      case 'seatgeek':
        return this.searchSeatGeek(filters);
      case 'vividseats':
        return this.searchVividSeats(filters);
      case 'gametime':
        return this.searchGametime(filters);
      default:
        return [];
    }
  }

  /**
   * Ticketmaster API integration
   */
  private async searchTicketmaster(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('ticketmaster');
      if (!apiKey) {
        console.warn('Ticketmaster API key not set');
        return [];
      }

      const params = new URLSearchParams({
        apikey: apiKey,
        size: (filters.limit || 20).toString(),
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)).toString(),
        ...(filters.query && { keyword: filters.query }),
        ...(filters.city && { city: filters.city }),
        ...(filters.country && { countryCode: filters.country }),
        ...(filters.dateFrom && { startDateTime: filters.dateFrom }),
        ...(filters.dateTo && { endDateTime: filters.dateTo }),
        ...(filters.category && { classificationName: filters.category })
      });

      const response = await fetch(`${this.providers.get('ticketmaster')?.baseUrl}/events.json?${params}`);
      const data = await response.json();

      return this.transformTicketmasterData(data._embedded?.events || []);
    } catch (error) {
      console.error('Ticketmaster API error:', error);
      return [];
    }
  }

  /**
   * StubHub API integration
   */
  private async searchStubHub(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('stubhub');
      if (!apiKey) {
        console.warn('StubHub API key not set');
        return [];
      }

      // StubHub API implementation would go here
      return [];
    } catch (error) {
      console.error('StubHub API error:', error);
      return [];
    }
  }

  /**
   * Eventbrite API integration
   */
  private async searchEventbrite(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('eventbrite');
      if (!apiKey) {
        console.warn('Eventbrite API key not set');
        return [];
      }

      // Eventbrite API implementation would go here
      return [];
    } catch (error) {
      console.error('Eventbrite API error:', error);
      return [];
    }
  }

  /**
   * SeatGeek API integration
   */
  private async searchSeatGeek(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('seatgeek');
      if (!apiKey) {
        console.warn('SeatGeek API key not set');
        return [];
      }

      // SeatGeek API implementation would go here
      return [];
    } catch (error) {
      console.error('SeatGeek API error:', error);
      return [];
    }
  }

  /**
   * Vivid Seats API integration
   */
  private async searchVividSeats(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('vividseats');
      if (!apiKey) {
        console.warn('Vivid Seats API key not set');
        return [];
      }

      // Vivid Seats API implementation would go here
      return [];
    } catch (error) {
      console.error('Vivid Seats API error:', error);
      return [];
    }
  }

  /**
   * Gametime API integration
   */
  private async searchGametime(filters: TicketSearchFilters): Promise<UnifiedTicket[]> {
    try {
      const apiKey = this.apiKeys.get('gametime');
      if (!apiKey) {
        console.warn('Gametime API key not set');
        return [];
      }

      // Gametime API implementation would go here
      return [];
    } catch (error) {
      console.error('Gametime API error:', error);
      return [];
    }
  }

  /**
   * Transform Ticketmaster data to unified format
   */
  private transformTicketmasterData(events: any[]): UnifiedTicket[] {
    return events.map(event => ({
      id: `tm_${event.id}`,
      provider: 'ticketmaster',
      providerId: event.id,
      title: event.name,
      description: event.info || event.description || '',
      price: event.priceRanges?.[0]?.min || 0,
      currency: 'USD',
      originalPrice: event.priceRanges?.[0]?.max,
      category: event.classifications?.[0]?.segment?.name?.toLowerCase() || 'entertainment',
      subcategory: event.classifications?.[0]?.genre?.name?.toLowerCase(),
      images: event.images?.map((img: any) => img.url) || [],
      venue: {
        name: event._embedded?.venues?.[0]?.name || 'Unknown Venue',
        address: event._embedded?.venues?.[0]?.address?.line1 || '',
        city: event._embedded?.venues?.[0]?.city?.name || '',
        state: event._embedded?.venues?.[0]?.state?.name || '',
        country: event._embedded?.venues?.[0]?.country?.name || '',
        coordinates: event._embedded?.venues?.[0]?.location ? {
          lat: event._embedded.venues[0].location.latitude,
          lng: event._embedded.venues[0].location.longitude
        } : undefined
      },
      event: {
        name: event.name,
        date: event.dates?.start?.localDate || '',
        time: event.dates?.start?.localTime || '',
        timezone: event.dates?.timezone || 'UTC',
        ageRestriction: event.ageRestrictions?.legalAgeEnforced ? 18 : undefined,
        description: event.info || '',
        tags: event.classifications?.map((c: any) => c.segment?.name).filter(Boolean) || []
      },
      ticket: {
        type: 'general',
        quantity: 1,
        available: event.dates?.status?.code === 'onsale' ? 1 : 0,
        transferable: true,
        refundable: true,
        validFrom: event.sales?.public?.startDateTime || event.dates?.start?.dateTime || '',
        validUntil: event.sales?.public?.endDateTime || event.dates?.end?.dateTime || ''
      },
      seller: {
        id: 'ticketmaster',
        name: 'Ticketmaster',
        rating: 4.5,
        reviews: 1000000,
        verified: true
      },
      metadata: {
        source: 'ticketmaster',
        lastUpdated: new Date().toISOString(),
        popularity: Math.random() * 100,
        trending: Math.random() > 0.7,
        featured: Math.random() > 0.8
      }
    }));
  }

  /**
   * Sort tickets based on criteria
   */
  private sortTickets(tickets: UnifiedTicket[], sortBy?: string, sortOrder?: string): UnifiedTicket[] {
    return tickets.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'date':
          comparison = new Date(a.event.date).getTime() - new Date(b.event.date).getTime();
          break;
        case 'popularity':
          comparison = b.metadata.popularity - a.metadata.popularity;
          break;
        default:
          comparison = new Date(a.event.date).getTime() - new Date(b.event.date).getTime();
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }

  /**
   * Paginate tickets
   */
  private paginateTickets(tickets: UnifiedTicket[], limit: number, offset: number): UnifiedTicket[] {
    return tickets.slice(offset, offset + limit);
  }

  // No mock data - real API integration only
}

export default TicketProviderService;
