/**
 * PropertyBrandService - Organize appliances by brand for Property page
 * Groups devices by manufacturer with brand-specific information
 */

import UnifiedApplianceService, { ApplianceBrand, Appliance } from './UnifiedApplianceService';

export interface BrandGroup {
  brand: ApplianceBrand;
  brandInfo: {
    id: ApplianceBrand;
    name: string;
    logo?: string;
    website?: string;
    description: string;
  };
  devices: Appliance[];
  deviceCount: number;
  onlineCount: number;
  types: string[];
}

export default class PropertyBrandService {
  private static instance: PropertyBrandService;
  private applianceService = UnifiedApplianceService.getInstance();

  static getInstance(): PropertyBrandService {
    if (!PropertyBrandService.instance) {
      PropertyBrandService.instance = new PropertyBrandService();
    }
    return PropertyBrandService.instance;
  }

  /**
   * Get all brands with their devices grouped
   */
  async getBrandsWithDevices(): Promise<BrandGroup[]> {
    const brandMap = await this.applianceService.getDevicesByBrand();
    const brands = this.applianceService.getBrands();
    
    const brandGroups: BrandGroup[] = [];

    for (const brandInfo of brands) {
      const devices = brandMap.get(brandInfo.id) || [];
      
      if (devices.length > 0 || this.applianceService.isBrandConfigured(brandInfo.id)) {
        const types = [...new Set(devices.map(d => d.type))];
        const onlineCount = devices.filter(d => d.status === 'online').length;

        brandGroups.push({
          brand: brandInfo.id,
          brandInfo: {
            id: brandInfo.id,
            name: brandInfo.name,
            logo: brandInfo.logo,
            website: brandInfo.website,
            description: brandInfo.description
          },
          devices,
          deviceCount: devices.length,
          onlineCount,
          types: types.map(t => this.getTypeDisplayName(t))
        });
      }
    }

    // Sort by device count (most devices first)
    return brandGroups.sort((a, b) => b.deviceCount - a.deviceCount);
  }

  /**
   * Get devices for specific brand
   */
  async getBrandDevices(brand: ApplianceBrand): Promise<Appliance[]> {
    return this.applianceService.getBrandDevices(brand);
  }

  /**
   * Get brand information
   */
  getBrandInfo(brand: ApplianceBrand) {
    return this.applianceService.getBrand(brand);
  }

  /**
   * Get all available brands
   */
  getAllBrands() {
    return this.applianceService.getBrands();
  }

  /**
   * Get devices grouped by type within a brand
   */
  async getDevicesByTypeForBrand(brand: ApplianceBrand): Promise<Map<string, Appliance[]>> {
    const devices = await this.getBrandDevices(brand);
    const typeMap = new Map<string, Appliance[]>();

    devices.forEach(device => {
      const type = this.getTypeDisplayName(device.type);
      if (!typeMap.has(type)) {
        typeMap.set(type, []);
      }
      typeMap.get(type)!.push(device);
    });

    return typeMap;
  }

  private getTypeDisplayName(type: string): string {
    const displayNames: Record<string, string> = {
      light: 'Lights',
      thermostat: 'Thermostats',
      lock: 'Locks',
      camera: 'Cameras',
      speaker: 'Speakers',
      appliance: 'Appliances',
      switch: 'Switches',
      sensor: 'Sensors',
      doorbell: 'Doorbells',
      fan: 'Fans',
      vacuum: 'Vacuums',
      refrigerator: 'Refrigerators',
      oven: 'Ovens',
      washer: 'Washers',
      dryer: 'Dryers'
    };
    return displayNames[type] || type.charAt(0).toUpperCase() + type.slice(1) + 's';
  }
}

