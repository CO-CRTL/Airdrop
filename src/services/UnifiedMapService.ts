/**
 * Unified Map Service - Manages all 3 map modes with OAuth integration
 * Universe/Stars, World, and Vicinity mapping with privacy-first approach
 */

import NASAAPIService from './NASAAPIService';
import OAuthService from './OAuthService';
import MapProviderService, { MapProvider } from './MapProviderService';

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

class UnifiedMapService {
  private static instance: UnifiedMapService;
  private nasaService: NASAAPIService;
  private oauthService: OAuthService;
  private mapProviderService: MapProviderService;
  private readonly PRIVACY_RADIUS = 1000; // 1km default radius
  private readonly ANONYMIZATION_LEVEL = 0.001; // ~100m grid

  private constructor() {
    this.nasaService = NASAAPIService.getInstance();
    this.oauthService = OAuthService.getInstance();
    this.mapProviderService = MapProviderService.getInstance();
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
   * Get world locations for world mode
   */
  public async getWorldLocations(
    viewport: MapViewport,
    filters?: MapFilters,
    oauthProviders: string[] = ['google']
  ): Promise<WorldLocation[]> {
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

      return this.deduplicateLocations(locations);
    } catch (error) {
      console.error('Error fetching world locations:', error);
      return [];
    }
  }

  /**
   * Get vicinity locations with privacy-first approach
   */
  public async getVicinityLocations(
    center: { lat: number; lng: number },
    radius: number = this.PRIVACY_RADIUS,
    filters?: MapFilters,
    oauthProviders: string[] = ['google', 'foursquare', 'yelp']
  ): Promise<VicinityLocation[]> {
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
      
      return this.deduplicateVicinityLocations(filteredLocations);
    } catch (error) {
      console.error('Error fetching vicinity locations:', error);
      return [];
    }
  }

  /**
   * Search across all map modes
   */
  public async searchAllModes(
    query: string,
    location?: { lat: number; lng: number },
    activeModes: ('universe' | 'world' | 'vicinity')[] = ['universe', 'world', 'vicinity']
  ): Promise<{
    universe: SpaceObject[];
    world: WorldLocation[];
    vicinity: VicinityLocation[];
  }> {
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
        });
        results.world = worldLocations.filter(loc => 
          loc.name.toLowerCase().includes(query.toLowerCase()) ||
          loc.address.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Search vicinity mode
      if (activeModes.includes('vicinity') && location) {
        const vicinityLocations = await this.getVicinityLocations(location);
        results.vicinity = vicinityLocations.filter(loc => 
          loc.name.toLowerCase().includes(query.toLowerCase())
        );
      }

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
    // For now, return mock data
    return [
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
}

export default UnifiedMapService;
