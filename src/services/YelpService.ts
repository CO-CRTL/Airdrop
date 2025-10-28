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

class YelpService {
  private static instance: YelpService;
  private apiKey?: string;
  private baseUrl = 'https://api.yelp.com/v3';

  private constructor() {
    const config = getMapConfig();
    this.apiKey = config.yelp.apiKey;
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
   * Search businesses
   */
  public async searchBusinesses(params: YelpSearchParams): Promise<YelpBusiness[]> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return this.getMockBusinesses();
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
      return data.businesses || [];
    } catch (error) {
      console.error('Error searching Yelp businesses:', error);
      return this.getMockBusinesses();
    }
  }

  /**
   * Get business details
   */
  public async getBusinessDetails(id: string): Promise<YelpBusiness | null> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return null;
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

      return await response.json();
    } catch (error) {
      console.error('Error getting Yelp business details:', error);
      return null;
    }
  }

  /**
   * Search nearby businesses
   */
  public async searchNearby(
    lat: number,
    lng: number,
    radius: number = 1600,
    categories?: string[]
  ): Promise<YelpBusiness[]> {
    const location = `${lat},${lng}`;
    
    return this.searchBusinesses({
      location,
      latitude: lat,
      longitude: lng,
      radius,
      categories: categories?.join(','),
      sort_by: 'distance'
    });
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
   * Check if service is configured
   */
  public isConfigured(): boolean {
    return !!this.apiKey;
  }
}

export default YelpService;

