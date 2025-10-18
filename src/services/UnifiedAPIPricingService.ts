interface APIPackage {
  name: string;
  type: 'FREE' | 'PAID';
  callsPerDay: number;
  costPerCall: number; // $0.001 for paid packages
  currency: string; // User can select from 7 currencies
  totalCost: number; // Calculated based on calls and currency
  description: string;
}

interface PaymentOption {
  currency: string;
  symbol: string;
  name: string;
  burnAddress: string; // Where tokens go
  icon: string;
}

interface BurnMechanics {
  snekBurn: string; // $SNEKBURN address
  cnftharvey: string; // $cnftharvey address
  snekPercentage: number; // 100% of SNEK goes to burn
  otherPercentage: number; // 100% of other currencies go to cnftharvey
}

class UnifiedAPIPricingService {
  private static instance: UnifiedAPIPricingService;
  private readonly COST_PER_CALL = 0.001; // $0.001 per call
  private readonly FREE_CALLS_PER_DAY = 10;

  private constructor() {}

  public static getInstance(): UnifiedAPIPricingService {
    if (!UnifiedAPIPricingService.instance) {
      UnifiedAPIPricingService.instance = new UnifiedAPIPricingService();
    }
    return UnifiedAPIPricingService.instance;
  }

  /**
   * Get available payment currencies
   */
  public getPaymentCurrencies(): PaymentOption[] {
    return [
      {
        currency: 'ADA',
        symbol: '₳',
        name: 'Cardano',
        burnAddress: '$cnftharvey',
        icon: '🟣'
      },
      {
        currency: 'BTC',
        symbol: '₿',
        name: 'Bitcoin',
        burnAddress: '$cnftharvey',
        icon: '🟠'
      },
      {
        currency: 'SNEK',
        symbol: '🐍',
        name: 'SNEK',
        burnAddress: '$SNEKBURN',
        icon: '🐍'
      },
      {
        currency: 'PY',
        symbol: '⚡',
        name: 'PY Token',
        burnAddress: '$cnftharvey',
        icon: '⚡'
      },
      {
        currency: 'USDC',
        symbol: '$',
        name: 'USD Coin',
        burnAddress: '$cnftharvey',
        icon: '🔵'
      },
      {
        currency: 'USDT',
        symbol: '$',
        name: 'Tether',
        burnAddress: '$cnftharvey',
        icon: '🟢'
      },
      {
        currency: 'USDM',
        symbol: '$',
        name: 'USD Mapped',
        burnAddress: '$cnftharvey',
        icon: '🟡'
      }
    ];
  }

  /**
   * Get burn mechanics configuration
   */
  public getBurnMechanics(): BurnMechanics {
    return {
      snekBurn: '$SNEKBURN',
      cnftharvey: '$cnftharvey',
      snekPercentage: 100, // 100% of SNEK goes to burn
      otherPercentage: 100 // 100% of other currencies go to cnftharvey
    };
  }

  /**
   * Create API package with custom parameters - Only FREE and CUSTOM
   */
  public createAPIPackage(
    callsPerDay: number,
    currency: string,
    packageName?: string
  ): APIPackage {
    const paymentCurrencies = this.getPaymentCurrencies();
    const selectedCurrency = paymentCurrencies.find(c => c.currency === currency);
    
    if (!selectedCurrency) {
      throw new Error(`Unsupported currency: ${currency}`);
    }

    const isFree = callsPerDay <= this.FREE_CALLS_PER_DAY;
    const costPerCall = isFree ? 0 : this.COST_PER_CALL;
    const totalCost = isFree ? 0 : callsPerDay * costPerCall;

    return {
      name: isFree ? 'FREE' : 'CUSTOM',
      type: isFree ? 'FREE' : 'PAID',
      callsPerDay,
      costPerCall,
      currency,
      totalCost,
      description: isFree 
        ? `Free package with ${callsPerDay} calls per day`
        : `Custom package: ${callsPerDay} calls/day at ${selectedCurrency.symbol}${costPerCall} per call`
    };
  }

  /**
   * Calculate package cost in different currencies
   */
  public calculatePackageCost(
    callsPerDay: number,
    currency: string
  ): {
    costPerCall: number;
    totalCost: number;
    currency: string;
    burnAddress: string;
    burnPercentage: number;
  } {
    const isFree = callsPerDay <= this.FREE_CALLS_PER_DAY;
    const costPerCall = isFree ? 0 : this.COST_PER_CALL;
    const totalCost = isFree ? 0 : callsPerDay * costPerCall;

    const paymentCurrencies = this.getPaymentCurrencies();
    const selectedCurrency = paymentCurrencies.find(c => c.currency === currency);
    
    if (!selectedCurrency) {
      throw new Error(`Unsupported currency: ${currency}`);
    }

    const burnMechanics = this.getBurnMechanics();
    const burnAddress = currency === 'SNEK' ? burnMechanics.snekBurn : burnMechanics.cnftharvey;
    const burnPercentage = currency === 'SNEK' ? burnMechanics.snekPercentage : burnMechanics.otherPercentage;

    return {
      costPerCall,
      totalCost,
      currency,
      burnAddress,
      burnPercentage
    };
  }

