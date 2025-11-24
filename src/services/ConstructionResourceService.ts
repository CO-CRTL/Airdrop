/**
 * ConstructionResourceService
 * Aggregates pricing for construction materials from multiple providers
 * Integrates with marketplace APIs to get real-time pricing
 */

import ViewOnlyMarketplaceService, { ViewOnlyProduct, ViewOnlySearchFilters } from './ViewOnlyMarketplaceService';

export interface ConstructionMaterial {
  id: string;
  name: string;
  category: 'lumber' | 'concrete' | 'steel' | 'electrical' | 'plumbing' | 'roofing' | 'insulation' | 'drywall' | 'paint' | 'fixtures' | 'hardware' | 'other';
  unit: 'piece' | 'sqft' | 'sqm' | 'linear_ft' | 'cubic_ft' | 'cubic_yd' | 'lb' | 'kg' | 'gallon' | 'liter';
  description?: string;
  specifications?: {
    [key: string]: string | number;
  };
}

export interface MaterialPrice {
  materialId: string;
  provider: string;
  product: ViewOnlyProduct;
  unitPrice: number;
  bulkPrice?: {
    minQuantity: number;
    unitPrice: number;
    savings: number;
  };
  availability: {
    inStock: boolean;
    quantity?: number;
    estimatedDelivery?: number; // days
  };
  lastUpdated: string;
}

export interface MaterialSearchResult {
  material: ConstructionMaterial;
  prices: MaterialPrice[];
  bestPrice: MaterialPrice | null;
  bestBulkPrice: MaterialPrice | null;
  averagePrice: number;
  priceRange: {
    min: number;
    max: number;
  };
}

export interface MaterialCatalog {
  materials: ConstructionMaterial[];
  categories: string[];
}

class ConstructionResourceService {
  private static instance: ConstructionResourceService;
  private marketplaceService: ViewOnlyMarketplaceService;
  private materialCatalog: Map<string, ConstructionMaterial> = new Map();

  private constructor() {
    this.marketplaceService = ViewOnlyMarketplaceService.getInstance();
    this.initializeMaterialCatalog();
  }

  public static getInstance(): ConstructionResourceService {
    if (!ConstructionResourceService.instance) {
      ConstructionResourceService.instance = new ConstructionResourceService();
    }
    return ConstructionResourceService.instance;
  }

  /**
   * Initialize common construction materials catalog
   */
  private initializeMaterialCatalog(): void {
    const materials: ConstructionMaterial[] = [
      // Lumber
      { id: '2x4_stud', name: '2x4 Stud', category: 'lumber', unit: 'linear_ft', specifications: { length: '8ft', grade: 'construction' } },
      { id: '2x6_stud', name: '2x6 Stud', category: 'lumber', unit: 'linear_ft', specifications: { length: '8ft', grade: 'construction' } },
      { id: 'plywood_4x8', name: 'Plywood 4x8', category: 'lumber', unit: 'piece', specifications: { thickness: '3/4"', grade: 'CDX' } },
      { id: 'osb_4x8', name: 'OSB 4x8', category: 'lumber', unit: 'piece', specifications: { thickness: '7/16"' } },
      
      // Concrete
      { id: 'concrete_mix_80lb', name: 'Concrete Mix 80lb', category: 'concrete', unit: 'bag' },
      { id: 'ready_mix_concrete', name: 'Ready Mix Concrete', category: 'concrete', unit: 'cubic_yd' },
      { id: 'rebar_#4', name: 'Rebar #4', category: 'concrete', unit: 'linear_ft' },
      
      // Steel
      { id: 'steel_beam', name: 'Steel I-Beam', category: 'steel', unit: 'linear_ft' },
      { id: 'steel_plate', name: 'Steel Plate', category: 'steel', unit: 'sqft' },
      
      // Electrical
      { id: 'romex_12_2', name: 'Romex 12/2 Wire', category: 'electrical', unit: 'linear_ft' },
      { id: 'electrical_box', name: 'Electrical Box', category: 'electrical', unit: 'piece' },
      { id: 'outlet', name: 'Electrical Outlet', category: 'electrical', unit: 'piece' },
      
      // Plumbing
      { id: 'pvc_pipe_1_2', name: 'PVC Pipe 1/2"', category: 'plumbing', unit: 'linear_ft' },
      { id: 'copper_pipe_1_2', name: 'Copper Pipe 1/2"', category: 'plumbing', unit: 'linear_ft' },
      { id: 'toilet', name: 'Toilet', category: 'plumbing', unit: 'piece' },
      { id: 'sink_faucet', name: 'Sink Faucet', category: 'plumbing', unit: 'piece' },
      
      // Roofing
      { id: 'asphalt_shingle', name: 'Asphalt Shingle', category: 'roofing', unit: 'sqft' },
      { id: 'roofing_felt', name: 'Roofing Felt', category: 'roofing', unit: 'sqft' },
      { id: 'gutter', name: 'Gutter', category: 'roofing', unit: 'linear_ft' },
      
      // Insulation
      { id: 'fiberglass_batt', name: 'Fiberglass Batt', category: 'insulation', unit: 'sqft', specifications: { rValue: 'R-13' } },
      { id: 'spray_foam', name: 'Spray Foam Insulation', category: 'insulation', unit: 'sqft' },
      
      // Drywall
      { id: 'drywall_4x8', name: 'Drywall 4x8', category: 'drywall', unit: 'piece', specifications: { thickness: '1/2"' } },
      { id: 'drywall_screw', name: 'Drywall Screws', category: 'drywall', unit: 'lb' },
      
      // Paint
      { id: 'interior_paint', name: 'Interior Paint', category: 'paint', unit: 'gallon' },
      { id: 'exterior_paint', name: 'Exterior Paint', category: 'paint', unit: 'gallon' },
      { id: 'primer', name: 'Primer', category: 'paint', unit: 'gallon' },
      
      // Fixtures
      { id: 'light_fixture', name: 'Light Fixture', category: 'fixtures', unit: 'piece' },
      { id: 'ceiling_fan', name: 'Ceiling Fan', category: 'fixtures', unit: 'piece' },
      
      // Hardware
      { id: 'nails', name: 'Nails', category: 'hardware', unit: 'lb' },
      { id: 'screws', name: 'Screws', category: 'hardware', unit: 'lb' },
      { id: 'bolts', name: 'Bolts', category: 'hardware', unit: 'piece' },
    ];

    materials.forEach(material => {
      this.materialCatalog.set(material.id, material);
    });
  }

