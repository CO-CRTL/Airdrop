interface APIPricingTier {
  name: string;
  price: number;
  calls: number;
  duration: number; // in days
  features: string[];
  snekSplit: number; // percentage that goes to SNEK (50%)
}

interface PayAsYouGoRate {
  endpoint: string;
  freeCalls: number;
  paidRate: number; // per call
  snekSplit: number; // 50% goes to SNEK
}

class APIPricingService {
  private static instance: APIPricingService;
  private readonly SNEK_SPLIT = 0.5; // 50% goes to SNEK

  private constructor() {}

  public static getInstance(): APIPricingService {
    if (!APIPricingService.instance) {
      APIPricingService.instance = new APIPricingService();
    }
    return APIPricingService.instance;
  }

  /**
   * Get DATA API pricing tiers
   */
  public getDataAPIPricing(): APIPricingTier[] {
    return [
      {
        name: 'Free Tier',
        price: 0,
        calls: 10,
        duration: 1, // per day
        features: [
          'Basic market data',
          'Price feeds',
          'Standard rate limits',
          'Community support'
        ],
        snekSplit: 0 // No SNEK split for free tier
      },
      {
        name: 'Starter',
        price: 10,
        calls: 1000,
        duration: 30,
        features: [
          'All free tier features',
          'Real-time data',
          'Historical data (30 days)',
          'Priority support',
          'Webhook notifications'
        ],
        snekSplit: this.SNEK_SPLIT
      },
      {
        name: 'Professional',
        price: 50,
        calls: 10000,
        duration: 30,
        features: [
          'All starter features',
          'Advanced analytics',
          'Historical data (1 year)',
          'Custom endpoints',
          'Dedicated support',
          'API key management'
        ],
        snekSplit: this.SNEK_SPLIT
      },
      {
        name: 'Enterprise',
        price: 200,
        calls: 100000,
        duration: 30,
        features: [
          'All professional features',
          'Unlimited historical data',
          'Custom integrations',
          'SLA guarantees',
          'Dedicated account manager',
          'White-label options'
        ],
        snekSplit: this.SNEK_SPLIT
      }
    ];
  }

  /**
   * Get OAuth+ API pricing tiers
   */
  public getOAuthPlusAPIPricing(): APIPricingTier[] {
    return [
      {
        name: 'Free Tier',
        price: 0,
        calls: 10,
        duration: 1, // per day
        features: [
          'Basic authentication',
          'User profile data',
          'Standard rate limits',
          'Community support'
        ],
        snekSplit: 0 // No SNEK split for free tier
      },
      {
        name: 'Developer',
        price: 25,
        calls: 5000,
        duration: 30,
        features: [
          'All free tier features',
          'Advanced user data',
          'Real-time updates',
          'Webhook support',
          'Priority support'
        ],
        snekSplit: this.SNEK_SPLIT
      },
      {
        name: 'Business',
        price: 100,
        calls: 50000,
        duration: 30,
        features: [
          'All developer features',
          'Custom user fields',
          'Bulk operations',
          'Advanced analytics',
          'Dedicated support',
          'Custom integrations'
        ],
        snekSplit: this.SNEK_SPLIT
      },
      {
        name: 'Enterprise',
        price: 500,
        calls: 500000,
        duration: 30,
        features: [
          'All business features',
          'Unlimited calls',
          'Custom authentication flows',
          'SLA guarantees',
          'Dedicated account manager',
          'White-label authentication'
        ],
        snekSplit: this.SNEK_SPLIT
      }
    ];
  }

  /**
   * Get Pay-as-you-go rates for individual endpoints
   */
  public getPayAsYouGoRates(): PayAsYouGoRate[] {
    return [
      // DATA API endpoints
      {
        endpoint: 'GET /api/data/price/{token}',
        freeCalls: 10,
        paidRate: 0.001, // $0.001 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/data/market-data',
        freeCalls: 10,
        paidRate: 0.002, // $0.002 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/data/historical/{token}',
        freeCalls: 5,
        paidRate: 0.005, // $0.005 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/data/trending',
        freeCalls: 10,
        paidRate: 0.001, // $0.001 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/data/portfolio/{address}',
        freeCalls: 5,
        paidRate: 0.01, // $0.01 per call
        snekSplit: this.SNEK_SPLIT
      },

      // OAuth+ API endpoints
      {
        endpoint: 'GET /api/oauth/user/profile',
        freeCalls: 10,
        paidRate: 0.0005, // $0.0005 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/oauth/user/balance',
        freeCalls: 10,
        paidRate: 0.0005, // $0.0005 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'POST /api/oauth/user/update',
        freeCalls: 5,
        paidRate: 0.001, // $0.001 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'GET /api/oauth/user/transactions',
        freeCalls: 5,
        paidRate: 0.002, // $0.002 per call
        snekSplit: this.SNEK_SPLIT
      },
      {
        endpoint: 'POST /api/oauth/auth/refresh',
        freeCalls: 10,
        paidRate: 0.0005, // $0.0005 per call
        snekSplit: this.SNEK_SPLIT
      }
    ];
  }

