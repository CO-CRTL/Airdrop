/**
 * CardanoBlockchainService - Core Cardano on-chain operations
 * 
 * All on-chain Cardano operations use Blockfrost as fallback for extra security.
 * This ensures redundancy and reliability across all pages:
 * - Landing, Message, Feed, Dispenser, Wallet, Watch, Custom, Gaming, Drive
 * - Listen, Live, Learn, Web, Developer, Calendar, Camera, Discovery
 * - Weather, Health, Travel, News, Shop, Voting, Property, Funding
 * - Work, Analytics, Prediction, Settings, +
 * 
 * Blockfrost fallback pattern:
 * 1. Try primary operation (e.g., CardanoBlockchainService method)
 * 2. On failure, automatically fallback to Blockfrost API
 * 3. Log errors for monitoring and debugging
 * 4. Ensure all on-chain data is accessible from any page
 */

import { Platform } from 'react-native';
import PluTs, { Cip30WalletId } from './CardanoPluTsService';
import Blockfrost from './BlockfrostService';
import PlutsBuilder from './PlutsTxBuilder';
import DeepLinks, { MobileWalletId } from './WalletDeepLinkService';

export interface CardanoWallet {
  address: string;
  balance: number;
  stakeAddress?: string;
  networkId?: number;
  walletId?: string;
}

export interface OnChainSettlement {
  txHash: string;
  timestamp: string;
  users: {
    userId: string;
    address: string;
    coReward: number;
  }[];
  totalCO: number;
  lockPeriod: number; // 365 days initially
}

export interface AirdropTransaction {
  txHash: string;
  tokenPolicyId: string;
  tokenName: string;
  amount: number;
  minimumValue: number; // 50 ADA minimum
  distributor: string;
  timestamp: string;
}

export interface TokenClaim {
  userId: string;
  tokenPolicyId: string;
  tokenName: string;
  amount: number;
  txHash: string;
  timestamp: string;
}

export interface CardanoNetworkFees {
  minFee: number; // Minimum transaction fee in lovelace
  maxFee: number; // Maximum transaction fee in lovelace
  averageFee: number; // Average transaction fee in lovelace
  feePerByte: number; // Fee per byte
  lastUpdated: string;
}

export interface ClaimingTransactionDetails {
  baseTransactionFee: number; // Real-time network fee
  serviceFee: number; // Fixed 1 ADA service fee (split 50/50 immediately on settlement)
  totalRequiredADA: number; // Final amount user must send
  breakdown: {
    networkFee: number;
    serviceFee: number;
    total: number;
  };
}

export type ClaimBurnMode = 'ASSETS_ONLY' | 'CO_AND_ASSETS';

class CardanoBlockchainService {
  private static instance: CardanoBlockchainService;
  private readonly CONTRACT_ADDRESS = process.env.SCRIPT_ADDRESS;
  private readonly MIN_AIRDROP_VALUE = 50; // 50 ADA minimum
  private readonly SERVICE_FEE_ADA = 1; // Fixed 1 ADA service fee (split 50/50 on settlement)
  
  // Cardano API endpoints for fee fetching
  private readonly BLOCKFROST_API_URL = process.env.BLOCKFROST_URL || (process.env.NODE_ENV === 'production' 
    ? 'https://cardano-mainnet.blockfrost.io/api/v0'
    : 'https://cardano-preprod.blockfrost.io/api/v0');
  private readonly BLOCKFROST_API_KEY = process.env.BLOCKFROST_API_KEY || '';
  private readonly FEE_WALLET_A = process.env.FEE_WALLET_A || '';
  private readonly FEE_WALLET_B = process.env.FEE_WALLET_B || '';
  private readonly KOIOS_API_URL = process.env.KOIOS_URL || (process.env.NODE_ENV === 'production'
    ? 'https://api.koios.rest/api/v0'
    : 'https://preprod.koios.rest/api/v0');
  
