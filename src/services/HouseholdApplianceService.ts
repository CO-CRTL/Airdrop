/**
 * Household Appliance Service
 * 
 * Tracks household appliances and IoT devices that earn QP
 * - Smart thermostats, lights, appliances
 * - Energy efficiency tracking
 * - Usage-based QP rewards
 * - Integration with QualityPointsService
 */

import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import QualityPointsService, { ContentType } from './QualityPointsService';

const client = generateClient<Schema>();

export type ApplianceType = 
  | 'thermostat' 
  | 'smart_light' 
  | 'washing_machine' 
  | 'refrigerator' 
  | 'dishwasher' 
  | 'air_conditioner' 
  | 'smart_plug' 
  | 'solar_panel' 
  | 'ev_charger' 
  | 'smart_meter'
  | 'water_heater'
  | 'oven'
  | 'dryer';

export interface HouseholdAppliance {
  id: string;
  userId: string;
  name: string;
  type: ApplianceType;
  brand?: string;
  model?: string;
  deviceId?: string; // IoT device identifier
  isConnected: boolean;
  lastSync?: Date;
  totalEnergySaved?: number; // kWh
  totalQPEarned: number;
  efficiency: number; // 0-100%
  status: 'active' | 'idle' | 'offline' | 'maintenance';
  metadata?: {
    apiKey?: string;
    integration?: 'smartthings' | 'homekit' | 'alexa' | 'google' | 'custom';
    location?: string;
  };
}

export interface ApplianceActivity {
  id: string;
  applianceId: string;
  userId: string;
  activityType: 'energy_saved' | 'efficient_use' | 'off_peak_use' | 'maintenance' | 'data_shared';
  qpEarned: number;
  energySaved?: number; // kWh
  timestamp: Date;
  metadata?: any;
}

export interface ApplianceEarning {
  applianceId: string;
  applianceName: string;
  qpEarned: number;
  energySaved: number;
  period: 'daily' | 'weekly' | 'monthly';
}

class HouseholdApplianceService {
  private static instance: HouseholdApplianceService;
  private appliances: Map<string, HouseholdAppliance> = new Map();
  private activities: Map<string, ApplianceActivity[]> = new Map();

  // QP multipliers based on appliance type and efficiency
  private readonly QP_MULTIPLIERS: Record<ApplianceType, number> = {
    'thermostat': 1.5, // Energy savings
    'smart_light': 1.2, // Efficiency
    'washing_machine': 1.0,
    'refrigerator': 1.3, // Continuous efficiency
    'dishwasher': 1.1,
    'air_conditioner': 2.0, // High energy potential
    'smart_plug': 1.0,
    'solar_panel': 3.0, // Renewable energy
    'ev_charger': 2.5, // EV infrastructure
    'smart_meter': 1.5, // Data collection
    'water_heater': 1.4,
    'oven': 1.0,
    'dryer': 1.1,
  };

  private constructor() {}

  public static getInstance(): HouseholdApplianceService {
    if (!HouseholdApplianceService.instance) {
      HouseholdApplianceService.instance = new HouseholdApplianceService();
    }
    return HouseholdApplianceService.instance;
  }

