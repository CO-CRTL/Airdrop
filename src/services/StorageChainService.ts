/**
 * Storage Chain Service
 * 
 * Features:
 * - Support creating storage solutions as chains yourself
 * - Currently support multiple storage solutions but can support creating these as a chain
 */

export interface StorageChain {
  id: string;
  name: string;
  description?: string;
  creatorWallet: string;
  chainType: 'storage' | 'hybrid' | 'custom';
  storageProviders: string[]; // e.g., ['ipfs', 'arweave', 'filecoin']
  consensus: 'proof_of_storage' | 'proof_of_replication' | 'custom';
  blockTime?: number; // seconds
  tokenSymbol?: string;
  totalSupply?: number;
  createdAt: string;
  isActive: boolean;
  nodes: StorageNode[];
  totalStorage?: number; // bytes
  usedStorage?: number; // bytes
}

export interface StorageNode {
  id: string;
  nodeAddress: string;
  storageCapacity: number; // bytes
  usedStorage: number; // bytes
  status: 'active' | 'inactive' | 'syncing';
  joinedAt: string;
  lastSeen: string;
  rewardsEarned: number;
}

export interface StorageTransaction {
  id: string;
  chainId: string;
  type: 'store' | 'retrieve' | 'delete' | 'transfer';
  fromAddress?: string;
  toAddress?: string;
  fileHash: string;
  fileSize: number;
  metadata?: any;
  timestamp: string;
  blockNumber?: number;
  transactionHash: string;
}

export interface CreateChainParams {
  name: string;
  description?: string;
  creatorWallet: string;
  chainType: StorageChain['chainType'];
  storageProviders: string[];
  consensus: StorageChain['consensus'];
  blockTime?: number;
  tokenSymbol?: string;
  totalSupply?: number;
}

class StorageChainService {
  private static instance: StorageChainService;
  private chains: Map<string, StorageChain> = new Map();
  private transactions: Map<string, StorageTransaction[]> = new Map();

  private constructor() {}

  public static getInstance(): StorageChainService {
    if (!StorageChainService.instance) {
      StorageChainService.instance = new StorageChainService();
    }
    return StorageChainService.instance;
  }

