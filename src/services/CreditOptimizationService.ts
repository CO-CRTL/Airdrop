import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TokenPackage {
  id: string;
  name: string;
  tokens: number;
  price: number;
  currency: string;
  bonusTokens?: number;
  features: string[];
  popular?: boolean;
}

export interface AITokenRate {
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
  currency: 'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC' | 'ERG';
  amount: number;
  fiatValue: number;
  aiTokens: number;
  burnAmount: number;
  pitAmount: number;
}

export interface UserTokens {
  totalTokens: number;
  usedTokens: number;
  remainingTokens: number;
  lastPurchase?: Date;
  packages: TokenPackage[];
}

export interface TokenUsage {
  action: string;
  tokensUsed: number;
  timestamp: number;
  success: boolean;
  efficiency: number; // 0-1, how efficiently tokens were used
}

export interface OptimizationRecommendation {
  type: 'free' | 'upgrade' | 'efficient';
  message: string;
  action: string;
  tokensSaved?: number;
}

class TokenOptimizationService {
  private static instance: TokenOptimizationService;
  private userTokens = new Map<string, UserTokens>();
  private usageHistory = new Map<string, TokenUsage[]>();
  private aiTokenRates = new Map<string, AITokenRate>();
  private paymentSplits = new Map<string, PaymentSplit>();
  
  public static getInstance(): TokenOptimizationService {
    if (!TokenOptimizationService.instance) {
      TokenOptimizationService.instance = new TokenOptimizationService();
    }
    return TokenOptimizationService.instance;
  }

  private constructor() {
    this.initializeAITokenRates();
    this.initializePaymentSplits();
  }

  /**
   * Initialize AI token rates with 50% markup
   */
  private initializeAITokenRates(): void {
    const markup = 0.5; // 50% markup

    this.aiTokenRates.set('claude-4.5-haiku', {
      model: 'claude-4.5-haiku',
      inputCostPer1M: 0.25, // $0.25 per 1M input tokens (estimated)
      outputCostPer1M: 1.25, // $1.25 per 1M output tokens (estimated)
      markup,
      finalInputRate: 0.25 * (1 + markup), // $0.375 per 1M
      finalOutputRate: 1.25 * (1 + markup) // $1.875 per 1M
    });

    this.aiTokenRates.set('claude-4.5-sonnet', {
      model: 'claude-4.5-sonnet',
      inputCostPer1M: 3.00, // $3.00 per 1M input tokens (estimated)
      outputCostPer1M: 15.00, // $15.00 per 1M output tokens (estimated)
      markup,
      finalInputRate: 3.00 * (1 + markup), // $4.50 per 1M
      finalOutputRate: 15.00 * (1 + markup) // $22.50 per 1M
    });

    this.aiTokenRates.set('gpt-5-mini', {
      model: 'gpt-5-mini',
      inputCostPer1M: 0.50, // $0.50 per 1M input tokens
      outputCostPer1M: 1.50, // $1.50 per 1M output tokens
      markup,
      finalInputRate: 0.50 * (1 + markup), // $0.75 per 1M
      finalOutputRate: 1.50 * (1 + markup) // $2.25 per 1M
    });

    this.aiTokenRates.set('gpt-5', {
      model: 'gpt-5',
      inputCostPer1M: 5.00, // $5.00 per 1M input tokens
      outputCostPer1M: 15.00, // $15.00 per 1M output tokens
      markup,
      finalInputRate: 5.00 * (1 + markup), // $7.50 per 1M
      finalOutputRate: 15.00 * (1 + markup) // $22.50 per 1M
    });

    this.aiTokenRates.set('claude-4.5-opus', {
      model: 'claude-4.5-opus',
      inputCostPer1M: 15.00, // $15.00 per 1M input tokens (estimated)
      outputCostPer1M: 75.00, // $75.00 per 1M output tokens (estimated)
      markup,
      finalInputRate: 15.00 * (1 + markup), // $22.50 per 1M
      finalOutputRate: 75.00 * (1 + markup) // $112.50 per 1M
    });

    this.aiTokenRates.set('dall-e-3', {
      model: 'dall-e-3',
      inputCostPer1M: 0, // Images don't use token pricing
      outputCostPer1M: 0,
      markup,
      finalInputRate: 0, // Not applicable
      finalOutputRate: 0.04 // $0.04 per image with 50% markup (provider cost is ~$0.027)
    });

    this.aiTokenRates.set('video-generation', {
      model: 'video-generation',
      inputCostPer1M: 0,
      outputCostPer1M: 0,
      markup,
      finalInputRate: 0,
      finalOutputRate: 0.40 // $0.40 per video (approx $0.27 cost + 50% markup)
    });
  }

