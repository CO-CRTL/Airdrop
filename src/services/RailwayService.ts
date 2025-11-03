/**
 * Railway Service
 * Integrates with map providers to help with train/railway transportation
 */

import MapProviderService from './MapProviderService';

export interface RailwayRoute {
  from: { name: string; coordinates: { lat: number; lng: number } };
  to: { name: string; coordinates: { lat: number; lng: number } };
  provider: string; // National Rail, LNER, GWR, etc.
  duration?: number; // minutes
  price?: number;
  currency?: string;
  bookingUrl?: string;
}

export interface RailwayOperator {
  id: string;
  name: string;
  country: string;
  region?: string;
  apiUrl?: string;
  bookingUrl?: string;
  supported: boolean;
}

class RailwayService {
  private static instance: RailwayService;
  private mapProviderService: MapProviderService;

  private readonly OPERATORS: RailwayOperator[] = [
    // UK & European Aggregators
    { id: 'trainline', name: 'Trainline', country: 'Multi', region: 'UK & Europe', bookingUrl: 'https://www.thetrainline.com/', supported: true },
    { id: 'omio', name: 'Omio', country: 'Multi', region: 'Europe & US', bookingUrl: 'https://www.omio.com/', supported: true },
    
    // UK Operators
    { id: 'national_rail', name: 'National Rail', country: 'UK', bookingUrl: 'https://www.nationalrail.co.uk/', supported: true },
    { id: 'lner', name: 'LNER', country: 'UK', region: 'East Coast', bookingUrl: 'https://www.lner.co.uk/', supported: true },
    { id: 'gwr', name: 'Great Western Railway', country: 'UK', region: 'West', bookingUrl: 'https://www.gwr.com/', supported: true },
    { id: 'scotrail', name: 'ScotRail', country: 'UK', region: 'Scotland', bookingUrl: 'https://www.scotrail.co.uk/', supported: true },
    { id: 'northern', name: 'Northern', country: 'UK', region: 'North', bookingUrl: 'https://www.northernrailway.co.uk/', supported: true },
    { id: 'transpennine', name: 'TransPennine Express', country: 'UK', region: 'North', bookingUrl: 'https://www.tpexpress.co.uk/', supported: true },
    { id: 'eurostar', name: 'Eurostar', country: 'UK', region: 'International', bookingUrl: 'https://www.eurostar.com/', supported: true },
    { id: 'london_underground', name: 'London Underground', country: 'UK', region: 'London', bookingUrl: 'https://tfl.gov.uk/', supported: true },
    
    // US Operators
    { id: 'amtrak', name: 'Amtrak', country: 'US', bookingUrl: 'https://www.amtrak.com/', supported: true },
    
    // European Operators
    { id: 'sncf', name: 'SNCF', country: 'France', bookingUrl: 'https://www.sncf-connect.com/', supported: true },
    { id: 'db', name: 'Deutsche Bahn', country: 'Germany', bookingUrl: 'https://www.bahn.de/', supported: true },
    { id: 'trenitalia', name: 'Trenitalia', country: 'Italy', bookingUrl: 'https://www.trenitalia.com/', supported: true },
    { id: 'renfe', name: 'Renfe', country: 'Spain', bookingUrl: 'https://www.renfe.com/', supported: true },
    { id: 'ns', name: 'NS (Nederlandse Spoorwegen)', country: 'Netherlands', bookingUrl: 'https://www.ns.nl/', supported: true },
    { id: 'sj', name: 'SJ', country: 'Sweden', bookingUrl: 'https://www.sj.se/', supported: true },
    { id: 'sbb', name: 'SBB', country: 'Switzerland', bookingUrl: 'https://www.sbb.ch/', supported: true },
    { id: 'oebb', name: 'ÖBB', country: 'Austria', bookingUrl: 'https://www.oebb.at/', supported: true },
    
    // Asian Operators
    { id: 'jr', name: 'JR Group', country: 'Japan', bookingUrl: 'https://www.jrpass.com/', supported: true },
    { id: 'china_railway', name: 'China Railway', country: 'China', bookingUrl: 'https://www.12306.cn/', supported: true },
  ];

  private constructor() {
    this.mapProviderService = MapProviderService.getInstance();
  }

  static getInstance(): RailwayService {
    if (!RailwayService.instance) {
      RailwayService.instance = new RailwayService();
    }
    return RailwayService.instance;
  }

  /**
   * Get railway operators for a country/region
   */
  getOperators(country?: string, region?: string): RailwayOperator[] {
    if (!country && !region) {
      return this.OPERATORS;
    }

    return this.OPERATORS.filter(op => {
      if (country && op.country !== country) return false;
      if (region && op.region !== region) return false;
      return true;
    });
  }

  /**
   * Get route using map providers for station location
   */
  async getRoute(
    fromStation: string,
    toStation: string,
    country: string = 'UK'
  ): Promise<RailwayRoute | null> {
    try {
      // Use map provider to find station coordinates
      const fromCoords = await this.findStationCoordinates(fromStation, country);
      const toCoords = await this.findStationCoordinates(toStation, country);

      if (!fromCoords || !toCoords) {
        throw new Error('Could not find station coordinates');
      }

      // Get operator for the country
      const operators = this.getOperators(country);
      const operator = operators[0]; // Use primary operator for country

      // Get navigation URL from map provider (transit mode)
      const transitUrl = this.mapProviderService.getNavigationUrl('google', {
        lat: toCoords.lat,
        lng: toCoords.lng,
      });

      return {
        from: {
          name: fromStation,
          coordinates: fromCoords,
        },
        to: {
          name: toStation,
          coordinates: toCoords,
        },
        provider: operator?.name || 'National Rail',
        bookingUrl: operator?.bookingUrl || 'https://www.nationalrail.co.uk/',
      };
    } catch (error) {
      console.error('Error getting railway route:', error);
      return null;
    }
  }

  /**
   * Find station coordinates using map provider
   */
  private async findStationCoordinates(stationName: string, country: string): Promise<{ lat: number; lng: number } | null> {
    try {
      // Use map provider's geocoding to find station
      // This is a simplified version - in production, use proper geocoding API
      const searchQuery = `${stationName} station ${country}`;
      
      // Use Google Maps Geocoding API (or Mapbox, etc.)
      // For now, return null and let map provider handle it
      return null;
    } catch (error) {
      console.error('Error finding station coordinates:', error);
      return null;
    }
  }

  /**
   * Get booking URL for operator
   */
  getBookingUrl(operatorId: string, from: string, to: string, date?: string): string {
    const operator = this.OPERATORS.find(op => op.id === operatorId);
    if (!operator || !operator.bookingUrl) {
      return 'https://www.nationalrail.co.uk/';
    }

    // Most operators have search URLs
    const baseUrl = operator.bookingUrl;
    const params = new URLSearchParams({
      from: from,
      to: to,
      ...(date && { date: date }),
    });

    return `${baseUrl}?${params.toString()}`;
  }
}

export default RailwayService.getInstance();

