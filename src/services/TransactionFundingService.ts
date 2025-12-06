/**
 * Transaction Funding Service
 * Allows users to fund specific transactions on Cardano and Ergo chains
 * Supports x402 funding and subscription purchases for people
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type FundingChain = 'cardano' | 'ergo';

export interface TransactionFunding {
  id: string;
  funderId: string;
  funderWallet: string;
  recipientWallet: string;
  chain: FundingChain;
  amount: number;
  currency: string; // 'ADA', 'ERG', 'PY', etc.
  transactionHash?: string;
  targetTransactionHash?: string; // The transaction being funded
  fundingType: 'transaction' | 'subscription' | 'x402';
  subscriptionDuration?: number; // Days for subscription funding
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
  metadata?: {
    description?: string;
    tags?: string[];
    [key: string]: any;
  };
}

export interface X402Funding {
  id: string;
  funderId: string;
  funderWallet: string;
  recipientWallet: string;
  chain: FundingChain;
  amount: number;
  currency: string;
  transactionHash?: string;
  multiplier: number; // x402 multiplier
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

class TransactionFundingService {
  private static instance: TransactionFundingService;
  private fundings: Map<string, TransactionFunding> = new Map();
  private x402Fundings: Map<string, X402Funding> = new Map();

  private constructor() {}

  public static getInstance(): TransactionFundingService {
    if (!TransactionFundingService.instance) {
      TransactionFundingService.instance = new TransactionFundingService();
    }
    return TransactionFundingService.instance;
  }

  /**
   * Fund a specific transaction on Cardano or Ergo
   */
  async fundTransaction(params: {
    funderId: string;
    funderWallet: string;
    recipientWallet: string;
    chain: FundingChain;
    amount: number;
    currency: string;
    targetTransactionHash?: string;
    description?: string;
  }): Promise<{ success: boolean; fundingId?: string; transactionHash?: string; error?: string }> {
    try {
      const fundingId = `funding_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const funding: TransactionFunding = {
        id: fundingId,
        funderId: params.funderId,
        funderWallet: params.funderWallet,
        recipientWallet: params.recipientWallet,
        chain: params.chain,
        amount: params.amount,
        currency: params.currency,
        targetTransactionHash: params.targetTransactionHash,
        fundingType: 'transaction',
        status: 'pending',
        createdAt: new Date(),
        metadata: {
          description: params.description,
        },
      };

      this.fundings.set(fundingId, funding);
      await this.saveFunding(funding);

      // Execute on-chain transaction
      const txResult = await this.executeFundingTransaction(funding);

      if (txResult.success && txResult.transactionHash) {
        funding.transactionHash = txResult.transactionHash;
        funding.status = 'processing';
        await this.saveFunding(funding);

        // Monitor transaction confirmation
        this.monitorTransaction(fundingId, txResult.transactionHash, params.chain);

        return {
          success: true,
          fundingId,
          transactionHash: txResult.transactionHash,
        };
      } else {
        funding.status = 'failed';
        await this.saveFunding(funding);
        return {
          success: false,
          fundingId,
          error: txResult.error || 'Failed to execute funding transaction',
        };
      }
    } catch (error) {
      console.error('Error funding transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fund transaction',
      };
    }
  }

  /**
   * Fund a subscription for someone (buy subscription for recipient)
   */
  async fundSubscription(params: {
    funderId: string;
    funderWallet: string;
    recipientWallet: string;
    chain: FundingChain;
    amount: number;
    currency: string;
    durationDays: number;
    description?: string;
  }): Promise<{ success: boolean; fundingId?: string; transactionHash?: string; error?: string }> {
    try {
      const fundingId = `subscription_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const funding: TransactionFunding = {
        id: fundingId,
        funderId: params.funderId,
        funderWallet: params.funderWallet,
        recipientWallet: params.recipientWallet,
        chain: params.chain,
        amount: params.amount,
        currency: params.currency,
        fundingType: 'subscription',
        subscriptionDuration: params.durationDays,
        status: 'pending',
        createdAt: new Date(),
        metadata: {
          description: params.description,
        },
      };

      this.fundings.set(fundingId, funding);
      await this.saveFunding(funding);

      const txResult = await this.executeFundingTransaction(funding);

      if (txResult.success && txResult.transactionHash) {
        funding.transactionHash = txResult.transactionHash;
        funding.status = 'processing';
        await this.saveFunding(funding);

        this.monitorTransaction(fundingId, txResult.transactionHash, params.chain);

        return {
          success: true,
          fundingId,
          transactionHash: txResult.transactionHash,
        };
      } else {
        funding.status = 'failed';
        await this.saveFunding(funding);
        return {
          success: false,
          fundingId,
          error: txResult.error || 'Failed to execute subscription funding',
        };
      }
    } catch (error) {
      console.error('Error funding subscription:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fund subscription',
      };
    }
  }

  /**
   * Fund x402 for specific transactions
   */
  async fundX402(params: {
    funderId: string;
    funderWallet: string;
    recipientWallet: string;
    chain: FundingChain;
    amount: number;
    currency: string;
    multiplier: number;
  }): Promise<{ success: boolean; fundingId?: string; transactionHash?: string; error?: string }> {
    try {
      const fundingId = `x402_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const x402Funding: X402Funding = {
        id: fundingId,
        funderId: params.funderId,
        funderWallet: params.funderWallet,
        recipientWallet: params.recipientWallet,
        chain: params.chain,
        amount: params.amount,
        currency: params.currency,
        multiplier: params.multiplier,
        status: 'pending',
        createdAt: new Date(),
      };

      this.x402Fundings.set(fundingId, x402Funding);
      await this.saveX402Funding(x402Funding);

      // Calculate x402 amount
      const x402Amount = params.amount * params.multiplier;

      // Execute on-chain transaction
      const txResult = await this.executeX402Transaction(x402Funding, x402Amount);

      if (txResult.success && txResult.transactionHash) {
        x402Funding.transactionHash = txResult.transactionHash;
        x402Funding.status = 'processing';
        await this.saveX402Funding(x402Funding);

        this.monitorTransaction(fundingId, txResult.transactionHash, params.chain);

        return {
          success: true,
          fundingId,
          transactionHash: txResult.transactionHash,
        };
      } else {
        x402Funding.status = 'failed';
        await this.saveX402Funding(x402Funding);
        return {
          success: false,
          fundingId,
          error: txResult.error || 'Failed to execute x402 funding',
        };
      }
    } catch (error) {
      console.error('Error funding x402:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fund x402',
      };
    }
  }

  /**
   * Get funding history for a user
   */
  async getUserFundings(userId: string): Promise<TransactionFunding[]> {
    try {
      const userFundings = Array.from(this.fundings.values()).filter(
        f => f.funderId === userId
      );
      return userFundings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error getting user fundings:', error);
      return [];
    }
  }

  /**
   * Get funding history for a wallet
   */
  async getWalletFundings(walletAddress: string): Promise<TransactionFunding[]> {
    try {
      const walletFundings = Array.from(this.fundings.values()).filter(
        f => f.recipientWallet === walletAddress
      );
      return walletFundings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error getting wallet fundings:', error);
      return [];
    }
  }

  /**
   * Execute funding transaction on-chain
   */
  private async executeFundingTransaction(
    funding: TransactionFunding
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      // Import chain-specific services
      if (funding.chain === 'cardano') {
        const { BlockfrostService } = await import('./BlockfrostService');
        const blockfrostService = BlockfrostService.getInstance();
        
        // Build and submit Cardano transaction
        const txHash = await blockfrostService.sendTransaction({
          fromAddress: funding.funderWallet,
          toAddress: funding.recipientWallet,
          amount: funding.amount,
          currency: funding.currency,
        });

        return { success: true, transactionHash: txHash };
      } else if (funding.chain === 'ergo') {
        const { ErgoService } = await import('./ErgoService');
        const ergoService = ErgoService.getInstance();
        
        // Build and submit Ergo transaction
        const txHash = await ergoService.sendTransaction({
          fromAddress: funding.funderWallet,
          toAddress: funding.recipientWallet,
          amount: funding.amount,
          currency: funding.currency,
        });

        return { success: true, transactionHash: txHash };
      }

      return { success: false, error: 'Unsupported chain' };
    } catch (error) {
      console.error('Error executing funding transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Transaction execution failed',
      };
    }
  }

  /**
   * Execute x402 funding transaction
   */
  private async executeX402Transaction(
    x402Funding: X402Funding,
    x402Amount: number
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      if (x402Funding.chain === 'cardano') {
        const { BlockfrostService } = await import('./BlockfrostService');
        const blockfrostService = BlockfrostService.getInstance();
        
        const txHash = await blockfrostService.sendTransaction({
          fromAddress: x402Funding.funderWallet,
          toAddress: x402Funding.recipientWallet,
          amount: x402Amount,
          currency: x402Funding.currency,
        });

        return { success: true, transactionHash: txHash };
      } else if (x402Funding.chain === 'ergo') {
        const { ErgoService } = await import('./ErgoService');
        const ergoService = ErgoService.getInstance();
        
        const txHash = await ergoService.sendTransaction({
          fromAddress: x402Funding.funderWallet,
          toAddress: x402Funding.recipientWallet,
          amount: x402Amount,
          currency: x402Funding.currency,
        });

        return { success: true, transactionHash: txHash };
      }

      return { success: false, error: 'Unsupported chain' };
    } catch (error) {
      console.error('Error executing x402 transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'x402 transaction execution failed',
      };
    }
  }

  /**
   * Monitor transaction confirmation
   */
  private async monitorTransaction(
    fundingId: string,
    transactionHash: string,
    chain: FundingChain
  ): Promise<void> {
    // In a real implementation, this would poll the blockchain
    // to check if the transaction is confirmed
    setTimeout(async () => {
      const funding = this.fundings.get(fundingId);
      if (funding && funding.status === 'processing') {
        // Check transaction status on-chain
        const confirmed = await this.checkTransactionConfirmed(transactionHash, chain);
        if (confirmed) {
          funding.status = 'completed';
          funding.completedAt = new Date();
          await this.saveFunding(funding);
        }
      }
    }, 30000); // Check after 30 seconds
  }

  /**
   * Check if transaction is confirmed on-chain
   */
  private async checkTransactionConfirmed(
    transactionHash: string,
    chain: FundingChain
  ): Promise<boolean> {
    try {
      if (chain === 'cardano') {
        const { BlockfrostService } = await import('./BlockfrostService');
        const blockfrostService = BlockfrostService.getInstance();
        return await blockfrostService.isTransactionConfirmed(transactionHash);
      } else if (chain === 'ergo') {
        const { ErgoService } = await import('./ErgoService');
        const ergoService = ErgoService.getInstance();
        return await ergoService.isTransactionConfirmed(transactionHash);
      }
      return false;
    } catch (error) {
      console.error('Error checking transaction confirmation:', error);
      return false;
    }
  }

  // Storage methods
  private async saveFunding(funding: TransactionFunding): Promise<void> {
    try {
      const key = `transaction_funding_${funding.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(funding));
    } catch (error) {
      console.error('Error saving funding:', error);
    }
  }

  private async saveX402Funding(x402Funding: X402Funding): Promise<void> {
    try {
      const key = `x402_funding_${x402Funding.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(x402Funding));
    } catch (error) {
      console.error('Error saving x402 funding:', error);
    }
  }
}

export default TransactionFundingService.getInstance();

