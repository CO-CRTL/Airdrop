/**
 * Waze Service - Real-time traffic, navigation & road updates
 * Note: Waze doesn't have an official public API, but we can use:
 * 1. Waze Live Map (via embed/iframe)
 * 2. Waze Link Protocol (for navigation)
 * 3. Community traffic data
 */

export interface WazeRoute {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  duration: number; // seconds
  distance: number; // meters
  realTime: boolean;
}

export interface WazeTrafficInfo {
  location: { lat: number; lng: number };
  routeInfo?: {
    duration: number;
    distance: number;
    hasTolls: boolean;
    fuelCost?: number;
  };
}

class WazeService {
  private static instance: WazeService;

  private constructor() {}

  public static getInstance(): WazeService {
    if (!WazeService.instance) {
      WazeService.instance = new WazeService();
    }
    return WazeService.instance;
  }

  /**
   * Get Waze navigation URL
   */
  public getNavigationUrl(destination: string): string {
    // Waze Link Protocol for navigation
    return `https://waze.com/ul?q=${encodeURIComponent(destination)}`;
  }

  /**
   * Get Waze Live Map embed URL
   */
  public getLiveMapUrl(location?: { lat: number; lng: number }): string {
    if (location) {
      return `https://www.waze.com/live-map/directions?to=ll:${location.lat},${location.lng}`;
    }
    return 'https://www.waze.com/live-map';
  }

  /**
   * Open Waze navigation (redirects to Waze app or web)
   */
  public openNavigation(destination: string): void {
    window.open(this.getNavigationUrl(destination), '_blank');
  }

  /**
   * Get route information (using fallback to estimation)
   * 
   * NOTE: Traffic and navigation data MUST remain real-time (no caching)
   * This is critical for safety - traffic conditions change rapidly and
   * cached data could mislead users and potentially cause accidents.
   */
  public async getRouteInfo(
    from: { lat: number; lng: number },
    to: { lat: number; lng: number }
  ): Promise<WazeRoute> {
    // Note: Waze doesn't have a public API
    // This is a placeholder that would estimate based on distance
    // IMPORTANT: No caching here - traffic data must be real-time for safety
    const distance = this.calculateDistance(from, to);
    const estimatedDuration = this.estimateDuration(distance);

    return {
      from,
      to,
      duration: estimatedDuration,
      distance,
      realTime: false // Would be true if we had real-time data
    };
  }

  /**
   * Calculate distance between two points
   */
  private calculateDistance(
    from: { lat: number; lng: number },
    to: { lat: number; lng: number }
  ): number {
    const R = 6371e3; // Earth radius in meters
    const φ1 = (from.lat * Math.PI) / 180;
    const φ2 = (to.lat * Math.PI) / 180;
    const Δφ = ((to.lat - from.lat) * Math.PI) / 180;
    const Δλ = ((to.lng - from.lng) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Estimate travel duration based on distance
   */
  private estimateDuration(distance: number): number {
    // Average speed: 50 km/h (assuming mixed city/highway)
    const avgSpeedMs = 13.89; // 50 km/h in m/s
    return Math.floor(distance / avgSpeedMs);
  }
}

export default WazeService;

