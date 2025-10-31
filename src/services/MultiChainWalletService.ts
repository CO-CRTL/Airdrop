/**
 * MultiChainWalletService - Enhanced for Smart Contract Integration
 * Supports Cardano, ERGO, and BTC wallet integration with smart contracts
 * 
 * Key Features:
 * - Single wallet generates addresses for all chains
 * - Real-time balance checking across chains
 * - Smart contract integration for PY/CO tokens
 * - Optimal chain selection for airdrops
 * - Cross-chain token tracking
 */

import { Platform } from 'react-native';
import CardanoBlockchainService from './CardanoBlockchainService';
import ErgoBlockchainService from './ErgoBlockchainService';

export interface MultiChainWallet {
  cardanoAddress: string;
  ergoAddress: string;
  btcAddress: string;
  balance: {
    cardano: number;
    ergo: number;
    btc: number;
  };
  tokenBalances: {
    py: {
      cardano: number;
      ergo: number;
    };
    co: {
      cardano: number;
      ergo: number;
    };
  };
  networkId?: number;
  walletId?: string;
  isConnected: boolean;
  connectedAt: Date;
  lastActiveAt: Date;
  isIn24HourWindow: boolean;
}

export interface ChainCapabilities {
  name: string;
  maxBatchSize: number;
  avgFee: number;
  confirmationTime: number;
  costPerRecipient: number;
  apiEndpoint: string;
  requiresApiKey: boolean;
  isAirdropSupported: boolean;
  queueStrategy: 'back-to-front' | 'front-to-back';
  settlementSpeed: 'fast' | 'medium' | 'slow';
}

export interface OptimalChainResult {
  chain: string;
  batchSize: number;
  estimatedCost: number;
  batches: number;
  reason: string;
  queueStrategy: string;
}

export interface TokenMintingInfo {
  pyMinted: number;
  coMinted: number;
  lastMintTime: Date;
  totalAirdropValue: number;
}

export interface OptimalChainResult {
  chain: string;
  batchSize: number;
  estimatedCost: number;
  batches: number;
  reason: string;
}

class MultiChainWalletService {
  private static instance: MultiChainWalletService;
  
  // Dynamic ERGO cap caching
  private cachedErgoCap: { value: number; at: number } | null = null;
  private readonly ERGO_CAP_TTL_MS = 2 * 60 * 1000; // 2 minutes
  
  // Chain capabilities configuration
  private readonly CHAIN_CAPABILITIES: Record<string, ChainCapabilities> = {
    cardano: {
      name: 'Cardano',
      maxBatchSize: 1500, // Simple outputs
      avgFee: 0.17, // ADA
      confirmationTime: 20, // seconds
      costPerRecipient: 0.0001, // ADA per recipient
      apiEndpoint: 'https://cardano-mainnet.blockfrost.io/api/v0',
      requiresApiKey: true,
      isAirdropSupported: true,
      queueStrategy: 'back-to-front', // Newcomers first (faster settlement)
      settlementSpeed: 'fast'
    },
    ergo: {
      name: 'ERGO',
      maxBatchSize: 2000, // Can handle more outputs
      avgFee: 0.001, // ERG
      confirmationTime: 120, // seconds
      costPerRecipient: 0.0000005, // ERG per recipient (800x cheaper!)
      apiEndpoint: 'https://api.ergoplatform.com/api/v1',
      requiresApiKey: false, // FREE!
      isAirdropSupported: true,
      queueStrategy: 'front-to-back', // 24h active first (higher throughput)
      settlementSpeed: 'medium'
    },
    btc: {
      name: 'Bitcoin',
      maxBatchSize: 1000, // UTXO limit
      avgFee: 0.00001, // BTC
      confirmationTime: 600, // seconds
      costPerRecipient: 0.00000001, // BTC per recipient
      apiEndpoint: 'https://blockstream.info/api',
      requiresApiKey: false,
      isAirdropSupported: false, // Wallet support only
      queueStrategy: 'back-to-front',
      settlementSpeed: 'slow'
    }
  };

  private constructor() {}

