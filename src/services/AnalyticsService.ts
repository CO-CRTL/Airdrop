/**
 * Analytics Service
 * 
 * Aggregates analytics across all wallets, chains, and addresses
 * Provides:
 * - Total addresses
 * - Total value amount
 * - Number of token types
 * - Number of chains
 * - Individual address list
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import CoinGeckoService from './CoinGeckoService';
import AssetDiscoveryService from './AssetDiscoveryService';
import WalletProviderService from './WalletProviderService';
import SecureSeedService from './SecureSeedService';

export interface AddressInfo {
  address: string;
  chain: string;
  adaHandle?: string;
  balance: {
    native: string;
    tokens: Array<{
      symbol: string;
      name: string;
      amount: string;
      valueUSD?: number;
    }>;
    totalUSD?: number;
  };
  lastActivity?: string;
  isActive: boolean;
}

export interface AnalyticsData {
  totalAddresses: number;
  totalValueUSD: number;
  totalValueADA: number;
  totalValueERG: number;
  numberOfTokenTypes: number;
  numberOfChains: number;
  addresses: AddressInfo[];
  chainBreakdown: Record<string, {
    addresses: number;
    valueUSD: number;
    tokens: number;
  }>;
  tokenBreakdown: Record<string, {
    symbol: string;
    name: string;
    totalAmount: string;
    totalValueUSD: number;
    addresses: number;
  }>;
  lastUpdated: string;
}

export default class AnalyticsService {
  private static instance: AnalyticsService;
  private readonly STORAGE_KEY = 'analytics_cache';
  private readonly CACHE_DURATION = 60000; // 1 minute cache

  private coinGecko: CoinGeckoService;
  private assetDiscovery: AssetDiscoveryService;
  private walletProvider: WalletProviderService;
  private secureSeed: SecureSeedService;

  private constructor() {
    this.coinGecko = CoinGeckoService.getInstance();
    this.assetDiscovery = AssetDiscoveryService.getInstance();
    this.walletProvider = WalletProviderService.getInstance();
    this.secureSeed = SecureSeedService.getInstance();
  }

  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  /**
   * Get comprehensive analytics data
   */
  async getAnalytics(mnemonic?: string): Promise<AnalyticsData> {
    try {
      // Check cache
      const cached = await this.getCachedAnalytics();
      if (cached && Date.now() - new Date(cached.lastUpdated).getTime() < this.CACHE_DURATION) {
        return cached;
      }

      const addresses: AddressInfo[] = [];

      // Get addresses from connected wallets
      const connectedWallets = await this.walletProvider.getConnectedWallets();
      
      for (const wallet of connectedWallets) {
        // Add Cardano address
        if (wallet.addresses.cardano) {
          addresses.push(await this.getAddressInfo(wallet.addresses.cardano, 'cardano'));
        }
        
        // Add Ethereum address
        if (wallet.addresses.ethereum) {
          addresses.push(await this.getAddressInfo(wallet.addresses.ethereum, 'ethereum'));
        }
        
        // Add Solana address
        if (wallet.addresses.solana) {
          addresses.push(await this.getAddressInfo(wallet.addresses.solana, 'solana'));
        }
      }

      // Discover addresses from mnemonic if provided
      if (mnemonic) {
        const discovery = await this.assetDiscovery.discoverAllAssets(mnemonic);
        
        for (const chain of discovery.chains) {
          // Check if address already exists
          const existing = addresses.find(a => a.address === chain.address && a.chain === chain.chain);
          
          if (!existing) {
            addresses.push({
              address: chain.address,
              chain: chain.chain,
              balance: {
                native: chain.balance.native,
                tokens: chain.assets.map(asset => ({
                  symbol: asset.symbol,
                  name: asset.name,
                  amount: asset.amount,
                }))
              },
              isActive: true
            });
          } else {
            // Merge token data
            existing.balance.tokens = [
              ...existing.balance.tokens,
              ...chain.assets.map(asset => ({
                symbol: asset.symbol,
                name: asset.name,
                amount: asset.amount,
              }))
            ];
          }
        }
      }

      // Calculate USD values for all addresses
      const allTokenIds = new Set<string>();
      for (const addr of addresses) {
        for (const token of addr.balance.tokens) {
          // Map token symbols to CoinGecko IDs
          const tokenId = this.mapSymbolToCoinGeckoId(token.symbol, addr.chain);
          if (tokenId) {
            allTokenIds.add(tokenId);
          }
        }
      }

      // Get prices
      const prices = await this.coinGecko.getPrices(Array.from(allTokenIds));

      // Calculate values and update addresses
      let totalValueUSD = 0;
      let totalValueADA = 0;
      let totalValueERG = 0;
      const tokenBreakdown: Record<string, any> = {};
      const chainBreakdown: Record<string, any> = {};

      for (const addr of addresses) {
        let addressValueUSD = 0;

        // Calculate native token value
        const nativeTokenId = this.getNativeTokenId(addr.chain);
        if (nativeTokenId) {
          const nativePrice = prices[nativeTokenId]?.usd || 0;
          const nativeAmount = parseFloat(addr.balance.native || '0');
          addressValueUSD += nativeAmount * nativePrice;
        }

        // Calculate token values
        for (const token of addr.balance.tokens) {
          const tokenId = this.mapSymbolToCoinGeckoId(token.symbol, addr.chain);
          if (tokenId && prices[tokenId]) {
            const price = prices[tokenId].usd || 0;
            const amount = parseFloat(token.amount || '0');
            const valueUSD = amount * price;
            token.valueUSD = valueUSD;
            addressValueUSD += valueUSD;

            // Update token breakdown
            if (!tokenBreakdown[token.symbol]) {
              tokenBreakdown[token.symbol] = {
                symbol: token.symbol,
                name: token.name,
                totalAmount: '0',
                totalValueUSD: 0,
                addresses: 0
              };
            }
            tokenBreakdown[token.symbol].totalAmount = (
              parseFloat(tokenBreakdown[token.symbol].totalAmount) + amount
            ).toString();
            tokenBreakdown[token.symbol].totalValueUSD += valueUSD;
            tokenBreakdown[token.symbol].addresses += 1;
          }
        }

        addr.balance.totalUSD = addressValueUSD;
        totalValueUSD += addressValueUSD;

        // Update chain breakdown
        if (!chainBreakdown[addr.chain]) {
          chainBreakdown[addr.chain] = {
            addresses: 0,
            valueUSD: 0,
            tokens: 0
          };
        }
        chainBreakdown[addr.chain].addresses += 1;
        chainBreakdown[addr.chain].valueUSD += addressValueUSD;
        chainBreakdown[addr.chain].tokens += addr.balance.tokens.length;

        // Convert to ADA/ERG
        const adaPrice = prices['cardano']?.usd || 0;
        const ergPrice = prices['ergo']?.usd || 0;
        if (adaPrice > 0) totalValueADA += addressValueUSD / adaPrice;
        if (ergPrice > 0) totalValueERG += addressValueUSD / ergPrice;
      }

      // Get unique token types
      const uniqueTokens = new Set<string>();
      for (const addr of addresses) {
        for (const token of addr.balance.tokens) {
          uniqueTokens.add(`${token.symbol}-${addr.chain}`);
        }
      }

      // Get unique chains
      const uniqueChains = new Set<string>();
      for (const addr of addresses) {
        uniqueChains.add(addr.chain);
      }

      const analytics: AnalyticsData = {
        totalAddresses: addresses.length,
        totalValueUSD,
        totalValueADA,
        totalValueERG,
        numberOfTokenTypes: uniqueTokens.size,
        numberOfChains: uniqueChains.size,
        addresses,
        chainBreakdown,
        tokenBreakdown,
        lastUpdated: new Date().toISOString()
      };

      // Cache the result
      await this.cacheAnalytics(analytics);

      return analytics;
    } catch (error) {
      console.error('Error getting analytics:', error);
      throw error;
    }
  }

  /**
   * Get address information
   */
  private async getAddressInfo(address: string, chain: string): Promise<AddressInfo> {
    // This would query the blockchain for address info
    // Placeholder
    return {
      address,
      chain,
      balance: {
        native: '0',
        tokens: []
      },
      isActive: true
    };
  }

  /**
   * Map token symbol to CoinGecko ID
   */
  private mapSymbolToCoinGeckoId(symbol: string, chain: string): string | null {
    const mapping: Record<string, Record<string, string>> = {
      cardano: {
        'ADA': 'cardano',
        'ERG': 'ergo',
      },
      ethereum: {
        'ETH': 'ethereum',
        'USDC': 'usd-coin',
        'USDT': 'tether',
        'WBTC': 'wrapped-bitcoin',
      },
      bitcoin: {
        'BTC': 'bitcoin',
      },
      solana: {
        'SOL': 'solana',
        'USDC': 'usd-coin',
      },
    };

    return mapping[chain]?.[symbol.toUpperCase()] || null;
  }

  /**
   * Get native token ID for chain
   */
  private getNativeTokenId(chain: string): string | null {
    const mapping: Record<string, string> = {
      cardano: 'cardano',
      ethereum: 'ethereum',
      bitcoin: 'bitcoin',
      solana: 'solana',
      polygon: 'matic-network',
      bsc: 'binancecoin',
      avalanche: 'avalanche-2',
      arbitrum: 'ethereum',
      optimism: 'ethereum',
    };

    return mapping[chain] || null;
  }

  /**
   * Cache analytics data
   */
  private async cacheAnalytics(data: AnalyticsData): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error caching analytics:', error);
    }
  }

  /**
   * Get cached analytics data
   */
  private async getCachedAnalytics(): Promise<AnalyticsData | null> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      console.error('Error getting cached analytics:', error);
      return null;
    }
  }
}
