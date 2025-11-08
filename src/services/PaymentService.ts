/**
 * Enhanced Payment Service with SNEK Burning and Multiple Payment Methods
 */

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'crypto' | 'fiat' | 'card';
  symbol: string;
  icon: string;
  color: string;
  enabled: boolean;
  requiresBridge?: boolean;
  bridgeProvider?: string;
  localCurrency?: string;
  localPrice?: number;
}

export interface PaymentRequest {
  userId: string;
  creditAmount: number;
  paymentMethod: string;
  currency?: string;
  amount?: number;
  snekBurnAmount?: number;
  walletAddress?: string; // Required for Apple Pay with secret signing
}

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  creditsAdded?: number;
  snekBurned?: number;
  snekKept?: number;
  burnTransactionId?: string;
  keepTransactionId?: string;
  error?: string;
  requiresBridge?: boolean;
  bridgeInstructions?: string;
}

export interface LocalCurrencyPricing {
  currency: string;
  symbol: string;
  rate: number;
  roundedPrice: number;
  originalPrice: number;
}

class PaymentService {
  private static instance: PaymentService;
  
  // Supported payment methods
  private readonly PAYMENT_METHODS: PaymentMethod[] = [
    {
      id: 'snek',
      name: 'SNEK',
      type: 'crypto',
      symbol: 'SNEK',
      icon: '🐍',
      color: '#00D4AA',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 0.001 // $0.001 per SNEK
    },
    {
      id: 'ada',
      name: 'Cardano',
      type: 'crypto',
      symbol: 'ADA',
      icon: '₳',
      color: '#0033AD',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 0.5 // $0.50 per ADA
    },
    {
      id: 'usdm',
      name: 'USD Coin',
      type: 'crypto',
      symbol: 'USDM',
      icon: '💵',
      color: '#2775CA',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 1.0 // $1.00 per USDM
    },
    {
      id: 'py',
      name: 'Py Token',
      type: 'crypto',
      symbol: 'PY',
      icon: '💎',
      color: '#8B5CF6',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 0.01 // $0.01 per PY
    },
    {
      id: 'co',
      name: 'CO Token',
      type: 'crypto',
      symbol: 'CO',
      icon: '🪙',
      color: '#FF6B35',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 1000 // $1000 per CO (1 CO = 2000 ADA)
    },
    {
      id: 'paypal',
      name: 'PayPal',
      type: 'card',
      symbol: 'USD',
      icon: '💳',
      color: '#0070BA',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 1.0
    },
    {
      id: 'stripe',
      name: 'Stripe',
      type: 'card',
      symbol: 'USD',
      icon: '💳',
      color: '#635BFF',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 1.0
    },
    {
      id: 'applepay',
      name: 'Apple Pay',
      type: 'card',
      symbol: 'USD',
      icon: '🍎',
      color: '#000000',
      enabled: true,
      localCurrency: 'USD',
      localPrice: 1.0
    }
  ];

  // Local currency pricing (rounded values)
  private readonly LOCAL_CURRENCIES: { [key: string]: LocalCurrencyPricing } = {
    'USD': { currency: 'USD', symbol: '$', rate: 1.0, roundedPrice: 10.00, originalPrice: 10.00 },
    'GBP': { currency: 'GBP', symbol: '£', rate: 0.79, roundedPrice: 6.99, originalPrice: 7.90 },
    'EUR': { currency: 'EUR', symbol: '€', rate: 0.92, roundedPrice: 8.99, originalPrice: 9.20 },
    'CAD': { currency: 'CAD', symbol: 'C$', rate: 1.35, roundedPrice: 12.99, originalPrice: 13.50 },
    'AUD': { currency: 'AUD', symbol: 'A$', rate: 1.52, roundedPrice: 14.99, originalPrice: 15.20 },
    'JPY': { currency: 'JPY', symbol: '¥', rate: 150.0, roundedPrice: 1499, originalPrice: 1500 },
    'CHF': { currency: 'CHF', symbol: 'CHF', rate: 0.88, roundedPrice: 8.99, originalPrice: 8.80 },
    'SEK': { currency: 'SEK', symbol: 'kr', rate: 10.5, roundedPrice: 99, originalPrice: 105 },
    'NOK': { currency: 'NOK', symbol: 'kr', rate: 10.8, roundedPrice: 99, originalPrice: 108 },
    'DKK': { currency: 'DKK', symbol: 'kr', rate: 6.9, roundedPrice: 69, originalPrice: 69 }
  };

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  private initializeService(): void {
    console.log('Payment Service initialized with SNEK burning');
  }

