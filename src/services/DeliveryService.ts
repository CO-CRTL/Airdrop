/**
 * DeliveryService
 * Calculates delivery and shipping costs for construction materials
 * Integrates with shipping APIs and local delivery services
 */

import UnifiedMapService from './UnifiedMapService';

export interface DeliveryAddress {
  street?: string;
  city: string;
  state: string;
  zipCode?: string;
  coordinates?: { lat: number; lng: number };
}

export interface DeliveryOption {
  provider: string;
  method: 'standard' | 'express' | 'overnight' | 'local_delivery' | 'pickup';
  cost: number;
  estimatedDays: number;
  estimatedDate?: string; // ISO date
  trackingAvailable: boolean;
  weightLimit?: number; // lbs
  sizeLimit?: string;
}

export interface DeliveryQuote {
  from: DeliveryAddress;
  to: DeliveryAddress;
  weight: number; // lbs
  dimensions?: {
    length: number; // inches
    width: number;
    height: number;
  };
  options: DeliveryOption[];
  bestOption: DeliveryOption | null;
  localPickupAvailable: boolean;
  pickupLocations?: Array<{
    name: string;
    address: string;
    distance: number; // miles
    coordinates: { lat: number; lng: number };
  }>;
}

export interface MaterialDelivery {
  materialId: string;
  quantity: number;
  weight: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
}

class DeliveryService {
  private static instance: DeliveryService;
  private mapService: UnifiedMapService;
  private deliveryProviders: Map<string, { name: string; enabled: boolean }> = new Map();

  private constructor() {
    this.mapService = UnifiedMapService.getInstance();
    this.initializeProviders();
  }

  public static getInstance(): DeliveryService {
    if (!DeliveryService.instance) {
      DeliveryService.instance = new DeliveryService();
    }
    return DeliveryService.instance;
  }

  /**
   * Initialize delivery providers
   */
  private initializeProviders(): void {
    this.deliveryProviders.set('ups', { name: 'UPS', enabled: true });
    this.deliveryProviders.set('fedex', { name: 'FedEx', enabled: true });
    this.deliveryProviders.set('usps', { name: 'USPS', enabled: true });
    this.deliveryProviders.set('dhl', { name: 'DHL', enabled: true });
    this.deliveryProviders.set('local_delivery', { name: 'Local Delivery', enabled: true });
    this.deliveryProviders.set('homedepot', { name: 'Home Depot Delivery', enabled: true });
    this.deliveryProviders.set('lowes', { name: 'Lowe\'s Delivery', enabled: true });
  }

  /**
   * Get delivery quote for materials
   */
  public async getDeliveryQuote(
    materials: MaterialDelivery[],
    from: DeliveryAddress,
    to: DeliveryAddress
  ): Promise<DeliveryQuote> {
    const totalWeight = materials.reduce((sum, m) => sum + m.weight, 0);
    
    // Calculate dimensions if provided
    let dimensions: { length: number; width: number; height: number } | undefined;
    if (materials.some(m => m.dimensions)) {
      // Estimate total dimensions (simplified)
      const maxLength = Math.max(...materials.map(m => m.dimensions?.length || 0));
      const maxWidth = Math.max(...materials.map(m => m.dimensions?.width || 0));
      const totalHeight = materials.reduce((sum, m) => sum + (m.dimensions?.height || 0), 0);
      dimensions = { length: maxLength, width: maxWidth, height: totalHeight };
    }

    // Get distance for local delivery calculation
    const distance = await this.calculateDistance(from, to);

    // Generate delivery options
    const options: DeliveryOption[] = [];

    // Standard shipping options
    if (totalWeight <= 150) {
      options.push({
        provider: 'USPS',
        method: 'standard',
        cost: this.calculateUSPSCost(totalWeight, distance),
        estimatedDays: this.estimateShippingDays(distance, 'standard'),
        trackingAvailable: true
      });
    }

    if (totalWeight <= 150) {
      options.push({
        provider: 'UPS',
        method: 'standard',
        cost: this.calculateUPSCost(totalWeight, distance),
        estimatedDays: this.estimateShippingDays(distance, 'standard'),
        trackingAvailable: true
      });

      options.push({
        provider: 'UPS',
        method: 'express',
        cost: this.calculateUPSCost(totalWeight, distance) * 2.5,
        estimatedDays: this.estimateShippingDays(distance, 'express'),
        trackingAvailable: true
      });
    }

    if (totalWeight <= 150) {
      options.push({
        provider: 'FedEx',
        method: 'standard',
        cost: this.calculateFedExCost(totalWeight, distance),
        estimatedDays: this.estimateShippingDays(distance, 'standard'),
        trackingAvailable: true
      });
    }

    // Local delivery options
    if (distance < 50) {
      options.push({
        provider: 'Local Delivery',
        method: 'local_delivery',
        cost: this.calculateLocalDeliveryCost(totalWeight, distance),
        estimatedDays: distance < 10 ? 1 : 2,
        trackingAvailable: false
      });
    }

    // Store delivery options
    if (distance < 25) {
      options.push({
        provider: 'Home Depot',
        method: 'local_delivery',
        cost: this.calculateStoreDeliveryCost('homedepot', totalWeight, distance),
        estimatedDays: 1,
        trackingAvailable: true
      });

      options.push({
        provider: 'Lowe\'s',
        method: 'local_delivery',
        cost: this.calculateStoreDeliveryCost('lowes', totalWeight, distance),
        estimatedDays: 1,
        trackingAvailable: true
      });
    }

    // Pickup option (always available, cost is 0)
    options.push({
      provider: 'Store Pickup',
      method: 'pickup',
      cost: 0,
      estimatedDays: 0,
      trackingAvailable: false
    });

    // Find best option (lowest cost with reasonable delivery time)
    const bestOption = options
      .filter(opt => opt.estimatedDays <= 7) // Reasonable delivery time
      .sort((a, b) => a.cost - b.cost)[0] || options.sort((a, b) => a.cost - b.cost)[0];

    // Get pickup locations
    const pickupLocations = await this.findPickupLocations(to);

    return {
      from,
      to,
      weight: totalWeight,
      dimensions,
      options: options.sort((a, b) => a.cost - b.cost),
      bestOption,
      localPickupAvailable: pickupLocations.length > 0,
      pickupLocations
    };
  }

