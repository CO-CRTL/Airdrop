/**
 * EV Charging Service
 * Service for fetching and managing EV charging point data
 */

import { 
  EVChargingPoint, 
  ChargingPortType, 
  ChargingPointFilter, 
  ChargingPointSearchResult,
  ChargingRoute,
  ChargingJourneySegment,
  PaymentType
} from '../types/evCharging';
import UniversalAccessService from './UniversalAccessService';

class EVChargingService {
  private static instance: EVChargingService;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes for charging status
  private cache = new Map<string, { data: any; expiresAt: number }>();

  private constructor() {
    // Clean cache periodically
    setInterval(() => this.cleanCache(), 60000);
  }

  public static getInstance(): EVChargingService {
    if (!EVChargingService.instance) {
      EVChargingService.instance = new EVChargingService();
    }
    return EVChargingService.instance;
  }

  /**
   * Search for charging points near a location
   */
  public async searchChargingPoints(
    location: { lat: number; lng: number },
    radius: number = 50, // km
    filters?: ChargingPointFilter
  ): Promise<ChargingPointSearchResult> {
    const cacheKey = `search:${location.lat.toFixed(4)},${location.lng.toFixed(4)}:${radius}:${JSON.stringify(filters)}`;
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    try {
      // In production, this would call actual APIs like:
      // - Open Charge Map API
      // - PlugShare API
      // - ChargePoint API
      // - Tesla API
      
      const chargingPoints = await this.fetchChargingPointsFromAPIs(location, radius, filters);
      
      const result: ChargingPointSearchResult = {
        chargingPoints,
        total: chargingPoints.length,
        filters: filters || {},
        searchRadius: radius
      };

      // Cache result
      this.cache.set(cacheKey, {
        data: result,
        expiresAt: Date.now() + this.CACHE_TTL
      });

      return result;
    } catch (error) {
      console.error('Error searching charging points:', error);
      return {
        chargingPoints: [],
        total: 0,
        filters: filters || {},
        searchRadius: radius
      };
    }
  }

  /**
   * Get charging point by ID
   */
  public async getChargingPoint(id: string): Promise<EVChargingPoint | null> {
    const cacheKey = `point:${id}`;
    
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    try {
      // Fetch from API
      const point = await this.fetchChargingPointById(id);
      
      if (point) {
        this.cache.set(cacheKey, {
          data: point,
          expiresAt: Date.now() + this.CACHE_TTL
        });
      }
      
      return point;
    } catch (error) {
      console.error('Error fetching charging point:', error);
      return null;
    }
  }