  /**
   * Get available payment methods
   */
  public getPaymentMethods(): PaymentMethod[] {
    return this.PAYMENT_METHODS.filter(method => method.enabled);
  }

  /**
   * Get payment method by ID
   */
  public getPaymentMethod(methodId: string): PaymentMethod | undefined {
    return this.PAYMENT_METHODS.find(method => method.id === methodId);
  }

  /**
   * Calculate payment amount for different methods
   */
  public calculatePaymentAmount(
    creditAmount: number,
    paymentMethod: string,
    currency: string = 'USD'
  ): {
    creditAmount: number;
    paymentAmount: number;
    currency: string;
    symbol: string;
    method: PaymentMethod;
    requiresBridge?: boolean;
    bridgeInstructions?: string;
    localPricing?: LocalCurrencyPricing;
  } {
    const method = this.getPaymentMethod(paymentMethod);
    if (!method) {
      throw new Error('Invalid payment method');
    }

    const creditPrice = 0.001; // $0.001 per credit
    const usdAmount = creditAmount * creditPrice;
    
    let paymentAmount: number;
    let finalCurrency = currency;
    let localPricing: LocalCurrencyPricing | undefined;

    if (method.type === 'crypto') {
      // For crypto payments, use the crypto's USD price
      paymentAmount = usdAmount / method.localPrice!;
      finalCurrency = method.symbol;
    } else {
      // For fiat payments, use local currency pricing
      if (currency !== 'USD') {
        localPricing = this.LOCAL_CURRENCIES[currency];
        if (localPricing) {
          paymentAmount = localPricing.roundedPrice;
          finalCurrency = currency;
        } else {
          paymentAmount = usdAmount;
        }
      } else {
        paymentAmount = usdAmount;
      }
    }

    return {
      creditAmount,
      paymentAmount,
      currency: finalCurrency,
      symbol: method.symbol,
      method,
      requiresBridge: method.requiresBridge,
      bridgeInstructions: method.requiresBridge 
        ? `Use ${method.bridgeProvider} to bridge your ${method.symbol} to our platform`
        : undefined,
      localPricing
    };
  }

