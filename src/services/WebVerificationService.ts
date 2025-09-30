import { Platform } from 'react-native';
import CardanoBlockchainService from './CardanoBlockchainService';

export interface WebVerificationResult {
  success: boolean;
  error?: string;
  transactionHash?: string;
  feePaid?: number;
  breakdown?: {
    baseFee: number;        // 1 ADA (split with SNEK)
    networkFee: number;     // Dynamic on-chain fee
    totalFee: number;       // Total paid
  };
}

class WebVerificationService {
  private static instance: WebVerificationService;
  private readonly BASE_FEE = 1.0; // Fixed 1 ADA per epoch activation (split 50:50 with SNEK)
  private readonly MIN_VERIFICATION_FEE = 1.0; // ADA
  private cardanoService: typeof CardanoBlockchainService;

  private constructor() {
    this.cardanoService = CardanoBlockchainService;
  }

  public static getInstance(): WebVerificationService {
    if (!WebVerificationService.instance) {
      WebVerificationService.instance = new WebVerificationService();
    }
    return WebVerificationService.instance;
  }

  /**
   * Verify mining with on-chain transaction fee (Web only)
   */
  public async verifyMiningWithTransaction(): Promise<WebVerificationResult> {
    if (Platform.OS !== 'web') {
      return {
        success: false,
        error: 'Web verification only available on web platform'
      };
    }

    try {
      // Get real-time network fees
      const networkFees = await this.cardanoService.fetchNetworkFees();
      const networkFeeADA = networkFees.averageFee / 1000000; // Convert lovelace to ADA
      
      // Calculate total: 1 ADA (split with SNEK) + dynamic network fee
      const totalFee = this.BASE_FEE + networkFeeADA;
      
      // Check if wallet is connected
      const wallet = await this.getConnectedWallet();
      if (!wallet) {
        return {
          success: false,
          error: 'Please connect your wallet first'
        };
      }

      // Check if user has sufficient balance
      if (wallet.balance < totalFee) {
        return {
          success: false,
          error: `Insufficient balance. Required: ${totalFee.toFixed(3)} ADA (${this.BASE_FEE} ADA + ${networkFeeADA.toFixed(3)} ADA network fee), Available: ${wallet.balance.toFixed(2)} ADA`
        };
      }

      // Create verification transaction with breakdown
      const transaction = await this.createVerificationTransaction(totalFee);
      
      // Sign and submit transaction
      const result = await this.submitTransaction(transaction);
      
      if (result.success) {
        return {
          success: true,
          transactionHash: result.transactionHash,
          feePaid: totalFee,
          breakdown: {
            baseFee: this.BASE_FEE,
            networkFee: networkFeeADA,
            totalFee: totalFee
          }
        };
      } else {
        return {
          success: false,
          error: result.error || 'Transaction failed'
        };
      }

    } catch (error) {
      console.error('Web verification failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }

  private async getConnectedWallet(): Promise<any> {
    // In production, integrate with actual wallet (Nami, Eternl, etc.)
    // For now, return mock wallet
    return {
      address: 'addr1...',
      balance: 10.0
    };
  }

  private async createVerificationTransaction(totalFee: number): Promise<any> {
    // Create a simple transaction that pays the verification fee
    // In production, use actual Cardano transaction building
    return {
      inputs: [],
      outputs: [],
      fee: totalFee * 1000000, // Convert to lovelace
      metadata: {
        '674': {
          'msg': ['Mining verification transaction']
        }
      }
    };
  }

  private async submitTransaction(transaction: any): Promise<{success: boolean, transactionHash?: string, error?: string}> {
    // In production, submit to Cardano network
    // For now, simulate successful transaction
    return {
      success: true,
      transactionHash: '0x' + Math.random().toString(16).substr(2, 64)
    };
  }

  /**
   * Check if user has sufficient balance for verification
   */
  public async hasSufficientBalance(): Promise<boolean> {
    try {
      const wallet = await this.getConnectedWallet();
      return wallet && wallet.balance >= this.MIN_VERIFICATION_FEE;
    } catch (error) {
      console.error('Balance check failed:', error);
      return false;
    }
  }

  /**
   * Get current verification fee (1 ADA + dynamic network fee)
   * Returns breakdown of base fee and network fee
   */
  public async getVerificationFee(): Promise<number> {
    try {
      const networkFees = await this.cardanoService.fetchNetworkFees();
      const networkFeeADA = networkFees.averageFee / 1000000;
      return this.BASE_FEE + networkFeeADA;
    } catch (error) {
      console.error('Error getting verification fee:', error);
      return this.BASE_FEE + 0.2; // Fallback: 1 ADA + 0.2 ADA estimated network fee
    }
  }

  /**
   * Get fee breakdown for display
   */
  public async getVerificationFeeBreakdown(): Promise<{
    baseFee: number;
    snekShare: number;
    networkFee: number;
    totalFee: number;
  }> {
    try {
      const networkFees = await this.cardanoService.fetchNetworkFees();
      const networkFeeADA = networkFees.averageFee / 1000000;
      const snekShare = this.BASE_FEE * 0.5; // 50% of 1 ADA goes to SNEK
      
      return {
        baseFee: this.BASE_FEE,
        snekShare: snekShare,
        networkFee: networkFeeADA,
        totalFee: this.BASE_FEE + networkFeeADA
      };
    } catch (error) {
      console.error('Error getting fee breakdown:', error);
      return {
        baseFee: this.BASE_FEE,
        snekShare: 0.5,
        networkFee: 0.2,
        totalFee: this.BASE_FEE + 0.2
      };
    }
  }
}

export default WebVerificationService;
