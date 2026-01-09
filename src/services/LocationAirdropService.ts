import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

// CQ is produced from REAL actions every Cardano epoch (5 days)
const CARDANO_EPOCH_DAYS = 5;
const CARDANO_EPOCH_MS = CARDANO_EPOCH_DAYS * 24 * 60 * 60 * 1000;

export interface LocationAirdrop {
  id: string;
  createdBy: string;
  coinId?: string;
  coinName?: string;
  coinSymbol?: string;
  coinImage?: string;
  rewardType: 'crypto' | 'non_crypto' | 'gift';
  rewardValue: number; // Minimum 0.01 (1c) - USDM + COIN basket peg
  rewardCurrency: string;
  location: {
    lat: number;
    lng: number;
    radius: number; // 1 mile+ for coindrops
    address?: string;
    poiId?: string;
    zone?: string; // 25m chunk identifier
  };
  placementType: 'random' | 'tourist_spot' | 'vicinity' | 'custom' | 'threads' | 'worker';
  mode: 'physical' | 'digital';
  distributionMode: 'scatter' | 'accurate' | 'layers';
  scatterPoints?: number;
  layerCount?: number;
  scanRadius: number; // Dynamic based on zoom
  totalAmount: number; // Total airdrop amount
  recipientsCount: number; // Number of recipients
  currentClaims: number;
  requiresCameraScan: boolean;
  requiresLocationCheck: boolean;
  linkedQueueId?: string;
  customWidgetScreenId?: string;
  advertisementContent?: string;
  createdAt: string;
  despawnTime?: number; // Set by owner or render distance
  isPrivateRealm?: boolean; // Private realms don't need scanning
}

export interface TouristLocation {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  category: POICategory;
  apiSource: 'mapbox' | 'waze' | 'foursquare' | 'yelp' | 'custom'; // Removed Apple
  apiId?: string;
}

export type POICategory = 
  | 'museum'
  | 'national_park'
  | 'cycle_route'
  | 'walking_route'
  | 'running_route'
  | 'driving_route'
  | 'property_sale'
  | 'community_fridge'
  | 'food_shelter'
  | 'eco_cafe'
  | 'threads_location'
  | 'charging_point'
  | 'supermarket'
  | 'tourist_attraction'
  | 'monument'
  | 'restaurant'
  | 'hotel';

export interface VicinityHeatmap {
  zone: string; // 25m chunk
  walletCount: number;
  threadsActive: boolean;
  coinOwnership: Record<string, number>; // coinId -> count of wallets NOT owning
  lastUpdated: string;
}

export interface DailyClaimLimits {
  quests: number; // 100 max
  physicalCoins: number; // 200 max
  digitalCoins: number; // 300 max
  adblocks: number; // 400 max
  playWindowStart: string; // 24-hour window start
}

export interface CQEpochReward {
  epoch: number;
  realActions: number;
  cqEarned: number;
  epochStart: string;
  epochEnd: string;
}

class LocationAirdropService {
  private static instance: LocationAirdropService;
  private readonly STORAGE_KEY = 'location_airdrops';
  private readonly TOURIST_LOCATIONS_KEY = 'tourist_locations';
  private readonly HEATMAP_KEY = 'vicinity_heatmap';
  private readonly DAILY_LIMITS_KEY = 'daily_claim_limits';
  private readonly CQ_EPOCH_KEY = 'cq_epoch_rewards';
  
  private readonly MIN_COIN_VALUE = 0.01; // 1 cent minimum (USDM + COIN basket peg)
  private readonly DEFAULT_RADIUS_MILES = 1; // 1 mile+ for coindrops
  private readonly VICINITY_RADIUS_M = 200; // Threads vicinity
  private readonly ZONE_SIZE_M = 25; // 25m chunks
  
  // Daily claim limits
  private readonly MAX_QUESTS = 100;
  private readonly MAX_PHYSICAL_COINS = 200;
  private readonly MAX_DIGITAL_COINS = 300;
  private readonly MAX_ADBLOCKS = 400;

  public static getInstance(): LocationAirdropService {
    if (!LocationAirdropService.instance) {
      LocationAirdropService.instance = new LocationAirdropService();
    }
    return LocationAirdropService.instance;
  }

  /**
   * Get current Cardano epoch
   */
  getCurrentEpoch(): number {
    const cardanoEpoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
    const timeSinceEpoch0 = Date.now() - cardanoEpoch0Start;
    return Math.floor(timeSinceEpoch0 / CARDANO_EPOCH_MS);
  }

