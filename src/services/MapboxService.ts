/**
 * Mapbox Service - 3D globe maps, population data, geocoding
 */

import { getMapConfig } from '../config/MapConfig';

export interface MapboxStyle {
  id: string;
  name: string;
  url: string;
}

export interface MapboxPopulationData {
  location: { lat: number; lng: number };
  population?: number;
  density?: number;
  country?: string;
  city?: string;
}

export interface MapboxGeocodeResult {
  placeName: string;
  center: { lat: number; lng: number };
  country?: string;
  context?: Array<{
    id: string;
    text: string;
  }>;
}

class MapboxService {
  private static instance: MapboxService;
  private accessToken?: string;

  private constructor() {
    const config = getMapConfig();
    this.accessToken = config.mapbox.accessToken;
  }

  public static getInstance(): MapboxService {
    if (!MapboxService.instance) {
      MapboxService.instance = new MapboxService();
    }
    return MapboxService.instance;
  }

  /**
   * Set access token
   */
  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Get 3D globe map URL
   */
  public getGlobeUrl(): string {
    if (!this.accessToken) {
      console.warn('Mapbox token not configured');
      return '';
    }
    return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/0,0,1.5,0,0/800x400@2x?access_token=${this.accessToken}`;
  }

  /**
   * Get Mapbox GL JS embed for 3D globe
   */
  public getGlobeEmbed(lat: number = 0, lng: number = 0, zoom: number = 2): string {
    if (!this.accessToken) return '';

    // This would return the HTML for Mapbox GL JS embed
    // For implementation, you'd use @mapbox/mapbox-gl-js
    return `
      <div id='map'></div>
      <script>
        mapboxgl.accessToken = '${this.accessToken}';
        const map = new mapboxgl.Map({
          container: 'map',
          style: 'mapbox://styles/mapbox/satellite-streets-v12',
          center: [${lng}, ${lat}],
          zoom: ${zoom},
          pitch: 60,
          bearing: 0
        });
      </script>
    `;
  }

  /**
   * Geocode address to coordinates
   */
  public async geocode(query: string): Promise<MapboxGeocodeResult[]> {
    if (!this.accessToken) {
      throw new Error('Mapbox access token not configured');
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${this.accessToken}`
      );

      if (!response.ok) {
        throw new Error(`Mapbox geocode error: ${response.status}`);
      }

      const data = await response.json();

      return data.features.map((feature: any) => ({
        placeName: feature.place_name,
        center: {
          lng: feature.center[0],
          lat: feature.center[1]
        },
        country: feature.context?.find((ctx: any) => ctx.id.startsWith('country'))?.text,
        context: feature.context.map((ctx: any) => ({
          id: ctx.id,
          text: ctx.text
        }))
      }));
    } catch (error) {
      console.error('Error geocoding with Mapbox:', error);
      return [];
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  public async reverseGeocode(lat: number, lng: number): Promise<string> {
    if (!this.accessToken) {
      throw new Error('Mapbox access token not configured');
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${this.accessToken}`
      );

      if (!response.ok) {
        throw new Error(`Mapbox reverse geocode error: ${response.status}`);
      }

      const data = await response.json();

      if (data.features && data.features.length > 0) {
        return data.features[0].place_name;
      }

      return `${lat}, ${lng}`;
    } catch (error) {
      console.error('Error reverse geocoding with Mapbox:', error);
      return `${lat}, ${lng}`;
    }
  }

  /**
   * Get available map styles
   */
  public getAvailableStyles(): MapboxStyle[] {
    return [
      { id: 'satellite-streets', name: 'Satellite with Streets', url: 'mapbox://styles/mapbox/satellite-streets-v12' },
      { id: 'satellite', name: 'Satellite', url: 'mapbox://styles/mapbox/satellite-v9' },
      { id: 'streets', name: 'Streets', url: 'mapbox://styles/mapbox/streets-v12' },
      { id: 'outdoors', name: 'Outdoors', url: 'mapbox://styles/mapbox/outdoors-v12' },
      { id: 'light', name: 'Light', url: 'mapbox://styles/mapbox/light-v11' },
      { id: 'dark', name: 'Dark', url: 'mapbox://styles/mapbox/dark-v11' },
      { id: 'navigation-day', name: 'Navigation Day', url: 'mapbox://styles/mapbox/navigation-day-v1' },
      { id: 'navigation-night', name: 'Navigation Night', url: 'mapbox://styles/mapbox/navigation-night-v1' }
    ];
  }

  /**
   * Check if Mapbox is configured
   */
  public isConfigured(): boolean {
    return !!this.accessToken;
  }
}

export default MapboxService;

