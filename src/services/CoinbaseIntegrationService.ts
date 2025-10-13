import OAuthWalletService from './OAuthWalletService';
import CoinbasePriceService from './CoinbasePriceService';

export interface CoinbasePaymentData {
  userId: string;
  tokenSymbol: string;
  amount: number;
  currency: string;
  description?: string;
}

export interface CoinbasePaymentResult {
  success: boolean;
  paymentId: string;
  adaAmount: number;
  tokenAmount: number;
  txHash?: string;
  error?: string;
}

export interface CoinbaseWebhookData {
  id: string;
  type: string;
  data: {
    id: string;
    status: string;
    amount: {
      amount: string;
      currency: string;
    };
    metadata?: {
      userId?: string;
      tokenSymbol?: string;
    };
  };
}

class CoinbaseIntegrationService {
  private static instance: CoinbaseIntegrationService;
  private oauthWalletService: OAuthWalletService;
  private coinbaseService: CoinbasePriceService;
  private readonly BASE_URL = 'https://api.commerce.coinbase.com';
  private readonly API_KEY = process.env.COINBASE_API_KEY || '';
  private readonly API_SECRET = process.env.COINBASE_API_SECRET || '';
  private readonly WEBHOOK_SECRET = process.env.COINBASE_WEBHOOK_SECRET || '';

  private constructor() {
    this.oauthWalletService = OAuthWalletService.getInstance();
    this.coinbaseService = CoinbasePriceService.getInstance();
  }

  public static getInstance(): CoinbaseIntegrationService {
    if (!CoinbaseIntegrationService.instance) {
      CoinbaseIntegrationService.instance = new CoinbaseIntegrationService();
    }
    return CoinbaseIntegrationService.instance;
  }

  /**
   * Create Coinbase payment
   */
  public async createPayment(paymentData: CoinbasePaymentData): Promise<{
    success: boolean;
    paymentUrl: string;
    paymentId: string;
    error?: string;
  }> {
    try {
      // Get current ADA price
      const adaPrice = await this.coinbaseService.getTokenPrice('ADA');
      
      // Calculate ADA amount needed
      const adaAmount = paymentData.amount / adaPrice.price;
      
      // Create Coinbase payment request
      const paymentRequest = {
        name: `${paymentData.tokenSymbol} Token Purchase`,
        description: `Purchase ${paymentData.amount} ${paymentData.tokenSymbol} tokens`,
        local_price: {
          amount: paymentData.amount.toString(),
          currency: paymentData.currency || 'USD'
        },
        pricing_type: 'fixed_price',
        metadata: {
          userId: paymentData.userId,
          tokenSymbol: paymentData.tokenSymbol,
          adaAmount: adaAmount.toString()
        },
        redirect_url: `${process.env.APP_URL}/payment-success`,
        cancel_url: `${process.env.APP_URL}/payment-cancelled`
      };

      const response = await fetch(`${this.BASE_URL}/charges`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CC-Api-Key': this.API_KEY,
          'X-CC-Version': '2018-03-22'
        },
        body: JSON.stringify(paymentRequest)
      });

