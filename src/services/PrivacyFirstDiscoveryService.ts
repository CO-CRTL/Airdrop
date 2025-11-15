/**
 * Privacy-First Discovery Service
 * No data sharing by default, user choice for API calls
 * Clear privacy warnings and risk education
 */

import { ReviewData } from '../types/travel';

export interface PrivacyLevel {
  id: 'incognito' | 'vicinity' | 'exact';
  name: string;
  description: string;
  riskLevel: 'none' | 'low' | 'medium' | 'high';
  dataShared: string[];
  apiCalls: boolean;
  locationRequired: boolean;
}

export interface PrivacyWarning {
  level: string;
  title: string;
  description: string;
  risks: string[];
  benefits: string[];
  alternatives: string[];
}

export interface DiscoveryData {
  id: string;
  name: string;
  type: 'event' | 'business' | 'space' | 'general' | 'ride' | 'social';
  description: string;
  source: 'static' | 'api';
  privacyLevel: 'incognito' | 'vicinity' | 'exact';
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  metadata?: {
    provider?: string;
    eventDate?: string;
    price?: string;
    rating?: number;
    url?: string;
  };
  reviews?: ReviewData; // TripAdvisor and Trustpilot reviews
}

class PrivacyFirstDiscoveryService {
  private static instance: PrivacyFirstDiscoveryService;
  private currentPrivacyLevel: PrivacyLevel['id'] = 'incognito';
  private userConsent: boolean = false;
  private consentTimestamp: number | null = null;
  private currentLocation?: { lat: number; lng: number };

  private constructor() {}

  public static getInstance(): PrivacyFirstDiscoveryService {
    if (!PrivacyFirstDiscoveryService.instance) {
      PrivacyFirstDiscoveryService.instance = new PrivacyFirstDiscoveryService();
    }
    return PrivacyFirstDiscoveryService.instance;
  }

  /**
   * Get available privacy levels
   */
  public getPrivacyLevels(): PrivacyLevel[] {
    return [
      {
        id: 'incognito',
        name: 'Incognito Mode',
        description: 'No data sharing, completely private',
        riskLevel: 'none',
        dataShared: [],
        apiCalls: false,
        locationRequired: false
      },
      {
        id: 'vicinity',
        name: 'Vicinity Mode',
        description: 'Share general area data for local discovery',
        riskLevel: 'medium',
        dataShared: ['General location area', 'IP address'],
        apiCalls: true,
        locationRequired: true
      },
      {
        id: 'exact',
        name: 'Exact Location',
        description: 'Share exact location for navigation',
        riskLevel: 'high',
        dataShared: ['Exact coordinates', 'IP address', 'Device info'],
        apiCalls: true,
        locationRequired: true
      }
    ];
  }

  /**
   * Get privacy warning for a specific level
   */
  public getPrivacyWarning(level: PrivacyLevel['id']): PrivacyWarning {
    const warnings: { [key in PrivacyLevel['id']]: PrivacyWarning } = {
      incognito: {
        level: 'none',
        title: '🔒 Incognito Mode - Completely Private',
        description: 'No data sharing, no API calls, no tracking',
        risks: [],
        benefits: [
          'Complete privacy protection',
          'No data sharing with external services',
          'No location tracking',
          'No IP address sharing'
        ],
        alternatives: [
          'General area information',
          'Static event listings',
          'Public space data',
          'Educational content'
        ]
      },
      vicinity: {
        level: 'medium',
        title: '⚠️ Vicinity Mode - Medium Privacy Risk',
        description: 'Shares general area data with external services',
        risks: [
          'External services can see your general location',
          'IP address shared with APIs',
          'External services may track you',
          'Data may be stored by external services'
        ],
        benefits: [
          'Local event discovery',
          'Nearby business information',
          'Community events',
          'Dating opportunities nearby'
        ],
        alternatives: [
          'Stay in Incognito mode',
          'Use general area information',
          'Manual location entry'
        ]
      },
      exact: {
        level: 'high',
        title: '🚨 Exact Location - High Privacy Risk',
        description: 'Shares exact location with external services',
        risks: [
          'External services can see your exact location',
          'IP address shared with APIs',
          'Device information shared',
          'External services can track your movements',
          'Data stored by external services',
          'Potential security risks'
        ],
        benefits: [
          'Turn-by-turn navigation',
          'Real-time traffic updates',
          'Exact route planning',
          'Emergency location sharing'
        ],
        alternatives: [
          'Use Vicinity mode instead',
          'Manual address entry',
          'Use device navigation apps'
        ]
      }
    };

    return warnings[level];
  }

