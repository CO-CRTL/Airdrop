/**
 * Property API Service
 * 
 * Integrates with:
 * - FreddieMac API
 * - Fannie Mae API
 * 
 * Provides property data, mortgage information, and market insights
 */

export interface PropertyData {
  id: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  coordinates?: {
    lat: number;
    lng: number;
  };
  propertyType: 'single_family' | 'multi_family' | 'condo' | 'townhouse' | 'commercial';
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  lotSize?: number;
  yearBuilt?: number;
  estimatedValue?: number;
  lastSalePrice?: number;
  lastSaleDate?: string;
  mortgageData?: MortgageData;
  marketData?: MarketData;
  source: 'freddiemac' | 'fanniemae' | 'combined';
}

export interface MortgageData {
  loanAmount?: number;
  interestRate?: number;
  loanType?: 'conventional' | 'fha' | 'va' | 'usda';
  term?: number; // years
  monthlyPayment?: number;
  ltv?: number; // Loan-to-value ratio
  creditScore?: number;
  downPayment?: number;
  apr?: number;
}

export interface MarketData {
  medianHomeValue?: number;
  pricePerSquareFoot?: number;
  daysOnMarket?: number;
  priceChange?: {
    oneYear?: number;
    fiveYear?: number;
  };
  comparableSales?: ComparableSale[];
  marketTrend?: 'rising' | 'stable' | 'declining';
}

export interface ComparableSale {
  address: string;
  salePrice: number;
  saleDate: string;
  squareFeet?: number;
  distance?: number; // miles
}

export interface PropertySearchFilters {
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  propertyType?: PropertyData['propertyType'][];
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  minSquareFeet?: number;
  maxSquareFeet?: number;
  radius?: number; // miles from location
}

export interface PropertySearchResult {
  properties: PropertyData[];
  total: number;
  page: number;
  hasMore: boolean;
}

class PropertyAPIService {
  private static instance: PropertyAPIService;
  private freddieMacApiKey?: string;
  private fannieMaeApiKey?: string;
  private properties: Map<string, PropertyData> = new Map();

  private constructor() {}

  public static getInstance(): PropertyAPIService {
    if (!PropertyAPIService.instance) {
      PropertyAPIService.instance = new PropertyAPIService();
    }
    return PropertyAPIService.instance;
  }

  /**
   * Set FreddieMac API key
   */
  setFreddieMacApiKey(apiKey: string): void {
    this.freddieMacApiKey = apiKey;
  }

  /**
   * Set Fannie Mae API key
   */
  setFannieMaeApiKey(apiKey: string): void {
    this.fannieMaeApiKey = apiKey;
  }

  /**
   * Search properties
   */
  async searchProperties(filters: PropertySearchFilters): Promise<PropertySearchResult> {
    try {
      const results: PropertyData[] = [];

      // Search FreddieMac if API key is set
      if (this.freddieMacApiKey) {
        const freddieResults = await this.searchFreddieMac(filters);
        results.push(...freddieResults);
      }

      // Search Fannie Mae if API key is set
      if (this.fannieMaeApiKey) {
        const fannieResults = await this.searchFannieMae(filters);
        results.push(...fannieResults);
      }

      // Remove duplicates and merge data
      const uniqueProperties = this.mergePropertyData(results);

      return {
        properties: uniqueProperties,
        total: uniqueProperties.length,
        page: 1,
        hasMore: false,
      };
    } catch (error) {
      console.error('Error searching properties:', error);
      return {
        properties: [],
        total: 0,
        page: 1,
        hasMore: false,
      };
    }
  }

  /**
   * Search FreddieMac API
   */
  private async searchFreddieMac(filters: PropertySearchFilters): Promise<PropertyData[]> {
    try {
      if (!this.freddieMacApiKey) {
        return [];
      }

      // In production, would call actual FreddieMac API
      // Example: https://api.freddiemac.com/properties/search
      
      // For now, return mock data structure
      const mockProperty: PropertyData = {
        id: `freddie_${Date.now()}`,
        address: {
          street: filters.address || '123 Main St',
          city: filters.city || 'City',
          state: filters.state || 'ST',
          zipCode: filters.zipCode || '12345',
          country: 'USA',
        },
        propertyType: filters.propertyType?.[0] || 'single_family',
        bedrooms: filters.bedrooms,
        bathrooms: filters.bathrooms,
        squareFeet: filters.minSquareFeet,
        estimatedValue: filters.minPrice,
        source: 'freddiemac',
      };

      return [mockProperty];
    } catch (error) {
      console.error('Error searching FreddieMac:', error);
      return [];
    }
  }

