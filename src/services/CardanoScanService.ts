export interface CardanoTransaction {
  hash: string;
  block: string;
  blockHeight: number;
  slot: number;
  index: number;
  outputAmount: Array<{
    unit: string;
    quantity: string;
  }>;
  amount: Array<{
    unit: string;
    quantity: string;
  }>;
  fee: string;
  deposit: string;
  size: number;
  invalidBefore?: string;
  invalidHereafter?: string;
  utxoCount: number;
  withdrawalCount: number;
  mirCertCount: number;
  delegationCount: number;
  stakeCertCount: number;
  poolUpdateCount: number;
  poolRetireCount: number;
  assetMintOrBurnCount: number;
  redeemerCount: number;
  validContract: boolean;
  scriptInvocations: number;
  metadata: any;
  inputs: Array<{
    address: string;
    amount: Array<{
      unit: string;
      quantity: string;
    }>;
    txHash: string;
    outputIndex: number;
    dataHash?: string;
    inlineDatum?: string;
    referenceScriptHash?: string;
  }>;
  outputs: Array<{
    address: string;
    amount: Array<{
      unit: string;
      quantity: string;
    }>;
    dataHash?: string;
    inlineDatum?: string;
    referenceScriptHash?: string;
  }>;
}

export interface WidgetTransaction {
  id: string;
  transactionHash: string;
  widgetId: string;
  userId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'failed';
  blockHeight?: number;
  confirmations: number;
  createdAt: string;
  confirmedAt?: string;
  receipt: {
    sellerAmount: number;
    platformFee: number;
    cnftharveyFee: number;
  };
}

class CardanoScanService {
  private static instance: CardanoScanService;
  
  private readonly CARDANO_SCAN_API_URL = 'https://api.cardanoscan.io/api';
  private readonly CARDANO_MAINNET_URL = 'https://cardanoscan.io';
  private readonly CONFIRMATION_THRESHOLD = 3; // Minimum confirmations required
  
  private constructor() {}

  public static getInstance(): CardanoScanService {
    if (!CardanoScanService.instance) {
      CardanoScanService.instance = new CardanoScanService();
    }
    return CardanoScanService.instance;
  }

  /**
   * Monitor widget transactions automatically
   */
  public async monitorWidgetTransactions(): Promise<void> {
    try {
      // Get all pending widget transactions
      const pendingTransactions = await this.getPendingWidgetTransactions();
      
      for (const transaction of pendingTransactions) {
        await this.checkTransactionStatus(transaction);
      }
    } catch (error) {
      console.error('Error monitoring widget transactions:', error);
    }
  }

  /**
   * Check transaction status on Cardano Scan
   */
  public async checkTransactionStatus(
    transaction: WidgetTransaction
  ): Promise<{
    success: boolean;
    updatedTransaction?: WidgetTransaction;
    error?: string;
  }> {
    try {
      // Query Cardano Scan API
      const cardanoTx = await this.getTransactionFromCardanoScan(transaction.transactionHash);
      
      if (!cardanoTx) {
        return {
          success: false,
          error: 'Transaction not found on Cardano Scan'
        };
      }

      // Update transaction status based on confirmations
      const confirmations = await this.getCurrentBlockHeight() - cardanoTx.blockHeight + 1;
      const isConfirmed = confirmations >= this.CONFIRMATION_THRESHOLD;

      const updatedTransaction: WidgetTransaction = {
        ...transaction,
        blockHeight: cardanoTx.blockHeight,
        confirmations,
        status: isConfirmed ? 'confirmed' : 'pending',
        confirmedAt: isConfirmed ? new Date().toISOString() : undefined
      };

      // Store updated transaction
      await this.updateWidgetTransaction(updatedTransaction);

      // Process payment if confirmed
      if (isConfirmed && transaction.status !== 'confirmed') {
        await this.processConfirmedPayment(updatedTransaction);
      }

      return {
        success: true,
        updatedTransaction
      };
    } catch (error) {
      console.error('Error checking transaction status:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check transaction'
      };
    }
  }

