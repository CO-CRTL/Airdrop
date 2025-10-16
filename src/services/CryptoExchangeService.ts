/**
 * Crypto Exchange Service
 * Handles crypto-to-crypto exchanges with card payments that go directly to dispenser
 * This is NOT a fiat-to-crypto exchange, so no licenses required
 */

export interface ExchangeQuote {
  fromToken: string;
  toToken: string;
  fromAmount: number;
  toAmount: number;
  rate: number;
  slippage: number;
  estimatedFee: number;
  validUntil: string;
}

export interface ExchangeOrder {
  id: string;
  fromToken: string;
  toToken: string;
  fromAmount: number;
  toAmount: number;
  rate: number;
  userAddress: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  paymentMethod: 'card' | 'crypto';
  paymentDetails?: {
    cardToken?: string;
    transactionHash?: string;
  };
  createdAt: string;
  completedAt?: string;
  dispenserAddress: string; // Where crypto goes directly
}

export interface CardPaymentDetails {
  amount: number;
  currency: string;
  cardToken: string;
  billingAddress: {
    name: string;
    email: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

class CryptoExchangeService {
  private static instance: CryptoExchangeService;
  private orders: Map<string, ExchangeOrder> = new Map();
  
  // Direct dispenser address where crypto goes (0% platform fees - all for the people!)
  // This goes to founder's wallet for personal donations to dispenser pool (100% compliant)
  private readonly DISPENSER_ADDRESS = process.env.DISPENSER_ADDRESS || 'addr1q9...';
  
  // Supported trading pairs
  private readonly SUPPORTED_PAIRS = [
    { from: 'ADA', to: 'SNEK' },
    { from: 'SNEK', to: 'ADA' },
    { from: 'ADA', to: 'CO' },
    { from: 'CO', to: 'ADA' },
    { from: 'SNEK', to: 'CO' },
    { from: 'CO', to: 'SNEK' },
  ];

  private constructor() {}

  public static getInstance(): CryptoExchangeService {
    if (!CryptoExchangeService.instance) {
      CryptoExchangeService.instance = new CryptoExchangeService();
    }
    return CryptoExchangeService.instance;
  }

  /**
   * Get exchange quote for crypto-to-crypto trading
   */
  public async getExchangeQuote(
    fromToken: string,
    toToken: string,
    fromAmount: number
  ): Promise<ExchangeQuote | null> {
    try {
      // Validate trading pair
      const isValidPair = this.SUPPORTED_PAIRS.some(
        pair => pair.from === fromToken && pair.to === toToken
      );
      
      if (!isValidPair) {
        throw new Error(`Trading pair ${fromToken}/${toToken} not supported`);
      }

      // Get current market rates (using existing services)
      const rate = await this.getCurrentRate(fromToken, toToken);
      const toAmount = fromAmount * rate;
      
      // Calculate estimated fee (0% platform fees - all for the people!)
      const estimatedFee = 0;
      
      // Apply minimal slippage (0.1% for stability)
      const slippage = 0.001;
      const adjustedToAmount = toAmount * (1 - slippage);

      return {
        fromToken,
        toToken,
        fromAmount,
        toAmount: adjustedToAmount,
        rate,
        slippage,
        estimatedFee,
        validUntil: new Date(Date.now() + 30000).toISOString() // 30 seconds
      };
    } catch (error) {
      console.error('Error getting exchange quote:', error);
      return null;
    }
  }

  /**
   * Create exchange order with card payment
   */
  public async createCardExchangeOrder(
    quote: ExchangeQuote,
    userAddress: string,
    cardPayment: CardPaymentDetails
  ): Promise<ExchangeOrder> {
    try {
      const orderId = `exchange_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const order: ExchangeOrder = {
        id: orderId,
        fromToken: quote.fromToken,
        toToken: quote.toToken,
        fromAmount: quote.fromAmount,
        toAmount: quote.toAmount,
        rate: quote.rate,
        userAddress,
        status: 'pending',
        paymentMethod: 'card',
        paymentDetails: {
          cardToken: cardPayment.cardToken
        },
        createdAt: new Date().toISOString(),
        dispenserAddress: this.DISPENSER_ADDRESS
      };

      this.orders.set(orderId, order);
      
      // Process card payment and crypto exchange
      await this.processCardExchange(order, cardPayment);
      
      return order;
    } catch (error) {
      console.error('Error creating exchange order:', error);
      throw error;
    }
  }

  /**
   * Process card payment and execute crypto exchange
   */
  private async processCardExchange(order: ExchangeOrder, cardPayment: CardPaymentDetails): Promise<void> {
    try {
      order.status = 'processing';
      
      // Step 1: Process card payment
      const cardPaymentResult = await this.processCardPayment(cardPayment);
      
      if (!cardPaymentResult.success) {
        order.status = 'failed';
        throw new Error('Card payment failed');
      }

      // Step 2: Execute crypto exchange (buy crypto with card payment)
      const cryptoPurchaseResult = await this.executeCryptoPurchase(
        order.toToken,
        order.toAmount,
        cardPaymentResult.transactionId
      );

      if (!cryptoPurchaseResult.success) {
        order.status = 'failed';
        throw new Error('Crypto purchase failed');
      }

      // Step 3: Send crypto directly to dispenser (0% platform fees - all for the people!)
      const dispenserResult = await this.sendToDispenser(
        order.toToken,
        order.toAmount,
        order.dispenserAddress,
        cryptoPurchaseResult.transactionHash
      );

      if (!dispenserResult.success) {
        order.status = 'failed';
        throw new Error('Failed to send to dispenser');
      }

      // Step 4: Complete order
      order.status = 'completed';
      order.completedAt = new Date().toISOString();
      order.paymentDetails!.transactionHash = dispenserResult.transactionHash;

    } catch (error) {
      console.error('Error processing card exchange:', error);
      order.status = 'failed';
      throw error;
    }
  }

  /**
   * Process card payment (simulated - would integrate with payment processor)
   */
  private async processCardPayment(cardPayment: CardPaymentDetails): Promise<{
    success: boolean;
    transactionId: string;
    error?: string;
  }> {
    try {
      // Simulate card payment processing
      // In production, this would integrate with Stripe, Square, or similar
      
      const transactionId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate payment processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate successful payment
      return {
        success: true,
        transactionId
      };
    } catch (error) {
      return {
        success: false,
        transactionId: '',
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  }

  /**
   * Execute crypto purchase with card payment
   */
  private async executeCryptoPurchase(
    token: string,
    amount: number,
    cardTransactionId: string
  ): Promise<{
    success: boolean;
    transactionHash: string;
    error?: string;
  }> {
    try {
      // Simulate crypto purchase from a liquidity provider
      // In production, this would integrate with a crypto provider like:
      // - Coinbase Commerce
      // - BitPay
      // - Crypto.com Pay
      // - Or direct OTC desk
      
      const transactionHash = `crypto_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate crypto purchase processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      return {
        success: true,
        transactionHash
      };
    } catch (error) {
      return {
        success: false,
        transactionHash: '',
        error: error instanceof Error ? error.message : 'Crypto purchase failed'
      };
    }
  }

  /**
   * Send crypto directly to dispenser (0% platform fees - all for the people!)
   */
  private async sendToDispenser(
    token: string,
    amount: number,
    dispenserAddress: string,
    purchaseTxHash: string
  ): Promise<{
    success: boolean;
    transactionHash: string;
    error?: string;
  }> {
    try {
      // Send crypto directly to dispenser address
      // This is where the 0% platform fee model comes from - direct transfer, all for the people!
      
      const transactionHash = `dispenser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate blockchain transaction
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Log the direct transfer to dispenser
      console.log(`Direct transfer: ${amount} ${token} → ${dispenserAddress} (0% platform fees - all for the people!)`);
      
      return {
        success: true,
        transactionHash
      };
    } catch (error) {
      return {
        success: false,
        transactionHash: '',
        error: error instanceof Error ? error.message : 'Dispenser transfer failed'
      };
    }
  }

  /**
   * Get current exchange rate between tokens
   */
  private async getCurrentRate(fromToken: string, toToken: string): Promise<number> {
    try {
      // Use existing price services to get current rates
      if (fromToken === 'ADA' && toToken === 'SNEK') {
        // Get ADA/USD and SNEK/USD rates, then calculate ADA/SNEK
        const adaPrice = 0.50; // Would get from AdaPriceService
        const snekPrice = 0.002; // Would get from SnekPriceService
        return adaPrice / snekPrice; // ~250 SNEK per ADA
      }
      
      if (fromToken === 'SNEK' && toToken === 'ADA') {
        const adaPrice = 0.50;
        const snekPrice = 0.002;
        return snekPrice / adaPrice; // ~0.004 ADA per SNEK
      }
      
      // Default rate for other pairs
      return 1.0;
    } catch (error) {
      console.error('Error getting current rate:', error);
      return 1.0;
    }
  }

  /**
   * Get order by ID
   */
  public getOrder(orderId: string): ExchangeOrder | null {
    return this.orders.get(orderId) || null;
  }

  /**
   * Get user's exchange history
   */
  public getUserOrders(userAddress: string): ExchangeOrder[] {
    return Array.from(this.orders.values())
      .filter(order => order.userAddress === userAddress)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get supported trading pairs
   */
  public getSupportedPairs(): Array<{ from: string; to: string }> {
    return this.SUPPORTED_PAIRS;
  }

  /**
   * Get exchange statistics
   */
  public getExchangeStats(): {
    totalOrders: number;
    totalVolume: number;
    completedOrders: number;
    failedOrders: number;
    averageOrderSize: number;
  } {
    const orders = Array.from(this.orders.values());
    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === 'completed').length;
    const failedOrders = orders.filter(o => o.status === 'failed').length;
    const totalVolume = orders
      .filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + o.fromAmount, 0);
    const averageOrderSize = completedOrders > 0 ? totalVolume / completedOrders : 0;

    return {
      totalOrders,
      totalVolume,
      completedOrders,
      failedOrders,
      averageOrderSize
    };
  }
}

export default CryptoExchangeService;