  /**
   * Calculate distance between two addresses
   */
  private async calculateDistance(
    from: DeliveryAddress,
    to: DeliveryAddress
  ): Promise<number> {
    // If coordinates available, calculate directly
    if (from.coordinates && to.coordinates) {
      return this.haversineDistance(
        from.coordinates.lat,
        from.coordinates.lng,
        to.coordinates.lat,
        to.coordinates.lng
      );
    }

    // Otherwise, use geocoding (simplified - would use actual geocoding service)
    // For now, return estimated distance based on state
    if (from.state === to.state && from.city === to.city) {
      return 5; // Same city
    } else if (from.state === to.state) {
      return 50; // Same state
    } else {
      return 500; // Different state
    }
  }

  /**
   * Haversine distance formula
   */
  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3959; // Earth radius in miles
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Calculate USPS shipping cost
   */
  private calculateUSPSCost(weight: number, distance: number): number {
    // Simplified USPS pricing
    let baseCost = 8.95; // Priority Mail base
    if (weight <= 1) baseCost = 7.95;
    if (weight <= 5) baseCost = 9.95;
    if (weight <= 20) baseCost = 15.95;
    if (weight > 20) baseCost = 20 + (weight - 20) * 0.5;
    
    return baseCost;
  }

  /**
   * Calculate UPS shipping cost
   */
  private calculateUPSCost(weight: number, distance: number): number {
    // Simplified UPS pricing
    let baseCost = 12.50;
    if (weight <= 1) baseCost = 10.50;
    if (weight <= 5) baseCost = 15.00;
    if (weight <= 20) baseCost = 25.00;
    if (weight > 20) baseCost = 30 + (weight - 20) * 0.75;
    
    // Add distance factor
    if (distance > 500) baseCost *= 1.3;
    if (distance > 1000) baseCost *= 1.5;
    
    return baseCost;
  }

  /**
   * Calculate FedEx shipping cost
   */
  private calculateFedExCost(weight: number, distance: number): number {
    // Similar to UPS
    return this.calculateUPSCost(weight, distance) * 1.1;
  }

  /**
   * Calculate local delivery cost
   */
  private calculateLocalDeliveryCost(weight: number, distance: number): number {
    let baseCost = 25; // Minimum delivery fee
    baseCost += distance * 1.5; // $1.50 per mile
    baseCost += Math.max(0, (weight - 50) * 0.2); // $0.20 per lb over 50
    
    return baseCost;
  }

  /**
   * Calculate store delivery cost
   */
  private calculateStoreDeliveryCost(
    store: 'homedepot' | 'lowes',
    weight: number,
    distance: number
  ): number {
    let baseCost = store === 'homedepot' ? 79 : 69; // Base delivery fee
    if (distance > 25) baseCost += (distance - 25) * 2; // Additional fee for distance
    
    return baseCost;
  }

  /**
   * Estimate shipping days
   */
  private estimateShippingDays(distance: number, method: 'standard' | 'express'): number {
    if (method === 'express') {
      return distance < 500 ? 1 : 2;
    }
    
    // Standard shipping
    if (distance < 100) return 2;
    if (distance < 500) return 3;
    if (distance < 1000) return 5;
    return 7;
  }

  /**
   * Find pickup locations near destination
   */
  private async findPickupLocations(destination: DeliveryAddress): Promise<Array<{
    name: string;
    address: string;
    distance: number;
    coordinates: { lat: number; lng: number };
  }>> {
    // In production, this would query store location APIs
    // For now, return mock locations
    const locations = [
      {
        name: 'Home Depot',
        address: `${destination.city}, ${destination.state}`,
        distance: 2.5,
        coordinates: destination.coordinates || { lat: 0, lng: 0 }
      },
      {
        name: 'Lowe\'s',
        address: `${destination.city}, ${destination.state}`,
        distance: 3.8,
        coordinates: destination.coordinates || { lat: 0, lng: 0 }
      }
    ];

    return locations;
  }

  /**
   * Calculate total delivery cost for multiple materials
   */
  public async calculateTotalDeliveryCost(
    materials: MaterialDelivery[],
    from: DeliveryAddress,
    to: DeliveryAddress
  ): Promise<number> {
    const quote = await this.getDeliveryQuote(materials, from, to);
    return quote.bestOption?.cost || 0;
  }
}

export default DeliveryService;

