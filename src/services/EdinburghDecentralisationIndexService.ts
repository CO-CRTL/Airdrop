/**
 * Edinburgh Decentralisation Index (EDI) Service
 * Calculates and manages EDI scores for various entities
 * EDI measures decentralization across: governance, infrastructure, ownership, data, network
 */

export interface EDIScore {
  entityId: string;
  entityType: 'coin' | 'stock' | 'nft' | 'cloud' | 'subscription' | 'country' | 'chain' | 'activity' | 'business';
  score: number; // 0-100
  components: {
    governance: number; // Governance decentralization (0-100)
    infrastructure: number; // Infrastructure distribution (0-100)
    ownership: number; // Ownership distribution (0-100)
    data: number; // Data decentralization (0-100)
    network: number; // Network topology (0-100)
  };
  level: 'high' | 'medium' | 'low';
  diagram: EDIDiagram;
  lastUpdated: string;
}

export interface EDIDiagram {
  nodes: Array<{
    id: string;
    type: 'governance' | 'infrastructure' | 'ownership' | 'data' | 'network';
    value: number;
    position: { x: number; y: number };
    label: string;
  }>;
  connections: Array<{
    from: string;
    to: string;
    strength: number;
  }>;
}

export interface EDICalculationData {
  // Governance data
  governanceType?: 'dao' | 'foundation' | 'corporate' | 'hybrid';
  votingMechanism?: 'on-chain' | 'off-chain' | 'hybrid';
  proposalProcess?: 'open' | 'restricted' | 'centralized';
  
  // Infrastructure data
  nodeCount?: number;
  geographicDistribution?: number; // 0-1
  cloudProviderDiversity?: number; // 0-1
  dataCenterCount?: number;
  
  // Ownership data
  topHolderPercentage?: number; // Percentage held by top 10 holders
  holderDistribution?: number; // Gini coefficient (lower = more distributed)
  institutionalOwnership?: number; // 0-1
  
  // Data data
  dataStorageType?: 'distributed' | 'centralized' | 'hybrid';
  dataReplication?: number; // Number of copies
  dataAccessControl?: 'open' | 'permissioned' | 'private';
  
  // Network data
  networkTopology?: 'mesh' | 'star' | 'ring' | 'hybrid';
  connectionDensity?: number; // 0-1
  redundancy?: number; // 0-1
}

class EdinburghDecentralisationIndexService {
  private static instance: EdinburghDecentralisationIndexService;
  private ediCache: Map<string, EDIScore> = new Map();
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  private constructor() {}

  public static getInstance(): EdinburghDecentralisationIndexService {
    if (!EdinburghDecentralisationIndexService.instance) {
      EdinburghDecentralisationIndexService.instance = new EdinburghDecentralisationIndexService();
    }
    return EdinburghDecentralisationIndexService.instance;
  }

  /**
   * Calculate EDI score for an entity
   */
  async calculateEDI(
    entityId: string,
    entityType: EDIScore['entityType'],
    data: EDICalculationData
  ): Promise<EDIScore> {
    const cacheKey = `${entityType}_${entityId}`;
    
    // Check cache
    const cached = this.ediCache.get(cacheKey);
    if (cached && new Date(cached.lastUpdated).getTime() + this.CACHE_TTL > Date.now()) {
      return cached;
    }

    // Calculate each component
    const components = {
      governance: this.calculateGovernanceScore(data),
      infrastructure: this.calculateInfrastructureScore(data),
      ownership: this.calculateOwnershipScore(data),
      data: this.calculateDataScore(data),
      network: this.calculateNetworkScore(data)
    };

    // Aggregate score (weighted average)
    const score = this.aggregateScore(components);
    const level = this.getLevel(score);
    const diagram = this.generateDiagram(components);

    const ediScore: EDIScore = {
      entityId,
      entityType,
      score,
      components,
      level,
      diagram,
      lastUpdated: new Date().toISOString()
    };

    // Cache result
    this.ediCache.set(cacheKey, ediScore);

    return ediScore;
  }

  /**
   * Get EDI for display on cards
   */
  async getEDIForCard(
    entityId: string,
    entityType: EDIScore['entityType']
  ): Promise<EDIScore | null> {
    const cacheKey = `${entityType}_${entityId}`;
    const cached = this.ediCache.get(cacheKey);
    
    if (cached) {
      return cached;
    }

    // Try to fetch from API or calculate with default data
    // For now, return null if not cached
    return null;
  }

