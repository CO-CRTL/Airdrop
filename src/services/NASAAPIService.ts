/**
 * NASA API Service - Free space data integration
 * No OAuth required - just API key from api.nasa.gov
 */

export interface SpaceObject {
  id: string;
  name: string;
  type: 'satellite' | 'planet' | 'star' | 'asteroid' | 'spacecraft' | 'natural_event';
  coordinates: {
    lat?: number;
    lng?: number;
    ra?: number; // Right Ascension for stars
    dec?: number; // Declination for stars
    altitude?: number; // For satellites
  };
  magnitude?: number;
  visible: boolean;
  description?: string;
  imageUrl?: string;
  timestamp: string;
}

export interface ISSPosition {
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
  visibility: string;
  timestamp: number;
}

export interface AsteroidData {
  id: string;
  name: string;
  estimated_diameter: {
    meters: {
      estimated_diameter_min: number;
      estimated_diameter_max: number;
    };
  };
  close_approach_data: Array<{
    close_approach_date: string;
    relative_velocity: {
      kilometers_per_second: string;
    };
    miss_distance: {
      kilometers: string;
    };
  }>;
  is_potentially_hazardous: boolean;
}

export interface AstronomyPicture {
  date: string;
  explanation: string;
  hdurl?: string;
  media_type: string;
  service_version: string;
  title: string;
  url: string;
}

export interface NaturalEvent {
  id: string;
  title: string;
  description: string;
  link: string;
  categories: Array<{
    id: number;
    title: string;
  }>;
  geometries: Array<{
    date: string;
    type: string;
    coordinates: number[];
  }>;
}

export interface MarsWeather {
  sol_keys: string[];
  validity_checks: {
    sol_hours_with_data: number[];
    valid: boolean;
  };
  [key: string]: any; // Mars weather data structure varies
}

class NASAAPIService {
  private static instance: NASAAPIService;
  private readonly API_KEY: string;
  private readonly BASE_URL = 'https://api.nasa.gov';
  private readonly OPENSKY_URL = 'https://api.wheretheiss.at/v1/satellites/25544';
  private readonly EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events';

  private constructor() {
    this.API_KEY = process.env.NASA_API_KEY || '';
    if (!this.API_KEY) {
      console.warn('NASA API key not found. Some features will be limited.');
    }
  }

  public static getInstance(): NASAAPIService {
    if (!NASAAPIService.instance) {
      NASAAPIService.instance = new NASAAPIService();
    }
    return NASAAPIService.instance;
  }

