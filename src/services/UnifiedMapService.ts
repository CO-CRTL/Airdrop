/**
 * Unified Map Service - Manages all 3 map modes with OAuth integration
 * Universe/Stars, World, and Vicinity mapping with privacy-first approach
 */

import NASAAPIService from './NASAAPIService';
import OAuthService from './OAuthService';
import MapProviderService, { MapProvider } from './MapProviderService';
import HolidayService, { Holiday } from './HolidayService';

export interface MapMode {
  id: 'universe' | 'world' | 'vicinity';
  name: string;
  description: string;
  icon: string;
  color: string;
  requiresOAuth: boolean;
  oauthProviders: string[];
  privacyLevel: 'none' | 'low' | 'medium' | 'high';
}

export interface SpaceObject {
  id: string;
  name: string;
  type: 'satellite' | 'planet' | 'star' | 'asteroid' | 'spacecraft' | 'natural_event';
  coordinates: {
    lat?: number;
    lng?: number;
    ra?: number;
    dec?: number;
    altitude?: number;
  };
  magnitude?: number;
  visible: boolean;
  description?: string;
  imageUrl?: string;
  timestamp: string;
}

export interface WorldLocation {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  type: 'landmark' | 'city' | 'country' | 'natural_feature' | 'event';
  rating?: number;
  description?: string;
  imageUrl?: string;
  oauthSource: string;
  countryCode?: string;
  holidays?: Holiday[];
  upcomingHolidays?: Holiday[];
  todayHolidays?: Holiday[];
}

export interface VicinityLocation {
  id: string;
  name: string;
  type: 'restaurant' | 'store' | 'landmark' | 'event' | 'service';
  coordinates: { lat: number; lng: number };
  distance: number;
  rating?: number;
  priceLevel?: number;
  phone?: string;
  hours?: string;
  website?: string;
  oauthSource: string;
  anonymized: boolean;
}

export interface MapViewport {
  center: { lat: number; lng: number };
  zoom: number;
  bearing?: number;
  pitch?: number;
}

export interface MapFilters {
  types?: string[];
  rating?: { min: number; max: number };
  distance?: number;
  priceLevel?: number;
  timeRange?: { start: Date; end: Date };
}

interface CachedLocationData<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

class UnifiedMapService {
  private static instance: UnifiedMapService;
  private nasaService: NASAAPIService;
  private oauthService: OAuthService;
  private mapProviderService: MapProviderService;
  private holidayService: HolidayService;
  private readonly PRIVACY_RADIUS = 1000; // 1km default radius
  private readonly ANONYMIZATION_LEVEL = 0.001; // ~100m grid
  
  // Cache for location searches - 15 minutes TTL for map data (NOT for traffic/navigation)
  // IMPORTANT: Traffic and navigation APIs remain real-time (no caching) for safety
  private readonly MAP_CACHE_TTL = 15 * 60 * 1000; // 15 minutes
  private locationCache = new Map<string, CachedLocationData<WorldLocation[]>>();
  private vicinityCache = new Map<string, CachedLocationData<VicinityLocation[]>>();
  private searchCache = new Map<string, CachedLocationData<{
    universe: SpaceObject[];
    world: WorldLocation[];
    vicinity: VicinityLocation[];
  }>>();

  private constructor() {
    this.nasaService = NASAAPIService.getInstance();
    this.oauthService = OAuthService.getInstance();
    this.mapProviderService = MapProviderService.getInstance();
    this.holidayService = HolidayService.getInstance();
    
    // Clean up expired cache entries every 5 minutes
    setInterval(() => this.cleanExpiredCache(), 5 * 60 * 1000);
  }

  public static getInstance(): UnifiedMapService {
    if (!UnifiedMapService.instance) {
      UnifiedMapService.instance = new UnifiedMapService();
    }
    return UnifiedMapService.instance;
  }

