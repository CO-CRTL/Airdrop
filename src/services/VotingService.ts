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
  // Voting is just Py - available to everyone at fair, equal rates
  pyRequired: number; // Fair, equal rate for voting
  votingEndsAt: Date;
  status: 'active' | 'passed' | 'rejected' | 'expired';
  votes: Vote[];
  results: {
    yes: number;
    no: number;
    abstain: number;
    totalPy: number;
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

  // Fair, equal rates for voting (Py)
  private readonly PY_VOTING_RATE = 1; // 1 Py = 1 vote (fair, equal)

  private constructor() {}

  public static getInstance(): VotingService {
    if (!VotingService.instance) {
      VotingService.instance = new VotingService();
    }
    return VotingService.instance;
  }

  /**
   * Create proposal
   */
  async createProposal(params: {
    title: string;
    description: string;
    proposerWallet: string;
    pyRequired: number; // Fair, equal rate for voting
    votingEndsAt: Date;
  }): Promise<Proposal> {
    const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const proposal: Proposal = {
      proposalId,
      title: params.title,
      description: params.description,
      proposerWallet: params.proposerWallet,
      pyRequired: params.pyRequired,
      votingEndsAt: params.votingEndsAt,
      status: 'active',
      votes: [],
      results: {
        yes: 0,
        no: 0,
        abstain: 0,
        totalPy: 0,
      },
    };

    this.proposals.set(proposalId, proposal);
    return proposal;
  }

  /**
   * Vote on proposal
   * Voting is just Py - available to everyone at fair, equal rates
   */
  async vote(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    pyAmount: number; // Py used for voting (fair, equal rates)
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

    // Check if voter has enough Py
    // In production, this would check on-chain Py balance
    // For now, assume they have enough

    // Voting is just Py - fair, equal rates
    if (params.pyAmount < this.PY_VOTING_RATE) {
      return {
        success: false,
        error: `Minimum ${this.PY_VOTING_RATE} Py required to vote`,
      };
    }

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
    proposal.votes.push(vote);
    proposal.results[params.vote] += params.pyAmount;
    proposal.results.totalPy += params.pyAmount;
    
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
   */
  async finalizeProposal(proposalId: string): Promise<Proposal | null> {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) return null;

    if (new Date() > proposal.votingEndsAt && proposal.status === 'active') {
      // Determine if passed or rejected
      if (proposal.results.yes > proposal.results.no) {
        proposal.status = 'passed';
      } else {
        proposal.status = 'rejected';
      }
      
      this.proposals.set(proposalId, proposal);
    }

    return proposal;
  }
}

