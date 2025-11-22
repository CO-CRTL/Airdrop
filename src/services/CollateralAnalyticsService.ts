/**
 * Collateral Analytics Service
 * 
 * Analytics for collateral system:
 * - Top wallet lenders
 * - Per collection
 * - Chains
 * - Coins
 * - Custom widget screens
 * - Rate bands per currency locked
 */

export interface CollateralDeal {
  dealId: string;
  borrowerWallet: string;
  lenderWallets: string[];
  collateralAsset: {
    type: 'coin' | 'nft' | 'property' | 'other';
    assetId: string;
    collectionId?: string; // For NFTs
    amount: number;
    policyId?: string;
  };
  loanAsset: {
    type: 'coin' | 'nft' | 'property' | 'other';
    assetId: string;
    amount: number;
  };
  chain: 'cardano' | 'ergo' | 'multi';
  status: 'pending' | 'active' | 'repaid' | 'defaulted' | 'cancelled';
  createdAt: Date;
  fundedAt?: Date;
  repaidAt?: Date;
  defaultedAt?: Date;
}

export interface RateBand {
  currency: string;
  minAmount: number;
  maxAmount: number;
  averageRate: number;
  dealCount: number;
  totalVolume: number;
}

export interface TopLender {
  walletAddress: string;
  totalLent: number;
  activeDeals: number;
  completedDeals: number;
  defaultedDeals: number;
  totalReturns: number;
  averageRate: number;
  chain: string;
}

export interface CollectionStats {
  collectionId: string;
  collectionName: string;
  totalDeals: number;
  activeDeals: number;
  totalVolume: number;
  averageRate: number;
  defaultRate: number;
  topLenders: TopLender[];
}

export interface ChainStats {
  chain: string;
  totalDeals: number;
  activeDeals: number;
  totalVolume: number;
  averageRate: number;
  topLenders: TopLender[];
}

export interface CoinStats {
  coinAssetId: string;
  coinSymbol: string;
  totalDeals: number;
  activeDeals: number;
  totalVolume: number;
  averageRate: number;
  topLenders: TopLender[];
}

export interface CollateralAnalytics {
  rateBands: Map<string, RateBand[]>; // Per currency
  topLenders: TopLender[];
  topLendersByCollection: Map<string, TopLender[]>; // collectionId -> TopLenders
  topLendersByChain: Map<string, TopLender[]>; // chain -> TopLenders
  topLendersByCoin: Map<string, TopLender[]>; // coinAssetId -> TopLenders
  collectionStats: Map<string, CollectionStats>;
  chainStats: Map<string, ChainStats>;
  coinStats: Map<string, CoinStats>;
}

class CollateralAnalyticsService {
  private static instance: CollateralAnalyticsService;
  private deals: Map<string, CollateralDeal> = new Map(); // dealId -> CollateralDeal

  private constructor() {}

  public static getInstance(): CollateralAnalyticsService {
    if (!CollateralAnalyticsService.instance) {
      CollateralAnalyticsService.instance = new CollateralAnalyticsService();
    }
    return CollateralAnalyticsService.instance;
  }

  /**
   * Record collateral deal
   */
  async recordDeal(deal: CollateralDeal): Promise<void> {
    this.deals.set(deal.dealId, deal);
  }

  /**
   * Get rate bands per currency
   */
  getRateBands(currency: string): RateBand[] {
    const deals = Array.from(this.deals.values()).filter(
      d => d.loanAsset.assetId === currency && d.status === 'active'
    );

    // Group by amount ranges
    const bands: RateBand[] = [];
    const ranges = [
      { min: 0, max: 100 },
      { min: 100, max: 1000 },
      { min: 1000, max: 10000 },
      { min: 10000, max: 100000 },
      { min: 100000, max: Infinity },
    ];

    for (const range of ranges) {
      const rangeDeals = deals.filter(
        d => d.loanAsset.amount >= range.min && d.loanAsset.amount < range.max
      );

      if (rangeDeals.length > 0) {
        // Calculate average rate (would need actual rate data)
        const averageRate = 0.1; // Placeholder
        const totalVolume = rangeDeals.reduce((sum, d) => sum + d.loanAsset.amount, 0);

        bands.push({
          currency,
          minAmount: range.min,
          maxAmount: range.max === Infinity ? 1000000 : range.max,
          averageRate,
          dealCount: rangeDeals.length,
          totalVolume,
        });
      }
    }

    return bands;
  }