  /**
   * Create a new storage chain
   */
  async createChain(params: CreateChainParams): Promise<{
    success: boolean;
    chain?: StorageChain;
    error?: string;
  }> {
    try {
      const chainId = `chain_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const chain: StorageChain = {
        id: chainId,
        name: params.name,
        description: params.description,
        creatorWallet: params.creatorWallet,
        chainType: params.chainType,
        storageProviders: params.storageProviders,
        consensus: params.consensus,
        blockTime: params.blockTime || 60, // Default 1 minute
        tokenSymbol: params.tokenSymbol,
        totalSupply: params.totalSupply,
        createdAt: new Date().toISOString(),
        isActive: true,
        nodes: [],
        totalStorage: 0,
        usedStorage: 0,
      };

      this.chains.set(chainId, chain);

      return { success: true, chain };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create chain',
      };
    }
  }

  /**
   * Join a storage chain as a node
   */
  async joinChain(params: {
    chainId: string;
    nodeAddress: string;
    storageCapacity: number;
  }): Promise<{ success: boolean; nodeId?: string; error?: string }> {
    try {
      const chain = this.chains.get(params.chainId);
      if (!chain) {
        return { success: false, error: 'Chain not found' };
      }

      if (!chain.isActive) {
        return { success: false, error: 'Chain is not active' };
      }

      // Check if node already exists
      const existingNode = chain.nodes.find(n => n.nodeAddress === params.nodeAddress);
      if (existingNode) {
        return { success: false, error: 'Node already joined' };
      }

      const nodeId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const node: StorageNode = {
        id: nodeId,
        nodeAddress: params.nodeAddress,
        storageCapacity: params.storageCapacity,
        usedStorage: 0,
        status: 'syncing',
        joinedAt: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        rewardsEarned: 0,
      };

      chain.nodes.push(node);
      chain.totalStorage = (chain.totalStorage || 0) + params.storageCapacity;
      this.chains.set(params.chainId, chain);

      // After syncing, mark as active
      setTimeout(() => {
        node.status = 'active';
        this.chains.set(params.chainId, chain);
      }, 5000);

      return { success: true, nodeId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join chain',
      };
    }
  }

  /**
   * Store data on the chain
   */
  async storeData(params: {
    chainId: string;
    fromAddress: string;
    fileHash: string;
    fileSize: number;
    metadata?: any;
  }): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      const chain = this.chains.get(params.chainId);
      if (!chain) {
        return { success: false, error: 'Chain not found' };
      }

      if (!chain.isActive) {
        return { success: false, error: 'Chain is not active' };
      }

      // Check available storage
      const availableStorage = (chain.totalStorage || 0) - (chain.usedStorage || 0);
      if (params.fileSize > availableStorage) {
        return { success: false, error: 'Insufficient storage capacity' };
      }

      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const transactionHash = `hash_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
      
      const transaction: StorageTransaction = {
        id: transactionId,
        chainId: params.chainId,
        type: 'store',
        fromAddress: params.fromAddress,
        fileHash: params.fileHash,
        fileSize: params.fileSize,
        metadata: params.metadata,
        timestamp: new Date().toISOString(),
        transactionHash,
      };

      const chainTransactions = this.transactions.get(params.chainId) || [];
      chainTransactions.push(transaction);
      this.transactions.set(params.chainId, chainTransactions);

      // Update chain storage
      chain.usedStorage = (chain.usedStorage || 0) + params.fileSize;
      this.chains.set(params.chainId, chain);

      return { success: true, transactionId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to store data',
      };
    }
  }

  /**
   * Retrieve data from the chain
   */
  async retrieveData(params: {
    chainId: string;
    fileHash: string;
    toAddress: string;
  }): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      const chain = this.chains.get(params.chainId);
      if (!chain) {
        return { success: false, error: 'Chain not found' };
      }

      // Check if file exists
      const chainTransactions = this.transactions.get(params.chainId) || [];
      const fileTransaction = chainTransactions.find(
        t => t.type === 'store' && t.fileHash === params.fileHash
      );

      if (!fileTransaction) {
        return { success: false, error: 'File not found' };
      }

      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const transactionHash = `hash_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
      
      const transaction: StorageTransaction = {
        id: transactionId,
        chainId: params.chainId,
        type: 'retrieve',
        toAddress: params.toAddress,
        fileHash: params.fileHash,
        fileSize: fileTransaction.fileSize,
        metadata: fileTransaction.metadata,
        timestamp: new Date().toISOString(),
        transactionHash,
      };

      chainTransactions.push(transaction);
      this.transactions.set(params.chainId, chainTransactions);

      return { success: true, transactionId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve data',
      };
    }
  }

  /**
   * Get chain by ID
   */
  getChain(chainId: string): StorageChain | undefined {
    return this.chains.get(chainId);
  }

  /**
   * Get chains created by a wallet
   */
  getChainsByCreator(wallet: string): StorageChain[] {
    return Array.from(this.chains.values()).filter(c => c.creatorWallet === wallet);
  }

  /**
   * Get all active chains
   */
  getActiveChains(): StorageChain[] {
    return Array.from(this.chains.values()).filter(c => c.isActive);
  }

  /**
   * Get transactions for a chain
   */
  getChainTransactions(chainId: string): StorageTransaction[] {
    return this.transactions.get(chainId) || [];
  }

  /**
   * Get node by address
   */
  getNode(chainId: string, nodeAddress: string): StorageNode | undefined {
    const chain = this.chains.get(chainId);
    if (!chain) {
      return undefined;
    }

    return chain.nodes.find(n => n.nodeAddress === nodeAddress);
  }
}

export default StorageChainService.getInstance();