  /**
   * Process payment with SNEK burning
   */
  public async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    try {
      const method = this.getPaymentMethod(request.paymentMethod);
      if (!method) {
        return { success: false, error: 'Invalid payment method' };
      }

      // Calculate payment amount
      const paymentInfo = this.calculatePaymentAmount(
        request.creditAmount,
        request.paymentMethod,
        request.currency
      );

      // Handle SNEK payments (100% goes to burn)
      if (method.id === 'snek') {
        return await this.processSnekPayment(request, paymentInfo);
      }

      // Handle other crypto payments
      if (method.type === 'crypto') {
        return await this.processCryptoPayment(request, paymentInfo);
      }

      // Handle fiat/card payments
      if (method.type === 'card') {
        return await this.processCardPayment(request, paymentInfo);
      }

      return { success: false, error: 'Unsupported payment method' };

    } catch (error) {
      console.error('Payment processing error:', error);
      return { success: false, error: 'Payment processing failed' };
    }
  }

  /**
   * Process SNEK payment with 90% burn, 10% keep
   */
  private async processSnekPayment(
    request: PaymentRequest,
    paymentInfo: any
  ): Promise<PaymentResult> {
    try {
      // Calculate SNEK amount needed
      const snekAmount = paymentInfo.paymentAmount;
      
      // Process SNEK payment
      const snekPayment = await this.processSnekTransaction(
        request.userId,
        snekAmount
      );

      if (!snekPayment.success) {
        return { success: false, error: snekPayment.error };
      }

      // 90% of SNEK goes to BURN, 10% goes to platform
      const burnAmount = snekAmount * 0.9; // 90% burn
      const keepAmount = snekAmount * 0.1; // 10% keep
      
      const burnResult = await this.burnSnek(burnAmount, snekPayment.transactionId!);
      const keepResult = await this.keepSnek(keepAmount, snekPayment.transactionId!);

      if (!burnResult.success) {
        return { success: false, error: 'Failed to burn SNEK' };
      }

      if (!keepResult.success) {
        return { success: false, error: 'Failed to process SNEK keep' };
      }

      // Add credits to user account
      await this.addCreditsToUser(request.userId, request.creditAmount);

      return {
        success: true,
        transactionId: snekPayment.transactionId,
        creditsAdded: request.creditAmount,
        snekBurned: burnAmount,
        snekKept: keepAmount,
        burnTransactionId: burnResult.burnTransactionId,
        keepTransactionId: keepResult.keepTransactionId
      };

    } catch (error) {
      console.error('SNEK payment error:', error);
      return { success: false, error: 'SNEK payment failed' };
    }
  }

  /**
   * Process other crypto payments
   */
  private async processCryptoPayment(
    request: PaymentRequest,
    paymentInfo: any
  ): Promise<PaymentResult> {
    try {
      // Check if bridge is required
      if (paymentInfo.requiresBridge) {
        return {
          success: false,
          error: 'Bridge required',
          requiresBridge: true,
          bridgeInstructions: paymentInfo.bridgeInstructions
        };
      }

      // Process crypto transaction
      const cryptoPayment = await this.processCryptoTransaction(
        request.userId,
        paymentInfo.method.symbol,
        paymentInfo.paymentAmount
      );

      if (!cryptoPayment.success) {
        return { success: false, error: cryptoPayment.error };
      }

      // Add credits to user account
      await this.addCreditsToUser(request.userId, request.creditAmount);

      return {
        success: true,
        transactionId: cryptoPayment.transactionId,
        creditsAdded: request.creditAmount
      };

    } catch (error) {
      console.error('Crypto payment error:', error);
      return { success: false, error: 'Crypto payment failed' };
    }
  }

  /**
   * Process card/fiat payments
   */
  private async processCardPayment(
    request: PaymentRequest,
    paymentInfo: any
  ): Promise<PaymentResult> {
    try {
      // Check minimum amount for card payments ($10 USD)
      const usdAmount = request.creditAmount * 0.001; // $0.001 per credit
      if (usdAmount < 10) {
        return { 
          success: false, 
          error: `Minimum card payment is $10.00. You need at least 10,000 credits for card payment.` 
        };
      }

      // Handle Apple Pay separately (requires signature)
      if (paymentInfo.method.id === 'applepay') {
        return await this.processApplePayWithSigning(request, paymentInfo);
      }

      // Process other card payments through Stripe/PayPal
      const cardPayment = await this.processCardTransaction(
        request.userId,
        paymentInfo.method.id,
        paymentInfo.paymentAmount,
        paymentInfo.currency
      );

      if (!cardPayment.success) {
        return { success: false, error: cardPayment.error };
      }

      // Add credits to user account
      await this.addCreditsToUser(request.userId, request.creditAmount);

      // Track card purchase for airline points
      try {
        const CardAirlinePointsService = require('./CardAirlinePointsService').default;
        const cardPointsService = CardAirlinePointsService.getInstance();
        await cardPointsService.trackCardPurchase(
          request.userId,
          paymentInfo.method.id, // e.g., 'chase', 'amex'
          paymentInfo.paymentAmount,
          'Platform Purchase', // merchant
          'general', // merchant category
          undefined // airline (will auto-determine)
        );
      } catch (error) {
        // Non-critical - don't fail payment if points tracking fails
        console.error('Error tracking card purchase for airline points:', error);
      }

      return {
        success: true,
        transactionId: cardPayment.transactionId,
        creditsAdded: request.creditAmount
      };

    } catch (error) {
      console.error('Card payment error:', error);
      return { success: false, error: 'Card payment failed' };
    }
  }

  /**
   * Process Apple Pay payment with secret signing
   */
  private async processApplePayWithSigning(
    request: PaymentRequest,
    paymentInfo: any
  ): Promise<PaymentResult> {
    try {
      // Dynamically import ApplePayService to avoid circular dependencies
      const ApplePayService = (await import('./ApplePayService')).default;
      const applePayService = ApplePayService.getInstance();

      // Check if Apple Pay is available
      const isAvailable = await applePayService.isApplePayAvailable();
      if (!isAvailable) {
        return { 
          success: false, 
          error: 'Apple Pay is not available on this device. Please use Safari on iOS/macOS or ensure Apple Pay is set up.' 
        };
      }

      // Get wallet address from request (user needs to connect wallet first)
      const walletAddress = request.walletAddress;
      
      if (!walletAddress) {
        return {
          success: false,
          error: 'Wallet address required for Apple Pay with secret signing. Please connect your wallet first.'
        };
      }

      // Process Apple Pay payment with secret signing
      const result = await applePayService.processApplePayPayment({
        userId: request.userId,
        walletAddress,
        amount: paymentInfo.paymentAmount,
        currency: paymentInfo.currency,
        description: `${request.creditAmount} Credits Purchase`,
        creditAmount: request.creditAmount
      });

      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Add credits to user account
      await this.addCreditsToUser(request.userId, request.creditAmount);

      return {
        success: true,
        transactionId: result.transactionId,
        creditsAdded: request.creditAmount
      };

    } catch (error) {
      console.error('Apple Pay payment error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Apple Pay payment failed' 
      };
    }
  }

  /**
   * Burn SNEK tokens (90% goes to $BURNSNEK)
   */
  private async burnSnek(amount: number, transactionId: string): Promise<{
    success: boolean;
    burnTransactionId?: string;
    error?: string;
  }> {
    try {
      // Mock SNEK burning implementation
      // In reality, this would send SNEK to a burn address
      const burnTransactionId = `burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      console.log(`🔥 BURNING ${amount} SNEK tokens to $BURNSNEK (90%)`);
      console.log(`Burn Transaction ID: ${burnTransactionId}`);
      
      // Here you would:
      // 1. Send SNEK to burn address
      // 2. Update $BURNSNEK supply
      // 3. Record burn transaction
      
      return {
        success: true,
        burnTransactionId
      };

    } catch (error) {
      console.error('SNEK burn error:', error);
      return { success: false, error: 'Failed to burn SNEK' };
    }
  }

  /**
   * Keep SNEK tokens (10% goes to platform)
   */
  private async keepSnek(amount: number, transactionId: string): Promise<{
    success: boolean;
    keepTransactionId?: string;
    error?: string;
  }> {
    try {
      // Mock SNEK keeping implementation
      // In reality, this would send SNEK to platform treasury
      const keepTransactionId = `keep_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      console.log(`💰 KEEPING ${amount} SNEK tokens for platform (10%)`);
      console.log(`Keep Transaction ID: ${keepTransactionId}`);
      
      // Here you would:
      // 1. Send SNEK to platform treasury
      // 2. Update platform SNEK balance
      // 3. Record keep transaction
      
      return {
        success: true,
        keepTransactionId
      };

    } catch (error) {
      console.error('SNEK keep error:', error);
      return { success: false, error: 'Failed to keep SNEK' };
    }
  }

  /**
   * Process SNEK transaction
   */
  private async processSnekTransaction(
    userId: string,
    amount: number
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    // Mock SNEK transaction
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `snek_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        });
      }, 1000);
    });
  }

  /**
   * Process crypto transaction
   */
  private async processCryptoTransaction(
    userId: string,
    symbol: string,
    amount: number
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    // Mock crypto transaction
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `${symbol.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        });
      }, 1000);
    });
  }

  /**
   * Process card transaction
   */
  private async processCardTransaction(
    userId: string,
    provider: string,
    amount: number,
    currency: string
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    // Mock card transaction
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `${provider}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        });
      }, 1000);
    });
  }

  /**
   * Add credits to user account
   */
  private async addCreditsToUser(userId: string, creditAmount: number): Promise<void> {
    // This would integrate with CALLERSCreditService
    console.log(`Adding ${creditAmount} credits to user ${userId}`);
  }

  /**
   * Get local currency pricing
   */
  public getLocalCurrencyPricing(currency: string): LocalCurrencyPricing | undefined {
    return this.LOCAL_CURRENCIES[currency];
  }

  /**
   * Get all supported currencies
   */
  public getSupportedCurrencies(): string[] {
    return Object.keys(this.LOCAL_CURRENCIES);
  }

  /**
   * Calculate SNEK burn amount for a given credit amount
   */
  public calculateSnekBurnAmount(creditAmount: number): number {
    const creditPrice = 0.001; // $0.001 per credit
    const usdAmount = creditAmount * creditPrice;
    const snekPrice = 0.001; // $0.001 per SNEK
    return usdAmount / snekPrice;
  }

  /**
   * Get SNEK burn statistics
   */
  public async getSnekBurnStats(): Promise<{
    totalSnekBurned: number;
    totalBurnTransactions: number;
    burnRate: number; // SNEK burned per day
  }> {
    // Mock implementation
    return {
      totalSnekBurned: 1000000, // 1M SNEK burned
      totalBurnTransactions: 5000, // 5K transactions
      burnRate: 10000 // 10K SNEK per day
    };
  }
}

export default PaymentService;
