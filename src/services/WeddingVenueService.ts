/**
 * Wedding Venue Service
 * AI-powered venue search for weddings, parties, and events
 */

import FreeAIService from './FreeAIService';
import YelpService, { YelpBusiness } from './YelpService';
import UnifiedMapService from './UnifiedMapService';
import WazeService from './WazeService';
import MapboxService from './MapboxService';
import ParkingService from './ParkingService';
import RideBookingService from './RideBookingService';
import {
  WeddingRequirements,
  VenueSearchResult,
  VenueSearchResponse,
  RouteOption,
} from '../types/weddingVenue';
import { TravelLocation } from '../types/travel';
import AsyncStorage from '@react-native-async-storage/async-storage';

class WeddingVenueService {
  private static instance: WeddingVenueService;
  private readonly CACHE_TTL = 60 * 60 * 1000; // 1 hour
  private cache: Map<string, { data: VenueSearchResponse; expiresAt: number }> = new Map();
  private freeAIService: FreeAIService;
  private yelpService: YelpService;
  private unifiedMapService: UnifiedMapService;
  private wazeService: WazeService;
  private mapboxService: MapboxService;
  private parkingService: ParkingService;
  private rideBookingService: RideBookingService;

  private constructor() {
    this.freeAIService = FreeAIService.getInstance();
    this.yelpService = YelpService.getInstance();
    this.unifiedMapService = UnifiedMapService.getInstance();
    this.wazeService = WazeService.getInstance();
    this.mapboxService = MapboxService.getInstance();
    this.parkingService = ParkingService.getInstance();
    this.rideBookingService = RideBookingService.getInstance();
  }

  public static getInstance(): WeddingVenueService {
    if (!WeddingVenueService.instance) {
      WeddingVenueService.instance = new WeddingVenueService();
    }
    return WeddingVenueService.instance;
  }

  /**
   * Search for venues using AI to understand requirements and find matches
   */
  public async searchVenues(
    requirements: WeddingRequirements,
    userId: string,
    options?: {
      radius?: number; // km, default 50
      maxResults?: number; // default 20
      includeParking?: boolean; // default true
      includeRoutes?: boolean; // default true
    }
  ): Promise<VenueSearchResponse> {
    const cacheKey = this.generateCacheKey(requirements);
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    try {
      // Step 1: Get location coordinates
      const searchLocation = await this.getLocationCoordinates(requirements.location);
      
      // Step 2: Use AI to understand requirements and generate search queries
      const aiQueries = await this.generateSearchQueries(requirements, userId);
      
      // Step 3: Search venues from multiple sources
      const venues = await this.searchVenueSources(
        searchLocation,
        aiQueries,
        requirements,
        options?.radius || 50,
        options?.maxResults || 20
      );

      // Step 4: Get parking for top venues
      let parking: any[] = [];
      if (options?.includeParking !== false) {
        parking = await this.parkingService.searchParking(
          searchLocation,
          venues.slice(0, 5).map(v => v.location.coordinates),
          1000 // 1km radius
        );
      }

      // Step 5: Get routes if requested
      let routes: RouteOption[] = [];
      if (options?.includeRoutes !== false && venues.length > 0) {
        routes = await this.getRoutesToVenues(searchLocation, venues.slice(0, 5));
      }

      // Step 6: Get AI insights
      const aiInsights = await this.generateAIInsights(requirements, venues, parking, userId);

      const response: VenueSearchResponse = {
        venues,
        parking,
        routes,
        totalFound: venues.length,
        searchLocation: {
          lat: searchLocation.lat,
          lng: searchLocation.lng,
          address: requirements.location,
        },
        aiInsights,
      };

      // Cache result
      this.cache.set(cacheKey, {
        data: response,
        expiresAt: Date.now() + this.CACHE_TTL,
      });

      return response;
    } catch (error) {
      console.error('Error searching venues:', error);
      return {
        venues: [],
        parking: [],
        routes: [],
        totalFound: 0,
        searchLocation: {
          lat: 0,
          lng: 0,
          address: requirements.location,
        },
      };
    }
  }