  /**
   * Register a new household appliance
   */
  async registerAppliance(params: {
    userId: string;
    name: string;
    type: ApplianceType;
    brand?: string;
    model?: string;
    deviceId?: string;
    integration?: 'smartthings' | 'homekit' | 'alexa' | 'google' | 'custom';
    apiKey?: string;
    location?: string;
  }): Promise<{ success: boolean; appliance?: HouseholdAppliance; error?: string }> {
    try {
      const appliance: HouseholdAppliance = {
        id: `appliance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: params.userId,
        name: params.name,
        type: params.type,
        brand: params.brand,
        model: params.model,
        deviceId: params.deviceId,
        isConnected: true,
        lastSync: new Date(),
        totalEnergySaved: 0,
        totalQPEarned: 0,
        efficiency: 75, // Default efficiency
        status: 'active',
        metadata: {
          apiKey: params.apiKey,
          integration: params.integration,
          location: params.location,
        },
      };

      // Save to database
      await this.saveAppliance(appliance);
      this.appliances.set(appliance.id, appliance);

      return { success: true, appliance };
    } catch (error) {
      console.error('Error registering appliance:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register appliance',
      };
    }
  }

  /**
   * Record appliance activity and earn QP
   */
  async recordActivity(params: {
    userId: string;
    applianceId: string;
    activityType: 'energy_saved' | 'efficient_use' | 'off_peak_use' | 'maintenance' | 'data_shared';
    energySaved?: number; // kWh
    efficiency?: number; // 0-100%
    metadata?: any;
  }): Promise<{ qpEarned: number; totalQP: number }> {
    try {
      const appliance = this.appliances.get(params.applianceId) || 
        await this.getAppliance(params.applianceId);
      
      if (!appliance) {
        throw new Error('Appliance not found');
      }

      // Calculate QP based on activity type
      let baseQP = 0;
      let qualityTier: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' = 'I';

      switch (params.activityType) {
        case 'energy_saved':
          // 1 kWh saved = 1 QP (base), multiplied by appliance type
          baseQP = Math.floor((params.energySaved || 0) * this.QP_MULTIPLIERS[appliance.type]);
          qualityTier = this.determineTierFromQP(baseQP);
          break;
        
        case 'efficient_use':
          // Efficiency-based QP (higher efficiency = more QP)
          const efficiency = params.efficiency || appliance.efficiency;
          baseQP = Math.floor(efficiency / 10) * this.QP_MULTIPLIERS[appliance.type];
          qualityTier = this.determineTierFromQP(baseQP);
          appliance.efficiency = efficiency;
          break;
        
        case 'off_peak_use':
          // Bonus QP for off-peak usage (reduces grid strain)
          baseQP = 5 * this.QP_MULTIPLIERS[appliance.type];
          qualityTier = 'V';
          break;
        
        case 'maintenance':
          // Maintenance activities earn QP
          baseQP = 10 * this.QP_MULTIPLIERS[appliance.type];
          qualityTier = 'VI';
          break;
        
        case 'data_shared':
          // Sharing usage data for grid optimization
          baseQP = 3 * this.QP_MULTIPLIERS[appliance.type];
          qualityTier = 'III';
          break;
      }

      // Record activity
      const activity: ApplianceActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        applianceId: params.applianceId,
        userId: params.userId,
        activityType: params.activityType,
        qpEarned: baseQP,
        energySaved: params.energySaved,
        timestamp: new Date(),
        metadata: params.metadata,
      };

      // Update appliance stats
      appliance.totalQPEarned += baseQP;
      appliance.totalEnergySaved = (appliance.totalEnergySaved || 0) + (params.energySaved || 0);
      appliance.lastSync = new Date();

      await this.saveActivity(activity);
      await this.saveAppliance(appliance);

      // Record QP in QualityPointsService (Manual pillar)
      const qpService = QualityPointsService.getInstance();
      await qpService.recordManualInteraction({
        userId: params.userId,
        action: `appliance_${params.activityType}`,
        words: baseQP, // Use QP as "words" equivalent
        qualityTier,
        metadata: {
          applianceId: params.applianceId,
          applianceName: appliance.name,
          applianceType: appliance.type,
        },
      });

      return {
        qpEarned: baseQP,
        totalQP: appliance.totalQPEarned,
      };
    } catch (error) {
      console.error('Error recording appliance activity:', error);
      return { qpEarned: 0, totalQP: 0 };
    }
  }

  /**
   * Sync appliance data from IoT platform
   */
  async syncApplianceData(applianceId: string): Promise<{ success: boolean; qpEarned?: number }> {
    try {
      const appliance = this.appliances.get(applianceId) || 
        await this.getAppliance(applianceId);
      
      if (!appliance || !appliance.metadata?.apiKey) {
        return { success: false };
      }

      // Fetch data from IoT platform (SmartThings, HomeKit, etc.)
      const data = await this.fetchApplianceData(appliance);
      
      if (!data) {
        return { success: false };
      }

      // Calculate energy savings and efficiency
      const energySaved = data.energySaved || 0;
      const efficiency = data.efficiency || appliance.efficiency;
      const isOffPeak = data.isOffPeak || false;

      let totalQPEarned = 0;

      // Record energy saved
      if (energySaved > 0) {
        const result = await this.recordActivity({
          userId: appliance.userId,
          applianceId,
          activityType: 'energy_saved',
          energySaved,
        });
        totalQPEarned += result.qpEarned;
      }

      // Record efficient use
      if (efficiency > appliance.efficiency) {
        const result = await this.recordActivity({
          userId: appliance.userId,
          applianceId,
          activityType: 'efficient_use',
          efficiency,
        });
        totalQPEarned += result.qpEarned;
      }

      // Record off-peak usage bonus
      if (isOffPeak) {
        const result = await this.recordActivity({
          userId: appliance.userId,
          applianceId,
          activityType: 'off_peak_use',
        });
        totalQPEarned += result.qpEarned;
      }

      appliance.lastSync = new Date();
      await this.saveAppliance(appliance);

      return { success: true, qpEarned: totalQPEarned };
    } catch (error) {
      console.error('Error syncing appliance data:', error);
      return { success: false };
    }
  }

  /**
   * Get user's appliances
   */
  async getUserAppliances(userId: string): Promise<HouseholdAppliance[]> {
    try {
      const { data: appliances } = await client.models.HouseholdAppliance.list({
        filter: { userId: { eq: userId } },
      } as any);

      return (appliances || []).map(this.mapDbAppliance);
    } catch (error) {
      console.error('Error getting user appliances:', error);
      return [];
    }
  }

  /**
   * Get appliance earnings summary
   */
  async getApplianceEarnings(userId: string, period: 'daily' | 'weekly' | 'monthly' = 'daily'): Promise<ApplianceEarning[]> {
    try {
      const appliances = await this.getUserAppliances(userId);
      const now = new Date();
      const startDate = this.getPeriodStart(now, period);

      const earnings: ApplianceEarning[] = [];

      for (const appliance of appliances) {
        const activities = await this.getApplianceActivities(appliance.id, startDate);
        const totalQP = activities.reduce((sum, a) => sum + a.qpEarned, 0);
        const totalEnergy = activities.reduce((sum, a) => sum + (a.energySaved || 0), 0);

        earnings.push({
          applianceId: appliance.id,
          applianceName: appliance.name,
          qpEarned: totalQP,
          energySaved: totalEnergy,
          period,
        });
      }

      return earnings.sort((a, b) => b.qpEarned - a.qpEarned);
    } catch (error) {
      console.error('Error getting appliance earnings:', error);
      return [];
    }
  }

  // Private helper methods

  private determineTierFromQP(qp: number): 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' {
    if (qp >= 50) return 'VII';
    if (qp >= 30) return 'VI';
    if (qp >= 20) return 'V';
    if (qp >= 10) return 'IV';
    if (qp >= 5) return 'III';
    if (qp >= 2) return 'II';
    return 'I';
  }

  private async fetchApplianceData(appliance: HouseholdAppliance): Promise<{
    energySaved?: number;
    efficiency?: number;
    isOffPeak?: boolean;
  } | null> {
    // TODO: Integrate with actual IoT platforms (SmartThings, HomeKit, Alexa, Google Home)
    // This is a placeholder that simulates data fetching
    try {
      // Example integration with SmartThings
      if (appliance.metadata?.integration === 'smartthings' && appliance.deviceId) {
        // const response = await fetch(`https://api.smartthings.com/v1/devices/${appliance.deviceId}/status`, {
        //   headers: { 'Authorization': `Bearer ${appliance.metadata.apiKey}` },
        // });
        // const data = await response.json();
        // return { energySaved: data.energySaved, efficiency: data.efficiency, isOffPeak: data.isOffPeak };
      }

      // Simulate data for now
      return {
        energySaved: Math.random() * 2, // 0-2 kWh
        efficiency: 75 + Math.random() * 20, // 75-95%
        isOffPeak: Math.random() > 0.5,
      };
    } catch (error) {
      console.error('Error fetching appliance data:', error);
      return null;
    }
  }