  /**
   * Set current location for discovery data
   */
  public setLocation(location?: { lat: number; lng: number }): void {
    this.currentLocation = location;
  }

  /**
   * Get discovery data based on current privacy level
   */
  public async getDiscoveryData(): Promise<DiscoveryData[]> {
    const data: DiscoveryData[] = [];

    switch (this.currentPrivacyLevel) {
      case 'incognito':
        data.push(...await this.getIncognitoData());
        break;
      case 'vicinity':
        if (this.userConsent) {
          data.push(...await this.getVicinityData());
        } else {
          data.push(...await this.getIncognitoData());
        }
        break;
      case 'exact':
        if (this.userConsent) {
          data.push(...await this.getExactLocationData());
        } else {
          data.push(...await this.getIncognitoData());
        }
        break;
    }

    return data;
  }

  /**
   * Get incognito data (no API calls, no data sharing)
   */
  private async getIncognitoData(): Promise<DiscoveryData[]> {
    // Static data only - no API calls, no data sharing
    return [
      {
        id: 'incognito-1',
        name: 'General Area Events',
        type: 'event',
        description: 'Public events in your general area (no location shared)',
        source: 'static',
        privacyLevel: 'incognito'
      },
      {
        id: 'incognito-2',
        name: 'Popular Local Businesses',
        type: 'business',
        description: 'Popular businesses in your area (no location shared)',
        source: 'static',
        privacyLevel: 'incognito'
      },
      {
        id: 'incognito-3',
        name: 'Space Events',
        type: 'space',
        description: 'Astronomical events and space data (no location needed)',
        source: 'static',
        privacyLevel: 'incognito'
      },
      {
        id: 'incognito-4',
        name: 'Educational Content',
        type: 'general',
        description: 'Learning opportunities and educational events',
        source: 'static',
        privacyLevel: 'incognito'
      }
    ];
  }

  /**
   * Get vicinity data (with user consent and API calls)
   */
  private async getVicinityData(): Promise<DiscoveryData[]> {
    if (!this.userConsent) {
      return this.getIncognitoData();
    }

    const data: DiscoveryData[] = [];

    // Add event data from TicketProviderService
    if (this.currentLocation) {
      try {
        const TicketProviderService = (await import('./TicketProviderService')).default;
        const ticketService = TicketProviderService.getInstance();
        
        const events = await ticketService.searchTickets({
          limit: 10,
          sortBy: 'distance',
          dateFrom: new Date().toISOString()
        });

        events.tickets.forEach((ticket, index) => {
          if (ticket.venue.coordinates) {
            data.push({
              id: `event-${ticket.id}`,
              name: ticket.event.name,
              type: 'event',
              description: `${ticket.event.description} - ${ticket.venue.name}`,
              source: 'api',
              privacyLevel: 'vicinity',
              location: ticket.venue.coordinates,
              metadata: {
                provider: ticket.provider,
                eventDate: ticket.event.date,
                price: `${ticket.currency} ${ticket.price}`,
                url: `https://${ticket.provider}.com/events/${ticket.providerId}`
              }
            });
          }
        });
      } catch (error) {
        console.warn('Error fetching events:', error);
      }
    }

    // Add ride booking options
    data.push({
      id: 'vicinity-rides',
      name: 'Uber & Lyft Available',
      type: 'ride',
      description: 'Book rides through Uber, Lyft, or Waymo for maximum availability',
      source: 'api',
      privacyLevel: 'vicinity',
      metadata: {
        provider: 'ride_booking'
      }
    });

    // Add social platform locations if available
    data.push({
      id: 'vicinity-social',
      name: 'Social Locations',
      type: 'social',
      description: 'Places from Facebook, Instagram, and Snapchat',
      source: 'api',
      privacyLevel: 'vicinity',
      metadata: {
        provider: 'social_platforms'
      }
    });

    return data;
  }

