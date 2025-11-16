/**
 * Cloud Network Service
 * Manages cloud network statistics, operators, and services
 */

export interface CloudNetworkStats {
  cloudId: string;
  name: string;
  networkSize: number; // In PB (will be scaled)
  networkShare: number; // % of total network
  revenueGenerated: number; // $ Made
  downtime: number; // Downtime %
  qpGenerated: number;
  qpFromValidation: number;
  qpFromLivingActions: number;
  chainsHosting: string[];
  walletsHosting: number;
  referralDollarsGenerated: number;
  operators: Operator[];
  services: ServiceBreakdown[];
  dataCenters: DataCenter[];
  ediScore?: number;
}

export interface Operator {
  id: string;
  name: string;
  downtime: number;
  uptime: number;
  profits: number;
  blocks: number;
  fees: number;
  chains: string[];
  qp: number;
  coinsEarned: number;
  airdropsValidated: number;
  rank: number;
}

export interface ServiceBreakdown {
  id: string;
  serviceName: string;
  sharedAmount: number; // Amount shared
  chainShare: number; // 5+ for a chain
  chains: string[];
  qpGenerated: number;
  revenue: number;
}

export interface DataCenter {
  id: string;
  location: string;
  nodes: number;
  chains: string[];
  wallets: number;
  onChainData: {
    txHash: string;
    blockHeight: number;
    verified: boolean;
  };
}

export interface UserProviderTotals {
  userId: string;
  providers: Array<{
    providerId: string;
    providerName: string;
    totalRevenue: number;
    totalQP: number;
    totalDowntime: number;
    chains: string[];
  }>;
}

export default class CloudNetworkService {
  private static instance: CloudNetworkService;
  private clouds: Map<string, CloudNetworkStats> = new Map();
  private userTotals: Map<string, UserProviderTotals> = new Map();

  private constructor() {
    this.initializeMockData();
  }

  public static getInstance(): CloudNetworkService {
    if (!CloudNetworkService.instance) {
      CloudNetworkService.instance = new CloudNetworkService();
    }
    return CloudNetworkService.instance;
  }

  /**
   * Get all cloud networks sorted by revenue or network size
   */
  async getAllCloudNetworks(sortBy: 'cheapest' | 'service' | 'revenue' | 'networkSize'): Promise<CloudNetworkStats[]> {
    const clouds = Array.from(this.clouds.values());
    
    switch (sortBy) {
      case 'revenue':
        return clouds.sort((a, b) => b.revenueGenerated - a.revenueGenerated);
      case 'networkSize':
        return clouds.sort((a, b) => b.networkSize - a.networkSize);
      case 'service':
        return clouds.sort((a, b) => (b.ediScore || 0) - (a.ediScore || 0));
      case 'cheapest':
        // Sort by cost efficiency (revenue / network size)
        return clouds.sort((a, b) => {
          const aEfficiency = a.revenueGenerated / (a.networkSize || 1);
          const bEfficiency = b.revenueGenerated / (b.networkSize || 1);
          return aEfficiency - bEfficiency;
        });
      default:
        return clouds;
    }
  }

  /**
   * Get cloud operators for a specific cloud
   */
  async getCloudOperators(cloudId: string): Promise<Operator[]> {
    const cloud = this.clouds.get(cloudId);
    if (!cloud) return [];
    
    return cloud.operators.sort((a, b) => a.rank - b.rank);
  }

  /**
   * Get user's totals per provider
   */
  async getUserProviderTotals(userId: string): Promise<UserProviderTotals | null> {
    return this.userTotals.get(userId) || null;
  }

  /**
   * Get clouds running nodes for a specific coin
   */
  async getCloudsForCoin(coinId: string): Promise<CloudNetworkStats[]> {
    const clouds = Array.from(this.clouds.values());
    return clouds.filter(cloud => 
      cloud.chainsHosting.includes(coinId) || 
      cloud.operators.some(op => op.chains.includes(coinId))
    );
  }

  /**
   * Get data centers for a cloud
   */
  async getDataCenters(cloudId: string): Promise<DataCenter[]> {
    const cloud = this.clouds.get(cloudId);
    if (!cloud) return [];
    
    return cloud.dataCenters;
  }

  private initializeMockData(): void {
    // Mock cloud data
    const mockCloud: CloudNetworkStats = {
      cloudId: 'aws',
      name: 'AWS',
      networkSize: 1500, // PB
      networkShare: 25.5,
      revenueGenerated: 5000000,
      downtime: 0.1,
      qpGenerated: 125000,
      qpFromValidation: 75000,
      qpFromLivingActions: 50000,
      chainsHosting: ['cardano', 'ergo', 'ethereum'],
      walletsHosting: 50000,
      referralDollarsGenerated: 250000,
      operators: [],
      services: [],
      dataCenters: [],
      ediScore: 85,
    };
    
    this.clouds.set('aws', mockCloud);
  }
}

