/**
 * On-Chain Voting Service
 * Handles PY token burning for platform rank voting
 */

export interface VotingProposal {
  id: string;
  platformId: string;
  platformName: string;
  currentRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  proposedRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  proposerId: string;
  proposerName: string;
  description: string;
  pyRequired: number;
  pyBurned: number;
  votesFor: number;
  votesAgainst: number;
  status: 'active' | 'passed' | 'failed' | 'expired';
  createdAt: Date;
  expiresAt: Date;
  passedAt?: Date;
  transactionHash?: string;
  voters: Voter[];
}

export interface Voter {
  userId: string;
  userName: string;
  pyBurned: number;
  vote: 'for' | 'against';
  timestamp: Date;
  transactionHash: string;
}

export interface VotingSession {
  id: string;
  userId: string;
  platformId: string;
  proposedRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  pyAmount: number;
  vote: 'for' | 'against';
  status: 'pending' | 'confirmed' | 'failed';
  transactionHash?: string;
  createdAt: Date;
  confirmedAt?: Date;
  gasFee: number;
  totalCost: number;
}

export interface VotingStats {
  totalProposals: number;
  activeProposals: number;
  passedProposals: number;
  failedProposals: number;
  totalPyBurned: number;
  totalVoters: number;
  averagePyPerVote: number;
  mostVotedPlatform: string;
  topVoter: string;
}

export interface PlatformVotingHistory {
  platformId: string;
  platformName: string;
  totalProposals: number;
  successfulRankChanges: number;
  totalPyBurned: number;
  currentRank: string;
  rankHistory: Array<{
    fromRank: string;
    toRank: string;
    pyBurned: number;
    timestamp: Date;
    proposalId: string;
  }>;
}

