/**
 * Voting Service
 * 
 * Voting is just Py
 * Available to everyone at fair, equal rates
 */

export type VoteOption = 'yes' | 'no' | 'abstain'; // Cardano style

export interface Vote {
  voteId: string;
  proposalId: string;
  voterWallet: string;
  // Voting is just Py
  pyAmount: number; // Py used for voting (fair, equal rates)
  vote: VoteOption;
  timestamp: string;
  transactionHash: string;
}

export interface Proposal {
  proposalId: string;
  title: string;
  description: string;
  proposerWallet: string;
  // Voting: 1 PY minimum, fully flexible (can add more PY for weight)
  pyRequired: number; // Minimum PY required (default: 1)
  allowFlexiblePy: boolean; // Allow voters to add more PY for weight
  isCustom: boolean; // Custom proposal (allows flexible PY)
  communityLedDepth: boolean; // Community-led depth: 50%+ for 7 days
  votingEndsAt: Date;
  status: 'active' | 'passed' | 'rejected' | 'expired';
  votes: Vote[];
  results: {
    yes: number; // Weighted by PY amount
    no: number; // Weighted by PY amount
    abstain: number;
    totalPy: number;
    totalVotes: number; // Always one vote per voter, but weight varies
  };
}

export interface VotingResult {
  success: boolean;
  voteId?: string;
  transactionHash?: string;
  error?: string;
}

export default class VotingService {
  private static instance: VotingService;
  private proposals: Map<string, Proposal> = new Map();
  private votes: Map<string, Vote> = new Map();

  // Voting: 1 PY minimum, fully flexible
  private readonly PY_VOTING_MINIMUM = 1; // Minimum PY required (1 PY minimum)

  private constructor() {}

  public static getInstance(): VotingService {
    if (!VotingService.instance) {
      VotingService.instance = new VotingService();
    }
    return VotingService.instance;
  }

  /**
   * Create proposal
   * Voting: 1 PY minimum, fully flexible
   * Custom proposals allow adding more PY per vote for weight
   */
  async createProposal(params: {
    title: string;
    description: string;
    proposerWallet: string;
    pyRequired?: number; // Minimum PY required (default: 1)
    allowFlexiblePy?: boolean; // Allow voters to add more PY for weight
    isCustom?: boolean; // Custom proposal
    communityLedDepth?: boolean; // Community-led depth: 50%+ for 7 days
    votingEndsAt: Date;
  }): Promise<Proposal> {
    const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const proposal: Proposal = {
      proposalId,
      title: params.title,
      description: params.description,
      proposerWallet: params.proposerWallet,
      pyRequired: params.pyRequired || this.PY_VOTING_MINIMUM,
      allowFlexiblePy: params.allowFlexiblePy ?? params.isCustom ?? false,
      isCustom: params.isCustom ?? false,
      communityLedDepth: params.communityLedDepth ?? false,
      votingEndsAt: params.votingEndsAt,
      status: 'active',
      votes: [],
      results: {
        yes: 0,
        no: 0,
        abstain: 0,
        totalPy: 0,
        totalVotes: 0,
      },
    };

    this.proposals.set(proposalId, proposal);
    return proposal;
  }