  /**
   * Get default packages - Only FREE and CUSTOM
   */
  public getDefaultPackages(): APIPackage[] {
    return [
      {
        name: 'FREE',
        type: 'FREE',
        callsPerDay: this.FREE_CALLS_PER_DAY,
        costPerCall: 0,
        currency: 'ADA',
        totalCost: 0,
        description: `Free package with ${this.FREE_CALLS_PER_DAY} calls per day`
      },
      {
        name: 'CUSTOM',
        type: 'PAID',
        callsPerDay: 0, // User sets their own amount
        costPerCall: this.COST_PER_CALL,
        currency: 'ADA',
        totalCost: 0, // Calculated based on user input
        description: 'Custom package: Set your own calls per day at $0.001 per call'
      }
    ];
  }

  /**
   * Process payment for API package
   */
  public async processPayment(
    packageId: string,
    currency: string,
    amount: number,
    userAddress: string
  ): Promise<{
    success: boolean;
    transactionHash?: string;
    burnAddress: string;
    burnAmount: number;
    error?: string;
  }> {
    try {
      const paymentCurrencies = this.getPaymentCurrencies();
      const selectedCurrency = paymentCurrencies.find(c => c.currency === currency);
      
      if (!selectedCurrency) {
        return {
          success: false,
          error: `Unsupported currency: ${currency}`,
          burnAddress: '',
          burnAmount: 0
        };
      }

      const burnMechanics = this.getBurnMechanics();
      const burnAddress = currency === 'SNEK' ? burnMechanics.snekBurn : burnMechanics.cnftharvey;
      const burnAmount = amount; // 100% goes to burn address

      // Create transaction to burn address
      const transactionHash = await this.createBurnTransaction({
        from: userAddress,
        to: burnAddress,
        currency,
        amount,
        metadata: {
          type: 'API_PACKAGE_PAYMENT',
          packageId,
          currency,
          amount,
          burnAddress
        }
      });

      return {
        success: true,
        transactionHash,
        burnAddress,
        burnAmount
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment processing failed',
        burnAddress: '',
        burnAmount: 0
      };
    }
  }

  /**
   * Create burn transaction
   */
  private async createBurnTransaction(params: {
    from: string;
    to: string;
    currency: string;
    amount: number;
    metadata: any;
  }): Promise<string> {
    // This would integrate with your Cardano service
    // For now, return a mock transaction hash
    return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get unified API secret for both DATA and OAUTH APIs
   */
  public generateUnifiedAPISecret(userId: string): {
    secret: string;
    endpoints: string[];
    permissions: string[];
  } {
    const secret = `co_api_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
    
    return {
      secret,
      endpoints: [
        'GET /api/data/price/{token}',
        'GET /api/data/market-data',
        'GET /api/data/historical/{token}',
        'GET /api/data/trending',
        'GET /api/data/portfolio/{address}',
        'GET /api/oauth/user/profile',
        'GET /api/oauth/user/balance',
        'POST /api/oauth/user/update',
        'GET /api/oauth/user/transactions',
        'POST /api/oauth/auth/refresh'
      ],
      permissions: [
        'data:read',
        'oauth:read',
        'oauth:write',
        'user:profile',
        'user:transactions'
      ]
    };
  }

  /**
   * Validate API secret
   */
  public validateAPISecret(secret: string): {
    valid: boolean;
    userId?: string;
    permissions?: string[];
    error?: string;
  } {
    try {
      // Parse secret to extract userId
      const parts = secret.split('_');
      if (parts.length < 3 || parts[0] !== 'co' || parts[1] !== 'api') {
        return {
          valid: false,
          error: 'Invalid API secret format'
        };
      }

      const userId = parts[2];
      
      return {
        valid: true,
        userId,
        permissions: [
          'data:read',
          'oauth:read',
          'oauth:write',
          'user:profile',
          'user:transactions'
        ]
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Failed to validate API secret'
      };
    }
  }

  /**
   * Get content creator currency options
   */
  public getContentCreatorCurrencies(): {
    default: string[];
    custom: string[];
    editable: boolean;
  } {
    return {
      default: ['ADA', 'BTC', 'SNEK', 'PY', 'USDC', 'USDT', 'USDM'],
      custom: [], // Content creators can add any Cardano token
      editable: true
    };
  }

  /**
   * Update content creator watchlist
   */
  public async updateContentCreatorWatchlist(
    creatorId: string,
    currencies: string[]
  ): Promise<{
    success: boolean;
    updatedCurrencies: string[];
    error?: string;
  }> {
    try {
      // Validate currencies are supported
      const supportedCurrencies = this.getPaymentCurrencies().map(c => c.currency);
      const validCurrencies = currencies.filter(c => supportedCurrencies.includes(c));
      
      if (validCurrencies.length === 0) {
        return {
          success: false,
          updatedCurrencies: [],
          error: 'No valid currencies provided'
        };
      }

      // Update creator's watchlist
      // This would save to database
      console.log(`Updated watchlist for creator ${creatorId}:`, validCurrencies);

      return {
        success: true,
        updatedCurrencies: validCurrencies
      };
    } catch (error) {
      return {
        success: false,
        updatedCurrencies: [],
        error: error instanceof Error ? error.message : 'Failed to update watchlist'
      };
    }
  }
}

export default UnifiedAPIPricingService;