  private async getAppliance(applianceId: string): Promise<HouseholdAppliance | null> {
    try {
      const { data: appliances } = await client.models.HouseholdAppliance.list({
        filter: { id: { eq: applianceId } },
      } as any);

      if (appliances && appliances.length > 0) {
        return this.mapDbAppliance(appliances[0] as any);
      }
      return null;
    } catch (error) {
      console.error('Error getting appliance:', error);
      return null;
    }
  }

  private async getApplianceActivities(
    applianceId: string,
    startDate: Date
  ): Promise<ApplianceActivity[]> {
    try {
      const { data: activities } = await client.models.ApplianceActivity.list({
        filter: {
          applianceId: { eq: applianceId },
          timestamp: { ge: startDate.toISOString() },
        },
      } as any);

      return (activities || []).map(this.mapDbActivity);
    } catch (error) {
      console.error('Error getting appliance activities:', error);
      return [];
    }
  }

  private getPeriodStart(now: Date, period: 'daily' | 'weekly' | 'monthly'): Date {
    const start = new Date(now);
    switch (period) {
      case 'daily':
        start.setHours(0, 0, 0, 0);
        break;
      case 'weekly':
        start.setDate(start.getDate() - 7);
        break;
      case 'monthly':
        start.setMonth(start.getMonth() - 1);
        break;
    }
    return start;
  }