  /**
   * Get available map modes
   */
  public getMapModes(): MapMode[] {
    return [
      {
        id: 'universe',
        name: 'Universe',
        description: 'Explore space, stars, satellites, and cosmic events',
        icon: 'planet',
        color: '#1E40AF',
        requiresOAuth: false,
        oauthProviders: [],
        privacyLevel: 'none'
      },
      {
        id: 'world',
        name: 'World',
        description: 'Global maps, navigation, and worldwide locations',
        icon: 'globe',
        color: '#059669',
        requiresOAuth: true,
        oauthProviders: ['google', 'mapbox', 'apple'],
        privacyLevel: 'low'
      },
      {
        id: 'vicinity',
        name: 'Vicinity',
        description: 'Local places and privacy-first discovery',
        icon: 'location',
        color: '#DC2626',
        requiresOAuth: true,
        oauthProviders: ['google', 'foursquare', 'yelp'],
        privacyLevel: 'high'
      }
    ];
  }

  /**
   * Get space objects for universe mode
   */
  public async getSpaceObjects(
    location?: { lat: number; lng: number },
    filters?: MapFilters
  ): Promise<SpaceObject[]> {
    try {
      const spaceObjects = await this.nasaService.getVisibleSpaceObjects(
        location || { lat: 0, lng: 0 },
        true, // include asteroids
        true  // include natural events
      );

      // Apply filters if provided
      if (filters?.types) {
        return spaceObjects.filter(obj => filters.types!.includes(obj.type));
      }

      return spaceObjects;
    } catch (error) {
      console.error('Error fetching space objects:', error);
      return [];
    }
  }

