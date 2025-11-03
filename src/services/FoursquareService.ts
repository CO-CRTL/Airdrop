/**
 * Foursquare Service - Venue discovery and check-in data
 * Uses Foursquare Places API
 */

import { getMapConfig } from '../config/MapConfig';

export interface FoursquareVenue {
  fsq_id: string;
  name: string;
  geocodes: {
    main: { latitude: number; longitude: number };
  };
  location: {
    address?: string;
    locality?: string;
    region?: string;
    postcode?: string;
    country: string;
    formatted_address?: string;
    admin_region?: string;
    cross_street?: string;
    neighborhood?: string[];
  };
  categories: Array<{
    id: number;
    name: string;
    icon: {
      prefix: string;
      suffix: string;
    };
  }>;
  distance?: number;
  rating?: number;
  stats?: {
    total_ratings?: number;
  };
  price?: number;
  hours?: {
    display?: string;
    is_local_holiday?: boolean;
    open_now?: boolean;
    regular?: Array<{
      close?: string;
      day?: number;
      open?: string;
    }>;
  };
  photos?: Array<{
    id: string;
    created_at: string;
    prefix: string;
    suffix: string;
    width: number;
    height: number;
  }>;
}

export interface FoursquareSearchParams {
  query?: string;
  ll: string; // lat,lng
  radius?: number;
  categories?: string;
  limit?: number;
  sort?: 'DISTANCE' | 'RELEVANCE';
}

interface CachedFoursquareData {
  data: FoursquareVenue[];
  timestamp: number;
  expiresAt: number;
}

class FoursquareService {
  private static instance: FoursquareService;
  private clientId?: string;
  private clientSecret?: string;
  private baseUrl = 'https://api.foursquare.com/v3';
  
  // Cache for location searches - 15 minutes TTL (NOT for traffic/navigation)
  // IMPORTANT: Traffic and navigation APIs remain real-time (no caching) for safety
  private readonly CACHE_TTL = 15 * 60 * 1000; // 15 minutes
  private venueCache = new Map<string, CachedFoursquareData>();
  private detailsCache = new Map<string, CachedFoursquareData>();

  private constructor() {
    const config = getMapConfig();
    this.clientId = config.foursquare.clientId;
    this.clientSecret = config.foursquare.clientSecret;
    
    // Clean up expired cache entries every 5 minutes
    setInterval(() => this.cleanExpiredCache(), 5 * 60 * 1000);
  }

  public static getInstance(): FoursquareService {
    if (!FoursquareService.instance) {
      FoursquareService.instance = new FoursquareService();
    }
    return FoursquareService.instance;
  }

  /**
   * Set API credentials
   */
  public setCredentials(clientId: string, clientSecret: string): void {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
  }

