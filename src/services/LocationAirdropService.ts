import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface LocationAirdrop {
  id: string;
  createdBy: string;
  coinId?: string;
  coinName?: string;
  coinSymbol?: string;
  coinImage?: string; // Coin image URL for AR display
  rewardType: 'crypto' | 'non_crypto' | 'gift';
  rewardValue: number; // Minimum 0.01 (1c) for crypto coins
  rewardCurrency: string;
  location: {
    lat: number;
    lng: number;
    radius: number; // in meters
    address?: string;
    poiId?: string; // Point of Interest ID
  };
  placementType: 'random' | 'tourist_spot' | 'vicinity' | 'custom';
  mode: 'physical' | 'digital' | 'both'; // Physical/Digital mode
  scanRadius: number; // 100m default
  expiresAt?: string;
  maxClaims: number;
  currentClaims: number;
  totalAmount?: number; // total pot to be distributed
  recipientsCount?: number; // planned recipients
  requiresCameraScan: boolean;
  requiresLocationCheck: boolean;
  linkedQueueId?: string;
  customWidgetScreenId?: string;
  advertisementContent?: string;
  createdAt: string;
}

export interface TouristLocation {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  category: POICategory;
  apiSource: 'google' | 'foursquare' | 'yelp' | 'custom';
  apiId?: string;
}

export type POICategory = 
  | 'museum'
  | 'national_park'
  | 'cycle_route'
  | 'walking_route'
  | 'running_route'
  | 'driving_route'
  | 'property_sale'
  | 'community_fridge'
  | 'food_shelter'
  | 'eco_cafe'
  | 'threads_location'
  | 'charging_point'
  | 'supermarket'
  | 'tourist_attraction'
  | 'monument'
  | 'restaurant'
  | 'hotel';

class LocationAirdropService {
  private static instance: LocationAirdropService;
  private readonly STORAGE_KEY = 'location_airdrops';
  private readonly TOURIST_LOCATIONS_KEY = 'tourist_locations';
  private readonly MIN_COIN_VALUE = 0.01; // 1 cent minimum for coin airdrops
  private readonly MILE_IN_METERS = 1609.34;
  private readonly DIGITAL_LIMIT_PER_WINDOW = 100;
  private readonly PHYSICAL_LIMIT_PER_WINDOW = 100;
  private readonly WINDOW_DURATION_MS = 24 * 60 * 60 * 1000; // 24h window

  public static getInstance(): LocationAirdropService {
    if (!LocationAirdropService.instance) {
      LocationAirdropService.instance = new LocationAirdropService();
    }
    return LocationAirdropService.instance;
  }

