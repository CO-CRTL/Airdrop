import { Platform } from 'react-native';
import { Linking } from 'react-native';

export interface MoonPayConfig {
  apiKey: string;
  environment: 'sandbox' | 'production';
  baseUrl: string;
}

export interface MoonPayTransaction {
  id: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  walletAddress: string;
  externalTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MoonPayQuote {
  baseCurrencyAmount: number;
  quoteCurrencyAmount: number;
  quoteCurrencyPrice: number;
  feeAmount: number;
  networkFeeAmount: number;
  totalAmount: number;
  baseCurrency: {
    code: string;
    name: string;
    minAmount: number;
    maxAmount: number;
  };
  quoteCurrency: {
    code: string;
    name: string;
    minAmount: number;
    maxAmount: number;
  };
}

export default class MoonPayService {
  private config: MoonPayConfig;

  constructor(config: MoonPayConfig) {
    this.config = config;
  }

  /**
   * Get supported currencies for on-ramp
   */
  async getSupportedCurrencies(): Promise<any[]> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v3/currencies`, {
        method: 'GET',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching supported currencies:', error);
      throw error;
    }
  }

  /**
   * Get quote for crypto purchase
   */
  async getQuote(
    baseCurrencyCode: string,
    quoteCurrencyCode: string,
    baseCurrencyAmount: number,
    paymentMethod: string = 'credit_debit_card'
  ): Promise<MoonPayQuote> {
    try {
      const params = new URLSearchParams({
        baseCurrencyCode,
        quoteCurrencyCode,
        baseCurrencyAmount: baseCurrencyAmount.toString(),
        paymentMethod,
      });

      const response = await fetch(`${this.config.baseUrl}/v3/currencies/${quoteCurrencyCode}/buy_quote?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching quote:', error);
      throw error;
    }
  }

  /**
   * Create a new transaction
   */
  async createTransaction(
    baseCurrencyCode: string,
    quoteCurrencyCode: string,
    baseCurrencyAmount: number,
    walletAddress: string,
    externalTransactionId?: string
  ): Promise<MoonPayTransaction> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v1/transactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          baseCurrencyCode,
          quoteCurrencyCode,
          baseCurrencyAmount,
          walletAddress,
          externalTransactionId,
          redirectURL: this.getRedirectUrl(),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(transactionId: string): Promise<MoonPayTransaction> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v1/transactions/${transactionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching transaction:', error);
      throw error;
    }
  }

  /**
   * Open MoonPay widget for crypto purchase
   */
  async openBuyWidget(
    baseCurrencyCode: string = 'usd',
    quoteCurrencyCode: string = 'ada',
    baseCurrencyAmount?: number,
    walletAddress: string,
    externalTransactionId?: string
  ): Promise<void> {
    try {
      const params = new URLSearchParams({
        apiKey: this.config.apiKey,
        currencyCode: quoteCurrencyCode,
        walletAddress,
        redirectURL: this.getRedirectUrl(),
      });

      if (baseCurrencyAmount) {
        params.append('baseCurrencyAmount', baseCurrencyAmount.toString());
      }

      if (externalTransactionId) {
        params.append('externalTransactionId', externalTransactionId);
      }

      const moonPayUrl = `https://buy.moonpay.com/?${params.toString()}`;
      
      if (Platform.OS === 'web') {
        window.open(moonPayUrl, '_blank');
      } else {
        const supported = await Linking.canOpenURL(moonPayUrl);
        if (supported) {
          await Linking.openURL(moonPayUrl);
        } else {
          throw new Error('Cannot open MoonPay URL');
        }
      }
    } catch (error) {
      console.error('Error opening MoonPay widget:', error);
      throw error;
    }
  }

  /**
   * Get redirect URL for the platform
   */
  private getRedirectUrl(): string {
    if (Platform.OS === 'web') {
      return window.location.origin + '/moonpay/callback';
    } else {
      // For mobile apps, use deep linking
      return 'co.mining.app://moonpay/callback';
    }
  }

  /**
   * Handle MoonPay callback
   */
  async handleCallback(url: string): Promise<{ transactionId?: string; status?: string }> {
    try {
      const urlObj = new URL(url);
      const transactionId = urlObj.searchParams.get('transactionId');
      const status = urlObj.searchParams.get('status');

      if (transactionId) {
        const transaction = await this.getTransaction(transactionId);
        return {
          transactionId,
          status: transaction.status,
        };
      }

      return { status: status || 'unknown' };
    } catch (error) {
      console.error('Error handling MoonPay callback:', error);
      throw error;
    }
  }

  /**
   * Get supported payment methods
   */
  async getPaymentMethods(): Promise<any[]> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v3/payment_methods`, {
        method: 'GET',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      throw error;
    }
  }

  /**
   * Get user's transaction history
   */
  async getTransactionHistory(limit: number = 50, offset: number = 0): Promise<MoonPayTransaction[]> {
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
      });

      const response = await fetch(`${this.config.baseUrl}/v1/transactions?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Api-Key ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      throw error;
    }
  }
}