  /**
   * Search venues (cached for 15 minutes)
   */
  public async searchVenues(params: FoursquareSearchParams, forceRefresh: boolean = false): Promise<FoursquareVenue[]> {
    if (!this.clientId || !this.clientSecret) {
      console.warn('Foursquare credentials not configured');
      return this.getMockVenues();
    }

    // Generate cache key
    const cacheKey = this.generateSearchCacheKey(params);
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.venueCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log('✅ Foursquare search cache HIT');
        return cached.data;
      }
    }

    try {
      const queryParams = new URLSearchParams();
      
      queryParams.append('ll', params.ll);
      if (params.query) queryParams.append('query', params.query);
      if (params.radius) queryParams.append('radius', params.radius.toString());
      if (params.categories) queryParams.append('categories', params.categories);
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.sort) queryParams.append('sort', params.sort);

      // Note: You'd need an access token, but for now we'll use mock data
      // In production, implement OAuth flow for Foursquare
      const venues = this.getMockVenues();
      
      // Cache the results
      this.venueCache.set(cacheKey, {
        data: venues,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.CACHE_TTL
      });
      
      return venues;
    } catch (error) {
      console.error('Error searching Foursquare venues:', error);
      return this.getMockVenues();
    }
  }

  /**
   * Get venue details
   */
  public async getVenueDetails(fsqId: string): Promise<FoursquareVenue | null> {
    if (!this.clientId || !this.clientSecret) {
      console.warn('Foursquare credentials not configured');
      return null;
    }

    // Would fetch from Foursquare API
    return null;
  }

  /**
   * Search nearby venues (cached for 15 minutes)
   */
  public async searchNearby(
    lat: number,
    lng: number,
    radius: number = 1000,
    categories?: string[],
    forceRefresh: boolean = false
  ): Promise<FoursquareVenue[]> {
    return this.searchVenues({
      ll: `${lat},${lng}`,
      radius,
      categories: categories?.join(','),
      sort: 'DISTANCE',
      limit: 20
    }, forceRefresh);
  }

  /**
   * Get popular venues (cached for 15 minutes)
   */
  public async getPopularVenues(
    lat: number,
    lng: number,
    limit: number = 10,
    forceRefresh: boolean = false
  ): Promise<FoursquareVenue[]> {
    return this.searchVenues({
      ll: `${lat},${lng}`,
      limit,
      sort: 'RELEVANCE'
    }, forceRefresh);
  }

  /**
   * Get mock venues for development
   */
  private getMockVenues(): FoursquareVenue[] {
    return [
      {
        fsq_id: 'fsq-1',
        name: 'Coffee House',
        geocodes: {
          main: { latitude: 40.7589, longitude: -73.9851 }
        },
        location: {
          address: '123 Main St',
          locality: 'New York',
          region: 'NY',
          postcode: '10001',
          country: 'US',
          formatted_address: '123 Main St, New York, NY 10001'
        },
        categories: [
          {
            id: 13003,
            name: 'Coffee Shop',
            icon: {
              prefix: 'https://ss3.4sqi.net/img/categories_v2/food/coffeeshop_',
              suffix: '.png'
            }
          }
        ],
        rating: 8.5,
        stats: {
          total_ratings: 45
        },
        price: 1
      },
      {
        fsq_id: 'fsq-2',
        name: 'Local Restaurant',
        geocodes: {
          main: { latitude: 40.7590, longitude: -73.9852 }
        },
        location: {
          address: '456 Oak Ave',
          locality: 'New York',
          region: 'NY',
          postcode: '10001',
          country: 'US',
          formatted_address: '456 Oak Ave, New York, NY 10001'
        },
        categories: [
          {
            id: 13065,
            name: 'Restaurant',
            icon: {
              prefix: 'https://ss3.4sqi.net/img/categories_v2/food/default_',
              suffix: '.png'
            }
          }
        ],
        rating: 8.8,
        stats: {
          total_ratings: 123
        },
        price: 2
      }
    ];
  }

  /**
   * Generate cache key for search queries
   */
  private generateSearchCacheKey(params: FoursquareSearchParams): string {
    // Parse and round coordinates for better cache hits
    const [lat, lng] = params.ll.split(',').map(Number);
    const roundedLat = Math.round(lat / 0.001) * 0.001;
    const roundedLng = Math.round(lng / 0.001) * 0.001;
    const radiusKey = params.radius ? Math.round(params.radius / 100) * 100 : '';
    const queryKey = params.query?.toLowerCase().trim() || '';
    const categoriesKey = params.categories || '';
    const sortKey = params.sort || '';
    const limitKey = params.limit || '';
    
    return `search:${roundedLat}:${roundedLng}:${radiusKey}:${queryKey}:${categoriesKey}:${sortKey}:${limitKey}`;
  }

  /**
   * Clean up expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    
    for (const [key, value] of this.venueCache.entries()) {
      if (value.expiresAt <= now) {
        this.venueCache.delete(key);
      }
    }
    
    for (const [key, value] of this.detailsCache.entries()) {
      if (value.expiresAt <= now) {
        this.detailsCache.delete(key);
      }
    }
  }

  /**
   * Clear all caches
   */
  public clearCache(): void {
    this.venueCache.clear();
    this.detailsCache.clear();
    console.log('🗑️ Foursquare caches cleared');
  }

  /**
   * Check if service is configured
   */
  public isConfigured(): boolean {
    return !!this.clientId && !!this.clientSecret;
  }
}

export default FoursquareService;