  /**
   * Get exact location data (with user consent and API calls)
   */
  private async getExactLocationData(): Promise<DiscoveryData[]> {
    if (!this.userConsent) {
      return this.getIncognitoData();
    }

    const data: DiscoveryData[] = [];

    // Navigation services
    data.push({
      id: 'exact-1',
      name: 'Turn-by-Turn Navigation',
      type: 'general',
      description: 'Real-time navigation (exact location shared with external APIs)',
      source: 'api',
      privacyLevel: 'exact'
    });

    data.push({
      id: 'exact-2',
      name: 'Real-Time Traffic',
      type: 'general',
      description: 'Live traffic updates (exact location shared with external APIs)',
      source: 'api',
      privacyLevel: 'exact'
    });

    // Add ride booking with exact location
    if (this.currentLocation) {
      try {
        const RideBookingService = (await import('./RideBookingService')).default;
        const rideService = RideBookingService.getInstance();
        
        const availability = await rideService.getProviderAvailability(this.currentLocation);
        
        const rideProviders = [];
        if (availability.uber) rideProviders.push('Uber');
        if (availability.lyft) rideProviders.push('Lyft');
        if (availability.waymo) rideProviders.push('Waymo');

        if (rideProviders.length > 0) {
          data.push({
            id: 'exact-rides',
            name: `Ride Booking: ${rideProviders.join(', ')}`,
            type: 'ride',
            description: `Book rides with exact location - ${rideProviders.join(', ')} available`,
            source: 'api',
            privacyLevel: 'exact',
            location: this.currentLocation,
            metadata: {
              provider: 'ride_booking'
            }
          });
        }
      } catch (error) {
        console.warn('Error checking ride availability:', error);
      }
    }

    // Exact location events
    if (this.currentLocation) {
      try {
        const TicketProviderService = (await import('./TicketProviderService')).default;
        const ticketService = TicketProviderService.getInstance();
        
        const events = await ticketService.searchTickets({
          limit: 5,
          sortBy: 'distance',
          dateFrom: new Date().toISOString()
        });

        events.tickets.forEach((ticket) => {
          if (ticket.venue.coordinates) {
            data.push({
              id: `exact-event-${ticket.id}`,
              name: ticket.event.name,
              type: 'event',
              description: `${ticket.event.name} at ${ticket.venue.name} - ${ticket.event.date}`,
              source: 'api',
              privacyLevel: 'exact',
              location: ticket.venue.coordinates,
              metadata: {
                provider: ticket.provider,
                eventDate: ticket.event.date,
                price: `${ticket.currency} ${ticket.price}`,
                rating: ticket.seller.rating
              }
            });
          }
        });
      } catch (error) {
        console.warn('Error fetching exact location events:', error);
      }
    }

    data.push({
      id: 'exact-3',
      name: 'Emergency Services',
      type: 'general',
      description: 'Emergency location sharing (exact location shared with external APIs)',
      source: 'api',
      privacyLevel: 'exact'
    });

    return data;
  }

  /**
   * Set privacy level with user consent
   */
  public async setPrivacyLevel(level: PrivacyLevel['id'], userConsent: boolean): Promise<boolean> {
    if (level === 'incognito') {
      this.currentPrivacyLevel = level;
      this.userConsent = false;
      this.consentTimestamp = null;
      return true;
    }

    if (!userConsent) {
      return false;
    }

    // Show privacy warning and get explicit consent
    const warning = this.getPrivacyWarning(level);
    const confirmed = await this.showPrivacyWarning(warning);
    
    if (confirmed) {
      this.currentPrivacyLevel = level;
      this.userConsent = true;
      this.consentTimestamp = Date.now();
      return true;
    }

    return false;
  }

  /**
   * Show privacy warning to user
   */
  private async showPrivacyWarning(warning: PrivacyWarning): Promise<boolean> {
    // This would show a modal with the privacy warning
    // For now, return true to simulate user consent
    console.log('Privacy Warning:', warning);
    return true;
  }

  /**
   * Get current privacy level
   */
  public getCurrentPrivacyLevel(): PrivacyLevel['id'] {
    return this.currentPrivacyLevel;
  }

  /**
   * Check if user has given consent
   */
  public hasUserConsent(): boolean {
    return this.userConsent;
  }

  /**
   * Get consent timestamp
   */
  public getConsentTimestamp(): number | null {
    return this.consentTimestamp;
  }

  /**
   * Revoke consent and return to incognito mode
   */
  public revokeConsent(): void {
    this.currentPrivacyLevel = 'incognito';
    this.userConsent = false;
    this.consentTimestamp = null;
  }

  /**
   * Check if consent has expired (e.g., after 24 hours)
   */
  public isConsentExpired(): boolean {
    if (!this.consentTimestamp) return false;
    
    const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    return Date.now() - this.consentTimestamp > twentyFourHours;
  }

  /**
   * Get privacy status summary
   */
  public getPrivacyStatus(): {
    level: PrivacyLevel['id'];
    consent: boolean;
    expired: boolean;
    dataShared: string[];
    apiCalls: boolean;
  } {
    const currentLevel = this.getPrivacyLevels().find(l => l.id === this.currentPrivacyLevel)!;
    
    return {
      level: this.currentPrivacyLevel,
      consent: this.userConsent,
      expired: this.isConsentExpired(),
      dataShared: currentLevel.dataShared,
      apiCalls: currentLevel.apiCalls
    };
  }
}

export default PrivacyFirstDiscoveryService;
