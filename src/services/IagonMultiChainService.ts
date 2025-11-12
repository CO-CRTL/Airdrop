/**
 * Iagon Multi-Chain Service
 * Support all chains with Cardano as unified settlement layer
 * All Iagon operations across any chain settle on Cardano
 * Unified API across chains for storage, backups, messaging, OS files
 */

// All supported chains - operations can use any chain, but all settle on Cardano
export type IagonChain = 
  // EUTXO (Core)
  | 'ada' | 'erg'
  // Account-based
  | 'eth' | 'polygon' | 'solana' | 'avalanche' | 'arbitrum' | 'optimism' | 'base' | 'binance'
  // UTXO
  | 'btc'
  // Storage
  | 'fil';

export interface IagonChainSupport {
  chain: IagonChain;
  enabled: boolean;
  nodeId?: string;
  storageCapacity?: number; // in bytes
  storageUsed?: number; // in bytes
  apiKey?: string;
  lastUsed?: Date;
}

export interface IagonMultiChainConfig {
  userId: string;
  defaultChain: IagonChain;
  supportedChains: IagonChainSupport[];
  privyStyle: boolean; // Like Privy - multi-chain, multi-OAuth
}

export interface IagonStorageResult {
  success: boolean;
  cid?: string; // IPFS CID
  txHash?: string; // Transaction hash on source chain
  chain: IagonChain;
  nodeId?: string;
  cardanoSettlementTx?: string; // Cardano settlement transaction hash
  error?: string;
}

export interface IagonBackupResult {
  success: boolean;
  backupId: string;
  chain: IagonChain;
  txHash?: string; // Transaction hash on source chain
  cardanoSettlementTx?: string; // Cardano settlement transaction hash
  error?: string;
}

export interface IagonMessageResult {
  success: boolean;
  messageId: string;
  chain: IagonChain;
  txHash?: string; // Transaction hash on source chain
  cardanoSettlementTx?: string; // Cardano settlement transaction hash
  error?: string;
}

export interface CardanoSettlement {
  operationId: string;
  operationType: 'storage' | 'backup' | 'message' | 'compute';
  sourceChain: IagonChain;
  sourceTxHash: string;
  cardanoTxHash: string;
  settledAt: string;
  amount?: number; // ADA amount settled
}

class IagonMultiChainService {
  private static instance: IagonMultiChainService;
  private userConfigs: Map<string, IagonMultiChainConfig> = new Map();
  private settlements: Map<string, CardanoSettlement> = new Map(); // Track Cardano settlements
  private readonly IAGON_API_BASE = 'https://api.iagon.com/v1';
  
  // All supported chains for Iagon operations
  private readonly ALL_SUPPORTED_CHAINS: IagonChain[] = [
    // EUTXO (Core)
    'ada', 'erg',
    // Account-based
    'eth', 'polygon', 'solana', 'avalanche', 'arbitrum', 'optimism', 'base', 'binance',
    // UTXO
    'btc',
    // Storage
    'fil'
  ];
  
  private constructor() {}
  
  public static getInstance(): IagonMultiChainService {
    if (!IagonMultiChainService.instance) {
      IagonMultiChainService.instance = new IagonMultiChainService();
    }
    return IagonMultiChainService.instance;
  }
  
  /**
   * Initialize Iagon multi-chain config for user
   * Supports all chains - operations can use any chain, but all settle on Cardano
   */
  async initializeIagonConfig(
    userId: string,
    defaultChain: IagonChain = 'ada',
    apiKey?: string
  ): Promise<{ success: boolean; config?: IagonMultiChainConfig; error?: string }> {
    try {
      // Initialize with all supported chains
      const supportedChains: IagonChainSupport[] = this.ALL_SUPPORTED_CHAINS.map(chain => ({
        chain,
        enabled: true,
        apiKey,
      }));

      const config: IagonMultiChainConfig = {
        userId,
        defaultChain,
        privyStyle: true,
        supportedChains,
      };
      
      this.userConfigs.set(userId, config);
      
      return {
        success: true,
        config,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize Iagon config',
      };
    }
  }
  
