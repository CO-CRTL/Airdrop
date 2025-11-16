/**
 * Collab Network Service
 * Manages wallet layer (operators/nodes and wallets)
 * Ordered by power from compute on OAuth and Chains with QP generated
 */

export interface CollabSite {
  id: string;
  name: string;
  url: string;
  ownerWallet: string;
  downtime: number; // Downtime %
  isFavourite: boolean;
  oauthConnected: {
    parent?: string;
    partner?: string[];
  };
  tickerVotes: number;
  kotlRank?: number;
  // Power metrics
  computePower: number; // From OAuth and Chains
  qpGenerated: number;
  ediScore?: number;
  uniqueWalletLogins: number;
  walletsCreated: number;
  chainsHosting: string[];
  coinsSupported: string[];
  networkSize: number; // In PB
  publicKingdomOverview: string;
  contributions: {
    totalBlocks: number;
    totalTransactions: number;
    totalAirdrops: number;
    totalValidations: number;
  };
}

export default class CollabNetworkService {
  private static instance: CollabNetworkService;
  private sites: Map<string, CollabSite> = new Map();

  private constructor() {
    this.initializeMockData();
  }

  public static getInstance(): CollabNetworkService {
    if (!CollabNetworkService.instance) {
      CollabNetworkService.instance = new CollabNetworkService();
    }
    return CollabNetworkService.instance;
  }

  /**
   * Get all collab sites sorted by power, ticker, KOTL, or popularity
   */
  async getAllSites(sortBy: 'power' | 'ticker' | 'kotl' | 'popularity' = 'power'): Promise<CollabSite[]> {
    const allSites = Array.from(this.sites.values());

    switch (sortBy) {
      case 'power':
        // Order by power from compute on OAuth and Chains with QP generated
        return allSites.sort((a, b) => {
          const aPower = a.computePower * a.qpGenerated;
          const bPower = b.computePower * b.qpGenerated;
          return bPower - aPower;
        });
      case 'ticker':
        return allSites.sort((a, b) => b.tickerVotes - a.tickerVotes);
      case 'kotl':
        return allSites.sort((a, b) => {
          const aRank = a.kotlRank || 9999;
          const bRank = b.kotlRank || 9999;
          return aRank - bRank;
        });
      case 'popularity':
        return allSites.sort((a, b) => {
          const aPopularity = a.uniqueWalletLogins + a.walletsCreated;
          const bPopularity = b.uniqueWalletLogins + b.walletsCreated;
          return bPopularity - aPopularity;
        });
      default:
        return allSites;
    }
  }

  /**
   * Register a new collab site
   */
  async registerSite(params: {
    name: string;
    url: string;
    ownerWallet: string;
    oauthParent: string;
    oauthPartners?: string[];
  }): Promise<CollabSite> {
    const siteId = `collab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const site: CollabSite = {
      id: siteId,
      name: params.name,
      url: params.url,
      ownerWallet: params.ownerWallet,
      downtime: 0,
      isFavourite: false,
      oauthConnected: {
        parent: params.oauthParent,
        partner: params.oauthPartners || [],
      },
      tickerVotes: 0,
      computePower: 0,
      qpGenerated: 0,
      uniqueWalletLogins: 0,
      walletsCreated: 0,
      chainsHosting: [],
      coinsSupported: [],
      networkSize: 0,
      publicKingdomOverview: 'New site - building kingdom...',
      contributions: {
        totalBlocks: 0,
        totalTransactions: 0,
        totalAirdrops: 0,
        totalValidations: 0,
      },
    };

    this.sites.set(siteId, site);
    return site;
  }

  /**
   * Update site metrics
   */
  async updateMetrics(siteId: string, metrics: Partial<CollabSite>): Promise<void> {
    const site = this.sites.get(siteId);
    if (!site) return;

    Object.assign(site, metrics);
    this.sites.set(siteId, site);
  }

  private initializeMockData(): void {
    // Mock collab sites
    const mockSite: CollabSite = {
      id: 'collab_1',
      name: 'Example Collab Site',
      url: 'https://example.com',
      ownerWallet: 'addr1...',
      downtime: 0.5,
      isFavourite: false,
      oauthConnected: {
        parent: 'google',
        partner: ['discord', 'github'],
      },
      tickerVotes: 1250,
      kotlRank: 5,
      computePower: 850,
      qpGenerated: 50000,
      ediScore: 92,
      uniqueWalletLogins: 10000,
      walletsCreated: 5000,
      chainsHosting: ['cardano', 'ergo'],
      coinsSupported: ['ADA', 'ERG', 'CO', 'PY'],
      networkSize: 250, // PB
      publicKingdomOverview: 'Leading decentralized wallet infrastructure with 10K+ unique users and strong community contributions.',
      contributions: {
        totalBlocks: 50000,
        totalTransactions: 250000,
        totalAirdrops: 1000,
        totalValidations: 5000,
      },
    };

    this.sites.set('collab_1', mockSite);
  }
}

