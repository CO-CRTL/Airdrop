/**
 * Social Location Service
 * Integrates location data from Facebook Places, Instagram locations, and Snapchat Map
 */

export interface SocialLocation {
  id: string;
  name: string;
  platform: 'facebook' | 'instagram' | 'snapchat';
  type: 'place' | 'event' | 'business' | 'venue';
  location: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  description?: string;
  imageUrl?: string;
  rating?: number;
  checkInCount?: number;
  tags?: string[];
  metadata?: {
    facebookPlaceId?: string;
    instagramLocationId?: string;
    snapchatVenueId?: string;
    url?: string;
  };
}

export interface SocialLocationFilters {
  platforms?: ('facebook' | 'instagram' | 'snapchat')[];
  types?: ('place' | 'event' | 'business' | 'venue')[];
  radius?: number; // miles
  minRating?: number;
}

class SocialLocationService {
  private static instance: SocialLocationService;
  private facebookConnected: boolean = false;
  private instagramConnected: boolean = false;
  private snapchatConnected: boolean = false;

  private constructor() {}

  public static getInstance(): SocialLocationService {
    if (!SocialLocationService.instance) {
      SocialLocationService.instance = new SocialLocationService();
    }
    return SocialLocationService.instance;
  }

  /**
   * Check platform connection status
   */
  public async checkPlatformConnections(): Promise<{
    facebook: boolean;
    instagram: boolean;
    snapchat: boolean;
  }> {
    try {
      // Check OAuth connections
      const OAuthService = (await import('./OAuthService')).default;
      const oauthService = OAuthService.getInstance();

      // Note: These would check actual OAuth tokens
      // For now, returning based on service status
      return {
        facebook: this.facebookConnected,
        instagram: this.instagramConnected,
        snapchat: this.snapchatConnected
      };
    } catch (error) {
      console.error('Error checking platform connections:', error);
      return {
        facebook: false,
        instagram: false,
        snapchat: false
      };
    }
  }

  /**
   * Get social locations near a point
   */
  public async getSocialLocations(
    center: { lat: number; lng: number },
    filters: SocialLocationFilters = {}
  ): Promise<SocialLocation[]> {
    const locations: SocialLocation[] = [];
    const platforms = filters.platforms || ['facebook', 'instagram', 'snapchat'];

    // Check which platforms are connected
    const connections = await this.checkPlatformConnections();
    const availablePlatforms = platforms.filter(platform => {
      switch (platform) {
        case 'facebook':
          return connections.facebook;
        case 'instagram':
          return connections.instagram;
        case 'snapchat':
          return connections.snapchat;
        default:
          return false;
      }
    });

    if (availablePlatforms.length === 0) {
      return [];
    }

    // Fetch from each platform
    const fetchPromises = availablePlatforms.map(platform =>
      this.fetchFromPlatform(platform, center, filters)
    );

    const results = await Promise.allSettled(fetchPromises);

    results.forEach((result) => {
      if (result.status === 'fulfilled') {
        locations.push(...result.value);
      }
    });

    // Apply filters
    let filtered = locations;

    if (filters.types && filters.types.length > 0) {
      filtered = filtered.filter(loc => filters.types!.includes(loc.type));
    }

    if (filters.minRating) {
      filtered = filtered.filter(loc => !loc.rating || loc.rating >= filters.minRating!);
    }

    if (filters.radius) {
      filtered = filtered.filter(loc => {
        const distance = this.calculateDistance(center, loc.location);
        return distance <= filters.radius!;
      });
    }

    return filtered;
  }

  /**
   * Fetch locations from a specific platform
   */
  private async fetchFromPlatform(
    platform: 'facebook' | 'instagram' | 'snapchat',
    center: { lat: number; lng: number },
    filters: SocialLocationFilters
  ): Promise<SocialLocation[]> {
    switch (platform) {
      case 'facebook':
        return this.fetchFacebookPlaces(center, filters);
      case 'instagram':
        return this.fetchInstagramLocations(center, filters);
      case 'snapchat':
        return this.fetchSnapchatPlaces(center, filters);
      default:
        return [];
    }
  }