  /**
   * Initialize payment splits for crypto tokens
   */
  private initializePaymentSplits(): void {
    // SNEK tokens: 90% burn, 10% pit
    this.paymentSplits.set('SNEK', {
      token: 'SNEK',
      burnPercentage: 0.90, // 90% burn
      pitPercentage: 0.10, // 10% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    this.paymentSplits.set('PY', {
      token: 'PY',
      burnPercentage: 0.90, // 90% burn
      pitPercentage: 0.10, // 10% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    this.paymentSplits.set('CO', {
      token: 'CO',
      burnPercentage: 0.90, // 90% burn
      pitPercentage: 0.10, // 10% pit
      burnAddress: '$BURNSNEK',
      pitAddress: '$SNEKPIT'
    });

    // ADA/ERG/USDM/BTC: Can be used for Babel fees (no burn/pit for payments)
    // These fund airdrop dispensing costs
    this.paymentSplits.set('ADA', {
      token: 'ADA',
      burnPercentage: 0, // Not burned - used for airdrop fees
      pitPercentage: 0, // Not sent to pit
      burnAddress: 'used_for_airdrop_fees', // Reserved for airdrop transaction fees
      pitAddress: 'used_for_airdrop_fees'
    });

    this.paymentSplits.set('ERG', {
      token: 'ERG',
      burnPercentage: 0, // Not burned - used for airdrop fees
      pitPercentage: 0, // Not sent to pit
      burnAddress: 'used_for_airdrop_fees', // Reserved for airdrop transaction fees
      pitAddress: 'used_for_airdrop_fees'
    });

    this.paymentSplits.set('USDM', {
      token: 'USDM',
      burnPercentage: 0, // Not burned - used for airdrop fees
      pitPercentage: 0, // Not sent to pit
      burnAddress: 'used_for_airdrop_fees', // Reserved for airdrop transaction fees
      pitAddress: 'used_for_airdrop_fees'
    });

    this.paymentSplits.set('BTC', {
      token: 'BTC',
      burnPercentage: 0, // Not burned - used for airdrop fees
      pitPercentage: 0, // Not sent to pit
      burnAddress: 'used_for_airdrop_fees', // Reserved for airdrop transaction fees
      pitAddress: 'used_for_airdrop_fees'
    });
  }

  /**
   * Get user's current tokens (login required for paid features)
   */
  public async getUserTokens(userId: string): Promise<UserTokens> {
    try {
      const stored = await AsyncStorage.getItem(`user_tokens_${userId}`);
      if (stored) {
        const tokens = JSON.parse(stored);
        this.userTokens.set(userId, tokens);
        return tokens;
      }
      
      // Default tokens for new users - NOW LOGIN REQUIRED
      const defaultTokens: UserTokens = {
        totalTokens: 0, // No free tokens - login required
        usedTokens: 0,
        remainingTokens: 0,
        packages: this.getAvailablePackages()
      };
      
      await this.saveUserTokens(userId, defaultTokens);
      return defaultTokens;
    } catch (error) {
      console.error('Error getting user tokens:', error);
      return {
        totalTokens: 0,
        usedTokens: 0,
        remainingTokens: 0,
        packages: this.getAvailablePackages()
      };
    }
  }

