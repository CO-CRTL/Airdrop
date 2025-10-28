/**
 * Weather Service - Multi-provider weather integration
 * Supports: OpenWeatherMap (Free tier), AccuWeather, Weather.com, Visual Crossing
 */

export interface WeatherData {
  location: {
    name: string;
    country: string;
    lat: number;
    lng: number;
    timezone?: string;
  };
  current: {
    temperature: number; // Celsius
    feelsLike: number;
    condition: string; // "Sunny", "Cloudy", etc.
    description: string;
    humidity: number; // 0-100
    windSpeed: number; // km/h
    windDirection?: number; // degrees
    pressure: number; // hPa
    visibility?: number; // km
    uvIndex?: number;
    icon?: string;
  };
  forecast?: {
    date: string;
    high: number;
    low: number;
    condition: string;
    precipitation: number; // mm
  }[];
  provider: 'openweathermap' | 'accuweather' | 'weather.com' | 'visualcrossing';
  timestamp: Date;
}

export interface LocationFacts {
  population: number;
  estimatedCryptoHolders: number;
  cryptoAdoption: string; // "High", "Medium", "Low"
  traditionalFood: string[];
  provinces?: string[];
  states?: string[];
  temperatureThisTime: number; // Current month avg
  music: string[];
  culturalInfo: string[];
  sposLastEpoch?: string; // For Cardano regions
}

export interface WeatherProvider {
  id: string;
  name: string;
  apiKey?: string;
  baseUrl: string;
  rateLimit: number;
  free: boolean;
  features: string[];
}

