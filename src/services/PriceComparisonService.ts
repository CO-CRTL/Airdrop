/**
 * Price Comparison Service
 * Provides 3-tier price comparison: Cheap, Cheaper, Cheapest
 * Integrates with OAuth accounts and on-chain options
 */

import OAuthService from './OAuthService';
import ComprehensiveSwapService from './ComprehensiveSwapService';
import EdinburghDecentralisationIndexService, { EDIScore } from './EdinburghDecentralisationIndexService';

export interface PriceTier {
  tier: 'cheap' | 'cheaper' | 'cheapest';
  provider: string;
  providerName: string;
  price: number;
  fees: number;
  totalCost: number;
  currency: string;
  isOAuthConnected: boolean;
  isOnChain: boolean;
  speed: 'fastest' | 'fast' | 'medium' | 'slow';
  edi?: EDIScore;
  link?: string;
}

export interface PriceComparison {
  productId: string;
  productType: 'crypto' | 'shop' | 'media';
  symbol?: string; // For crypto
  tiers: {
    cheapest: PriceTier | null;
    cheaper: PriceTier | null;
    cheap: PriceTier | null;
  };
  connectedOAuthOptions: PriceTier[]; // Options for user's connected accounts
  onChainOptions: PriceTier[]; // On-chain options (if cheaper)
  goldOption?: {
    provider: string;
    providerName: string;
    price: number; // XAUT price
    custodian: string;
    verified: boolean;
    link?: string;
  };
  savings?: {
    cheapestVsAverage: number;
    cheapestVsMostExpensive: number;
  };
}

export interface CryptoPriceData {
  symbol: string;
  exchange: string;
  price: number;
  fees: number;
  volume24h?: number;
  isOnChain: boolean;
}