  /**
   * Get top wallet lenders
   */
  getTopLenders(limit: number = 10): TopLender[] {
    const lenderMap = new Map<string, {
      walletAddress: string;
      deals: CollateralDeal[];
      totalLent: number;
    }>();

    // Aggregate by lender wallet
    for (const deal of this.deals.values()) {
      for (const lenderWallet of deal.lenderWallets) {
        if (!lenderMap.has(lenderWallet)) {
          lenderMap.set(lenderWallet, {
            walletAddress: lenderWallet,
            deals: [],
            totalLent: 0,
          });
        }

        const lender = lenderMap.get(lenderWallet)!;
        lender.deals.push(deal);
        lender.totalLent += deal.loanAsset.amount;
      }
    }

    // Convert to TopLender format
    const topLenders: TopLender[] = Array.from(lenderMap.values())
      .map(lender => {
        const activeDeals = lender.deals.filter(d => d.status === 'active').length;
        const completedDeals = lender.deals.filter(d => d.status === 'repaid').length;
        const defaultedDeals = lender.deals.filter(d => d.status === 'defaulted').length;
        const totalReturns = completedDeals * 0.1; // Placeholder calculation
        const averageRate = 0.1; // Placeholder

        // Get most common chain
        const chainCounts = new Map<string, number>();
        lender.deals.forEach(d => {
          chainCounts.set(d.chain, (chainCounts.get(d.chain) || 0) + 1);
        });
        const topChain = Array.from(chainCounts.entries())
          .sort((a, b) => b[1] - a[1])[0]?.[0] || 'cardano';

        return {
          walletAddress: lender.walletAddress,
          totalLent: lender.totalLent,
          activeDeals,
          completedDeals,
          defaultedDeals,
          totalReturns,
          averageRate,
          chain: topChain,
        };
      })
      .sort((a, b) => b.totalLent - a.totalLent)
      .slice(0, limit);

    return topLenders;
  }

  /**
   * Get top lenders by collection
   */
  getTopLendersByCollection(collectionId: string, limit: number = 10): TopLender[] {
    const collectionDeals = Array.from(this.deals.values()).filter(
      d => d.collateralAsset.collectionId === collectionId
    );

    return this.calculateTopLendersForDeals(collectionDeals, limit);
  }

  /**
   * Get top lenders by chain
   */
  getTopLendersByChain(chain: string, limit: number = 10): TopLender[] {
    const chainDeals = Array.from(this.deals.values()).filter(d => d.chain === chain);
    return this.calculateTopLendersForDeals(chainDeals, limit);
  }

  /**
   * Get top lenders by coin
   */
  getTopLendersByCoin(coinAssetId: string, limit: number = 10): TopLender[] {
    const coinDeals = Array.from(this.deals.values()).filter(
      d => d.loanAsset.assetId === coinAssetId || d.collateralAsset.assetId === coinAssetId
    );
    return this.calculateTopLendersForDeals(coinDeals, limit);
  }

  /**
   * Calculate top lenders for given deals
   */
  private calculateTopLendersForDeals(
    deals: CollateralDeal[],
    limit: number
  ): TopLender[] {
    const lenderMap = new Map<string, {
      walletAddress: string;
      deals: CollateralDeal[];
      totalLent: number;
    }>();

    for (const deal of deals) {
      for (const lenderWallet of deal.lenderWallets) {
        if (!lenderMap.has(lenderWallet)) {
          lenderMap.set(lenderWallet, {
            walletAddress: lenderWallet,
            deals: [],
            totalLent: 0,
          });
        }

        const lender = lenderMap.get(lenderWallet)!;
        lender.deals.push(deal);
        lender.totalLent += deal.loanAsset.amount;
      }
    }

    return Array.from(lenderMap.values())
      .map(lender => {
        const activeDeals = lender.deals.filter(d => d.status === 'active').length;
        const completedDeals = lender.deals.filter(d => d.status === 'repaid').length;
        const defaultedDeals = lender.deals.filter(d => d.status === 'defaulted').length;
        const totalReturns = completedDeals * 0.1;
        const averageRate = 0.1;

        const chainCounts = new Map<string, number>();
        lender.deals.forEach(d => {
          chainCounts.set(d.chain, (chainCounts.get(d.chain) || 0) + 1);
        });
        const topChain = Array.from(chainCounts.entries())
          .sort((a, b) => b[1] - a[1])[0]?.[0] || 'cardano';

        return {
          walletAddress: lender.walletAddress,
          totalLent: lender.totalLent,
          activeDeals,
          completedDeals,
          defaultedDeals,
          totalReturns,
          averageRate,
          chain: topChain,
        };
      })
      .sort((a, b) => b.totalLent - a.totalLent)
      .slice(0, limit);
  }