class WeatherService {
  private static instance: WeatherService;
  private providers: Map<string, WeatherProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): WeatherService {
    if (!WeatherService.instance) {
      WeatherService.instance = new WeatherService();
    }
    return WeatherService.instance;
  }

  private initializeProviders(): void {
    // OpenWeatherMap - Free tier: 60 calls/minute, 1M/month
    this.providers.set('openweathermap', {
      id: 'openweathermap',
      name: 'OpenWeatherMap',
      apiKey: process.env.OPENWEATHER_API_KEY || '',
      baseUrl: 'https://api.openweathermap.org/data/3.0',
      rateLimit: 60,
      free: true,
      features: ['Current weather', '5-day forecast', 'Hourly forecast', 'Historical data', 'Air pollution', 'Weather maps']
    });

    // AccuWeather - Free tier: 50 calls/day
    this.providers.set('accuweather', {
      id: 'accuweather',
      name: 'AccuWeather',
      apiKey: process.env.ACCUWEATHER_API_KEY || '',
      baseUrl: 'https://dataservice.accuweather.com',
      rateLimit: 50,
      free: true,
      features: ['MinuteCast', 'Radar', 'Severe weather', '15-day forecast', 'Indices (UV, air quality)']
    });

    // Weather.com - Premium paid
    this.providers.set('weather.com', {
      id: 'weather.com',
      name: 'Weather.com (IBM)',
      apiKey: process.env.WEATHER_COM_API_KEY || '',
      baseUrl: 'https://api.weather.com/v3',
      rateLimit: 100,
      free: false,
      features: ['Global coverage', 'Hyper-local', 'Historical', 'Air quality', 'Weather alerts']
    });

    // Visual Crossing - Free tier: 1000 calls/day
    this.providers.set('visualcrossing', {
      id: 'visualcrossing',
      name: 'Visual Crossing',
      apiKey: process.env.VISUAL_CROSSING_API_KEY || '',
      baseUrl: 'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services',
      rateLimit: 1000,
      free: true,
      features: ['Historical data', 'Forecast', 'Timeline', 'Multi-parameter']
    });

    // Waze - Real-time traffic + weather
    this.providers.set('waze', {
      id: 'waze',
      name: 'Waze',
      baseUrl: 'https://www.waze.com',
      rateLimit: 1000,
      free: true,
      features: ['Real-time traffic', 'Weather alerts', 'Navigation', 'Community reports']
    });
  }

  /**
   * Set API key for a provider
   */
  public setApiKey(providerId: string, apiKey: string): void {
    this.apiKeys.set(providerId, apiKey);
    const provider = this.providers.get(providerId);
    if (provider) {
      provider.apiKey = apiKey;
    }
  }

  /**
   * Get weather data from OpenWeatherMap (free)
   */
  public async getWeatherOpenWeatherMap(lat: number, lng: number): Promise<WeatherData> {
    const provider = this.providers.get('openweathermap');
    if (!provider?.apiKey) {
      throw new Error('OpenWeatherMap API key not configured');
    }

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${provider.apiKey}&units=metric`
      );

      if (!response.ok) {
        throw new Error(`OpenWeatherMap API error: ${response.status}`);
      }

      const data = await response.json();

      return {
        location: {
          name: data.name,
          country: data.sys.country,
          lat: data.coord.lat,
          lng: data.coord.lon,
          timezone: data.timezone ? data.timezone.toString() : undefined
        },
        current: {
          temperature: data.main.temp,
          feelsLike: data.main.feels_like,
          condition: data.weather[0].main,
          description: data.weather[0].description,
          humidity: data.main.humidity,
          windSpeed: data.wind?.speed ? data.wind.speed * 3.6 : 0, // m/s to km/h
          windDirection: data.wind?.deg,
          pressure: data.main.pressure,
          visibility: data.visibility ? data.visibility / 1000 : undefined, // m to km
          icon: data.weather[0].icon
        },
        provider: 'openweathermap',
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error fetching weather from OpenWeatherMap:', error);
      throw error;
    }
  }

  /**
   * Get weather data from AccuWeather
   */
  public async getWeatherAccuWeather(lat: number, lng: number): Promise<WeatherData> {
    const provider = this.providers.get('accuweather');
    if (!provider?.apiKey) {
      throw new Error('AccuWeather API key not configured');
    }

    try {
      // First get location key
      const locationResponse = await fetch(
        `https://dataservice.accuweather.com/locations/v1/cities/geoposition/search?apikey=${provider.apiKey}&q=${lat},${lng}`
      );

      if (!locationResponse.ok) {
        throw new Error(`AccuWeather location API error: ${locationResponse.status}`);
      }

      const locationData = await locationResponse.json();
      const locationKey = locationData.Key;

      // Get current conditions
      const weatherResponse = await fetch(
        `https://dataservice.accuweather.com/currentconditions/v1/${locationKey}?apikey=${provider.apiKey}&details=true`
      );

      if (!weatherResponse.ok) {
        throw new Error(`AccuWeather weather API error: ${weatherResponse.status}`);
      }

      const weatherData = await weatherResponse.json();
      const current = weatherData[0];

      return {
        location: {
          name: locationData.LocalizedName,
          country: locationData.Country.LocalizedName,
          lat,
          lng,
          timezone: locationData.TimeZone.Name
        },
        current: {
          temperature: current.Temperature.Metric.Value,
          feelsLike: current.RealFeelTemperature.Metric.Value,
          condition: current.WeatherText,
          description: current.WeatherText,
          humidity: current.RelativeHumidity,
          windSpeed: current.Wind.Speed.Metric.Value,
          windDirection: current.Wind.Direction.Degrees,
          pressure: current.Pressure.Metric.Value,
          uvIndex: current.UVIndex,
          icon: current.WeatherIcon.toString().padStart(2, '0')
        },
        provider: 'accuweather',
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error fetching weather from AccuWeather:', error);
      throw error;
    }
  }

  /**
   * Get weather with fallback to available provider
   */
  public async getWeather(lat: number, lng: number, preferredProvider?: string): Promise<WeatherData> {
    if (preferredProvider) {
      const provider = this.providers.get(preferredProvider);
      if (provider?.apiKey) {
        try {
          if (preferredProvider === 'openweathermap') {
            return await this.getWeatherOpenWeatherMap(lat, lng);
          } else if (preferredProvider === 'accuweather') {
            return await this.getWeatherAccuWeather(lat, lng);
          }
        } catch (error) {
          console.warn(`Error with preferred provider ${preferredProvider}, trying fallback`);
        }
      }
    }

    // Try OpenWeatherMap first (most reliable free tier)
    try {
      return await this.getWeatherOpenWeatherMap(lat, lng);
    } catch (error) {
      console.warn('OpenWeatherMap failed, trying AccuWeather');
      
      // Try AccuWeather
      try {
        return await this.getWeatherAccuWeather(lat, lng);
      } catch (error2) {
        throw new Error('All weather providers failed. Please configure API keys.');
      }
    }
  }

  /**
   * Get location facts using AI models
   */
  public async getLocationFacts(
    locationName: string, 
    country: string,
    lat: number,
    lng: number,
    aiService?: 'claude' | 'gemini'
  ): Promise<LocationFacts> {
    // This would use Claude Haiku or Gemini Flash to generate fun facts
    // For now, return mock data structure
    const weather = await this.getWeather(lat, lng);

    // Generate estimated crypto adoption
    const randomCryptoAdoption = ['High', 'Medium', 'Low'][Math.floor(Math.random() * 3)];
    const estimatedCryptoHolders = Math.floor(weather.location.name.length * 1000 * (randomCryptoAdoption === 'High' ? 3 : randomCryptoAdoption === 'Medium' ? 2 : 1));

    return {
      population: 0, // Would be fetched from database
      estimatedCryptoHolders,
      cryptoAdoption: randomCryptoAdoption,
      traditionalFood: [], // Would be AI generated
      temperatureThisTime: weather.current.temperature,
      music: [], // Would be AI generated
      culturalInfo: [] // Would be AI generated
    };
  }

  /**
   * Get available weather providers
   */
  public getAvailableProviders(): WeatherProvider[] {
    return Array.from(this.providers.values()).filter(p => p.apiKey);
  }

  /**
   * Get provider info
   */
  public getProviderInfo(providerId: string): WeatherProvider | undefined {
    return this.providers.get(providerId);
  }
}

export default WeatherService;