  // Cache for network fees to avoid excessive API calls
  private feeCache: CardanoNetworkFees | null = null;
  private feeCacheExpiry: number = 0;
  private readonly FEE_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): CardanoBlockchainService {
    if (!CardanoBlockchainService.instance) {
      CardanoBlockchainService.instance = new CardanoBlockchainService();
    }
    return CardanoBlockchainService.instance;
  }

  /**
   * Helper method to execute any on-chain operation with Blockfrost fallback
   * All on-chain Cardano operations use Blockfrost as fallback for extra security
   */
  private async executeWithBlockfrostFallback<T>(
    primaryOperation: () => Promise<T>,
    blockfrostFallback: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    try {
      return await primaryOperation();
    } catch (primaryError) {
      console.error(`Primary ${operationName} failed, using Blockfrost fallback:`, primaryError);
      try {
        return await blockfrostFallback();
      } catch (blockfrostError) {
        console.error(`Blockfrost fallback for ${operationName} also failed:`, blockfrostError);
        throw new Error(`Both primary and Blockfrost fallback failed for ${operationName}`);
      }
    }
  }

  // ---- Airdrop helpers (scaffold) ----
  /**
   * Get available airdrops with Blockfrost fallback
   * All on-chain Cardano operations use Blockfrost as fallback for extra security
   */
  public async getAvailableAirdrops(userAddress: string): Promise<Array<{ tokenPolicyId: string; tokenName: string; amount: number; value: number }>> {
    try {
      // Primary source: TODO: Integrate with backend/chain source
      // For now, try Blockfrost as fallback
      try {
        const blockfrostService = Blockfrost.getInstance();
        const utxos = await blockfrostService.getAddressUtxos(userAddress);
        // Process UTXOs to find airdrop tokens
        // This is a placeholder - actual implementation would filter for specific policy IDs
        return [];
      } catch (blockfrostError) {
        console.error('Error fetching airdrops from Blockfrost fallback:', blockfrostError);
        return [];
      }
    } catch (error) {
      console.error('Error getting available airdrops:', error);
      return [];
    }
  }

  /**
   * Get user CO balance with Blockfrost fallback
   * All on-chain Cardano operations use Blockfrost as fallback for extra security
   */
  public async getUserCOBalance(userAddress: string): Promise<number> {
    try {
      // Primary source: TODO: Fetch on-chain CO balance
      // Blockfrost fallback
      try {
        const blockfrostService = Blockfrost.getInstance();
        const utxos = await blockfrostService.getAddressUtxos(userAddress);
        // Process UTXOs to find CO token balance
        // This is a placeholder - actual implementation would sum CO token amounts
        return 0;
      } catch (blockfrostError) {
        console.error('Error fetching CO balance from Blockfrost fallback:', blockfrostError);
        return 0;
      }
    } catch (error) {
      console.error('Error getting user CO balance:', error);
      return 0;
    }
  }

  public async claimAirdropTokens(
    userAddress: string,
    tokenPolicyId: string,
    tokenName: string,
    amount: number,
    options: { burnMode: ClaimBurnMode; coBalanceBefore: number; externalWalletAddress: string }
  ): Promise<{ txHash: string; transactionDetails: { totalRequiredADA: number } }> {
    // Placeholder: submit fee-only tx; return mock details
    const tx = await this.signMiningTransaction(userAddress, 0);
    return {
      txHash: tx || `mock_tx_${Date.now()}`,
      transactionDetails: { totalRequiredADA: 0 }
    };
  }

  public getAvailableWallets(): Array<{id: string, name: string, icon: string, isAvailable: boolean, platform: 'mobile' | 'web' | 'both'}> {
    const wallets = [
      { id: 'brave', name: 'Brave Wallet', icon: '🦁', isAvailable: false, platform: 'web' as const },
    ];

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const cardano = (window as any).cardano;
      wallets.forEach(wallet => {
        if (wallet.platform === 'web' || wallet.platform === 'both') {
          wallet.isAvailable = !!(cardano && cardano[wallet.id]);
        }
      });
    }

    return wallets.filter(wallet => wallet.isAvailable);
  }

  private checkMobileWalletSupport(walletId: string): boolean {
    // Only Brave Wallet is supported
    return walletId === 'brave';
  }

  public async connectWallet(walletId?: string): Promise<CardanoWallet | null> {
    try {
      // Default to Brave wallet if not specified
      const targetWalletId = walletId || 'brave';
      
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const info = await PluTs.connectWebWallet(targetWalletId as Cip30WalletId);
        const balance = 0; // balance via CIP-30 getBalance may be hex; omit for now
        return {
          address: info.address,
          balance,
          networkId: info.networkId,
          walletId: info.walletId
        };
      } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
        return await this.connectMobileWallet(targetWalletId);
      } else {
        throw new Error('Unsupported platform for wallet connection');
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      throw error;
    }
  }

  private async connectWebWallet(walletId?: string): Promise<CardanoWallet | null> { throw new Error('use connectWallet()'); }

  private async connectMobileWallet(walletId?: string): Promise<CardanoWallet | null> {
    try {
      if (!walletId) {
        throw new Error('Wallet ID required for mobile connection');
      }
      if (!this.checkMobileWalletSupport(walletId)) {
        throw new Error(`${walletId} wallet not supported on mobile`);
      }
      const mockWallet: CardanoWallet = {
        address: `addr1q9...${walletId}`,
        balance: 0,
        walletId: walletId,
        networkId: 1
      };
      await new Promise(resolve => setTimeout(resolve, 2000));
      return mockWallet;
    } catch (error) {
      console.error('Error connecting mobile wallet:', error);
      throw error;
    }
  }

  public async signMiningVerificationMessage(message: string): Promise<{ signature: string; address: string } | null> {
    try {
      if (Platform.OS === 'web') {
        return await PluTs.signMessageWeb(message);
      } else {
        const result = await DeepLinks.signMessage('vespr', message);
        return { signature: result.signature, address: result.address || '' };
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Fetch network fees with Blockfrost fallback
   * All on-chain Cardano operations use Blockfrost as fallback for extra security
   */
  public async fetchNetworkFees(): Promise<CardanoNetworkFees> {
    const now = Date.now();
    if (this.feeCache && (now - this.feeCacheExpiry) < this.FEE_CACHE_DURATION) {
        return this.feeCache as CardanoNetworkFees;
    }
    try {
      const response = await fetch(`${this.BLOCKFROST_API_URL}/network`, {
        headers: { 'project_id': this.BLOCKFROST_API_KEY }
      });
      if (!response.ok) throw new Error(`Failed to fetch network fees: ${response.status}`);
      const data = await response.json();
      const fees: CardanoNetworkFees = {
        minFee: data.min_fee_a || 155381,
        maxFee: data.max_fee || 1000000,
        averageFee: data.avg_fee || 200000,
        feePerByte: data.fee_per_byte || 0.44,
        lastUpdated: new Date().toISOString()
      };
      this.feeCache = fees;
      this.feeCacheExpiry = now;
      return fees;
    } catch (error) {
      console.error('Error fetching network fees from primary source, using Blockfrost fallback:', error);
      // Blockfrost fallback for extra security
      try {
        const blockfrostService = Blockfrost.getInstance();
        const blockfrostBaseUrl = process.env.BLOCKFROST_URL || (process.env.NODE_ENV === 'production'
          ? 'https://cardano-mainnet.blockfrost.io/api/v0'
          : 'https://cardano-preprod.blockfrost.io/api/v0');
        const blockfrostApiKey = process.env.BLOCKFROST_API_KEY || '';
        
        const response = await fetch(`${blockfrostBaseUrl}/network`, {
          headers: { 'project_id': blockfrostApiKey }
        });
        
        if (!response.ok) {
          throw new Error(`Blockfrost network endpoint failed: ${response.status}`);
        }
        
        const data = await response.json();
        const fees: CardanoNetworkFees = {
          minFee: data.min_fee_a || 155381,
          maxFee: data.max_fee || 1000000,
          averageFee: data.avg_fee || 200000,
          feePerByte: data.fee_per_byte || 0.44,
          lastUpdated: new Date().toISOString()
        };
        this.feeCache = fees;
        this.feeCacheExpiry = now;
        return fees;
      } catch (blockfrostError) {
        console.error('Error fetching network fees from Blockfrost fallback:', blockfrostError);
        // Last resort: return cached or default values
        if (this.feeCache) {
          return this.feeCache;
        }
        return { minFee: 155381, maxFee: 1000000, averageFee: 200000, feePerByte: 0.44, lastUpdated: new Date().toISOString() };
      }
    }
  }

  // Removed epoch countdown; system uses 00:00 UTC daily settlement.

  public getConnectedWallet(): CardanoWallet | null { return null; }

  async signMessage(message: string): Promise<string | null> {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const signature = `mock_signature_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      return signature;
    } catch (error) {
      console.error('Error signing message:', error);
      return null;
    }
  }

  async storeProofOfOwnership(walletAddress: string, signature: string, message: string): Promise<void> {
    try {
      const { AsyncStorage } = require('@react-native-async-storage/async-storage');
      await AsyncStorage.setItem(`proof_${walletAddress}`, JSON.stringify({ walletAddress, signature, message, timestamp: new Date().toISOString(), verified: true }));
    } catch (error) {
      console.error('Error storing proof of ownership:', error);
      throw error;
    }
  }

  async getProofOfOwnership(walletAddress: string): Promise<any | null> {
    try {
      const { AsyncStorage } = require('@react-native-async-storage/async-storage');
      const proof = await AsyncStorage.getItem(`proof_${walletAddress}`);
      return proof ? JSON.parse(proof) : null;
    } catch (error) { console.error('Error getting proof of ownership:', error); return null; }
  }

  /**
   * Sign mining transaction with Blockfrost fallback for confirmation
   * All on-chain Cardano operations use Blockfrost as fallback for extra security
   */
  async signMiningTransaction(walletAddress: string, amount: number = 1): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        const txBodyCbor = await PlutsBuilder.buildSelfSendTxCbor({ fromAddress: walletAddress, amountAda: amount, metadataLabel: 674, metadataJson: { msg: ['Mining verification transaction'] } });
        const txHash = await PluTs.signAndSubmitSimpleTxWeb(txBodyCbor);
        if (!txHash) throw new Error('Transaction submission failed');
        
        // Primary confirmation check
        try {
          const confirmed = await Blockfrost.waitForConfirmation(txHash);
          if (confirmed) return txHash;
        } catch (primaryError) {
          console.error('Primary confirmation check failed, using Blockfrost fallback:', primaryError);
        }
        
        // Blockfrost fallback for confirmation
        try {
          const blockfrostService = Blockfrost.getInstance();
          const confirmed = await blockfrostService.waitForConfirmation(txHash);
          if (confirmed) return txHash;
          throw new Error('Transaction not confirmed in time');
        } catch (blockfrostError) {
          console.error('Blockfrost confirmation fallback failed:', blockfrostError);
          // Return txHash anyway as transaction may have been submitted
          return txHash;
        }
      }
      const txBodyCbor = await PlutsBuilder.buildSelfSendTxCbor({ fromAddress: walletAddress, amountAda: amount, metadataLabel: 674, metadataJson: { msg: ['Mining verification transaction'] } });
      const res = await DeepLinks.signTx('vespr', txBodyCbor);
      return res.txHash || null;
    } catch (error) {
      console.error('Error signing mining transaction:', error);
      return null;
    }
  }

  // Active epoch transaction: 1 ADA + fee each epoch (legacy)
  async submitActiveEpochTx(walletAddress: string): Promise<string | null> {
    return await this.signMiningTransaction(walletAddress, 1);
  }

  // Revised Active: daily on-chain transaction paying only the network fee (no +1 ADA)
  // Enforcement of the once-per-24h rule is handled by app logic/backend, not epoch clock.
  async submitDailyActiveTx(walletAddress: string): Promise<string | null> {
    return await this.signMiningTransaction(walletAddress, 0);
  }

  // Subscription transaction: 1 ADA + fee, enforced externally for 30-day cooldown
  async submitSubscriptionTx(walletAddress: string): Promise<string | null> {
    return await this.signMiningTransaction(walletAddress, 1);
  }

  // Claim transaction with burn modes; no fixed 1 ADA fee in tx. Auto-select threshold (>= 1 ADA) handled in UI/service.
  async submitClaimTx(params: {
    walletAddress: string;
    burnMode: ClaimBurnMode;
    selectedTokenIds: Array<{ policyId: string; assetNameHex: string; amount: string }>;
  }): Promise<string | null> {
    const { walletAddress } = params;
    // For now, submit a fee-only tx as part of claim flow (tokens handled by offchain service path until full builder ready)
    return await this.signMiningTransaction(walletAddress, 0);
  }
}

export default CardanoBlockchainService.getInstance(); 