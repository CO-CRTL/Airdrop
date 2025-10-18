interface APIPackage {
  name: string;
  callsPerDay: number;
  costToRun: number; // Our actual cost
  markup: number; // 1000% markup
  finalPrice: number; // Cost * (1 + markup/100)
  profit: number; // finalPrice - costToRun
  snekShare: number; // 50% of profit
  platformShare: number; // 50% of profit
}

interface PayAsYouGoRate {
  endpoint: string;
  costToRun: number; // Our actual cost per call
  markup: number; // 1000% markup
  finalPrice: number; // Cost * 11 (1000% markup)
  profit: number; // finalPrice - costToRun
  snekShare: number; // 50% of profit
  platformShare: number; // 50% of profit
}

class SimplifiedAPIPricingService {
  private static instance: SimplifiedAPIPricingService;
  private readonly MARKUP = 1000; // 1000% markup across all packages
  private readonly SNEK_SPLIT = 0.5; // 50% goes to SNEK holders

  private constructor() {}

  public static getInstance(): SimplifiedAPIPricingService {
    if (!SimplifiedAPIPricingService.instance) {
      SimplifiedAPIPricingService.instance = new SimplifiedAPIPricingService();
    }
    return SimplifiedAPIPricingService.instance;
  }

  /**
   * Get the 2 simplified API packages - FREE and CUSTOM
   */
  public getAPIPackages(): APIPackage[] {
    const averageCostPerCall = 0.0001; // $0.0001 average cost per API call

    return [
      {
        name: 'FREE',
        callsPerDay: 10,
        costToRun: averageCostPerCall * 10, // $0.001 per day
        markup: 0, // No markup for free tier
        finalPrice: 0,
        profit: 0,
        snekShare: 0,
        platformShare: 0
      },
      {
        name: 'CUSTOM',
        callsPerDay: 0, // User sets their own amount
        costToRun: averageCostPerCall, // $0.0001 per call
        markup: this.MARKUP, // 1000% markup
        finalPrice: averageCostPerCall * 11, // $0.0011 per call
        profit: averageCostPerCall * 10, // $0.001 profit per call
        snekShare: averageCostPerCall * 5, // $0.0005 to SNEK per call
        platformShare: averageCostPerCall * 5 // $0.0005 to platform per call
      }
    ];
  }

  /**
   * Get pay-as-you-go rates for individual endpoints
   */
  public getPayAsYouGoRates(): PayAsYouGoRate[] {
    return [
      // DATA API endpoints
      {
        endpoint: 'GET /api/data/price/{token}',
        costToRun: 0.0001,
        markup: this.MARKUP,
        finalPrice: 0.0001 * 11, // $0.0011 per call
        profit: 0.0001 * 10, // $0.001 profit
        snekShare: 0.0001 * 5, // $0.0005 to SNEK
        platformShare: 0.0001 * 5 // $0.0005 to platform
      },
      {
        endpoint: 'GET /api/data/market-data',
        costToRun: 0.0002,
        markup: this.MARKUP,
        finalPrice: 0.0002 * 11, // $0.0022 per call
        profit: 0.0002 * 10, // $0.002 profit
        snekShare: 0.0002 * 5, // $0.001 to SNEK
        platformShare: 0.0002 * 5 // $0.001 to platform
      },
      {
        endpoint: 'GET /api/data/historical/{token}',
        costToRun: 0.0005,
        markup: this.MARKUP,
        finalPrice: 0.0005 * 11, // $0.0055 per call
        profit: 0.0005 * 10, // $0.005 profit
        snekShare: 0.0005 * 5, // $0.0025 to SNEK
        platformShare: 0.0005 * 5 // $0.0025 to platform
      },
      {
        endpoint: 'GET /api/data/trending',
        costToRun: 0.00015,
        markup: this.MARKUP,
        finalPrice: 0.00015 * 11, // $0.00165 per call
        profit: 0.00015 * 10, // $0.0015 profit
        snekShare: 0.00015 * 5, // $0.00075 to SNEK
        platformShare: 0.00015 * 5 // $0.00075 to platform
      },
      {
        endpoint: 'GET /api/data/portfolio/{address}',
        costToRun: 0.001,
        markup: this.MARKUP,
        finalPrice: 0.001 * 11, // $0.011 per call
        profit: 0.001 * 10, // $0.01 profit
        snekShare: 0.001 * 5, // $0.005 to SNEK
        platformShare: 0.001 * 5 // $0.005 to platform
      },

      // OAuth API endpoints
      {
        endpoint: 'GET /api/oauth/user/profile',
        costToRun: 0.00005,
        markup: this.MARKUP,
        finalPrice: 0.00005 * 11, // $0.00055 per call
        profit: 0.00005 * 10, // $0.0005 profit
        snekShare: 0.00005 * 5, // $0.00025 to SNEK
        platformShare: 0.00005 * 5 // $0.00025 to platform
      },
      {
        endpoint: 'GET /api/oauth/user/balance',
        costToRun: 0.00005,
        markup: this.MARKUP,
        finalPrice: 0.00005 * 11, // $0.00055 per call
        profit: 0.00005 * 10, // $0.0005 profit
        snekShare: 0.00005 * 5, // $0.00025 to SNEK
        platformShare: 0.00005 * 5 // $0.00025 to platform
      },
      {
        endpoint: 'POST /api/oauth/user/update',
        costToRun: 0.0001,
        markup: this.MARKUP,
        finalPrice: 0.0001 * 11, // $0.0011 per call
        profit: 0.0001 * 10, // $0.001 profit
        snekShare: 0.0001 * 5, // $0.0005 to SNEK
        platformShare: 0.0001 * 5 // $0.0005 to platform
      },
      {
        endpoint: 'GET /api/oauth/user/transactions',
        costToRun: 0.0002,
        markup: this.MARKUP,
        finalPrice: 0.0002 * 11, // $0.0022 per call
        profit: 0.0002 * 10, // $0.002 profit
        snekShare: 0.0002 * 5, // $0.001 to SNEK
        platformShare: 0.0002 * 5 // $0.001 to platform
      },
      {
        endpoint: 'POST /api/oauth/auth/refresh',
        costToRun: 0.00005,
        markup: this.MARKUP,
        finalPrice: 0.00005 * 11, // $0.00055 per call
        profit: 0.00005 * 10, // $0.0005 profit
        snekShare: 0.00005 * 5, // $0.00025 to SNEK
        platformShare: 0.00005 * 5 // $0.00025 to platform
      }
    ];
  }

