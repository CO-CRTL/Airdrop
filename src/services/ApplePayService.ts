/**
 * Apple Pay Service with Secret Signing Integration
 * Handles Apple Pay payments with on-chain signature verification
 */

import { Platform } from 'react-native';
import OnChainSecretSignService from './OnChainSecretSignService';
import CardanoBlockchainService from './CardanoBlockchainService';

export interface ApplePayPaymentRequest {
  userId: string;
  walletAddress: string;
  amount: number;
  currency: string;
  description: string;
  creditAmount: number;
}

export interface ApplePayPaymentResult {
  success: boolean;
  transactionId?: string;
  applePayToken?: string;
  signature?: string;
  signatureMessage?: string;
  onChainProof?: string;
  creditsAdded?: number;
  error?: string;
}

class ApplePayService {
  private static instance: ApplePayService;
  private secretSignService = OnChainSecretSignService.getInstance();

  private constructor() {}

  public static getInstance(): ApplePayService {
    if (!ApplePayService.instance) {
      ApplePayService.instance = new ApplePayService();
    }
    return ApplePayService.instance;
  }

  /**
   * Check if Apple Pay is available
   */
  public async isApplePayAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.PaymentRequest) {
        return false;
      }

      try {
        // Check for Apple Pay support via Payment Request API
        const paymentRequest = new PaymentRequest(
          [
            {
              supportedMethods: 'https://apple.com/apple-pay',
              data: {
                version: 3,
                merchantIdentifier: process.env.EXPO_PUBLIC_APPLE_MERCHANT_ID || '',
                countryCode: 'US',
                currencyCode: 'USD',
                supportedNetworks: ['visa', 'masterCard', 'amex', 'discover'],
                merchantCapabilities: ['supports3DS']
              }
            }
          ],
          {
            total: {
              label: 'Test',
              amount: { value: '0.01', currency: 'USD' }
            }
          }
        );

        const canMakePayment = await paymentRequest.canMakePayment();
        return !!canMakePayment;
      } catch (error) {
        console.error('Error checking Apple Pay availability:', error);
        return false;
      }
    } else if (Platform.OS === 'ios') {
      // On iOS, check if user has Apple Pay set up
      // This would use expo-apple-authentication or native checks
      return true; // Assume available on iOS
    }

    return false;
  }

  /**
   * Process Apple Pay payment with secret signing
   */
  public async processApplePayPayment(
    request: ApplePayPaymentRequest
  ): Promise<ApplePayPaymentResult> {
    try {
      // Step 1: Generate secret sign message for payment authorization
      const signatureMessage = this.generatePaymentSignatureMessage(
        request.walletAddress,
        request.amount,
        request.currency,
        request.description
      );

      // Step 2: Request wallet signature BEFORE payment
      const signatureResult = await this.requestWalletSignature(
        request.walletAddress,
        signatureMessage
      );

      if (!signatureResult.success || !signatureResult.signature) {
        return {
          success: false,
          error: signatureResult.error || 'Wallet signature required for Apple Pay payment'
        };
      }

      // Step 3: Process Apple Pay payment
      const applePayResult = await this.processApplePayTransaction(request);

      if (!applePayResult.success) {
        return applePayResult;
      }

      // Step 4: Create on-chain proof linking Apple Pay payment to signature
      const onChainProof = await this.createPaymentOnChainProof({
        walletAddress: request.walletAddress,
        applePayToken: applePayResult.applePayToken || '',
        transactionId: applePayResult.transactionId!,
        signature: signatureResult.signature,
        message: signatureMessage,
        amount: request.amount,
        currency: request.currency,
        timestamp: new Date()
      });

      // Step 5: Process secret sign for credits (if applicable)
      const secretSignResult = await this.secretSignService.processOnChainSecretSign({
        walletAddress: request.walletAddress,
        message: signatureMessage,
        signature: signatureResult.signature,
        timestamp: new Date()
      });

      return {
        success: true,
        transactionId: applePayResult.transactionId,
        applePayToken: applePayResult.applePayToken,
        signature: signatureResult.signature,
        signatureMessage,
        onChainProof,
        creditsAdded: secretSignResult.claudeCreditsAwarded || 0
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
   * Generate payment signature message
   */
  private generatePaymentSignatureMessage(
    walletAddress: string,
    amount: number,
    currency: string,
    description: string
  ): string {
    const timestamp = Date.now();
    return `Cardano Online - Apple Pay Payment\n` +
           `Wallet: ${walletAddress}\n` +
           `Amount: ${amount} ${currency}\n` +
           `Description: ${description}\n` +
           `Timestamp: ${timestamp}\n` +
           `Purpose: Payment Authorization & Claude AI Credits`;
  }

  /**
   * Request wallet signature
   */
  private async requestWalletSignature(
    walletAddress: string,
    message: string
  ): Promise<{ success: boolean; signature?: string; error?: string }> {
    try {
      // Use CardanoBlockchainService for signing
      const result = await CardanoBlockchainService.signMiningVerificationMessage(message);
      
      if (!result || !result.signature) {
        return {
          success: false,
          error: 'Failed to get wallet signature'
        };
      }

      // Verify signature matches wallet address
      if (result.address && result.address !== walletAddress) {
        return {
          success: false,
          error: 'Wallet address mismatch'
        };
      }

      return {
        success: true,
        signature: result.signature
      };
    } catch (error) {
      console.error('Error requesting wallet signature:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get wallet signature'
      };
    }
  }

  /**
   * Process Apple Pay transaction using Payment Request API (web) or native (iOS)
   */
  private async processApplePayTransaction(
    request: ApplePayPaymentRequest
  ): Promise<ApplePayPaymentResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.processApplePayWeb(request);
      } else if (Platform.OS === 'ios') {
        return await this.processApplePayIOS(request);
      } else {
        return {
          success: false,
          error: 'Apple Pay not supported on this platform'
        };
      }
    } catch (error) {
      console.error('Apple Pay transaction error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Apple Pay transaction failed'
      };
    }
  }

  /**
   * Process Apple Pay on Web using Payment Request API
   */
  private async processApplePayWeb(
    request: ApplePayPaymentRequest
  ): Promise<ApplePayPaymentResult> {
    try {
      if (typeof window === 'undefined' || !window.PaymentRequest) {
        return { success: false, error: 'Payment Request API not supported' };
      }

      const paymentData = {
        total: {
          label: request.description,
          amount: {
            value: request.amount.toFixed(2),
            currency: request.currency
          }
        },
        displayItems: [
          {
            label: `${request.creditAmount} Credits`,
            amount: {
              value: request.amount.toFixed(2),
              currency: request.currency
            }
          }
        ]
      };

      const paymentRequest = new PaymentRequest(
        [
          {
            supportedMethods: 'https://apple.com/apple-pay',
            data: {
              version: 3,
              merchantIdentifier: process.env.EXPO_PUBLIC_APPLE_MERCHANT_ID || '',
              countryCode: 'US',
              currencyCode: request.currency,
              supportedNetworks: ['visa', 'masterCard', 'amex', 'discover'],
              merchantCapabilities: ['supports3DS']
            }
          }
        ],
        paymentData
      );

      const paymentResponse = await paymentRequest.show();
      
      if (!paymentResponse) {
        return { success: false, error: 'Payment was cancelled' };
      }
      
      // Process payment with your backend
      const backendResult = await this.sendPaymentToBackend({
        userId: request.userId,
        paymentResponse,
        amount: request.amount,
        currency: request.currency,
        creditAmount: request.creditAmount
      });

      await paymentResponse.complete(backendResult.success ? 'success' : 'fail');

      if (!backendResult.success) {
        return { success: false, error: backendResult.error };
      }

      return {
        success: true,
        transactionId: backendResult.transactionId,
        applePayToken: JSON.stringify(paymentResponse.details)
      };

    } catch (error) {
      console.error('Apple Pay web transaction error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Apple Pay web transaction failed'
      };
    }
  }

  /**
   * Process Apple Pay on iOS (native)
   */
  private async processApplePayIOS(
    request: ApplePayPaymentRequest
  ): Promise<ApplePayPaymentResult> {
    try {
      // On iOS, you would use native Apple Pay SDK
      // For now, return a placeholder that indicates iOS support
      // In production, integrate with react-native-apple-pay or similar
      
      return {
        success: false,
        error: 'iOS Apple Pay integration requires native SDK setup'
      };
    } catch (error) {
      console.error('Apple Pay iOS transaction error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Apple Pay iOS transaction failed'
      };
    }
  }

  /**
   * Send payment to backend for processing
   */
  private async sendPaymentToBackend(data: {
    userId: string;
    paymentResponse: any; // PaymentResponse type from Payment Request API
    amount: number;
    currency: string;
    creditAmount: number;
  }): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      // This would call your backend API
      // For now, return mock success
      // In production, replace with actual API call:
      
      // const response = await fetch('/api/payments/apple-pay', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     userId: data.userId,
      //     paymentToken: data.paymentResponse.details,
      //     amount: data.amount,
      //     currency: data.currency,
      //     creditAmount: data.creditAmount
      //   })
      // });
      // const result = await response.json();
      // return result;
      
      // Mock implementation
      return {
        success: true,
        transactionId: `applepay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to process payment with backend'
      };
    }
  }

  /**
   * Create on-chain proof linking payment to signature
   */
  private async createPaymentOnChainProof(data: {
    walletAddress: string;
    applePayToken: string;
    transactionId: string;
    signature: string;
    message: string;
    amount: number;
    currency: string;
    timestamp: Date;
  }): Promise<string> {
    // This would create an on-chain transaction or record
    // linking the Apple Pay payment to the wallet signature
    // For example, storing metadata in a Cardano transaction
    
    const proof = {
      type: 'apple_pay_payment',
      walletAddress: data.walletAddress,
      transactionId: data.transactionId,
      signature: data.signature,
      messageHash: this.hashMessage(data.message),
      amount: data.amount,
      currency: data.currency,
      timestamp: data.timestamp.toISOString()
    };

    // Store proof (could be in database or on-chain)
    return JSON.stringify(proof);
  }

  /**
   * Hash message for verification
   */
  private hashMessage(message: string): string {
    // Simple hash - in production use proper crypto hashing
    // For now, use base64 encoding
    if (typeof btoa !== 'undefined') {
      return btoa(message).substring(0, 32);
    } else {
      // Fallback for React Native
      return Buffer.from(message).toString('base64').substring(0, 32);
    }
  }
}

export default ApplePayService;