class PriceComparisonService {
  private static instance: PriceComparisonService;
  private priceCache: Map<string, { data: PriceComparison; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 60 * 1000; // 1 minute cache

  private constructor() {}

  public static getInstance(): PriceComparisonService {
    if (!PriceComparisonService.instance) {
      PriceComparisonService.instance = new PriceComparisonService();
    }
    return PriceComparisonService.instance;
  }

  /**
   * Get 3-tier price comparison (Cheap, Cheaper, Cheapest)
   */
  async getPriceTiers(
    productId: string,
    productType: 'crypto' | 'shop' | 'media',
    userId: string,
    symbol?: string
  ): Promise<PriceComparison> {
    const cacheKey = `${productType}_${productId}_${userId}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    // Get user's connected OAuth accounts
    const connectedAccounts = await this.getConnectedOAuthAccounts(userId);
    
    // Get all available prices
    let allPrices: PriceTier[] = [];
    
    if (productType === 'crypto' && symbol) {
      allPrices = await this.getCryptoPrices(symbol, connectedAccounts);
    } else if (productType === 'shop') {
      allPrices = await this.getShopPrices(productId, connectedAccounts);
    } else if (productType === 'media') {
      allPrices = await this.getMediaPrices(productId, connectedAccounts);
    }

    // Sort by total cost (price + fees)
    const sorted = allPrices.sort((a, b) => a.totalCost - b.totalCost);
    
    // Get cheapest 3
    const cheapest = sorted[0] || null;
    const cheaper = sorted[1] || null;
    const cheap = sorted[2] || null;
    
    // Check if user has OAuth for cheapest
    const hasOAuthForCheapest = cheapest && connectedAccounts.includes(cheapest.provider);
    
    // If user has OAuth for cheapest, show top 3
    // Otherwise, show cheapest + 2 alternatives
    const tiers = {
      cheapest: cheapest,
      cheaper: hasOAuthForCheapest ? cheaper : cheapest,
      cheap: hasOAuthForCheapest ? cheap : cheaper
    };
    
    // Get on-chain options
    const onChainOptions = sorted.filter(p => p.isOnChain);
    
    // Get gold (XAUT) option for crypto
    const goldOption = productType === 'crypto' && symbol 
      ? await this.getGoldPrice(symbol) 
      : undefined;
    
    // Calculate savings
    const averagePrice = sorted.length > 0
      ? sorted.reduce((sum, p) => sum + p.totalCost, 0) / sorted.length
      : 0;
    const mostExpensive = sorted[sorted.length - 1];
    
    const savings = cheapest ? {
      cheapestVsAverage: averagePrice > 0 ? ((averagePrice - cheapest.totalCost) / averagePrice) * 100 : 0,
      cheapestVsMostExpensive: mostExpensive ? ((mostExpensive.totalCost - cheapest.totalCost) / mostExpensive.totalCost) * 100 : 0
    } : undefined;

    const comparison: PriceComparison = {
      productId,
      productType,
      symbol,
      tiers,
      connectedOAuthOptions: sorted.filter(p => connectedAccounts.includes(p.provider)),
      onChainOptions,
      goldOption,
      savings
    };

    // Cache result
    this.priceCache.set(cacheKey, {
      data: comparison,
      timestamp: Date.now()
    });

    return comparison;
  }

  /**
   * Get connected OAuth accounts for user
   */
  private async getConnectedOAuthAccounts(userId: string): Promise<string[]> {
    try {
      // This would query your OAuth service to get connected accounts
      // For now, return empty array - implement based on your OAuth service
      return [];
    } catch (error) {
      console.error('Error getting connected OAuth accounts:', error);
      return [];
    }
  }

  /**
   * Get crypto prices from all exchanges
   */
  private async getCryptoPrices(
    symbol: string,
    connectedAccounts: string[]
  ): Promise<PriceTier[]> {
    const swapService = ComprehensiveSwapService.getInstance();
    const ediService = EdinburghDecentralisationIndexService;
    const prices: PriceTier[] = [];

    // Get all providers
    const providers = [
      'binance', 'coinbase', 'kraken', 'kucoin', 'mexc',
      'dexhunter', 'saturn_swap', 'minswap', 'sundae'
    ];

    for (const providerId of providers) {
      try {
        // Get price from provider (mock for now - implement actual API calls)
        const priceData = await this.fetchCryptoPrice(providerId, symbol);
        
        if (priceData) {
          const isOnChain = ['dexhunter', 'saturn_swap', 'minswap', 'sundae'].includes(providerId);
          
          // Get EDI for provider
          const edi = await ediService.getEDIForCard(providerId, 'chain');
          
          prices.push({
            tier: 'cheapest', // Will be reassigned later
            provider: providerId,
            providerName: this.getProviderName(providerId),
            price: priceData.price,
            fees: priceData.fees,
            totalCost: priceData.price * (1 + priceData.fees / 100),
            currency: 'USD',
            isOAuthConnected: connectedAccounts.includes(providerId),
            isOnChain,
            speed: isOnChain ? 'fast' : 'fastest',
            edi: edi || undefined,
            link: this.getProviderLink(providerId, symbol)
          });
        }
      } catch (error) {
        console.error(`Error fetching price from ${providerId}:`, error);
      }
    }

    return prices;
  }

  /**
   * Get shop prices (placeholder - implement with ViewOnlyMarketplaceService)
   */
  private async getShopPrices(
    productId: string,
    connectedAccounts: string[]
  ): Promise<PriceTier[]> {
    // Implement with ViewOnlyMarketplaceService
    return [];
  }

  /**
   * Get media prices (placeholder)
   */
  private async getMediaPrices(
    productId: string,
    connectedAccounts: string[]
  ): Promise<PriceTier[]> {
    // Implement media price fetching
    return [];
  }

  /**
   * Fetch crypto price from provider (mock implementation)
   */
  private async fetchCryptoPrice(
    providerId: string,
    symbol: string
  ): Promise<{ price: number; fees: number } | null> {
    // Mock implementation - replace with actual API calls
    const basePrice = 100; // Mock base price
    const feeRates: { [key: string]: number } = {
      'binance': 0.1,
      'coinbase': 0.5,
      'kraken': 0.26,
      'kucoin': 0.1,
      'mexc': 0.08,
      'dexhunter': 0.3,
      'saturn_swap': 0.3,
      'minswap': 0.3,
      'sundae': 0.3
    };

    const fees = feeRates[providerId] || 0.5;
    const priceVariation = (Math.random() - 0.5) * 0.02; // ±1% variation
    const price = basePrice * (1 + priceVariation);

    return { price, fees };
  }

  /**
   * Get gold (XAUT) price option
   */
  private async getGoldPrice(symbol: string): Promise<PriceComparison['goldOption']> {
    // Mock implementation - replace with actual XAUT price fetching
    return {
      provider: 'paxos',
      providerName: 'Paxos',
      price: 2000, // Mock XAUT price
      custodian: 'Paxos Trust Company',
      verified: true,
      link: 'https://www.paxos.com/pax-gold/'
    };
  }

  /**
   * Get provider display name
   */
  private getProviderName(providerId: string): string {
    const names: { [key: string]: string } = {
      'binance': 'Binance',
      'coinbase': 'Coinbase',
      'kraken': 'Kraken',
      'kucoin': 'KuCoin',
      'mexc': 'MEXC',
      'dexhunter': 'DEXHunter',
      'saturn_swap': 'Saturn Swap',
      'minswap': 'Minswap',
      'sundae': 'SundaeSwap'
    };
    return names[providerId] || providerId;
  }

  /**
   * Get provider link
   */
  private getProviderLink(providerId: string, symbol?: string): string {
    const links: { [key: string]: string } = {
      'binance': 'https://www.binance.com/en/trade',
      'coinbase': 'https://www.coinbase.com/price',
      'kraken': 'https://www.kraken.com/prices',
      'kucoin': 'https://www.kucoin.com/trade',
      'mexc': 'https://www.mexc.com/exchange',
      'dexhunter': 'https://dexhunter.io',
      'saturn_swap': 'https://saturnswap.io',
      'minswap': 'https://minswap.org',
      'sundae': 'https://sundae.fi'
    };
    return links[providerId] || '#';
  }
}

export default PriceComparisonService.getInstance();


