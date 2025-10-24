/**
 * Universal CALLERS Credits Service
 * One credit system for all platform services
 */

export interface CALLERSCredits {
  userId: string;
  totalCredits: number;
  usedCredits: number;
  availableCredits: number;
  creditHistory: CreditTransaction[];
  autoTopUp: boolean;
  topUpThreshold: number;
  lastTopUp: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  type: 'purchase' | 'usage' | 'refund' | 'bonus';
  amount: number;
  service: 'oauth' | 'api' | 'claude' | 'bots' | 'general';
  description: string;
  timestamp: Date;
  remainingCredits: number;
}

export interface CreditUsage {
  service: 'oauth' | 'api' | 'claude' | 'bots';
  calls: number;
  creditsUsed: number;
  timestamp: Date;
}

export interface FreeTierLimits {
  oauth: {
    limit: number;
    window: number;
  };
  api: {
    limit: number;
    window: number;
  };
  claude: {
    limit: number;
    window: number;
  };
  bots: {
    limit: number;
    window: number;
  };
}

export interface CreditPricing {
  baseCost: number; // $0.0001
  markupMultiplier: number; // 3x (300%)
  userPrice: number; // $0.0003
  creditsPerDollar: number; // 3333.33
}

export interface PaymentOption {
  method: 'stripe' | 'paypal' | 'btc' | 'ada' | 'snek' | 'py';
  name: string;
  icon: string;
  minimumAmount?: number; // $1 for cards, no minimum for crypto
  burnAddress?: string;
  burnPercentage?: number;
}

class CALLERSCreditService {
  private static instance: CALLERSCreditService;
  private userCredits: Map<string, CALLERSCredits> = new Map();
  private usageTracking: Map<string, CreditUsage[]> = new Map();
  private freeTierUsage: Map<string, Map<string, number>> = new Map();
  
  // Pricing configuration
  private readonly PRICING: CreditPricing = {
    baseCost: 0.0001, // $0.0001 base cost
    markupMultiplier: 3, // 3x markup (300%)
    userPrice: 0.0003, // $0.0003 per credit
    creditsPerDollar: 3333.33 // $1 = 3333.33 CALLERS
  };
  
  // Free tier limits
  private readonly FREE_TIER_LIMITS: FreeTierLimits = {
    oauth: { limit: 50, window: 1000 },
    api: { limit: 10, window: 1000 },
    claude: { limit: 2, window: 24 * 60 * 60 * 1000 },
    bots: { limit: 10, window: 24 * 60 * 60 * 1000 }
  };

  // Payment options
  private readonly PAYMENT_OPTIONS: PaymentOption[] = [
    {
      method: 'stripe',
      name: 'Credit/Debit Card',
      icon: '💳',
      minimumAmount: 1.00 // $1 minimum
    },
    {
      method: 'paypal',
      name: 'PayPal',
      icon: '🅿️',
      minimumAmount: 1.00 // $1 minimum
    },
    {
      method: 'btc',
      name: 'Bitcoin',
      icon: '₿',
      burnAddress: '$cnftharvey',
      burnPercentage: 100
    },
    {
      method: 'ada',
      name: 'Cardano',
      icon: '₳',
      burnAddress: '$cnftharvey',
      burnPercentage: 100
    },
    {
      method: 'snek',
      name: 'SNEK',
      icon: '🐍',
      burnAddress: '$BURNSNEK',
      burnPercentage: 93 // 93% to $BURNSNEK, 7% to $SNEKPIT
    },
    {
      method: 'py',
      name: 'PY Token',
      icon: '⚡',
      burnAddress: '$BURNSNEK',
      burnPercentage: 93 // 93% to $BURNSNEK, 7% to $SNEKPIT
    },
    {
      method: 'co',
      name: 'CO Token',
      icon: '🪙',
      burnAddress: '$BURNSNEK',
      burnPercentage: 93 // 93% to $BURNSNEK, 7% to $SNEKPIT
    }
  ];

