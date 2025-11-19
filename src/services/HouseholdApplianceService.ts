/**
 * Household Appliance Service
 * 
 * Power-based QP earning system with:
 * - 1W = 1 QP is based on energy consumed
 * - Base QP = Watts / 10 (round number)
 * - Green bonus: +20% exact (no rounding down)
 * - Energy variable ranges: Bonus based on AMP/Volt/Watts
 * - Final rate: 1 decimal place precision (e.g., 17.1 QP/min)
 * - Check-in integration (pull from providers)
 * - On-chain validation via CONTRIBUTING transactions
 * - Shutdown tracking
 * 
 * Core Principle: Whether human done manually with walking, clicking, typing or machine,
 * Energy = Currency. All energy consumption contributes to QP.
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
  | 'water_generator'
  | 'ev_charger' 
  | 'smart_meter'
  | 'water_heater'
  | 'oven'
  | 'dryer'
  | 'laptop_charger'
  | 'kettle';

export interface ApplianceState {
  applianceId: string;
  isActive: boolean;
  lastActiveStart?: Date;
  lastActiveEnd?: Date;
  currentSessionMinutes?: number;
  lastOnChainValidation?: string;
}

export interface HouseholdAppliance {
  id: string;
  userId: string;
  name: string;
  type: ApplianceType;
  brand: string; // REQUIRED
  model: string; // REQUIRED
  deviceId?: string;
  isConnected: boolean;
  lastSync?: Date;
  totalQPEarned: number;
  isGreenSource: boolean;
  activeMinutes: number;
  
  // Energy specifications
  powerWatts: number;
  voltage: number;
  amperage: number; // Calculated if not provided: watts / voltage
  
  // Current QP rate (1 decimal place)
  currentQPRate: number; // QP per minute
  
  // State tracking
  currentState: ApplianceState;
  
  // Validation
  lastValidatedAt?: Date;
  lastValidationTxHash?: string;
  
  efficiency: number;
  status: 'active' | 'idle' | 'offline' | 'maintenance';
  metadata?: {
    apiKey?: string;
    integration?: 'smartthings' | 'homekit' | 'alexa' | 'google' | 'custom';
    location?: string;
    powerSource?: 'grid' | 'solar' | 'battery' | 'hybrid';
  };
}

export interface ApplianceActivity {
  id: string;
  applianceId: string;
  userId: string;
  activityType: 'active_time' | 'efficient_use' | 'off_peak_use' | 'maintenance' | 'data_shared';
  qpEarned: number; // NO DECIMALS - always whole numbers
  minutesActive?: number;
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

// Brand/Model Power Database
interface PowerSpecs {
  watts: number;
  voltage: number;
  amperage?: number;
  typicalUsageMinutes?: number;
}

class HouseholdApplianceService {
  private static instance: HouseholdApplianceService;
  private appliances: Map<string, HouseholdAppliance> = new Map();
  private activities: Map<string, ApplianceActivity[]> = new Map();

  // Power Database: Brand → Model → Specs
  private readonly POWER_DATABASE: Record<string, Record<string, PowerSpecs>> = {
    'Apple': {
      'MacBook Pro 16" 2021': { watts: 140, voltage: 110, amperage: 1.27 },
      'MacBook Pro 16" 2023': { watts: 140, voltage: 110, amperage: 1.27 },
      'MacBook Pro 14" 2021': { watts: 96, voltage: 110, amperage: 0.87 },
      'MacBook Pro 14" 2023': { watts: 96, voltage: 110, amperage: 0.87 },
      'MacBook Air M1': { watts: 30, voltage: 110, amperage: 0.27 },
      'MacBook Air M2': { watts: 35, voltage: 110, amperage: 0.32 },
      'iPad Pro 12.9"': { watts: 18, voltage: 110, amperage: 0.16 },
      'iPhone 15 Pro Max': { watts: 27, voltage: 110, amperage: 0.25 },
      'iPhone 15 Pro': { watts: 27, voltage: 110, amperage: 0.25 },
    },
    'Dell': {
      'XPS 15 9530': { watts: 130, voltage: 110, amperage: 1.18 },
      'XPS 13': { watts: 65, voltage: 110, amperage: 0.59 },
      'Alienware m18': { watts: 330, voltage: 110, amperage: 3.0 },
      'Inspiron 15': { watts: 65, voltage: 110, amperage: 0.59 },
    },
    'Samsung': {
      'Galaxy S24 Ultra': { watts: 45, voltage: 110, amperage: 0.41 },
      'Galaxy Tab S9': { watts: 25, voltage: 110, amperage: 0.23 },
      'Galaxy Watch': { watts: 5, voltage: 110, amperage: 0.05 },
    },
    'Philips': {
      'Hue LED Bulb': { watts: 10, voltage: 110, amperage: 0.09 },
      'Hue LED Strip': { watts: 20, voltage: 110, amperage: 0.18 },
      'Smart Light': { watts: 12, voltage: 110, amperage: 0.11 },
    },
    'Breville': {
      'Smart Kettle': { watts: 2000, voltage: 110, amperage: 18.18 },
      'Coffee Maker': { watts: 1200, voltage: 110, amperage: 10.91 },
    },
    'LG': {
      'Front Load Washer': { watts: 500, voltage: 110, amperage: 4.55 },
      'Refrigerator': { watts: 150, voltage: 110, amperage: 1.36 },
      'Dishwasher': { watts: 1200, voltage: 110, amperage: 10.91 },
    },
    'Sony': {
      'PlayStation 5': { watts: 350, voltage: 110, amperage: 3.18 },
      'PlayStation 4': { watts: 165, voltage: 110, amperage: 1.5 },
    },
    'Microsoft': {
      'Xbox Series X': { watts: 315, voltage: 110, amperage: 2.86 },
      'Surface Laptop': { watts: 65, voltage: 110, amperage: 0.59 },
    },
  };

  private constructor() {}

  public static getInstance(): HouseholdApplianceService {
    if (!HouseholdApplianceService.instance) {
      HouseholdApplianceService.instance = new HouseholdApplianceService();
    }
    return HouseholdApplianceService.instance;
  }

  /**
   * Lookup power specifications from brand/model database
   */
  async lookupPowerSpecs(brand: string, model: string): Promise<PowerSpecs | null> {
    const brandLower = brand.toLowerCase();
    const modelLower = model.toLowerCase();
    
    // Search database
    for (const [dbBrand, models] of Object.entries(this.POWER_DATABASE)) {
      if (dbBrand.toLowerCase() === brandLower) {
        for (const [dbModel, specs] of Object.entries(models)) {
          if (dbModel.toLowerCase().includes(modelLower) || 
              modelLower.includes(dbModel.toLowerCase())) {
            return specs;
          }
        }
      }
    }
    
    return null;
  }

  /**
   * Register a new household appliance with power lookup
   */
  async registerAppliance(params: {
    userId: string;
    name: string;
    type: ApplianceType;
    brand: string; // REQUIRED
    model: string; // REQUIRED
    deviceId?: string;
    integration?: 'smartthings' | 'homekit' | 'alexa' | 'google' | 'custom';
    apiKey?: string;
    location?: string;
    isGreenSource?: boolean;
    // Manual override if not in database
    powerWatts?: number;
    voltage?: number;
    amperage?: number;
  }): Promise<{ success: boolean; appliance?: HouseholdAppliance; error?: string }> {
    try {
      // Lookup power specs from database
      let powerSpecs = await this.lookupPowerSpecs(params.brand, params.model);
      
      // Use manual override if provided
      if (params.powerWatts) {
        powerSpecs = {
          watts: params.powerWatts,
          voltage: params.voltage || 110,
          amperage: params.amperage || (params.powerWatts / (params.voltage || 110)),
        };
      }
      
      if (!powerSpecs) {
        return {
          success: false,
          error: `Power specifications not found for ${params.brand} ${params.model}. Please provide manual power specs (watts, voltage, amperage).`,
        };
      }

      // Calculate initial QP rate
      const initialQPRate = this.calculateQPPerMinuteFromSpecs(
        powerSpecs.watts,
        powerSpecs.voltage,
        powerSpecs.amperage || (powerSpecs.watts / powerSpecs.voltage),
        params.isGreenSource || false
      );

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
        totalQPEarned: 0,
        isGreenSource: params.isGreenSource || false,
        activeMinutes: 0,
        powerWatts: powerSpecs.watts,
        voltage: powerSpecs.voltage,
        amperage: powerSpecs.amperage || (powerSpecs.watts / powerSpecs.voltage),
        currentQPRate: initialQPRate,
        currentState: {
          applianceId: '',
          isActive: false,
        },
        efficiency: 75,
        status: 'active',
        metadata: {
          apiKey: params.apiKey,
          integration: params.integration,
          location: params.location,
          powerSource: params.isGreenSource ? 'solar' : 'grid',
        },
      };

      appliance.currentState.applianceId = appliance.id;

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
   * Calculate QP per minute with:
   * 1. Base QP (round number): Watts / 10
   * 2. Green bonus: +20% of base
   * 3. Energy variable ranges: Bonus based on AMP/Volt/Watts
   * Final rate: 1 decimal place precision
   */
  private calculateQPPerMinute(appliance: HouseholdAppliance): number {
    return this.calculateQPPerMinuteFromSpecs(
      appliance.powerWatts,
      appliance.voltage,
      appliance.amperage,
      appliance.isGreenSource
    );
  }

  private calculateQPPerMinuteFromSpecs(
    watts: number,
    volts: number,
    amps: number,
    isGreenSource: boolean
  ): number {
    // 1. Base QP = Watts / 10 (round number, no decimals)
    const baseQP = Math.floor(watts / 10);
    const baseQPWithDecimals = watts / 10; // Keep decimal for calculations
    
    // Minimum 1 QP per minute
    if (baseQP < 1) {
      return 1.0;
    }
    
    // 2. Green bonus: +20% of base (exact calculation)
    let greenBonus = 0;
    if (isGreenSource) {
      greenBonus = baseQPWithDecimals * 0.2; // Exact 20%
    }
    
    // 3. Energy variable ranges bonus
    const energyVariableBonus = this.calculateEnergyVariableBonus(watts, volts, amps);
    
    // Total QP per minute = base + green + energy variable
    // Keep 1 decimal place precision
    const totalQPPerMinute = baseQPWithDecimals + greenBonus + energyVariableBonus;
    
    // Round to 1 decimal place
    return Math.round(totalQPPerMinute * 10) / 10;
  }

  /**
   * Calculate energy variable bonus based on AMP/Volt/Watts ranges
   * Examples verified:
   * - MacBook Pro 16" (140W, 110V, 1.27A, Grid): 14.3 QP/min (base 14.0 + energy 0.3)
   * - MacBook Pro 16" (140W, 110V, 1.27A, Green): 17.1 QP/min (base 14.0 + green 2.8 + energy 0.3)
   * - Kettle (2000W, 110V, 18.18A, Grid): 201 QP/min (base 200.0 + energy 1.0)
   * - Kettle (2000W, 240V, 8.33A, Green): 241.3 QP/min (base 200.0 + green 40.0 + energy 1.3)
   */
  private calculateEnergyVariableBonus(watts: number, volts: number, amps: number): number {
    let bonus = 0;
    
    // Range 1: Amperage-based bonus
    if (amps >= 15) {
      bonus += 0.7; // High amperage (15A+) - e.g., Kettle 18.18A
    } else if (amps >= 10) {
      bonus += 0.5; // Medium-high amperage (10-15A)
    } else if (amps >= 5) {
      bonus += 0.3; // Medium amperage (5-10A) - e.g., Kettle 8.33A
    } else if (amps >= 2) {
      bonus += 0.1; // Low-medium amperage (2-5A)
    }
    // No bonus for amps < 2
    
    // Range 2: Voltage efficiency bonus
    if (volts >= 240) {
      bonus += 0.4; // High voltage (240V) - e.g., Kettle 240V
    } else if (volts >= 220) {
      bonus += 0.3; // Medium-high voltage (220V)
    } else if (volts >= 110) {
      bonus += 0.1; // Standard voltage (110V) - e.g., MacBook, Kettle 110V
    }
    // No bonus for volts < 110
    
    // Range 3: Power density bonus (Watts per Amp)
    const powerDensity = watts / amps;
    if (powerDensity >= 200) {
      bonus += 0.6; // Very high power density (200+ W/A) - e.g., Kettle 240V: 2000/8.33 = 240
    } else if (powerDensity >= 150) {
      bonus += 0.4; // High power density (150-200 W/A)
    } else if (powerDensity >= 100) {
      bonus += 0.2; // Medium power density (100-150 W/A) - e.g., MacBook: 140/1.27 = 110.2, Kettle 110V: 2000/18.18 = 110
    } else if (powerDensity >= 50) {
      bonus += 0.1; // Low-medium power density (50-100 W/A)
    }
    // No bonus for power density < 50
    
    // Round to 1 decimal place
    return Math.round(bonus * 10) / 10;
  }

  /**
   * Clock shutdown: Record when appliance turns off
   */
  private async clockShutdown(appliance: HouseholdAppliance): Promise<void> {
    if (!appliance.currentState?.lastActiveStart) {
      return; // No active session to clock
    }
    
    const shutdownTime = new Date();
    const sessionDuration = Math.floor(
      (shutdownTime.getTime() - appliance.currentState.lastActiveStart.getTime()) / 60000
    ); // Minutes
    
    if (sessionDuration > 0) {
      // Record activity for this shutdown session
      await this.recordActivity({
        userId: appliance.userId,
        applianceId: appliance.id,
        activityType: 'active_time',
        minutesActive: sessionDuration,
        metadata: {
          event: 'shutdown',
          sessionStart: appliance.currentState.lastActiveStart,
          sessionEnd: shutdownTime,
        },
      });
    }
    
    appliance.currentState.lastActiveEnd = shutdownTime;
    appliance.currentState.isActive = false;
    appliance.currentState.currentSessionMinutes = 0;
  }

  /**
   * Clock start: Record when appliance turns on
   */
  private async clockStart(appliance: HouseholdAppliance): Promise<void> {
    const startTime = new Date();
    appliance.currentState.isActive = true;
    appliance.currentState.lastActiveStart = startTime;
    appliance.currentState.lastActiveEnd = undefined;
  }

  /**
   * Calculate active minutes since last check-in
   */
  private async calculateActiveMinutes(
    appliance: HouseholdAppliance,
    providerData: { isActive: boolean; lastStateChange?: Date }
  ): Promise<number> {
    const now = new Date();
    const lastSync = appliance.lastSync || appliance.currentState.lastActiveStart || now;
    
    // If appliance is currently active and was active before
    if (appliance.currentState.isActive && providerData.isActive) {
      const minutesSinceLastSync = Math.floor((now.getTime() - lastSync.getTime()) / 60000);
      return Math.max(0, minutesSinceLastSync);
    }
    
    // If appliance just turned on
    if (!appliance.currentState.isActive && providerData.isActive) {
      return 0; // Will start tracking now
    }
    
    // If appliance just turned off or was off
    if (!providerData.isActive) {
      return 0;
    }
    
    return 0;
  }

  /**
   * Fetch data from IoT provider
   */
  private async fetchFromProvider(appliance: HouseholdAppliance): Promise<{
    isActive: boolean;
    lastStateChange?: Date;
    isOffPeak?: boolean;
    efficiency?: number;
  } | null> {
    try {
      // TODO: Integrate with actual IoT platforms
      if (appliance.metadata?.integration === 'smartthings' && appliance.deviceId && appliance.metadata?.apiKey) {
        // const response = await fetch(`https://api.smartthings.com/v1/devices/${appliance.deviceId}/status`, {
        //   headers: { 'Authorization': `Bearer ${appliance.metadata.apiKey}` },
        // });
        // const data = await response.json();
        // return {
        //   isActive: data.switch?.switch?.value === 'on',
        //   lastStateChange: data.lastStateChange ? new Date(data.lastStateChange) : undefined,
        //   isOffPeak: data.isOffPeak,
        //   efficiency: data.efficiency,
        // };
      }
      
      // Simulate data for now
      return {
        isActive: Math.random() > 0.5,
        lastStateChange: new Date(Date.now() - Math.random() * 3600000), // Random in last hour
        isOffPeak: Math.random() > 0.5,
        efficiency: 75 + Math.random() * 20,
      };
    } catch (error) {
      console.error('Error fetching from provider:', error);
      return null;
    }
  }

  /**
   * Check-in: Pull appliance data from providers (same as Ticker)
   * Records active time and calculates QP
   */
  async checkInAppliances(userId: string): Promise<{
    success: boolean;
    appliancesChecked: number;
    totalQPEarned: number;
    errors?: string[];
  }> {
    try {
      const appliances = await this.getUserAppliances(userId);
      const activeAppliances = appliances.filter(a => a.isConnected);
      
      let totalQPEarned = 0;
      const errors: string[] = [];
      
      // Pull data from each provider for each appliance
      for (const appliance of activeAppliances) {
        try {
          // Fetch current state from provider
          const providerData = await this.fetchFromProvider(appliance);
          
          if (!providerData) {
            errors.push(`No data from ${appliance.name}`);
            continue;
          }
          
          // Track on/off state changes
          const wasActive = appliance.currentState?.isActive || false;
          const isNowActive = providerData.isActive;
          
          // If appliance was on and is now off, clock the shutdown
          if (wasActive && !isNowActive) {
            await this.clockShutdown(appliance);
          }
          
          // If appliance is now on, start tracking
          if (!wasActive && isNowActive) {
            await this.clockStart(appliance);
          }
          
          // Calculate active minutes since last check-in
          const minutesActive = await this.calculateActiveMinutes(appliance, providerData);
          
          if (minutesActive > 0) {
            // Record activity and earn QP
            const result = await this.recordActivity({
              userId,
              applianceId: appliance.id,
              activityType: 'active_time',
              minutesActive,
              metadata: {
                checkIn: true,
                providerData: providerData.isActive,
              },
            });
            
            totalQPEarned += result.qpEarned;
          }
          
          // Record off-peak usage bonus
          if (providerData.isOffPeak && isNowActive) {
            const result = await this.recordActivity({
              userId,
              applianceId: appliance.id,
              activityType: 'off_peak_use',
              metadata: {
                checkIn: true,
              },
            });
            totalQPEarned += result.qpEarned;
          }
          
          // Record efficient use
          if (providerData.efficiency && providerData.efficiency > appliance.efficiency) {
            appliance.efficiency = Math.floor(providerData.efficiency);
            const result = await this.recordActivity({
              userId,
              applianceId: appliance.id,
              activityType: 'efficient_use',
              metadata: {
                checkIn: true,
                efficiency: providerData.efficiency,
              },
            });
            totalQPEarned += result.qpEarned;
          }
          
          // Update appliance state
          appliance.currentState = {
            applianceId: appliance.id,
            isActive: isNowActive,
            lastActiveStart: isNowActive ? (appliance.currentState?.lastActiveStart || new Date()) : undefined,
            lastActiveEnd: !isNowActive ? new Date() : undefined,
            currentSessionMinutes: isNowActive ? minutesActive : 0,
          };
          
          // Update QP rate in case green source status changed
          appliance.currentQPRate = this.calculateQPPerMinute(appliance);
          
          appliance.lastSync = new Date();
          await this.saveAppliance(appliance);
          
        } catch (error) {
          console.error(`Error checking in ${appliance.name}:`, error);
          errors.push(`Failed to check-in ${appliance.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      return {
        success: errors.length === 0,
        appliancesChecked: activeAppliances.length,
        totalQPEarned,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      console.error('Error checking in appliances:', error);
      return {
        success: false,
        appliancesChecked: 0,
        totalQPEarned: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Validate appliance log via on-chain transaction
   * Called when user performs any CONTRIBUTING action (any on-chain tx)
   */
  async validateAppliancesOnChain(
    userId: string,
    txHash: string,
    txType: 'contribution' | 'stake' | 'transfer' | 'mint' | 'burn'
  ): Promise<{
    success: boolean;
    validatedAppliances: number;
    validatedQP: number;
  }> {
    try {
      const appliances = await this.getUserAppliances(userId);
      const unvalidatedAppliances = appliances.filter(a => 
        a.isConnected && 
        (!a.lastValidationTxHash || 
         (a.lastValidatedAt && a.lastSync && a.lastValidatedAt < a.lastSync))
      );
      
      if (unvalidatedAppliances.length === 0) {
        return {
          success: true,
          validatedAppliances: 0,
          validatedQP: 0,
        };
      }
      
      // Validate all unvalidated appliance activities since last validation
      let totalValidatedQP = 0;
      
      for (const appliance of unvalidatedAppliances) {
        // Get activities since last validation
        const lastValidation = appliance.lastValidatedAt || appliance.lastSync;
        const activities = await this.getActivitiesSince(appliance.id, lastValidation);
        
        // Mark all activities as validated
        for (const activity of activities) {
          if (!activity.metadata?.validated) {
            activity.metadata = {
              ...activity.metadata,
              validated: true,
              validationTxHash: txHash,
              validatedAt: new Date().toISOString(),
              validationType: txType,
            };
            
            await this.saveActivity(activity);
            totalValidatedQP += activity.qpEarned;
          }
        }
        
        // Update appliance validation status
        appliance.lastValidatedAt = new Date();
        appliance.lastValidationTxHash = txHash;
        await this.saveAppliance(appliance);
      }
      
      return {
        success: true,
        validatedAppliances: unvalidatedAppliances.length,
        validatedQP: totalValidatedQP,
      };
    } catch (error) {
      console.error('Error validating appliances on-chain:', error);
      return {
        success: false,
        validatedAppliances: 0,
        validatedQP: 0,
      };
    }
  }

  /**
   * Record activity: Calculate QP with exact green bonus and energy variables
   */
  async recordActivity(params: {
    userId: string;
    applianceId: string;
    activityType: 'active_time' | 'efficient_use' | 'off_peak_use' | 'maintenance' | 'data_shared';
    minutesActive?: number;
    metadata?: any;
  }): Promise<{ qpEarned: number; totalQP: number }> {
    try {
      const appliance = this.appliances.get(params.applianceId) || 
        await this.getAppliance(params.applianceId);
      
      if (!appliance) {
        throw new Error('Appliance not found');
      }

      let baseQP = 0;
      let qualityTier: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' = 'I';

      switch (params.activityType) {
        case 'active_time':
          const minutes = params.minutesActive || 1;
          
          // Get QP per minute (1 decimal place)
          const qpPerMinute = this.calculateQPPerMinute(appliance);
          
          // Update appliance's current rate
          appliance.currentQPRate = qpPerMinute;
          
          // Calculate total QP: qpPerMinute * minutes
          // Keep 1 decimal place during calculation, round down final QP
          const totalQPWithDecimals = qpPerMinute * minutes;
          baseQP = Math.floor(totalQPWithDecimals); // Final QP is whole number
          
          qualityTier = this.determineTierFromQP(baseQP);
          appliance.activeMinutes = (appliance.activeMinutes || 0) + minutes;
          break;
        
        case 'efficient_use':
          baseQP = 5; // Fixed QP for efficiency improvements
          qualityTier = 'V';
          break;
        
        case 'off_peak_use':
          baseQP = 5; // Fixed QP for off-peak usage
          qualityTier = 'V';
          break;
        
        case 'maintenance':
          baseQP = 6; // Fixed QP for maintenance
          qualityTier = 'VI';
          break;
        
        case 'data_shared':
          baseQP = 3; // Fixed QP for data sharing
          qualityTier = 'III';
          break;
      }

      // Ensure no decimals
      baseQP = Math.floor(baseQP);

      // Record activity with rate information
      const activity: ApplianceActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        applianceId: params.applianceId,
        userId: params.userId,
        activityType: params.activityType,
        qpEarned: baseQP,
        minutesActive: params.minutesActive,
        timestamp: new Date(),
        metadata: {
          ...params.metadata,
          qpRate: appliance.currentQPRate, // Store rate (1 decimal place)
          validated: false,
        },
      };

      appliance.totalQPEarned = Math.floor(appliance.totalQPEarned + baseQP);
      appliance.lastSync = new Date();

      await this.saveActivity(activity);
      await this.saveAppliance(appliance);

      // Record in QualityPointsService (Manual pillar)
      const qpService = QualityPointsService.getInstance();
      await qpService.recordManualInteraction({
        userId: params.userId,
        action: `appliance_${params.activityType}`,
        words: baseQP,
        qualityTier,
        metadata: {
          applianceId: params.applianceId,
          applianceName: appliance.name,
          brand: appliance.brand,
          model: appliance.model,
          powerWatts: appliance.powerWatts,
          voltage: appliance.voltage,
          amperage: appliance.amperage,
          isGreenSource: appliance.isGreenSource,
          qpRate: appliance.currentQPRate, // Rate with 1 decimal place
          minutesActive: params.minutesActive,
          validated: false,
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
    const wholeQP = Math.floor(qp);
    if (wholeQP >= 50) return 'VII';
    if (wholeQP >= 30) return 'VI';
    if (wholeQP >= 20) return 'V';
    if (wholeQP >= 10) return 'IV';
    if (wholeQP >= 5) return 'III';
    if (wholeQP >= 2) return 'II';
    return 'I';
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

  private async getActivitiesSince(
    applianceId: string,
    sinceDate?: Date
  ): Promise<ApplianceActivity[]> {
    try {
      if (!sinceDate) {
        return await this.getApplianceActivities(applianceId, new Date(0));
      }
      
      return await this.getApplianceActivities(applianceId, sinceDate);
    } catch (error) {
      console.error('Error getting activities since:', error);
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
        totalQPEarned: appliance.totalQPEarned,
        efficiency: appliance.efficiency,
        status: appliance.status,
        powerWatts: appliance.powerWatts,
        voltage: appliance.voltage,
        amperage: appliance.amperage,
        isGreenSource: appliance.isGreenSource,
        activeMinutes: appliance.activeMinutes,
        currentQPRate: appliance.currentQPRate,
        currentState: appliance.currentState,
        lastValidatedAt: appliance.lastValidatedAt?.toISOString(),
        lastValidationTxHash: appliance.lastValidationTxHash,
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
        minutesActive: activity.minutesActive,
        timestamp: activity.timestamp.toISOString(),
        metadata: activity.metadata,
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
      brand: dbAppliance.brand || '',
      model: dbAppliance.model || '',
      deviceId: dbAppliance.deviceId,
      isConnected: dbAppliance.isConnected || false,
      lastSync: dbAppliance.lastSync ? new Date(dbAppliance.lastSync) : undefined,
      totalQPEarned: dbAppliance.totalQPEarned || 0,
      efficiency: dbAppliance.efficiency || 75,
      status: dbAppliance.status || 'active',
      isGreenSource: dbAppliance.isGreenSource || false,
      activeMinutes: dbAppliance.activeMinutes || 0,
      powerWatts: dbAppliance.powerWatts || 0,
      voltage: dbAppliance.voltage || 110,
      amperage: dbAppliance.amperage || 0,
      currentQPRate: dbAppliance.currentQPRate || 0,
      currentState: dbAppliance.currentState || {
        applianceId: dbAppliance.id,
        isActive: false,
      },
      lastValidatedAt: dbAppliance.lastValidatedAt ? new Date(dbAppliance.lastValidatedAt) : undefined,
      lastValidationTxHash: dbAppliance.lastValidationTxHash,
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
      minutesActive: dbActivity.minutesActive,
      timestamp: new Date(dbActivity.timestamp),
      metadata: dbActivity.metadata,
    };
  }
}

export default HouseholdApplianceService;
