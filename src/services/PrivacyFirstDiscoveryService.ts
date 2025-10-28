/**
 * Privacy-First Discovery Service
 * No data sharing by default, user choice for API calls
 * Clear privacy warnings and risk education
 */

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
  type: 'event' | 'business' | 'space' | 'general';
  description: string;
  source: 'static' | 'api';
  privacyLevel: 'incognito' | 'vicinity' | 'exact';
}

class PrivacyFirstDiscoveryService {
  private static instance: PrivacyFirstDiscoveryService;
  private currentPrivacyLevel: PrivacyLevel['id'] = 'incognito';
  private userConsent: boolean = false;
  private consentTimestamp: number | null = null;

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

    // This would make API calls with general location data
    // For now, return mock data to show the concept
    return [
      {
        id: 'vicinity-1',
        name: 'Local Events Within 5 Miles',
        type: 'event',
        description: 'Events happening in your vicinity (location shared with external APIs)',
        source: 'api',
        privacyLevel: 'vicinity'
      },
      {
        id: 'vicinity-2',
        name: 'Nearby Coffee Shops',
        type: 'business',
        description: 'Coffee shops in your area (location shared with external APIs)',
        source: 'api',
        privacyLevel: 'vicinity'
      },
      {
        id: 'vicinity-3',
        name: 'Dating Events Nearby',
        type: 'event',
        description: 'Dating and social events in your vicinity',
        source: 'api',
        privacyLevel: 'vicinity'
      }
    ];
  }

  /**
   * Get exact location data (with user consent and API calls)
   */
  private async getExactLocationData(): Promise<DiscoveryData[]> {
    if (!this.userConsent) {
      return this.getIncognitoData();
    }

    // This would make API calls with exact location data
    // For now, return mock data to show the concept
    return [
      {
        id: 'exact-1',
        name: 'Turn-by-Turn Navigation',
        type: 'general',
        description: 'Real-time navigation (exact location shared with external APIs)',
        source: 'api',
        privacyLevel: 'exact'
      },
      {
        id: 'exact-2',
        name: 'Real-Time Traffic',
        type: 'general',
        description: 'Live traffic updates (exact location shared with external APIs)',
        source: 'api',
        privacyLevel: 'exact'
      },
      {
        id: 'exact-3',
        name: 'Emergency Services',
        type: 'general',
        description: 'Emergency location sharing (exact location shared with external APIs)',
        source: 'api',
        privacyLevel: 'exact'
      }
    ];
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