  // Burn addresses
  private readonly BURN_ADDRESSES = {
    BURNSNEK: '$BURNSNEK',
    SNEKPIT: '$SNEKPIT',
    CNFTHARVEY: '$cnftharvey'
  };

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): CALLERSCreditService {
    if (!CALLERSCreditService.instance) {
      CALLERSCreditService.instance = new CALLERSCreditService();
    }
    return CALLERSCreditService.instance;
  }

  private initializeService(): void {
    // Initialize service
    console.log('CALLERS Credit Service initialized');
  }

  /**
   * Get user's credit balance
   */
  public async getUserCredits(userId: string): Promise<CALLERSCredits> {
    let credits = this.userCredits.get(userId);
    
    if (!credits) {
      credits = {
        userId,
        totalCredits: 0,
        usedCredits: 0,
        availableCredits: 0,
        creditHistory: [],
        autoTopUp: false,
        topUpThreshold: 1000, // Default threshold
        lastTopUp: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.userCredits.set(userId, credits);
    }
    
    return credits;
  }

  /**
   * Calculate credit price for any amount
   */
  public calculateCreditPrice(creditAmount: number): {
    credits: number;
    price: number;
    pricePerCredit: number;
    savings?: number;
  } {
    const price = creditAmount * this.PRICING.userPrice;
    const pricePerCredit = this.PRICING.userPrice;
    
    // Calculate savings for bulk purchases
    let savings: number | undefined;
    if (creditAmount >= 10000) {
      const bulkDiscount = 0.1; // 10% discount for 10k+ credits
      savings = price * bulkDiscount;
    }
    
    return {
      credits: creditAmount,
      price,
      pricePerCredit,
      savings
    };
  }

  /**
   * Purchase credits with dynamic pricing
   */
  public async purchaseCredits(
    userId: string, 
    creditAmount: number, 
    paymentMethod: string
  ): Promise<{
    success: boolean;
    transactionId?: string;
    newBalance?: number;
    error?: string;
    creditsUsed?: number;
  }> {
    try {
      const pricing = this.calculateCreditPrice(creditAmount);
      const finalPrice = pricing.savings ? pricing.price - pricing.savings : pricing.price;
      
      // Process payment (mock implementation)
      const paymentResult = await this.processPayment(userId, finalPrice, paymentMethod);
      
      if (!paymentResult.success) {
        return { success: false, error: paymentResult.error, creditsUsed: 0 };
      }
      
      // Add credits to user account
      const credits = await this.getUserCredits(userId);
      const newTotal = credits.totalCredits + creditAmount;
      const newAvailable = credits.availableCredits + creditAmount;
      
      // Update credits
      credits.totalCredits = newTotal;
      credits.availableCredits = newAvailable;
      credits.lastTopUp = new Date();
      credits.updatedAt = new Date();
      
      // Add transaction to history
      const transaction: CreditTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: 'purchase',
        amount: creditAmount,
        service: 'general',
        description: `Purchased ${creditAmount} CALLERS credits`,
        timestamp: new Date(),
        remainingCredits: newAvailable
      };
      
      credits.creditHistory.push(transaction);
      this.userCredits.set(userId, credits);
      
      return {
        success: true,
        transactionId: transaction.id,
        newBalance: newAvailable
      };
      
    } catch (error) {
      console.error('Error purchasing credits:', error);
      return { success: false, error: 'Failed to purchase credits', creditsUsed: 0 };
    }
  }

  /**
   * Check if user can make a request (free tier or credits)
   */
  public async canMakeRequest(
    userId: string, 
    service: 'oauth' | 'api' | 'claude' | 'bots'
  ): Promise<{
    allowed: boolean;
    reason?: string;
    creditsRequired?: number;
    freeTierRemaining?: number;
  }> {
    // Check free tier first
    const freeTierCheck = await this.checkFreeTierLimit(userId, service);
    
    if (freeTierCheck.allowed) {
      return {
        allowed: true,
        freeTierRemaining: freeTierCheck.remaining
      };
    }
    
    // Check if user has credits
    const credits = await this.getUserCredits(userId);
    const creditsRequired = this.getCreditsRequiredForService(service);
    
    if (credits.availableCredits >= creditsRequired) {
      return {
        allowed: true,
        creditsRequired
      };
    }
    
    return {
      allowed: false,
      reason: 'Insufficient credits and free tier exhausted',
      creditsRequired
    };
  }

  /**
   * Use credits for a service
   */
  public async useCredits(
    userId: string, 
    service: 'oauth' | 'api' | 'claude' | 'bots',
    calls: number = 1
  ): Promise<{
    success: boolean;
    creditsUsed: number;
    remainingCredits?: number;
    error?: string;
  }> {
    try {
      // Check if request is allowed
      const canMake = await this.canMakeRequest(userId, service);
      
      if (!canMake.allowed) {
        return { success: false, error: canMake.reason, creditsUsed: 0 };
      }
      
      // If free tier, just track usage
      if (canMake.freeTierRemaining !== undefined) {
        await this.trackFreeTierUsage(userId, service, calls);
        return { success: true, creditsUsed: 0 };
      }
      
      // Use credits
      const creditsRequired = this.getCreditsRequiredForService(service) * calls;
      const credits = await this.getUserCredits(userId);
      
      if (credits.availableCredits < creditsRequired) {
        return { success: false, error: 'Insufficient credits', creditsUsed: 0 };
      }
      
      // Deduct credits
      credits.availableCredits -= creditsRequired;
      credits.usedCredits += creditsRequired;
      credits.updatedAt = new Date();
      
      // Add transaction
      const transaction: CreditTransaction = {
        id: `usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: 'usage',
        amount: -creditsRequired,
        service,
        description: `Used ${creditsRequired} credits for ${service} (${calls} calls)`,
        timestamp: new Date(),
        remainingCredits: credits.availableCredits
      };
      
      credits.creditHistory.push(transaction);
      this.userCredits.set(userId, credits);
      
      // Track usage
      await this.trackCreditUsage(userId, service, calls, creditsRequired);
      
      return {
        success: true,
        creditsUsed: creditsRequired,
        remainingCredits: credits.availableCredits
      };
      
    } catch (error) {
      console.error('Error using credits:', error);
      return { success: false, error: 'Failed to use credits', creditsUsed: 0 };
    }
  }

  /**
   * Check free tier limits
   */
  private async checkFreeTierLimit(
    userId: string, 
    service: 'oauth' | 'api' | 'claude' | 'bots'
  ): Promise<{
    allowed: boolean;
    remaining: number;
  }> {
    const limits = this.FREE_TIER_LIMITS[service];
    const now = Date.now();
    
    // Get user's free tier usage
    let userUsage = this.freeTierUsage.get(userId);
    if (!userUsage) {
      userUsage = new Map();
      this.freeTierUsage.set(userId, userUsage);
    }
    
    const serviceUsage = userUsage.get(service) || 0;
    const windowStart = now - limits.window;
    
    // Reset if window has passed
    if (serviceUsage > 0 && now - windowStart > limits.window) {
      userUsage.set(service, 0);
    }
    
    const currentUsage = userUsage.get(service) || 0;
    const remaining = Math.max(0, limits.limit - currentUsage);
    
    return {
      allowed: currentUsage < limits.limit,
      remaining
    };
  }

  /**
   * Track free tier usage
   */
  private async trackFreeTierUsage(
    userId: string, 
    service: 'oauth' | 'api' | 'claude' | 'bots',
    calls: number
  ): Promise<void> {
    let userUsage = this.freeTierUsage.get(userId);
    if (!userUsage) {
      userUsage = new Map();
      this.freeTierUsage.set(userId, userUsage);
    }
    
    const currentUsage = userUsage.get(service) || 0;
    userUsage.set(service, currentUsage + calls);
    this.freeTierUsage.set(userId, userUsage);
  }

  /**
   * Track credit usage
   */
  private async trackCreditUsage(
    userId: string, 
    service: 'oauth' | 'api' | 'claude' | 'bots',
    calls: number,
    creditsUsed: number
  ): Promise<void> {
    let usageHistory = this.usageTracking.get(userId) || [];
    
    const usage: CreditUsage = {
      service,
      calls,
      creditsUsed,
      timestamp: new Date()
    };
    
    usageHistory.push(usage);
    this.usageTracking.set(userId, usageHistory);
  }

  /**
   * Get credits required for each service
   */
  private getCreditsRequiredForService(service: 'oauth' | 'api' | 'claude' | 'bots'): number {
    const costs = {
      oauth: 1, // 1 credit per OAuth request
      api: 2,   // 2 credits per API call
      claude: 5, // 5 credits per Claude request
      bots: 3   // 3 credits per bot action
    };
    
    return costs[service];
  }

  /**
   * Process payment (mock implementation)
   */
  private async processPayment(
    userId: string, 
    amount: number, 
    paymentMethod: string
  ): Promise<{ success: boolean; error?: string }> {
    // Mock payment processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true });
      }, 1000);
    });
  }

  /**
   * Get credit usage history
   */
  public async getCreditHistory(userId: string, limit: number = 50): Promise<CreditTransaction[]> {
    const credits = await this.getUserCredits(userId);
    return credits.creditHistory
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get usage statistics
   */
  public async getUsageStats(userId: string): Promise<{
    totalCreditsUsed: number;
    creditsByService: { [service: string]: number };
    freeTierUsage: { [service: string]: number };
    averageDailyUsage: number;
  }> {
    const credits = await this.getUserCredits(userId);
    const usageHistory = this.usageTracking.get(userId) || [];
    
    const creditsByService: { [service: string]: number } = {};
    let totalCreditsUsed = 0;
    
    usageHistory.forEach(usage => {
      creditsByService[usage.service] = (creditsByService[usage.service] || 0) + usage.creditsUsed;
      totalCreditsUsed += usage.creditsUsed;
    });
    
    const freeTierUsage: { [service: string]: number } = {};
    const userFreeUsage = this.freeTierUsage.get(userId);
    if (userFreeUsage) {
      userFreeUsage.forEach((usage, service) => {
        freeTierUsage[service] = usage;
      });
    }
    
    // Calculate average daily usage (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentUsage = usageHistory.filter(usage => usage.timestamp > thirtyDaysAgo);
    const averageDailyUsage = recentUsage.length / 30;
    
    return {
      totalCreditsUsed,
      creditsByService,
      freeTierUsage,
      averageDailyUsage
    };
  }

  /**
   * Set auto top-up settings
   */
  public async setAutoTopUp(
    userId: string, 
    enabled: boolean, 
    threshold: number = 1000
  ): Promise<void> {
    const credits = await this.getUserCredits(userId);
    credits.autoTopUp = enabled;
    credits.topUpThreshold = threshold;
    credits.updatedAt = new Date();
    this.userCredits.set(userId, credits);
  }

  /**
   * Get pricing information
   */
  public getPricingInfo(): CreditPricing {
    return { ...this.PRICING };
  }

  /**
   * Get available payment options
   */
  public getPaymentOptions(): PaymentOption[] {
    return [...this.PAYMENT_OPTIONS];
  }

  /**
   * Calculate credit purchase with payment method validation
   */
  public calculateCreditPurchase(
    creditAmount: number,
    paymentMethod: 'stripe' | 'paypal' | 'btc' | 'ada' | 'snek' | 'py'
  ): {
    credits: number;
    price: number;
    pricePerCredit: number;
    paymentMethod: string;
    minimumAmount?: number;
    burnAddress?: string;
    burnDistribution?: {
      primary: { address: string; percentage: number; amount: number };
      secondary?: { address: string; percentage: number; amount: number };
    };
    valid: boolean;
    error?: string;
  } {
    const paymentOption = this.PAYMENT_OPTIONS.find(opt => opt.method === paymentMethod);
    
    if (!paymentOption) {
      return {
        credits: 0,
        price: 0,
        pricePerCredit: 0,
        paymentMethod,
        valid: false,
        error: 'Invalid payment method'
      };
    }

    const price = creditAmount * this.PRICING.userPrice;
    const pricePerCredit = this.PRICING.userPrice;

    // Check minimum amount for cards
    if (paymentOption.minimumAmount && price < paymentOption.minimumAmount) {
      return {
        credits: creditAmount,
        price,
        pricePerCredit,
        paymentMethod: paymentOption.name,
        minimumAmount: paymentOption.minimumAmount,
        valid: false,
        error: `Minimum amount is $${paymentOption.minimumAmount}`
      };
    }

    // Calculate burn distribution
    let burnDistribution;
    if (paymentOption.burnAddress) {
      const burnAmount = price * (paymentOption.burnPercentage! / 100);
      
      if (paymentMethod === 'snek' || paymentMethod === 'py') {
        // SNEK and PY: 93% to $BURNSNEK, 7% to $SNEKPIT
        burnDistribution = {
          primary: {
            address: this.BURN_ADDRESSES.BURNSNEK,
            percentage: 93,
            amount: price * 0.93
          },
          secondary: {
            address: this.BURN_ADDRESSES.SNEKPIT,
            percentage: 7,
            amount: price * 0.07
          }
        };
      } else {
        // BTC and ADA: 100% to $cnftharvey
        burnDistribution = {
          primary: {
            address: this.BURN_ADDRESSES.CNFTHARVEY,
            percentage: 100,
            amount: price
          }
        };
      }
    }

    return {
      credits: creditAmount,
      price,
      pricePerCredit,
      paymentMethod: paymentOption.name,
      minimumAmount: paymentOption.minimumAmount,
      burnAddress: paymentOption.burnAddress,
      burnDistribution,
      valid: true
    };
  }

  /**
   * Process credit purchase with new payment structure
   */
  public async purchaseCreditsWithPayment(
    userId: string,
    creditAmount: number,
    paymentMethod: 'stripe' | 'paypal' | 'btc' | 'ada' | 'snek' | 'py',
    paymentData: any
  ): Promise<{
    success: boolean;
    transactionId?: string;
    newBalance?: number;
    burnTransaction?: {
      primary: { address: string; amount: number };
      secondary?: { address: string; amount: number };
    };
    error?: string;
  }> {
    try {
      // Validate purchase
      const calculation = this.calculateCreditPurchase(creditAmount, paymentMethod);
      
      if (!calculation.valid) {
        return { success: false, error: calculation.error };
      }

      // Process payment based on method
      const paymentResult = await this.processPaymentWithMethod(
        userId,
        calculation.price,
        paymentMethod,
        paymentData
      );

      if (!paymentResult.success) {
        return { success: false, error: paymentResult.error };
      }

      // Add credits to user account
      const credits = await this.getUserCredits(userId);
      const newTotal = credits.totalCredits + creditAmount;
      const newAvailable = credits.availableCredits + creditAmount;
      
      // Update credits
      credits.totalCredits = newTotal;
      credits.availableCredits = newAvailable;
      credits.lastTopUp = new Date();
      credits.updatedAt = new Date();
      
      // Add transaction to history
      const transaction: CreditTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: 'purchase',
        amount: creditAmount,
        service: 'general',
        description: `Purchased ${creditAmount} CALLERS credits via ${paymentMethod}`,
        timestamp: new Date(),
        remainingCredits: newAvailable
      };
      
      credits.creditHistory.push(transaction);
      this.userCredits.set(userId, credits);
      
      return {
        success: true,
        transactionId: transaction.id,
        newBalance: newAvailable,
        burnTransaction: calculation.burnDistribution ? {
          primary: {
            address: calculation.burnDistribution.primary.address,
            amount: calculation.burnDistribution.primary.amount
          },
          secondary: calculation.burnDistribution.secondary ? {
            address: calculation.burnDistribution.secondary.address,
            amount: calculation.burnDistribution.secondary.amount
          } : undefined
        } : undefined
      };
      
    } catch (error) {
      console.error('Error purchasing credits:', error);
      return { success: false, error: 'Failed to purchase credits' };
    }
  }

  /**
   * Process payment with specific method
   */
  private async processPaymentWithMethod(
    userId: string,
    amount: number,
    method: 'stripe' | 'paypal' | 'btc' | 'ada' | 'snek' | 'py',
    paymentData: any
  ): Promise<{ success: boolean; error?: string }> {
    // Mock implementation - replace with actual payment processing
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulate payment processing
        if (method === 'stripe' || method === 'paypal') {
          // Card/PayPal processing
          resolve({ success: true });
        } else {
          // Crypto processing
          resolve({ success: true });
        }
      }, 1000);
    });
  }
}

export default CALLERSCreditService;