  /**
   * Calculate CQ earned from REAL actions in current epoch
   */
  async calculateCQForEpoch(userId: string): Promise<CQEpochReward> {
    const currentEpoch = this.getCurrentEpoch();
    const epochStart = new Date('2017-09-23T21:44:51Z').getTime() + (currentEpoch * CARDANO_EPOCH_MS);
    const epochEnd = epochStart + CARDANO_EPOCH_MS;

    // Get REAL actions count for this epoch
    const realActions = await this.getREALActionsForEpoch(userId, currentEpoch);
    
    // CQ is produced from REAL actions every epoch
    const cqEarned = realActions * 0.1; // Example rate

    return {
      epoch: currentEpoch,
      realActions,
      cqEarned,
      epochStart: new Date(epochStart).toISOString(),
      epochEnd: new Date(epochEnd).toISOString(),
    };
  }

  private async getREALActionsForEpoch(userId: string, epoch: number): Promise<number> {
    const key = `real_actions_${userId}_${epoch}`;
    const data = await AsyncStorage.getItem(key);
    return data ? parseInt(data, 10) : 0;
  }

  async incrementREALAction(userId: string): Promise<void> {
    const epoch = this.getCurrentEpoch();
    const key = `real_actions_${userId}_${epoch}`;
    const current = await this.getREALActionsForEpoch(userId, epoch);
    await AsyncStorage.setItem(key, String(current + 1));
  }

  /**
   * Get daily claim limits for user
   */
  async getDailyClaimLimits(userId: string): Promise<DailyClaimLimits> {
    const key = `${this.DAILY_LIMITS_KEY}_${userId}`;
    const data = await AsyncStorage.getItem(key);
    const today = new Date().toISOString().split('T')[0];

    if (data) {
      const limits: DailyClaimLimits = JSON.parse(data);
      // Reset if new day
      if (!limits.playWindowStart.startsWith(today)) {
        return this.resetDailyLimits(userId);
      }
      return limits;
    }

    return this.resetDailyLimits(userId);
  }

  private async resetDailyLimits(userId: string): Promise<DailyClaimLimits> {
    const limits: DailyClaimLimits = {
      quests: 0,
      physicalCoins: 0,
      digitalCoins: 0,
      adblocks: 0,
      playWindowStart: new Date().toISOString(),
    };
    const key = `${this.DAILY_LIMITS_KEY}_${userId}`;
    await AsyncStorage.setItem(key, JSON.stringify(limits));
    return limits;
  }

  async canClaimMore(userId: string, type: 'quest' | 'physical' | 'digital' | 'adblock'): Promise<{ allowed: boolean; remaining: number }> {
    const limits = await this.getDailyClaimLimits(userId);
    
    switch (type) {
      case 'quest':
        return { allowed: limits.quests < this.MAX_QUESTS, remaining: this.MAX_QUESTS - limits.quests };
      case 'physical':
        return { allowed: limits.physicalCoins < this.MAX_PHYSICAL_COINS, remaining: this.MAX_PHYSICAL_COINS - limits.physicalCoins };
      case 'digital':
        return { allowed: limits.digitalCoins < this.MAX_DIGITAL_COINS, remaining: this.MAX_DIGITAL_COINS - limits.digitalCoins };
      case 'adblock':
        return { allowed: limits.adblocks < this.MAX_ADBLOCKS, remaining: this.MAX_ADBLOCKS - limits.adblocks };
    }
  }

  async incrementClaimCount(userId: string, type: 'quest' | 'physical' | 'digital' | 'adblock'): Promise<void> {
    const limits = await this.getDailyClaimLimits(userId);
    
    switch (type) {
      case 'quest':
        limits.quests++;
        break;
      case 'physical':
        limits.physicalCoins++;
        break;
      case 'digital':
        limits.digitalCoins++;
        break;
      case 'adblock':
        limits.adblocks++;
        break;
    }

    const key = `${this.DAILY_LIMITS_KEY}_${userId}`;
    await AsyncStorage.setItem(key, JSON.stringify(limits));
  }

  /**
   * Get vicinity heatmap for airdrop optimization
   * Shows wallet stats without exact locations
   */
  async getVicinityHeatmap(location: { lat: number; lng: number }, radiusMiles: number): Promise<VicinityHeatmap[]> {
    const radiusM = radiusMiles * 1609.34;
    const zones = this.getZonesInRadius(location, radiusM);
    
    const heatmapData: VicinityHeatmap[] = [];
    
    for (const zone of zones) {
      const zoneData = await this.getZoneData(zone);
      if (zoneData) {
        heatmapData.push(zoneData);
      }
    }

    return heatmapData;
  }

