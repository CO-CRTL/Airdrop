import { Platform } from 'react-native';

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
   * Get available Cardano wallets with enhanced support
   */
  public getAvailableWallets(): Array<{id: string, name: string, icon: string, isAvailable: boolean, platform: 'mobile' | 'web' | 'both'}> {
    const wallets = [
      // Web and Mobile Support (using Harmonic Labs)
      { id: 'vespr', name: 'Vespr', icon: '🟣', isAvailable: false, platform: 'both' as const },
      { id: 'tokeo', name: 'Tokeo', icon: '🟡', isAvailable: false, platform: 'both' as const },
      { id: 'eternl', name: 'Eternl', icon: '🔶', isAvailable: false, platform: 'both' as const },
      { id: 'yoroi', name: 'Yoroi', icon: '🟠', isAvailable: false, platform: 'both' as const },
      { id: 'begin', name: 'Begin', icon: '🟢', isAvailable: false, platform: 'both' as const },
      
      // Web Only (browser extensions)
      { id: 'lace', name: 'Lace', icon: '💎', isAvailable: false, platform: 'web' as const },
      { id: 'nami', name: 'Nami', icon: '🔷', isAvailable: false, platform: 'web' as const },
      { id: 'flint', name: 'Flint', icon: '🔥', isAvailable: false, platform: 'web' as const },
      { id: 'gero', name: 'Gero', icon: '🟡', isAvailable: false, platform: 'web' as const },
      { id: 'typhon', name: 'Typhon', icon: '🌪️', isAvailable: false, platform: 'web' as const },
      { id: 'nufi', name: 'NuFi', icon: '🔵', isAvailable: false, platform: 'web' as const },
    ];

    // Check availability based on platform
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const cardano = (window as any).cardano;
      if (cardano) {
        wallets.forEach(wallet => {
          if (wallet.platform === 'web' || wallet.platform === 'both') {
            // Check for browser extension availability
            wallet.isAvailable = !!cardano[wallet.id];
          }
        });
      }
    } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
      // For mobile platforms, check for Harmonic Labs support
      wallets.forEach(wallet => {
        if (wallet.platform === 'both') {
          // Check if wallet supports Harmonic Labs off-chain integration
          wallet.isAvailable = this.checkMobileWalletSupport(wallet.id);
        }
      });
    }

    return wallets.filter(wallet => wallet.isAvailable);
  }

  /**
   * Check if mobile wallet supports Harmonic Labs integration
   */
  private checkMobileWalletSupport(walletId: string): boolean {
    // In a real implementation, you would check for:
    // 1. Deep link support for the wallet
    // 2. Harmonic Labs integration availability
    // 3. Wallet app installation status
    
    const supportedMobileWallets = ['vespr', 'tokeo', 'eternl', 'yoroi', 'begin'];
    return supportedMobileWallets.includes(walletId);
  }

  /**
   * Connect to a specific Cardano wallet using Harmonic Labs
   */
  public async connectWallet(walletId?: string): Promise<CardanoWallet | null> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        return await this.connectWebWallet(walletId);
      } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
        return await this.connectMobileWallet(walletId);
      } else {
        throw new Error('Unsupported platform for wallet connection');
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      throw error;
    }
  }

  /**
   * Connect to web wallet (browser extension)
   */
  private async connectWebWallet(walletId?: string): Promise<CardanoWallet | null> {
      const cardano = (window as any).cardano;
      if (!cardano) {
        throw new Error('No Cardano wallet detected');
      }

      // If no specific wallet ID provided, try to connect to the first available one
      const availableWallets = this.getAvailableWallets();
      if (availableWallets.length === 0) {
        throw new Error('No Cardano wallets available');
      }

      const targetWalletId = walletId || availableWallets[0].id;
      const wallet = cardano[targetWalletId];
      
      if (!wallet) {
        throw new Error(`${targetWalletId} wallet not found`);
      }

      // Enable the wallet
      const api = await wallet.enable();
      
      // Get wallet info
            const addresses = await api.getUsedAddresses();
            const balance = await api.getBalance();
      const networkId = await api.getNetworkId();
      
      if (!addresses || addresses.length === 0) {
        throw new Error('No addresses found in wallet');
      }
            
            return {
              address: addresses[0],
        balance: parseInt(balance) / 1000000, // Convert from lovelace to ADA
        networkId: networkId,
        walletId: targetWalletId
      };
  }

  /**
   * Connect to mobile wallet using Harmonic Labs
   */
  private async connectMobileWallet(walletId?: string): Promise<CardanoWallet | null> {
    try {
      if (!walletId) {
        throw new Error('Wallet ID required for mobile connection');
      }

      // Check if wallet supports Harmonic Labs
      if (!this.checkMobileWalletSupport(walletId)) {
        throw new Error(`${walletId} wallet not supported on mobile`);
      }

      // For mobile, we would use Harmonic Labs to:
      // 1. Open the wallet app via deep link
      // 2. Request wallet connection
      // 3. Handle the response via callback or return URL
      
      // This is a simplified implementation
      // In a real app, you would integrate with Harmonic Labs SDK
      const mockWallet: CardanoWallet = {
        address: `addr1q9...${walletId}`, // Mock address
        balance: 0, // Would be fetched from wallet
        walletId: walletId,
        networkId: 1 // Mainnet
      };

      // Simulate connection delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      return mockWallet;
    } catch (error) {
      console.error('Error connecting mobile wallet:', error);
      throw error;
    }
  }

  /**
   * Sign a message with the connected Cardano wallet for mining verification
   */
  public async signMiningVerificationMessage(message: string): Promise<{ signature: string; address: string } | null> {
    try {
      if (Platform.OS === 'web') {
        // Web wallet signing
        if (typeof window !== 'undefined' && (window as any).cardano) {
          const cardano = (window as any).cardano;
          const availableWallets = this.getAvailableWallets();
          
          if (availableWallets.length === 0) {
            throw new Error('No wallets available for signing');
          }

          const wallet = cardano[availableWallets[0].id];
          if (!wallet) {
            throw new Error('Wallet not found');
          }

          const api = await wallet.enable();
            const addresses = await api.getUsedAddresses();
          
          if (!addresses || addresses.length === 0) {
            throw new Error('No addresses found in wallet');
          }
            
            // Sign the message
          const signature = await api.signData(addresses[0], message);
            
            return {
              signature: signature,
            address: addresses[0]
            };
        }
      } else {
        // Mobile wallet signing via Harmonic Labs
        // This would integrate with Harmonic Labs SDK for mobile signing
        throw new Error('Mobile wallet signing not yet implemented');
      }
    } catch (error) {
      console.error('Error signing message:', error);
      return null;
    }
  }

  /**
   * Get current network fees
   */
  public async fetchNetworkFees(): Promise<CardanoNetworkFees> {
    const now = Date.now();
    
    // Return cached fees if still valid
    if (this.feeCache && (now - this.feeCacheExpiry) < this.FEE_CACHE_DURATION) {
        return this.feeCache;
    }

    try {
      const response = await fetch(`${this.BLOCKFROST_API_URL}/network`, {
        headers: {
          'project_id': this.BLOCKFROST_API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch network fees: ${response.status}`);
      }

      const data = await response.json();
      
      const fees: CardanoNetworkFees = {
        minFee: data.min_fee_a || 155381,
        maxFee: data.max_fee || 1000000,
        averageFee: data.avg_fee || 200000,
        feePerByte: data.fee_per_byte || 0.44,
        lastUpdated: new Date().toISOString()
      };

      // Cache the fees
      this.feeCache = fees;
      this.feeCacheExpiry = now;

      return fees;
    } catch (error) {
      console.error('Error fetching network fees:', error);
      
      // Return default fees if API fails
      return {
        minFee: 155381,
        maxFee: 1000000,
        averageFee: 200000,
        feePerByte: 0.44,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Get epoch countdown information
   */
  public async getEpochCountdown(): Promise<{
    currentEpoch: number;
    nextEpochStartsAt: Date;
    timeRemaining: { days: number; hours: number; minutes: number; seconds: number };
  }> {
    try {
      const response = await fetch(`${this.BLOCKFROST_API_URL}/epochs/latest`, {
        headers: {
          'project_id': this.BLOCKFROST_API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch epoch data: ${response.status}`);
      }

      const data = await response.json();
      const currentEpoch = data.epoch;
      const nextEpochStartsAt = new Date(data.end_time * 1000);
      const now = new Date();
      const timeRemaining = nextEpochStartsAt.getTime() - now.getTime();

      const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
      const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);
      
      return {
        currentEpoch,
        nextEpochStartsAt,
        timeRemaining: { days, hours, minutes, seconds }
      };
    } catch (error) {
      console.error('Error fetching epoch countdown:', error);
      
      // Return mock data if API fails
      const now = new Date();
      const nextEpoch = new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000)); // 5 days from now
      
      return {
        currentEpoch: 450,
        nextEpochStartsAt: nextEpoch,
        timeRemaining: { days: 4, hours: 23, minutes: 59, seconds: 59 }
      };
    }
  }

  /**
   * Get connected wallet (if any)
   */
  public getConnectedWallet(): CardanoWallet | null {
    // In a real implementation, this would return the currently connected wallet
    // For now, return null as we don't persist wallet connections
    return null;
  }

  /**
   * Sign a message with the connected wallet
   */
  async signMessage(message: string): Promise<string | null> {
    try {
      // This would integrate with the actual wallet to sign the message
      // For now, we'll simulate the signing process
      console.log('Signing message:', message);
      
      // In a real implementation, this would:
      // 1. Get the connected wallet
      // 2. Use the wallet's signing capability
      // 3. Return the signature
      
      // Simulate signing delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate a mock signature
      const signature = `mock_signature_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return signature;
    } catch (error) {
      console.error('Error signing message:', error);
      return null;
    }
  }

  /**
   * Store proof of ownership
   */
  async storeProofOfOwnership(walletAddress: string, signature: string, message: string): Promise<void> {
    try {
      // This would store the proof in a database or blockchain
      // For now, we'll store it locally
      const proof = {
        walletAddress,
        signature,
        message,
        timestamp: new Date().toISOString(),
        verified: true
      };
      
      // Store in AsyncStorage for persistence
      const { AsyncStorage } = require('@react-native-async-storage/async-storage');
      await AsyncStorage.setItem(`proof_${walletAddress}`, JSON.stringify(proof));
      
      console.log('Proof of ownership stored:', proof);
    } catch (error) {
      console.error('Error storing proof of ownership:', error);
      throw error;
    }
  }

  /**
   * Get proof of ownership for a wallet
   */
  async getProofOfOwnership(walletAddress: string): Promise<any | null> {
    try {
      const { AsyncStorage } = require('@react-native-async-storage/async-storage');
      const proof = await AsyncStorage.getItem(`proof_${walletAddress}`);
      return proof ? JSON.parse(proof) : null;
    } catch (error) {
      console.error('Error getting proof of ownership:', error);
      return null;
    }
  }

  /**
   * Sign a transaction for mining (1 ADA + fee)
   */
  async signMiningTransaction(walletAddress: string, amount: number = 1): Promise<string | null> {
    try {
      // This would create and sign a real Cardano transaction
      // For now, we'll simulate the transaction process
      console.log('Signing mining transaction:', { walletAddress, amount });
      
      // In a real implementation, this would:
      // 1. Create a transaction with 1 ADA + network fee
      // 2. Sign it with the wallet
      // 3. Submit it to the Cardano network
      // 4. Return the transaction hash
      
      // Simulate transaction delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate a mock transaction hash
      const txHash = `mock_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return txHash;
    } catch (error) {
      console.error('Error signing mining transaction:', error);
      return null;
    }
  }
}

export default CardanoBlockchainService.getInstance(); 