  /**
   * Create a location-based airdrop
   * Enforces minimum 1c (0.01) for crypto coin airdrops
   */
  async createAirdrop(params: {
    userId: string;
    coinId?: string;
    coinName?: string;
    coinSymbol?: string;
    coinImage?: string;
    rewardType: 'crypto' | 'non_crypto' | 'gift';
    rewardValue: number;
    rewardCurrency: string;
    totalAmount?: number;
    recipientsCount?: number;
    placementType: 'random' | 'tourist_spot' | 'vicinity' | 'custom';
    location?: { lat: number; lng: number; radius?: number };
    touristSpotId?: string;
    scanRadius?: number;
    maxClaims?: number;
    requiresCameraScan?: boolean;
    linkedQueueId?: string;
    customWidgetScreenId?: string;
    advertisementContent?: string;
    mode?: 'physical' | 'digital' | 'both';
  }): Promise<LocationAirdrop> {
    try {
      // Enforce minimum 1c for crypto coin airdrops
      if (params.rewardType === 'crypto' && params.rewardValue < this.MIN_COIN_VALUE) {
        throw new Error(`Minimum coin airdrop value is ${this.MIN_COIN_VALUE} (1 cent)`);
      }

      let finalLocation: { lat: number; lng: number; radius: number };

      if (params.placementType === 'random' && params.location) {
        // Random placement within 1-3 mile radius for coindrops
        const randomOffset = this.randomOffset(1, 3); // miles
        finalLocation = {
          lat: params.location.lat + randomOffset.lat,
          lng: params.location.lng + randomOffset.lng,
          radius: this.MILE_IN_METERS, // 1 mile default
        };
      } else if (params.placementType === 'tourist_spot' && params.touristSpotId) {
        const spot = await this.getTouristLocation(params.touristSpotId);
        finalLocation = {
          lat: spot.coordinates.lat,
          lng: spot.coordinates.lng,
          radius: this.MILE_IN_METERS,
        };
      } else if (params.placementType === 'vicinity' && params.location) {
        // Vicinity via threads/Bluetooth — keep tight but slightly larger than 100m
        const randomOffset = this.randomOffset(0, 0.12); // ~200m in miles
        finalLocation = {
          lat: params.location.lat + randomOffset.lat,
          lng: params.location.lng + randomOffset.lng,
          radius: 200, // ~200m for private vicinity drops
        };
      } else if (params.location) {
        finalLocation = {
          lat: params.location.lat,
          lng: params.location.lng,
          radius: params.location.radius || this.MILE_IN_METERS,
        };
      } else {
        throw new Error('Location required for airdrop placement');
      }

      const airdrop: LocationAirdrop = {
        id: `airdrop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdBy: params.userId,
        coinId: params.coinId,
        coinName: params.coinName,
        coinSymbol: params.coinSymbol,
        coinImage: params.coinImage,
        rewardType: params.rewardType,
        rewardValue: params.rewardValue,
        rewardCurrency: params.rewardCurrency,
        totalAmount: params.totalAmount,
        recipientsCount: params.recipientsCount,
        location: finalLocation,
        placementType: params.placementType,
        mode: params.mode || 'both',
        scanRadius: params.scanRadius || this.MILE_IN_METERS,
        maxClaims: params.maxClaims || 1,
        currentClaims: 0,
        requiresCameraScan: params.requiresCameraScan ?? true,
        requiresLocationCheck: true,
        linkedQueueId: params.linkedQueueId,
        customWidgetScreenId: params.customWidgetScreenId,
        advertisementContent: params.advertisementContent,
        createdAt: new Date().toISOString(),
      };

      await this.saveAirdrop(airdrop);
      
      // Also save to database if available
      try {
        await client.models.LocationAirdrop.create({
          userId: params.userId,
          coinId: params.coinId,
          coinName: params.coinName,
          coinSymbol: params.coinSymbol,
          coinImage: params.coinImage,
          rewardType: params.rewardType,
          rewardValue: params.rewardValue,
          rewardCurrency: params.rewardCurrency,
          totalAmount: params.totalAmount,
          recipientsCount: params.recipientsCount,
          locationLat: finalLocation.lat,
          locationLng: finalLocation.lng,
          locationRadius: finalLocation.radius,
          placementType: params.placementType,
          mode: params.mode || 'both',
          scanRadius: params.scanRadius || this.MILE_IN_METERS,
          maxClaims: params.maxClaims || 1,
          requiresCameraScan: params.requiresCameraScan ?? true,
          linkedQueueId: params.linkedQueueId,
          customWidgetScreenId: params.customWidgetScreenId,
          advertisementContent: params.advertisementContent,
          createdAt: new Date().toISOString(),
        });
      } catch (dbError) {
        console.warn('Could not save to database, using local storage only:', dbError);
      }

      return airdrop;
    } catch (error) {
      console.error('Error creating location airdrop:', error);
      throw error;
    }
  }

  /**
   * Scan floating coin with camera to claim airdrop
   * Shows actual coin image in AR
   */
  async scanAndClaimAirdrop(params: {
    userId: string;
    airdropId: string;
    userLocation: { lat: number; lng: number };
    cameraScanData?: string; // Base64 image or scan result
    mode?: 'physical' | 'digital'; // Which mode to claim in
  }): Promise<{ success: boolean; reward?: any; error?: string }> {
    try {
      const airdrop = await this.getAirdrop(params.airdropId);
      if (!airdrop) {
        return { success: false, error: 'Airdrop not found' };
      }

      // Check mode compatibility
      if (params.mode && airdrop.mode !== 'both' && airdrop.mode !== params.mode) {
        return { success: false, error: `Airdrop is ${airdrop.mode} mode only` };
      }

      // Check if already claimed (once per wallet)
      const claimed = await this.hasUserClaimed(params.userId, params.airdropId);
      if (claimed) {
        return { success: false, error: 'Already claimed' };
      }

      // Check location proximity (allow >1 mile drops)
      const distance = this.calculateDistance(
        params.userLocation,
        airdrop.location
      );
      if (distance > airdrop.scanRadius) {
        return { success: false, error: 'Too far from airdrop location' };
      }

      // Verify camera scan if required
      if (airdrop.requiresCameraScan && !params.cameraScanData) {
        return { success: false, error: 'Camera scan required' };
      }

      // Claim reward
      const claimResult = await this.processClaim(params.userId, airdrop, params.mode);
      return claimResult;
    } catch (error) {
      console.error('Error claiming airdrop:', error);
      return { success: false, error: 'Failed to claim airdrop' };
    }
  }

  /**
   * Get nearby airdrops with coin data for AR display
   */
  async getNearbyAirdrops(params: {
    location: { lat: number; lng: number };
    radius?: number; // in meters
    category?: POICategory;
    mode?: 'physical' | 'digital' | 'both';
  }): Promise<LocationAirdrop[]> {
    try {
      const allAirdrops = await this.getAllAirdrops();
      const radius = params.radius || 5000; // 5km default

      return allAirdrops.filter(airdrop => {
        const distance = this.calculateDistance(params.location, airdrop.location);
        const inRange = distance <= radius;
        const notFull = airdrop.currentClaims < airdrop.maxClaims;
        const categoryMatch = !params.category || airdrop.location.poiId;
        const modeMatch = !params.mode || airdrop.mode === 'both' || airdrop.mode === params.mode;
        
        return inRange && notFull && categoryMatch && modeMatch;
      });
    } catch (error) {
      console.error('Error getting nearby airdrops:', error);
      return [];
    }
  }

  /**
   * Load tourist locations from APIs
   */
  async loadTouristLocations(params: {
    location: { lat: number; lng: number };
    radius?: number;
    categories?: POICategory[];
  }): Promise<TouristLocation[]> {
    try {
      // Use Google Places API, Foursquare, or Yelp
      const config = await import('../config/MapConfig');
      const mapConfig = config.getMapConfig();

      // Fetch from multiple sources
      const locations: TouristLocation[] = [];

      // Google Places API
      if (mapConfig.google.placesApiKey) {
        const googleResults = await this.fetchGooglePlaces({
          location: params.location,
          radius: params.radius || 5000,
          types: this.mapCategoriesToGoogleTypes(params.categories),
          key: mapConfig.google.placesApiKey,
        });
        locations.push(...googleResults);
      }

      // Foursquare API
      if (mapConfig.foursquare.clientId) {
        const foursquareResults = await this.fetchFoursquarePlaces({
          location: params.location,
          radius: params.radius || 5000,
          categories: params.categories,
          clientId: mapConfig.foursquare.clientId,
          clientSecret: mapConfig.foursquare.clientSecret,
        });
        locations.push(...foursquareResults);
      }

      await this.saveTouristLocations(locations);
      return locations;
    } catch (error) {
      console.error('Error loading tourist locations:', error);
      return [];
    }
  }

  // Helper methods
  private randomOffset(minMiles: number, maxMiles: number): { lat: number; lng: number } {
    const miles = minMiles + Math.random() * (maxMiles - minMiles);
    const latOffset = (miles / 69) * (Math.random() > 0.5 ? 1 : -1);
    const lngOffset = (miles / (69 * Math.cos(latOffset))) * (Math.random() > 0.5 ? 1 : -1);
    return { lat: latOffset, lng: lngOffset };
  }

  calculateDistance(
    loc1: { lat: number; lng: number },
    loc2: { lat: number; lng: number }
  ): number {
    const R = 6371000; // Earth radius in meters
    const dLat = this.toRad(loc2.lat - loc1.lat);
    const dLon = this.toRad(loc2.lng - loc1.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(loc1.lat)) *
        Math.cos(this.toRad(loc2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private async saveAirdrop(airdrop: LocationAirdrop): Promise<void> {
    const airdrops = await this.getAllAirdrops();
    airdrops.push(airdrop);
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(airdrops));
  }

  private async getAllAirdrops(): Promise<LocationAirdrop[]> {
    const data = await AsyncStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  async getAirdrop(id: string): Promise<LocationAirdrop | null> {
    const airdrops = await this.getAllAirdrops();
    return airdrops.find(a => a.id === id) || null;
  }

  private async hasUserClaimed(userId: string, airdropId: string): Promise<boolean> {
    const claimsKey = `airdrop_claims_${userId}`;
    const data = await AsyncStorage.getItem(claimsKey);
    const claims: string[] = data ? JSON.parse(data) : [];
    return claims.includes(airdropId);
  }

  private async processClaim(
    userId: string, 
    airdrop: LocationAirdrop,
    mode?: 'physical' | 'digital'
  ): Promise<{ success: boolean; reward?: any }> {
    const claimMode: 'physical' | 'digital' =
      mode || (airdrop.mode === 'physical' ? 'physical' : 'digital');

    // Enforce per-window limits (digital vs physical)
    const limits = await this.getClaimCounts(userId);
    const now = Date.now();
    const currentWindow = limits[claimMode];
    if (!currentWindow || now - currentWindow.windowStart > this.WINDOW_DURATION_MS) {
      limits[claimMode] = { count: 0, windowStart: now };
    }
    const limit =
      claimMode === 'physical'
        ? this.PHYSICAL_LIMIT_PER_WINDOW
        : this.DIGITAL_LIMIT_PER_WINDOW;
    if (limits[claimMode].count >= limit) {
      return {
        success: false,
        error: `Reached ${limit} ${claimMode} airdrop claims for this window`,
      };
    }
    limits[claimMode].count += 1;
    await this.saveClaimCounts(userId, limits);

    // Record claim
    const claimsKey = `airdrop_claims_${userId}`;
    const data = await AsyncStorage.getItem(claimsKey);
    const claims: string[] = data ? JSON.parse(data) : [];
    claims.push(airdrop.id);
    await AsyncStorage.setItem(claimsKey, JSON.stringify(claims));

    // Update airdrop claim count
    const airdrops = await this.getAllAirdrops();
    const index = airdrops.findIndex(a => a.id === airdrop.id);
    if (index >= 0) {
      airdrops[index].currentClaims++;
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(airdrops));
    }

    // Process reward based on type
    if (airdrop.rewardType === 'crypto') {
      // Add to wallet or queue
      // Implementation depends on your wallet service
    } else if (airdrop.rewardType === 'non_crypto' || airdrop.rewardType === 'gift') {
      // Handle OAuth gift redemption
      // Implementation depends on your OAuth service
    }

    return { 
      success: true, 
      reward: { 
        type: airdrop.rewardType, 
        value: airdrop.rewardValue,
        currency: airdrop.rewardCurrency,
        coinId: airdrop.coinId,
        coinName: airdrop.coinName,
        coinImage: airdrop.coinImage,
        mode: mode || airdrop.mode,
      } 
    };
  }

  private async getClaimCounts(userId: string): Promise<{
    digital: { count: number; windowStart: number };
    physical: { count: number; windowStart: number };
  }> {
    const key = `airdrop_claim_counts_${userId}`;
    const data = await AsyncStorage.getItem(key);
    if (data) return JSON.parse(data);
    const now = Date.now();
    return {
      digital: { count: 0, windowStart: now },
      physical: { count: 0, windowStart: now },
    };
  }

  private async saveClaimCounts(
    userId: string,
    counts: {
      digital: { count: number; windowStart: number };
      physical: { count: number; windowStart: number };
    }
  ): Promise<void> {
    const key = `airdrop_claim_counts_${userId}`;
    await AsyncStorage.setItem(key, JSON.stringify(counts));
  }

  private async fetchGooglePlaces(params: any): Promise<TouristLocation[]> {
    // Implementation for Google Places API
    // Returns array of TouristLocation
    return [];
  }

  private async fetchFoursquarePlaces(params: any): Promise<TouristLocation[]> {
    // Implementation for Foursquare API
    return [];
  }

  private mapCategoriesToGoogleTypes(categories?: POICategory[]): string[] {
    // Map POI categories to Google Places types
    const mapping: Record<POICategory, string> = {
      museum: 'museum',
      national_park: 'park',
      cycle_route: 'bicycle_store',
      walking_route: 'park',
      running_route: 'park',
      driving_route: 'route',
      property_sale: 'real_estate_agency',
      community_fridge: 'food',
      food_shelter: 'food',
      eco_cafe: 'cafe',
      threads_location: 'point_of_interest',
      charging_point: 'electric_vehicle_charging_station',
      supermarket: 'supermarket',
      tourist_attraction: 'tourist_attraction',
      monument: 'point_of_interest',
      restaurant: 'restaurant',
      hotel: 'lodging',
    };
    return categories?.map(c => mapping[c]) || [];
  }

  private async getTouristLocation(id: string): Promise<TouristLocation> {
    const data = await AsyncStorage.getItem(this.TOURIST_LOCATIONS_KEY);
    const locations: TouristLocation[] = data ? JSON.parse(data) : [];
    const location = locations.find(l => l.id === id);
    if (!location) {
      throw new Error('Tourist location not found');
    }
    return location;
  }

  private async saveTouristLocations(locations: TouristLocation[]): Promise<void> {
    await AsyncStorage.setItem(this.TOURIST_LOCATIONS_KEY, JSON.stringify(locations));
  }
}

export default LocationAirdropService;


