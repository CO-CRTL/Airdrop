/**
 * ErgoBlockchainService - Direct ERGO blockchain integration
 * Uses ERGO's free APIs (no API key required)
 * 
 * Key Features:
 * - Direct node access (no middleware)
 * - Free API calls (no rate limits)
 * - EUTXO transaction building
 * - Batch airdrop support (2000+ outputs)
 */

export interface ErgoUtxo {
  boxId: string;
  value: number; // nanoErgs
  address: string;
  assets?: Array<{
    tokenId: string;
    amount: number;
  }>;
  creationHeight: number;
  transactionId: string;
}

export interface ErgoTransaction {
  id: string;
  inputs: Array<{
    boxId: string;
    value: number;
  }>;
  outputs: Array<{
    address: string;
    value: number;
    assets?: Array<{
      tokenId: string;
      amount: number;
    }>;
  }>;
  fee: number;
  timestamp: number;
}

export interface ErgoAirdropRecipient {
  address: string;
  amount: number; // ERG amount
  tokenId?: string; // Optional token
}

export interface ErgoBatchAirdropResult {
  success: boolean;
  transactionId?: string;
  recipients: number;
  totalAmount: number;
  fee: number;
  error?: string;
}

class ErgoBlockchainService {
  private static instance: ErgoBlockchainService;
  
  // ERGO API endpoints (multiple for redundancy)
  private readonly API_ENDPOINTS = [
    'https://api.ergoplatform.com/api/v1',
    'https://ergo-api.ergoplatform.com/api/v1',
    'https://node-api.ergoplatform.com/api/v1'
  ];
  
  private readonly DEFAULT_FEE = 1000000; // 0.001 ERG in nanoErgs
  private readonly MIN_BOX_VALUE = 1000000; // 0.001 ERG minimum box value

  private constructor() {}

  public static getInstance(): ErgoBlockchainService {
    if (!ErgoBlockchainService.instance) {
      ErgoBlockchainService.instance = new ErgoBlockchainService();
    }
    return ErgoBlockchainService.instance;
  }