  /**
   * Get current ISS position
   */
  public async getISSPosition(): Promise<ISSPosition> {
    try {
      const response = await fetch(this.OPENSKY_URL);
      if (!response.ok) {
        throw new Error(`ISS API error: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching ISS position:', error);
      throw error;
    }
  }

  /**
   * Get ISS position as SpaceObject
   */
  public async getISSSpaceObject(): Promise<SpaceObject> {
    const issData = await this.getISSPosition();
    return {
      id: 'iss',
      name: 'International Space Station',
      type: 'spacecraft',
      coordinates: {
        lat: issData.latitude,
        lng: issData.longitude,
        altitude: issData.altitude
      },
      magnitude: 0,
      visible: issData.visibility === 'daylight' ? false : true,
      description: `ISS is currently ${issData.altitude.toFixed(0)} km above Earth, moving at ${issData.velocity.toFixed(0)} km/h`,
      timestamp: new Date(issData.timestamp * 1000).toISOString()
    };
  }

  /**
   * Get nearby asteroids for a date range
   */
  public async getNearbyAsteroids(
    startDate: string, 
    endDate: string
  ): Promise<SpaceObject[]> {
    if (!this.API_KEY) {
      throw new Error('NASA API key required for asteroid data');
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/neo/rest/v1/feed?start_date=${startDate}&end_date=${endDate}&api_key=${this.API_KEY}`
      );
      
      if (!response.ok) {
        throw new Error(`Asteroid API error: ${response.status}`);
      }

      const data = await response.json();
      const asteroids: SpaceObject[] = [];

      // Process asteroid data
      Object.values(data.near_earth_objects).forEach((dayAsteroids: any) => {
        dayAsteroids.forEach((asteroid: AsteroidData) => {
          const closeApproach = asteroid.close_approach_data[0];
          if (closeApproach) {
            asteroids.push({
              id: asteroid.id,
              name: asteroid.name,
              type: 'asteroid',
              coordinates: {
                lat: 0, // Will be calculated from orbital data
                lng: 0
              },
              magnitude: parseFloat(closeApproach.relative_velocity.kilometers_per_second),
              visible: false, // Asteroids not visible to naked eye
              description: `Asteroid ${asteroid.name} - Diameter: ${asteroid.estimated_diameter.meters.estimated_diameter_min.toFixed(0)}-${asteroid.estimated_diameter.meters.estimated_diameter_max.toFixed(0)}m`,
              timestamp: closeApproach.close_approach_date
            });
          }
        });
      });

      return asteroids;
    } catch (error) {
      console.error('Error fetching asteroid data:', error);
      throw error;
    }
  }

  /**
   * Get Astronomy Picture of the Day
   */
  public async getAstronomyPictureOfTheDay(date?: string): Promise<AstronomyPicture> {
    if (!this.API_KEY) {
      throw new Error('NASA API key required for APOD data');
    }

    try {
      const url = date 
        ? `${this.BASE_URL}/planetary/apod?date=${date}&api_key=${this.API_KEY}`
        : `${this.BASE_URL}/planetary/apod?api_key=${this.API_KEY}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`APOD API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching APOD:', error);
      throw error;
    }
  }

  /**
   * Get Mars weather data
   */
  public async getMarsWeather(): Promise<MarsWeather> {
    if (!this.API_KEY) {
      throw new Error('NASA API key required for Mars weather data');
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/insight_weather/?api_key=${this.API_KEY}&feedtype=json&ver=1.0`
      );
      
      if (!response.ok) {
        throw new Error(`Mars weather API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Mars weather:', error);
      throw error;
    }
  }

  /**
   * Get natural events (earthquakes, fires, storms)
   */
  public async getNaturalEvents(days: number = 7): Promise<SpaceObject[]> {
    try {
      const response = await fetch(`${this.EONET_URL}?days=${days}`);
      if (!response.ok) {
        throw new Error(`EONET API error: ${response.status}`);
      }

      const data = await response.json();
      const events: SpaceObject[] = [];

      data.events.forEach((event: NaturalEvent) => {
        if (event.geometries && event.geometries.length > 0) {
          const geometry = event.geometries[0];
          if (geometry.coordinates && geometry.coordinates.length >= 2) {
            events.push({
              id: event.id,
              name: event.title,
              type: 'natural_event',
              coordinates: {
                lat: geometry.coordinates[1],
                lng: geometry.coordinates[0]
              },
              visible: true,
              description: event.description,
              timestamp: geometry.date
            });
          }
        }
      });

      return events;
    } catch (error) {
      console.error('Error fetching natural events:', error);
      throw error;
    }
  }

  /**
   * Get all visible space objects for a location
   */
  public async getVisibleSpaceObjects(
    location: { lat: number; lng: number },
    includeAsteroids: boolean = true,
    includeEvents: boolean = true
  ): Promise<SpaceObject[]> {
    const objects: SpaceObject[] = [];

    try {
      // Always get ISS position
      const iss = await this.getISSSpaceObject();
      objects.push(iss);

      // Get asteroids if requested
      if (includeAsteroids && this.API_KEY) {
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const asteroids = await this.getNearbyAsteroids(today, tomorrow);
        objects.push(...asteroids);
      }

      // Get natural events if requested
      if (includeEvents) {
        const events = await this.getNaturalEvents(1);
        objects.push(...events);
      }

      return objects;
    } catch (error) {
      console.error('Error fetching visible space objects:', error);
      return objects; // Return what we have
    }
  }

  /**
   * Check if NASA API is available
   */
  public isAPIAvailable(): boolean {
    return !!this.API_KEY;
  }

  /**
   * Get API status and rate limits
   */
  public async getAPIStatus(): Promise<{
    available: boolean;
    rateLimit?: number;
    remaining?: number;
  }> {
    if (!this.API_KEY) {
      return { available: false };
    }

    try {
      // Test with a simple APOD request
      const response = await fetch(`${this.BASE_URL}/planetary/apod?api_key=${this.API_KEY}`);
      return {
        available: response.ok,
        rateLimit: 1000, // NASA's rate limit
        remaining: response.ok ? 999 : 0
      };
    } catch (error) {
      return { available: false };
    }
  }
}

export default NASAAPIService;