  /**
   * Get transaction from Cardano Scan API
   */
  public async getTransactionFromCardanoScan(
    transactionHash: string
  ): Promise<CardanoTransaction | null> {
    try {
      const response = await fetch(`${this.CARDANO_SCAN_API_URL}/transaction/${transactionHash}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          return null; // Transaction not found
        }
        throw new Error(`Cardano Scan API error: ${response.status}`);
      }

      const data = await response.json();
      return data as CardanoTransaction;
    } catch (error) {
      console.error('Error fetching transaction from Cardano Scan:', error);
      return null;
    }
  }

  /**
   * Get current block height
   */
  public async getCurrentBlockHeight(): Promise<number> {
    try {
      const response = await fetch(`${this.CARDANO_SCAN_API_URL}/block/latest`);
      
      if (!response.ok) {
        throw new Error(`Cardano Scan API error: ${response.status}`);
      }

      const data = await response.json();
      return data.height;
    } catch (error) {
      console.error('Error fetching current block height:', error);
      return 0;
    }
  }

  /**
   * Get transaction details for widget
   */
  public async getWidgetTransactionDetails(
    transactionHash: string
  ): Promise<{
    success: boolean;
    transaction?: CardanoTransaction;
    widgetInfo?: {
      sellerId: string;
      productTitle: string;
      amount: number;
    };
    error?: string;
  }> {
    try {
      const cardanoTx = await this.getTransactionFromCardanoScan(transactionHash);
      
      if (!cardanoTx) {
        return {
          success: false,
          error: 'Transaction not found'
        };
      }

      // Get widget transaction info
      const widgetTx = await this.getWidgetTransactionByHash(transactionHash);
      
      if (!widgetTx) {
        return {
          success: false,
          error: 'Widget transaction not found'
        };
      }

      // Get product info
      const productInfo = await this.getProductInfo(widgetTx.widgetId);

      return {
        success: true,
        transaction: cardanoTx,
        widgetInfo: {
          sellerId: widgetTx.userId,
          productTitle: productInfo?.title || 'Unknown Product',
          amount: widgetTx.amount
        }
      };
    } catch (error) {
      console.error('Error getting widget transaction details:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get transaction details'
      };
    }
  }

  /**
   * Generate Cardano Scan URL for transaction
   */
  public getCardanoScanUrl(transactionHash: string): string {
    return `${this.CARDANO_MAINNET_URL}/transaction/${transactionHash}`;
  }

  /**
   * Start automatic monitoring
   */
  public startAutomaticMonitoring(): void {
    // Check every 30 seconds
    setInterval(() => {
      this.monitorWidgetTransactions();
    }, 30000);

    console.log('Cardano Scan monitoring started');
  }

  /**
   * Stop automatic monitoring
   */
  public stopAutomaticMonitoring(): void {
    // This would clear the interval
    console.log('Cardano Scan monitoring stopped');
  }

  // Helper methods (placeholders for database operations)
  private async getPendingWidgetTransactions(): Promise<WidgetTransaction[]> {
    // This would query the database for pending transactions
    return [];
  }

  private async updateWidgetTransaction(transaction: WidgetTransaction): Promise<void> {
    console.log('Updating widget transaction:', transaction);
  }

  private async processConfirmedPayment(transaction: WidgetTransaction): Promise<void> {
    console.log('Processing confirmed payment:', transaction);
    
    // This would:
    // 1. Distribute payment to seller (100% - no platform fees)
    // 2. All data is On-chain/Provider driven - NO platform fees
    // 3. Send receipt notification
    // 4. Update product sales count
  }

  private async getWidgetTransactionByHash(hash: string): Promise<WidgetTransaction | null> {
    // This would query the database
    return null;
  }

  private async getProductInfo(widgetId: string): Promise<{title: string} | null> {
    // This would query the database for product info
    return null;
  }

  /**
   * Validate transaction for widget
   */
  public validateWidgetTransaction(
    cardanoTx: CardanoTransaction,
    expectedAmount: number,
    expectedAddress: string
  ): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check if transaction is valid
    if (!cardanoTx.validContract) {
      errors.push('Transaction is not valid');
    }

    // Check amount
    const totalAmount = cardanoTx.amount.reduce((sum, amount) => {
      if (amount.unit === 'lovelace') {
        return sum + parseInt(amount.quantity) / 1000000; // Convert lovelace to ADA
      }
      return sum;
    }, 0);

    if (Math.abs(totalAmount - expectedAmount) > 0.001) { // Allow small rounding differences
      errors.push(`Amount mismatch: expected ${expectedAmount} ADA, got ${totalAmount} ADA`);
    }

    // Check if output goes to expected address
    const hasCorrectOutput = cardanoTx.outputs.some(output => 
      output.address === expectedAddress
    );

    if (!hasCorrectOutput) {
      errors.push(`Transaction does not send to expected address: ${expectedAddress}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default CardanoScanService;