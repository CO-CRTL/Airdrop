/**
 * Parking Service
 * Find cheap parking near venues and locations
 */

import { ParkingSpot } from '../types/weddingVenue';
import { TravelLocation } from '../types/travel';
import YelpService from './YelpService';
import UnifiedMapService from './UnifiedMapService';

class ParkingService {
  private static instance: ParkingService;
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes
  private cache: Map<string, { data: ParkingSpot[]; expiresAt: number }> = new Map();
  private yelpService: YelpService;
  private unifiedMapService: UnifiedMapService;

  private constructor() {
    this.yelpService = YelpService.getInstance();
    this.unifiedMapService = UnifiedMapService.getInstance();
  }

  public static getInstance(): ParkingService {
    if (!ParkingService.instance) {
      ParkingService.instance = new ParkingService();
    }
    return ParkingService.instance;
  }

  /**
   * Search for parking near venues
   */
  public async searchParking(
    center: { lat: number; lng: number },
    venueLocations: { lat: number; lng: number }[],
    radius: number = 1000 // meters
  ): Promise<ParkingSpot[]> {
    const cacheKey = `parking_${center.lat}_${center.lng}_${radius}`;
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const parkingSpots: ParkingSpot[] = [];

    try {
      // Search Yelp for parking
      if (this.yelpService.isConfigured()) {
        const yelpResults = await this.yelpService.searchNearby(
          center.lat,
          center.lng,
          radius,
          ['parking'],
          false
        );

        for (const business of yelpResults) {
          const spot = this.convertYelpToParking(business, venueLocations);
          if (spot) {
            parkingSpots.push(spot);
          }
        }
      }

      // Search Google Places for parking
      try {
        const googleLocations = await this.unifiedMapService.getVicinityLocations(
          center,
          radius,
          { query: 'parking', type: 'parking' },
          ['google'],
          false
        );

        for (const loc of googleLocations) {
          if (loc.type === 'parking' || loc.name.toLowerCase().includes('parking')) {
            const spot = this.convertGoogleToParking(loc, venueLocations);
            if (spot && !parkingSpots.find(p => p.id === spot.id)) {
              parkingSpots.push(spot);
            }
          }
        }
      } catch (error) {
        console.error('Error searching Google for parking:', error);
      }

      // Add street parking estimates (if available)
      const streetParking = this.getStreetParkingEstimates(center, venueLocations);
      parkingSpots.push(...streetParking);

      // Sort by price (cheapest first) and distance
      const sorted = parkingSpots.sort((a, b) => {
        // Prioritize by price
        const aPrice = a.price?.hourly || a.price?.daily || 999;
        const bPrice = b.price?.hourly || b.price?.daily || 999;
        if (Math.abs(aPrice - bPrice) > 1) {
          return aPrice - bPrice;
        }
        // Then by distance
        return a.distance - b.distance;
      });

      // Cache result
      this.cache.set(cacheKey, {
        data: sorted,
        expiresAt: Date.now() + this.CACHE_TTL,
      });

      return sorted;
    } catch (error) {
      console.error('Error searching parking:', error);
      return [];
    }
  }

  /**
   * Convert Yelp business to ParkingSpot
   */
  private convertYelpToParking(
    business: any,
    venueLocations: { lat: number; lng: number }[]
  ): ParkingSpot | null {
    if (!business.coordinates) return null;

    // Find closest venue
    const distances = venueLocations.map(venue => 
      this.calculateDistance(
        business.coordinates.latitude,
        business.coordinates.longitude,
        venue.lat,
        venue.lng
      )
    );
    const minDistance = Math.min(...distances) * 1000; // convert to meters

    return {
      id: `yelp_parking_${business.id}`,
      name: business.name,
      location: {
        id: business.id,
        name: business.name,
        address: business.location?.address1 || '',
        city: business.location?.city || '',
        country: business.location?.country || '',
        coordinates: {
          lat: business.coordinates.latitude,
          lng: business.coordinates.longitude,
        },
        type: 'destination',
      },
      price: business.price ? {
        hourly: this.estimateParkingPrice(business.price),
        currency: 'USD',
      } : undefined,
      type: this.determineParkingType(business.name, business.categories),
      distance: minDistance,
      provider: 'yelp',
    };
  }

  /**
   * Convert Google Places location to ParkingSpot
   */
  private convertGoogleToParking(
    location: any,
    venueLocations: { lat: number; lng: number }[]
  ): ParkingSpot | null {
    if (!location.coordinates) return null;

    const distances = venueLocations.map(v => 
      this.calculateDistance(
        location.coordinates.lat,
        location.coordinates.lng,
        v.lat,
        v.lng
      )
    );
    const minDistance = Math.min(...distances) * 1000;

    return {
      id: `google_parking_${location.id}`,
      name: location.name,
      location: {
        id: location.id,
        name: location.name,
        address: location.address || '',
        city: location.city || '',
        country: location.country || '',
        coordinates: location.coordinates,
        type: 'destination',
      },
      type: this.determineParkingType(location.name, []),
      distance: minDistance,
      provider: 'google',
    };
  }

  /**
   * Get street parking estimates (mock data for now)
   */
  private getStreetParkingEstimates(
    center: { lat: number; lng: number },
    venueLocations: { lat: number; lng: number }[]
  ): ParkingSpot[] {
    // In production, this would use parking APIs like Parkopedia, SpotHero, etc.
    // For now, return estimated street parking options
    const spots: ParkingSpot[] = [];

    venueLocations.forEach((venue, index) => {
      spots.push({
        id: `street_parking_${index}`,
        name: 'Street Parking',
        location: {
          id: `street_${index}`,
          name: 'Street Parking',
          address: 'Near venue',
          country: '',
          coordinates: venue,
          type: 'destination',
        },
        price: {
          hourly: 2.5, // Average street parking
          daily: 15,
          currency: 'USD',
        },
        type: 'street',
        availability: 'limited',
        distance: 100, // meters
        provider: 'manual',
      });
    });

    return spots;
  }

  /**
   * Determine parking type from name and categories
   */
  private determineParkingType(name: string, categories?: any[]): ParkingSpot['type'] {
    const nameLower = name.toLowerCase();
    
    if (nameLower.includes('garage') || nameLower.includes('parking garage')) {
      return 'garage';
    }
    if (nameLower.includes('lot') || nameLower.includes('parking lot')) {
      return 'lot';
    }
    if (nameLower.includes('valet')) {
      return 'valet';
    }
    if (categories?.some(cat => cat.alias?.includes('parking'))) {
      return 'lot';
    }
    
    return 'lot'; // default
  }

  /**
   * Estimate parking price from price range
   */
  private estimateParkingPrice(priceRange: string): number {
    // $ = cheap, $$ = moderate, $$$ = expensive
    const priceMap: Record<string, number> = {
      '$': 1.5, // $1-2/hour
      '$$': 3, // $2-4/hour
      '$$$': 5, // $4-6/hour
      '$$$$': 8, // $6-10/hour
    };
    return priceMap[priceRange] || 3;
  }

  /**
   * Calculate distance between coordinates (Haversine)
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
}

export default ParkingService;