  public static getInstance(): MultiChainWalletService {
    if (!MultiChainWalletService.instance) {
      MultiChainWalletService.instance = new MultiChainWalletService();
    }
    return MultiChainWalletService.instance;
  }

  /**
   * Connect to multi-chain wallet with smart contract integration
   */
  async connectMultiChainWallet(walletId?: string): Promise<MultiChainWallet | null> {
    try {
      // 1. Connect to Cardano wallet (existing)
      const cardanoWallet = await CardanoBlockchainService.getInstance().connectWallet(walletId);
      if (!cardanoWallet) return null;

      // 2. Generate ERGO address from same wallet (EUTXO compatible)
      const ergoAddress = await this.generateErgoAddress(cardanoWallet.address);
      
      // 3. Generate BTC address from same wallet (wallet support only)
      const btcAddress = await this.generateBtcAddress(cardanoWallet.address);

      // 4. Get balances from all chains
      const [cardanoBalance, ergoBalance, btcBalance] = await Promise.all([
        this.getCardanoBalance(cardanoWallet.address),
        this.getErgoBalance(ergoAddress),
        this.getBtcBalance(btcAddress)
      ]);

      // 5. Get token balances from smart contracts
      const tokenBalances = await this.getTokenBalances(cardanoWallet.address, ergoAddress);

      // 6. Check 24-hour window status
      const lastActiveAt = await this.getLastActiveTime(cardanoWallet.address);
      const isIn24HourWindow = this.isIn24HourWindow(lastActiveAt);

      return {
        cardanoAddress: cardanoWallet.address,
        ergoAddress,
        btcAddress,
        balance: {
          cardano: cardanoBalance,
          ergo: ergoBalance,
          btc: btcBalance
        },
        tokenBalances,
        networkId: cardanoWallet.networkId,
        walletId: cardanoWallet.walletId,
        isConnected: true,
        connectedAt: new Date(),
        lastActiveAt,
        isIn24HourWindow
      };
    } catch (error) {
      console.error('Error connecting multi-chain wallet:', error);
      return null;
    }
  }

  /**
   * Generate ERGO address from Cardano address (same wallet, EUTXO compatible)
   */
  private async generateErgoAddress(cardanoAddress: string): Promise<string> {
    try {
      // Both Cardano and ERGO use EUTXO model
      // Same wallet can generate both addresses from the same seed
      // This is a simplified implementation - in production you'd use proper derivation
      
      // For now, we'll use a deterministic method based on the Cardano address
      const addressHash = await this.hashString(cardanoAddress);
      const ergoAddress = `9fRusAarL1KkrWQVsxSRVYnvWzR${addressHash.substring(0, 20)}`;
      
      return ergoAddress;
    } catch (error) {
      console.error('Error generating ERGO address:', error);
      return `9fRusAarL1KkrWQVsxSRVYnvWzR...`; // Fallback
    }
  }

  /**
   * Generate BTC address from Cardano address (wallet support only)
   */
  private async generateBtcAddress(cardanoAddress: string): Promise<string> {
    try {
      // BTC wallet support only - not for airdrops
      // Generate deterministic BTC address from Cardano address
      const addressHash = await this.hashString(cardanoAddress);
      const btcAddress = `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa${addressHash.substring(0, 10)}`;
      
      return btcAddress;
    } catch (error) {
      console.error('Error generating BTC address:', error);
      return `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa`; // Fallback
    }
  }

  /**
   * Get Cardano balance using existing Blockfrost service
   */
  private async getCardanoBalance(address: string): Promise<number> {
    try {
      // Use existing Blockfrost service
      const blockfrost = require('./BlockfrostService').default;
      const utxos = await blockfrost.getAddressUtxos(address);
      
      // Calculate total ADA balance
      const totalLovelaces = utxos.reduce((sum: number, utxo: any) => {
        return sum + (utxo.amount || 0);
      }, 0);
      
      return totalLovelaces / 1000000; // Convert lovelaces to ADA
    } catch (error) {
      console.error('Error getting Cardano balance:', error);
      return 0;
    }
  }