  /**
   * Get collection stats
   */
  getCollectionStats(collectionId: string): CollectionStats | null {
    const collectionDeals = Array.from(this.deals.values()).filter(
      d => d.collateralAsset.collectionId === collectionId
    );

    if (collectionDeals.length === 0) {
      return null;
    }

    const activeDeals = collectionDeals.filter(d => d.status === 'active').length;
    const totalVolume = collectionDeals.reduce((sum, d) => sum + d.loanAsset.amount, 0);
    const averageRate = 0.1; // Placeholder
    const defaultedDeals = collectionDeals.filter(d => d.status === 'defaulted').length;
    const defaultRate = defaultedDeals / collectionDeals.length;

    const topLenders = this.getTopLendersByCollection(collectionId, 10);

    return {
      collectionId,
      collectionName: collectionId, // Would need to fetch actual name
      totalDeals: collectionDeals.length,
      activeDeals,
      totalVolume,
      averageRate,
      defaultRate,
      topLenders,
    };
  }

  /**
   * Get chain stats
   */
  getChainStats(chain: string): ChainStats | null {
    const chainDeals = Array.from(this.deals.values()).filter(d => d.chain === chain);

    if (chainDeals.length === 0) {
      return null;
    }

    const activeDeals = chainDeals.filter(d => d.status === 'active').length;
    const totalVolume = chainDeals.reduce((sum, d) => sum + d.loanAsset.amount, 0);
    const averageRate = 0.1;
    const topLenders = this.getTopLendersByChain(chain, 10);

    return {
      chain,
      totalDeals: chainDeals.length,
      activeDeals,
      totalVolume,
      averageRate,
      topLenders,
    };
  }

  /**
   * Get coin stats
   */
  getCoinStats(coinAssetId: string): CoinStats | null {
    const coinDeals = Array.from(this.deals.values()).filter(
      d => d.loanAsset.assetId === coinAssetId || d.collateralAsset.assetId === coinAssetId
    );

    if (coinDeals.length === 0) {
      return null;
    }

    const activeDeals = coinDeals.filter(d => d.status === 'active').length;
    const totalVolume = coinDeals.reduce((sum, d) => sum + d.loanAsset.amount, 0);
    const averageRate = 0.1;
    const topLenders = this.getTopLendersByCoin(coinAssetId, 10);

    return {
      coinAssetId,
      coinSymbol: coinAssetId, // Would need to fetch actual symbol
      totalDeals: coinDeals.length,
      activeDeals,
      totalVolume,
      averageRate,
      topLenders,
    };
  }

  /**
   * Get full analytics
   */
  getFullAnalytics(): CollateralAnalytics {
    const currencies = new Set<string>();
    for (const deal of this.deals.values()) {
      currencies.add(deal.loanAsset.assetId);
    }

    const rateBands = new Map<string, RateBand[]>();
    for (const currency of currencies) {
      rateBands.set(currency, this.getRateBands(currency));
    }

    const topLenders = this.getTopLenders(100);

    // Group by collection
    const topLendersByCollection = new Map<string, TopLender[]>();
    const collectionIds = new Set<string>();
    for (const deal of this.deals.values()) {
      if (deal.collateralAsset.collectionId) {
        collectionIds.add(deal.collateralAsset.collectionId);
      }
    }
    for (const collectionId of collectionIds) {
      topLendersByCollection.set(collectionId, this.getTopLendersByCollection(collectionId, 10));
    }

    // Group by chain
    const topLendersByChain = new Map<string, TopLender[]>();
    const chains = new Set<string>();
    for (const deal of this.deals.values()) {
      chains.add(deal.chain);
    }
    for (const chain of chains) {
      topLendersByChain.set(chain, this.getTopLendersByChain(chain, 10));
    }

    // Group by coin
    const topLendersByCoin = new Map<string, TopLender[]>();
    for (const currency of currencies) {
      topLendersByCoin.set(currency, this.getTopLendersByCoin(currency, 10));
    }

    // Collection stats
    const collectionStats = new Map<string, CollectionStats>();
    for (const collectionId of collectionIds) {
      const stats = this.getCollectionStats(collectionId);
      if (stats) {
        collectionStats.set(collectionId, stats);
      }
    }

    // Chain stats
    const chainStats = new Map<string, ChainStats>();
    for (const chain of chains) {
      const stats = this.getChainStats(chain);
      if (stats) {
        chainStats.set(chain, stats);
      }
    }

    // Coin stats
    const coinStats = new Map<string, CoinStats>();
    for (const currency of currencies) {
      const stats = this.getCoinStats(currency);
      if (stats) {
        coinStats.set(currency, stats);
      }
    }

    return {
      rateBands,
      topLenders,
      topLendersByCollection,
      topLendersByChain,
      topLendersByCoin,
      collectionStats,
      chainStats,
      coinStats,
    };
  }
}

export default CollateralAnalyticsService.getInstance();