  /**
   * Use tokens for an action (login required for paid features)
   */
  public async useTokens(
    userId: string,
    action: string,
    tokensRequired: number,
    success: boolean = true
  ): Promise<{
    success: boolean;
    remainingTokens: number;
    efficiency: number;
    recommendation?: OptimizationRecommendation;
  }> {
    try {
      // Check if user is logged in (userId is not 'guest')
      if (!userId || userId === 'guest' || userId.startsWith('guest_')) {
        return {
          success: false,
          remainingTokens: 0,
          efficiency: 0,
          recommendation: {
            type: 'upgrade',
            message: 'Login required for paid features',
            action: 'Create an account to use AI tokens',
            tokensSaved: 0
          }
        };
      }

      const userTokens = await this.getUserTokens(userId);
      
      if (userTokens.remainingTokens < tokensRequired) {
        return {
          success: false,
          remainingTokens: userTokens.remainingTokens,
          efficiency: 0,
          recommendation: {
            type: 'upgrade',
            message: `You need ${tokensRequired} tokens but only have ${userTokens.remainingTokens}`,
            action: 'Purchase more tokens',
            tokensSaved: 0
          }
        };
      }

      // Update tokens
      const updatedTokens: UserTokens = {
        ...userTokens,
        usedTokens: userTokens.usedTokens + tokensRequired,
        remainingTokens: userTokens.remainingTokens - tokensRequired
      };

      await this.saveUserTokens(userId, updatedTokens);

      // Record usage
      const usage: TokenUsage = {
        action,
        tokensUsed: tokensRequired,
        timestamp: Date.now(),
        success,
        efficiency: this.calculateEfficiency(action, tokensRequired)
      };

      await this.recordUsage(userId, usage);

      // Generate optimization recommendation
      const recommendation = await this.generateOptimizationRecommendation(
        userId,
        action,
        tokensRequired
      );

      return {
        success: true,
        remainingTokens: updatedTokens.remainingTokens,
        efficiency: usage.efficiency,
        recommendation
      };
    } catch (error) {
      console.error('Error using tokens:', error);
      return {
        success: false,
        remainingTokens: 0,
        efficiency: 0
      };
    }
  }

  /**
   * Get optimization recommendations
   */
  public async getOptimizationRecommendations(userId: string): Promise<OptimizationRecommendation[]> {
    try {
      const userTokens = await this.getUserTokens(userId);
      const usageHistory = await this.getUsageHistory(userId);
      
      const recommendations: OptimizationRecommendation[] = [];

      // Check if user is using tokens inefficiently
      const recentUsage = usageHistory.slice(-10);
      const avgEfficiency = recentUsage.reduce((sum, usage) => sum + usage.efficiency, 0) / recentUsage.length;
      
      if (avgEfficiency < 0.7) {
        recommendations.push({
          type: 'efficient',
          message: 'You can get better results with fewer tokens',
          action: 'Try free Gemini Flash for simple queries',
          tokensSaved: Math.round(userTokens.usedTokens * 0.3)
        });
      }

      // Check if user should purchase more
      if (userTokens.remainingTokens < 2) {
        recommendations.push({
          type: 'upgrade',
          message: 'You\'re running low on tokens',
          action: 'Purchase more tokens to continue',
          tokensSaved: 0
        });
      }

      // Check for free alternatives
      const freeActions = this.getFreeAlternatives(userId);
      if (freeActions.length > 0) {
        recommendations.push({
          type: 'free',
          message: 'Some actions can be done for free',
          action: 'Use free Gemini Flash responses',
          tokensSaved: freeActions.length
        });
      }

      return recommendations;
    } catch (error) {
      console.error('Error getting optimization recommendations:', error);
      return [];
    }
  }

  /**
   * Purchase tokens (any amount, scales up)
   */
  public async purchaseTokens(
    userId: string,
    tokens: number,
    paymentMethod: 'stripe' | 'paypal' | 'square' | 'ada' | 'erg' | 'snek' | 'py' | 'co' | 'btc'
  ): Promise<{
    success: boolean;
    newTokens: number;
    error?: string;
  }> {
    try {
      // Minimum check for card payments
      if ((paymentMethod === 'stripe' || paymentMethod === 'paypal' || paymentMethod === 'square') && tokens < 1) {
        return {
          success: false,
          newTokens: 0,
          error: 'Minimum $1 required for card payments'
        };
      }

      // Simulate payment processing
      const paymentSuccess = await this.processPayment({
        id: 'custom',
        name: `$${tokens} Purchase`,
        tokens,
        price: tokens,
        currency: 'USD',
        features: [`${tokens} AI Tokens`]
      }, paymentMethod);
      
      if (!paymentSuccess) {
        return {
          success: false,
          newTokens: 0,
          error: 'Payment failed'
        };
      }

      // Add tokens to user account
      const userTokens = await this.getUserTokens(userId);
      const updatedTokens: UserTokens = {
        ...userTokens,
        totalTokens: userTokens.totalTokens + tokens,
        remainingTokens: userTokens.remainingTokens + tokens,
        lastPurchase: new Date()
      };

      await this.saveUserTokens(userId, updatedTokens);

      return {
        success: true,
        newTokens: updatedTokens.remainingTokens
      };
    } catch (error) {
      console.error('Error purchasing tokens:', error);
      return {
        success: false,
        newTokens: 0,
        error: error instanceof Error ? error.message : 'Purchase failed'
      };
    }
  }