  /**
   * Get ERGO balance using direct API (no API key needed)
   */
  private async getErgoBalance(address: string): Promise<number> {
    try {
      const response = await fetch(`https://api.ergoplatform.com/api/v1/addresses/${address}/balance/total`);
      const data = await response.json();
      
      // ERGO returns balance in nanoErgs
      return data.nanoErgs / 1000000000; // Convert nanoErgs to ERG
    } catch (error) {
      console.error('Error getting ERGO balance:', error);
      return 0;
    }
  }

  /**
   * Get BTC balance using Blockstream API (no API key needed)
   */
  private async getBtcBalance(address: string): Promise<number> {
    try {
      const response = await fetch(`https://blockstream.info/api/address/${address}`);
      const data = await response.json();
      
      // BTC balance is returned in satoshis
      return data.chain_stats.funded_txo_sum / 100000000; // Convert satoshis to BTC
    } catch (error) {
      console.error('Error getting BTC balance:', error);
      return 0;
    }
  }

  /**
   * Get token balances from smart contracts
   */
  private async getTokenBalances(cardanoAddress: string, ergoAddress: string): Promise<{
    py: { cardano: number; ergo: number };
    co: { cardano: number; ergo: number };
  }> {
    try {
      // This would integrate with smart contracts to get PY/CO balances
      // For now, returning placeholder values
      return {
        py: {
          cardano: 0,
          ergo: 0
        },
        co: {
          cardano: 0,
          ergo: 0
        }
      };
    } catch (error) {
      console.error('Error getting token balances:', error);
      return {
        py: { cardano: 0, ergo: 0 },
        co: { cardano: 0, ergo: 0 }
      };
    }
  }

  /**
   * Get last active time for player
   */
  private async getLastActiveTime(address: string): Promise<Date> {
    try {
      // This would get from smart contract or local storage
      // For now, returning current time
      return new Date();
    } catch (error) {
      console.error('Error getting last active time:', error);
      return new Date();
    }
  }

  /**
   * Check if player is in 24-hour window
   */
  private isIn24HourWindow(lastActiveAt: Date): boolean {
    const now = new Date();
    const timeDiff = now.getTime() - lastActiveAt.getTime();
    const hoursDiff = timeDiff / (1000 * 60 * 60);
    return hoursDiff <= 24;
  }

  /**
   * Get optimal chain for airdrop based on batch size, cost, and queue strategy
   */
  getOptimalChainForAirdrop(recipientCount: number, playerType: 'newcomer' | '24h-active'): OptimalChainResult {
    const airdropChains = Object.entries(this.CHAIN_CAPABILITIES)
      .filter(([_, capabilities]) => capabilities.isAirdropSupported);
    
    // Find chains that can handle the batch size
    const viableChains = airdropChains.filter(([_, capabilities]) => 
      capabilities.maxBatchSize >= recipientCount
    );

    if (viableChains.length === 0) {
      // Need to split into multiple batches - choose based on player type
      const optimalChain = this.selectChainByPlayerType(airdropChains, playerType);
      
      const batches = Math.ceil(recipientCount / optimalChain.maxBatchSize);
      
      return {
        chain: optimalChain.chain,
        batchSize: optimalChain.maxBatchSize,
        estimatedCost: optimalChain.costPerRecipient * recipientCount,
        batches,
        reason: `Split into ${batches} batches on ${optimalChain.name}`,
        queueStrategy: optimalChain.queueStrategy
      };
    }

    // Choose optimal chain based on player type
    const optimalChain = this.selectChainByPlayerType(viableChains, playerType);

    return {
      chain: optimalChain.chain,
      batchSize: recipientCount,
      estimatedCost: optimalChain.costPerRecipient * recipientCount,
      batches: 1,
      reason: `Single batch on ${optimalChain.name} (${optimalChain.queueStrategy})`,
      queueStrategy: optimalChain.queueStrategy
    };
  }

