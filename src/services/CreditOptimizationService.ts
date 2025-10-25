import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  currency: string;
  bonusCredits?: number;
  features: string[];
  popular?: boolean;
}

export interface AICreditRate {
  model: string;
  inputCostPer1M: number; // Provider cost per 1M input tokens
  outputCostPer1M: number; // Provider cost per 1M output tokens
  markup: number; // 50% markup
  finalInputRate: number; // Final rate after markup
  finalOutputRate: number; // Final rate after markup
}

export interface PaymentSplit {
  token: string;
  burnPercentage: number; // 93% burn
  pitPercentage: number; // 7% pit
  burnAddress: string;
  pitAddress: string;
}

export interface CryptoPayment {
  currency: 'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC';
  amount: number;
  fiatValue: number;
  aiCredits: number;
  burnAmount: number;
  pitAmount: number;
}

export interface UserCredits {
  totalCredits: number;
  usedCredits: number;
  remainingCredits: number;
  lastPurchase?: Date;
  packages: CreditPackage[];
}

export interface CreditUsage {
  action: string;
  creditsUsed: number;
  timestamp: number;
  success: boolean;
  efficiency: number; // 0-1, how efficiently credits were used
}

export interface OptimizationRecommendation {
  type: 'free' | 'upgrade' | 'efficient';
  message: string;
  action: string;
  creditsSaved?: number;
}

class CreditOptimizationService {
  private static instance: CreditOptimizationService;
  private userCredits = new Map<string, UserCredits>();
  private usageHistory = new Map<string, CreditUsage[]>();
  private aiCreditRates = new Map<string, AICreditRate>();
  private paymentSplits = new Map<string, PaymentSplit>();
  
  public static getInstance(): CreditOptimizationService {
    if (!CreditOptimizationService.instance) {
      CreditOptimizationService.instance = new CreditOptimizationService();
    }
    return CreditOptimizationService.instance;
  }

  private constructor() {
    this.initializeAICreditRates();
    this.initializePaymentSplits();
  }

  /**
   * Initialize AI credit rates with 50% markup
   */
  private initializeAICreditRates(): void {
    const markup = 0.5; // 50% markup

    this.aiCreditRates.set('claude-4.5-haiku', {
      model: 'claude-4.5-haiku',
      inputCostPer1M: 0.25, // $0.25 per 1M input tokens (estimated)
      outputCostPer1M: 1.25, // $1.25 per 1M output tokens (estimated)
      markup,
      finalInputRate: 0.25 * (1 + markup), // $0.375 per 1M
      finalOutputRate: 1.25 * (1 + markup) // $1.875 per 1M
    });

    this.aiCreditRates.set('claude-4.5-sonnet', {
      model: 'claude-4.5-sonnet',
      inputCostPer1M: 3.00, // $3.00 per 1M input tokens (estimated)
      outputCostPer1M: 15.00, // $15.00 per 1M output tokens (estimated)
      markup,
      finalInputRate: 3.00 * (1 + markup), // $4.50 per 1M
      finalOutputRate: 15.00 * (1 + markup) // $22.50 per 1M
    });

    this.aiCreditRates.set('gpt-5-mini', {
      model: 'gpt-5-mini',
      inputCostPer1M: 0.50, // $0.50 per 1M input tokens
      outputCostPer1M: 1.50, // $1.50 per 1M output tokens
      markup,
      finalInputRate: 0.50 * (1 + markup), // $0.75 per 1M
      finalOutputRate: 1.50 * (1 + markup) // $2.25 per 1M
    });

    this.aiCreditRates.set('gpt-5', {
      model: 'gpt-5',
      inputCostPer1M: 5.00, // $5.00 per 1M input tokens
      outputCostPer1M: 15.00, // $15.00 per 1M output tokens
      markup,
      finalInputRate: 5.00 * (1 + markup), // $7.50 per 1M
      finalOutputRate: 15.00 * (1 + markup) // $22.50 per 1M
    });

    // Add Claude 4.5 Opus for premium features
    this.aiCreditRates.set('claude-4.5-opus', {
      model: 'claude-4.5-opus',
      inputCostPer1M: 15.00, // $15.00 per 1M input tokens (estimated)
      outputCostPer1M: 75.00, // $75.00 per 1M output tokens (estimated)
      markup,
      finalInputRate: 15.00 * (1 + markup), // $22.50 per 1M
      finalOutputRate: 75.00 * (1 + markup) // $112.50 per 1M
    });
  }

