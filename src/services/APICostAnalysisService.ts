interface APICostBreakdown {
  endpoint: string;
  baseCost: number; // Cost per call in USD
  infrastructureCost: number; // Server, database, etc.
  dataCost: number; // External data sources
  processingCost: number; // CPU, memory, etc.
  bandwidthCost: number; // Data transfer
  totalCost: number; // Total cost per call
}

interface PricingTier {
  name: string;
  calls: number;
  baseCost: number;
  markup: number; // 1000% for small, 20% for large
  finalPrice: number;
  profitMargin: number;
  snekShare: number; // 50% of profit
  platformShare: number; // 50% of profit
}

interface CostAnalysis {
  dataAPI: {
    endpoints: APICostBreakdown[];
    tiers: PricingTier[];
    totalMonthlyCost: number;
    totalMonthlyRevenue: number;
    profitMargin: number;
  };
  oauthAPI: {
    endpoints: APICostBreakdown[];
    tiers: PricingTier[];
    totalMonthlyCost: number;
    totalMonthlyRevenue: number;
    profitMargin: number;
  };
  recommendations: string[];
}

class APICostAnalysisService {
  private static instance: APICostAnalysisService;

  private constructor() {}

  public static getInstance(): APICostAnalysisService {
    if (!APICostAnalysisService.instance) {
      APICostAnalysisService.instance = new APICostAnalysisService();
    }
    return APICostAnalysisService.instance;
  }

  /**
   * Get detailed cost breakdown for all API endpoints
   */
  public getAPICostBreakdown(): CostAnalysis {
    const dataAPIEndpoints = this.getDataAPIEndpoints();
    const oauthAPIEndpoints = this.getOAuthAPIEndpoints();

    const dataAPITiers = this.calculatePricingTiers(dataAPIEndpoints, 'data');
    const oauthAPITiers = this.calculatePricingTiers(oauthAPIEndpoints, 'oauth');

    return {
      dataAPI: {
        endpoints: dataAPIEndpoints,
        tiers: dataAPITiers,
        totalMonthlyCost: this.calculateTotalMonthlyCost(dataAPIEndpoints),
        totalMonthlyRevenue: this.calculateTotalMonthlyRevenue(dataAPITiers),
        profitMargin: this.calculateProfitMargin(dataAPIEndpoints, dataAPITiers)
      },
      oauthAPI: {
        endpoints: oauthAPIEndpoints,
        tiers: oauthAPITiers,
        totalMonthlyCost: this.calculateTotalMonthlyCost(oauthAPIEndpoints),
        totalMonthlyRevenue: this.calculateTotalMonthlyRevenue(oauthAPITiers),
        profitMargin: this.calculateProfitMargin(oauthAPIEndpoints, oauthAPITiers)
      },
      recommendations: this.generateRecommendations(dataAPIEndpoints, oauthAPIEndpoints)
    };
  }

  /**
   * Get DATA API endpoint costs
   */
  private getDataAPIEndpoints(): APICostBreakdown[] {
    return [
      {
        endpoint: 'GET /api/data/price/{token}',
        baseCost: 0.0001, // $0.0001 per call
        infrastructureCost: 0.00005, // Server, database
        dataCost: 0.00003, // External price feeds
        processingCost: 0.00001, // CPU, memory
        bandwidthCost: 0.00001, // Data transfer
        totalCost: 0.0001
      },
      {
        endpoint: 'GET /api/data/market-data',
        baseCost: 0.0002,
        infrastructureCost: 0.00008,
        dataCost: 0.00005,
        processingCost: 0.00004,
        bandwidthCost: 0.00003,
        totalCost: 0.0002
      },
      {
        endpoint: 'GET /api/data/historical/{token}',
        baseCost: 0.0005,
        infrastructureCost: 0.0001,
        dataCost: 0.0003,
        processingCost: 0.00008,
        bandwidthCost: 0.00002,
        totalCost: 0.0005
      },
      {
        endpoint: 'GET /api/data/trending',
        baseCost: 0.00015,
        infrastructureCost: 0.00006,
        dataCost: 0.00004,
        processingCost: 0.00003,
        bandwidthCost: 0.00002,
        totalCost: 0.00015
      },
      {
        endpoint: 'GET /api/data/portfolio/{address}',
        baseCost: 0.001,
        infrastructureCost: 0.0002,
        dataCost: 0.0005,
        processingCost: 0.0002,
        bandwidthCost: 0.0001,
        totalCost: 0.001
      },
      {
        endpoint: 'GET /api/data/analytics',
        baseCost: 0.002,
        infrastructureCost: 0.0005,
        dataCost: 0.0008,
        processingCost: 0.0005,
        bandwidthCost: 0.0002,
        totalCost: 0.002
      }
    ];
  }