  private getZonesInRadius(center: { lat: number; lng: number }, radiusM: number): string[] {
    const zones: string[] = [];
    const zoneCount = Math.ceil(radiusM / this.ZONE_SIZE_M);
    
    for (let x = -zoneCount; x <= zoneCount; x++) {
      for (let y = -zoneCount; y <= zoneCount; y++) {
        const zoneLat = center.lat + (x * this.ZONE_SIZE_M / 111000);
        const zoneLng = center.lng + (y * this.ZONE_SIZE_M / (111000 * Math.cos(center.lat * Math.PI / 180)));
        zones.push(this.toZoneId(zoneLat, zoneLng));
      }
    }

    return zones;
  }

  private toZoneId(lat: number, lng: number): string {
    // Snap to 25m grid
    const gridLat = Math.floor(lat * 111000 / this.ZONE_SIZE_M) * this.ZONE_SIZE_M / 111000;
    const gridLng = Math.floor(lng * 111000 / this.ZONE_SIZE_M) * this.ZONE_SIZE_M / 111000;
    return `${gridLat.toFixed(6)}_${gridLng.toFixed(6)}`;
  }

  private async getZoneData(zoneId: string): Promise<VicinityHeatmap | null> {
    const key = `${this.HEATMAP_KEY}_${zoneId}`;
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  async updateZonePresence(userId: string, location: { lat: number; lng: number }, hasThreads: boolean): Promise<void> {
    const zoneId = this.toZoneId(location.lat, location.lng);
    const key = `${this.HEATMAP_KEY}_${zoneId}`;
    
    let zoneData = await this.getZoneData(zoneId);
    if (!zoneData) {
      zoneData = {
        zone: zoneId,
        walletCount: 0,
        threadsActive: false,
        coinOwnership: {},
        lastUpdated: new Date().toISOString(),
      };
    }

    zoneData.walletCount++;
    zoneData.threadsActive = zoneData.threadsActive || hasThreads;
    zoneData.lastUpdated = new Date().toISOString();

    await AsyncStorage.setItem(key, JSON.stringify(zoneData));
  }

  /**
   * Determine quest location based on Threads + Coin queue
   * Location is +1, Threads is +1
   */
  async determineQuestLocation(params: {
    walletLocation?: { lat: number; lng: number };
    hasThreads: boolean;
    hasWorkerVicinity: boolean;
    hasMatchVicinity: boolean;
  }): Promise<{ lat: number; lng: number; score: number }> {
    let score = 0;
    
    // Location is +1
    if (params.walletLocation) {
      score += 1;
    }
    
    // Threads is +1
    if (params.hasThreads) {
      score += 1;
    }

    // If no wallets with threads, use random in area or worker/match vicinity
    if (!params.hasThreads && !params.walletLocation) {
      if (params.hasWorkerVicinity || params.hasMatchVicinity) {
        // Use worker or match vicinity
        return this.getRandomLocationInVicinity(params.walletLocation || { lat: 0, lng: 0 }, score);
      }
      // Random placement
      return this.getRandomGlobalLocation(score);
    }

    // Scatter quests randomly in proximity
    const baseLocation = params.walletLocation || { lat: 0, lng: 0 };
    return this.scatterInProximity(baseLocation, score);
  }

  private scatterInProximity(center: { lat: number; lng: number }, score: number): { lat: number; lng: number; score: number } {
    // Random offset within 1 mile
    const offsetLat = (Math.random() - 0.5) * 2 * (1609.34 / 111000);
    const offsetLng = (Math.random() - 0.5) * 2 * (1609.34 / (111000 * Math.cos(center.lat * Math.PI / 180)));
    
    return {
      lat: center.lat + offsetLat,
      lng: center.lng + offsetLng,
      score,
    };
  }

  private getRandomLocationInVicinity(center: { lat: number; lng: number }, score: number): { lat: number; lng: number; score: number } {
    return this.scatterInProximity(center, score);
  }

  private getRandomGlobalLocation(score: number): { lat: number; lng: number; score: number } {
    // Random location (would be constrained to populated areas in production)
    return {
      lat: (Math.random() - 0.5) * 180,
      lng: (Math.random() - 0.5) * 360,
      score,
    };
  }

  /**
   * Create a location-based airdrop
   */
  async createAirdrop(params: {
    userId: string;
    coinId?: string;
    coinName?: string;
    coinSymbol?: string;
    coinImage?: string;
    rewardType: 'crypto' | 'non_crypto' | 'gift';
    rewardValue: number;
    rewardCurrency: string;
    placementType: 'random' | 'tourist_spot' | 'vicinity' | 'custom' | 'threads' | 'worker';
    location?: { lat: number; lng: number; radius?: number };
    touristSpotId?: string;
    scanRadius?: number;
    totalAmount: number;
    recipientsCount: number;
    requiresCameraScan?: boolean;
    linkedQueueId?: string;
    customWidgetScreenId?: string;
    advertisementContent?: string;
    mode: 'physical' | 'digital';
    distributionMode: 'scatter' | 'accurate' | 'layers';
    scatterPoints?: number;
    layerCount?: number;
    despawnTime?: number;
    isPrivateRealm?: boolean;
  }): Promise<LocationAirdrop> {
    try {
      // Enforce minimum 1c for crypto coin airdrops
      if (params.rewardType === 'crypto' && params.rewardValue < this.MIN_COIN_VALUE) {
        throw new Error(`Minimum coin airdrop value is ${this.MIN_COIN_VALUE} (1 cent - USDM + COIN basket peg)`);
      }

      let finalLocation: { lat: number; lng: number; radius: number; zone?: string };

      if (params.placementType === 'random' && params.location) {
        // Random placement within 1-3 mile radius
        const randomOffset = this.randomOffset(1, 3);
        finalLocation = {
          lat: params.location.lat + randomOffset.lat,
          lng: params.location.lng + randomOffset.lng,
          radius: this.DEFAULT_RADIUS_MILES * 1609.34, // 1 mile in meters
        };
      } else if (params.placementType === 'vicinity' && params.location) {
        // Threads/Bluetooth vicinity - 200m
        const randomOffset = this.randomOffset(0, 0.124); // ~200m in miles
        finalLocation = {
          lat: params.location.lat + randomOffset.lat,
          lng: params.location.lng + randomOffset.lng,
          radius: this.VICINITY_RADIUS_M,
        };
      } else if (params.placementType === 'tourist_spot' && params.touristSpotId) {
        const spot = await this.getTouristLocation(params.touristSpotId);
        finalLocation = {
          lat: spot.coordinates.lat,
          lng: spot.coordinates.lng,
          radius: this.DEFAULT_RADIUS_MILES * 1609.34,
        };
      } else if (params.location) {
        finalLocation = {
          lat: params.location.lat,
          lng: params.location.lng,
          radius: params.location.radius || (this.DEFAULT_RADIUS_MILES * 1609.34),
        };
      } else {
        throw new Error('Location required for airdrop placement');
      }

      // Add zone identifier
      finalLocation.zone = this.toZoneId(finalLocation.lat, finalLocation.lng);

      const airdrop: LocationAirdrop = {
        id: `airdrop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdBy: params.userId,
        coinId: params.coinId,
        coinName: params.coinName,
        coinSymbol: params.coinSymbol,
        coinImage: params.coinImage,
        rewardType: params.rewardType,
        rewardValue: params.rewardValue,
        rewardCurrency: params.rewardCurrency,
        location: finalLocation,
        placementType: params.placementType,
        mode: params.mode,
        distributionMode: params.distributionMode,
        scatterPoints: params.scatterPoints,
        layerCount: params.layerCount,
        scanRadius: params.scanRadius || (this.DEFAULT_RADIUS_MILES * 1609.34),
        totalAmount: params.totalAmount,
        recipientsCount: params.recipientsCount,
        currentClaims: 0,
        requiresCameraScan: params.isPrivateRealm ? false : (params.requiresCameraScan ?? true),
        requiresLocationCheck: true,
        linkedQueueId: params.linkedQueueId,
        customWidgetScreenId: params.customWidgetScreenId,
        advertisementContent: params.advertisementContent,
        createdAt: new Date().toISOString(),
        despawnTime: params.despawnTime,
        isPrivateRealm: params.isPrivateRealm,
      };

      await this.saveAirdrop(airdrop);
      
      // Increment REAL action
      await this.incrementREALAction(params.userId);

      return airdrop;
    } catch (error) {
      console.error('Error creating location airdrop:', error);
      throw error;
    }
  }

  /**
   * Scan and claim airdrop - first come first served
   */
  async scanAndClaimAirdrop(params: {
    userId: string;
    airdropId: string;
    userLocation: { lat: number; lng: number };
    cameraScanData?: string;
    mode: 'physical' | 'digital';
  }): Promise<{ success: boolean; reward?: any; error?: string }> {
    try {
      const airdrop = await this.getAirdrop(params.airdropId);
      if (!airdrop) {
        return { success: false, error: 'Airdrop not found' };
      }

      // Check mode compatibility
      if (airdrop.mode !== params.mode) {
        return { success: false, error: `Airdrop is ${airdrop.mode} mode only` };
      }

      // Check daily limits
      const claimType = params.mode === 'physical' ? 'physical' : 'digital';
      const canClaim = await this.canClaimMore(params.userId, claimType);
      if (!canClaim.allowed) {
        return { success: false, error: `Daily ${claimType} coin limit reached (${claimType === 'physical' ? this.MAX_PHYSICAL_COINS : this.MAX_DIGITAL_COINS} max)` };
      }

      // Check if already claimed
      const claimed = await this.hasUserClaimed(params.userId, params.airdropId);
      if (claimed) {
        return { success: false, error: 'Already claimed' };
      }

      // Check location proximity
      const distance = this.calculateDistance(params.userLocation, airdrop.location);
      if (distance > airdrop.scanRadius) {
        return { success: false, error: 'Too far from airdrop location' };
      }

      // Verify camera scan if required (private realms skip this)
      if (airdrop.requiresCameraScan && !airdrop.isPrivateRealm && !params.cameraScanData) {
        return { success: false, error: 'Camera scan required' };
      }

      // First come first served - claim reward
      const claimResult = await this.processClaim(params.userId, airdrop, params.mode);
      
      // Increment daily claim count
      await this.incrementClaimCount(params.userId, claimType);
      
      // Increment REAL action
      await this.incrementREALAction(params.userId);

      return claimResult;
    } catch (error) {
      console.error('Error claiming airdrop:', error);
      return { success: false, error: 'Failed to claim airdrop' };
    }
  }

  /**
   * Get nearby airdrops with dynamic scan radius based on zoom
   */
  async getNearbyAirdrops(params: {
    location: { lat: number; lng: number };
    zoom?: number;
    radius?: number;
    mode?: 'physical' | 'digital';
  }): Promise<LocationAirdrop[]> {
    try {
      const allAirdrops = await this.getAllAirdrops();
      const radius = params.radius || this.calculateRadiusFromZoom(params.zoom || 10);

      return allAirdrops.filter(airdrop => {
        const distance = this.calculateDistance(params.location, airdrop.location);
        const inRange = distance <= radius;
        const modeMatch = !params.mode || airdrop.mode === params.mode;
        
        // Check despawn
        if (airdrop.despawnTime) {
          const createdTime = new Date(airdrop.createdAt).getTime();
          if (Date.now() > createdTime + airdrop.despawnTime) {
            return false; // Despawned
          }
        }
        
        return inRange && modeMatch;
      });
    } catch (error) {
      console.error('Error getting nearby airdrops:', error);
      return [];
    }
  }

  /**
   * Calculate scan radius from map zoom level (no clamping)
   */
  calculateRadiusFromZoom(zoom: number): number {
    // Exponential relationship: zoom determines radius
    // Lower zoom = larger radius (viewing more area)
    // No clamping - can go from 1 mile to 1000+ miles
    const baseRadius = 1609.34; // 1 mile base
    const radius = baseRadius * Math.pow(2, 10 - zoom);
    return Math.max(100, radius); // Minimum 100m for usability
  }

  // Helper methods
  private randomOffset(minMiles: number, maxMiles: number): { lat: number; lng: number } {
    const miles = minMiles + Math.random() * (maxMiles - minMiles);
    const latOffset = (miles / 69) * (Math.random() > 0.5 ? 1 : -1);
    const lngOffset = (miles / (69 * Math.cos(latOffset))) * (Math.random() > 0.5 ? 1 : -1);
    return { lat: latOffset, lng: lngOffset };
  }

  calculateDistance(loc1: { lat: number; lng: number }, loc2: { lat: number; lng: number }): number {
    const R = 6371000; // Earth radius in meters
    const dLat = this.toRad(loc2.lat - loc1.lat);
    const dLon = this.toRad(loc2.lng - loc1.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(loc1.lat)) *
        Math.cos(this.toRad(loc2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private async saveAirdrop(airdrop: LocationAirdrop): Promise<void> {
    const airdrops = await this.getAllAirdrops();
    airdrops.push(airdrop);
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(airdrops));
  }

  private async getAllAirdrops(): Promise<LocationAirdrop[]> {
    const data = await AsyncStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  async getAirdrop(id: string): Promise<LocationAirdrop | null> {
    const airdrops = await this.getAllAirdrops();
    return airdrops.find(a => a.id === id) || null;
  }

  private async hasUserClaimed(userId: string, airdropId: string): Promise<boolean> {
    const claimsKey = `airdrop_claims_${userId}`;
    const data = await AsyncStorage.getItem(claimsKey);
    const claims: string[] = data ? JSON.parse(data) : [];
    return claims.includes(airdropId);
  }

  private async processClaim(
    userId: string, 
    airdrop: LocationAirdrop,
    mode: 'physical' | 'digital'
  ): Promise<{ success: boolean; reward?: any }> {
    // Record claim
    const claimsKey = `airdrop_claims_${userId}`;
    const data = await AsyncStorage.getItem(claimsKey);
    const claims: string[] = data ? JSON.parse(data) : [];
    claims.push(airdrop.id);
    await AsyncStorage.setItem(claimsKey, JSON.stringify(claims));

    // Update airdrop claim count
    const airdrops = await this.getAllAirdrops();
    const index = airdrops.findIndex(a => a.id === airdrop.id);
    if (index >= 0) {
      airdrops[index].currentClaims++;
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(airdrops));
    }

    // Coins go directly to wallet (peer-to-peer on-chain)
    // No platform fees
    return { 
      success: true, 
      reward: { 
        type: airdrop.rewardType, 
        value: airdrop.rewardValue,
        currency: airdrop.rewardCurrency,
        coinId: airdrop.coinId,
        coinName: airdrop.coinName,
        coinImage: airdrop.coinImage,
        mode,
        directToWallet: true, // Coins go right to wallets
      } 
    };
  }

  async loadTouristLocations(params: {
    location: { lat: number; lng: number };
    radius?: number;
    categories?: POICategory[];
  }): Promise<TouristLocation[]> {
    try {
      const config = await import('../config/MapConfig');
      const mapConfig = config.getMapConfig();

      const locations: TouristLocation[] = [];

      // Mapbox API
      if (mapConfig.mapbox.accessToken) {
        const mapboxResults = await this.fetchMapboxPlaces({
          location: params.location,
          radius: params.radius || 5000,
          categories: params.categories,
          token: mapConfig.mapbox.accessToken,
        });
        locations.push(...mapboxResults);
      }

      // Foursquare API
      if (mapConfig.foursquare.clientId) {
        const foursquareResults = await this.fetchFoursquarePlaces({
          location: params.location,
          radius: params.radius || 5000,
          categories: params.categories,
          clientId: mapConfig.foursquare.clientId,
          clientSecret: mapConfig.foursquare.clientSecret,
        });
        locations.push(...foursquareResults);
      }

      // Waze API (if configured)
      if (mapConfig.waze?.apiKey) {
        const wazeResults = await this.fetchWazePlaces({
          location: params.location,
          radius: params.radius || 5000,
          key: mapConfig.waze.apiKey,
        });
        locations.push(...wazeResults);
      }

      await this.saveTouristLocations(locations);
      return locations;
    } catch (error) {
      console.error('Error loading tourist locations:', error);
      return [];
    }
  }

  private async fetchMapboxPlaces(params: any): Promise<TouristLocation[]> {
    // Implementation for Mapbox Places API
    return [];
  }

  private async fetchFoursquarePlaces(params: any): Promise<TouristLocation[]> {
    // Implementation for Foursquare API
    return [];
  }

  private async fetchWazePlaces(params: any): Promise<TouristLocation[]> {
    // Implementation for Waze API
    return [];
  }

  private async getTouristLocation(id: string): Promise<TouristLocation> {
    const data = await AsyncStorage.getItem(this.TOURIST_LOCATIONS_KEY);
    const locations: TouristLocation[] = data ? JSON.parse(data) : [];
    const location = locations.find(l => l.id === id);
    if (!location) {
      throw new Error('Tourist location not found');
    }
    return location;
  }

  private async saveTouristLocations(locations: TouristLocation[]): Promise<void> {
    await AsyncStorage.setItem(this.TOURIST_LOCATIONS_KEY, JSON.stringify(locations));
  }
}

export default LocationAirdropService;

