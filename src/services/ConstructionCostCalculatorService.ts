/**
 * ConstructionCostCalculatorService
 * AI-powered construction cost calculator
 * Aggregates material costs, labor costs, delivery, and land data
 */

import ConstructionResourceService, { MaterialSearchResult, ConstructionMaterial } from './ConstructionResourceService';
import ConstructionLaborService, { ProjectLaborEstimate, WorkerType } from './ConstructionLaborService';
import DeliveryService, { DeliveryAddress, MaterialDelivery } from './DeliveryService';
import UnifiedMapService from './UnifiedMapService';

export interface ProjectSpecification {
  type: 'house' | 'addition' | 'renovation' | 'commercial' | 'custom';
  size: {
    squareFeet?: number;
    rooms?: number;
    floors?: number;
    bedrooms?: number;
    bathrooms?: number;
  };
  description?: string; // Natural language description
  location?: {
    address?: string;
    city?: string;
    state?: string;
    coordinates?: { lat: number; lng: number };
  };
  timeline?: {
    startDate?: string;
    deadline?: string;
  };
  budget?: number;
  preferences?: {
    useBulkPricing?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
    ecoFriendly?: boolean;
  };
}

export interface MaterialRequirement {
  materialId: string;
  materialName: string;
  category: string;
  quantity: number;
  unit: string;
  estimatedCost: number;
  bulkCost?: number;
  savings?: number;
  provider?: string;
}

export interface CostBreakdown {
  materials: {
    items: MaterialRequirement[];
    subtotal: number;
    bulkSavings: number;
    total: number;
  };
  labor: {
    workers: Array<{
      type: WorkerType;
      hours: number;
      rate: number;
      cost: number;
    }>;
    subtotal: number;
    total: number;
  };
  delivery: {
    cost: number;
    method: string;
    estimatedDays: number;
  };
  land?: {
    cost: number;
    address: string;
    source: string;
  };
  permits: {
    cost: number;
    estimated: boolean;
  };
  contingency: {
    percentage: number;
    amount: number;
  };
  total: number;
}

export interface ProjectEstimate {
  projectId: string;
  specification: ProjectSpecification;
  costBreakdown: CostBreakdown;
  timeline: {
    startDate: string;
    endDate: string;
    duration: number; // days
    phases: Array<{
      phase: string;
      duration: number;
      cost: number;
    }>;
  };
  recommendations: Array<{
    type: 'material' | 'labor' | 'delivery' | 'timeline';
    message: string;
    savings?: number;
    impact?: string;
  }>;
  alternatives?: Array<{
    description: string;
    costDifference: number;
    pros: string[];
    cons: string[];
  }>;
  generatedAt: string;
}

class ConstructionCostCalculatorService {
  private static instance: ConstructionCostCalculatorService;
  private resourceService: ConstructionResourceService;
  private laborService: ConstructionLaborService;
  private deliveryService: DeliveryService;
  private mapService: UnifiedMapService;

  private constructor() {
    this.resourceService = ConstructionResourceService.getInstance();
    this.laborService = ConstructionLaborService.getInstance();
    this.deliveryService = DeliveryService.getInstance();
    this.mapService = UnifiedMapService.getInstance();
  }

  public static getInstance(): ConstructionCostCalculatorService {
    if (!ConstructionCostCalculatorService.instance) {
      ConstructionCostCalculatorService.instance = new ConstructionCostCalculatorService();
    }
    return ConstructionCostCalculatorService.instance;
  }