  /**
   * Initialize payment splits for crypto tokens
   */
  private initializePaymentSplits(): void {
    this.paymentSplits.set('SNEK', {
      token: 'SNEK',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    this.paymentSplits.set('PY', {
      token: 'PY',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    this.paymentSplits.set('CO', {
      token: 'CO',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    this.paymentSplits.set('ADA', {
      token: 'ADA',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$Cnftharvey',
      pitAddress: '$Cnftharvey'
    });

    this.paymentSplits.set('USDM', {
      token: 'USDM',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$Cnftharvey',
      pitAddress: '$Cnftharvey'
    });

    this.paymentSplits.set('BTC', {
      token: 'BTC',
      burnPercentage: 0.93, // 93% burn
      pitPercentage: 0.07, // 7% pit
      burnAddress: '$Cnftharvey',
      pitAddress: '$Cnftharvey'
    });
  }

  /**
   * Get user's current credits
   */
  public async getUserCredits(userId: string): Promise<UserCredits> {
    try {
      const stored = await AsyncStorage.getItem(`user_credits_${userId}`);
      if (stored) {
        const credits = JSON.parse(stored);
        this.userCredits.set(userId, credits);
        return credits;
      }
      
      // Default credits for new users
      const defaultCredits: UserCredits = {
        totalCredits: 5, // Free credits for new users
        usedCredits: 0,
        remainingCredits: 5,
        packages: this.getAvailablePackages()
      };
      
      await this.saveUserCredits(userId, defaultCredits);
      return defaultCredits;
    } catch (error) {
      console.error('Error getting user credits:', error);
      return {
        totalCredits: 0,
        usedCredits: 0,
        remainingCredits: 0,
        packages: this.getAvailablePackages()
      };
    }
  }

  /**
   * Use credits for an action
   */
  public async useCredits(
    userId: string,
    action: string,
    creditsRequired: number,
    success: boolean = true
  ): Promise<{
    success: boolean;
    remainingCredits: number;
    efficiency: number;
    recommendation?: OptimizationRecommendation;
  }> {
    try {
      const userCredits = await this.getUserCredits(userId);
      
      if (userCredits.remainingCredits < creditsRequired) {
        return {
          success: false,
          remainingCredits: userCredits.remainingCredits,
          efficiency: 0,
          recommendation: {
            type: 'upgrade',
            message: `You need ${creditsRequired} credits but only have ${userCredits.remainingCredits}`,
            action: 'Purchase more credits',
            creditsSaved: 0
          }
        };
      }

      // Update credits
      const updatedCredits: UserCredits = {
        ...userCredits,
        usedCredits: userCredits.usedCredits + creditsRequired,
        remainingCredits: userCredits.remainingCredits - creditsRequired
      };

      await this.saveUserCredits(userId, updatedCredits);

      // Record usage
      const usage: CreditUsage = {
        action,
        creditsUsed: creditsRequired,
        timestamp: Date.now(),
        success,
        efficiency: this.calculateEfficiency(action, creditsRequired)
      };

      await this.recordUsage(userId, usage);

      // Generate optimization recommendation
      const recommendation = await this.generateOptimizationRecommendation(
        userId,
        action,
        creditsRequired
      );

      return {
        success: true,
        remainingCredits: updatedCredits.remainingCredits,
        efficiency: usage.efficiency,
        recommendation
      };
    } catch (error) {
      console.error('Error using credits:', error);
      return {
        success: false,
        remainingCredits: 0,
        efficiency: 0
      };
    }
  }

  /**
   * Get optimization recommendations
   */
  public async getOptimizationRecommendations(userId: string): Promise<OptimizationRecommendation[]> {
    try {
      const userCredits = await this.getUserCredits(userId);
      const usageHistory = await this.getUsageHistory(userId);
      
      const recommendations: OptimizationRecommendation[] = [];

      // Check if user is using credits inefficiently
      const recentUsage = usageHistory.slice(-10);
      const avgEfficiency = recentUsage.reduce((sum, usage) => sum + usage.efficiency, 0) / recentUsage.length;
      
      if (avgEfficiency < 0.7) {
        recommendations.push({
          type: 'efficient',
          message: 'You can get better results with fewer credits',
          action: 'Try free cross-reference first',
          creditsSaved: Math.round(userCredits.usedCredits * 0.3)
        });
      }

      // Check if user should upgrade
      if (userCredits.remainingCredits < 2) {
        recommendations.push({
          type: 'upgrade',
          message: 'You\'re running low on credits',
          action: 'Purchase a credit package',
          creditsSaved: 0
        });
      }

      // Check for free alternatives
      const freeActions = this.getFreeAlternatives(userId);
      if (freeActions.length > 0) {
        recommendations.push({
          type: 'free',
          message: 'Some actions can be done for free',
          action: 'Use free cross-reference snippets',
          creditsSaved: freeActions.length
        });
      }

      return recommendations;
    } catch (error) {
      console.error('Error getting optimization recommendations:', error);
      return [];
    }
  }

  /**
   * Purchase credit package
   */
  public async purchaseCredits(
    userId: string,
    packageId: string,
    paymentMethod: 'ada' | 'usd'
  ): Promise<{
    success: boolean;
    newCredits: number;
    error?: string;
  }> {
    try {
      const packages = this.getAvailablePackages();
      const selectedPackage = packages.find(pkg => pkg.id === packageId);
      
      if (!selectedPackage) {
        return {
          success: false,
          newCredits: 0,
          error: 'Package not found'
        };
      }

      // Simulate payment processing
      const paymentSuccess = await this.processPayment(selectedPackage, paymentMethod);
      
      if (!paymentSuccess) {
        return {
          success: false,
          newCredits: 0,
          error: 'Payment failed'
        };
      }

      // Add credits to user account
      const userCredits = await this.getUserCredits(userId);
      const totalCredits = selectedPackage.credits + (selectedPackage.bonusCredits || 0);
      
      const updatedCredits: UserCredits = {
        ...userCredits,
        totalCredits: userCredits.totalCredits + totalCredits,
        remainingCredits: userCredits.remainingCredits + totalCredits,
        lastPurchase: new Date()
      };

      await this.saveUserCredits(userId, updatedCredits);

      return {
        success: true,
        newCredits: updatedCredits.remainingCredits
      };
    } catch (error) {
      console.error('Error purchasing credits:', error);
      return {
        success: false,
        newCredits: 0,
        error: error instanceof Error ? error.message : 'Purchase failed'
      };
    }
  }

  /**
   * Get available credit packages - Dynamic based on user history
   */
  public getAvailablePackages(userHistory?: any): CreditPackage[] {
    const baseRate = 1; // $1 = 1 AI Credit (fair for everyone)
    
    // Check if user has spent $51+ to upgrade packages
    const hasHighSpending = userHistory?.totalSpent >= 51;
    
    if (hasHighSpending) {
      return [
        {
          id: 'starter',
          name: 'Starter Pack',
          credits: 25,
          price: 25,
          currency: 'USD',
          features: ['Claude+ access', 'File referencing', 'Screen awareness']
        },
        {
          id: 'pro',
          name: 'Pro Pack',
          credits: 50,
          price: 50,
          currency: 'USD',
          features: ['Advanced Claude+ access', 'Multi-model cross-reference', 'Productivity tips', 'File editing'],
          popular: true
        },
        {
          id: 'enterprise',
          name: 'Enterprise Pack',
          credits: 100,
          price: 100,
          currency: 'USD',
          features: ['Unlimited Claude+ access', 'All AI models', 'Advanced file management', 'Team collaboration']
        }
      ];
    }
    
    return [
      {
        id: 'starter',
        name: 'Starter Pack',
        credits: 10,
        price: 10,
        currency: 'USD',
        features: ['Claude+ access', 'File referencing', 'Screen awareness']
      },
      {
        id: 'pro',
        name: 'Pro Pack',
        credits: 25,
        price: 25,
        currency: 'USD',
        features: ['Advanced Claude+ access', 'Multi-model cross-reference', 'Productivity tips', 'File editing'],
        popular: true
      },
      {
        id: 'enterprise',
        name: 'Enterprise Pack',
        credits: 50,
        price: 50,
        currency: 'USD',
        features: ['Unlimited Claude+ access', 'All AI models', 'Advanced file management', 'Team collaboration']
      }
    ];
  }

  /**
   * Calculate AI credits based on token usage with 50% markup
   */
  public calculateAICredits(model: string, inputTokens: number, outputTokens: number): number {
    const rate = this.aiCreditRates.get(model);
    if (!rate) {
      throw new Error(`Unknown AI model: ${model}`);
    }

    const inputCost = (inputTokens / 1000000) * rate.finalInputRate;
    const outputCost = (outputTokens / 1000000) * rate.finalOutputRate;
    
    return Math.ceil(inputCost + outputCost);
  }

  /**
   * Calculate credits for custom amount in FIAT
   */
  public calculateCreditsForAmount(amount: number, currency: string): number {
    // Convert to USD if needed, then 1:1 ratio for AI credits
    const usdAmount = this.convertToUSD(amount, currency);
    return Math.floor(usdAmount);
  }

  /**
   * Convert crypto amount to USD value
   */
  private convertToUSD(amount: number, currency: string): number {
    // This would integrate with real-time price feeds
    const exchangeRates: Record<string, number> = {
      'USD': 1.0,
      'SNEK': 0.001, // Example rate
      'PY': 0.002,   // Example rate
      'CO': 0.005,   // Example rate
      'ADA': 0.45,   // Example rate
      'USDM': 1.0,   // USD stablecoin
      'BTC': 45000,  // Example rate
      'STRIPE': 1.0, // Credit card
      'PAYPAL': 1.0  // PayPal
    };

    const rate = exchangeRates[currency] || 1.0;
    return amount * rate;
  }

  /**
   * Process crypto payment with burn/pit splits
   */
  public async processCryptoPayment(
    currency: 'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC',
    amount: number,
    userId: string
  ): Promise<CryptoPayment> {
    const fiatValue = this.convertToUSD(amount, currency);
    const aiCredits = this.calculateCreditsForAmount(fiatValue, currency);
    
    const split = this.paymentSplits.get(currency);
    if (!split) {
      throw new Error(`Unknown currency: ${currency}`);
    }

    const burnAmount = amount * split.burnPercentage;
    const pitAmount = amount * split.pitPercentage;

    // Process the payment splits
    await this.executeBurnAndPit(currency, burnAmount, pitAmount, split);

    // Add AI credits to user account
    await this.addCreditsToUser(userId, aiCredits);

    return {
      currency,
      amount,
      fiatValue,
      aiCredits,
      burnAmount,
      pitAmount
    };
  }

  /**
   * Execute burn and pit transactions
   */
  private async executeBurnAndPit(
    currency: string,
    burnAmount: number,
    pitAmount: number,
    split: PaymentSplit
  ): Promise<void> {
    // This would integrate with actual blockchain transactions
    console.log(`Burning ${burnAmount} ${currency} to ${split.burnAddress}`);
    console.log(`Sending ${pitAmount} ${currency} to ${split.pitAddress}`);
    
    // In a real implementation, this would:
    // 1. Send burnAmount to burn address
    // 2. Send pitAmount to pit address
    // 3. Wait for transaction confirmation
    // 4. Update balances
  }

  /**
   * Add AI credits to user account
   */
  private async addCreditsToUser(userId: string, credits: number): Promise<void> {
    const userCredits = this.userCredits.get(userId) || {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
      packages: []
    };

    userCredits.totalCredits += credits;
    userCredits.remainingCredits += credits;
    
    this.userCredits.set(userId, userCredits);
    await this.saveUserCredits(userId);
  }

  /**
   * Get supported payment methods
   */
  public getSupportedPaymentMethods(): string[] {
    return [
      'SNEK',     // Snek token (93% burn, 7% pit)
      'PY',       // PY token (93% burn, 7% pit)
      'CO',       // CO token (93% burn, 7% pit)
      'ADA',      // Cardano (93% burn, 7% pit)
      'USDM',     // USD stablecoin (93% burn, 7% pit)
      'BTC',      // Bitcoin (93% burn, 7% pit)
      'STRIPE',   // Credit cards
      'PAYPAL'    // PayPal
    ];
  }

  /**
   * Get AI credit rates for all models
   */
  public getAICreditRates(): AICreditRate[] {
    return Array.from(this.aiCreditRates.values());
  }

  /**
   * Get payment splits for crypto tokens
   */
  public getPaymentSplits(): PaymentSplit[] {
    return Array.from(this.paymentSplits.values());
  }

  /**
   * Check if action can be done for free
   */
  public canDoForFree(action: string): boolean {
    const freeActions = [
      'instant_cross_reference',
      'basic_search',
      'file_listing',
      'simple_analysis'
    ];
    
    return freeActions.includes(action);
  }

  /**
   * Get free alternatives for user
   */
  private getFreeAlternatives(userId: string): string[] {
    return [
      'Use instant cross-reference snippets',
      'Try basic search first',
      'Use file listing without analysis',
      'Get simple insights before detailed analysis'
    ];
  }

  /**
   * Calculate efficiency of credit usage
   */
  private calculateEfficiency(action: string, creditsUsed: number): number {
    const actionEfficiency = {
      'detailed_analysis': 0.9,
      'cross_reference': 0.8,
      'file_analysis': 0.7,
      'screen_awareness': 0.6,
      'productivity_tips': 0.5
    };
    
    const baseEfficiency = actionEfficiency[action as keyof typeof actionEfficiency] || 0.5;
    const creditEfficiency = Math.max(0, 1 - (creditsUsed - 1) * 0.1); // Penalty for using more credits
    
    return Math.min(baseEfficiency + creditEfficiency, 1.0);
  }

  /**
   * Generate optimization recommendation
   */
  private async generateOptimizationRecommendation(
    userId: string,
    action: string,
    creditsUsed: number
  ): Promise<OptimizationRecommendation | undefined> {
    const userCredits = await this.getUserCredits(userId);
    const usageHistory = await this.getUsageHistory(userId);
    
    // Check if user is using too many credits
    if (creditsUsed > 3) {
      return {
        type: 'efficient',
        message: 'You used many credits for this action',
        action: 'Try free alternatives first',
        creditsSaved: Math.round(creditsUsed * 0.5)
      };
    }

    // Check if user should upgrade
    if (userCredits.remainingCredits < 5) {
      return {
        type: 'upgrade',
        message: 'You\'re running low on credits',
        action: 'Consider purchasing a credit package',
        creditsSaved: 0
      };
    }

    return undefined;
  }

  /**
   * Record usage for analytics
   */
  private async recordUsage(userId: string, usage: CreditUsage): Promise<void> {
    try {
      const currentHistory = await this.getUsageHistory(userId);
      const updatedHistory = [...currentHistory, usage].slice(-50); // Keep last 50 uses
      
      await AsyncStorage.setItem(
        `usage_history_${userId}`,
        JSON.stringify(updatedHistory)
      );
      
      this.usageHistory.set(userId, updatedHistory);
    } catch (error) {
      console.error('Error recording usage:', error);
    }
  }

  /**
   * Get usage history
   */
  private async getUsageHistory(userId: string): Promise<CreditUsage[]> {
    try {
      const stored = await AsyncStorage.getItem(`usage_history_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting usage history:', error);
      return [];
    }
  }

  /**
   * Save user credits
   */
  private async saveUserCredits(userId: string, credits: UserCredits): Promise<void> {
    await AsyncStorage.setItem(`user_credits_${userId}`, JSON.stringify(credits));
    this.userCredits.set(userId, credits);
  }

  /**
   * Process payment (simulated)
   */
  private async processPayment(package_: CreditPackage, paymentMethod: string): Promise<boolean> {
    // Simulate payment processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(true); // Simulate successful payment
      }, 1000);
    });
  }
}

export default CreditOptimizationService;