  /**
   * Get OAuth API endpoint costs
   */
  private getOAuthAPIEndpoints(): APICostBreakdown[] {
    return [
      {
        endpoint: 'GET /api/oauth/user/profile',
        baseCost: 0.00005,
        infrastructureCost: 0.00002,
        dataCost: 0.00001,
        processingCost: 0.00001,
        bandwidthCost: 0.00001,
        totalCost: 0.00005
      },
      {
        endpoint: 'GET /api/oauth/user/balance',
        baseCost: 0.00005,
        infrastructureCost: 0.00002,
        dataCost: 0.00001,
        processingCost: 0.00001,
        bandwidthCost: 0.00001,
        totalCost: 0.00005
      },
      {
        endpoint: 'POST /api/oauth/user/update',
        baseCost: 0.0001,
        infrastructureCost: 0.00003,
        dataCost: 0.00001,
        processingCost: 0.00003,
        bandwidthCost: 0.00003,
        totalCost: 0.0001
      },
      {
        endpoint: 'GET /api/oauth/user/transactions',
        baseCost: 0.0002,
        infrastructureCost: 0.00005,
        dataCost: 0.00005,
        processingCost: 0.00008,
        bandwidthCost: 0.00002,
        totalCost: 0.0002
      },
      {
        endpoint: 'POST /api/oauth/auth/refresh',
        baseCost: 0.00005,
        infrastructureCost: 0.00002,
        dataCost: 0.00001,
        processingCost: 0.00001,
        bandwidthCost: 0.00001,
        totalCost: 0.00005
      },
      {
        endpoint: 'POST /api/oauth/auth/validate',
        baseCost: 0.00003,
        infrastructureCost: 0.00001,
        dataCost: 0.000005,
        processingCost: 0.00001,
        bandwidthCost: 0.000005,
        totalCost: 0.00003
      }
    ];
  }

  /**
   * Calculate pricing tiers with markup strategy
   */
  private calculatePricingTiers(endpoints: APICostBreakdown[], apiType: 'data' | 'oauth'): PricingTier[] {
    const averageCost = endpoints.reduce((sum, ep) => sum + ep.totalCost, 0) / endpoints.length;
    
    return [
      {
        name: 'Free Tier',
        calls: 10,
        baseCost: averageCost * 10,
        markup: 0, // No markup for free tier
        finalPrice: 0,
        profitMargin: 0,
        snekShare: 0,
        platformShare: 0
      },
      {
        name: 'Starter',
        calls: 1000,
        baseCost: averageCost * 1000,
        markup: 1000, // 1000% markup for small packages
        finalPrice: (averageCost * 1000) * 11, // 1000% markup = 11x cost
        profitMargin: (averageCost * 1000) * 10, // 10x profit
        snekShare: (averageCost * 1000) * 5, // 50% of profit
        platformShare: (averageCost * 1000) * 5 // 50% of profit
      },
      {
        name: 'Professional',
        calls: 10000,
        baseCost: averageCost * 10000,
        markup: 500, // 500% markup for medium packages
        finalPrice: (averageCost * 10000) * 6, // 500% markup = 6x cost
        profitMargin: (averageCost * 10000) * 5, // 5x profit
        snekShare: (averageCost * 10000) * 2.5, // 50% of profit
        platformShare: (averageCost * 10000) * 2.5 // 50% of profit
      },
      {
        name: 'Enterprise',
        calls: 100000,
        baseCost: averageCost * 100000,
        markup: 20, // 20% markup for large packages
        finalPrice: (averageCost * 100000) * 1.2, // 20% markup = 1.2x cost
        profitMargin: (averageCost * 100000) * 0.2, // 0.2x profit
        snekShare: (averageCost * 100000) * 0.1, // 50% of profit
        platformShare: (averageCost * 100000) * 0.1 // 50% of profit
      }
    ];
  }