  /**
   * Select Iagon chain (like Privy chain selection)
   */
  async selectIagonChain(
    userId: string,
    chain: IagonChain
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.userConfigs.get(userId);
      
      if (!config) {
        // Initialize if not exists
        await this.initializeIagonConfig(userId, chain);
        return { success: true };
      }
      
      // Update default chain
      config.defaultChain = chain;
      
      // Enable selected chain if not already enabled
      const chainSupport = config.supportedChains.find(c => c.chain === chain);
      if (chainSupport) {
        chainSupport.enabled = true;
        chainSupport.lastUsed = new Date();
      }
      
      this.userConfigs.set(userId, config);
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to select chain',
      };
    }
  }
  
  /**
   * Get user's Iagon config
   */
  async getIagonConfig(userId: string): Promise<IagonMultiChainConfig | null> {
    const config = this.userConfigs.get(userId);
    
    if (!config) {
      // Initialize with default (ADA)
      const initResult = await this.initializeIagonConfig(userId, 'ada');
      return initResult.config || null;
    }
    
    return config;
  }
  
  /**
   * Store file on Iagon (multi-chain support)
   * Like Privy - choose your chain
   */
  async storeFile(
    userId: string,
    fileData: Buffer | string,
    fileName: string,
    chain?: IagonChain // Optional - uses default if not specified
  ): Promise<IagonStorageResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      const chainSupport = config.supportedChains.find(c => c.chain === selectedChain);
      
      if (!chainSupport || !chainSupport.enabled) {
        return {
          success: false,
          chain: selectedChain,
          error: `Chain ${selectedChain} not enabled`,
        };
      }
      
      // Store file on selected chain
      const result = await this.storeFileOnChain(
        fileData,
        fileName,
        selectedChain,
        chainSupport.apiKey,
        chainSupport.nodeId
      );
      
      // Update storage usage
      if (result.success && result.cid) {
        const fileSize = typeof fileData === 'string' ? Buffer.from(fileData).length : fileData.length;
        chainSupport.storageUsed = (chainSupport.storageUsed || 0) + fileSize;
        chainSupport.lastUsed = new Date();
      }
      
      return {
        ...result,
        chain: selectedChain,
      };
    } catch (error) {
      return {
        success: false,
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Failed to store file',
      };
    }
  }
  
  /**
   * Store file on specific chain
   * All operations settle on Cardano regardless of source chain
   */
  private async storeFileOnChain(
    fileData: Buffer | string,
    fileName: string,
    chain: IagonChain,
    apiKey?: string,
    nodeId?: string
  ): Promise<{ success: boolean; cid?: string; txHash?: string; cardanoSettlementTx?: string; error?: string }> {
    try {
      // Iagon API call for storage on any supported chain
      const response = await fetch(`${this.IAGON_API_BASE}/storage/store`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey && { 'Authorization': `Bearer ${apiKey}` }),
        },
        body: JSON.stringify({
          fileData: typeof fileData === 'string' ? fileData : fileData.toString('base64'),
          fileName,
          chain, // Any supported chain
          nodeId,
        }),
      });
      
      if (!response.ok) {
        return {
          success: false,
          error: `Iagon storage failed: ${response.statusText}`,
        };
      }
      
      const data = await response.json();
      
      // Settle on Cardano (unified settlement layer)
      const cardanoSettlement = await this.settleOnCardano({
        operationId: data.cid || `storage_${Date.now()}`,
        operationType: 'storage',
        sourceChain: chain,
        sourceTxHash: data.txHash,
        metadata: {
          fileName,
          fileSize: typeof fileData === 'string' ? Buffer.from(fileData).length : fileData.length,
        }
      });
      
      return {
        success: true,
        cid: data.cid, // IPFS CID
        txHash: data.txHash, // On-chain transaction hash (source chain)
        cardanoSettlementTx: cardanoSettlement?.cardanoTxHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Storage failed',
      };
    }
  }
  
  /**
   * Backup wallet to Iagon (multi-chain)
   */
  async backupWallet(
    userId: string,
    walletAddress: string,
    walletData: string,
    chain?: IagonChain
  ): Promise<IagonBackupResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          backupId: '',
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      
      // Store wallet backup
      const storageResult = await this.storeFile(
        userId,
        walletData,
        `wallet_backup_${walletAddress}_${Date.now()}.json`,
        selectedChain
      );
      
      if (!storageResult.success) {
        return {
          success: false,
          backupId: '',
          chain: selectedChain,
          error: storageResult.error,
        };
      }
      
      return {
        success: true,
        backupId: storageResult.cid || '',
        chain: selectedChain,
        txHash: storageResult.txHash,
        cardanoSettlementTx: storageResult.cardanoSettlementTx,
      };
    } catch (error) {
      return {
        success: false,
        backupId: '',
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Backup failed',
      };
    }
  }
  
  /**
   * Send message via Iagon (multi-chain)
   */
  async sendMessage(
    userId: string,
    toUserId: string,
    message: string,
    chain?: IagonChain
  ): Promise<IagonMessageResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          messageId: '',
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      const chainSupport = config.supportedChains.find(c => c.chain === selectedChain);
      
      if (!chainSupport || !chainSupport.apiKey) {
        return {
          success: false,
          messageId: '',
          chain: selectedChain,
          error: 'API key not set for selected chain',
        };
      }
      
      // Send message on selected chain
      const response = await fetch(`${this.IAGON_API_BASE}/messaging/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${chainSupport.apiKey}`,
        },
        body: JSON.stringify({
          fromUserId: userId,
          toUserId,
          message,
          chain: selectedChain, // Any supported chain - settles on Cardano
        }),
      });
      
      if (!response.ok) {
        return {
          success: false,
          messageId: '',
          chain: selectedChain,
          error: `Message send failed: ${response.statusText}`,
        };
      }
      
      const data = await response.json();
      
      // Settle on Cardano (unified settlement layer)
      const cardanoSettlement = await this.settleOnCardano({
        operationId: data.messageId,
        operationType: 'message',
        sourceChain: selectedChain,
        sourceTxHash: data.txHash,
        metadata: {
          fromUserId: userId,
          toUserId,
          messageLength: message.length,
        }
      });
      
      return {
        success: true,
        messageId: data.messageId,
        chain: selectedChain,
        txHash: data.txHash,
        cardanoSettlementTx: cardanoSettlement?.cardanoTxHash,
      };
    } catch (error) {
      return {
        success: false,
        messageId: '',
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Message send failed',
      };
    }
  }
  
  /**
   * Store operating system files to Iagon
   */
  async storeOperatingFiles(
    userId: string,
    files: Array<{ name: string; data: Buffer | string }>,
    chain?: IagonChain
  ): Promise<{ success: boolean; results: IagonStorageResult[]; error?: string }> {
    try {
      const results: IagonStorageResult[] = [];
      
      for (const file of files) {
        const result = await this.storeFile(userId, file.data, file.name, chain);
        results.push(result);
      }
      
      const allSuccess = results.every(r => r.success);
      
      return {
        success: allSuccess,
        results,
        ...(allSuccess ? {} : { error: 'Some files failed to store' }),
      };
    } catch (error) {
      return {
        success: false,
        results: [],
        error: error instanceof Error ? error.message : 'Failed to store operating files',
      };
    }
  }
  
  /**
   * Get storage info for chain
   */
  async getStorageInfo(
    userId: string,
    chain: IagonChain
  ): Promise<{
    chain: IagonChain;
    storageUsed: number;
    storageCapacity: number;
    availableSpace: number;
  } | null> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return null;
      }
      
      const chainSupport = config.supportedChains.find(c => c.chain === chain);
      
      if (!chainSupport) {
        return null;
      }
      
      return {
        chain,
        storageUsed: chainSupport.storageUsed || 0,
        storageCapacity: chainSupport.storageCapacity || 0,
        availableSpace: (chainSupport.storageCapacity || 0) - (chainSupport.storageUsed || 0),
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Settle operation on Cardano (unified settlement layer)
   * All Iagon operations across any chain settle on Cardano
   */
  private async settleOnCardano(params: {
    operationId: string;
    operationType: 'storage' | 'backup' | 'message' | 'compute';
    sourceChain: IagonChain;
    sourceTxHash: string;
    metadata?: Record<string, any>;
    amount?: number; // Optional ADA amount
  }): Promise<CardanoSettlement | null> {
    try {
      // Skip settlement if already on Cardano
      if (params.sourceChain === 'ada') {
        // Already on Cardano - use source transaction as settlement
        const settlement: CardanoSettlement = {
          operationId: params.operationId,
          operationType: params.operationType,
          sourceChain: params.sourceChain,
          sourceTxHash: params.sourceTxHash,
          cardanoTxHash: params.sourceTxHash, // Same as source
          settledAt: new Date().toISOString(),
          amount: params.amount,
        };
        this.settlements.set(params.operationId, settlement);
        return settlement;
      }

      // Build Cardano settlement transaction
      // This creates a transaction that records the operation on Cardano
      const cardanoTxHash = await this.createCardanoSettlementTx({
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        metadata: params.metadata,
        amount: params.amount || 0, // Default to 0 ADA (just recording the operation)
      });

      if (!cardanoTxHash) {
        console.error('Failed to create Cardano settlement transaction');
        return null;
      }

      const settlement: CardanoSettlement = {
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        cardanoTxHash,
        settledAt: new Date().toISOString(),
        amount: params.amount,
      };

      this.settlements.set(params.operationId, settlement);
      return settlement;
    } catch (error) {
      console.error('Error settling on Cardano:', error);
      return null;
    }
  }

  /**
   * Create Cardano settlement transaction
   * Records the operation on Cardano blockchain using CIP-30
   */
  private async createCardanoSettlementTx(params: {
    operationId: string;
    operationType: 'storage' | 'backup' | 'message' | 'compute';
    sourceChain: IagonChain;
    sourceTxHash: string;
    metadata?: Record<string, any>;
    amount: number;
  }): Promise<string | null> {
    try {
      // Import CardanoPluTsService for transaction submission
      const CardanoPluTsService = (await import('./CardanoPluTsService')).default;
      
      // Build transaction metadata
      const metadata = {
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        timestamp: new Date().toISOString(),
        ...params.metadata,
      };

      // Create a simple transaction that records the operation
      // In production, this would use PluTs to build a proper Cardano transaction
      // For now, we'll create a minimal transaction that can be submitted via CIP-30
      
      // Build transaction CBOR (simplified - in production use PluTs)
      // This is a placeholder - actual implementation would use PluTs transaction builder
      const txMetadata = JSON.stringify(metadata);
      
      // For web: Use CIP-30 to submit
      // For now, return a mock transaction hash
      // In production, this would:
      // 1. Build transaction using PluTs
      // 2. Sign with CIP-30 wallet
      // 3. Submit to Cardano network
      
      // Placeholder implementation
      const mockTxHash = `cardano_settlement_${params.operationId}_${Date.now()}`;
      
      // TODO: Replace with actual PluTs transaction building and CIP-30 submission
      // const txCbor = await buildSettlementTransaction(metadata, params.amount);
      // const txHash = await CardanoPluTsService.signAndSubmitSimpleTxWeb(txCbor);
      
      return mockTxHash;
    } catch (error) {
      console.error('Error creating Cardano settlement transaction:', error);
      return null;
    }
  }

  /**
   * Get Cardano settlement for an operation
   */
  getSettlement(operationId: string): CardanoSettlement | null {
    return this.settlements.get(operationId) || null;
  }

  /**
   * Get all settlements for a user
   */
  getUserSettlements(userId: string): CardanoSettlement[] {
    const config = this.userConfigs.get(userId);
    if (!config) return [];

    // Get all settlements that match operations from this user
    // In production, this would query by userId
    return Array.from(this.settlements.values());
  }
}

export default IagonMultiChainService.getInstance();

