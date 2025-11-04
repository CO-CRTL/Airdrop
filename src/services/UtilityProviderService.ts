/**
 * UtilityProviderService - Manage energy and car providers in wallet
 * Similar pattern to WalletProviderService
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import EnergySavingsService, { EnergyProvider } from './EnergySavingsService';

export type UtilityType = 'energy' | 'car' | 'heating' | 'internet' | 'insurance';

export interface CarProvider {
  id: string;
  name: string;
  country: string;
  type: 'manufacturer' | 'dealer' | 'leasing' | 'maintenance';
  website?: string;
  services: string[];
  logo?: string;
}

export interface ConnectedUtility {
  id: string;
  type: UtilityType;
  providerId: string;
  providerName: string;
  accountNumber?: string;
  connectedAt: string;
  lastUpdated: string;
  isActive: boolean;
  metadata?: Record<string, any>;
}

// Car providers database
const CAR_PROVIDERS: CarProvider[] = [
  {
    id: 'acura',
    name: 'Acura',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.acura.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'alfa_romeo',
    name: 'Alfa Romeo',
    country: 'IT',
    type: 'manufacturer',
    website: 'https://www.alfaromeo.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'alpine',
    name: 'Alpine',
    country: 'FR',
    type: 'manufacturer',
    website: 'https://www.alpinecars.com',
    services: ['sales', 'service'],
    logo: '🏎️'
  },
  {
    id: 'aston_martin',
    name: 'Aston Martin',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.astonmartin.com',
    services: ['sales', 'service', 'maintenance', 'leasing'],
    logo: '🏎️'
  },
  {
    id: 'audi',
    name: 'Audi',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.audi.co.uk',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'bmw',
    name: 'BMW',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.bmw.co.uk',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'buick',
    name: 'Buick',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.buick.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'cadillac',
    name: 'Cadillac',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.cadillac.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'chevrolet',
    name: 'Chevrolet',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.chevrolet.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'chrysler',
    name: 'Chrysler',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.chrysler.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'cupra',
    name: 'Cupra',
    country: 'ES',
    type: 'manufacturer',
    website: 'https://www.cupra.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'dodge',
    name: 'Dodge',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.dodge.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'fiat',
    name: 'Fiat',
    country: 'IT',
    type: 'manufacturer',
    website: 'https://www.fiat.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'fisker',
    name: 'Fisker',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.fiskerinc.com',
    services: ['sales', 'service', 'charging'],
    logo: '⚡'
  },
  {
    id: 'ford',
    name: 'Ford',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.ford.co.uk',
    services: ['sales', 'service', 'parts', 'finance'],
    logo: '🚙'
  },
  {
    id: 'genesis',
    name: 'Genesis',
    country: 'KR',
    type: 'manufacturer',
    website: 'https://www.genesis.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'honda',
    name: 'Honda',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.honda.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'hyundai',
    name: 'Hyundai',
    country: 'KR',
    type: 'manufacturer',
    website: 'https://www.hyundai.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'infiniti',
    name: 'Infiniti',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.infiniti.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'jaguar',
    name: 'Jaguar',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.jaguar.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🏎️'
  },
  {
    id: 'jeep',
    name: 'Jeep',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.jeep.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚙'
  },
  {
    id: 'kia',
    name: 'Kia',
    country: 'KR',
    type: 'manufacturer',
    website: 'https://www.kia.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'land_rover',
    name: 'Land Rover',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.landrover.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚙'
  },
  {
    id: 'lexus',
    name: 'Lexus',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.lexus.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'lincoln',
    name: 'Lincoln',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.lincoln.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚗'
  },
  {
    id: 'lotus',
    name: 'Lotus',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.lotuscars.com',
    services: ['sales', 'service'],
    logo: '🏎️'
  },
  {
    id: 'lucid',
    name: 'Lucid',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.lucidmotors.com',
    services: ['sales', 'service', 'charging'],
    logo: '⚡'
  },
  {
    id: 'maserati',
    name: 'Maserati',
    country: 'IT',
    type: 'manufacturer',
    website: 'https://www.maserati.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🏎️'
  },
  {
    id: 'mazda',
    name: 'Mazda',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.mazda.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'mercedes',
    name: 'Mercedes-Benz',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.mercedes-benz.co.uk',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚙'
  },
  {
    id: 'porsche',
    name: 'Porsche',
    country: 'DE',
    type: 'manufacturer',
    website: 'https://www.porsche.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🏎️'
  },
  {
    id: 'ram',
    name: 'Ram',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.ramtrucks.com',
    services: ['sales', 'service', 'leasing'],
    logo: '🚛'
  },
  {
    id: 'rivian',
    name: 'Rivian',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.rivian.com',
    services: ['sales', 'service', 'charging'],
    logo: '⚡'
  },
  {
    id: 'rolls_royce',
    name: 'Rolls-Royce Motor Cars',
    country: 'GB',
    type: 'manufacturer',
    website: 'https://www.rolls-roycemotorcars.com',
    services: ['sales', 'service', 'maintenance', 'leasing'],
    logo: '🏎️'
  },
  {
    id: 'scout',
    name: 'Scout',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.scoutmotors.com',
    services: ['sales', 'service'],
    logo: '🚙'
  },
  {
    id: 'subaru',
    name: 'Subaru',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.subaru.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'tesla',
    name: 'Tesla',
    country: 'US',
    type: 'manufacturer',
    website: 'https://www.tesla.com',
    services: ['sales', 'service', 'charging', 'energy'],
    logo: '⚡'
  },
  {
    id: 'toyota',
    name: 'Toyota',
    country: 'JP',
    type: 'manufacturer',
    website: 'https://www.toyota.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'vinfast',
    name: 'VinFast',
    country: 'VN',
    type: 'manufacturer',
    website: 'https://www.vinfast.com',
    services: ['sales', 'service', 'charging'],
    logo: '⚡'
  },
  {
    id: 'volkswagen',
    name: 'Volkswagen',
    country: 'DE',
    type: 'manufacturer',
    website: 'https://www.volkswagen.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  },
  {
    id: 'volvo',
    name: 'Volvo',
    country: 'SE',
    type: 'manufacturer',
    website: 'https://www.volvocars.com',
    services: ['sales', 'service', 'leasing', 'finance'],
    logo: '🚗'
  }
];

export default class UtilityProviderService {
  private static instance: UtilityProviderService;
  private readonly STORAGE_KEY = 'connected_utilities';
  private energyService = EnergySavingsService.getInstance();

  static getInstance(): UtilityProviderService {
    if (!UtilityProviderService.instance) {
      UtilityProviderService.instance = new UtilityProviderService();
    }
    return UtilityProviderService.instance;
  }

  /**
   * Get all connected utilities
   */
  async getConnectedUtilities(): Promise<ConnectedUtility[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Connect energy provider
   */
  async connectEnergyProvider(
    providerId: string,
    accountNumber?: string,
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const provider = this.energyService.getProvider(providerId);
      if (!provider) {
        return { success: false, error: 'Provider not found' };
      }

      const utilities = await this.getConnectedUtilities();
      const existing = utilities.findIndex(
        u => u.type === 'energy' && u.providerId === providerId
      );

      const utility: ConnectedUtility = {
        id: `energy-${providerId}-${Date.now()}`,
        type: 'energy',
        providerId,
        providerName: provider.name,
        accountNumber,
        connectedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        isActive: true,
        metadata: { ...metadata, currency: provider.currency, country: provider.country }
      };

      if (existing >= 0) {
        utilities[existing] = utility;
      } else {
        utilities.push(utility);
      }

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(utilities));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Connect car provider
   */
  async connectCarProvider(
    providerId: string,
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const provider = CAR_PROVIDERS.find(p => p.id === providerId);
      if (!provider) {
        return { success: false, error: 'Provider not found' };
      }

      const utilities = await this.getConnectedUtilities();
      const utility: ConnectedUtility = {
        id: `car-${providerId}-${Date.now()}`,
        type: 'car',
        providerId,
        providerName: provider.name,
        connectedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        isActive: true,
        metadata: { ...metadata, country: provider.country, services: provider.services }
      };

      utilities.push(utility);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(utilities));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get car providers
   */
  getCarProviders(countryCode?: string): CarProvider[] {
    if (countryCode) {
      return CAR_PROVIDERS.filter(p => p.country === countryCode);
    }
    return CAR_PROVIDERS;
  }

  /**
   * Get energy providers (delegates to EnergySavingsService)
   */
  getEnergyProviders(countryCode?: string): EnergyProvider[] {
    if (countryCode) {
      return this.energyService.getProvidersForCountry(countryCode);
    }
    return this.energyService.getProvidersForCountry('GB'); // Default UK
  }

  /**
   * Disconnect utility
   */
  async disconnectUtility(utilityId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const utilities = await this.getConnectedUtilities();
      const filtered = utilities.filter(u => u.id !== utilityId);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get utilities by type
   */
  async getUtilitiesByType(type: UtilityType): Promise<ConnectedUtility[]> {
    const utilities = await this.getConnectedUtilities();
    return utilities.filter(u => u.type === type && u.isActive);
  }

  /**
   * Update utility metadata
   */
  async updateUtility(utilityId: string, updates: Partial<ConnectedUtility>): Promise<{ success: boolean; error?: string }> {
    try {
      const utilities = await this.getConnectedUtilities();
      const index = utilities.findIndex(u => u.id === utilityId);
      
      if (index < 0) {
        return { success: false, error: 'Utility not found' };
      }

      utilities[index] = {
        ...utilities[index],
        ...updates,
        lastUpdated: new Date().toISOString()
      };

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(utilities));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

