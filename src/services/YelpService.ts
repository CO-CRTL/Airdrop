/**
 * Yelp Service - Business reviews and local discovery
 * Uses Yelp Fusion API
 */

import { getMapConfig } from '../config/MapConfig';

export interface YelpBusiness {
  id: string;
  name: string;
  alias: string;
  rating: number;
  review_count: number;
  price?: string;
  phone: string;
  url: string;
  coordinates: { latitude: number; longitude: number };
  location: {
    address1: string;
    address2?: string;
    city: string;
    state: string;
    zip_code: string;
    country: string;
  };
  image_url?: string;
  categories: Array<{ alias: string; title: string }>;
  transactions?: string[];
  distance?: number;
}

export interface YelpSearchParams {
  term?: string;
  location: string;
  latitude?: number;
  longitude?: number;
  radius?: number; // meters
  categories?: string;
  limit?: number;
  sort_by?: 'best_match' | 'rating' | 'review_count' | 'distance';
}

interface CachedYelpData {
  data: YelpBusiness[];
  timestamp: number;
  expiresAt: number;
}

class YelpService {
  private static instance: YelpService;
  private apiKey?: string;
  private baseUrl = 'https://api.yelp.com/v3';
  
  // Cache for location searches - 15 minutes TTL (NOT for traffic/navigation)
  // IMPORTANT: Traffic and navigation APIs remain real-time (no caching) for safety
  private readonly CACHE_TTL = 15 * 60 * 1000; // 15 minutes
  private businessCache = new Map<string, CachedYelpData>();
  private detailsCache = new Map<string, CachedYelpData>();

  private constructor() {
    const config = getMapConfig();
    this.apiKey = config.yelp.apiKey;
    
    // Clean up expired cache entries every 5 minutes
    setInterval(() => this.cleanExpiredCache(), 5 * 60 * 1000);
  }

  public static getInstance(): YelpService {
    if (!YelpService.instance) {
      YelpService.instance = new YelpService();
    }
    return YelpService.instance;
  }

  /**
   * Set API key
   */
  public setApiKey(key: string): void {
    this.apiKey = key;
  }

  /**
   * Search businesses (cached for 15 minutes)
   */
  public async searchBusinesses(params: YelpSearchParams, forceRefresh: boolean = false): Promise<YelpBusiness[]> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return this.getMockBusinesses();
    }

    // Generate cache key
    const cacheKey = this.generateSearchCacheKey(params);
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.businessCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log('✅ Yelp search cache HIT');
        return cached.data;
      }
    }

    try {
      const queryParams = new URLSearchParams();
      
      if (params.term) queryParams.append('term', params.term);
      queryParams.append('location', params.location);
      if (params.latitude && params.longitude) {
        queryParams.append('latitude', params.latitude.toString());
        queryParams.append('longitude', params.longitude.toString());
      }
      if (params.radius) queryParams.append('radius', params.radius.toString());
      if (params.categories) queryParams.append('categories', params.categories);
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.sort_by) queryParams.append('sort_by', params.sort_by);

      const response = await fetch(
        `${this.baseUrl}/businesses/search?${queryParams}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Yelp API error: ${response.status}`);
      }

      const data = await response.json();
      const businesses = data.businesses || [];
      
      // Cache the results
      this.businessCache.set(cacheKey, {
        data: businesses,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.CACHE_TTL
      });
      
      return businesses;
    } catch (error) {
      console.error('Error searching Yelp businesses:', error);
      return this.getMockBusinesses();
    }
  }

  /**
   * Get business details (cached for 15 minutes)
   */
  public async getBusinessDetails(id: string, forceRefresh: boolean = false): Promise<YelpBusiness | null> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return null;
    }

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.detailsCache.get(id);
      if (cached && cached.expiresAt > Date.now() && cached.data.length > 0) {
        console.log('✅ Yelp details cache HIT');
        return cached.data[0];
      }
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/businesses/${id}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Yelp API error: ${response.status}`);
      }

      const business = await response.json();
      
      // Cache the result
      this.detailsCache.set(id, {
        data: [business],
        timestamp: Date.now(),
        expiresAt: Date.now() + this.CACHE_TTL
      });
      
      return business;
    } catch (error) {
      console.error('Error getting Yelp business details:', error);
      return null;
    }
  }

  /**
   * Search nearby businesses (cached for 15 minutes)
   */
  public async searchNearby(
    lat: number,
    lng: number,
    radius: number = 1600,
    categories?: string[],
    forceRefresh: boolean = false
  ): Promise<YelpBusiness[]> {
    const location = `${lat},${lng}`;
    
    return this.searchBusinesses({
      location,
      latitude: lat,
      longitude: lng,
      radius,
      categories: categories?.join(','),
      sort_by: 'distance'
    }, forceRefresh);
  }

  /**
   * Get mock businesses for development
   */
  private getMockBusinesses(): YelpBusiness[] {
    return [
      {
        id: 'yelp-1',
        name: 'Local Cafe',
        alias: 'local-cafe',
        rating: 4.5,
        review_count: 127,
        price: '$',
        phone: '+1234567890',
        url: 'https://www.yelp.com/biz/local-cafe',
        coordinates: { latitude: 40.7589, longitude: -73.9851 },
        location: {
          address1: '123 Main St',
          city: 'New York',
          state: 'NY',
          zip_code: '10001',
          country: 'US'
        },
        categories: [
          { alias: 'coffee', title: 'Coffee & Tea' },
          { alias: 'breakfast_brunch', title: 'Breakfast & Brunch' }
        ]
      },
      {
        id: 'yelp-2',
        name: 'Authentic Restaurant',
        alias: 'authentic-restaurant',
        rating: 4.8,
        review_count: 234,
        price: '$$',
        phone: '+1234567891',
        url: 'https://www.yelp.com/biz/authentic-restaurant',
        coordinates: { latitude: 40.7590, longitude: -73.9852 },
        location: {
          address1: '456 Oak Ave',
          city: 'New York',
          state: 'NY',
          zip_code: '10001',
          country: 'US'
        },
        categories: [
          { alias: 'restaurants', title: 'Restaurants' },
          { alias: 'localflavor', title: 'Local Flavor' }
        ]
      }
    ];
  }

  /**
   * Generate cache key for search queries
   */
  private generateSearchCacheKey(params: YelpSearchParams): string {
    // Round coordinates to ~100m for better cache hits
    const latKey = params.latitude ? Math.round(params.latitude / 0.001) * 0.001 : '';
    const lngKey = params.longitude ? Math.round(params.longitude / 0.001) * 0.001 : '';
    const radiusKey = params.radius ? Math.round(params.radius / 100) * 100 : '';
    const termKey = params.term?.toLowerCase().trim() || '';
    const categoriesKey = params.categories || '';
    const sortKey = params.sort_by || '';
    const limitKey = params.limit || '';
    
    return `search:${latKey}:${lngKey}:${radiusKey}:${termKey}:${categoriesKey}:${sortKey}:${limitKey}`;
  }

  /**
   * Clean up expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    
    for (const [key, value] of this.businessCache.entries()) {
      if (value.expiresAt <= now) {
        this.businessCache.delete(key);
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
    this.businessCache.clear();
    this.detailsCache.clear();
    console.log('🗑️ Yelp caches cleared');
  }

  /**
   * Check if service is configured
   */
  public isConfigured(): boolean {
    return !!this.apiKey;
  }
}

export default YelpService;