  /**
   * Search for material prices across all providers
   */
  public async searchMaterialPrices(
    materialId: string,
    quantity?: number,
    location?: { lat: number; lng: number }
  ): Promise<MaterialSearchResult | null> {
    const material = this.materialCatalog.get(materialId);
    if (!material) {
      return null;
    }

    // Search marketplace for this material
    const searchQuery = this.buildSearchQuery(material);
    const filters: ViewOnlySearchFilters = {
      query: searchQuery,
      category: 'materials',
      limit: 50,
      providers: ['amazon', 'homedepot', 'lowes', 'walmart', 'target']
    };

    const searchResult = await this.marketplaceService.searchProducts(filters);
    
    // Convert products to material prices
    const prices: MaterialPrice[] = searchResult.products.map(product => ({
      materialId,
      provider: product.provider,
      product,
      unitPrice: product.price,
      bulkPrice: product.bulkPricing && product.bulkPricing.length > 0 ? {
        minQuantity: product.bulkPricing[0].minQuantity,
        unitPrice: product.bulkPricing[0].unitPrice,
        savings: product.bulkPricing[0].savings
      } : undefined,
      availability: {
        inStock: product.inStock,
        estimatedDelivery: product.shipping?.estimatedDays
      },
      lastUpdated: product.metadata.lastUpdated
    }));

    // Calculate statistics
    const validPrices = prices.filter(p => p.unitPrice > 0);
    if (validPrices.length === 0) {
      return {
        material,
        prices: [],
        bestPrice: null,
        bestBulkPrice: null,
        averagePrice: 0,
        priceRange: { min: 0, max: 0 }
      };
    }

    const priceValues = validPrices.map(p => p.unitPrice);
    const averagePrice = priceValues.reduce((a, b) => a + b, 0) / priceValues.length;
    const bestPrice = validPrices.reduce((best, current) => 
      current.unitPrice < best.unitPrice ? current : best
    );

    // Find best bulk price
    const bulkPrices = validPrices.filter(p => p.bulkPrice);
    const bestBulkPrice = bulkPrices.length > 0
      ? bulkPrices.reduce((best, current) => {
          if (!current.bulkPrice || !best.bulkPrice) return best;
          return current.bulkPrice.unitPrice < best.bulkPrice.unitPrice ? current : best;
        })
      : null;

    return {
      material,
      prices,
      bestPrice,
      bestBulkPrice,
      averagePrice,
      priceRange: {
        min: Math.min(...priceValues),
        max: Math.max(...priceValues)
      }
    };
  }

  /**
   * Search for multiple materials at once
   */
  public async searchMultipleMaterials(
    materialIds: string[],
    quantities?: Map<string, number>
  ): Promise<Map<string, MaterialSearchResult>> {
    const results = new Map<string, MaterialSearchResult>();
    
    const searchPromises = materialIds.map(async (id) => {
      const quantity = quantities?.get(id);
      const result = await this.searchMaterialPrices(id, quantity);
      if (result) {
        results.set(id, result);
      }
    });

    await Promise.all(searchPromises);
    return results;
  }

  /**
   * Get material catalog
   */
  public getMaterialCatalog(): MaterialCatalog {
    const materials = Array.from(this.materialCatalog.values());
    const categories = Array.from(new Set(materials.map(m => m.category)));
    
    return {
      materials,
      categories
    };
  }

  /**
   * Get material by ID
   */
  public getMaterial(materialId: string): ConstructionMaterial | null {
    return this.materialCatalog.get(materialId) || null;
  }

  /**
   * Search materials by category
   */
  public getMaterialsByCategory(category: ConstructionMaterial['category']): ConstructionMaterial[] {
    return Array.from(this.materialCatalog.values()).filter(m => m.category === category);
  }

  /**
   * Build search query for material
   */
  private buildSearchQuery(material: ConstructionMaterial): string {
    let query = material.name;
    
    // Add specifications to query if available
    if (material.specifications) {
      const specs = Object.values(material.specifications).join(' ');
      query = `${query} ${specs}`;
    }
    
    return query.trim();
  }

  /**
   * Calculate total cost for materials with quantities
   */
  public calculateMaterialCosts(
    materialQuantities: Map<string, number>,
    useBulkPricing: boolean = true
  ): {
    totalCost: number;
    breakdown: Array<{
      materialId: string;
      materialName: string;
      quantity: number;
      unitPrice: number;
      totalCost: number;
      savings?: number;
      provider?: string;
    }>;
    totalSavings: number;
  } {
    // This would be called after searchMaterialPrices
    // For now, return structure
    return {
      totalCost: 0,
      breakdown: [],
      totalSavings: 0
    };
  }
}

export default ConstructionResourceService;

