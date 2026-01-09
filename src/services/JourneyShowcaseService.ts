/**
 * Journey Showcase Service
 * 
 * Tracks journeys on-chain with proximity data
 * Exact route is determined by chosen map API from wallet receiving
 * Proximity data is stored on-chain
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface JourneyLocation {
  lat: number;
  lng: number;
  timestamp: Date;
  onChainTxHash?: string; // Transaction hash when stored on-chain
}

export interface JourneyShowcase {
  id: string;
  driverWallet: string;
  recipientWallet?: string; // Wallet receiving the journey
  journeyType: 'ride' | 'delivery' | 'walk' | 'drive' | 'custom';
  startLocation: JourneyLocation;
  endLocation?: JourneyLocation;
  currentLocation?: JourneyLocation; // Updated in real-time
  proximity: {
    lat: number;
    lng: number;
    radius: number; // meters
    onChainTxHash: string; // On-chain proximity transaction
  };
  route?: {
    mapApiProvider: 'google' | 'mapbox' | 'openstreetmap' | 'apple';
    routeData: any; // Route data from chosen API
    waypoints?: Array<{ lat: number; lng: number }>;
  };
  status: 'pending' | 'active' | 'in_progress' | 'completed' | 'cancelled';
  estimatedArrival?: Date;
  actualArrival?: Date;
  price?: {
    amount: number;
    currency: string;
    perMile?: number;
    perKm?: number;
  };
  onChainTracking: {
    enabled: boolean;
    policyId?: string; // Cardano policy ID
    assetName?: string;
    transactions: Array<{
      txHash: string;
      timestamp: Date;
      location: JourneyLocation;
      type: 'proximity' | 'location_update' | 'completion';
    }>;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface JourneyPurchase {
  purchaserWallet: string;
  showcaseId: string;
  purchaseAmount: number;
  currency: string;
  transactionHash: string;
  purchasedAt: Date;
}

class JourneyShowcaseService {
  private static instance: JourneyShowcaseService;
  private readonly SHOWCASES_KEY = 'journey_showcases';
  private readonly PURCHASES_KEY = 'journey_purchases';
  private showcases: Map<string, JourneyShowcase> = new Map();
  private purchases: Map<string, JourneyPurchase[]> = new Map();

  private constructor() {
    this.loadShowcases();
    this.loadPurchases();
  }

  public static getInstance(): JourneyShowcaseService {
    if (!JourneyShowcaseService.instance) {
      JourneyShowcaseService.instance = new JourneyShowcaseService();
    }
    return JourneyShowcaseService.instance;
  }

  /**
   * Create a journey showcase with on-chain proximity tracking
   */
  async createShowcase(params: {
    driverWallet: string;
    journeyType: JourneyShowcase['journeyType'];
    startLocation: { lat: number; lng: number };
    proximityRadius: number; // meters
    mapApiProvider?: JourneyShowcase['route']['mapApiProvider'];
    price?: JourneyShowcase['price'];
  }): Promise<{ success: boolean; showcaseId?: string; error?: string }> {
    try {
      const showcaseId = `journey_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create on-chain proximity transaction
      const proximityTxHash = await this.createProximityTransaction(
        params.driverWallet,
        params.startLocation,
        params.proximityRadius
      );

      const showcase: JourneyShowcase = {
        id: showcaseId,
        driverWallet: params.driverWallet,
        journeyType: params.journeyType,
        startLocation: {
          ...params.startLocation,
          timestamp: new Date(),
          onChainTxHash: proximityTxHash,
        },
        proximity: {
          lat: params.startLocation.lat,
          lng: params.startLocation.lng,
          radius: params.proximityRadius,
          onChainTxHash: proximityTxHash,
        },
        route: params.mapApiProvider ? {
          mapApiProvider: params.mapApiProvider,
          routeData: null, // Will be populated when route is set
        } : undefined,
        status: 'pending',
        price: params.price,
        onChainTracking: {
          enabled: true,
          transactions: [{
            txHash: proximityTxHash,
            timestamp: new Date(),
            location: {
              ...params.startLocation,
              timestamp: new Date(),
              onChainTxHash: proximityTxHash,
            },
            type: 'proximity',
          }],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.showcases.set(showcaseId, showcase);
      await this.saveShowcases();

      return { success: true, showcaseId };
    } catch (error) {
      console.error('Error creating journey showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create showcase',
      };
    }
  }

  /**
   * Update journey route using chosen map API
   * Route is determined by wallet receiving the journey
   */
  async updateRoute(
    showcaseId: string,
    recipientWallet: string,
    endLocation: { lat: number; lng: number },
    mapApiProvider: JourneyShowcase['route']['mapApiProvider']
  ): Promise<{ success: boolean; route?: any; error?: string }> {
    try {
      const showcase = this.showcases.get(showcaseId);
      if (!showcase) {
        return { success: false, error: 'Showcase not found' };
      }

      // Get route from chosen map API
      const routeData = await this.getRouteFromMapAPI(
        mapApiProvider,
        showcase.startLocation,
        endLocation
      );

      showcase.route = {
        mapApiProvider,
        routeData,
        waypoints: routeData.waypoints || [],
      };
      showcase.endLocation = {
        ...endLocation,
        timestamp: new Date(),
      };
      showcase.recipientWallet = recipientWallet;
      showcase.updatedAt = new Date();

      this.showcases.set(showcaseId, showcase);
      await this.saveShowcases();

      return { success: true, route: routeData };
    } catch (error) {
      console.error('Error updating route:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update route',
      };
    }
  }

  /**
   * Update current location (on-chain tracking)
   */
  async updateLocation(
    showcaseId: string,
    location: { lat: number; lng: number }
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const showcase = this.showcases.get(showcaseId);
      if (!showcase) {
        return { success: false, error: 'Showcase not found' };
      }

      // Create on-chain location update transaction
      const txHash = await this.createLocationUpdateTransaction(
        showcaseId,
        location
      );

      const journeyLocation: JourneyLocation = {
        ...location,
        timestamp: new Date(),
        onChainTxHash: txHash,
      };

      showcase.currentLocation = journeyLocation;
      showcase.onChainTracking.transactions.push({
        txHash,
        timestamp: new Date(),
        location: journeyLocation,
        type: 'location_update',
      });
      showcase.updatedAt = new Date();

      this.showcases.set(showcaseId, showcase);
      await this.saveShowcases();

      return { success: true, txHash };
    } catch (error) {
      console.error('Error updating location:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update location',
      };
    }
  }

  /**
   * Purchase journey showcase slot
   */
  async purchaseShowcase(
    purchaserWallet: string,
    showcaseId: string,
    amount: number,
    currency: string
  ): Promise<{ success: boolean; purchaseId?: string; txHash?: string; error?: string }> {
    try {
      const showcase = this.showcases.get(showcaseId);
      if (!showcase) {
        return { success: false, error: 'Showcase not found' };
      }

      if (showcase.status !== 'pending' && showcase.status !== 'active') {
        return { success: false, error: 'Showcase is not available for purchase' };
      }

      // Create purchase transaction on-chain
      const txHash = await this.createPurchaseTransaction(
        purchaserWallet,
        showcaseId,
        amount,
        currency
      );

      const purchase: JourneyPurchase = {
        purchaserWallet,
        showcaseId,
        purchaseAmount: amount,
        currency,
        transactionHash: txHash,
        purchasedAt: new Date(),
      };

      const purchases = this.purchases.get(showcaseId) || [];
      purchases.push(purchase);
      this.purchases.set(showcaseId, purchases);

      showcase.recipientWallet = purchaserWallet;
      showcase.status = 'active';
      showcase.updatedAt = new Date();

      this.showcases.set(showcaseId, showcase);
      await this.saveShowcases();
      await this.savePurchases();

      return { success: true, purchaseId: purchase.transactionHash, txHash };
    } catch (error) {
      console.error('Error purchasing showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to purchase showcase',
      };
    }
  }

  /**
   * Get route from chosen map API
   */
  private async getRouteFromMapAPI(
    provider: JourneyShowcase['route']['mapApiProvider'],
    start: { lat: number; lng: number },
    end: { lat: number; lng: number }
  ): Promise<any> {
    // This would integrate with actual map APIs
    // For now, return mock data structure
    return {
      distance: 0, // Will be calculated by API
      duration: 0, // Will be calculated by API
      waypoints: [],
      polyline: '', // Encoded polyline from API
      provider,
    };
  }

  /**
   * Create on-chain proximity transaction
   */
  private async createProximityTransaction(
    wallet: string,
    location: { lat: number; lng: number },
    radius: number
  ): Promise<string> {
    // This would create an actual Cardano transaction
    // For now, return mock transaction hash
    return `tx_proximity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Create on-chain location update transaction
   */
  private async createLocationUpdateTransaction(
    showcaseId: string,
    location: { lat: number; lng: number }
  ): Promise<string> {
    // This would create an actual Cardano transaction
    return `tx_location_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Create on-chain purchase transaction
   */
  private async createPurchaseTransaction(
    purchaserWallet: string,
    showcaseId: string,
    amount: number,
    currency: string
  ): Promise<string> {
    // This would create an actual Cardano transaction
    return `tx_purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get showcases in proximity
   */
  async getShowcasesInProximity(
    location: { lat: number; lng: number },
    radius: number = 5000 // meters, default 5km
  ): Promise<JourneyShowcase[]> {
    const showcases = Array.from(this.showcases.values());
    
    return showcases.filter(showcase => {
      if (showcase.status !== 'pending' && showcase.status !== 'active') {
        return false;
      }

      const distance = this.calculateDistance(
        location.lat,
        location.lng,
        showcase.proximity.lat,
        showcase.proximity.lng
      );

      return distance <= radius;
    });
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  /**
   * Get showcase by ID
   */
  getShowcase(showcaseId: string): JourneyShowcase | null {
    return this.showcases.get(showcaseId) || null;
  }

  /**
   * Get purchases for a showcase
   */
  getPurchases(showcaseId: string): JourneyPurchase[] {
    return this.purchases.get(showcaseId) || [];
  }

  // Storage methods
  private async loadShowcases(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.SHOWCASES_KEY);
      if (stored) {
        const showcases = JSON.parse(stored);
        showcases.forEach((s: any) => {
          this.showcases.set(s.id, {
            ...s,
            startLocation: { ...s.startLocation, timestamp: new Date(s.startLocation.timestamp) },
            endLocation: s.endLocation ? { ...s.endLocation, timestamp: new Date(s.endLocation.timestamp) } : undefined,
            currentLocation: s.currentLocation ? { ...s.currentLocation, timestamp: new Date(s.currentLocation.timestamp) } : undefined,
            createdAt: new Date(s.createdAt),
            updatedAt: new Date(s.updatedAt),
            onChainTracking: {
              ...s.onChainTracking,
              transactions: s.onChainTracking.transactions.map((t: any) => ({
                ...t,
                timestamp: new Date(t.timestamp),
                location: { ...t.location, timestamp: new Date(t.location.timestamp) },
              })),
            },
          });
        });
      }
    } catch (error) {
      console.error('Error loading showcases:', error);
    }
  }

  private async saveShowcases(): Promise<void> {
    try {
      const showcases = Array.from(this.showcases.values());
      await AsyncStorage.setItem(this.SHOWCASES_KEY, JSON.stringify(showcases));
    } catch (error) {
      console.error('Error saving showcases:', error);
    }
  }

  private async loadPurchases(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.PURCHASES_KEY);
      if (stored) {
        const purchasesMap = JSON.parse(stored);
        Object.entries(purchasesMap).forEach(([showcaseId, purchases]: [string, any[]]) => {
          this.purchases.set(
            showcaseId,
            purchases.map(p => ({
              ...p,
              purchasedAt: new Date(p.purchasedAt),
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading purchases:', error);
    }
  }

  private async savePurchases(): Promise<void> {
    try {
      const purchasesMap: Record<string, any[]> = {};
      this.purchases.forEach((purchases, showcaseId) => {
        purchasesMap[showcaseId] = purchases;
      });
      await AsyncStorage.setItem(this.PURCHASES_KEY, JSON.stringify(purchasesMap));
    } catch (error) {
      console.error('Error saving purchases:', error);
    }
  }
}

export default JourneyShowcaseService.getInstance();