  /**
   * Search Fannie Mae API
   */
  private async searchFannieMae(filters: PropertySearchFilters): Promise<PropertyData[]> {
    try {
      if (!this.fannieMaeApiKey) {
        return [];
      }

      // In production, would call actual Fannie Mae API
      // Example: https://api.fanniemae.com/properties/search

      // For now, return mock data structure
      const mockProperty: PropertyData = {
        id: `fannie_${Date.now()}`,
        address: {
          street: filters.address || '123 Main St',
          city: filters.city || 'City',
          state: filters.state || 'ST',
          zipCode: filters.zipCode || '12345',
          country: 'USA',
        },
        propertyType: filters.propertyType?.[0] || 'single_family',
        bedrooms: filters.bedrooms,
        bathrooms: filters.bathrooms,
        squareFeet: filters.minSquareFeet,
        estimatedValue: filters.minPrice,
        source: 'fanniemae',
      };

      return [mockProperty];
    } catch (error) {
      console.error('Error searching Fannie Mae:', error);
      return [];
    }
  }

  /**
   * Get property details by address
   */
  async getPropertyByAddress(address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  }): Promise<PropertyData | null> {
    try {
      // Check cache first
      const cacheKey = `${address.street}_${address.city}_${address.state}_${address.zipCode}`;
      const cached = this.properties.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Search both APIs
      const results = await this.searchProperties({ address: address.street, city: address.city, state: address.state, zipCode: address.zipCode });
      
      if (results.properties.length > 0) {
        const property = results.properties[0];
        this.properties.set(cacheKey, property);
        return property;
      }

      return null;
    } catch (error) {
      console.error('Error getting property by address:', error);
      return null;
    }
  }

  /**
   * Get mortgage data for a property
   */
  async getMortgageData(propertyId: string, loanAmount: number, creditScore: number): Promise<MortgageData | null> {
    try {
      // In production, would call FreddieMac/FannieMae mortgage APIs
      
      // Mock mortgage data
      const mortgageData: MortgageData = {
        loanAmount,
        interestRate: 6.5, // Example rate
        loanType: 'conventional',
        term: 30,
        monthlyPayment: this.calculateMonthlyPayment(loanAmount, 6.5, 30),
        ltv: 80,
        creditScore,
        downPayment: loanAmount * 0.2,
        apr: 6.7,
      };

      return mortgageData;
    } catch (error) {
      console.error('Error getting mortgage data:', error);
      return null;
    }
  }

  /**
   * Calculate monthly mortgage payment
   */
  private calculateMonthlyPayment(loanAmount: number, annualRate: number, years: number): number {
    const monthlyRate = annualRate / 100 / 12;
    const numPayments = years * 12;
    
    if (monthlyRate === 0) {
      return loanAmount / numPayments;
    }

    const monthlyPayment =
      (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
      (Math.pow(1 + monthlyRate, numPayments) - 1);

    return Math.round(monthlyPayment * 100) / 100;
  }

  /**
   * Merge property data from multiple sources
   */
  private mergePropertyData(properties: PropertyData[]): PropertyData[] {
    const merged = new Map<string, PropertyData>();

    for (const property of properties) {
      const key = `${property.address.street}_${property.address.city}_${property.address.state}`;
      const existing = merged.get(key);

      if (existing) {
        // Merge data, preferring more complete information
        const mergedProperty: PropertyData = {
          ...existing,
          ...property,
          source: 'combined',
          // Merge mortgage data if available
          mortgageData: property.mortgageData || existing.mortgageData,
          marketData: property.marketData || existing.marketData,
        };
        merged.set(key, mergedProperty);
      } else {
        merged.set(key, property);
      }
    }

    return Array.from(merged.values());
  }

  /**
   * Get property by ID
   */
  getProperty(id: string): PropertyData | undefined {
    return Array.from(this.properties.values()).find(p => p.id === id);
  }
}

export default PropertyAPIService.getInstance();