      if (!response.ok) {
        throw new Error(`Coinbase API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.data) {
        throw new Error('Invalid Coinbase API response');
      }

      return {
        success: true,
        paymentUrl: result.data.hosted_url,
        paymentId: result.data.id
      };
    } catch (error) {
      console.error('Error creating Coinbase payment:', error);
      return {
        success: false,
        paymentUrl: '',
        paymentId: '',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Process Coinbase payment result
   */
  public async processPaymentResult(paymentId: string): Promise<CoinbasePaymentResult> {
    try {
      // Get payment details from Coinbase
      const paymentDetails = await this.getPaymentDetails(paymentId);
      
      if (!paymentDetails.success || !paymentDetails.data) {
        return {
          success: false,
          paymentId: paymentId,
          adaAmount: 0,
          tokenAmount: 0,
          error: paymentDetails.error
        };
      }

      const payment = paymentDetails.data;
      
      // Check if payment is confirmed
      if (payment.status !== 'COMPLETED') {
        return {
          success: false,
          paymentId: paymentId,
          adaAmount: 0,
          tokenAmount: 0,
          error: `Payment not completed. Status: ${payment.status}`
        };
      }

      // Extract metadata
      const userId = payment.metadata?.userId;
      const tokenSymbol = payment.metadata?.tokenSymbol;
      const adaAmount = parseFloat(payment.metadata?.adaAmount || '0');

      if (!userId || !tokenSymbol) {
        return {
          success: false,
          paymentId: paymentId,
          adaAmount: 0,
          tokenAmount: 0,
          error: 'Missing payment metadata'
        };
      }

      // Send ADA to user's OAuth+ wallet
      const walletTransaction = await this.oauthWalletService.sendAdaToWallet(
        userId, 
        adaAmount, 
        'coinbase'
      );

      // Enable airdrop option
      await this.oauthWalletService.enableAirdropOption(
        userId, 
        tokenSymbol, 
        parseFloat(payment.pricing.local.amount)
      );

      return {
        success: true,
        paymentId: paymentId,
        adaAmount: adaAmount,
        tokenAmount: parseFloat(payment.pricing.local.amount),
        txHash: walletTransaction.id
      };
    } catch (error) {
      console.error('Error processing payment result:', error);
      return {
        success: false,
        paymentId: paymentId,
        adaAmount: 0,
        tokenAmount: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get payment details from Coinbase
   */
  private async getPaymentDetails(paymentId: string): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.BASE_URL}/charges/${paymentId}`, {
        method: 'GET',
        headers: {
          'X-CC-Api-Key': this.API_KEY,
          'X-CC-Version': '2018-03-22'
        }
      });

      if (!response.ok) {
        throw new Error(`Coinbase API error: ${response.status}`);
      }

      const result = await response.json();
      
      return {
        success: true,
        data: result.data
      };
    } catch (error) {
      console.error('Error getting payment details:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Handle Coinbase webhook
   */
  public async handleWebhook(webhookData: CoinbaseWebhookData): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Verify webhook signature (in production)
      // const isValid = this.verifyWebhookSignature(webhookData);
      // if (!isValid) {
      //   throw new Error('Invalid webhook signature');
      // }

      // Process webhook based on type
      switch (webhookData.type) {
        case 'charge:confirmed':
          await this.processPaymentResult(webhookData.data.id);
          break;
        case 'charge:failed':
          console.log(`Payment failed: ${webhookData.data.id}`);
          break;
        case 'charge:delayed':
          console.log(`Payment delayed: ${webhookData.data.id}`);
          break;
        default:
          console.log(`Unhandled webhook type: ${webhookData.type}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error handling webhook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Verify webhook signature
   */
  private verifyWebhookSignature(webhookData: any, signature: string): boolean {
    // In production, implement proper webhook signature verification
    // using the webhook secret
    return true; // Simplified for now
  }

  /**
   * Get supported currencies
   */
  public getSupportedCurrencies(): string[] {
    return [
      'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'NOK', 'DKK',
      'PLN', 'CZK', 'HUF', 'BGN', 'RON', 'HRK', 'RUB', 'TRY', 'BRL', 'MXN',
      'ARS', 'CLP', 'COP', 'PEN', 'UYU', 'VEF', 'KRW', 'SGD', 'HKD', 'TWD',
      'THB', 'MYR', 'IDR', 'PHP', 'VND', 'INR', 'PKR', 'LKR', 'BDT', 'NPR'
    ];
  }

  /**
   * Get payment status
   */
  public async getPaymentStatus(paymentId: string): Promise<{
    status: string;
    amount: number;
    currency: string;
    createdAt: string;
  } | null> {
    try {
      const paymentDetails = await this.getPaymentDetails(paymentId);
      
      if (!paymentDetails.success || !paymentDetails.data) {
        return null;
      }

      const payment = paymentDetails.data;
      
      return {
        status: payment.status,
        amount: parseFloat(payment.pricing.local.amount),
        currency: payment.pricing.local.currency,
        createdAt: payment.created_at
      };
    } catch (error) {
      console.error('Error getting payment status:', error);
      return null;
    }
  }

  /**
   * Create payment URL for external platforms
   */
  public createExternalPaymentUrl(platform: 'wanchain' | 'dexhunter', tokenSymbol: string): string {
    switch (platform) {
      case 'wanchain':
        return `https://bridge.wanchain.org/#/transfer/${tokenSymbol}`;
      case 'dexhunter':
        return `https://dexhunter.io/token/${tokenSymbol}`;
      default:
        return '';
    }
  }

  /**
   * Get platform-specific instructions
   */
  public getPlatformInstructions(platform: 'coinbase' | 'wanchain' | 'dexhunter'): string[] {
    switch (platform) {
      case 'coinbase':
        return [
          '1. Click "Purchase on Coinbase"',
          '2. Complete payment on Coinbase',
          '3. ADA will be sent to your OAuth+ wallet',
          '4. Airdrop option will be enabled',
          '5. Use airdrop button to distribute tokens'
        ];
      case 'wanchain':
        return [
          '1. Click "Continue to Wanchain"',
          '2. Complete cross-chain bridge on Wanchain',
          '3. Return to this platform',
          '4. Tokens will be available for airdrops',
          '5. Use airdrop button to distribute tokens'
        ];
      case 'dexhunter':
        return [
          '1. Click "Continue to DexHunter"',
          '2. Complete trade on DexHunter',
          '3. Return to this platform',
          '4. Tokens will be available for airdrops',
          '5. Use airdrop button to distribute tokens'
        ];
      default:
        return [];
    }
  }
}

export default CoinbaseIntegrationService;