  /**
   * Calculate governance decentralization score
   */
  private calculateGovernanceScore(data: EDICalculationData): number {
    let score = 50; // Base score

    // Governance type
    switch (data.governanceType) {
      case 'dao':
        score += 30;
        break;
      case 'hybrid':
        score += 15;
        break;
      case 'foundation':
        score += 10;
        break;
      case 'corporate':
        score -= 20;
        break;
    }

    // Voting mechanism
    switch (data.votingMechanism) {
      case 'on-chain':
        score += 20;
        break;
      case 'hybrid':
        score += 10;
        break;
      case 'off-chain':
        score -= 10;
        break;
    }

    // Proposal process
    switch (data.proposalProcess) {
      case 'open':
        score += 10;
        break;
      case 'restricted':
        score -= 5;
        break;
      case 'centralized':
        score -= 20;
        break;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate infrastructure decentralization score
   */
  private calculateInfrastructureScore(data: EDICalculationData): number {
    let score = 50;

    // Node count (more nodes = more decentralized)
    if (data.nodeCount) {
      const nodeScore = Math.min(30, Math.log10(data.nodeCount + 1) * 10);
      score += nodeScore;
    }

    // Geographic distribution
    if (data.geographicDistribution !== undefined) {
      score += data.geographicDistribution * 20;
    }

    // Cloud provider diversity
    if (data.cloudProviderDiversity !== undefined) {
      score += data.cloudProviderDiversity * 15;
    }

    // Data center count
    if (data.dataCenterCount) {
      const centerScore = Math.min(15, Math.log10(data.dataCenterCount + 1) * 5);
      score += centerScore;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate ownership decentralization score
   */
  private calculateOwnershipScore(data: EDICalculationData): number {
    let score = 50;

    // Top holder percentage (lower = more decentralized)
    if (data.topHolderPercentage !== undefined) {
      const holderScore = (100 - data.topHolderPercentage) * 0.3;
      score += holderScore;
    }

    // Holder distribution (lower Gini = more distributed)
    if (data.holderDistribution !== undefined) {
      const distributionScore = (1 - data.holderDistribution) * 30;
      score += distributionScore;
    }

    // Institutional ownership (mixed signal)
    if (data.institutionalOwnership !== undefined) {
      // Some institutional ownership is good, too much is bad
      const optimalOwnership = 0.3; // 30% is optimal
      const deviation = Math.abs(data.institutionalOwnership - optimalOwnership);
      score -= deviation * 20;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate data decentralization score
   */
  private calculateDataScore(data: EDICalculationData): number {
    let score = 50;

    // Data storage type
    switch (data.dataStorageType) {
      case 'distributed':
        score += 30;
        break;
      case 'hybrid':
        score += 15;
        break;
      case 'centralized':
        score -= 20;
        break;
    }

    // Data replication
    if (data.dataReplication) {
      const replicationScore = Math.min(15, data.dataReplication * 5);
      score += replicationScore;
    }

    // Data access control
    switch (data.dataAccessControl) {
      case 'open':
        score += 10;
        break;
      case 'permissioned':
        score += 5;
        break;
      case 'private':
        score -= 10;
        break;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate network decentralization score
   */
  private calculateNetworkScore(data: EDICalculationData): number {
    let score = 50;

    // Network topology
    switch (data.networkTopology) {
      case 'mesh':
        score += 30;
        break;
      case 'hybrid':
        score += 15;
        break;
      case 'ring':
        score += 10;
        break;
      case 'star':
        score -= 20;
        break;
    }

    // Connection density
    if (data.connectionDensity !== undefined) {
      score += data.connectionDensity * 15;
    }

    // Redundancy
    if (data.redundancy !== undefined) {
      score += data.redundancy * 15;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Aggregate component scores into final EDI score
   */
  private aggregateScore(components: EDIScore['components']): number {
    // Weighted average (all components equally weighted)
    const weights = {
      governance: 0.2,
      infrastructure: 0.2,
      ownership: 0.2,
      data: 0.2,
      network: 0.2
    };

    const weightedSum = 
      components.governance * weights.governance +
      components.infrastructure * weights.infrastructure +
      components.ownership * weights.ownership +
      components.data * weights.data +
      components.network * weights.network;

    return Math.round(weightedSum);
  }

  /**
   * Get decentralization level from score
   */
  private getLevel(score: number): 'high' | 'medium' | 'low' {
    if (score >= 70) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }

  /**
   * Generate EDI diagram visualization data
   */
  private generateDiagram(components: EDIScore['components']): EDIDiagram {
    const centerX = 50;
    const centerY = 50;
    const radius = 30;

    const nodes = [
      {
        id: 'governance',
        type: 'governance' as const,
        value: components.governance,
        position: {
          x: centerX + radius * Math.cos(0),
          y: centerY + radius * Math.sin(0)
        },
        label: 'Governance'
      },
      {
        id: 'infrastructure',
        type: 'infrastructure' as const,
        value: components.infrastructure,
        position: {
          x: centerX + radius * Math.cos((2 * Math.PI) / 5),
          y: centerY + radius * Math.sin((2 * Math.PI) / 5)
        },
        label: 'Infrastructure'
      },
      {
        id: 'ownership',
        type: 'ownership' as const,
        value: components.ownership,
        position: {
          x: centerX + radius * Math.cos((4 * Math.PI) / 5),
          y: centerY + radius * Math.sin((4 * Math.PI) / 5)
        },
        label: 'Ownership'
      },
      {
        id: 'data',
        type: 'data' as const,
        value: components.data,
        position: {
          x: centerX + radius * Math.cos((6 * Math.PI) / 5),
          y: centerY + radius * Math.sin((6 * Math.PI) / 5)
        },
        label: 'Data'
      },
      {
        id: 'network',
        type: 'network' as const,
        value: components.network,
        position: {
          x: centerX + radius * Math.cos((8 * Math.PI) / 5),
          y: centerY + radius * Math.sin((8 * Math.PI) / 5)
        },
        label: 'Network'
      }
    ];

    // Create connections between all nodes
    const connections: EDIDiagram['connections'] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const strength = (nodes[i].value + nodes[j].value) / 200; // Normalize to 0-1
        connections.push({
          from: nodes[i].id,
          to: nodes[j].id,
          strength
        });
      }
    }

    return { nodes, connections };
  }

  /**
   * Clear cache (useful for testing or forced refresh)
   */
  clearCache(): void {
    this.ediCache.clear();
  }

  /**
   * Get cached EDI score
   */
  getCachedEDI(entityId: string, entityType: EDIScore['entityType']): EDIScore | null {
    const cacheKey = `${entityType}_${entityId}`;
    return this.ediCache.get(cacheKey) || null;
  }
}

export default EdinburghDecentralisationIndexService.getInstance();