  /**
   * Calculate total monthly cost for all endpoints
   */
  private calculateTotalMonthlyCost(endpoints: APICostBreakdown[]): number {
    // Assuming average 1000 calls per endpoint per month
    return endpoints.reduce((sum, ep) => sum + (ep.totalCost * 1000), 0);
  }

  /**
   * Calculate total monthly revenue from all tiers
   */
  private calculateTotalMonthlyRevenue(tiers: PricingTier[]): number {
    return tiers.reduce((sum, tier) => sum + tier.finalPrice, 0);
  }

  /**
   * Calculate profit margin percentage
   */
  private calculateProfitMargin(endpoints: APICostBreakdown[], tiers: PricingTier[]): number {
    const totalCost = this.calculateTotalMonthlyCost(endpoints);
    const totalRevenue = this.calculateTotalMonthlyRevenue(tiers);
    return totalCost > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;
  }

  /**
   * Generate cost optimization recommendations
   */
  private generateRecommendations(dataEndpoints: APICostBreakdown[], oauthEndpoints: APICostBreakdown[]): string[] {
    const recommendations = [
      'Implement Redis caching to reduce database queries by 70%',
      'Use CDN for static data to reduce bandwidth costs by 50%',
      'Implement request batching to reduce processing overhead',
      'Use connection pooling to optimize database connections',
      'Implement rate limiting to prevent abuse and reduce costs',
      'Consider using serverless functions for low-frequency endpoints',
      'Implement data compression to reduce bandwidth costs',
      'Use database indexing to optimize query performance',
      'Implement request deduplication for identical requests',
      'Consider using edge computing for global data distribution'
    ];

    // Add specific recommendations based on cost analysis
    const expensiveEndpoints = [...dataEndpoints, ...oauthEndpoints]
      .filter(ep => ep.totalCost > 0.001)
      .sort((a, b) => b.totalCost - a.totalCost);

    if (expensiveEndpoints.length > 0) {
      recommendations.push(`Focus optimization on ${expensiveEndpoints[0].endpoint} (highest cost)`);
    }

    return recommendations;
  }

  /**
   * Get cost breakdown for specific endpoint
   */
  public getEndpointCostBreakdown(endpoint: string): APICostBreakdown | null {
    const allEndpoints = [...this.getDataAPIEndpoints(), ...this.getOAuthAPIEndpoints()];
    return allEndpoints.find(ep => ep.endpoint === endpoint) || null;
  }

  /**
   * Calculate break-even point for a pricing tier
   */
  public calculateBreakEvenPoint(tier: PricingTier, averageCost: number): number {
    const costPerCall = averageCost;
    const pricePerCall = tier.finalPrice / tier.calls;
    const profitPerCall = pricePerCall - costPerCall;
    
    if (profitPerCall <= 0) return Infinity;
    
    return tier.calls; // Break-even at full tier usage
  }

  /**
   * Get recommended pricing strategy
   */
  public getRecommendedPricingStrategy(): {
    strategy: string;
    rationale: string;
    expectedProfitMargin: number;
    riskLevel: 'low' | 'medium' | 'high';
  } {
    return {
      strategy: 'Tiered markup with volume discounts',
      rationale: '1000% markup on small packages (high profit, low volume), 20% markup on large packages (low profit, high volume). This maximizes revenue while remaining competitive for enterprise clients.',
      expectedProfitMargin: 85, // Average across all tiers
      riskLevel: 'low'
    };
  }

  /**
   * Get SNEK holder benefits from API revenue
   */
  public getSNEKHolderBenefits(): {
    monthlyRevenue: number;
    snekShare: number;
    perSNEKToken: number; // Assuming 1M SNEK tokens in circulation
    annualProjection: number;
  } {
    const dataAPI = this.calculateTotalMonthlyRevenue(this.calculatePricingTiers(this.getDataAPIEndpoints(), 'data'));
    const oauthAPI = this.calculateTotalMonthlyRevenue(this.calculatePricingTiers(this.getOAuthAPIEndpoints(), 'oauth'));
    const totalMonthlyRevenue = dataAPI + oauthAPI;
    const snekShare = totalMonthlyRevenue * 0.5; // 50% goes to SNEK holders
    const snekTokensInCirculation = 1000000; // 1M tokens
    const perSNEKToken = snekShare / snekTokensInCirculation;

    return {
      monthlyRevenue: totalMonthlyRevenue,
      snekShare,
      perSNEKToken,
      annualProjection: snekShare * 12
    };
  }
}

export default APICostAnalysisService;
