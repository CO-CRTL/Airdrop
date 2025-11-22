/**
 * Ride Booking Service
 * Integrated booking for Uber, Lyft, and Waymo
 * Supports maximum availability and radius search
 */

export type RideProvider = 'uber' | 'lyft' | 'waymo';

export interface RideEstimate {
  provider: RideProvider;
  productId: string;
  productName: string;
  estimatedCost: {
    amount: number;
    currency: string;
    display: string;
  };
  estimatedDuration: number; // minutes
  estimatedDistance: number; // miles
  surgeMultiplier?: number;
  available: boolean;
}

export interface RideRequest {
  id: string;
  provider: RideProvider;
  from: {
    lat: number;
    lng: number;
    address?: string;
  };
  to: {
    lat: number;
    lng: number;
    address?: string;
  };
  productId?: string;
  estimatedCost?: {
    amount: number;
    currency: string;
  };
  status: 'pending' | 'requested' | 'confirmed' | 'arriving' | 'in_progress' | 'completed' | 'cancelled';
  driverInfo?: {
    name: string;
    rating: number;
    vehicle: string;
    licensePlate: string;
    phone?: string;
  };
  estimatedArrival?: Date;
  requestedAt: Date;
  confirmedAt?: Date;
}

export interface RideBookingOptions {
  maxRadius?: number; // miles - for maximum availability
  preferLowerCost?: boolean;
  preferFaster?: boolean;
  allowSurgePricing?: boolean;
  vehicleTypes?: string[]; // e.g., ['UberX', 'UberXL', 'Lyft', 'Lyft Plus']
}

class RideBookingService {
  private static instance: RideBookingService;
  private activeRequests: Map<string, RideRequest> = new Map();

  private constructor() {}

  public static getInstance(): RideBookingService {
    if (!RideBookingService.instance) {
      RideBookingService.instance = new RideBookingService();
    }
    return RideBookingService.instance;
  }