  /**
   * Calculate cost for specific usage
   */
  public calculateUsageCost(
    packageName: string,
    calls: number
  ): {
    totalCost: number;
    snekShare: number;
    platformShare: number;
    breakdown: {
      packageCost: number;
      payAsYouGoCost: number;
      totalCalls: number;
      packageCalls: number;
      payAsYouGoCalls: number;
    };
  } {
    const packages = this.getAPIPackages();
    const selectedPackage = packages.find(p => p.name === packageName);
    
    if (!selectedPackage) {
      throw new Error('Invalid package selected');
    }

    let packageCost = 0;
    let payAsYouGoCost = 0;
    let packageCalls = 0;
    let payAsYouGoCalls = 0;

    if (packageName === 'FREE') {
      packageCalls = Math.min(calls, selectedPackage.callsPerDay);
      payAsYouGoCalls = Math.max(0, calls - selectedPackage.callsPerDay);
    } else if (packageName === 'PRO') {
      packageCalls = Math.min(calls, selectedPackage.callsPerDay);
      payAsYouGoCalls = Math.max(0, calls - selectedPackage.callsPerDay);
      packageCost = selectedPackage.finalPrice;
    } else if (packageName === 'PAY_AS_YOU_GO') {
      payAsYouGoCalls = calls;
    }

    // Calculate pay-as-you-go cost
    const payAsYouGoRates = this.getPayAsYouGoRates();
    const averagePayAsYouGoRate = payAsYouGoRates.reduce((sum, rate) => sum + rate.finalPrice, 0) / payAsYouGoRates.length;
    payAsYouGoCost = payAsYouGoCalls * averagePayAsYouGoRate;

    const totalCost = packageCost + payAsYouGoCost;
    const snekShare = totalCost * this.SNEK_SPLIT;
    const platformShare = totalCost - snekShare;

    return {
      totalCost,
      snekShare,
      platformShare,
      breakdown: {
        packageCost,
        payAsYouGoCost,
        totalCalls: calls,
        packageCalls,
        payAsYouGoCalls
      }
    };
  }

  /**
   * Get pricing summary
   */
  public getPricingSummary(): {
    packages: APIPackage[];
    payAsYouGo: PayAsYouGoRate[];
    snekBenefits: string[];
    revenueProjections: {
      monthly: number;
      annual: number;
      snekShare: number;
      platformShare: number;
    };
  } {
    const packages = this.getAPIPackages();
    const payAsYouGo = this.getPayAsYouGoRates();

    // Conservative revenue projections
    const monthlyRevenue = 50000; // $50,000/month
    const annualRevenue = monthlyRevenue * 12;
    const snekShare = annualRevenue * this.SNEK_SPLIT;
    const platformShare = annualRevenue - snekShare;

    return {
      packages,
      payAsYouGo,
      snekBenefits: [
        '50% of all API revenue goes to SNEK holders',
        'Automatic distribution based on SNEK holdings',
        'Transparent on-chain revenue sharing',
        'No additional fees or hidden costs',
        'Scalable rewards as platform grows'
      ],
      revenueProjections: {
        monthly: monthlyRevenue,
        annual: annualRevenue,
        snekShare,
        platformShare
      }
    };
  }
}

export default SimplifiedAPIPricingService;