  /**
   * Plan a route with charging stops
   */
  public async planChargingRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    vehicleRange: number, // km
    currentCharge: number = 100 // percentage
  ): Promise<ChargingRoute | null> {
    try {
      // Calculate route distance
      const distance = this.calculateDistance(origin, destination);
      
      // Check if charging is needed
      const rangeKm = (vehicleRange * currentCharge) / 100;
      
      if (rangeKm >= distance) {
        // No charging needed
        return {
          origin,
          destination,
          vehicleRange,
          currentCharge,
          segments: [],
          totalDistance: distance,
          totalChargingTime: 0,
          totalCost: { amount: 0, currency: 'USD' }
        };
      }

      // Plan charging stops along route
      const segments = await this.calculateChargingStops(
        origin,
        destination,
        vehicleRange,
        currentCharge,
        distance
      );

      const totalChargingTime = segments.reduce((sum, seg) => sum + seg.estimatedChargingTime, 0);
      const totalCost = segments.reduce((sum, seg) => sum + seg.estimatedCost.amount, 0);

      return {
        origin,
        destination,
        vehicleRange,
        currentCharge,
        segments,
        totalDistance: distance,
        totalChargingTime,
        totalCost: {
          amount: totalCost,
          currency: segments[0]?.estimatedCost.currency || 'USD'
        }
      };
    } catch (error) {
      console.error('Error planning charging route:', error);
      return null;
    }
  }

  /**
   * Get real-time charging status
   */
  public async getChargingStatus(pointId: string, portId?: string): Promise<{
    point: EVChargingPoint;
    ports: Array<{ id: string; status: string; currentUser?: any }>;
  } | null> {
    try {
      const point = await this.getChargingPoint(pointId);
      if (!point) return null;

      // In production, this would fetch real-time status from API
      const ports = portId 
        ? point.ports.filter(p => p.id === portId)
        : point.ports;

      return {
        point,
        ports: ports.map(p => ({
          id: p.id,
          status: p.status,
          currentUser: p.currentUser
        }))
      };
    } catch (error) {
      console.error('Error getting charging status:', error);
      return null;
    }
  }

  /**
   * Generate QR code data for charging point
   * Can include NFT minting transaction for access card
   */
  public generateQRCodeData(point: EVChargingPoint, portId?: string, includeMinting?: boolean): string {
    const data: any = {
      type: 'ev_charging',
      pointId: point.id,
      portId: portId,
      name: point.name,
      coordinates: point.coordinates,
      url: point.website || `https://co.app/charging/${point.id}`
    };

    // Include NFT minting transaction if requested (0 fees on ERGO)
    if (includeMinting) {
      const accessService = UniversalAccessService.getInstance();
      // This would generate a pre-filled transaction for minting access NFT
      data.minting = {
        enabled: true,
        chain: 'ergo', // 0 fees
        price: point.pricing.perKwh || 0,
        accessType: 'ev_charging',
        pointId: point.id,
      };
    }

    return JSON.stringify(data);
  }

  /**
   * Get universal port compatibility
   */
  public getUniversalPortTypes(): ChargingPortType[] {
    return ['CCS1', 'CCS2', 'CHAdeMO', 'Type2', 'Type1', 'Tesla', 'GB/T'];
  }

  /**
   * Check if port type is compatible with vehicle
   */
  public isPortCompatible(portType: ChargingPortType, vehiclePorts: ChargingPortType[]): boolean {
    if (portType === 'Universal') return true;
    return vehiclePorts.includes(portType);
  }

  /**
   * Calculate environmental score
   */
  public calculateEnvironmentalScore(
    renewablePercentage: number,
    carbonOffset: boolean,
    hasCertification: boolean
  ): number {
    let score = renewablePercentage * 0.7; // 70% weight on renewable energy
    if (carbonOffset) score += 15; // 15 points for carbon offset
    if (hasCertification) score += 15; // 15 points for certification
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Fetch charging points from APIs (mock implementation)
   */
  private async fetchChargingPointsFromAPIs(
    location: { lat: number; lng: number },
    radius: number,
    filters?: ChargingPointFilter
  ): Promise<EVChargingPoint[]> {
    // Mock data - in production, integrate with real APIs
    const mockPoints: EVChargingPoint[] = [
      {
        id: 'cp-1',
        name: 'Tesla Supercharger - Downtown',
        operator: 'Tesla',
        address: '123 Main St, Downtown',
        coordinates: {
          lat: location.lat + (Math.random() - 0.5) * 0.1,
          lng: location.lng + (Math.random() - 0.5) * 0.1
        },
        ports: [
          {
            id: 'port-1-1',
            portNumber: 1,
            type: 'Tesla',
            power: 250,
            status: 'available',
            currency: 'USD',
            pricePerKwh: 0.28
          },
          {
            id: 'port-1-2',
            portNumber: 2,
            type: 'Tesla',
            power: 250,
            status: 'in_use',
            currency: 'USD',
            pricePerKwh: 0.28,
            currentUser: {
              userId: 'user-123',
              userName: 'John D.',
              startTime: new Date(Date.now() - 15 * 60 * 1000),
              estimatedEndTime: new Date(Date.now() + 20 * 60 * 1000)
            }
          }
        ],
        totalPorts: 8,
        availablePorts: 7,
        pricing: {
          perKwh: 0.28,
          currency: 'USD',
          paymentTypes: ['mobile_app', 'credit_card', 'subscription']
        },
        environmentalScore: {
          renewableEnergyPercentage: 85,
          carbonOffset: true,
          greenCertification: 'Green Energy',
          score: 92
        },
        amenities: {
          restroom: true,
          food: true,
          wifi: true,
          parking: true,
          accessibility: true
        },
        hours: {
          monday: '24/7',
          tuesday: '24/7',
          wednesday: '24/7',
          thursday: '24/7',
          friday: '24/7',
          saturday: '24/7',
          sunday: '24/7'
        },
        rating: 4.8,
        reviewCount: 234,
        social: {
          usersGoing: [
            {
              userId: 'user-456',
              userName: 'Sarah M.',
              arrivalTime: new Date(Date.now() + 30 * 60 * 1000),
              vehicleType: 'Tesla Model 3'
            }
          ],
          checkIns: 1234,
          favorites: 567
        },
        lastUpdated: new Date(),
        dataSource: 'tesla',
        verified: true
      },
      {
        id: 'cp-2',
        name: 'ChargePoint Station - Shopping Mall',
        operator: 'ChargePoint',
        address: '456 Oak Ave, Shopping District',
        coordinates: {
          lat: location.lat + (Math.random() - 0.5) * 0.1,
          lng: location.lng + (Math.random() - 0.5) * 0.1
        },
        ports: [
          {
            id: 'port-2-1',
            portNumber: 1,
            type: 'CCS1',
            power: 50,
            status: 'available',
            currency: 'USD',
            pricePerKwh: 0.25
          },
          {
            id: 'port-2-2',
            portNumber: 2,
            type: 'CCS2',
            power: 50,
            status: 'available',
            currency: 'USD',
            pricePerKwh: 0.25
          },
          {
            id: 'port-2-3',
            portNumber: 3,
            type: 'CHAdeMO',
            power: 50,
            status: 'available',
            currency: 'USD',
            pricePerKwh: 0.25
          }
        ],
        totalPorts: 4,
        availablePorts: 4,
        pricing: {
          perKwh: 0.25,
          currency: 'USD',
          paymentTypes: ['mobile_app', 'rfid_card', 'credit_card']
        },
        environmentalScore: {
          renewableEnergyPercentage: 60,
          carbonOffset: false,
          score: 60
        },
        amenities: {
          restroom: true,
          food: true,
          shopping: true,
          wifi: true,
          parking: true,
          accessibility: true
        },
        rating: 4.5,
        reviewCount: 89,
        social: {
          usersGoing: [],
          checkIns: 456,
          favorites: 234
        },
        lastUpdated: new Date(),
        dataSource: 'chargepoint',
        verified: true
      }
    ];

    // Apply filters
    let filtered = mockPoints;
    if (filters) {
      if (filters.portTypes && filters.portTypes.length > 0) {
        filtered = filtered.filter(p => 
          p.ports.some(port => filters.portTypes!.includes(port.type))
        );
      }
      if (filters.minPower) {
        filtered = filtered.filter(p => 
          p.ports.some(port => port.power >= filters.minPower!)
        );
      }
      if (filters.availableOnly) {
        filtered = filtered.filter(p => p.availablePorts > 0);
      }
      if (filters.minEnvironmentalScore) {
        filtered = filtered.filter(p => 
          p.environmentalScore.score >= filters.minEnvironmentalScore!
        );
      }
    }

    return filtered;
  }

  /**
   * Fetch single charging point by ID
   */
  private async fetchChargingPointById(id: string): Promise<EVChargingPoint | null> {
    // Mock - in production, fetch from API
    const mockPoints = await this.fetchChargingPointsFromAPIs(
      { lat: 40.7128, lng: -74.0060 },
      50
    );
    return mockPoints.find(p => p.id === id) || null;
  }

  /**
   * Calculate charging stops along route
   */
  private async calculateChargingStops(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    vehicleRange: number,
    currentCharge: number,
    totalDistance: number
  ): Promise<ChargingJourneySegment[]> {
    const segments: ChargingJourneySegment[] = [];
    let remainingDistance = totalDistance;
    let currentLocation = origin;
    let currentBattery = currentCharge;
    let order = 1;

    while (remainingDistance > 0) {
      const rangeKm = (vehicleRange * currentBattery) / 100;
      
      if (rangeKm >= remainingDistance) {
        // Can reach destination
        break;
      }

      // Need to charge
      const distanceToNextStop = rangeKm * 0.8; // Use 80% of range for safety
      const nextStopLocation = this.interpolateLocation(
        currentLocation,
        destination,
        distanceToNextStop / totalDistance
      );

      // Find charging point near this location
      const searchResult = await this.searchChargingPoints(nextStopLocation, 10);
      if (searchResult.chargingPoints.length === 0) {
        // No charging point found - this would be an error in production
        break;
      }

      const chargingPoint = searchResult.chargingPoints[0];
      const chargingTime = this.calculateChargingTime(
        currentBattery,
        80, // Charge to 80%
        vehicleRange
      );

      segments.push({
        id: `segment-${order}`,
        chargingPoint,
        order,
        estimatedArrival: new Date(Date.now() + (totalDistance - remainingDistance) / 60 * 60 * 1000),
        estimatedChargingTime: chargingTime,
        estimatedCost: {
          amount: (chargingPoint.pricing.perKwh || 0.3) * (vehicleRange * 0.6 / 100) * 0.8,
          currency: chargingPoint.pricing.currency
        },
        requiredCharge: 80 - currentBattery
      });

      currentLocation = nextStopLocation;
      currentBattery = 80;
      remainingDistance -= distanceToNextStop;
      order++;
    }

    return segments;
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  private calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number }
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLon = this.toRad(point2.lng - point1.lng);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(point1.lat)) * Math.cos(this.toRad(point2.lat)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Interpolate location along route
   */
  private interpolateLocation(
    start: { lat: number; lng: number },
    end: { lat: number; lng: number },
    fraction: number
  ): { lat: number; lng: number } {
    return {
      lat: start.lat + (end.lat - start.lat) * fraction,
      lng: start.lng + (end.lng - start.lng) * fraction
    };
  }

  /**
   * Calculate charging time
   */
  private calculateChargingTime(
    currentCharge: number,
    targetCharge: number,
    vehicleRange: number
  ): number {
    const batteryCapacity = vehicleRange / 100; // kWh per percent (rough estimate)
    const chargeNeeded = (targetCharge - currentCharge) * batteryCapacity;
    const avgPower = 50; // Average charging power in kW
    return Math.ceil((chargeNeeded / avgPower) * 60); // minutes
  }

  /**
   * Clean expired cache entries
   */
  private cleanCache(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (value.expiresAt <= now) {
        this.cache.delete(key);
      }
    }
  }
}

export default EVChargingService;