  /**
   * Calculate cost for a specific usage pattern
   */
  public calculateUsageCost(
    apiType: 'data' | 'oauth',
    calls: number,
    tier?: string
  ): {
    totalCost: number;
    snekShare: number;
    platformShare: number;
    breakdown: {
      tierCost: number;
      overageCost: number;
      freeCallsUsed: number;
      paidCallsUsed: number;
    };
  } {
    const pricing = apiType === 'data' ? this.getDataAPIPricing() : this.getOAuthPlusAPIPricing();
    const payAsYouGoRates = this.getPayAsYouGoRates();
    
    // Find the selected tier
    const selectedTier = tier ? pricing.find(t => t.name === tier) : pricing[0];
    if (!selectedTier) {
      throw new Error('Invalid tier selected');
    }

    // Calculate tier cost
    const tierCost = selectedTier.price;
    const tierCalls = selectedTier.calls;
    
    // Calculate overage
    const overageCalls = Math.max(0, calls - tierCalls);
    const averageRate = payAsYouGoRates
      .filter(rate => rate.endpoint.includes(apiType))
      .reduce((sum, rate) => sum + rate.paidRate, 0) / payAsYouGoRates.length;
    
    const overageCost = overageCalls * averageRate;
    
    // Calculate SNEK split
    const totalCost = tierCost + overageCost;
    const snekShare = totalCost * selectedTier.snekSplit;
    const platformShare = totalCost - snekShare;

    return {
      totalCost,
      snekShare,
      platformShare,
      breakdown: {
        tierCost,
        overageCost,
        freeCallsUsed: Math.min(calls, selectedTier.calls),
        paidCallsUsed: overageCalls
      }
    };
  }

  /**
   * Get recommended tier based on usage
   */
  public getRecommendedTier(
    apiType: 'data' | 'oauth',
    monthlyCalls: number
  ): {
    recommended: string;
    costSavings: number;
    alternatives: Array<{
      tier: string;
      cost: number;
      calls: number;
      savings: number;
    }>;
  } {
    const pricing = apiType === 'data' ? this.getDataAPIPricing() : this.getOAuthPlusAPIPricing();
    
    // Calculate cost for each tier
    const tierCosts = pricing.map(tier => {
      const cost = this.calculateUsageCost(apiType, monthlyCalls, tier.name);
      return {
        tier: tier.name,
        cost: cost.totalCost,
        calls: tier.calls,
        savings: 0
      };
    });

    // Find the most cost-effective tier
    const recommended = tierCosts.reduce((best, current) => 
      current.cost < best.cost ? current : best
    );

    // Calculate savings for each alternative
    const alternatives = tierCosts.map(tier => ({
      ...tier,
      savings: tier.cost - recommended.cost
    }));

    return {
      recommended: recommended.tier,
      costSavings: alternatives.reduce((sum, alt) => sum + alt.savings, 0),
      alternatives
    };
  }

  /**
   * Get O-Commerce pricing (FREE with 7% fee)
   */
  public getOCommercePricing(): {
    platformFee: number; // 7%
    snekSplit: number; // 50% of the 7%
    platformShare: number; // 50% of the 7%
    description: string;
  } {
    return {
      platformFee: 0.07, // 7%
      snekSplit: 0.035, // 3.5% (50% of 7%)
      platformShare: 0.035, // 3.5% (50% of 7%)
      description: 'O-Commerce is FREE to use with a 7% platform fee on transactions. 50% of platform fees go to SNEK holders.'
    };
  }

  /**
   * Generate pricing summary for display
   */
  public getPricingSummary(): {
    dataAPI: {
      tiers: APIPricingTier[];
      payAsYouGo: PayAsYouGoRate[];
    };
    oauthAPI: {
      tiers: APIPricingTier[];
      payAsYouGo: PayAsYouGoRate[];
    };
    oCommerce: {
      platformFee: number;
      snekSplit: number;
      platformShare: number;
    };
    snekBenefits: string[];
  } {
    return {
      dataAPI: {
        tiers: this.getDataAPIPricing(),
        payAsYouGo: this.getPayAsYouGoRates().filter(rate => rate.endpoint.includes('data'))
      },
      oauthAPI: {
        tiers: this.getOAuthPlusAPIPricing(),
        payAsYouGo: this.getPayAsYouGoRates().filter(rate => rate.endpoint.includes('oauth'))
      },
      oCommerce: this.getOCommercePricing(),
      snekBenefits: [
        '50% of all API revenue goes to SNEK holders',
        '50% of O-Commerce platform fees (3.5% of total transaction value)',
        'Automatic distribution to SNEK holders',
        'Transparent revenue sharing',
        'No additional fees or hidden costs'
      ]
    };
  }
}

export default APIPricingService;