  /**
   * Fetch Facebook Places
   */
  private async fetchFacebookPlaces(
    center: { lat: number; lng: number },
    filters: SocialLocationFilters
  ): Promise<SocialLocation[]> {
    // In production, this would call Facebook Graph API
    // GET /v18.0/search?type=place&center={lat},{lng}&distance={distance}
    
    // Mock implementation
    return [
      {
        id: `fb-place-${Date.now()}-1`,
        name: 'Local Coffee Shop',
        platform: 'facebook',
        type: 'business',
        location: {
          lat: center.lat + 0.01,
          lng: center.lng + 0.01,
          address: '123 Main St',
          city: 'City',
          state: 'State',
          country: 'US'
        },
        description: 'Popular coffee spot',
        rating: 4.5,
        checkInCount: 234,
        tags: ['coffee', 'cafe'],
        metadata: {
          facebookPlaceId: 'fb_123456',
          url: 'https://facebook.com/place/123456'
        }
      }
    ];
  }

  /**
   * Fetch Instagram locations
   */
  private async fetchInstagramLocations(
    center: { lat: number; lng: number },
    filters: SocialLocationFilters
  ): Promise<SocialLocation[]> {
    // In production, this would call Instagram Basic Display API or Graph API
    // Note: Instagram location search requires business account
    
    // Mock implementation
    return [
      {
        id: `ig-location-${Date.now()}-1`,
        name: 'Art Gallery',
        platform: 'instagram',
        type: 'venue',
        location: {
          lat: center.lat - 0.01,
          lng: center.lng + 0.02,
          address: '456 Oak Ave',
          city: 'City',
          state: 'State',
          country: 'US'
        },
        description: 'Trendy art gallery',
        rating: 4.7,
        checkInCount: 567,
        tags: ['art', 'gallery', 'culture'],
        metadata: {
          instagramLocationId: 'ig_loc_789',
          url: 'https://instagram.com/explore/locations/789'
        }
      }
    ];
  }

  /**
   * Fetch Snapchat places
   */
  private async fetchSnapchatPlaces(
    center: { lat: number; lng: number },
    filters: SocialLocationFilters
  ): Promise<SocialLocation[]> {
    // In production, this would use Snapchat Places API
    // Note: Snapchat Places API is limited
    
    // Mock implementation
    return [
      {
        id: `snap-place-${Date.now()}-1`,
        name: 'Music Venue',
        platform: 'snapchat',
        type: 'venue',
        location: {
          lat: center.lat + 0.02,
          lng: center.lng - 0.01,
          address: '789 Pine St',
          city: 'City',
          state: 'State',
          country: 'US'
        },
        description: 'Live music venue',
        rating: 4.3,
        checkInCount: 123,
        tags: ['music', 'live', 'entertainment'],
        metadata: {
          snapchatVenueId: 'snap_venue_456'
        }
      }
    ];
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  private calculateDistance(
    from: { lat: number; lng: number },
    to: { lat: number; lng: number }
  ): number {
    const R = 3959; // Earth radius in miles
    const dLat = this.toRad(to.lat - from.lat);
    const dLon = this.toRad(to.lng - from.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(from.lat)) *
        Math.cos(this.toRad(to.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Connect platform (called when OAuth connects)
   */
  public setPlatformConnected(platform: 'facebook' | 'instagram' | 'snapchat', connected: boolean): void {
    switch (platform) {
      case 'facebook':
        this.facebookConnected = connected;
        break;
      case 'instagram':
        this.instagramConnected = connected;
        break;
      case 'snapchat':
        this.snapchatConnected = connected;
        break;
    }
  }
}

export default SocialLocationService;
