class OnChainVotingService {
  private static instance: OnChainVotingService;
  private proposals: Map<string, VotingProposal> = new Map();
  private votingSessions: Map<string, VotingSession> = new Map();
  private userVotes: Map<string, string[]> = new Map(); // userId -> proposalIds
  private platformHistory: Map<string, PlatformVotingHistory> = new Map();

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): OnChainVotingService {
    if (!OnChainVotingService.instance) {
      OnChainVotingService.instance = new OnChainVotingService();
    }
    return OnChainVotingService.instance;
  }

  /**
   * Initialize the voting service
   */
  private initializeService(): void {
    console.log('On-Chain Voting Service initialized');
    this.createSampleProposals();
  }

  /**
   * Create sample proposals for demonstration
   */
  private createSampleProposals(): void {
    const sampleProposals = [
      {
        id: 'prop_1',
        platformId: 'youtube',
        platformName: 'YouTube',
        currentRank: 'diamond',
        proposedRank: 'diamond',
        proposerId: 'user_1',
        proposerName: 'Platform Advocate',
        description: 'Maintain YouTube at Diamond rank due to excellent performance',
        pyRequired: 1000,
        pyBurned: 2500,
        votesFor: 15,
        votesAgainst: 3,
        status: 'active' as const,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        voters: []
      },
      {
        id: 'prop_2',
        platformId: 'rumble',
        platformName: 'Rumble',
        currentRank: 'gold',
        proposedRank: 'platinum',
        proposerId: 'user_2',
        proposerName: 'Rumble Supporter',
        description: 'Upgrade Rumble to Platinum rank for improved features and reliability',
        pyRequired: 2000,
        pyBurned: 1200,
        votesFor: 8,
        votesAgainst: 5,
        status: 'active' as const,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
        voters: []
      }
    ];

    sampleProposals.forEach(proposal => {
      this.proposals.set(proposal.id, proposal as VotingProposal);
    });
  }

  /**
   * Create a new voting proposal
   */
  public async createProposal(
    platformId: string,
    proposedRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond',
    proposerId: string,
    proposerName: string,
    description: string,
    pyAmount: number
  ): Promise<{
    success: boolean;
    proposalId?: string;
    error?: string;
  }> {
    try {
      const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const platformName = this.getPlatformName(platformId);
      const currentRank = this.getCurrentPlatformRank(platformId);
      
      // Calculate required PY based on rank change
      const pyRequired = this.calculateRequiredPy(currentRank, proposedRank);
      
      if (pyAmount < pyRequired) {
        return {
          success: false,
          error: `Insufficient PY amount. Required: ${pyRequired}, Provided: ${pyAmount}`
        };
      }

      // Create proposal
      const proposal: VotingProposal = {
        id: proposalId,
        platformId,
        platformName,
        currentRank,
        proposedRank,
        proposerId,
        proposerName,
        description,
        pyRequired,
        pyBurned: pyAmount,
        votesFor: 1, // Proposer automatically votes for
        votesAgainst: 0,
        status: 'active',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        voters: [{
          userId: proposerId,
          userName: proposerName,
          pyBurned: pyAmount,
          vote: 'for',
          timestamp: new Date(),
          transactionHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        }]
      };

      this.proposals.set(proposalId, proposal);

      // Add to user votes
      const userVotes = this.userVotes.get(proposerId) || [];
      userVotes.push(proposalId);
      this.userVotes.set(proposerId, userVotes);

      // Record transaction
      const transactionHash = await this.burnPyTokens(proposerId, pyAmount, proposalId);

      return {
        success: true,
        proposalId
      };

    } catch (error) {
      console.error('Create proposal error:', error);
      return {
        success: false,
        error: 'Failed to create proposal'
      };
    }
  }

  /**
   * Vote on a proposal
   */
  public async voteOnProposal(
    proposalId: string,
    userId: string,
    userName: string,
    vote: 'for' | 'against',
    pyAmount: number
  ): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      const proposal = this.proposals.get(proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      if (proposal.status !== 'active') {
        return { success: false, error: 'Proposal is not active' };
      }

      if (proposal.expiresAt < new Date()) {
        proposal.status = 'expired';
        this.proposals.set(proposalId, proposal);
        return { success: false, error: 'Proposal has expired' };
      }

      // Check if user already voted
      const hasVoted = proposal.voters.some(voter => voter.userId === userId);
      if (hasVoted) {
        return { success: false, error: 'User has already voted on this proposal' };
      }

      // Calculate minimum PY required for vote
      const minPyRequired = this.calculateMinVotePy(proposal.currentRank, proposal.proposedRank);
      if (pyAmount < minPyRequired) {
        return {
          success: false,
          error: `Minimum PY required: ${minPyRequired}, Provided: ${pyAmount}`
        };
      }

      // Create voting session
      const sessionId = `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const gasFee = this.calculateGasFee(pyAmount);
      const totalCost = pyAmount + gasFee;

      const votingSession: VotingSession = {
        id: sessionId,
        userId,
        platformId: proposal.platformId,
        proposedRank: proposal.proposedRank,
        pyAmount,
        vote,
        status: 'pending',
        createdAt: new Date(),
        gasFee,
        totalCost
      };

      this.votingSessions.set(sessionId, votingSession);

      // Process the vote
      const result = await this.processVote(sessionId, proposalId, pyAmount);

      if (result.success) {
        // Update proposal
        proposal.pyBurned += pyAmount;
        if (vote === 'for') {
          proposal.votesFor += 1;
        } else {
          proposal.votesAgainst += 1;
        }

        proposal.voters.push({
          userId,
          userName,
          pyBurned: pyAmount,
          vote,
          timestamp: new Date(),
          transactionHash: result.transactionId!
        });

        this.proposals.set(proposalId, proposal);

        // Add to user votes
        const userVotes = this.userVotes.get(userId) || [];
        userVotes.push(proposalId);
        this.userVotes.set(userId, userVotes);

        // Check if proposal should be resolved
        this.checkProposalResolution(proposalId);
      }

      return result;

    } catch (error) {
      console.error('Vote on proposal error:', error);
      return {
        success: false,
        error: 'Failed to vote on proposal'
      };
    }
  }

  /**
   * Process vote transaction
   */
  private async processVote(
    sessionId: string,
    proposalId: string,
    pyAmount: number
  ): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      const session = this.votingSessions.get(sessionId);
      if (!session) {
        return { success: false, error: 'Voting session not found' };
      }

      // Mock blockchain transaction
      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update session
      session.status = 'confirmed';
      session.transactionHash = transactionId;
      session.confirmedAt = new Date();
      this.votingSessions.set(sessionId, session);

      // Mock PY burning
      console.log(`🔥 BURNING ${pyAmount} PY tokens for proposal ${proposalId}`);
      console.log(`Transaction ID: ${transactionId}`);

      return {
        success: true,
        transactionId
      };

    } catch (error) {
      console.error('Process vote error:', error);
      return {
        success: false,
        error: 'Failed to process vote'
      };
    }
  }

  /**
   * Check if proposal should be resolved
   */
  private checkProposalResolution(proposalId: string): void {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) return;

    const totalVotes = proposal.votesFor + proposal.votesAgainst;
    const requiredVotes = this.calculateRequiredVotes(proposal.currentRank, proposal.proposedRank);
    const requiredPy = this.calculateRequiredPy(proposal.currentRank, proposal.proposedRank);

    // Check if proposal should pass
    if (totalVotes >= requiredVotes && proposal.pyBurned >= requiredPy) {
      if (proposal.votesFor > proposal.votesAgainst) {
        proposal.status = 'passed';
        proposal.passedAt = new Date();
        proposal.transactionHash = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Update platform rank
        this.updatePlatformRank(proposal.platformId, proposal.proposedRank);
        
        // Record in platform history
        this.recordPlatformRankChange(proposal);
      } else {
        proposal.status = 'failed';
      }
    }

    this.proposals.set(proposalId, proposal);
  }

  /**
   * Update platform rank
   */
  private updatePlatformRank(platformId: string, newRank: string): void {
    // This would integrate with PlatformRankingService
    console.log(`Updating ${platformId} rank to ${newRank}`);
  }

  /**
   * Record platform rank change
   */
  private recordPlatformRankChange(proposal: VotingProposal): void {
    let history = this.platformHistory.get(proposal.platformId);
    if (!history) {
      history = {
        platformId: proposal.platformId,
        platformName: proposal.platformName,
        totalProposals: 0,
        successfulRankChanges: 0,
        totalPyBurned: 0,
        currentRank: proposal.currentRank,
        rankHistory: []
      };
    }

    history.totalProposals += 1;
    history.successfulRankChanges += 1;
    history.totalPyBurned += proposal.pyBurned;
    history.currentRank = proposal.proposedRank;
    history.rankHistory.push({
      fromRank: proposal.currentRank,
      toRank: proposal.proposedRank,
      pyBurned: proposal.pyBurned,
      timestamp: new Date(),
      proposalId: proposal.id
    });

    this.platformHistory.set(proposal.platformId, history);
  }

  /**
   * Calculate required PY for rank change
   */
  private calculateRequiredPy(
    currentRank: string,
    proposedRank: string
  ): number {
    const rankValues = {
      bronze: 0,
      silver: 1,
      gold: 2,
      platinum: 3,
      diamond: 4
    };

    const currentValue = rankValues[currentRank as keyof typeof rankValues] || 0;
    const proposedValue = rankValues[proposedRank as keyof typeof rankValues] || 0;

    if (proposedValue <= currentValue) {
      return 100; // Minimum for downgrade
    }

    const rankDifference = proposedValue - currentValue;
    const basePy = 500; // Base PY per rank level
    return basePy * Math.pow(2, rankDifference - 1);
  }

  /**
   * Calculate minimum PY required for vote
   */
  private calculateMinVotePy(currentRank: string, proposedRank: string): number {
    const requiredPy = this.calculateRequiredPy(currentRank, proposedRank);
    return Math.max(100, Math.floor(requiredPy * 0.1)); // 10% of required PY or 100 minimum
  }

  /**
   * Calculate required votes for resolution
   */
  private calculateRequiredVotes(currentRank: string, proposedRank: string): number {
    const rankValues = {
      bronze: 0,
      silver: 1,
      gold: 2,
      platinum: 3,
      diamond: 4
    };

    const currentValue = rankValues[currentRank as keyof typeof rankValues] || 0;
    const proposedValue = rankValues[proposedRank as keyof typeof rankValues] || 0;

    if (proposedValue <= currentValue) {
      return 5; // Minimum votes for downgrade
    }

    const rankDifference = proposedValue - currentValue;
    return 5 + (rankDifference * 5); // 5, 10, 15, 20 votes
  }

  /**
   * Calculate gas fee
   */
  private calculateGasFee(pyAmount: number): number {
    return Math.max(10, Math.floor(pyAmount * 0.02)); // 2% gas fee, minimum 10 PY
  }

  /**
   * Burn PY tokens
   */
  private async burnPyTokens(
    userId: string,
    amount: number,
    proposalId: string
  ): Promise<string> {
    // Mock PY burning
    const transactionHash = `burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.log(`🔥 BURNING ${amount} PY tokens for proposal ${proposalId}`);
    console.log(`Transaction Hash: ${transactionHash}`);
    return transactionHash;
  }

  /**
   * Get platform name
   */
  private getPlatformName(platformId: string): string {
    const platformNames: { [key: string]: string } = {
      'youtube': 'YouTube',
      'xbox': 'Xbox',
      'playstation': 'PlayStation',
      'steam': 'Steam',
      'nfl': 'NFL',
      'nba': 'NBA',
      'discord': 'Discord',
      'telegram': 'Telegram'
    };
    return platformNames[platformId] || platformId;
  }

  /**
   * Get current platform rank
   */
  private getCurrentPlatformRank(platformId: string): 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' {
    // This would integrate with PlatformRankingService
    const defaultRanks: { [key: string]: string } = {
      'youtube': 'diamond',
      'xbox': 'diamond',
      'playstation': 'diamond',
      'steam': 'platinum',
      'nfl': 'diamond',
      'nba': 'diamond',
      'discord': 'platinum',
      'telegram': 'gold'
    };
    return (defaultRanks[platformId] || 'bronze') as any;
  }

  /**
   * Get active proposals
   */
  public getActiveProposals(): VotingProposal[] {
    return Array.from(this.proposals.values())
      .filter(proposal => proposal.status === 'active')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get proposal by ID
   */
  public getProposal(proposalId: string): VotingProposal | undefined {
    return this.proposals.get(proposalId);
  }

  /**
   * Get user's voting history
   */
  public getUserVotingHistory(userId: string): VotingProposal[] {
    const userProposalIds = this.userVotes.get(userId) || [];
    return userProposalIds
      .map(id => this.proposals.get(id))
      .filter(proposal => proposal !== undefined) as VotingProposal[];
  }

  /**
   * Get voting statistics
   */
  public getVotingStats(): VotingStats {
    const allProposals = Array.from(this.proposals.values());
    const allVoters = new Set<string>();
    
    allProposals.forEach(proposal => {
      proposal.voters.forEach(voter => allVoters.add(voter.userId));
    });

    const totalPyBurned = allProposals.reduce((sum, proposal) => sum + proposal.pyBurned, 0);
    const totalVotes = allProposals.reduce((sum, proposal) => sum + proposal.votesFor + proposal.votesAgainst, 0);
    const averagePyPerVote = totalVotes > 0 ? totalPyBurned / totalVotes : 0;

    // Find most voted platform
    const platformVotes: { [key: string]: number } = {};
    allProposals.forEach(proposal => {
      platformVotes[proposal.platformId] = (platformVotes[proposal.platformId] || 0) + proposal.votesFor + proposal.votesAgainst;
    });
    const mostVotedPlatform = Object.keys(platformVotes).reduce((a, b) => 
      platformVotes[a] > platformVotes[b] ? a : b, 'none'
    );

    // Find top voter
    const voterPy: { [key: string]: number } = {};
    allProposals.forEach(proposal => {
      proposal.voters.forEach(voter => {
        voterPy[voter.userId] = (voterPy[voter.userId] || 0) + voter.pyBurned;
      });
    });
    const topVoter = Object.keys(voterPy).reduce((a, b) => 
      voterPy[a] > voterPy[b] ? a : b, 'none'
    );

    return {
      totalProposals: allProposals.length,
      activeProposals: allProposals.filter(p => p.status === 'active').length,
      passedProposals: allProposals.filter(p => p.status === 'passed').length,
      failedProposals: allProposals.filter(p => p.status === 'failed').length,
      totalPyBurned,
      totalVoters: allVoters.size,
      averagePyPerVote,
      mostVotedPlatform,
      topVoter
    };
  }

  /**
   * Get platform voting history
   */
  public getPlatformVotingHistory(platformId: string): PlatformVotingHistory | undefined {
    return this.platformHistory.get(platformId);
  }

  /**
   * Get all platform voting histories
   */
  public getAllPlatformVotingHistories(): PlatformVotingHistory[] {
    return Array.from(this.platformHistory.values());
  }
}

export default OnChainVotingService;
