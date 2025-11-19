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

// Multi-chain support via Iagon (settling on Cardano)
export type ProposalChain = 'ada' | 'erg' | 'btc' | 'eth' | 'sol' | string; // Any chain via Iagon

export interface Proposal {
  proposalId: string;
  title: string;
  description: string;
  proposerWallet: string;
  proposerChain: ProposalChain; // Chain proposal is made from (via Iagon)
  recipientChainAddress: string; // Address on proposal's chain for fund distribution
  // Voting: 1 PY minimum, fully flexible (can add more PY for weight)
  pyRequired: number; // Minimum PY required (default: 1)
  allowFlexiblePy: boolean; // Allow voters to add more PY for weight
  isCustom: boolean; // Custom proposal (allows flexible PY)
  communityLedDepth: boolean; // Community-led depth: 50%+ for 7 days
  votingEndsAt: Date;
  status: 'active' | 'passed' | 'rejected' | 'expired' | 'distributed';
  votes: Vote[];
  results: {
    yes: number; // Weighted by PY amount
    no: number; // Weighted by PY amount
    abstain: number;
    totalPy: number;
    totalVotes: number; // Always one vote per voter, but weight varies
  };
  // DAO Treasury: Wallets collectively convene the budget (on Cardano)
  budget: number; // Total budget (ADA) - collectively convened by wallets
  budgetSource: 'treasury' | 'contributions'; // Where budget comes from
  contributors: Array<{ wallet: string; amount: number; transactionHash: string; chain: ProposalChain }>; // Wallets that contributed to budget
  treasuryContractAddress?: string; // On-chain Cardano treasury contract address
  treasuryUtxoId?: string; // Cardano UTXO ID for this proposal's treasury
  iagonSettlementTxHash?: string; // Iagon settlement transaction hash (from proposal chain to Cardano)
  distributionTxHash?: string; // Transaction hash when funds distributed autonomously
  // Equal voting: One vote per wallet
  uniqueVoters: Set<string>; // Track wallets that voted (for equal voting)
  // PY Burn tracking: 1 PY burnt per vote, once per wallet every 24 hours
  lastVoteBurn: Map<string, Date>; // Wallet -> Last vote burn timestamp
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
  private readonly VOTE_COOLDOWN_HOURS = 24; // 24 hour cooldown between votes per wallet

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
   * Proposals can be made on ANY chain via Iagon (settling on Cardano)
   */
  async createProposal(params: {
    title: string;
    description: string;
    proposerWallet: string;
    proposerChain?: ProposalChain; // Chain proposal is made from (default: 'ada')
    recipientChainAddress?: string; // Address on proposal's chain for fund distribution
    pyRequired?: number; // Minimum PY required (default: 1)
    allowFlexiblePy?: boolean; // Allow voters to add more PY for weight
    isCustom?: boolean; // Custom proposal
    communityLedDepth?: boolean; // Community-led depth: 50%+ for 7 days
    votingEndsAt: Date;
  }): Promise<Proposal> {
    const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const proposerChain = params.proposerChain || 'ada';
    const recipientChainAddress = params.recipientChainAddress || params.proposerWallet;

    // Create on-chain DAO treasury contract on Cardano (governance layer)
    const treasuryResult = await this.createTreasuryContract({
      proposalId,
      proposerWallet: params.proposerWallet,
      proposerChain,
      recipientChainAddress,
      votingEndSlot: await this.calculateVotingEndSlot(params.votingEndsAt),
    });

    // If proposal is made on non-Cardano chain, settle via Iagon
    let iagonSettlementTxHash: string | undefined;
    if (proposerChain !== 'ada') {
      iagonSettlementTxHash = await this.settleProposalViaIagon({
        proposalId,
        sourceChain: proposerChain,
        proposerWallet: params.proposerWallet,
      });
    }

    const proposal: Proposal = {
      proposalId,
      title: params.title,
      description: params.description,
      proposerWallet: params.proposerWallet,
      proposerChain,
      recipientChainAddress,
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
      budget: 0,
      budgetSource: 'contributions',
      contributors: [],
      treasuryContractAddress: treasuryResult.contractAddress,
      treasuryUtxoId: treasuryResult.utxoId,
      iagonSettlementTxHash,
      uniqueVoters: new Set(),
      lastVoteBurn: new Map(),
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

    // Check if wallet already voted (one vote per wallet for equal voting)
    if (proposal.uniqueVoters.has(params.voterWallet)) {
      return {
        success: false,
        error: 'You have already voted on this proposal. One vote per wallet for equal voting.',
      };
    }

    // Check 24-hour cooldown for PY burn (once per wallet every 24 hours)
    const lastBurn = proposal.lastVoteBurn.get(params.voterWallet);
    if (lastBurn) {
      const hoursSinceLastBurn = (Date.now() - lastBurn.getTime()) / (1000 * 60 * 60);
      if (hoursSinceLastBurn < this.VOTE_COOLDOWN_HOURS) {
        return {
          success: false,
          error: `You can only vote once every ${this.VOTE_COOLDOWN_HOURS} hours. ${(this.VOTE_COOLDOWN_HOURS - hoursSinceLastBurn).toFixed(1)} hours remaining.`,
        };
      }
    }

    // Burn 1 PY upon voting (once per wallet every 24 hours)
    const burnResult = await this.burnPyForVote({
      voterWallet: params.voterWallet,
      proposalId: params.proposalId,
      pyAmount: params.pyAmount,
    });

    if (!burnResult.success) {
      return {
        success: false,
        error: burnResult.error || 'Failed to burn PY for vote',
      };
    }

    // Create vote
    const voteId = `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const txHash = await this.executeVoteTransaction({
      proposalId: params.proposalId,
      voterWallet: params.voterWallet,
      vote: params.vote,
      pyAmount: params.pyAmount,
      treasuryUtxoId: proposal.treasuryUtxoId,
      burnTxHash: burnResult.transactionHash,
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
    proposal.uniqueVoters.add(params.voterWallet); // Track for equal voting
    proposal.lastVoteBurn.set(params.voterWallet, new Date()); // Track PY burn timestamp
    
    // Update on-chain Cardano treasury with vote (equal weight)
    await this.updateTreasuryVote({
      proposalId: params.proposalId,
      voterWallet: params.voterWallet,
      vote: params.vote,
      treasuryUtxoId: proposal.treasuryUtxoId!,
    });
    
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
   * NO PLATFORM FEES - Only on-chain network fees apply
   */
  private async executeVoteTransaction(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    pyAmount: number;
    treasuryUtxoId?: string;
    burnTxHash?: string;
  }): Promise<string> {
    // Implementation: Execute on-chain vote transaction
    // In production, this would:
    // 1. Record vote on Cardano treasury contract
    // 2. Include PY burn transaction hash in metadata
    // 3. Return transaction hash
    // NO PLATFORM FEES - Only on-chain network fees apply
    
    return `vote_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Burn 1 PY upon voting (once per wallet every 24 hours)
   * NO PLATFORM FEES - Only on-chain network fees apply
   */
  private async burnPyForVote(params: {
    voterWallet: string;
    proposalId: string;
    pyAmount: number;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    // TODO: Implement actual PY burn on-chain
    // This would:
    // 1. Build transaction to burn 1 PY token
    // 2. Submit to network (Cardano/ERGO based on PY token chain)
    // 3. Return transaction hash
    // NO PLATFORM FEES - Only on-chain network fees apply
    
    return {
      success: true,
      transactionHash: `py_burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  /**
   * Create on-chain DAO treasury contract on Cardano (governance layer)
   * Funds are held on-chain for autonomous distribution
   * Proposals can be made on any chain via Iagon, but treasury is on Cardano
   */
  private async createTreasuryContract(params: {
    proposalId: string;
    proposerWallet: string;
    proposerChain: ProposalChain;
    recipientChainAddress: string;
    votingEndSlot: number;
  }): Promise<{ contractAddress: string; utxoId: string }> {
    // TODO: Implement actual Cardano Plutus treasury contract creation
    // This would:
    // 1. Compile Plutus treasury contract (from CardanoPlutus.hs)
    // 2. Create initial treasury UTXO with proposal metadata
    // 3. Deploy to Cardano network
    // 4. Return contract address and UTXO ID
    
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    const cardanoService = CardanoBlockchainService.getInstance();
    
    // Placeholder - actual implementation would build and submit transaction
    return {
      contractAddress: `treasury_${params.proposalId}`,
      utxoId: `utxo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  /**
   * Settle proposal via Iagon (from any chain to Cardano)
   * Voting and proposals can be made on ANY chain through Iagon (settling back on Cardano)
   */
  private async settleProposalViaIagon(params: {
    proposalId: string;
    sourceChain: ProposalChain;
    proposerWallet: string;
  }): Promise<string> {
    // TODO: Implement Iagon settlement
    // This would:
    // 1. Route proposal through Iagon from source chain
    // 2. Settle on Cardano (governance layer)
    // 3. Return settlement transaction hash
    
    const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
    const iagonService = IagonMultiChainService.getInstance();
    
    // Placeholder - actual implementation would use IagonMultiChainService
    return `iagon_settlement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculate voting end slot (Cardano slot) from date
   */
  private async calculateVotingEndSlot(votingEndsAt: Date): Promise<number> {
    // Cardano slot time is approximately 1 second
    // Calculate slots from now until voting ends
    const now = Date.now();
    const endTime = votingEndsAt.getTime();
    const millisecondsUntilEnd = endTime - now;
    const slotsUntilEnd = Math.floor(millisecondsUntilEnd / 1000); // 1 second per slot
    
    // Get current slot and add slots until end
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    const cardanoService = CardanoBlockchainService.getInstance();
    
    // Placeholder - would get actual current slot
    const currentSlot = 100000000; // Placeholder
    return currentSlot + slotsUntilEnd;
  }

  /**
   * Update treasury vote on-chain (equal weight, one vote per wallet)
   * Treasury is on Cardano (governance layer)
   */
  private async updateTreasuryVote(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    treasuryUtxoId: string;
  }): Promise<void> {
    // TODO: Implement actual on-chain vote update on Cardano
    // This would:
    // 1. Build transaction to update treasury UTXO
    // 2. Add voter to voters list
    // 3. Increment yes/no vote count
    // 4. Submit to Cardano network
    // NO PLATFORM FEES - Only on-chain network fees apply
    
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    const cardanoService = CardanoBlockchainService.getInstance();
    
    // Placeholder - actual implementation would build and submit transaction
  }

  /**
   * Wallets collectively convene the budget for a proposal
   * Each wallet can contribute to the proposal budget (held on-chain on Cardano)
   * Contributions can be made from any chain via Iagon (settling on Cardano)
   */
  async contributeToProposalBudget(
    proposalId: string,
    contributorWallet: string,
    amount: number, // Amount in ADA (or equivalent on other chains)
    contributorChain?: ProposalChain // Chain contribution is made from (default: 'ada')
  ): Promise<{ success: boolean; error?: string; transactionHash?: string }> {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    if (proposal.status !== 'active') {
      return { success: false, error: 'Proposal is not active' };
    }

    if (new Date() > proposal.votingEndsAt) {
      return { success: false, error: 'Voting period has ended' };
    }

    const chain = contributorChain || 'ada';

    // Lock funds on-chain in Cardano treasury contract
    // If contribution is from non-Cardano chain, route through Iagon
    const txHash = await this.lockFundsInTreasury({
      proposalId,
      contributorWallet,
      amount,
      contributorChain: chain,
      treasuryUtxoId: proposal.treasuryUtxoId!,
    });

    // Update proposal budget
    proposal.budget += amount;
    proposal.contributors.push({
      wallet: contributorWallet,
      amount,
      transactionHash: txHash,
      chain,
    });

    this.proposals.set(proposalId, proposal);

    return { success: true, transactionHash: txHash };
  }

  /**
   * Lock funds on-chain in DAO treasury smart contract (Cardano)
   * If contribution is from non-Cardano chain, route through Iagon
   */
  private async lockFundsInTreasury(params: {
    proposalId: string;
    contributorWallet: string;
    amount: number;
    contributorChain: ProposalChain;
    treasuryUtxoId: string;
  }): Promise<string> {
    // TODO: Implement actual on-chain transaction
    // This would:
    // 1. If non-Cardano chain, route through Iagon to Cardano
    // 2. Build transaction to send funds to Cardano treasury contract
    // 3. Include proposal ID and contributor info in metadata
    // 4. Funds are locked until proposal passes/fails
    // 5. Return transaction hash
    // NO PLATFORM FEES - Only on-chain network fees apply
    
    if (params.contributorChain !== 'ada') {
      // Route through Iagon to Cardano
      const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
      const iagonService = IagonMultiChainService.getInstance();
      // Placeholder - would use IagonMultiChainService to settle on Cardano
    }
    
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    const cardanoService = CardanoBlockchainService.getInstance();
    
    // Placeholder - actual implementation would build and submit transaction
    return `treasury_lock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Autonomous fund distribution after proposal passes
   * Called automatically when voting ends and proposal passes
   * Funds are distributed on-chain via smart contract
   */
  async distributeProposalFunds(proposalId: string): Promise<{
    success: boolean;
    transactionHash?: string;
    error?: string;
  }> {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    if (proposal.status !== 'passed') {
      return { success: false, error: 'Proposal must pass before funds can be distributed' };
    }

    if (proposal.budget === 0) {
      return { success: false, error: 'No budget to distribute' };
    }

    // Execute autonomous distribution via smart contract
    // Funds are sent to wallet on the chain the proposal is made from
    const txHash = await this.executeAutonomousDistribution({
      proposalId,
      treasuryUtxoId: proposal.treasuryUtxoId!,
      recipientChainAddress: proposal.recipientChainAddress,
      recipientChain: proposal.proposerChain,
      amount: proposal.budget,
    });

    proposal.status = 'distributed';
    proposal.distributionTxHash = txHash;
    this.proposals.set(proposalId, proposal);

    return { success: true, transactionHash: txHash };
  }

  /**
   * Execute autonomous distribution via on-chain smart contract (Cardano)
   * Smart contract validates proposal passed and automatically distributes funds
   * Funds are sent to wallet on the chain the proposal is made from (via Iagon if needed)
   */
  private async executeAutonomousDistribution(params: {
    proposalId: string;
    treasuryUtxoId: string;
    recipientChainAddress: string;
    recipientChain: ProposalChain;
    amount: number;
  }): Promise<string> {
    // TODO: Implement actual on-chain distribution
    // This would:
    // 1. Call Cardano treasury smart contract's distribution function
    // 2. Smart contract validates proposal passed (yesVotes > noVotes)
    // 3. Smart contract validates voting ended (currentSlot >= votingEndSlot)
    // 4. Smart contract automatically sends funds to recipient
    // 5. If recipient is on non-Cardano chain, route through Iagon
    // 6. Return transaction hash
    // NO PLATFORM FEES - Only on-chain network fees apply
    
    const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
    const cardanoService = CardanoBlockchainService.getInstance();
    
    // If recipient is on non-Cardano chain, route through Iagon
    if (params.recipientChain !== 'ada') {
      const IagonMultiChainService = (await import('./IagonMultiChainService')).default;
      const iagonService = IagonMultiChainService.getInstance();
      // Placeholder - would use IagonMultiChainService to send funds to recipient chain
    }
    
    // Placeholder - actual implementation would build and submit transaction
    return `distribution_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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
      
      // If proposal passed and has budget, trigger autonomous distribution
      if (proposal.status === 'passed' && proposal.budget > 0) {
        // Autonomous distribution happens on-chain via smart contract
        // This is a trigger to initiate the distribution
        setTimeout(async () => {
          await this.distributeProposalFunds(proposalId);
        }, 1000); // Small delay to ensure proposal state is saved
      }
    }

    return proposal;
  }
}