  /**
   * Get available token packages (simple, scales up)
   */
  public getAvailablePackages(): TokenPackage[] {
    return [
      { id: '1', name: '$1', tokens: 1, price: 1, currency: 'USD', features: ['1 AI Token'] },
      { id: '5', name: '$5', tokens: 5, price: 5, currency: 'USD', features: ['5 AI Tokens'] },
      { id: '10', name: '$10', tokens: 10, price: 10, currency: 'USD', features: ['10 AI Tokens'], popular: true },
      { id: '25', name: '$25', tokens: 25, price: 25, currency: 'USD', features: ['25 AI Tokens'] },
      { id: '50', name: '$50', tokens: 50, price: 50, currency: 'USD', features: ['50 AI Tokens'] },
      { id: '100', name: '$100', tokens: 100, price: 100, currency: 'USD', features: ['100 AI Tokens'] }
    ];
  }

  /**
   * Calculate AI tokens based on token usage with 50% markup
   * Round to 0.001 precision
   */
  public calculateAITokens(model: string, inputTokens: number, outputTokens: number): number {
    const rate = this.aiTokenRates.get(model);
    if (!rate) {
      throw new Error(`Unknown AI model: ${model}`);
    }

    const inputCost = (inputTokens / 1000000) * rate.finalInputRate;
    const outputCost = (outputTokens / 1000000) * rate.finalOutputRate;
    
    // Round to 0.001 precision
    return Math.ceil((inputCost + outputCost) * 1000) / 1000;
  }

  /**
   * Calculate tokens for image generation (DALL-E)
   * Round to 0.001 precision
   */
  public calculateImageGenerationTokens(count: number): number {
    const rate = this.aiTokenRates.get('dall-e-3');
    const costPerImage = rate?.finalOutputRate || 0.04;
    return Math.ceil((costPerImage * count) * 1000) / 1000;
  }

  /**
   * Calculate tokens for video generation
   * Round to 0.001 precision
   */
  public calculateVideoGenerationTokens(count: number): number {
    const rate = this.aiTokenRates.get('video-generation');
    const costPerVideo = rate?.finalOutputRate || 0.40;
    return Math.ceil((costPerVideo * count) * 1000) / 1000;
  }

  /**
   * Calculate tokens for custom amount in FIAT
   * $1 = 1 AI Token (1:1 ratio)
   */
  public calculateTokensForAmount(amount: number, currency: string): number {
    // Convert to USD if needed, then 1:1 ratio for AI tokens
    const usdAmount = this.convertToUSD(amount, currency);
    return Math.floor(usdAmount * 1000) / 1000; // Round to 0.001
  }

  /**
   * Convert crypto amount to USD value
   */
  private convertToUSD(amount: number, currency: string): number {
    const exchangeRates: Record<string, number> = {
      'USD': 1.0,
      'SNEK': 0.001, // Example rate
      'PY': 0.002,   // Example rate
      'CO': 0.005,   // Example rate
      'ADA': 0.45,   // Example rate
      'USDM': 1.0,   // USD stablecoin
      'BTC': 45000,  // Example rate
      'ERG': 1.50,   // Ergo example rate
      'STRIPE': 1.0, // Credit card
      'PAYPAL': 1.0, // PayPal
      'SQUARE': 1.0  // Square payment
    };

    const rate = exchangeRates[currency] || 1.0;
    return amount * rate;
  }

