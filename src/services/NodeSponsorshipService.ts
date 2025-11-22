/**
 * Node Sponsorship Service
 * 
 * Major feature: Sponsor someone to run a node/validator
 * Once token is sent, it's theirs - they can set it up and pay for it themselves
 * Sponsorship carries over - it only ever makes someone money
 * Sponsor can take back control anytime
 * Allows people to make money with validators through sponsorship
 * Can request Catalyst or platform funding
 */

export interface NodeSponsorship {
  sponsorshipId: string;
  operatorWallet: string; // Person running the node
  sponsorWallet: string; // Person funding/sponsoring
  nodeType: 'validator' | 'pool' | 'channel' | 'zap' | 'custom';
  nodeId: string;
  sponsorshipToken: {
    assetId: string;
    amount: number;
    policyId?: string;
  };
  sharePercentage: number; // Returns to sponsor
  status: 'active' | 'revoked' | 'completed';
  sponsorCanRevoke: boolean; // Sponsor can take back anytime
  carriesOver: boolean; // Token carries over - sponsorship continues
  operatorCanSetup: boolean; // Operator can set up and pay for it themselves
  createdAt: Date;
  setupAt?: Date;
  fundingSource?: 'catalyst' | 'platform' | 'private';
  catalystProposalId?: string;
  totalReturns: number; // Total returns generated for sponsor
  lastReturnsAt?: Date;
}

export interface SponsorshipReturns {
  sponsorshipId: string;
  returnsAmount: number;
  returnsToken: string;
  timestamp: Date;
  txHash: string;
}

class NodeSponsorshipService {
  private static instance: NodeSponsorshipService;
  private sponsorships: Map<string, NodeSponsorship> = new Map(); // sponsorshipId -> NodeSponsorship
  private returns: Map<string, SponsorshipReturns[]> = new Map(); // sponsorshipId -> Returns[]
  private nodeSponsorships: Map<string, string[]> = new Map(); // nodeId -> sponsorshipIds[]

  private constructor() {}

  public static getInstance(): NodeSponsorshipService {
    if (!NodeSponsorshipService.instance) {
      NodeSponsorshipService.instance = new NodeSponsorshipService();
    }
    return NodeSponsorshipService.instance;
  }