  /**
   * Get ride estimates from all providers for maximum availability
   */
  public async getRideEstimates(
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    options: RideBookingOptions = {}
  ): Promise<RideEstimate[]> {
    const estimates: RideEstimate[] = [];
    const providers: RideProvider[] = ['uber', 'lyft', 'waymo'];

    // Get estimates from all providers in parallel
    const estimatePromises = providers.map(provider =>
      this.getProviderEstimate(provider, from, to, options)
    );

    const results = await Promise.allSettled(estimatePromises);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) {
        estimates.push(...result.value);
      } else {
        console.warn(`Failed to get estimates from ${providers[index]}:`, result.status === 'rejected' ? result.reason : 'unknown error');
      }
    });

    // Sort by preference
    if (options.preferLowerCost) {
      estimates.sort((a, b) => a.estimatedCost.amount - b.estimatedCost.amount);
    } else if (options.preferFaster) {
      estimates.sort((a, b) => a.estimatedDuration - b.estimatedDuration);
    }

    return estimates;
  }

  /**
   * Get estimates from a specific provider
   */
  private async getProviderEstimate(
    provider: RideProvider,
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    options: RideBookingOptions
  ): Promise<RideEstimate[]> {
    // Note: These would be real API calls in production
    // For now, returning mock data structure

    switch (provider) {
      case 'uber':
        return this.getUberEstimates(from, to, options);
      case 'lyft':
        return this.getLyftEstimates(from, to, options);
      case 'waymo':
        return this.getWaymoEstimates(from, to, options);
      default:
        return [];
    }
  }

  /**
   * Uber estimates
   */
  private async getUberEstimates(
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    options: RideBookingOptions
  ): Promise<RideEstimate[]> {
    // Mock implementation - would use Uber API
    const distance = this.calculateDistance(from, to);
    const baseCost = distance * 1.50; // $1.50 per mile estimate
    const baseDuration = distance * 2; // 2 minutes per mile

    return [
      {
        provider: 'uber',
        productId: 'uberx',
        productName: 'UberX',
        estimatedCost: {
          amount: baseCost,
          currency: 'USD',
          display: `$${baseCost.toFixed(2)}`
        },
        estimatedDuration: Math.round(baseDuration),
        estimatedDistance: distance,
        available: true
      },
      {
        provider: 'uber',
        productId: 'uberxl',
        productName: 'UberXL',
        estimatedCost: {
          amount: baseCost * 1.3,
          currency: 'USD',
          display: `$${(baseCost * 1.3).toFixed(2)}`
        },
        estimatedDuration: Math.round(baseDuration),
        estimatedDistance: distance,
        available: true
      }
    ];
  }

  /**
   * Lyft estimates
   */
  private async getLyftEstimates(
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    options: RideBookingOptions
  ): Promise<RideEstimate[]> {
    // Mock implementation - would use Lyft API
    const distance = this.calculateDistance(from, to);
    const baseCost = distance * 1.45; // $1.45 per mile estimate
    const baseDuration = distance * 2;

    return [
      {
        provider: 'lyft',
        productId: 'lyft',
        productName: 'Lyft',
        estimatedCost: {
          amount: baseCost,
          currency: 'USD',
          display: `$${baseCost.toFixed(2)}`
        },
        estimatedDuration: Math.round(baseDuration),
        estimatedDistance: distance,
        available: true
      },
      {
        provider: 'lyft',
        productId: 'lyft_plus',
        productName: 'Lyft Plus',
        estimatedCost: {
          amount: baseCost * 1.25,
          currency: 'USD',
          display: `$${(baseCost * 1.25).toFixed(2)}`
        },
        estimatedDuration: Math.round(baseDuration),
        estimatedDistance: distance,
        available: true
      }
    ];
  }

  /**
   * Waymo estimates (limited availability)
   */
  private async getWaymoEstimates(
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    options: RideBookingOptions
  ): Promise<RideEstimate[]> {
    // Waymo is only available in certain cities (Phoenix, SF, LA)
    // Would check if location is in service area
    const isInServiceArea = this.isWaymoServiceArea(from);

    if (!isInServiceArea) {
      return [];
    }

    const distance = this.calculateDistance(from, to);
    const baseCost = distance * 1.40; // Competitive pricing
    const baseDuration = distance * 2;

    return [
      {
        provider: 'waymo',
        productId: 'waymo_one',
        productName: 'Waymo One',
        estimatedCost: {
          amount: baseCost,
          currency: 'USD',
          display: `$${baseCost.toFixed(2)}`
        },
        estimatedDuration: Math.round(baseDuration),
        estimatedDistance: distance,
        available: true
      }
    ];
  }

  /**
   * Check if location is in Waymo service area
   */
  private isWaymoServiceArea(location: { lat: number; lng: number }): boolean {
    // Waymo service areas (approximate):
    // Phoenix, AZ: ~33.4°N, -112.0°W
    // San Francisco, CA: ~37.7°N, -122.4°W
    // Los Angeles, CA: ~34.0°N, -118.2°W
    
    const serviceAreas = [
      { center: { lat: 33.4484, lng: -112.0740 }, radius: 50 }, // Phoenix
      { center: { lat: 37.7749, lng: -122.4194 }, radius: 30 }, // San Francisco
      { center: { lat: 34.0522, lng: -118.2437 }, radius: 40 }  // Los Angeles
    ];

    return serviceAreas.some(area => {
      const distance = this.calculateDistance(location, area.center);
      return distance <= area.radius;
    });
  }

  /**
   * Request a ride
   */
  public async requestRide(
    provider: RideProvider,
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string },
    productId?: string
  ): Promise<RideRequest> {
    const requestId = `ride_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // In production, this would call the actual API
    // For now, opening the provider's booking URL
    const bookingUrl = this.getBookingUrl(provider, from, to);
    
    if (typeof window !== 'undefined') {
      window.open(bookingUrl, '_blank');
    }

    const request: RideRequest = {
      id: requestId,
      provider,
      from,
      to,
      productId,
      status: 'requested',
      requestedAt: new Date()
    };

    this.activeRequests.set(requestId, request);

    return request;
  }

  /**
   * Get booking URL for provider (deep link or web)
   */
  private getBookingUrl(
    provider: RideProvider,
    from: { lat: number; lng: number; address?: string },
    to: { lat: number; lng: number; address?: string }
  ): string {
    switch (provider) {
      case 'uber':
        // Uber deep link format
        if (from.address && to.address) {
          return `uber://?action=setPickup&pickup[formatted_address]=${encodeURIComponent(from.address)}&dropoff[formatted_address]=${encodeURIComponent(to.address)}`;
        }
        return `uber://?action=setPickup&pickup[latitude]=${from.lat}&pickup[longitude]=${from.lng}&dropoff[latitude]=${to.lat}&dropoff[longitude]=${to.lng}`;
      
      case 'lyft':
        // Lyft deep link format
        if (from.address && to.address) {
          return `lyft://ridetype?id=lyft&pickup[latitude]=${from.lat}&pickup[longitude]=${from.lng}&destination[latitude]=${to.lat}&destination[longitude]=${to.lng}`;
        }
        return `lyft://ridetype?id=lyft&pickup[latitude]=${from.lat}&pickup[longitude]=${from.lng}&destination[latitude]=${to.lat}&destination[longitude]=${to.lng}`;
      
      case 'waymo':
        // Waymo uses Uber integration or dedicated app
        // For app: waymo://ride?pickup=lat,lng&dropoff=lat,lng
        // For web: https://waymo.com/ride
        if (from.address && to.address) {
          return `waymo://ride?pickup=${encodeURIComponent(from.address)}&dropoff=${encodeURIComponent(to.address)}`;
        }
        return `waymo://ride?pickup=${from.lat},${from.lng}&dropoff=${to.lat},${to.lng}`;
      
      default:
        return `https://m.uber.com`;
    }
  }

  /**
   * Get active ride requests
   */
  public getActiveRequests(): RideRequest[] {
    return Array.from(this.activeRequests.values()).filter(
      req => ['pending', 'requested', 'confirmed', 'arriving', 'in_progress'].includes(req.status)
    );
  }

  /**
   * Get ride request by ID
   */
  public getRideRequest(id: string): RideRequest | undefined {
    return this.activeRequests.get(id);
  }

  /**
   * Cancel a ride request
   */
  public async cancelRide(id: string): Promise<boolean> {
    const request = this.activeRequests.get(id);
    if (request && ['pending', 'requested', 'confirmed'].includes(request.status)) {
      request.status = 'cancelled';
      return true;
    }
    return false;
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
   * Get provider availability in area
   */
  public async getProviderAvailability(
    location: { lat: number; lng: number },
    radius: number = 25 // miles
  ): Promise<Record<RideProvider, boolean>> {
    const waymoAvailable = this.isWaymoServiceArea(location);

    return {
      uber: true, // Uber is widely available
      lyft: true, // Lyft is widely available
      waymo: waymoAvailable
    };
  }
}

export default RideBookingService;
































