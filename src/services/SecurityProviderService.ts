/**
 * SecurityProviderService - Security cameras and monitoring systems
 * Supports Ring, Tapo, Tesla (car cameras), and other security devices
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SecurityDevice {
  id: string;
  name: string;
  type: 'camera' | 'doorbell' | 'alarm' | 'lock' | 'sensor' | 'car_camera';
  provider: 'ring' | 'tapo' | 'tesla' | 'nest' | 'arlo' | 'honda' | 'land_rover' | 'aston_martin' | 'chevron' | 'custom';
  location?: string;
  status: 'online' | 'offline' | 'recording' | 'motion_detected';
  isRecording?: boolean;
  hasNightVision?: boolean;
  batteryLevel?: number;
  lastMotionDetected?: Date;
  liveStreamUrl?: string;
}

export interface ConnectedSecurityProvider {
  id: string;
  providerId: string;
  providerName: string;
  accountEmail?: string;
  connectedAt: string;
  lastUpdated: string;
  isActive: boolean;
  devices: SecurityDevice[];
  metadata?: Record<string, any>;
}

export default class SecurityProviderService {
  private static instance: SecurityProviderService;
  private readonly STORAGE_KEY = 'connected_security_providers';

  // Security provider definitions
  private readonly PROVIDERS = [
    {
      id: 'ring',
      name: 'Ring',
      type: 'doorbell' as const,
      website: 'https://ring.com',
      features: ['motion_detection', 'two_way_audio', 'night_vision', 'cloud_storage']
    },
    {
      id: 'tapo',
      name: 'TP-Link Tapo',
      type: 'camera' as const,
      website: 'https://www.tp-link.com/tapo',
      features: ['motion_detection', 'night_vision', 'pan_tilt', 'cloud_storage']
    },
    {
      id: 'tesla',
      name: 'Tesla Sentry Mode',
      type: 'car_camera' as const,
      website: 'https://www.tesla.com',
      features: ['sentry_mode', 'dashcam', 'parking_monitoring', 'motion_alerts']
    },
    {
      id: 'honda',
      name: 'HondaLink',
      type: 'car_camera' as const,
      website: 'https://www.honda.com/hondalink',
      features: ['vehicle_security', 'remote_monitoring', 'theft_alerts']
    },
    {
      id: 'land_rover',
      name: 'Land Rover InControl',
      type: 'car_camera' as const,
      website: 'https://www.landrover.com',
      features: ['vehicle_security', 'remote_monitoring', 'theft_alerts', 'tracking']
    },
    {
      id: 'aston_martin',
      name: 'Aston Martin Connected',
      type: 'car_camera' as const,
      website: 'https://www.astonmartin.com',
      features: ['vehicle_security', 'remote_monitoring', 'theft_alerts']
    },
    {
      id: 'chevron',
      name: 'Chevron Security',
      type: 'alarm' as const,
      website: 'https://www.chevron.com',
      features: ['site_security', 'monitoring', 'access_control']
    },
    {
      id: 'nest',
      name: 'Google Nest',
      type: 'camera' as const,
      website: 'https://store.google.com/product/nest_cam',
      features: ['motion_detection', 'person_detection', 'cloud_storage']
    },
    {
      id: 'arlo',
      name: 'Arlo',
      type: 'camera' as const,
      website: 'https://www.arlo.com',
      features: ['motion_detection', 'night_vision', 'wirefree', 'cloud_storage']
    }
  ];

  static getInstance(): SecurityProviderService {
    if (!SecurityProviderService.instance) {
      SecurityProviderService.instance = new SecurityProviderService();
    }
    return SecurityProviderService.instance;
  }

  /**
   * Get all connected security providers
   */
  async getConnectedProviders(): Promise<ConnectedSecurityProvider[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Connect security provider
   */
  async connectProvider(
    providerId: string,
    accountEmail?: string,
    devices?: SecurityDevice[],
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const provider = this.PROVIDERS.find(p => p.id === providerId);
      if (!provider) {
        return { success: false, error: 'Provider not found' };
      }

      const providers = await this.getConnectedProviders();
      const existing = providers.findIndex(p => p.providerId === providerId);

      const connected: ConnectedSecurityProvider = {
        id: `security-${providerId}-${Date.now()}`,
        providerId,
        providerName: provider.name,
        accountEmail,
        connectedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        isActive: true,
        devices: devices || [],
        metadata
      };

      if (existing >= 0) {
        providers[existing] = connected;
      } else {
        providers.push(connected);
      }

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(providers));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Disconnect security provider
   */
  async disconnectProvider(providerId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const providers = await this.getConnectedProviders();
      const filtered = providers.filter(p => p.providerId !== providerId);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all devices across all providers
   */
  async getAllDevices(): Promise<SecurityDevice[]> {
    const providers = await this.getConnectedProviders();
    return providers.flatMap(p => p.devices);
  }

  /**
   * Add device to provider
   */
  async addDevice(
    providerId: string,
    device: SecurityDevice
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const providers = await this.getConnectedProviders();
      const provider = providers.find(p => p.providerId === providerId);
      
      if (!provider) {
        return { success: false, error: 'Provider not connected' };
      }

      provider.devices.push(device);
      provider.lastUpdated = new Date().toISOString();
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(providers));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get available providers
   */
  getAvailableProviders() {
    return this.PROVIDERS;
  }

  /**
   * Get provider by ID
   */
  getProvider(providerId: string) {
    return this.PROVIDERS.find(p => p.id === providerId);
  }
}