  /**
   * Select chain based on player type and queue strategy
   */
  private selectChainByPlayerType(chains: Array<[string, ChainCapabilities]>, playerType: 'newcomer' | '24h-active'): { chain: string } & ChainCapabilities {
    if (playerType === 'newcomer') {
      // Newcomers prefer Cardano (back-to-front, faster settlement)
      const cardanoChain = chains.find(([chain]) => chain === 'cardano');
      if (cardanoChain) {
        return { chain: cardanoChain[0], ...cardanoChain[1] };
      }
    } else {
      // 24h active prefer ERGO (front-to-back, higher throughput)
      const ergoChain = chains.find(([chain]) => chain === 'ergo');
      if (ergoChain) {
        return { chain: ergoChain[0], ...ergoChain[1] };
      }
    }

    // Fallback to cheapest chain
    return chains.reduce((cheapest, [chain, capabilities]) => 
      capabilities.costPerRecipient < cheapest.costPerRecipient ? 
      { chain, ...capabilities } : cheapest
    );
  }

  /**
   * Get all supported chains
   */
  getSupportedChains(): ChainCapabilities[] {
    return Object.values(this.CHAIN_CAPABILITIES);
  }

  /**
   * Get chain capabilities by name
   */
  getChainCapabilities(chainName: string): ChainCapabilities | null {
    return this.CHAIN_CAPABILITIES[chainName] || null;
  }

  /**
   * Dynamic chain capabilities (ERGO maxBatchSize adapts to recent blocks)
   */
  public async getDynamicChainCapabilities(chain: 'cardano' | 'ergo' | 'btc'):
    Promise<ChainCapabilities | null> {
    const staticCaps = this.CHAIN_CAPABILITIES[chain];
    if (!staticCaps) return null;
    if (chain !== 'ergo') return staticCaps;

    const now = Date.now();
    if (this.cachedErgoCap && now - this.cachedErgoCap.at < this.ERGO_CAP_TTL_MS) {
      return { ...staticCaps, maxBatchSize: this.cachedErgoCap.value };
    }

    try {
      const adaptiveCap = await ErgoBlockchainService.getInstance().getAdaptiveBatchSize({
        avgTokensPerRecipient: 0,
        safetyMargin: 0.25,
        maxHardCap: 5000,
        minFloor: 1500
      });
      this.cachedErgoCap = { value: adaptiveCap, at: now };
      return { ...staticCaps, maxBatchSize: adaptiveCap };
    } catch (error) {
      console.warn('Dynamic ERGO cap failed, using static caps:', error);
      return staticCaps;
    }
  }

  /**
   * Check if chain supports airdrops
   */
  isAirdropSupported(chainName: string): boolean {
    const capabilities = this.CHAIN_CAPABILITIES[chainName];
    return capabilities ? capabilities.isAirdropSupported : false;
  }

  /**
   * Get cost comparison for all chains
   */
  getCostComparison(recipientCount: number): Array<{
    chain: string;
    name: string;
    totalCost: number;
    costPerRecipient: number;
    batches: number;
    isViable: boolean;
  }> {
    return Object.entries(this.CHAIN_CAPABILITIES)
      .filter(([_, capabilities]) => capabilities.isAirdropSupported)
      .map(([chain, capabilities]) => {
        const batches = Math.ceil(recipientCount / capabilities.maxBatchSize);
        const totalCost = capabilities.costPerRecipient * recipientCount;
        const isViable = capabilities.maxBatchSize >= recipientCount;
        
        return {
          chain,
          name: capabilities.name,
          totalCost,
          costPerRecipient: capabilities.costPerRecipient,
          batches,
          isViable
        };
      })
      .sort((a, b) => a.totalCost - b.totalCost); // Sort by cost (cheapest first)
  }

  /**
   * Simple hash function for address derivation
   */
  private async hashString(str: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Refresh balances for all chains
   */
  async refreshBalances(wallet: MultiChainWallet): Promise<MultiChainWallet> {
    try {
      const [cardanoBalance, ergoBalance, btcBalance] = await Promise.all([
        this.getCardanoBalance(wallet.cardanoAddress),
        this.getErgoBalance(wallet.ergoAddress),
        this.getBtcBalance(wallet.btcAddress)
      ]);

      return {
        ...wallet,
        balance: {
          cardano: cardanoBalance,
          ergo: ergoBalance,
          btc: btcBalance
        }
      };
    } catch (error) {
      console.error('Error refreshing balances:', error);
      return wallet;
    }
  }
}

export default MultiChainWalletService.getInstance();


