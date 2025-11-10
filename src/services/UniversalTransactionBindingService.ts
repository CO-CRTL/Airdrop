/**
 * Universal Transaction Binding Service
 * 
 * Every transaction type can have soul-bound OR expiry
 * Set in contract terms
 */

export type TransactionType = 'tip' | 'donation' | 'airdrop' | 'gift' | 'reward' | 'payment' | 'mint' | 'trophy' | 'certificate';
export type BindingType = 'soul_bound' | 'expiring' | 'standard';

export interface TransactionBinding {
  transactionId: string;
  transactionType: TransactionType;
  // Every transaction type can have soul-bound OR expiry
  binding: BindingType;
  soulBound?: boolean;
  expiresAt?: Date;
  // Set in contract
  contractTerms: {
    allowsSoulBound: boolean;
    allowsExpiry: boolean;
    allowsUnFrack: boolean; // Expired assets can mint new ones
  };
  fromWallet: string;
  toWallet: string;
  amount?: number;
  assetId?: string;
  timestamp: string;
  transactionHash: string;
}

export interface BindingOptions {
  // Soul-bound OR expiry toggle
  binding: BindingType;
  soulBound?: boolean;
  expiresAt?: Date;
  // Contract terms check
  contractTerms: {
    allowsSoulBound: boolean;
    allowsExpiry: boolean;
    allowsUnFrack: boolean;
  };
}

export default class UniversalTransactionBindingService {
  private static instance: UniversalTransactionBindingService;
  private bindings: Map<string, TransactionBinding> = new Map();

  private constructor() {}

  public static getInstance(): UniversalTransactionBindingService {
    if (!UniversalTransactionBindingService.instance) {
      UniversalTransactionBindingService.instance = new UniversalTransactionBindingService();
    }
    return UniversalTransactionBindingService.instance;
  }

  /**
   * Apply binding to transaction
   * Every transaction type can have soul-bound OR expiry
   */
  async applyBinding(params: {
    transactionType: TransactionType;
    binding: BindingType;
    soulBound?: boolean;
    expiresAt?: Date;
    fromWallet: string;
    toWallet: string;
    amount?: number;
    assetId?: string;
    transactionHash: string;
    contractTerms: BindingOptions['contractTerms'];
  }): Promise<TransactionBinding> {
    // Validate binding options
    if (params.binding === 'soul_bound' && !params.contractTerms.allowsSoulBound) {
      throw new Error('Contract does not allow soul-bound binding');
    }

    if (params.binding === 'expiring' && !params.contractTerms.allowsExpiry) {
      throw new Error('Contract does not allow expiry binding');
    }

    if (params.binding === 'soul_bound' && params.binding === 'expiring') {
      throw new Error('Cannot have both soul-bound and expiry');
    }

    const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const binding: TransactionBinding = {
      transactionId,
      transactionType: params.transactionType,
      binding: params.binding,
      soulBound: params.binding === 'soul_bound' ? true : params.soulBound,
      expiresAt: params.binding === 'expiring' ? params.expiresAt : undefined,
      contractTerms: params.contractTerms,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      amount: params.amount,
      assetId: params.assetId,
      timestamp: new Date().toISOString(),
      transactionHash: params.transactionHash,
    };

    this.bindings.set(transactionId, binding);
    return binding;
  }

  /**
   * Check if transaction is bound
   */
  isBound(transactionId: string): boolean {
    const binding = this.bindings.get(transactionId);
    if (!binding) return false;
    
    if (binding.binding === 'soul_bound') {
      return binding.soulBound === true;
    }
    
    if (binding.binding === 'expiring') {
      return binding.expiresAt ? new Date(binding.expiresAt) > new Date() : false;
    }
    
    return false;
  }

  /**
   * Check if transaction is expired
   */
  isExpired(transactionId: string): boolean {
    const binding = this.bindings.get(transactionId);
    if (!binding || !binding.expiresAt) return false;
    return new Date(binding.expiresAt) < new Date();
  }

  /**
   * Get binding options for transaction type
   */
  getBindingOptions(transactionType: TransactionType, contractTerms: BindingOptions['contractTerms']): BindingOptions {
    return {
      binding: 'standard',
      contractTerms,
    };
  }

  /**
   * Get binding by transaction ID
   */
  getBinding(transactionId: string): TransactionBinding | undefined {
    return this.bindings.get(transactionId);
  }

  /**
   * Get all bindings for a wallet
   */
  getBindingsByWallet(walletAddress: string): TransactionBinding[] {
    return Array.from(this.bindings.values()).filter(
      b => b.fromWallet === walletAddress || b.toWallet === walletAddress
    );
  }
}