  /**
   * Calculate complete project cost estimate
   */
  public async calculateProjectCost(spec: ProjectSpecification): Promise<ProjectEstimate> {
    const projectId = `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // 1. Estimate material requirements
    const materialRequirements = await this.estimateMaterials(spec);

    // 2. Get material prices
    const materialCosts = await this.getMaterialCosts(materialRequirements, spec.preferences?.useBulkPricing || false);

    // 3. Estimate labor requirements
    const laborEstimate = this.estimateLabor(spec);

    // 4. Calculate delivery costs
    const deliveryCost = await this.calculateDeliveryCost(
      materialRequirements,
      spec.location
    );

    // 5. Get land cost if applicable
    const landCost = spec.type === 'house' && spec.location
      ? await this.getLandCost(spec.location)
      : undefined;

    // 6. Estimate permits
    const permitCost = this.estimatePermitCost(spec);

    // 7. Build cost breakdown
    const costBreakdown: CostBreakdown = {
      materials: {
        items: materialCosts,
        subtotal: materialCosts.reduce((sum, m) => sum + (m.bulkCost || m.estimatedCost), 0),
        bulkSavings: materialCosts.reduce((sum, m) => sum + (m.savings || 0), 0),
        total: materialCosts.reduce((sum, m) => sum + (m.bulkCost || m.estimatedCost), 0)
      },
      labor: {
        workers: laborEstimate.workers.map(w => ({
          type: w.workerType,
          hours: w.hours,
          rate: w.hourlyRate,
          cost: w.totalCost
        })),
        subtotal: laborEstimate.totalLaborCost,
        total: laborEstimate.totalLaborCost
      },
      delivery: {
        cost: deliveryCost,
        method: 'standard',
        estimatedDays: 3
      },
      land: landCost,
      permits: permitCost,
      contingency: {
        percentage: 10,
        amount: 0 // Will be calculated
      },
      total: 0 // Will be calculated
    };

    // Calculate totals
    const subtotal = costBreakdown.materials.total +
                     costBreakdown.labor.total +
                     costBreakdown.delivery.cost +
                     (costBreakdown.land?.cost || 0) +
                     costBreakdown.permits.cost;

    costBreakdown.contingency.amount = subtotal * (costBreakdown.contingency.percentage / 100);
    costBreakdown.total = subtotal + costBreakdown.contingency.amount;

    // 8. Generate recommendations
    const recommendations = this.generateRecommendations(costBreakdown, materialCosts, spec);

    // 9. Generate alternatives
    const alternatives = await this.generateAlternatives(spec, costBreakdown);

    // 10. Build timeline
    const timeline = {
      startDate: spec.timeline?.startDate || new Date().toISOString(),
      endDate: laborEstimate.timeline.endDate,
      duration: laborEstimate.estimatedDuration,
      phases: laborEstimate.timeline.phases
    };

    return {
      projectId,
      specification: spec,
      costBreakdown,
      timeline,
      recommendations,
      alternatives,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Estimate material requirements based on project spec
   */
  private async estimateMaterials(spec: ProjectSpecification): Promise<Map<string, number>> {
    const requirements = new Map<string, number>();
    const catalog = this.resourceService.getMaterialCatalog();

    // Base estimates by project type and size
    if (spec.type === 'house') {
      const sqft = spec.size.squareFeet || 2000;
      const floors = spec.size.floors || 1;
      const bathrooms = spec.size.bathrooms || 2;

      // Lumber (framing)
      requirements.set('2x4_stud', Math.ceil(sqft * 2 * floors)); // 2 studs per sqft
      requirements.set('2x6_stud', Math.ceil(sqft * 0.5 * floors));
      requirements.set('plywood_4x8', Math.ceil(sqft / 32 * floors)); // Sheathing
      requirements.set('osb_4x8', Math.ceil(sqft / 32 * floors));

      // Roofing
      requirements.set('asphalt_shingle', Math.ceil(sqft / floors * 1.2)); // 20% overhang
      requirements.set('roofing_felt', Math.ceil(sqft / floors * 1.2));

      // Drywall
      requirements.set('drywall_4x8', Math.ceil(sqft * 2.5 / 32)); // Interior walls
      requirements.set('drywall_screw', Math.ceil(sqft * 0.5)); // lbs

      // Insulation
      requirements.set('fiberglass_batt', Math.ceil(sqft * 2)); // Walls and ceiling

      // Paint
      requirements.set('interior_paint', Math.ceil(sqft * 0.01)); // gallons
      requirements.set('exterior_paint', Math.ceil(sqft * 0.005));

      // Electrical
      requirements.set('romex_12_2', Math.ceil(sqft * 2)); // linear feet
      requirements.set('electrical_box', Math.ceil(sqft / 100)); // Rough estimate
      requirements.set('outlet', Math.ceil(sqft / 50));

      // Plumbing
      requirements.set('pvc_pipe_1_2', Math.ceil(sqft * 0.5));
      requirements.set('copper_pipe_1_2', Math.ceil(sqft * 0.3));
      requirements.set('toilet', bathrooms);
      requirements.set('sink_faucet', bathrooms * 2);

      // Fixtures
      requirements.set('light_fixture', Math.ceil(sqft / 100));
    } else if (spec.type === 'renovation') {
      // Smaller quantities for renovation
      const sqft = spec.size.squareFeet || 500;
      requirements.set('drywall_4x8', Math.ceil(sqft / 32));
      requirements.set('interior_paint', Math.ceil(sqft * 0.01));
      requirements.set('drywall_screw', Math.ceil(sqft * 0.3));
    }

    return requirements;
  }

  /**
   * Get material costs with bulk pricing options
   */
  private async getMaterialCosts(
    requirements: Map<string, number>,
    useBulkPricing: boolean
  ): Promise<MaterialRequirement[]> {
    const materialCosts: MaterialRequirement[] = [];

    for (const [materialId, quantity] of requirements.entries()) {
      const material = this.resourceService.getMaterial(materialId);
      if (!material) continue;

      const priceResult = await this.resourceService.searchMaterialPrices(materialId, quantity);
      if (!priceResult || priceResult.prices.length === 0) continue;

      const bestPrice = useBulkPricing && priceResult.bestBulkPrice
        ? priceResult.bestBulkPrice
        : priceResult.bestPrice;

      if (!bestPrice) continue;

      const unitPrice = bestPrice.bulkPrice?.unitPrice || bestPrice.unitPrice;
      const estimatedCost = unitPrice * quantity;
      const bulkCost = bestPrice.bulkPrice && quantity >= bestPrice.bulkPrice.minQuantity
        ? bestPrice.bulkPrice.unitPrice * quantity
        : undefined;
      const savings = bulkCost ? estimatedCost - bulkCost : undefined;

      materialCosts.push({
        materialId,
        materialName: material.name,
        category: material.category,
        quantity,
        unit: material.unit,
        estimatedCost,
        bulkCost,
        savings,
        provider: bestPrice.provider
      });
    }

    return materialCosts;
  }

  /**
   * Estimate labor requirements
   */
  private estimateLabor(spec: ProjectSpecification): ProjectLaborEstimate {
    const workerTypes: WorkerType[] = [];

    if (spec.type === 'house') {
      workerTypes.push('general_contractor', 'carpenter', 'electrician', 'plumber', 'roofer', 'painter', 'drywaller');
    } else if (spec.type === 'renovation') {
      workerTypes.push('handyman', 'carpenter', 'painter', 'drywaller');
    } else if (spec.type === 'addition') {
      workerTypes.push('carpenter', 'electrician', 'plumber', 'roofer', 'painter');
    }

    const projectSize = spec.size.squareFeet
      ? spec.size.squareFeet > 3000 ? 'large' : spec.size.squareFeet > 1500 ? 'medium' : 'small'
      : 'medium';

    return this.laborService.estimateLaborCost(
      spec.type,
      workerTypes,
      spec.location,
      projectSize
    );
  }

  /**
   * Calculate delivery cost
   */
  private async calculateDeliveryCost(
    requirements: Map<string, number>,
    location?: ProjectSpecification['location']
  ): Promise<number> {
    if (!location || !location.coordinates) {
      return 0; // No delivery if no location
    }

    const materials: MaterialDelivery[] = [];
    const catalog = this.resourceService.getMaterialCatalog();

    for (const [materialId, quantity] of requirements.entries()) {
      const material = catalog.materials.find(m => m.id === materialId);
      if (!material) continue;

      // Estimate weight (simplified)
      const weightPerUnit = this.estimateMaterialWeight(material);
      materials.push({
        materialId,
        quantity,
        weight: weightPerUnit * quantity
      });
    }

    const from: DeliveryAddress = {
      city: 'Distribution Center',
      state: 'TX',
      coordinates: { lat: 30.2672, lng: -97.7431 } // Austin
    };

    const to: DeliveryAddress = {
      city: location.city || '',
      state: location.state || '',
      coordinates: location.coordinates
    };

    return await this.deliveryService.calculateTotalDeliveryCost(materials, from, to);
  }

  /**
   * Estimate material weight (simplified)
   */
  private estimateMaterialWeight(material: ConstructionMaterial): number {
    // Rough weight estimates in lbs per unit
    const weights: Record<string, number> = {
      '2x4_stud': 2.5,
      '2x6_stud': 3.5,
      'plywood_4x8': 60,
      'osb_4x8': 50,
      'concrete_mix_80lb': 80,
      'drywall_4x8': 70,
      'interior_paint': 10,
      'exterior_paint': 10
    };

    return weights[material.id] || 5; // Default 5 lbs
  }

  /**
   * Get land cost from map/property services
   */
  private async getLandCost(location: ProjectSpecification['location']): Promise<{
    cost: number;
    address: string;
    source: string;
  } | undefined> {
    if (!location) return undefined;

    // In production, this would query property APIs (Zillow, local GIS, etc.)
    // For now, return estimated cost based on location
    const estimatedCostPerAcre = 50000; // Default estimate
    const lotSize = 0.25; // Assume 0.25 acres

    return {
      cost: estimatedCostPerAcre * lotSize,
      address: location.address || `${location.city}, ${location.state}`,
      source: 'Estimated'
    };
  }

  /**
   * Estimate permit costs
   */
  private estimatePermitCost(spec: ProjectSpecification): { cost: number; estimated: boolean } {
    // Simplified permit cost estimation
    let baseCost = 500;

    if (spec.type === 'house') {
      baseCost = 2000 + (spec.size.squareFeet || 2000) * 0.5;
    } else if (spec.type === 'addition') {
      baseCost = 1000 + (spec.size.squareFeet || 500) * 0.5;
    } else if (spec.type === 'renovation') {
      baseCost = 500;
    }

    return {
      cost: baseCost,
      estimated: true
    };
  }

  /**
   * Generate cost-saving recommendations
   */
  private generateRecommendations(
    breakdown: CostBreakdown,
    materials: MaterialRequirement[],
    spec: ProjectSpecification
  ): Array<{
    type: 'material' | 'labor' | 'delivery' | 'timeline';
    message: string;
    savings?: number;
    impact?: string;
  }> {
    const recommendations: Array<{
      type: 'material' | 'labor' | 'delivery' | 'timeline';
      message: string;
      savings?: number;
      impact?: string;
    }> = [];

    // Material recommendations
    if (breakdown.materials.bulkSavings > 0) {
      recommendations.push({
        type: 'material',
        message: `Bulk pricing available: Save $${breakdown.materials.bulkSavings.toFixed(2)} by buying in bulk`,
        savings: breakdown.materials.bulkSavings,
        impact: 'high'
      });
    }

    const materialsWithoutBulk = materials.filter(m => !m.bulkCost && m.quantity > 10);
    if (materialsWithoutBulk.length > 0) {
      recommendations.push({
        type: 'material',
        message: `${materialsWithoutBulk.length} materials could benefit from bulk pricing`,
        impact: 'medium'
      });
    }

    // Delivery recommendations
    if (breakdown.delivery.cost > 500) {
      recommendations.push({
        type: 'delivery',
        message: 'Consider local pickup to save on delivery costs',
        impact: 'medium'
      });
    }

    // Timeline recommendations
    if (spec.preferences?.prioritizeCost) {
      recommendations.push({
        type: 'timeline',
        message: 'Extending timeline by 2-3 weeks could reduce labor costs by 10-15%',
        impact: 'medium'
      });
    }

    return recommendations;
  }

  /**
   * Generate alternative options
   */
  private async generateAlternatives(
    spec: ProjectSpecification,
    currentBreakdown: CostBreakdown
  ): Promise<Array<{
    description: string;
    costDifference: number;
    pros: string[];
    cons: string[];
  }>> {
    const alternatives: Array<{
      description: string;
      costDifference: number;
      pros: string[];
      cons: string[];
    }> = [];

    // Alternative: Use cheaper materials
    alternatives.push({
      description: 'Use alternative materials (e.g., OSB instead of plywood)',
      costDifference: -currentBreakdown.materials.total * 0.15,
      pros: ['15% material cost savings', 'Similar quality'],
      cons: ['Slightly different appearance', 'May require adjustments']
    });

    // Alternative: DIY some work
    alternatives.push({
      description: 'DIY painting and basic installation',
      costDifference: -currentBreakdown.labor.total * 0.2,
      pros: ['20% labor cost savings', 'More control'],
      cons: ['Time investment', 'Requires skills', 'Longer timeline']
    });

    return alternatives;
  }
}

export default ConstructionCostCalculatorService;