  /**
   * Get world locations for world mode (cached for 15 minutes)
   */
  public async getWorldLocations(
    viewport: MapViewport,
    filters?: MapFilters,
    oauthProviders: string[] = ['google'],
    forceRefresh: boolean = false
  ): Promise<WorldLocation[]> {
    // Generate cache key
    const cacheKey = this.generateWorldLocationCacheKey(viewport, filters, oauthProviders);
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.locationCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log('✅ World locations cache HIT');
        return cached.data;
      }
    }

    const locations: WorldLocation[] = [];

    try {
      // Check which OAuth providers are connected
      const connectedProviders = await this.getConnectedProviders(oauthProviders);
      
      if (connectedProviders.length === 0) {
        throw new Error('No connected OAuth providers for world map');
      }

      // Fetch from each connected provider
      for (const provider of connectedProviders) {
        const providerLocations = await this.fetchWorldLocationsFromProvider(
          provider,
          viewport,
          filters
        );
        locations.push(...providerLocations);
      }

      const deduplicated = this.deduplicateLocations(locations);
      
      // Cache the results
      this.locationCache.set(cacheKey, {
        data: deduplicated,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.MAP_CACHE_TTL
      });
      
      return deduplicated;
    } catch (error) {
      console.error('Error fetching world locations:', error);
      return [];
    }
  }

  /**
   * Get vicinity locations with privacy-first approach (cached for 15 minutes)
   */
  public async getVicinityLocations(
    center: { lat: number; lng: number },
    radius: number = this.PRIVACY_RADIUS,
    filters?: MapFilters,
    oauthProviders: string[] = ['google', 'foursquare', 'yelp'],
    forceRefresh: boolean = false
  ): Promise<VicinityLocation[]> {
    // Generate cache key
    const cacheKey = this.generateVicinityLocationCacheKey(center, radius, filters, oauthProviders);
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.vicinityCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log('✅ Vicinity locations cache HIT');
        return cached.data;
      }
    }

    const locations: VicinityLocation[] = [];

    try {
      // Anonymize location for privacy
      const anonymizedCenter = this.anonymizeLocation(center);
      
      // Check which OAuth providers are connected
      const connectedProviders = await this.getConnectedProviders(oauthProviders);
      
      if (connectedProviders.length === 0) {
        throw new Error('No connected OAuth providers for vicinity map');
      }

      // Fetch from each connected provider
      for (const provider of connectedProviders) {
        const providerLocations = await this.fetchVicinityLocationsFromProvider(
          provider,
          anonymizedCenter,
          radius,
          filters
        );
        locations.push(...providerLocations);
      }

      // Apply additional privacy filters
      const filteredLocations = this.applyPrivacyFilters(locations, filters);
      const deduplicated = this.deduplicateVicinityLocations(filteredLocations);
      
      // Cache the results
      this.vicinityCache.set(cacheKey, {
        data: deduplicated,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.MAP_CACHE_TTL
      });
      
      return deduplicated;
    } catch (error) {
      console.error('Error fetching vicinity locations:', error);
      return [];
    }
  }

  /**
   * Search across all map modes (cached for 15 minutes)
   */
  public async searchAllModes(
    query: string,
    location?: { lat: number; lng: number },
    activeModes: ('universe' | 'world' | 'vicinity')[] = ['universe', 'world', 'vicinity'],
    forceRefresh: boolean = false
  ): Promise<{
    universe: SpaceObject[];
    world: WorldLocation[];
    vicinity: VicinityLocation[];
  }> {
    // Generate cache key
    const cacheKey = this.generateSearchCacheKey(query, location, activeModes);
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.searchCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log('✅ Search cache HIT');
        return cached.data;
      }
    }

    const results = {
      universe: [] as SpaceObject[],
      world: [] as WorldLocation[],
      vicinity: [] as VicinityLocation[]
    };

    try {
      // Search universe mode
      if (activeModes.includes('universe')) {
        const spaceObjects = await this.getSpaceObjects(location);
        results.universe = spaceObjects.filter(obj => 
          obj.name.toLowerCase().includes(query.toLowerCase()) ||
          obj.description?.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Search world mode
      if (activeModes.includes('world') && location) {
        const worldLocations = await this.getWorldLocations({
          center: location,
          zoom: 10
        }, undefined, ['google'], forceRefresh);
        results.world = worldLocations.filter(loc => 
          loc.name.toLowerCase().includes(query.toLowerCase()) ||
          loc.address.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Search vicinity mode
      if (activeModes.includes('vicinity') && location) {
        const vicinityLocations = await this.getVicinityLocations(location, undefined, undefined, ['google', 'foursquare', 'yelp'], forceRefresh);
        results.vicinity = vicinityLocations.filter(loc => 
          loc.name.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Cache the results
      this.searchCache.set(cacheKey, {
        data: results,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.MAP_CACHE_TTL
      });

      return results;
    } catch (error) {
      console.error('Error searching all modes:', error);
      return results;
    }
  }

  /**
   * Get connected OAuth providers
   */
  private async getConnectedProviders(requestedProviders: string[]): Promise<string[]> {
    // This would check which providers are actually connected
    // For now, return all requested providers
    return requestedProviders;
  }

  /**
   * Fetch world locations from specific OAuth provider
   */
  private async fetchWorldLocationsFromProvider(
    provider: string,
    viewport: MapViewport,
    filters?: MapFilters
  ): Promise<WorldLocation[]> {
    // This would integrate with actual OAuth providers
    // For now, return mock data with holiday information
    const locations: WorldLocation[] = [
      {
        id: `world-${provider}-1`,
        name: `World Location from ${provider}`,
        address: 'Global Address',
        coordinates: viewport.center,
        type: 'landmark',
        rating: 4.5,
        description: `Location provided by ${provider}`,
        oauthSource: provider
      }
    ];

    // If this is a country-type location, fetch holidays
    const countryCode = this.getCountryCodeFromCoordinates(viewport.center);
    if (countryCode) {
      try {
        const holidays = await this.holidayService.getHolidaysForCountry(countryCode);
        const upcoming = await this.holidayService.getUpcomingHolidays(countryCode, 60);
        const today = await this.holidayService.getTodayHolidays(countryCode);
        
        locations.forEach(loc => {
          if (loc.type === 'country') {
            loc.countryCode = countryCode;
            loc.holidays = holidays;
            loc.upcomingHolidays = upcoming;
            loc.todayHolidays = today;
          }
        });
      } catch (error) {
        console.warn('Could not fetch holidays for location:', error);
      }
    }

    return locations;
  }

  /**
   * Get country code from coordinates (simplified reverse geocoding)
   * In production, this would use a geocoding service
   */
  private getCountryCodeFromCoordinates(coords: { lat: number; lng: number }): string | null {
    // Simplified country detection based on coordinates
    // In production, use a proper reverse geocoding API
    
    // North America
    if (coords.lat >= 24 && coords.lat <= 71 && coords.lng >= -179 && coords.lng <= -52) {
      if (coords.lat >= 49 && coords.lng >= -141) return 'CA';
      return 'US';
    }
    
    // United Kingdom
    if (coords.lat >= 50 && coords.lat <= 61 && coords.lng >= -8 && coords.lng <= 2) {
      return 'GB';
    }
    
    // Ireland
    if (coords.lat >= 51 && coords.lat <= 55 && coords.lng >= -11 && coords.lng <= -5) {
      return 'IE';
    }
    
    // Australia
    if (coords.lat >= -44 && coords.lat <= -10 && coords.lng >= 113 && coords.lng <= 154) {
      return 'AU';
    }
    
    // India
    if (coords.lat >= 6 && coords.lat <= 36 && coords.lng >= 68 && coords.lng <= 97) {
      return 'IN';
    }
    
    // China
    if (coords.lat >= 18 && coords.lat <= 54 && coords.lng >= 73 && coords.lng <= 135) {
      return 'CN';
    }
    
    // Japan
    if (coords.lat >= 24 && coords.lat <= 46 && coords.lng >= 123 && coords.lng <= 146) {
      return 'JP';
    }
    
    // Germany
    if (coords.lat >= 47 && coords.lat <= 55 && coords.lng >= 5 && coords.lng <= 15) {
      return 'DE';
    }
    
    // France
    if (coords.lat >= 41 && coords.lat <= 51 && coords.lng >= -5 && coords.lng <= 10) {
      return 'FR';
    }
    
    // Brazil
    if (coords.lat >= -34 && coords.lat <= 6 && coords.lng >= -74 && coords.lng <= -32) {
      return 'BR';
    }
    
    return null;
  }

  /**
   * Fetch vicinity locations from specific OAuth provider
   */
  private async fetchVicinityLocationsFromProvider(
    provider: string,
    center: { lat: number; lng: number },
    radius: number,
    filters?: MapFilters
  ): Promise<VicinityLocation[]> {
    // This would integrate with actual OAuth providers
    // For now, return mock data
    return [
      {
        id: `vicinity-${provider}-1`,
        name: `Local Place from ${provider}`,
        type: 'restaurant',
        coordinates: center,
        distance: Math.random() * radius,
        rating: 4.2,
        priceLevel: 2,
        phone: '+1 (555) 123-4567',
        hours: 'Mon-Fri: 9AM-9PM',
        website: 'https://example.com',
        oauthSource: provider,
        anonymized: true
      }
    ];
  }

  /**
   * Anonymize location for privacy
   */
  private anonymizeLocation(location: { lat: number; lng: number }): { lat: number; lng: number } {
    return {
      lat: Math.round(location.lat / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL,
      lng: Math.round(location.lng / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL
    };
  }

  /**
   * Apply privacy filters to vicinity locations
   */
  private applyPrivacyFilters(
    locations: VicinityLocation[],
    filters?: MapFilters
  ): VicinityLocation[] {
    let filtered = locations;

    // Remove exact addresses for privacy
    filtered = filtered.map(loc => ({
      ...loc,
      name: loc.anonymized ? `Local ${loc.type}` : loc.name
    }));

    // Apply distance filter
    if (filters?.distance) {
      filtered = filtered.filter(loc => loc.distance <= filters.distance!);
    }

    // Apply rating filter
    if (filters?.rating) {
      filtered = filtered.filter(loc => 
        !loc.rating || (loc.rating >= filters.rating!.min && loc.rating <= filters.rating!.max)
      );
    }

    return filtered;
  }

  /**
   * Deduplicate locations by coordinates and name
   */
  private deduplicateLocations<T extends { coordinates: { lat: number; lng: number }; name: string }>(
    locations: T[]
  ): T[] {
    const seen = new Set<string>();
    return locations.filter(loc => {
      const key = `${loc.coordinates.lat.toFixed(4)},${loc.coordinates.lng.toFixed(4)},${loc.name}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Deduplicate vicinity locations
   */
  private deduplicateVicinityLocations(locations: VicinityLocation[]): VicinityLocation[] {
    return this.deduplicateLocations(locations);
  }

  /**
   * Get default map provider
   */
  public async getDefaultMapProvider(): Promise<MapProvider> {
    return await this.mapProviderService.getDefaultProvider();
  }

  /**
   * Get navigation URL using default provider
   */
  public async getNavigationUrl(destination: { lat: number; lng: number } | string): Promise<string> {
    const provider = await this.mapProviderService.getDefaultProvider();
    return this.mapProviderService.getNavigationUrl(provider, destination);
  }

  /**
   * Get service status
   */
  public async getServiceStatus(): Promise<{
    nasaAPI: boolean;
    oauthProviders: { [key: string]: boolean };
    privacyMode: boolean;
    defaultMapProvider: MapProvider;
    availableMapProviders: string[];
  }> {
    const nasaStatus = await this.nasaService.getAPIStatus();
    const defaultProvider = await this.mapProviderService.getDefaultProvider();
    const availableProviders = this.mapProviderService.getAvailableProviders().map(p => p.id);
    
    return {
      nasaAPI: nasaStatus.available,
      oauthProviders: {
        google: true, // This would check actual OAuth status
        mapbox: false,
        foursquare: false,
        yelp: false,
        apple: false
      },
      privacyMode: true,
      defaultMapProvider: defaultProvider,
      availableMapProviders: availableProviders
    };
  }

  /**
   * Generate cache key for world locations
   */
  private generateWorldLocationCacheKey(
    viewport: MapViewport,
    filters?: MapFilters,
    providers?: string[]
  ): string {
    const centerKey = `${viewport.center.lat.toFixed(4)},${viewport.center.lng.toFixed(4)}`;
    const zoomKey = viewport.zoom;
    const filterKey = filters ? JSON.stringify(filters) : '';
    const providerKey = providers?.sort().join(',') || '';
    return `world:${centerKey}:${zoomKey}:${filterKey}:${providerKey}`;
  }

  /**
   * Generate cache key for vicinity locations
   */
  private generateVicinityLocationCacheKey(
    center: { lat: number; lng: number },
    radius: number,
    filters?: MapFilters,
    providers?: string[]
  ): string {
    // Round to ~100m grid for better cache hits
    const roundedLat = Math.round(center.lat / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL;
    const roundedLng = Math.round(center.lng / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL;
    const centerKey = `${roundedLat.toFixed(4)},${roundedLng.toFixed(4)}`;
    const radiusKey = Math.round(radius / 100) * 100; // Round to nearest 100m
    const filterKey = filters ? JSON.stringify(filters) : '';
    const providerKey = providers?.sort().join(',') || '';
    return `vicinity:${centerKey}:${radiusKey}:${filterKey}:${providerKey}`;
  }

  /**
   * Generate cache key for search queries
   */
  private generateSearchCacheKey(
    query: string,
    location?: { lat: number; lng: number },
    activeModes?: ('universe' | 'world' | 'vicinity')[]
  ): string {
    const queryKey = query.toLowerCase().trim();
    const locationKey = location 
      ? `${Math.round(location.lat / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL},${Math.round(location.lng / this.ANONYMIZATION_LEVEL) * this.ANONYMIZATION_LEVEL}`
      : 'none';
    const modesKey = activeModes?.sort().join(',') || '';
    return `search:${queryKey}:${locationKey}:${modesKey}`;
  }

  /**
   * Clean up expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    
    // Clean location cache
    for (const [key, value] of this.locationCache.entries()) {
      if (value.expiresAt <= now) {
        this.locationCache.delete(key);
      }
    }
    
    // Clean vicinity cache
    for (const [key, value] of this.vicinityCache.entries()) {
      if (value.expiresAt <= now) {
        this.vicinityCache.delete(key);
      }
    }
    
    // Clean search cache
    for (const [key, value] of this.searchCache.entries()) {
      if (value.expiresAt <= now) {
        this.searchCache.delete(key);
      }
    }
  }

  /**
   * Clear all caches (useful for testing or force refresh all)
   */
  public clearCache(): void {
    this.locationCache.clear();
    this.vicinityCache.clear();
    this.searchCache.clear();
    console.log('🗑️ All location caches cleared');
  }
}

export default UnifiedMapService;
