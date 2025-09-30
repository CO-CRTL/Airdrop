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
  serviceFee: number; // Fixed 1 ADA service fee
  randomSecurityValue: number; // Random 0.1-0.2 ADA for security
  totalRequiredADA: number; // Final amount user must send
  breakdown: {
    networkFee: number;
    serviceFee: number;
    securityValue: number;
    total: number;
  };
}

class CardanoBlockchainService {
  private static instance: CardanoBlockchainService;
  private readonly CONTRACT_ADDRESS = process.env.SCRIPT_ADDRESS
  private readonly MIN_AIRDROP_VALUE = 50; // 50 ADA minimum
  private readonly SERVICE_FEE_ADA = 1; // Fixed 1 ADA service fee
  private readonly SECURITY_FEE_MIN = 0.1; // Minimum random security value
  private readonly SECURITY_FEE_MAX = 0.2; // Maximum random security value
  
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
   * Get available Cardano wallets
   */
  public getAvailableWallets(): Array<{id: string, name: string, icon: string, isAvailable: boolean, platform: 'mobile' | 'web' | 'both'}> {
    const wallets = [
      { id: 'vespr', name: 'Vespr', icon: '🟣', isAvailable: false, platform: 'mobile' as const },
      { id: 'begin', name: 'Begin', icon: '🟢', isAvailable: false, platform: 'mobile' as const },
      { id: 'eternl', name: 'Eternl', icon: '🔶', isAvailable: false, platform: 'both' as const },
      { id: 'lace', name: 'Lace', icon: '💎', isAvailable: false, platform: 'web' as const },
      { id: 'nami', name: 'Nami', icon: '🔷', isAvailable: false, platform: 'web' as const },
      { id: 'flint', name: 'Flint', icon: '🔥', isAvailable: false, platform: 'web' as const },
      { id: 'gero', name: 'Gero', icon: '🟡', isAvailable: false, platform: 'web' as const },
      { id: 'typhon', name: 'Typhon', icon: '🌪️', isAvailable: false, platform: 'web' as const },
      { id: 'yoroi', name: 'Yoroi', icon: '🟠', isAvailable: false, platform: 'web' as const },
      { id: 'nufi', name: 'NuFi', icon: '🔵', isAvailable: false, platform: 'web' as const },
    ];

    // Check availability based on platform
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const cardano = (window as any).cardano;
      if (cardano) {
        wallets.forEach(wallet => {
          if (wallet.platform === 'web' || wallet.platform === 'both') {
            wallet.isAvailable = !!cardano[wallet.id];
          }
        });
      }
    } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
      // For mobile platforms, assume mobile-compatible wallets are available
      wallets.forEach(wallet => {
        if (wallet.platform === 'mobile' || wallet.platform === 'both') {
          wallet.isAvailable = true; // In a real app, you'd check for deep link support
        }
      });
    }

    return wallets.filter(wallet => wallet.isAvailable);
  }

  /**
   * Connect to a specific Cardano wallet
   */
  public async connectWallet(walletId?: string): Promise<CardanoWallet | null> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined') {
        throw new Error('Wallet connection only available on web');
      }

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
    } catch (error) {
      console.error('Error connecting wallet:', error);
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
          const nami = (window as any).cardano.nami;
          if (nami) {
            const api = await nami.enable();
            const addresses = await api.getUsedAddresses();
            const address = addresses[0];
            
            // Sign the message
            const signature = await api.signData(address, message);
            
            return {
              signature: signature,
              address: address
            };
          }
        }
        throw new Error('No Cardano wallet found for signing');
      } else {
        // Mobile doesn't support wallet signing for mining verification
        // AdMob will be used instead
        throw new Error('Wallet signing not supported on mobile - use AdMob verification');
      }
    } catch (error) {
      console.error('Error signing mining verification message:', error);
      return null;
    }
  }

  /**
   * Submit daily settlement to on-chain smart contract
   * This is called by Lambda at 02:00 UTC
   */
  public async submitSettlement(settlementData: OnChainSettlement): Promise<string | null> {
    try {
      console.log('Submitting settlement to Cardano blockchain:', settlementData);
      
      // In a real implementation, this would:
      // 1. Build transaction with Aiken smart contract
      // 2. Mint CO tokens to Future Dispenser wallet
      // 3. Update user balances on-chain
      // 4. Apply 365-day lock period for new tokens
      
      // Mock transaction hash for development
      const mockTxHash = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      console.log('Settlement submitted with tx hash:', mockTxHash);
      return mockTxHash;
    } catch (error) {
      console.error('Error submitting settlement:', error);
      return null;
    }
  }

  /**
   * Check if CO tokens are still locked (365-day period)
   */
  public async areTokensLocked(contractStartDate: Date): Promise<boolean> {
    const now = new Date();
    const daysSinceStart = Math.floor((now.getTime() - contractStartDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceStart < 365;
  }

  /**
   * Get user's on-chain CO balance
   */
  public async getUserCOBalance(address: string): Promise<number> {
    try {
      // Query blockchain for user's CO token balance
      // This would integrate with Cardano APIs (Blockfrost, etc.)
      
      console.log('Querying CO balance for address:', address);
      
      // Mock balance for development
      return Math.floor(Math.random() * 1000);
    } catch (error) {
      console.error('Error querying CO balance:', error);
      return 0;
    }
  }

  /**
   * Submit airdrop transaction (minimum 50 ADA value)
   */
  public async submitAirdrop(airdrop: Omit<AirdropTransaction, 'txHash' | 'timestamp'> & { windowId?: string }): Promise<string | null> {
    try {
      if (airdrop.minimumValue < this.MIN_AIRDROP_VALUE) {
        throw new Error(`Airdrop value must be at least ${this.MIN_AIRDROP_VALUE} ADA`);
      }

      console.log('Submitting airdrop transaction:', airdrop);
      
      // In a real implementation, this would:
      // 1. Validate token policy and amount
      // 2. Check minimum ADA value
      // 3. Transfer tokens to Future Dispenser wallet
      // 4. Record airdrop for distribution calculation
      
      const mockTxHash = `airdrop-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      console.log('Airdrop submitted with tx hash:', mockTxHash);
      return mockTxHash;
    } catch (error) {
      console.error('Error submitting airdrop:', error);
      return null;
    }
  }

  /**
   * Calculate user's share of airdropped tokens based on CO balance
   */
  public async calculateAirdropShare(
    userCOBalance: number,
    totalCOSupply: number,
    airdropAmount: number,
    onlineUsersInWindow: number
  ): Promise<number> {
    try {
      // Only distribute if 7 or more users were online in the window
      if (onlineUsersInWindow < 7) {
        return 0;
      }

      // Calculate user's percentage of total CO supply
      const userShare = userCOBalance / totalCOSupply;
      
      // Calculate their share of the airdrop
      const userAirdropAmount = airdropAmount * userShare;
      
      return userAirdropAmount;
    } catch (error) {
      console.error('Error calculating airdrop share:', error);
      return 0;
    }
  }

  /**
   * Claim airdropped tokens to user's wallet with real-time fee calculation
   */
  public async claimAirdropTokens(
    userAddress: string,
    tokenPolicyId: string,
    tokenName: string,
    amount: number,
    options?: {
      burnMode?: 'ASSETS_ONLY' | 'CO_AND_ASSETS';
      coBalanceBefore?: number;
      userSentAmount?: number;
      externalWalletAddress?: string; // External wallet to receive tokens
    }
  ): Promise<{ txHash: string | null; transactionDetails: ClaimingTransactionDetails; validation?: any }> {
    try {
      console.log('Claiming airdrop tokens:', {
        userAddress,
        tokenPolicyId,
        tokenName,
        amount
      });

      // Calculate real-time transaction details
      const transactionDetails = await this.calculateClaimingTransactionDetails();
      
      // Validate user-sent amount if provided
      let validation = null;
      const userSentAmount = options?.userSentAmount;
      if (userSentAmount !== undefined) {
        validation = await this.validateClaimingTransaction(
          userSentAmount,
          transactionDetails.totalRequiredADA
        );
        
        if (!validation.isValid) {
          throw new Error(`Transaction validation failed: ${validation.message}`);
        }
      }

      // In a real implementation, this would:
      // 1. Build transaction to transfer tokens from Dispenser to external wallet
      // 2. Add fee on top (doesn't reduce any window minimums)
      // 3. Burn 50% of user's CO
      // 4. If CO_AND_ASSETS: withdraw remaining 50% CO → end state 0
      // 5. Update claim records
      // 6. Split the fixed 1 ADA claim fee 50/50 between two wallets
      // 7. Send tokens to externalWalletAddress instead of userAddress

      const mockTxHash = `claim-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      console.log('Airdrop tokens claimed with tx hash:', mockTxHash);
      console.log('Transaction details:', transactionDetails);
      console.log('Tokens sent to external wallet:', options?.externalWalletAddress || userAddress);

      // Simulate burn/withdraw flows
      const burnMode = options?.burnMode || 'ASSETS_ONLY';
      const coBefore = options?.coBalanceBefore ?? 0;
      const coBurn = coBefore * 0.5;
      const coAfter = burnMode === 'ASSETS_ONLY' ? coBefore - coBurn : 0;
      console.log(`Burn mode: ${burnMode}. CO before=${coBefore}, burned=${coBurn}, after=${coAfter}`);

      // Simulate fee split (1 ADA total → 0.5 ADA to each wallet)
      const feeSplit = this.SERVICE_FEE_ADA / 2;
      if (this.FEE_WALLET_A && this.FEE_WALLET_B) {
        console.log(`Service fee split: ${feeSplit} ADA -> ${this.FEE_WALLET_A}, ${feeSplit} ADA -> ${this.FEE_WALLET_B}`);
      } else {
        console.warn('Fee split wallets not configured (FEE_WALLET_A / FEE_WALLET_B). Skipping split simulation.');
      }
      
      return {
        txHash: mockTxHash,
        transactionDetails,
        validation
      };
    } catch (error) {
      console.error('Error claiming airdrop tokens:', error);
      return {
        txHash: null,
        transactionDetails: await this.calculateClaimingTransactionDetails(),
        validation: null
      };
    }
  }

  /**
   * Get available airdrops for a user
   */
  public async getAvailableAirdrops(userAddress: string): Promise<any[]> {
    try {
      // Query blockchain for available airdrops for this user
      console.log('Querying available airdrops for:', userAddress);
      
      // Mock airdrop data
      return [
        {
          tokenPolicyId: 'policy1234567890abcdef',
          tokenName: 'SampleToken',
          amount: 100,
          value: 75, // ADA value
          distributor: 'addr1...',
          timestamp: new Date().toISOString()
        }
      ];
    } catch (error) {
      console.error('Error querying available airdrops:', error);
      return [];
    }
  }

  /**
   * Fetch real-time Cardano network fees from multiple sources
   */
  public async fetchNetworkFees(): Promise<CardanoNetworkFees> {
    try {
      // Check cache first
      if (this.feeCache && Date.now() < this.feeCacheExpiry) {
        console.log('Using cached network fees');
        return this.feeCache;
      }

      console.log('Fetching real-time network fees...');
      
      // Try multiple API sources for redundancy
      const feePromises = [
        this.fetchFeesFromBlockfrost(),
        this.fetchFeesFromKoios()
      ];

      const results = await Promise.allSettled(feePromises);
      const successfulResults = results
        .filter((result): result is PromiseFulfilledResult<CardanoNetworkFees> => 
          result.status === 'fulfilled')
        .map(result => result.value);

      if (successfulResults.length === 0) {
        throw new Error('All fee API sources failed');
      }

      // Use the first successful result or average if multiple
      const networkFees = successfulResults.length === 1 
        ? successfulResults[0]
        : this.averageNetworkFees(successfulResults);

      // Cache the result
      this.feeCache = networkFees;
      this.feeCacheExpiry = Date.now() + this.FEE_CACHE_DURATION;

      console.log('Network fees fetched successfully:', networkFees);
      return networkFees;
    } catch (error) {
      console.error('Error fetching network fees:', error);
      
      // Fallback to estimated fees if all APIs fail
      const fallbackFees: CardanoNetworkFees = {
        minFee: 0.17 * 1000000, // 0.17 ADA in lovelace
        maxFee: 0.5 * 1000000,  // 0.5 ADA in lovelace
        averageFee: 0.3 * 1000000, // 0.3 ADA in lovelace
        feePerByte: 44, // 44 lovelace per byte
        lastUpdated: new Date().toISOString()
      };
      
      console.log('Using fallback network fees:', fallbackFees);
      return fallbackFees;
    }
  }

  /**
   * Get current Cardano epoch number from Blockfrost
   */
  public async getCurrentEpoch(): Promise<number> {
    if (!this.BLOCKFROST_API_KEY) {
      console.warn('Blockfrost API key not configured, using estimated epoch');
      // Fallback: estimate epoch based on mainnet start time
      // Mainnet epoch 208 started on 2020-07-29, each epoch is ~5 days
      const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
      const now = Date.now();
      const msPerEpoch = 5 * 24 * 60 * 60 * 1000; // 5 days in ms
      return Math.floor((now - mainnetEpoch208Start) / msPerEpoch) + 208;
    }

    try {
      const response = await fetch(`${this.BLOCKFROST_API_URL}/epochs/latest`, {
        headers: {
          'project_id': this.BLOCKFROST_API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`Blockfrost API error: ${response.status}`);
      }

      const data = await response.json();
      return data.epoch;
    } catch (error) {
      console.error('Error fetching current epoch from Blockfrost:', error);
      // Fallback calculation
      const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
      const now = Date.now();
      const msPerEpoch = 5 * 24 * 60 * 60 * 1000;
      return Math.floor((now - mainnetEpoch208Start) / msPerEpoch) + 208;
    }
  }

  /**
   * Get epoch countdown information
   * Returns time remaining until next epoch
   */
  public async getEpochCountdown(): Promise<{
    currentEpoch: number;
    timeRemaining: {
      days: number;
      hours: number;
      minutes: number;
      seconds: number;
    };
    progress: number; // 0-100 percentage through current epoch
    nextEpochStartsAt: Date;
  }> {
    if (!this.BLOCKFROST_API_KEY) {
      // Fallback calculation
      const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
      const now = Date.now();
      const msPerEpoch = 5 * 24 * 60 * 60 * 1000; // 5 days
      
      const currentEpoch = Math.floor((now - mainnetEpoch208Start) / msPerEpoch) + 208;
      const currentEpochStart = mainnetEpoch208Start + ((currentEpoch - 208) * msPerEpoch);
      const nextEpochStart = currentEpochStart + msPerEpoch;
      const remaining = nextEpochStart - now;
      
      return {
        currentEpoch,
        timeRemaining: {
          days: Math.floor(remaining / (24 * 60 * 60 * 1000)),
          hours: Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)),
          minutes: Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000)),
          seconds: Math.floor((remaining % (60 * 1000)) / 1000)
        },
        progress: ((now - currentEpochStart) / msPerEpoch) * 100,
        nextEpochStartsAt: new Date(nextEpochStart)
      };
    }

    try {
      const response = await fetch(`${this.BLOCKFROST_API_URL}/epochs/latest`, {
        headers: {
          'project_id': this.BLOCKFROST_API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`Blockfrost API error: ${response.status}`);
      }

      const data = await response.json();
      const now = Date.now();
      const endTime = data.end_time * 1000; // Convert Unix timestamp to ms
      const startTime = data.start_time * 1000;
      const remaining = endTime - now;
      const epochDuration = endTime - startTime;
      
      return {
        currentEpoch: data.epoch,
        timeRemaining: {
          days: Math.floor(remaining / (24 * 60 * 60 * 1000)),
          hours: Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)),
          minutes: Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000)),
          seconds: Math.floor((remaining % (60 * 1000)) / 1000)
        },
        progress: ((now - startTime) / epochDuration) * 100,
        nextEpochStartsAt: new Date(endTime)
      };
    } catch (error) {
      console.error('Error fetching epoch countdown:', error);
      // Fallback
      const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
      const now = Date.now();
      const msPerEpoch = 5 * 24 * 60 * 60 * 1000;
      
      const currentEpoch = Math.floor((now - mainnetEpoch208Start) / msPerEpoch) + 208;
      const currentEpochStart = mainnetEpoch208Start + ((currentEpoch - 208) * msPerEpoch);
      const nextEpochStart = currentEpochStart + msPerEpoch;
      const remaining = nextEpochStart - now;
      
      return {
        currentEpoch,
        timeRemaining: {
          days: Math.floor(remaining / (24 * 60 * 60 * 1000)),
          hours: Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)),
          minutes: Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000)),
          seconds: Math.floor((remaining % (60 * 1000)) / 1000)
        },
        progress: ((now - currentEpochStart) / msPerEpoch) * 100,
        nextEpochStartsAt: new Date(nextEpochStart)
      };
    }
  }

  /**
   * Fetch fees from Blockfrost API
   */
  private async fetchFeesFromBlockfrost(): Promise<CardanoNetworkFees> {
    if (!this.BLOCKFROST_API_KEY) {
      throw new Error('Blockfrost API key not configured');
    }

    const response = await fetch(`${this.BLOCKFROST_API_URL}/epochs/latest/parameters`, {
      headers: {
        'project_id': this.BLOCKFROST_API_KEY
      }
    });

    if (!response.ok) {
      throw new Error(`Blockfrost API error: ${response.status}`);
    }

    const data = await response.json();
    
    return {
      minFee: data.min_fee_a * data.min_fee_b, // min_fee_a * min_fee_b
      maxFee: data.min_fee_a * 1000, // Estimate max fee
      averageFee: data.min_fee_a * 200, // Estimate average fee
      feePerByte: data.min_fee_a,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Fetch fees from Koios API
   */
  private async fetchFeesFromKoios(): Promise<CardanoNetworkFees> {
    const response = await fetch(`${this.KOIOS_API_URL}/epoch_params`);
    
    if (!response.ok) {
      throw new Error(`Koios API error: ${response.status}`);
    }

    const data = await response.json();
    const latestEpoch = data[0];
    
    return {
      minFee: latestEpoch.min_fee_a * latestEpoch.min_fee_b,
      maxFee: latestEpoch.min_fee_a * 1000,
      averageFee: latestEpoch.min_fee_a * 200,
      feePerByte: latestEpoch.min_fee_a,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Average multiple network fee results
   */
  private averageNetworkFees(fees: CardanoNetworkFees[]): CardanoNetworkFees {
    return {
      minFee: Math.round(fees.reduce((sum, fee) => sum + fee.minFee, 0) / fees.length),
      maxFee: Math.round(fees.reduce((sum, fee) => sum + fee.maxFee, 0) / fees.length),
      averageFee: Math.round(fees.reduce((sum, fee) => sum + fee.averageFee, 0) / fees.length),
      feePerByte: Math.round(fees.reduce((sum, fee) => sum + fee.feePerByte, 0) / fees.length),
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Calculate claiming transaction details with real-time fees and security layer
   */
  public async calculateClaimingTransactionDetails(
    estimatedTransactionSize: number = 200 // Estimated transaction size in bytes
  ): Promise<ClaimingTransactionDetails> {
    try {
      // Fetch real-time network fees
      const networkFees = await this.fetchNetworkFees();
      
      // Calculate base transaction fee based on estimated size
      const baseTransactionFee = Math.max(
        networkFees.minFee,
        estimatedTransactionSize * networkFees.feePerByte
      );
      
      // Convert to ADA (divide by 1,000,000 lovelace)
      const baseTransactionFeeADA = baseTransactionFee / 1000000;
      
      // Generate random security value between 0.1-0.2 ADA
      const randomSecurityValue = this.SECURITY_FEE_MIN + 
        Math.random() * (this.SECURITY_FEE_MAX - this.SECURITY_FEE_MIN);
      
      // Calculate total required ADA
      const totalRequiredADA = baseTransactionFeeADA + this.SERVICE_FEE_ADA + randomSecurityValue;
      
      const details: ClaimingTransactionDetails = {
        baseTransactionFee: baseTransactionFeeADA,
        serviceFee: this.SERVICE_FEE_ADA,
        randomSecurityValue: randomSecurityValue,
        totalRequiredADA: Math.round(totalRequiredADA * 1000000) / 1000000, // Round to 6 decimal places
        breakdown: {
          networkFee: baseTransactionFeeADA,
          serviceFee: this.SERVICE_FEE_ADA,
          securityValue: randomSecurityValue,
          total: totalRequiredADA
        }
      };
      
      console.log('Claiming transaction details calculated:', details);
      return details;
    } catch (error) {
      console.error('Error calculating claiming transaction details:', error);
      
      // Fallback to estimated values
      const fallbackDetails: ClaimingTransactionDetails = {
        baseTransactionFee: 0.3, // Estimated 0.3 ADA
        serviceFee: this.SERVICE_FEE_ADA,
        randomSecurityValue: this.SECURITY_FEE_MIN + Math.random() * (this.SECURITY_FEE_MAX - this.SECURITY_FEE_MIN),
        totalRequiredADA: 0,
        breakdown: {
          networkFee: 0.3,
          serviceFee: this.SERVICE_FEE_ADA,
          securityValue: 0,
          total: 0
        }
      };
      
      fallbackDetails.randomSecurityValue = this.SECURITY_FEE_MIN + 
        Math.random() * (this.SECURITY_FEE_MAX - this.SECURITY_FEE_MIN);
      fallbackDetails.totalRequiredADA = fallbackDetails.baseTransactionFee + 
        fallbackDetails.serviceFee + fallbackDetails.randomSecurityValue;
      fallbackDetails.breakdown.total = fallbackDetails.totalRequiredADA;
      fallbackDetails.breakdown.securityValue = fallbackDetails.randomSecurityValue;
      
      console.log('Using fallback claiming transaction details:', fallbackDetails);
      return fallbackDetails;
    }
  }

  /**
   * Validate claiming transaction amount for security
   */
  public async validateClaimingTransaction(
    userSentAmount: number,
    expectedAmount: number,
    tolerance: number = 0.001 // 0.001 ADA tolerance
  ): Promise<{ isValid: boolean; difference: number; message: string }> {
    const difference = Math.abs(userSentAmount - expectedAmount);
    const isValid = difference <= tolerance;
    
    return {
      isValid,
      difference,
      message: isValid 
        ? 'Transaction amount matches expected value'
        : `Transaction amount mismatch. Expected: ${expectedAmount} ADA, Got: ${userSentAmount} ADA, Difference: ${difference} ADA`
    };
  }

  /**
   * Get contract information
   */
  public getContractInfo() {
    return {
      contractAddress: this.CONTRACT_ADDRESS,
      minimumAirdropValue: this.MIN_AIRDROP_VALUE,
      lockPeriodDays: 365,
      serviceFeeADA: this.SERVICE_FEE_ADA,
      securityFeeRange: {
        min: this.SECURITY_FEE_MIN,
        max: this.SECURITY_FEE_MAX
      }
    };
  }
}

export default CardanoBlockchainService.getInstance(); 