  /**
   * Process crypto payment with burn/pit splits
   */
  public async processCryptoPayment(
    currency: 'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC' | 'ERG',
    amount: number,
    userId: string
  ): Promise<CryptoPayment> {
    const fiatValue = this.convertToUSD(amount, currency);
    const aiTokens = this.calculateTokensForAmount(fiatValue, currency);
    
    const split = this.paymentSplits.get(currency);
    if (!split) {
      throw new Error(`Unknown currency: ${currency}`);
    }

    const burnAmount = amount * split.burnPercentage;
    const pitAmount = amount * split.pitPercentage;

    // Process the payment splits
    await this.executeBurnAndPit(currency, burnAmount, pitAmount, split);

    // Add AI tokens to user account
    await this.addTokensToUser(userId, aiTokens);

    return {
      currency,
      amount,
      fiatValue,
      aiTokens,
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
   * Add AI tokens to user account
   */
  private async addTokensToUser(userId: string, tokens: number): Promise<void> {
    const userTokens = this.userTokens.get(userId) || {
      totalTokens: 0,
      usedTokens: 0,
      remainingTokens: 0,
      packages: []
    };

    userTokens.totalTokens += tokens;
    userTokens.remainingTokens += tokens;
    
    this.userTokens.set(userId, userTokens);
    await this.saveUserTokens(userId);
  }

  /**
   * Get supported payment methods
   * Native blockchain support: ADA and ERG only
   * BTC and other chains must be bridged via external bridges (Rosen Bridge, etc.)
   */
  public getSupportedPaymentMethods(): string[] {
    return [
      'SNEK',     // Snek token (93% burn, 7% pit)
      'PY',       // PY token (93% burn, 7% pit)
      'CO',       // CO token (93% burn, 7% pit)
      'ADA',      // Cardano (93% burn, 7% pit)
      'USDM',     // USD stablecoin (93% burn, 7% pit)
      'ERG',      // Ergo (93% burn, 7% pit)
      'STRIPE',   // Credit cards
      'PAYPAL',   // PayPal
      'SQUARE'    // Square payment
    ];
  }

  /**
   * Get AI token rates for all models
   */
  public getAITokenRates(): AITokenRate[] {
    return Array.from(this.aiTokenRates.values());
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
   * Calculate efficiency of token usage
   */
  private calculateEfficiency(action: string, tokensUsed: number): number {
    const actionEfficiency = {
      'ai_search_reference': 0.9,
      'ai_search_research': 0.8,
      'ai_search_create': 0.7,
      'image_generation': 0.8,
      'video_generation': 0.7
    };
    
    const baseEfficiency = actionEfficiency[action as keyof typeof actionEfficiency] || 0.5;
    const tokenEfficiency = Math.max(0, 1 - (tokensUsed - 0.001) * 0.1);
    
    return Math.min(baseEfficiency + tokenEfficiency, 1.0);
  }

  /**
   * Generate optimization recommendation
   */
  private async generateOptimizationRecommendation(
    userId: string,
    action: string,
    tokensUsed: number
  ): Promise<OptimizationRecommendation | undefined> {
    const userTokens = await this.getUserTokens(userId);
    
    // Check if user is using too many tokens
    if (tokensUsed > 1) {
      return {
        type: 'efficient',
        message: 'You used many tokens for this action',
        action: 'Try free Gemini Flash for simple queries',
        tokensSaved: Math.round(tokensUsed * 0.5)
      };
    }

    // Check if user should purchase more
    if (userTokens.remainingTokens < 1) {
      return {
        type: 'upgrade',
        message: 'You\'re running low on tokens',
        action: 'Purchase more tokens to continue',
        tokensSaved: 0
      };
    }

    return undefined;
  }

  /**
   * Record usage for analytics
   */
  private async recordUsage(userId: string, usage: TokenUsage): Promise<void> {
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
  private async getUsageHistory(userId: string): Promise<TokenUsage[]> {
    try {
      const stored = await AsyncStorage.getItem(`usage_history_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting usage history:', error);
      return [];
    }
  }

  /**
   * Save user tokens
   */
  private async saveUserTokens(userId: string, tokens?: UserTokens): Promise<void> {
    const userTokens = tokens || this.userTokens.get(userId);
    if (userTokens) {
      await AsyncStorage.setItem(`user_tokens_${userId}`, JSON.stringify(userTokens));
      this.userTokens.set(userId, userTokens);
    }
  }

  /**
   * Process payment (simulated)
   */
  private async processPayment(package_: TokenPackage, paymentMethod: string): Promise<boolean> {
    // Simulate payment processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(true); // Simulate successful payment
      }, 1000);
    });
  }
}

export default TokenOptimizationService;
