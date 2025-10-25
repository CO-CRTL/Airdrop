/**
 * Map Configuration - Environment variables and API keys for map services
 */

export interface MapConfig {
  nasa: {
    apiKey: string;
    baseUrl: string;
    rateLimit: number;
  };
  mapbox: {
    accessToken: string;
    baseUrl: string;
  };
  google: {
    mapsApiKey: string;
    placesApiKey: string;
  };
  foursquare: {
    clientId: string;
    clientSecret: string;
  };
  yelp: {
    apiKey: string;
    baseUrl: string;
  };
}

export const getMapConfig = (): MapConfig => {
  return {
    nasa: {
      apiKey: process.env.NASA_API_KEY || '',
      baseUrl: 'https://api.nasa.gov',
      rateLimit: 1000 // requests per hour
    },
    mapbox: {
      accessToken: process.env.MAPBOX_ACCESS_TOKEN || '',
      baseUrl: 'https://api.mapbox.com'
    },
    google: {
      mapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
      placesApiKey: process.env.GOOGLE_PLACES_API_KEY || ''
    },
    foursquare: {
      clientId: process.env.FOURSQUARE_CLIENT_ID || '',
      clientSecret: process.env.FOURSQUARE_CLIENT_SECRET || ''
    },
    yelp: {
      apiKey: process.env.YELP_API_KEY || '',
      baseUrl: 'https://api.yelp.com/v3'
    }
  };
};

export const getRequiredEnvVars = (): string[] => {
  const config = getMapConfig();
  const required: string[] = [];

  if (!config.nasa.apiKey) {
    required.push('NASA_API_KEY');
  }

  return required;
};

export const getOptionalEnvVars = (): string[] => {
  return [
    'MAPBOX_ACCESS_TOKEN',
    'GOOGLE_MAPS_API_KEY',
    'GOOGLE_PLACES_API_KEY',
    'FOURSQUARE_CLIENT_ID',
    'FOURSQUARE_CLIENT_SECRET',
    'YELP_API_KEY'
  ];
};

export const getEnvVarInstructions = (): { [key: string]: string } => {
  return {
    NASA_API_KEY: 'Get free API key from https://api.nasa.gov/',
    MAPBOX_ACCESS_TOKEN: 'Get access token from https://account.mapbox.com/access-tokens/',
    GOOGLE_MAPS_API_KEY: 'Get API key from https://console.cloud.google.com/apis/credentials',
    GOOGLE_PLACES_API_KEY: 'Get API key from https://console.cloud.google.com/apis/credentials',
    FOURSQUARE_CLIENT_ID: 'Get client ID from https://foursquare.com/developers/apps',
    FOURSQUARE_CLIENT_SECRET: 'Get client secret from https://foursquare.com/developers/apps',
    YELP_API_KEY: 'Get API key from https://www.yelp.com/developers/documentation/v3/authentication'
  };
};