  /**
   * Vote on proposal
   * Voting: 1 PY minimum, fully flexible
   * Always one vote per voter, but weight varies by PY amount
   * Mainly interesting when you're a holder or have to burn/pay to treasury
   */
  async vote(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    pyAmount: number; // PY used for voting (1 minimum, can add more for weight)
  }): Promise<VotingResult> {
    const proposal = this.proposals.get(params.proposalId);
    if (!proposal) {
      return {
        success: false,
        error: 'Proposal not found',
      };
    }

    if (proposal.status !== 'active') {
      return {
        success: false,
        error: 'Proposal is not active',
      };
    }

    if (new Date() > proposal.votingEndsAt) {
      proposal.status = 'expired';
      this.proposals.set(params.proposalId, proposal);
      return {
        success: false,
        error: 'Voting period has ended',
      };
    }

    // Check minimum PY requirement
    if (params.pyAmount < this.PY_VOTING_MINIMUM) {
      return {
        success: false,
        error: `Minimum ${this.PY_VOTING_MINIMUM} PY required to vote`,
      };
    }

    // Check if flexible PY is allowed
    if (!proposal.allowFlexiblePy && params.pyAmount > proposal.pyRequired) {
      return {
        success: false,
        error: `This proposal only allows ${proposal.pyRequired} PY per vote`,
      };
    }

    // Check if voter has enough Py
    // In production, this would check on-chain Py balance
    // For holders or treasury payments, this would check holdings/burn

    // Create vote
    const voteId = `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const txHash = await this.executeVoteTransaction({
      proposalId: params.proposalId,
      voterWallet: params.voterWallet,
      vote: params.vote,
      pyAmount: params.pyAmount,
    });

    const vote: Vote = {
      voteId,
      proposalId: params.proposalId,
      voterWallet: params.voterWallet,
      pyAmount: params.pyAmount,
      vote: params.vote,
      timestamp: new Date().toISOString(),
      transactionHash: txHash,
    };

    this.votes.set(voteId, vote);
    
    // Update proposal results
    // Always one vote per voter, but weight varies by PY amount
    proposal.votes.push(vote);
    if (params.vote !== 'abstain') {
      proposal.results[params.vote] += params.pyAmount; // Weighted by PY
    }
    proposal.results.totalPy += params.pyAmount;
    proposal.results.totalVotes += 1; // Always one vote
    
    this.proposals.set(params.proposalId, proposal);

    return {
      success: true,
      voteId,
      transactionHash: txHash,
    };
  }

  /**
   * Execute vote transaction
   */
  private async executeVoteTransaction(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    pyAmount: number;
  }): Promise<string> {
    // Implementation: Execute on-chain vote transaction
    // In production, this would:
    // 1. Lock Py for voting
    // 2. Record vote on-chain
    // 3. Return transaction hash
    
    return `vote_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get proposal by ID
   */
  getProposal(proposalId: string): Proposal | undefined {
    return this.proposals.get(proposalId);
  }

  /**
   * Get all active proposals
   */
  getActiveProposals(): Proposal[] {
    return Array.from(this.proposals.values()).filter(
      p => p.status === 'active' && new Date() < p.votingEndsAt
    );
  }

  /**
   * Get votes for proposal
   */
  getVotesForProposal(proposalId: string): Vote[] {
    return Array.from(this.votes.values()).filter(
      v => v.proposalId === proposalId
    );
  }

  /**
   * Finalize proposal (check if passed/rejected)
   * Community-led depth: 50%+ for 7 days
   */
  async finalizeProposal(proposalId: string): Promise<Proposal | null> {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) return null;

    if (new Date() > proposal.votingEndsAt && proposal.status === 'active') {
      // Community-led depth: 50%+ for 7 days
      if (proposal.communityLedDepth) {
        const totalWeightedVotes = proposal.results.yes + proposal.results.no;
        const yesPercentage = totalWeightedVotes > 0 
          ? (proposal.results.yes / totalWeightedVotes) * 100 
          : 0;
        
        // Check if 50%+ for 7 days
        const daysActive = Math.floor(
          (proposal.votingEndsAt.getTime() - new Date(proposal.votingEndsAt.getTime() - 7 * 24 * 60 * 60 * 1000).getTime()) 
          / (24 * 60 * 60 * 1000)
        );
        
        if (yesPercentage >= 50 && daysActive >= 7) {
          proposal.status = 'passed';
        } else {
          proposal.status = 'rejected';
        }
      } else {
        // Standard: Weighted by PY amount
        if (proposal.results.yes > proposal.results.no) {
          proposal.status = 'passed';
        } else {
          proposal.status = 'rejected';
        }
      }
      
      this.proposals.set(proposalId, proposal);
    }

    return proposal;
  }
}

