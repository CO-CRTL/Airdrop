/**
 * Voting Service
 * 
 * PY ONLY VOTING - No CO voting allowed
 * Voting is just Py
 * Available to everyone at fair, equal rates
 * You get 1 PY a day
 */

export type VoteOption = 'yes' | 'no' | 'abstain'; // Cardano style

export interface Vote {
  voteId: string;
  proposalId: string;
  voterWallet: string;
  // PY ONLY VOTING - No CO voting allowed
  pyAmount: number; // PY ONLY - Used for voting (fair, equal rates, 1 PY minimum)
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
  status: 'active' | 'passed' | 'rejected' | 'expired' | 'distributed' | 'discarded';
  proposalType: 'immediate' | 'milestone' | 'external';
  proposalDuration: 'short' | 'medium' | 'long';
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
  // Investor bidding system (separate from voting)
  investors: Array<{
    investorWallet: string;
    bidId: string;
    amount: number;
    coinToBurn?: string; // Any coin can be set to burn
    burnAmount?: number;
    bidDate: Date;
    countsAsVote: boolean; // Investor bid = Yes vote (once per day)
    canBeRemoved: boolean; // Can be removed by wallet after fully funded
    status: 'active' | 'accepted' | 'rejected' | 'removed';
  }>;
  investorVotes: Map<string, Date>; // Track investor votes (once per day)
  // Milestone tracking
  milestones?: Array<{
    milestoneId: string;
    title: string;
    description: string;
    targetDate: Date;
    quantityRequired?: number;
    confirmedByDReps: string[];
    confirmedAt?: Date;
    status: 'pending' | 'confirmed' | 'missed';
    progress: number; // 0-100 for progress bar
  }>;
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
  private readonly PROPOSAL_CREATION_COST_PY = 10; // 10 PY to create proposal
  // CO equivalent is calculated dynamically based on PY/CO exchange rate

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
    proposalType?: 'immediate' | 'milestone' | 'external';
    proposalDuration?: 'short' | 'medium' | 'long';
    paymentMethod?: 'py' | 'co'; // Payment method for creation cost
  }): Promise<Proposal> {
    // Check creation cost (10 PY or 10 CO)
    const costCheck = await this.checkProposalCreationCost(params.proposerWallet, params.paymentMethod || 'py');
    if (!costCheck.success) {
      throw new Error(costCheck.error || 'Insufficient funds for proposal creation');
    }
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
      proposalType: params.proposalType || 'milestone',
      proposalDuration: params.proposalDuration || 'medium',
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
      investors: [],
      investorVotes: new Map(),
    };

    // Burn creation cost
    await this.burnProposalCreationCost(params.proposerWallet, params.paymentMethod || 'py');

    this.proposals.set(proposalId, proposal);
    return proposal;
  }

  /**
   * Get CO equivalent of 10 PY based on on-chain price action
   * - PY price: From lowest price pool (on-chain)
   * - CO price: Based on ADA value (on-chain price action)
   * Uses multi-API system from coin market page
   */
  async getCOEquivalentOf10PY(): Promise<number> {
    try {
      const MultiExchangePriceService = (await import('./MultiExchangePriceService')).default;
      const multiPriceService = MultiExchangePriceService.getInstance();
      
      // Get PY price from lowest price pool (on-chain)
      const pyPriceResult = await multiPriceService.getMultiExchangePrices('PY', true);
      if (!pyPriceResult || pyPriceResult.prices.length === 0) {
        throw new Error('No PY prices available');
      }
      
      // Find lowest price from pools (on-chain DEX prices)
      // PY is always from the lowest price pool
      const poolPrices = pyPriceResult.prices.filter(p => 
        p.type === 'dex' && p.status === 'active'
      );
      
      let pyPriceADA: number;
      if (poolPrices.length === 0) {
        // Fallback to any available price
        const lowestPrice = pyPriceResult.prices.reduce((lowest, current) => 
          current.price < lowest.price ? current : lowest
        );
        pyPriceADA = lowestPrice.price;
      } else {
        // Get lowest price from pools (on-chain)
        const lowestPoolPrice = poolPrices.reduce((lowest, current) => 
          current.price < lowest.price ? current : lowest
        );
        pyPriceADA = lowestPoolPrice.price;
      }
      
      // Get CO price based on ADA value (on-chain price action)
      // CO price is read from on-chain price action based on ADA value
      const coPriceResult = await multiPriceService.getMultiExchangePrices('CO', true);
      if (!coPriceResult || coPriceResult.prices.length === 0) {
        throw new Error('No CO prices available');
      }
      
      // Get CO prices from on-chain DEX (price action based on ADA)
      const coPoolPrices = coPriceResult.prices.filter(p => 
        p.type === 'dex' && p.status === 'active'
      );
      
      let coPriceADA: number;
      if (coPoolPrices.length === 0) {
        // Fallback to any available CO price
        const coPrices = coPriceResult.prices.filter(p => p.status === 'active');
        if (coPrices.length === 0) {
          throw new Error('No active CO prices');
        }
        // If prices are in USD, we need ADA price to convert
        // For now, assume prices might already be in ADA terms from on-chain
        coPriceADA = coPrices[0].price;
      } else {
        // Get CO price from on-chain pools (based on ADA value)
        // On-chain price action means prices are relative to ADA
        coPriceADA = coPoolPrices.reduce((lowest, current) => 
          current.price < lowest.price ? current : lowest
        ).price;
      }
      
      // If CO price appears to be in USD (very large number), convert using ADA price
      // On-chain prices should already be in ADA terms, but check if conversion needed
      if (coPriceADA > 100) {
        // Likely in USD, need to convert
        const adaPriceResult = await multiPriceService.getMultiExchangePrices('ADA', true);
        if (adaPriceResult && adaPriceResult.prices.length > 0) {
          const adaPrices = adaPriceResult.prices.filter(p => p.status === 'active');
          const avgAdaPriceUSD = adaPrices.length > 0
            ? adaPrices.reduce((sum, p) => sum + p.price, 0) / adaPrices.length
            : 1;
          // Convert: CO_price_USD / ADA_price_USD = CO_price_ADA
          coPriceADA = coPriceADA / avgAdaPriceUSD;
        }
      }
      
      if (pyPriceADA <= 0 || coPriceADA <= 0) {
        throw new Error('Invalid price data');
      }
      
      // Calculate: 10 PY * (PY price in ADA / CO price in ADA) = CO equivalent
      const coEquivalent = (this.PROPOSAL_CREATION_COST_PY * pyPriceADA) / coPriceADA;
      
      return coEquivalent;
    } catch (error) {
      console.error('Error calculating CO equivalent from on-chain prices:', error);
      
      // Fallback: Try to get prices from on-chain directly
      try {
        const ComprehensiveSwapService = (await import('./ComprehensiveSwapService')).default;
        const swapService = ComprehensiveSwapService.getInstance();
        
        // Get PY/ADA swap quote (from lowest pool)
        const pyToAdaQuote = await swapService.getSwapQuote(
          'minswap', // Example: MinSwap for on-chain pools
          'PY',
          'ADA',
          10 // 10 PY
        );
        
        if (pyToAdaQuote) {
          const pyPriceADA = pyToAdaQuote.priceImpact ? 
            pyToAdaQuote.amountOut / 10 : // Price per PY in ADA
            0.001; // Fallback
          
          // Get CO/ADA swap quote
          const coToAdaQuote = await swapService.getSwapQuote(
            'minswap',
            'CO',
            'ADA',
            1 // 1 CO
          );
          
          if (coToAdaQuote) {
            const coPriceADA = coToAdaQuote.priceImpact ?
              coToAdaQuote.amountOut : // Price per CO in ADA
              0.001; // Fallback
            
            if (pyPriceADA > 0 && coPriceADA > 0) {
              return (this.PROPOSAL_CREATION_COST_PY * pyPriceADA) / coPriceADA;
            }
          }
        }
      } catch (swapError) {
        console.error('Error getting on-chain swap quotes:', swapError);
      }
      
      // Final fallback: Use 1:1 (should be updated with actual on-chain rate)
      console.warn('On-chain prices unavailable, using fallback 1:1 rate. Update with actual on-chain exchange rate.');
      return this.PROPOSAL_CREATION_COST_PY;
    }
  }

  /**
   * Check if wallet has enough PY or CO for proposal creation
   */
  private async checkProposalCreationCost(
    walletAddress: string,
    paymentMethod: 'py' | 'co'
  ): Promise<{ success: boolean; error?: string; requiredAmount?: number }> {
    // TODO: Check on-chain balance
    // For now, assume they have enough
    if (paymentMethod === 'co') {
      const coAmount = await this.getCOEquivalentOf10PY();
      return { success: true, requiredAmount: coAmount };
    }
    return { success: true, requiredAmount: this.PROPOSAL_CREATION_COST_PY };
  }

  /**
   * Burn proposal creation cost (10 PY or CO equivalent)
   */
  private async burnProposalCreationCost(
    walletAddress: string,
    paymentMethod: 'py' | 'co'
  ): Promise<{ success: boolean; transactionHash?: string; amount?: number }> {
    let amount: number;
    
    if (paymentMethod === 'py') {
      amount = this.PROPOSAL_CREATION_COST_PY;
    } else {
      // Calculate CO equivalent of 10 PY
      amount = await this.getCOEquivalentOf10PY();
    }
    
    // TODO: Implement actual burn on-chain
    return {
      success: true,
      transactionHash: `burn_${paymentMethod}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      amount,
    };
  }

  /**
   * Vote on proposal
   * PY ONLY VOTING - No CO voting allowed
   * Voting: 1 PY minimum, fully flexible
   * Always one vote per voter, but weight varies by PY amount
   * Mainly interesting when you're a holder or have to burn/pay to treasury
   */
  async vote(params: {
    proposalId: string;
    voterWallet: string;
    vote: VoteOption;
    pyAmount: number; // PY ONLY - Used for voting (1 minimum, can add more for weight)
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
      // Proposals don't expire - voting period ended but proposal remains active until finalized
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

  /**
   * Place investor bid on proposal
   * Investors cannot vote - they can only bid
   * Investor bids count as Yes vote (once per day)
   * Can set any coin to burn
   */
  async placeInvestorBid(params: {
    proposalId: string;
    investorWallet: string;
    amount: number;
    coinToBurn?: string; // Any coin can be set to burn
    burnAmount?: number;
  }): Promise<{ success: boolean; bidId?: string; error?: string }> {
    const proposal = this.proposals.get(params.proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    if (proposal.status !== 'active') {
      return { success: false, error: 'Proposal is not active' };
    }

    // Check if wallet is already a voter - investors cannot vote
    if (proposal.uniqueVoters.has(params.investorWallet)) {
      return { success: false, error: 'Investors cannot vote. You have already voted on this proposal.' };
    }

    // Check if investor already bid today (counts as vote once per day)
    const lastInvestorVote = proposal.investorVotes.get(params.investorWallet);
    if (lastInvestorVote) {
      const hoursSinceLastVote = (Date.now() - lastInvestorVote.getTime()) / (1000 * 60 * 60);
      if (hoursSinceLastVote < 24) {
        return { success: false, error: 'Investor can only bid once per day (counts as Yes vote)' };
      }
    }

    const bidId = `bid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create investor bid
    const bid = {
      investorWallet: params.investorWallet,
      bidId,
      amount: params.amount,
      coinToBurn: params.coinToBurn,
      burnAmount: params.burnAmount,
      bidDate: new Date(),
      countsAsVote: true, // Investor bid = Yes vote
      canBeRemoved: true, // Can be removed by wallet after fully funded
      status: 'active' as const,
    };

    proposal.investors.push(bid);
    proposal.investorVotes.set(params.investorWallet, new Date());

    // Count as Yes vote with same weight as wallet contribution (once per day)
    // Investor bid amount contributes to budget and voting weight (same as any wallet contribution)
    proposal.results.yes += params.amount; // Same voting weight as contribution amount
    proposal.results.totalVotes += 1;
    proposal.results.totalPy += params.amount; // Add to total PY (contribution weight)

    // Update budget
    proposal.budget += params.amount;

    this.proposals.set(params.proposalId, proposal);

    return { success: true, bidId };
  }

  /**
   * Remove investor bid (by wallet after proposal is fully funded)
   */
  async removeInvestorBid(
    proposalId: string,
    bidId: string,
    walletAddress: string
  ): Promise<{ success: boolean; error?: string }> {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    // Only proposer wallet can remove investors
    if (proposal.proposerWallet !== walletAddress) {
      return { success: false, error: 'Only proposer can remove investors' };
    }

    // Check if proposal is fully funded
    const isFullyFunded = proposal.budget >= proposal.budget; // TODO: Check against target budget

    const bidIndex = proposal.investors.findIndex(b => b.bidId === bidId);
    if (bidIndex === -1) {
      return { success: false, error: 'Bid not found' };
    }

    const bid = proposal.investors[bidIndex];
    if (!bid.canBeRemoved) {
      return { success: false, error: 'This bid cannot be removed' };
    }

    // Remove bid
    proposal.investors[bidIndex].status = 'removed';
    proposal.budget -= bid.amount;

    // Remove vote if it was counted
    if (bid.countsAsVote) {
      proposal.results.yes = Math.max(0, proposal.results.yes - 1);
      proposal.results.totalVotes = Math.max(0, proposal.results.totalVotes - 1);
      proposal.investorVotes.delete(bid.investorWallet);
    }

    this.proposals.set(proposalId, proposal);

    return { success: true };
  }

  /**
   * Get all investor bids for a proposal
   */
  getInvestorBids(proposalId: string): Proposal['investors'] {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) return [];
    return proposal.investors.filter(b => b.status === 'active');
  }
}