  /**
   * Get location coordinates from address/city
   */
  private async getLocationCoordinates(location: string): Promise<{ lat: number; lng: number }> {
    try {
      // Use UnifiedMapService to search for location
      // First try to get current location as center
      let center: { lat: number; lng: number } | undefined;
      
      if (navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          center = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
        } catch (e) {
          // Geolocation failed, continue without center
        }
      }

      // Search for the location
      const searchResults = await this.unifiedMapService.searchAllModes(
        location,
        center,
        ['world', 'vicinity'],
        false
      );

      // Try world locations first
      if (searchResults.world.length > 0) {
        return searchResults.world[0].coordinates;
      }

      // Try vicinity locations
      if (searchResults.vicinity.length > 0) {
        return searchResults.vicinity[0].coordinates;
      }

      // Fallback: try geocoding API
      // In production, use Google Geocoding API or similar
      throw new Error('Could not geocode location');
    } catch (error) {
      console.error('Error geocoding location:', error);
      // Return default (will need user to provide coordinates)
      return { lat: 0, lng: 0 };
    }
  }

  /**
   * Use AI to generate optimized search queries based on requirements
   */
  private async generateSearchQueries(
    requirements: WeddingRequirements,
    userId: string
  ): Promise<string[]> {
    const prompt = `You are a wedding and event venue search assistant. Based on these requirements, generate 3-5 optimized search queries for finding venues:

Event Type: ${requirements.eventType}
Location: ${requirements.location}
Guest Count: ${requirements.guestCount || 'Not specified'}
Budget: ${requirements.budget ? `${requirements.budget.min || ''}-${requirements.budget.max || ''} ${requirements.budget.currency || 'USD'}` : 'Not specified'}
Style: ${requirements.style?.join(', ') || 'Not specified'}
Amenities: ${requirements.amenities?.join(', ') || 'Not specified'}
Indoor/Outdoor: ${requirements.indoorOutdoor || 'Not specified'}
Notes: ${requirements.notes || 'None'}

Generate search queries that would work well with Yelp and Google Places APIs. Return as JSON array:
["query1", "query2", "query3"]`;

    try {
      // Use Free AI Service (Claude default, can switch to Gemini)
      const aiResponse = await this.freeAIService.generateResponse(
        prompt,
        userId,
        {
          serverId: 'wedding_venue_search',
        }
      );

      if (aiResponse.success) {
        const jsonMatch = aiResponse.content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      }
    } catch (error) {
      console.error('Error generating AI queries:', error);
    }

    // Fallback queries
    const fallbackQueries = [
      `${requirements.eventType} venue`,
      `event space ${requirements.location}`,
      `wedding venue ${requirements.location}`,
    ];

    if (requirements.style && requirements.style.length > 0) {
      fallbackQueries.push(`${requirements.style[0]} venue ${requirements.location}`);
    }

    return fallbackQueries;
  }

  /**
   * Search venues from Yelp, Foursquare, and other sources
   */
  private async searchVenueSources(
    location: { lat: number; lng: number },
    queries: string[],
    requirements: WeddingRequirements,
    radius: number,
    maxResults: number
  ): Promise<VenueSearchResult[]> {
    const venues: VenueSearchResult[] = [];

    // Search Yelp
    if (this.yelpService.isConfigured()) {
      for (const query of queries.slice(0, 2)) {
        try {
          const yelpResults = await this.yelpService.searchNearby(
            location.lat,
            location.lng,
            radius * 1000, // convert to meters
            ['venues', 'eventplanning', 'weddingchappels'],
            false
          );

          for (const business of yelpResults) {
            const venue = this.convertYelpToVenue(business, requirements);
            if (venue && !venues.find(v => v.id === venue.id)) {
              venues.push(venue);
            }
          }
        } catch (error) {
          console.error('Error searching Yelp:', error);
        }
      }
    }

    // Search Google Places via UnifiedMapService
    try {
      const googleLocations = await this.unifiedMapService.getVicinityLocations(
        location,
        radius * 1000, // convert to meters
        { types: ['restaurant', 'service', 'landmark'] }, // Use available types
        ['google'],
        false
      );

      // Filter locations that match venue search terms
      const searchTerms = queries[0].toLowerCase().split(' ');
      for (const loc of googleLocations) {
        // Check if location name or type matches venue search
        const nameMatch = searchTerms.some(term => 
          loc.name.toLowerCase().includes(term) || 
          term.includes('venue') || 
          term.includes('event')
        );
        
        if (nameMatch || loc.type === 'service' || loc.type === 'landmark') {
          const venue = this.convertGoogleToVenue(loc, requirements);
          if (venue && !venues.find(v => v.id === venue.id)) {
            venues.push(venue);
          }
        }
      }
    } catch (error) {
      console.error('Error searching Google Places:', error);
    }

    // Filter and sort by relevance
    const filtered = this.filterVenuesByRequirements(venues, requirements);
    const sorted = this.sortVenuesByRelevance(filtered, requirements);

    return sorted.slice(0, maxResults);
  }

  /**
   * Convert Yelp business to VenueSearchResult
   */
  private convertYelpToVenue(
    business: YelpBusiness,
    requirements: WeddingRequirements
  ): VenueSearchResult | null {
    return {
      id: `yelp_${business.id}`,
      name: business.name,
      location: {
        id: business.id,
        name: business.name,
        address: business.location.address1,
        city: business.location.city,
        country: business.location.country,
        coordinates: {
          lat: business.coordinates.latitude,
          lng: business.coordinates.longitude,
        },
        type: 'destination',
      },
      price: business.price ? {
        estimated: this.parsePriceRange(business.price),
        currency: 'USD',
        priceRange: business.price,
      } : undefined,
      rating: business.rating,
      reviewCount: business.review_count,
      provider: 'yelp',
      providerId: business.id,
      distance: business.distance ? business.distance / 1000 : undefined, // convert to km
    };
  }

  /**
   * Convert Google Places location to VenueSearchResult
   */
  private convertGoogleToVenue(
    location: any,
    requirements: WeddingRequirements
  ): VenueSearchResult | null {
    return {
      id: `google_${location.id}`,
      name: location.name,
      location: {
        id: location.id,
        name: location.name,
        address: location.address || '',
        city: location.city,
        country: location.country || '',
        coordinates: location.coordinates,
        type: 'destination',
      },
      rating: location.rating,
      reviewCount: location.reviewCount,
      distance: location.distance,
      provider: 'google',
      providerId: location.id,
    };
  }

  /**
   * Filter venues by requirements
   */
  private filterVenuesByRequirements(
    venues: VenueSearchResult[],
    requirements: WeddingRequirements
  ): VenueSearchResult[] {
    return venues.filter(venue => {
      // Filter by budget
      if (requirements.budget && venue.price) {
        if (requirements.budget.max && venue.price.estimated > requirements.budget.max) {
          return false;
        }
        if (requirements.budget.min && venue.price.estimated < requirements.budget.min) {
          return false;
        }
      }

      // Filter by capacity
      if (requirements.guestCount && venue.capacity) {
        if (venue.capacity.max && requirements.guestCount > venue.capacity.max) {
          return false;
        }
        if (venue.capacity.min && requirements.guestCount < venue.capacity.min) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Sort venues by relevance to requirements
   */
  private sortVenuesByRelevance(
    venues: VenueSearchResult[],
    requirements: WeddingRequirements
  ): VenueSearchResult[] {
    return venues.sort((a, b) => {
      // Prioritize by rating
      const ratingDiff = (b.rating || 0) - (a.rating || 0);
      if (Math.abs(ratingDiff) > 0.5) return ratingDiff;

      // Prioritize by distance
      if (a.distance && b.distance) {
        return a.distance - b.distance;
      }

      // Prioritize by price (if budget specified)
      if (requirements.budget && a.price && b.price) {
        const aPriceDiff = Math.abs(a.price.estimated - (requirements.budget.max || 0));
        const bPriceDiff = Math.abs(b.price.estimated - (requirements.budget.max || 0));
        return aPriceDiff - bPriceDiff;
      }

      return 0;
    });
  }

  /**
   * Get routes to venues using multiple providers (Waze, Google, Apple Maps)
   */
  private async getRoutesToVenues(
    from: { lat: number; lng: number },
    venues: VenueSearchResult[]
  ): Promise<RouteOption[]> {
    const routes: RouteOption[] = [];

    for (const venue of venues) {
      try {
        // Calculate distance (simple haversine)
        const distance = this.calculateDistance(
          from.lat,
          from.lng,
          venue.location.coordinates.lat,
          venue.location.coordinates.lng
        );

        const originLocation: TravelLocation = {
          id: 'origin',
          name: 'Origin',
          address: '',
          country: '',
          coordinates: from,
          type: 'origin',
        };

        // Add Waze route (using address or coordinates)
        const destination = venue.location.address || `${venue.location.coordinates.lat},${venue.location.coordinates.lng}`;
        const wazeUrl = this.wazeService.getNavigationUrl(destination);
        routes.push({
          from: originLocation,
          to: venue.location,
          mode: 'driving',
          distance,
          duration: Math.round(distance * 1.5), // Rough estimate: 1.5 min per km
          provider: 'waze',
          url: wazeUrl,
        });

        // Add Google Maps route
        const googleUrl = `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${venue.location.coordinates.lat},${venue.location.coordinates.lng}`;
        routes.push({
          from: originLocation,
          to: venue.location,
          mode: 'driving',
          distance,
          duration: Math.round(distance * 1.5),
          provider: 'google',
          url: googleUrl,
        });

        // Add Apple Maps route (iOS)
        const appleUrl = `http://maps.apple.com/?daddr=${venue.location.coordinates.lat},${venue.location.coordinates.lng}&saddr=${from.lat},${from.lng}`;
        routes.push({
          from: originLocation,
          to: venue.location,
          mode: 'driving',
          distance,
          duration: Math.round(distance * 1.5),
          provider: 'apple',
          url: appleUrl,
        });

        // Add Uber/Lyft ride estimates if rideBookingService is available
        try {
          const rideEstimates = await this.rideBookingService.getRideEstimates(
            from,
            {
              lat: venue.location.coordinates.lat,
              lng: venue.location.coordinates.lng,
              address: venue.location.address,
            },
            { maxRadius: 25, preferLowerCost: true }
          );

          for (const estimate of rideEstimates.slice(0, 2)) {
            routes.push({
              from: originLocation,
              to: venue.location,
              mode: 'driving',
              distance: estimate.estimatedDistance,
              duration: estimate.estimatedDuration,
              provider: estimate.provider === 'uber' ? 'uber' : 'lyft',
            });
          }
        } catch (error) {
          // Ride booking not available, skip
        }
      } catch (error) {
        console.error('Error getting route:', error);
      }
    }

    return routes;
  }

  /**
   * Generate AI insights about venues
   */
  private async generateAIInsights(
    requirements: WeddingRequirements,
    venues: VenueSearchResult[],
    parking: any[],
    userId: string
  ): Promise<any> {
    const prompt = `Based on these wedding venue search results, provide insights:

Requirements:
- Event Type: ${requirements.eventType}
- Guest Count: ${requirements.guestCount || 'Not specified'}
- Budget: ${requirements.budget ? `${requirements.budget.min || ''}-${requirements.budget.max || ''}` : 'Not specified'}
- Style: ${requirements.style?.join(', ') || 'Not specified'}

Found ${venues.length} venues. Top 3:
${venues.slice(0, 3).map((v, i) => `${i + 1}. ${v.name} - ${v.price ? `$${v.price.estimated}` : 'Price unknown'} - Rating: ${v.rating || 'N/A'}`).join('\n')}

Found ${parking.length} parking options nearby.

Provide:
1. Top 3 recommendations with reasons
2. Budget tips
3. Things to consider

Return as JSON:
{
  "recommendations": ["...", "..."],
  "tips": ["...", "..."],
  "budgetBreakdown": {
    "venue": number,
    "parking": number,
    "total": number,
    "currency": "USD"
  }
}`;

    try {
      // Use Free AI Service (Claude default, can switch to Gemini)
      const aiResponse = await this.freeAIService.generateResponse(
        prompt,
        userId,
        {
          serverId: 'wedding_venue_insights',
        }
      );

      if (aiResponse.success) {
        const jsonMatch = aiResponse.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      }
    } catch (error) {
      console.error('Error generating AI insights:', error);
    }

    return {
      recommendations: venues.slice(0, 3).map(v => `Consider ${v.name} - ${v.rating ? `${v.rating} stars` : 'Highly rated'}`),
      tips: ['Book early for best dates', 'Ask about package deals', 'Consider parking availability'],
    };
  }

  /**
   * Parse price range string to number
   */
  private parsePriceRange(priceRange: string): number {
    // $ = 1, $$ = 2, $$$ = 3, $$$$ = 4
    // Rough estimate: $ = $10-30, $$ = $30-60, $$$ = $60-100, $$$$ = $100+
    const priceMap: Record<string, number> = {
      '$': 20,
      '$$': 45,
      '$$$': 80,
      '$$$$': 150,
    };
    return priceMap[priceRange] || 50;
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Generate cache key
   */
  private generateCacheKey(requirements: WeddingRequirements): string {
    return `venue_search_${JSON.stringify(requirements)}`;
  }
}

export default WeddingVenueService;