  /**
   * Create node sponsorship
   * Once token is sent, it's theirs - sponsorship carries over
   */
  async createSponsorship(params: {
    operatorWallet: string;
    sponsorWallet: string;
    nodeType: NodeSponsorship['nodeType'];
    nodeId: string;
    sponsorshipToken: {
      assetId: string;
      amount: number;
      policyId?: string;
    };
    sharePercentage: number;
    fundingSource?: 'catalyst' | 'platform' | 'private';
    catalystProposalId?: string;
    txHash: string;
  }): Promise<NodeSponsorship> {
    const sponsorshipId = `sponsor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const sponsorship: NodeSponsorship = {
      sponsorshipId,
      operatorWallet: params.operatorWallet,
      sponsorWallet: params.sponsorWallet,
      nodeType: params.nodeType,
      nodeId: params.nodeId,
      sponsorshipToken: params.sponsorshipToken,
      sharePercentage: params.sharePercentage,
      status: 'active',
      sponsorCanRevoke: true,
      carriesOver: true, // Token carries over - sponsorship continues
      operatorCanSetup: true, // Operator can set up and pay for it themselves
      createdAt: new Date(),
      fundingSource: params.fundingSource,
      catalystProposalId: params.catalystProposalId,
      totalReturns: 0,
    };

    this.sponsorships.set(sponsorshipId, sponsorship);

    // Track by node
    const nodeSponsorships = this.nodeSponsorships.get(params.nodeId) || [];
    nodeSponsorships.push(sponsorshipId);
    this.nodeSponsorships.set(params.nodeId, nodeSponsorships);

    return sponsorship;
  }

  /**
   * Operator sets up node (they can pay for it themselves)
   * Sponsorship still carries over
   */
  async operatorSetupNode(
    sponsorshipId: string,
    setupTxHash: string
  ): Promise<{ success: boolean; error?: string }> {
    const sponsorship = this.sponsorships.get(sponsorshipId);
    if (!sponsorship) {
      return { success: false, error: 'Sponsorship not found' };
    }

    if (sponsorship.status !== 'active') {
      return { success: false, error: 'Sponsorship is not active' };
    }

    sponsorship.setupAt = new Date();
    sponsorship.status = 'active'; // Still active, just set up
    this.sponsorships.set(sponsorshipId, sponsorship);

    return { success: true };
  }

  /**
   * Record returns from sponsored node
   * Returns go to sponsor based on share percentage
   */
  async recordReturns(
    sponsorshipId: string,
    returnsAmount: number,
    returnsToken: string,
    txHash: string
  ): Promise<{ success: boolean; error?: string }> {
    const sponsorship = this.sponsorships.get(sponsorshipId);
    if (!sponsorship) {
      return { success: false, error: 'Sponsorship not found' };
    }

    if (sponsorship.status !== 'active') {
      return { success: false, error: 'Sponsorship is not active' };
    }

    const returns: SponsorshipReturns = {
      sponsorshipId,
      returnsAmount,
      returnsToken,
      timestamp: new Date(),
      txHash,
    };

    const returnsList = this.returns.get(sponsorshipId) || [];
    returnsList.push(returns);
    this.returns.set(sponsorshipId, returnsList);

    // Update total returns
    sponsorship.totalReturns += returnsAmount;
    sponsorship.lastReturnsAt = new Date();
    this.sponsorships.set(sponsorshipId, sponsorship);

    return { success: true };
  }

  /**
   * Sponsor revokes sponsorship (takes back control)
   */
  async revokeSponsorship(
    sponsorshipId: string,
    revokerWallet: string
  ): Promise<{ success: boolean; error?: string }> {
    const sponsorship = this.sponsorships.get(sponsorshipId);
    if (!sponsorship) {
      return { success: false, error: 'Sponsorship not found' };
    }

    if (sponsorship.sponsorWallet !== revokerWallet) {
      return { success: false, error: 'Only sponsor can revoke' };
    }

    if (!sponsorship.sponsorCanRevoke) {
      return { success: false, error: 'Sponsorship cannot be revoked' };
    }

    sponsorship.status = 'revoked';
    this.sponsorships.set(sponsorshipId, sponsorship);

    return { success: true };
  }

  /**
   * Get sponsorship
   */
  getSponsorship(sponsorshipId: string): NodeSponsorship | null {
    return this.sponsorships.get(sponsorshipId) || null;
  }

  /**
   * Get all sponsorships for operator
   */
  getOperatorSponsorships(operatorWallet: string): NodeSponsorship[] {
    return Array.from(this.sponsorships.values()).filter(
      s => s.operatorWallet === operatorWallet
    );
  }

  /**
   * Get all sponsorships for sponsor
   */
  getSponsorSponsorships(sponsorWallet: string): NodeSponsorship[] {
    return Array.from(this.sponsorships.values()).filter(
      s => s.sponsorWallet === sponsorWallet
    );
  }

  /**
   * Get sponsorships for node
   */
  getNodeSponsorships(nodeId: string): NodeSponsorship[] {
    const sponsorshipIds = this.nodeSponsorships.get(nodeId) || [];
    return sponsorshipIds
      .map(id => this.sponsorships.get(id))
      .filter((s): s is NodeSponsorship => s !== undefined);
  }

  /**
   * Get returns for sponsorship
   */
  getSponsorshipReturns(sponsorshipId: string): SponsorshipReturns[] {
    return this.returns.get(sponsorshipId) || [];
  }
}

export default NodeSponsorshipService.getInstance();

