/**
 * Multi-Token Airdrop Service
 * Handles batched airdrop transactions with multiple token types
 * 
 * Key Features:
 * - Batched transactions (500-1500 recipients)
 * - Multi-token support in single transaction
 * - Dynamic fee calculation
 * - Transaction size optimization
 * - Donator fee coverage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import FairAirdropQueueService, { QueueEntry } from './FairAirdropQueueService';

export interface TokenDistribution {
  policyId: string;
  assetName: string;
  quantity: number;
  totalRecipients: number;
}

export interface AirdropTransaction {
  transactionId: string;
  donatorAddress: string;
  recipients: QueueEntry[];
  tokens: TokenDistribution[];
  totalFee: number;
  estimatedSize: number;
  maxRecipients: number;
  createdAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHash?: string;
  errorMessage?: string;
}

export interface AirdropSnapshot {
  snapshotId: string;
  transactionHash: string;
  timestamp: Date;
  donatorAddress: string;
  totalRecipients: number;
  tokensDistributed: TokenDistribution[];
  queuePosition: number;
  feePaid: number;
  batchSize: number;
}

class MultiTokenAirdropService {
  private static instance: MultiTokenAirdropService;
  private readonly TRANSACTIONS_KEY = 'airdrop_transactions';
  private readonly SNAPSHOTS_KEY = 'airdrop_snapshots';
  
  // Transaction size limits
  private readonly MAX_TRANSACTION_SIZE = 16384; // 16KB in bytes
  private readonly BASE_TRANSACTION_SIZE = 200; // Base transaction overhead
  private readonly OUTPUT_SIZE_ESTIMATES = {
    simple: 50,    // Simple output (address + amount)
    complex: 150, // Complex output (with metadata, datums)
    mixed: 100     // Mixed complexity
  };

  // Fee calculations (in ADA)
  private readonly BASE_FEE = 0.17;
  private readonly SIZE_FEE_PER_BYTE = 0.000044;

  private constructor() {}

  public static getInstance(): MultiTokenAirdropService {
    if (!MultiTokenAirdropService.instance) {
      MultiTokenAirdropService.instance = new MultiTokenAirdropService();
    }
    return MultiTokenAirdropService.instance;
  }

  /**
   * Create airdrop transaction with multiple tokens
   */
  public async createAirdropTransaction(
    donatorAddress: string,
    tokens: Array<{
      policyId: string;
      assetName: string;
      quantity: number;
    }>,
    maxRecipients?: number
  ): Promise<{ success: boolean; transaction?: AirdropTransaction; error?: string }> {
    try {
      const queueService = FairAirdropQueueService.getInstance();
      
      // Get token types for filtering
      const tokenTypes = tokens.map(t => t.assetName);
      
      // Calculate optimal batch size
      const optimalBatchSize = this.calculateOptimalBatchSize(tokens);
      const batchSize = maxRecipients ? Math.min(maxRecipients, optimalBatchSize) : optimalBatchSize;
      
      // Get recipients from queue
      const { recipients, batchId } = await queueService.getNextRecipients(batchSize, tokenTypes);
      
      if (recipients.length === 0) {
        return {
          success: false,
          error: 'No eligible recipients in queue'
        };
      }

      // Calculate transaction details
      const estimatedSize = this.calculateTransactionSize(recipients, tokens);
      const totalFee = this.calculateTotalFee(estimatedSize);
      
      // Create transaction
      const transaction: AirdropTransaction = {
        transactionId: batchId,
        donatorAddress,
        recipients,
        tokens: tokens.map(token => ({
          ...token,
          totalRecipients: recipients.length
        })),
        totalFee,
        estimatedSize,
        maxRecipients: batchSize,
        createdAt: new Date(),
        status: 'pending'
      };

      // Save transaction
      await this.saveTransaction(transaction);

      return {
        success: true,
        transaction
      };
    } catch (error) {
      console.error('Error creating airdrop transaction:', error);
      return {
        success: false,
        error: 'Failed to create airdrop transaction'
      };
    }
  }

  /**
   * Process airdrop transaction (submit to Cardano)
   */
  public async processAirdropTransaction(
    transactionId: string
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const transaction = await this.getTransaction(transactionId);
      if (!transaction) {
        return { success: false, error: 'Transaction not found' };
      }

      if (transaction.status !== 'pending') {
        return { success: false, error: 'Transaction already processed' };
      }

      // Update status to processing
      transaction.status = 'processing';
      await this.saveTransaction(transaction);

      // Build Cardano transaction
      const cardanoTransaction = await this.buildCardanoTransaction(transaction);
      
      // Submit to Cardano (mock for now)
      const transactionHash = await this.submitToCardano(cardanoTransaction);
      
      if (transactionHash) {
        // Update transaction with hash
        transaction.status = 'completed';
        transaction.transactionHash = transactionHash;
        await this.saveTransaction(transaction);

        // Create snapshot
        await this.createSnapshot(transaction, transactionHash);

        // Mark batch as processed in queue
        const queueService = FairAirdropQueueService.getInstance();
        await queueService.markBatchProcessed(
          transactionId,
          transaction.recipients,
          transactionHash
        );

        return {
          success: true,
          transactionHash
        };
      } else {
        // Transaction failed
        transaction.status = 'failed';
        transaction.errorMessage = 'Failed to submit to Cardano';
        await this.saveTransaction(transaction);

        return {
          success: false,
          error: 'Failed to submit to Cardano'
        };
      }
    } catch (error) {
      console.error('Error processing airdrop transaction:', error);
      return {
        success: false,
        error: 'Failed to process airdrop transaction'
      };
    }
  }

  /**
   * Get transaction by ID
   */
  public async getTransaction(transactionId: string): Promise<AirdropTransaction | null> {
    try {
      const transactions = await this.getTransactions();
      return transactions.find(t => t.transactionId === transactionId) || null;
    } catch (error) {
      console.error('Error getting transaction:', error);
      return null;
    }
  }

  /**
   * Get all transactions
   */
  public async getTransactions(): Promise<AirdropTransaction[]> {
    try {
      const stored = await AsyncStorage.getItem(this.TRANSACTIONS_KEY);
      if (!stored) return [];

      const transactions = JSON.parse(stored);
      return transactions.map((tx: any) => ({
        ...tx,
        createdAt: new Date(tx.createdAt)
      }));
    } catch (error) {
      console.error('Error getting transactions:', error);
      return [];
    }
  }

  /**
   * Get airdrop snapshots
   */
  public async getSnapshots(): Promise<AirdropSnapshot[]> {
    try {
      const stored = await AsyncStorage.getItem(this.SNAPSHOTS_KEY);
      if (!stored) return [];

      const snapshots = JSON.parse(stored);
      return snapshots.map((snapshot: any) => ({
        ...snapshot,
        timestamp: new Date(snapshot.timestamp)
      }));
    } catch (error) {
      console.error('Error getting snapshots:', error);
      return [];
    }
  }

  /**
   * Get airdrop statistics
   */
  public async getAirdropStats(): Promise<{
    totalTransactions: number;
    totalRecipients: number;
    totalTokensDistributed: number;
    totalFeesPaid: number;
    averageBatchSize: number;
  }> {
    try {
      const transactions = await this.getTransactions();
      const completedTransactions = transactions.filter(tx => tx.status === 'completed');
      
      const totalRecipients = completedTransactions.reduce((sum, tx) => sum + tx.recipients.length, 0);
      const totalFeesPaid = completedTransactions.reduce((sum, tx) => sum + tx.totalFee, 0);
      const totalTokensDistributed = completedTransactions.reduce((sum, tx) => 
        sum + tx.tokens.reduce((tokenSum, token) => tokenSum + token.quantity, 0), 0
      );
      
      return {
        totalTransactions: completedTransactions.length,
        totalRecipients,
        totalTokensDistributed,
        totalFeesPaid,
        averageBatchSize: totalRecipients / Math.max(completedTransactions.length, 1)
      };
    } catch (error) {
      console.error('Error getting airdrop stats:', error);
      return {
        totalTransactions: 0,
        totalRecipients: 0,
        totalTokensDistributed: 0,
        totalFeesPaid: 0,
        averageBatchSize: 0
      };
    }
  }

  // Private helper methods
  private calculateOptimalBatchSize(tokens: Array<{policyId: string, assetName: string, quantity: number}>): number {
    // Determine complexity based on token types
    const isComplex = tokens.some(token => 
      token.policyId.length > 56 || // Long policy IDs
      token.assetName.length > 32    // Long asset names
    );

    if (isComplex) {
      return 500; // Complex outputs
    } else if (tokens.length > 3) {
      return 1000; // Mixed complexity
    } else {
      return 1500; // Simple outputs
    }
  }

  private calculateTransactionSize(recipients: QueueEntry[], tokens: Array<{policyId: string, assetName: string, quantity: number}>): number {
    const baseSize = this.BASE_TRANSACTION_SIZE;
    const outputSize = this.OUTPUT_SIZE_ESTIMATES.simple; // Simplified for now
    const tokenOverhead = tokens.length * 50; // Additional overhead per token type
    
    return baseSize + (recipients.length * outputSize) + tokenOverhead;
  }

  private calculateTotalFee(transactionSize: number): number {
    const sizeFee = transactionSize * this.SIZE_FEE_PER_BYTE;
    return this.BASE_FEE + sizeFee;
  }

  private async buildCardanoTransaction(transaction: AirdropTransaction): Promise<any> {
    // Build Cardano transaction structure
    // This would integrate with Cardano libraries
    return {
      inputs: [], // Would be filled with UTXOs
      outputs: transaction.recipients.map(recipient => ({
        address: recipient.walletAddress,
        amount: transaction.tokens.map(token => ({
          unit: `${token.policyId}${token.assetName}`,
          quantity: token.quantity.toString()
        }))
      })),
      fee: transaction.totalFee,
      metadata: {
        '674': {
          'msg': ['Fair Airdrop Distribution'],
          'batchId': transaction.transactionId,
          'donator': transaction.donatorAddress
        }
      }
    };
  }

  private async submitToCardano(transaction: any): Promise<string | null> {
    // Mock submission to Cardano
    // In production, this would use Cardano libraries
    const mockHash = `cardano_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('Submitting to Cardano:', {
      outputs: transaction.outputs.length,
      fee: transaction.fee,
      metadata: transaction.metadata
    });

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return mockHash;
  }

  private async createSnapshot(transaction: AirdropTransaction, transactionHash: string): Promise<void> {
    const snapshot: AirdropSnapshot = {
      snapshotId: `snapshot_${transaction.transactionId}`,
      transactionHash,
      timestamp: new Date(),
      donatorAddress: transaction.donatorAddress,
      totalRecipients: transaction.recipients.length,
      tokensDistributed: transaction.tokens,
      queuePosition: transaction.recipients[0]?.queuePosition || 0,
      feePaid: transaction.totalFee,
      batchSize: transaction.recipients.length
    };

    const snapshots = await this.getSnapshots();
    snapshots.push(snapshot);
    await AsyncStorage.setItem(this.SNAPSHOTS_KEY, JSON.stringify(snapshots));
  }

  private async saveTransaction(transaction: AirdropTransaction): Promise<void> {
    try {
      const transactions = await this.getTransactions();
      const index = transactions.findIndex(t => t.transactionId === transaction.transactionId);
      
      if (index >= 0) {
        transactions[index] = transaction;
      } else {
        transactions.push(transaction);
      }
      
      await AsyncStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(transactions));
    } catch (error) {
      console.error('Error saving transaction:', error);
      throw error;
    }
  }
}

export default MultiTokenAirdropService;
