/**
 * MapPulseService - Shows pulses from OAuth data centers, Chains, Nodes (Operators)
 * Creates cool ball of energy visual when all applied
 */

export interface PulseSource {
  id: string;
  type: 'oauth_datacenter' | 'chain' | 'node' | 'operator';
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  status: 'active' | 'inactive' | 'maintenance';
  intensity: number; // 0-1 for pulse intensity
  color: string;
  radius: number; // Pulse radius in km
  oauthProvider?: string; // For OAuth data centers
  chain?: 'cardano' | 'ergo' | 'multi-chain'; // For chains
  nodeId?: string; // For nodes
}

export interface PulseVisualization {
  sources: PulseSource[];
  combinedEnergy?: {
    center: { lat: number; lng: number };
    intensity: number;
    radius: number;
  };
}

class MapPulseService {
  private static instance: MapPulseService;
  private pulseSources: Map<string, PulseSource[]> = new Map();

  public static getInstance(): MapPulseService {
    if (!MapPulseService.instance) {
      MapPulseService.instance = new MapPulseService();
    }
    return MapPulseService.instance;
  }

  /**
   * Get pulses for user's selected OAuth providers
   */
  public async getOAuthDataCenterPulses(
    userId: string,
    oauthProviders: string[]
  ): Promise<PulseSource[]> {
    const pulses: PulseSource[] = [];

    // Get data center locations for each OAuth provider
    // This would integrate with OAuth provider APIs
    oauthProviders.forEach(provider => {
      const dataCenters = this.getProviderDataCenters(provider);
      dataCenters.forEach((dc, index) => {
        pulses.push({
          id: `oauth_${provider}_${index}`,
          type: 'oauth_datacenter',
          name: `${provider} Data Center ${index + 1}`,
          location: dc,
          status: 'active',
          intensity: 0.8,
          color: this.getProviderColor(provider),
          radius: 50, // 50km radius
          oauthProvider: provider,
        });
      });
    });

    return pulses;
  }

  /**
   * Get chain node pulses
   */
  public async getChainPulses(
    chains: ('cardano' | 'ergo')[]
  ): Promise<PulseSource[]> {
    const pulses: PulseSource[] = [];

    chains.forEach(chain => {
      const nodes = this.getChainNodes(chain);
      nodes.forEach((node, index) => {
        pulses.push({
          id: `chain_${chain}_${index}`,
          type: 'chain',
          name: `${chain.toUpperCase()} Node ${index + 1}`,
          location: node,
          status: 'active',
          intensity: 0.7,
          color: chain === 'cardano' ? '#0033AD' : '#FF6B35',
          radius: 30,
          chain,
        });
      });
    });

    return pulses;
  }

  /**
   * Get operator node pulses
   */
  public async getOperatorPulses(
    operators: string[]
  ): Promise<PulseSource[]> {
    const pulses: PulseSource[] = [];

    operators.forEach(operator => {
      const nodes = this.getOperatorNodes(operator);
      nodes.forEach((node, index) => {
        pulses.push({
          id: `operator_${operator}_${index}`,
          type: 'operator',
          name: `${operator} Node ${index + 1}`,
          location: node,
          status: 'active',
          intensity: 0.6,
          color: '#00D4AA',
          radius: 25,
        });
      });
    });

    return pulses;
  }

  /**
   * Combine all pulses into energy visualization
   */
  public combinePulses(pulses: PulseSource[]): PulseVisualization {
    if (pulses.length === 0) {
      return { sources: [] };
    }

    // Calculate center of all pulses
    const avgLat = pulses.reduce((sum, p) => sum + p.location.lat, 0) / pulses.length;
    const avgLng = pulses.reduce((sum, p) => sum + p.location.lng, 0) / pulses.length;

    // Calculate combined intensity
    const avgIntensity = pulses.reduce((sum, p) => sum + p.intensity, 0) / pulses.length;
    const maxRadius = Math.max(...pulses.map(p => p.radius));

    return {
      sources: pulses,
      combinedEnergy: {
        center: { lat: avgLat, lng: avgLng },
        intensity: avgIntensity,
        radius: maxRadius * 1.5, // Expanded radius for combined effect
      },
    };
  }

  /**
   * Get provider data center locations (placeholder)
   */
  private getProviderDataCenters(provider: string): Array<{ lat: number; lng: number }> {
    // Placeholder - would integrate with actual provider APIs
    const locations: { [key: string]: Array<{ lat: number; lng: number }> } = {
      google: [
        { lat: 37.4220, lng: -122.0841 }, // Mountain View
        { lat: 40.7128, lng: -74.0060 }, // New York
        { lat: 52.5200, lng: 13.4050 }, // Berlin
      ],
      microsoft: [
        { lat: 47.6062, lng: -122.3321 }, // Seattle
        { lat: 53.4808, lng: -2.2426 }, // Manchester
      ],
      amazon: [
        { lat: 47.6062, lng: -122.3321 }, // Seattle
        { lat: 38.9072, lng: -77.0369 }, // Virginia
      ],
    };

    return locations[provider] || [{ lat: 0, lng: 0 }];
  }

  /**
   * Get chain node locations (placeholder)
   */
  private getChainNodes(chain: 'cardano' | 'ergo'): Array<{ lat: number; lng: number }> {
    // Placeholder - would get from actual chain data
    if (chain === 'cardano') {
      return [
        { lat: 40.7128, lng: -74.0060 },
        { lat: 51.5074, lng: -0.1278 },
        { lat: 35.6762, lng: 139.6503 },
      ];
    } else {
      return [
        { lat: 37.7749, lng: -122.4194 },
        { lat: 52.5200, lng: 13.4050 },
      ];
    }
  }

  /**
   * Get operator node locations (placeholder)
   */
  private getOperatorNodes(operator: string): Array<{ lat: number; lng: number }> {
    // Placeholder
    return [{ lat: 0, lng: 0 }];
  }

  /**
   * Get provider color
   */
  private getProviderColor(provider: string): string {
    const colors: { [key: string]: string } = {
      google: '#4285F4',
      microsoft: '#0078D4',
      amazon: '#FF9900',
      apple: '#000000',
      facebook: '#1877F2',
    };
    return colors[provider] || '#6366F1';
  }
}

export default MapPulseService;