  private async saveAppliance(appliance: HouseholdAppliance): Promise<void> {
    try {
      await client.models.HouseholdAppliance.upsert({
        id: appliance.id,
        userId: appliance.userId,
        name: appliance.name,
        type: appliance.type,
        brand: appliance.brand,
        model: appliance.model,
        deviceId: appliance.deviceId,
        isConnected: appliance.isConnected,
        lastSync: appliance.lastSync?.toISOString(),
        totalEnergySaved: appliance.totalEnergySaved || 0,
        totalQPEarned: appliance.totalQPEarned,
        efficiency: appliance.efficiency,
        status: appliance.status,
      } as any);
    } catch (error) {
      console.error('Error saving appliance:', error);
    }
  }

  private async saveActivity(activity: ApplianceActivity): Promise<void> {
    try {
      await client.models.ApplianceActivity.create({
        id: activity.id,
        applianceId: activity.applianceId,
        userId: activity.userId,
        activityType: activity.activityType,
        qpEarned: activity.qpEarned,
        energySaved: activity.energySaved,
        timestamp: activity.timestamp.toISOString(),
      } as any);
    } catch (error) {
      console.error('Error saving activity:', error);
    }
  }

  private mapDbAppliance(dbAppliance: any): HouseholdAppliance {
    return {
      id: dbAppliance.id,
      userId: dbAppliance.userId,
      name: dbAppliance.name,
      type: dbAppliance.type as ApplianceType,
      brand: dbAppliance.brand,
      model: dbAppliance.model,
      deviceId: dbAppliance.deviceId,
      isConnected: dbAppliance.isConnected || false,
      lastSync: dbAppliance.lastSync ? new Date(dbAppliance.lastSync) : undefined,
      totalEnergySaved: dbAppliance.totalEnergySaved || 0,
      totalQPEarned: dbAppliance.totalQPEarned || 0,
      efficiency: dbAppliance.efficiency || 75,
      status: dbAppliance.status || 'active',
      metadata: dbAppliance.metadata,
    };
  }

  private mapDbActivity(dbActivity: any): ApplianceActivity {
    return {
      id: dbActivity.id,
      applianceId: dbActivity.applianceId,
      userId: dbActivity.userId,
      activityType: dbActivity.activityType,
      qpEarned: dbActivity.qpEarned || 0,
      energySaved: dbActivity.energySaved,
      timestamp: new Date(dbActivity.timestamp),
      metadata: dbActivity.metadata,
    };
  }
}

export default HouseholdApplianceService;