  /**
   * Get ERGO UTxOs (boxes) for an address
   */
  async getAddressUtxos(address: string): Promise<ErgoUtxo[]> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/transactions/boxes/byAddress/${address}`);
      const data = await response.json();
      
      return data.items?.map((box: any) => ({
        boxId: box.boxId,
        value: box.value,
        address: box.address,
        assets: box.assets,
        creationHeight: box.creationHeight,
        transactionId: box.transactionId
      })) || [];
    } catch (error) {
      console.error('Error fetching ERGO UTxOs:', error);
      return [];
    }
  }

  /**
   * Get ERGO balance for an address
   */
  async getAddressBalance(address: string): Promise<number> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/addresses/${address}/balance/total`);
      const data = await response.json();
      
      // ERGO returns balance in nanoErgs
      return data.nanoErgs / 1000000000; // Convert to ERG
    } catch (error) {
      console.error('Error fetching ERGO balance:', error);
      return 0;
    }
  }

  /**
   * Build batch airdrop transaction for ERGO
   * ERGO can handle 2000+ outputs in a single transaction
   */
  async buildBatchAirdropTx(
    fromAddress: string,
    recipients: ErgoAirdropRecipient[]
  ): Promise<{ txHex: string; estimatedFee: number }> {
    try {
      // Get UTxOs for the sender
      const utxos = await this.getAddressUtxos(fromAddress);
      if (utxos.length === 0) {
        throw new Error('No UTxOs found for sender address');
      }

      // Calculate total amount needed
      const totalAmount = recipients.reduce((sum, recipient) => sum + recipient.amount, 0);
      const totalNanoErgs = Math.floor(totalAmount * 1000000000); // Convert to nanoErgs
      const fee = this.DEFAULT_FEE;
      const totalNeeded = totalNanoErgs + fee;

      // Find sufficient UTxOs
      const selectedUtxos = this.selectUtxos(utxos, totalNeeded);
      if (!selectedUtxos) {
        throw new Error('Insufficient funds for airdrop');
      }

      // Build transaction
      const tx = {
        inputs: selectedUtxos.map(utxo => ({
          boxId: utxo.boxId,
          value: utxo.value
        })),
        outputs: recipients.map(recipient => ({
          address: recipient.address,
          value: Math.floor(recipient.amount * 1000000000), // Convert to nanoErgs
          assets: recipient.tokenId ? [{
            tokenId: recipient.tokenId,
            amount: 1
          }] : []
        })),
        fee: fee
      };

      // Convert to hex (simplified - in production you'd use proper ERGO transaction building)
      const txHex = this.transactionToHex(tx);

      return {
        txHex,
        estimatedFee: fee / 1000000000 // Convert back to ERG
      };
    } catch (error) {
      console.error('Error building ERGO batch airdrop transaction:', error);
      throw error;
    }
  }

  /**
   * Submit transaction to ERGO network
   */
  async submitTransaction(txHex: string): Promise<string> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tx: txHex })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Transaction submission failed: ${errorData.message || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.txId;
    } catch (error) {
      console.error('Error submitting ERGO transaction:', error);
      throw error;
    }
  }

  /**
   * Execute batch airdrop (build + submit)
   */
  async executeBatchAirdrop(
    fromAddress: string,
    recipients: ErgoAirdropRecipient[]
  ): Promise<ErgoBatchAirdropResult> {
    try {
      // Build transaction
      const { txHex, estimatedFee } = await this.buildBatchAirdropTx(fromAddress, recipients);
      
      // Submit transaction
      const transactionId = await this.submitTransaction(txHex);
      
      const totalAmount = recipients.reduce((sum, recipient) => sum + recipient.amount, 0);
      
      return {
        success: true,
        transactionId,
        recipients: recipients.length,
        totalAmount,
        fee: estimatedFee
      };
    } catch (error) {
      console.error('Error executing ERGO batch airdrop:', error);
      return {
        success: false,
        recipients: recipients.length,
        totalAmount: recipients.reduce((sum, recipient) => sum + recipient.amount, 0),
        fee: this.DEFAULT_FEE / 1000000000,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(txId: string): Promise<ErgoTransaction | null> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/transactions/${txId}`);
      const data = await response.json();
      
      return {
        id: data.id,
        inputs: data.inputs.map((input: any) => ({
          boxId: input.boxId,
          value: input.value
        })),
        outputs: data.outputs.map((output: any) => ({
          address: output.address,
          value: output.value,
          assets: output.assets
        })),
        fee: data.fee,
        timestamp: data.timestamp
      };
    } catch (error) {
      console.error('Error fetching ERGO transaction:', error);
      return null;
    }
  }

  /**
   * Get network info
   */
  async getNetworkInfo(): Promise<{
    height: number;
    difficulty: number;
    supply: number;
  }> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/info`);
      const data = await response.json();
      
      return {
        height: data.fullHeight,
        difficulty: data.difficulty,
        supply: data.supply
      };
    } catch (error) {
      console.error('Error fetching ERGO network info:', error);
      return {
        height: 0,
        difficulty: 0,
        supply: 0
      };
    }
  }

  /**
   * Check if ERGO API is available
   */
  async isApiAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/info`);
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get optimal batch size for ERGO
   */
  getOptimalBatchSize(): number {
    // ERGO can handle 2000+ outputs per transaction
    return 2000;
  }

  /**
   * Get latest ERGO block (for EUTXO stream visualization)
   */
  async getLatestBlock(): Promise<{ id: string; height: number; timestamp: number; size?: number; txsCount?: number }> {
    try {
      const res = await fetch(`${this.API_ENDPOINTS[0]}/blocks?limit=1`);
      const data = await res.json();
      const b = (Array.isArray(data.items) ? data.items[0] : data[0]) || data;
      return {
        id: b.id || b.blockId || '',
        height: b.height || b.header?.height || 0,
        timestamp: (b.timestamp || b.header?.timestamp || 0) / 1000,
        size: b.size || b.blockSize,
        txsCount: b.txsCount || b.transactionsCount
      };
    } catch (error) {
      console.error('Error fetching ERGO latest block:', error);
      return { id: '', height: 0, timestamp: 0 };
    }
  }

  /**
   * Get recent ERGO blocks (size and tx count only) for moving-average estimation
   */
  async getRecentBlocks(limit: number = 7): Promise<Array<{ size?: number; txsCount?: number }>> {
    try {
      const safeLimit = Math.max(1, Math.min(20, limit));
      const res = await fetch(`${this.API_ENDPOINTS[0]}/blocks?limit=${safeLimit}`);
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : []);
      return items.map((b: any) => ({
        size: b.size || b.blockSize,
        txsCount: b.txsCount || b.transactionsCount
      }));
    } catch (error) {
      console.error('Error fetching ERGO recent blocks:', error);
      return [];
    }
  }

  /**
   * Adaptive batch cap using a 7-block moving average with safety margin and token awareness
   */
  async getAdaptiveBatchSize(options?: {
    avgTokensPerRecipient?: number;
    safetyMargin?: number;
    maxHardCap?: number;
    minFloor?: number;
  }): Promise<number> {
    const {
      avgTokensPerRecipient = 0,
      safetyMargin = 0.25,
      maxHardCap = 5000,
      minFloor = 1500
    } = options || {};

    try {
      const blocks = await this.getRecentBlocks(7);
      if (!blocks.length) return 2000;

      const avgSize = Math.max(
        600000,
        Math.floor(blocks.reduce((s, b) => s + (b.size || 0), 0) / blocks.length) || 600000
      );
      const avgTxs = Math.max(
        80,
        Math.floor(blocks.reduce((s, b) => s + (b.txsCount || 0), 0) / blocks.length) || 80
      );

      const usableBlockBytes = Math.max(10000, Math.floor(avgSize * (1 - safetyMargin)));
      const bytesPerTx = Math.max(2000, Math.floor(usableBlockBytes / avgTxs));

      const baseOutputBytes = 200;
      const tokenOverheadPerOutput = 60 * avgTokensPerRecipient;
      const avgOutputBytes = baseOutputBytes + tokenOverheadPerOutput;

      const outputsPerTx = Math.max(500, Math.floor(bytesPerTx / avgOutputBytes));
      const dynamicCap = Math.max(minFloor, Math.min(maxHardCap, outputsPerTx));

      // Extra conservative ceiling when no tokens are included
      const safeCap = avgTokensPerRecipient === 0 ? Math.min(dynamicCap, 3000) : dynamicCap;
      return safeCap;
    } catch (error) {
      console.error('Error computing adaptive ERGO batch size:', error);
      return 2000;
    }
  }

  /**
   * Calculate estimated fee for batch size
   */
  calculateEstimatedFee(recipientCount: number): number {
    // ERGO fees are very low and don't scale much with output count
    return this.DEFAULT_FEE / 1000000000; // Convert to ERG
  }

  /**
   * Select UTxOs to cover the required amount
   */
  private selectUtxos(utxos: ErgoUtxo[], requiredAmount: number): ErgoUtxo[] | null {
    // Sort UTxOs by value (largest first)
    const sortedUtxos = utxos.sort((a, b) => b.value - a.value);
    
    let totalValue = 0;
    const selectedUtxos: ErgoUtxo[] = [];
    
    for (const utxo of sortedUtxos) {
      selectedUtxos.push(utxo);
      totalValue += utxo.value;
      
      if (totalValue >= requiredAmount) {
        return selectedUtxos;
      }
    }
    
    return null; // Insufficient funds
  }

  /**
   * Convert transaction to hex (simplified implementation)
   */
  private transactionToHex(tx: any): string {
    // This is a simplified implementation
    // In production, you'd use proper ERGO transaction serialization
    const txString = JSON.stringify(tx);
    return Buffer.from(txString).toString('hex');
  }

  /**
   * Validate ERGO address format
   */
  isValidErgoAddress(address: string): boolean {
    // ERGO addresses start with '9' for mainnet
    return address.startsWith('9') && address.length >= 50;
  }

  /**
   * Get ERGO token info
   */
  async getTokenInfo(tokenId: string): Promise<{
    id: string;
    name: string;
    decimals: number;
    supply: number;
  } | null> {
    try {
      const response = await fetch(`${this.API_ENDPOINTS[0]}/tokens/${tokenId}`);
      const data = await response.json();
      
      return {
        id: data.id,
        name: data.name,
        decimals: data.decimals,
        supply: data.supply
      };
    } catch (error) {
      console.error('Error fetching ERGO token info:', error);
      return null;
    }
  }
}

export default ErgoBlockchainService.getInstance();


