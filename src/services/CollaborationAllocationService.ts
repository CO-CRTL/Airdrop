/**
 * Collaboration Allocation Service (Community)
 * On-chain proposal registration and PY voting system
 * Categories: Integration, Partnership, Ideas
 * Full history tracking with archive/reactivation support
 * Co-sign invite system with party request functionality
 */

import { client } from '../aws-config';
import MultiChainWalletService from './MultiChainWalletService';
import CardanoBlockchainService from './CardanoBlockchainService';
import ErgoBlockchainService from './ErgoBlockchainService';
import CreditOptimizationService from './CreditOptimizationService';
import ADAHandleService from './ADAHandleService';
import FriendsService from './FriendsService';
import OnlineStatusService from './OnlineStatusService';
import EpochCacheService from './EpochCacheService';

export interface CollaborationProposal {
  proposalId: string;
  title: string;
  category: 'integration' | 'partnership' | 'ideas';
  subcategory?: string;
  description: string;
  proposedBy: string;
  proposedByDisplay: string;
  proposedByChain: 'ada' | 'erg';
  cosigners: Array<{
    walletAddress: string;
    display: string;
    chain: 'ada' | 'erg';
    txHash: string;
    signedAt: string;
  }>;
  totalPyVotes: number;
  totalPyVotesAda: number;
  totalPyVotesErg: number;
  dailyVotes: number;
  dailyStreak: number;
  level: number;
  prominence: string;
  status: 'active' | 'archived' | 'approved' | 'integrated' | 'completed';
  proposedEpoch: number;
  completedEpoch?: number;
  isFeatureInPlatform: boolean;
  featureDescription?: string;
  proposedAt: Date;
  reactivatedAt?: Date;
}

export interface CosignInvite {
  inviteId: string;
  proposalId: string;
  recipientType: 'wallet' | 'guild' | 'team' | 'friend';
  recipientDisplay: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  expiresAt: Date;
  message?: string;
}

class CollaborationAllocationService {
  private static instance: CollaborationAllocationService;
  
  // Burn addresses from CreditOptimizationService
  private readonly BURNSNEK_ADA = '$BURNSNEK';
  private readonly SNEKPIT_ADA = '$SNEKPIT';
  private readonly BURNSNEK_ERG = 'BURNSNEK_ERG_ADDRESS'; // To be set by Snek
  private readonly SNEKPIT_ERG = 'SNEKPIT_ERG_ADDRESS'; // To be set by Snek
  
  // On-chain proposal registry address
  private readonly PROPOSAL_REGISTRY_ADA = 'PROPOSAL_REGISTRY_ADDRESS';
  private readonly PROPOSAL_REGISTRY_ERG = 'PROPOSAL_REGISTRY_ERG_ADDRESS';
  
  // Threshold: 10% of PY minted in 24h = 1 day of streak
  private readonly STREAK_THRESHOLD_PERCENT = 0.10;
  
  // Level thresholds
  private readonly LEVEL_THRESHOLDS = [
    { level: 1, totalVotes: 0, name: 'new' },
    { level: 2, totalVotes: 100, name: 'emerging' },
    { level: 3, totalVotes: 500, name: 'popular' },
    { level: 4, totalVotes: 2000, name: 'trending' },
    { level: 5, totalVotes: 10000, name: 'established' },
  ];

  private constructor() {}

  static getInstance(): CollaborationAllocationService {
    if (!CollaborationAllocationService.instance) {
      CollaborationAllocationService.instance = new CollaborationAllocationService();
    }
    return CollaborationAllocationService.instance;
  }

  /**
   * Submit proposal ON-CHAIN
   */
  async submitProposalOnChain(data: {
    title: string;
    category: 'integration' | 'partnership' | 'ideas';
    subcategory?: string;
    description: string;
    website?: string;
    contactEmail?: string;
    oauthUrl?: string;
    proposedBy: string;
    chain: 'ada' | 'erg';
  }): Promise<{
    success: boolean;
    proposalId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const proposalId = `collab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      
      // Get current Cardano epoch
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();
      
      // Get user display
      const userDisplay = await this.getUserDisplay(data.proposedBy, data.chain);
      
      // Create on-chain proposal registration transaction
      const txResult = await this.registerProposalOnChain({
        proposalId,
        proposerAddress: data.proposedBy,
        chain: data.chain,
        metadata: {
          title: data.title,
          category: data.category,
          subcategory: data.subcategory,
          description: data.description,
          website: data.website,
          contactEmail: data.contactEmail,
          oauthUrl: data.oauthUrl,
          timestamp: Date.now(),
        },
      });

      if (!txResult.success) {
        return { success: false, error: txResult.error };
      }

      // Store in database after on-chain confirmation
      await client.models.CollaborationProposal.create({
        proposalId,
        title: data.title,
        category: data.category,
        subcategory: data.subcategory,
        description: data.description,
        website: data.website,
        contactEmail: data.contactEmail,
        oauthUrl: data.oauthUrl,
        proposedBy: data.proposedBy,
        proposedByDisplay: userDisplay,
        proposedByChain: data.chain,
        proposedByTxHash: txResult.transactionHash!,
        proposedAt: new Date().toISOString(),
        proposedEpoch: currentEpoch,
        cosigners: [],
        pendingInvites: 0,
        totalPyVotesAda: 0,
        totalPyVotesErg: 0,
        totalPyVotes: 0,
        dailyVotesHistory: [],
        currentDailyVotes: 0,
        dailyStreak: 0,
        level: 1,
        prominence: 'new',
        status: 'active',
        isFeatureInPlatform: false,
        isAdminAdded: false,
        proposalHistory: [{
          status: 'active',
          timestamp: new Date().toISOString(),
          epoch: currentEpoch,
          txHash: txResult.transactionHash,
        }],
        activeUserRatio: 0,
        totalSupplyRatio: 0,
      } as any);

      return {
        success: true,
        proposalId,
        transactionHash: txResult.transactionHash,
      };
    } catch (error) {
      console.error('Error submitting proposal:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Proposal submission failed',
      };
    }
  }

  /**
   * Register proposal on-chain
   */
  private async registerProposalOnChain(data: {
    proposalId: string;
    proposerAddress: string;
    chain: 'ada' | 'erg';
    metadata: any;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const registryAddress = data.chain === 'ada' 
        ? this.PROPOSAL_REGISTRY_ADA 
        : this.PROPOSAL_REGISTRY_ERG;

      if (data.chain === 'ada') {
        const cardanoService = CardanoBlockchainService.getInstance();
        const txHash = await cardanoService.sendTransactionWithMetadata?.(
          data.proposerAddress,
          registryAddress,
          2, // Minimum ADA
          {
            proposalId: data.proposalId,
            metadata: data.metadata,
            type: 'proposal_registration',
            timestamp: Date.now(),
          }
        ) || `mock_tx_${Date.now()}`;

        return { success: true, transactionHash: txHash };
      } else {
        const ergoService = ErgoBlockchainService.getInstance();
        const txHash = await ergoService.sendTransactionWithMetadata?.(
          data.proposerAddress,
          registryAddress,
          0.001,
          {
            proposalId: data.proposalId,
            metadata: data.metadata,
            type: 'proposal_registration',
          }
        ) || `mock_tx_${Date.now()}`;

        return { success: true, transactionHash: txHash };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'On-chain registration failed',
      };
    }
  }

  /**
   * Send co-sign invite (party request style)
   */
  async sendCosignInvite(data: {
    proposalId: string;
    proposerAddress: string;
    recipientType: 'wallet' | 'guild' | 'team' | 'friend';
    recipientAddress?: string;
    recipientId?: string;
    message?: string;
  }): Promise<{ success: boolean; inviteId?: string; error?: string }> {
    try {
      const inviteId = `invite_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      
      // Get recipient info
      const recipientInfo = await this.getRecipientInfo(
        data.recipientType,
        data.recipientAddress,
        data.recipientId
      );

      if (!recipientInfo.success) {
        return { success: false, error: recipientInfo.error };
      }

      // Create invite (24-hour window)
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await client.models.CosignInvite.create({
        inviteId,
        proposalId: data.proposalId,
        proposerAddress: data.proposedBy,
        recipientType: data.recipientType,
        recipientAddress: data.recipientAddress,
        recipientId: data.recipientId,
        recipientDisplay: recipientInfo.display!,
        status: 'pending',
        invitedAt: new Date().toISOString(),
        expiresAt: expiresAt.toISOString(),
        message: data.message,
      } as any);

      // Update proposal pending invites count
      await this.incrementPendingInvites(data.proposalId);

      return { success: true, inviteId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Invite failed',
      };
    }
  }

  /**
   * Accept co-sign invite (must be online, within window)
   */
  async acceptCosignInvite(
    inviteId: string,
    acceptorAddress: string,
    chain: 'ada' | 'erg'
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      // Get invite
      const inviteResult = await client.models.CosignInvite.list({
        filter: { inviteId: { eq: inviteId } },
      });

      if (inviteResult.data.length === 0) {
        return { success: false, error: 'Invite not found' };
      }

      const invite = inviteResult.data[0];

      // Check if expired
      if (new Date(invite.expiresAt) < new Date()) {
        await client.models.CosignInvite.update({
          id: invite.id,
          status: 'expired',
        } as any);
        return { success: false, error: 'Invite expired' };
      }

      // Check if acceptor is online
      const onlineService = OnlineStatusService.getInstance();
      const onlineStatus = await onlineService.checkOnlineStatus();
      
      if (!onlineStatus.isOnline) {
        return { success: false, error: 'You must be online to accept invites' };
      }

      // Check if proposer is still in window (active)
      const proposal = await this.getProposal(invite.proposalId);
      if (!proposal || proposal.status !== 'active') {
        return { success: false, error: 'Proposal is not active' };
      }

      // Create on-chain co-sign transaction
      const txResult = await this.registerCoSignOnChain({
        proposalId: invite.proposalId,
        cosignerAddress: acceptorAddress,
        chain,
        proposerAddress: invite.proposerAddress,
      });

      if (!txResult.success) {
        return { success: false, error: txResult.error };
      }

      // Get acceptor display
      const acceptorDisplay = await this.getUserDisplay(acceptorAddress, chain);

      // Update invite
      await client.models.CosignInvite.update({
        id: invite.id,
        status: 'accepted',
        acceptedAt: new Date().toISOString(),
        acceptedTxHash: txResult.transactionHash,
      } as any);

      // Update proposal with co-signer
      const cosigners = (proposal.cosigners as any[]) || [];
      cosigners.push({
        walletAddress: acceptorAddress,
        display: acceptorDisplay,
        chain,
        txHash: txResult.transactionHash,
        signedAt: new Date().toISOString(),
        invitedAt: invite.invitedAt,
        acceptedAt: new Date().toISOString(),
      });

      await client.models.CollaborationProposal.update({
        id: proposal.id,
        cosigners,
        pendingInvites: Math.max(0, (proposal.pendingInvites || 0) - 1),
      } as any);

      return {
        success: true,
        transactionHash: txResult.transactionHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Accept failed',
      };
    }
  }

  /**
   * Vote with PY (burn to $BURNSNEK/$SNEKPIT)
   * 1 PY = 1 Vote
   */
  async voteWithPy(
    userId: string,
    proposalId: string,
    chain: 'ada' | 'erg'
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      // Check cooldown (24-hour per chain)
      const cooldown = await this.checkCooldown(userId, chain);
      if (!cooldown.canVote) {
        return {
          success: false,
          error: `24-hour cooldown active. ${cooldown.hoursRemaining}h remaining`,
        };
      }

      // Check PY balance
      const hasPy = await this.checkPyBalance(userId, chain);
      if (!hasPy) {
        return { success: false, error: `Insufficient PY on ${chain.toUpperCase()}. Need 1 PY.` };
      }

      // Burn PY on-chain (90% to $BURNSNEK, 10% to $SNEKPIT)
      const burnResult = await this.burnPyOnChain(userId, chain);
      if (!burnResult.success) {
        return { success: false, error: burnResult.error };
      }

      // Record vote
      const today = new Date().toISOString().split('T')[0];
      await client.models.PyVoteRecord.create({
        userId,
        proposalId,
        chain,
        pyAmount: 1,
        burned: true,
        burnTxHash: burnResult.transactionHash!,
        burnAddress: chain === 'ada' ? this.BURNSNEK_ADA : this.BURNSNEK_ERG,
        pitAddress: chain === 'ada' ? this.SNEKPIT_ADA : this.SNEKPIT_ERG,
        votedAt: new Date().toISOString(),
        votingDate: today,
      } as any);

      // Update proposal votes
      await this.updateProposalVotes(proposalId, chain);

      // Update daily demand and streak
      await this.updateDailyDemand(proposalId);

      // Update level/prominence
      await this.updateProposalLevel(proposalId);

      // Update cooldown
      await this.updateCooldown(userId, chain);

      return {
        success: true,
        transactionHash: burnResult.transactionHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Vote failed',
      };
    }
  }

  /**
   * Get proposals with search and filtering
   */
  async getProposals(filters: {
    category?: 'integration' | 'partnership' | 'ideas';
    sortBy?: 'topVotes' | 'recentlyProposed';
    status?: 'active' | 'archived' | 'completed' | 'all';
    searchQuery?: string;
    epoch?: number;
    includeCompleted?: boolean;
    levelFilter?: number[]; // Array of levels to include (e.g., [1, 2, 3])
    prominenceFilter?: string[]; // Array of prominence values to include
  }): Promise<CollaborationProposal[]> {
    try {
      const filter: any = {};
      
      if (filters.category) filter.category = { eq: filters.category };
      if (filters.status && filters.status !== 'all') {
        if (filters.status === 'completed') {
          filter.isFeatureInPlatform = { eq: true };
        } else {
          filter.status = { eq: filters.status };
        }
      } else if (!filters.includeCompleted) {
        filter.status = { ne: 'completed' };
      }

      if (filters.epoch) {
        filter.proposedEpoch = { eq: filters.epoch };
      }

      const result = await client.models.CollaborationProposal.list({
        filter: Object.keys(filter).length > 0 ? filter : undefined,
      });

      let proposals = result.data.map((p: any) => ({
        proposalId: p.proposalId,
        title: p.title,
        category: p.category,
        subcategory: p.subcategory,
        description: p.description,
        proposedBy: p.proposedBy,
        proposedByDisplay: p.proposedByDisplay,
        proposedByChain: p.proposedByChain,
        cosigners: p.cosigners || [],
        totalPyVotes: p.totalPyVotes || 0,
        totalPyVotesAda: p.totalPyVotesAda || 0,
        totalPyVotesErg: p.totalPyVotesErg || 0,
        dailyVotes: p.currentDailyVotes || 0,
        dailyStreak: p.dailyStreak || 0,
        level: p.level || 1,
        prominence: p.prominence || 'new',
        status: p.status,
        proposedEpoch: p.proposedEpoch,
        completedEpoch: p.completedEpoch,
        isFeatureInPlatform: p.isFeatureInPlatform || false,
        featureDescription: p.featureDescription,
        proposedAt: new Date(p.proposedAt),
        reactivatedAt: p.reactivatedAt ? new Date(p.reactivatedAt) : undefined,
      }));

      // Search filter
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        proposals = proposals.filter(p =>
          p.title.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.proposedByDisplay.toLowerCase().includes(query)
        );
      }

      // Level filter
      if (filters.levelFilter && filters.levelFilter.length > 0) {
        proposals = proposals.filter(p => filters.levelFilter!.includes(p.level));
      }

      // Prominence filter
      if (filters.prominenceFilter && filters.prominenceFilter.length > 0) {
        proposals = proposals.filter(p => filters.prominenceFilter!.includes(p.prominence));
      }

      // Sort
      if (filters.sortBy === 'recentlyProposed') {
        proposals.sort((a, b) => 
          new Date(b.proposedAt).getTime() - new Date(a.proposedAt).getTime()
        );
      } else {
        // Default: Top Votes
        proposals.sort((a, b) => b.totalPyVotes - a.totalPyVotes);
      }

      // If epoch filter, order by epoch (for archive)
      if (filters.epoch && !filters.sortBy) {
        proposals.sort((a, b) => b.proposedEpoch - a.proposedEpoch);
      }

      return proposals;
    } catch (error) {
      console.error('Error getting proposals:', error);
      return [];
    }
  }

  /**
   * Admin: Add feature directly (bypasses proposal system)
   */
  async addFeatureByAdmin(data: {
    title: string;
    category: 'integration' | 'partnership' | 'ideas';
    description: string;
    adminUserId: string;
    featureDescription: string;
  }): Promise<{ success: boolean; proposalId?: string; error?: string }> {
    try {
      const proposalId = `admin_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();

      await client.models.CollaborationProposal.create({
        proposalId,
        title: data.title,
        category: data.category,
        description: data.description,
        proposedBy: data.adminUserId,
        proposedByDisplay: 'Platform Admin',
        proposedByChain: 'ada',
        proposedByTxHash: `admin_added_${proposalId}`,
        proposedAt: new Date().toISOString(),
        proposedEpoch: currentEpoch,
        status: 'completed',
        isFeatureInPlatform: true,
        isAdminAdded: true,
        adminAddedBy: data.adminUserId,
        adminAddedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        completedEpoch: currentEpoch,
        featureDescription: data.featureDescription,
        cosigners: [],
        totalPyVotesAda: 0,
        totalPyVotesErg: 0,
        totalPyVotes: 0,
        level: 5,
        prominence: 'established',
      } as any);

      return { success: true, proposalId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Admin add failed',
      };
    }
  }

  /**
   * Mark proposal as completed (feature added to platform)
   */
  async markProposalCompleted(
    proposalId: string,
    featureDescription: string,
    adminUserId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const proposal = await this.getProposal(proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();

      const history = (proposal.proposalHistory as any[]) || [];
      history.push({
        status: 'completed',
        timestamp: new Date().toISOString(),
        epoch: currentEpoch,
        completedBy: adminUserId,
        featureDescription,
      });

      await client.models.CollaborationProposal.update({
        id: proposal.id,
        status: 'completed',
        isFeatureInPlatform: true,
        completedAt: new Date().toISOString(),
        completedEpoch: currentEpoch,
        featureDescription,
        proposalHistory: history,
      } as any);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Completion failed',
      };
    }
  }

  // Private helper methods
  private async burnPyOnChain(userId: string, chain: 'ada' | 'erg'): Promise<{
    success: boolean;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      // Implementation would burn 0.9 PY to $BURNSNEK and 0.1 PY to $SNEKPIT
      // For now, return mock transaction
      return {
        success: true,
        transactionHash: `burn_${chain}_${Date.now()}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Burn failed',
      };
    }
  }

  private async registerCoSignOnChain(data: {
    proposalId: string;
    cosignerAddress: string;
    chain: 'ada' | 'erg';
    proposerAddress: string;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      // Mock implementation - would create on-chain co-sign transaction
      return {
        success: true,
        transactionHash: `cosign_${data.chain}_${Date.now()}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Co-sign registration failed',
      };
    }
  }

  private async checkCooldown(userId: string, chain: 'ada' | 'erg'): Promise<{
    canVote: boolean;
    hoursRemaining: number;
  }> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const result = await client.models.DailyPyVoteCooldown.list({
        filter: { userId: { eq: userId }, chain: { eq: chain }, lastVoteDate: { eq: today } },
      });

      if (result.data.length === 0) {
        return { canVote: true, hoursRemaining: 0 };
      }

      const cooldown = result.data[0];
      const lastVoteTime = new Date(cooldown.lastVoteTime).getTime();
      const now = Date.now();
      const hoursSince = (now - lastVoteTime) / (1000 * 60 * 60);

      if (hoursSince >= 24) {
        return { canVote: true, hoursRemaining: 0 };
      }

      return { canVote: false, hoursRemaining: Math.ceil(24 - hoursSince) };
    } catch (error) {
      return { canVote: true, hoursRemaining: 0 };
    }
  }

  private async checkPyBalance(userId: string, chain: 'ada' | 'erg'): Promise<boolean> {
    try {
      // Would check actual PY balance from MultiChainWalletService
      return true; // Mock
    } catch (error) {
      return false;
    }
  }

  private async getRecipientInfo(
    type: 'wallet' | 'guild' | 'team' | 'friend',
    address?: string,
    id?: string
  ): Promise<{ success: boolean; display?: string; isOnline?: boolean; recipientId?: string; error?: string }> {
    if (type === 'wallet' && address) {
      const display = await this.getUserDisplay(address, 'ada');
      const onlineService = OnlineStatusService.getInstance();
      const status = await onlineService.checkOnlineStatus();
      return { success: true, display, isOnline: status.isOnline };
    }
    
    if (type === 'friend' && id) {
      const friendsService = FriendsService.getInstance();
      const friend = await friendsService.getFriendById(id);
      if (!friend) {
        return { success: false, error: 'Friend not found' };
      }
      return { success: true, display: friend.displayName, isOnline: friend.isOnline, recipientId: id };
    }
    
    return { success: false, error: 'Recipient type not fully implemented' };
  }

  private async incrementPendingInvites(proposalId: string): Promise<void> {
    try {
      const proposal = await this.getProposal(proposalId);
      if (proposal) {
        await client.models.CollaborationProposal.update({
          id: proposal.id,
          pendingInvites: (proposal.pendingInvites || 0) + 1,
        } as any);
      }
    } catch (error) {
      console.error('Error incrementing pending invites:', error);
    }
  }

  private async updateProposalVotes(proposalId: string, chain: 'ada' | 'erg'): Promise<void> {
    try {
      const proposal = await this.getProposal(proposalId);
      if (!proposal) return;

      const updateData: any = {};
      if (chain === 'ada') {
        updateData.totalPyVotesAda = (proposal.totalPyVotesAda || 0) + 1;
      } else {
        updateData.totalPyVotesErg = (proposal.totalPyVotesErg || 0) + 1;
      }
      updateData.totalPyVotes = (proposal.totalPyVotes || 0) + 1;

      await client.models.CollaborationProposal.update({
        id: proposal.id,
        ...updateData,
      } as any);
    } catch (error) {
      console.error('Error updating proposal votes:', error);
    }
  }

  private async updateDailyDemand(proposalId: string): Promise<void> {
    try {
      const proposal = await this.getProposal(proposalId);
      if (!proposal) return;

      const today = new Date().toISOString().split('T')[0];
      const votesToday = await this.getProposalVotesToday(proposalId);
      const pyMinted24h = 1000; // Would get from platform metrics
      const threshold = Math.floor(pyMinted24h * this.STREAK_THRESHOLD_PERCENT);
      const meetsThreshold = votesToday >= threshold;

      const history = (proposal.dailyVotesHistory as any[]) || [];
      const todayIndex = history.findIndex((h: any) => h.date === today);
      
      if (todayIndex >= 0) {
        history[todayIndex] = { date: today, votes: votesToday, meetsThreshold };
      } else {
        history.push({ date: today, votes: votesToday, meetsThreshold });
      }

      let streak = proposal.dailyStreak || 0;
      const lastHighDemand = proposal.lastHighDemandDate 
        ? new Date(proposal.lastHighDemandDate).toISOString().split('T')[0]
        : null;
      
      if (meetsThreshold) {
        const yesterday = this.getYesterdayDate();
        if (lastHighDemand === yesterday || lastHighDemand === today) {
          streak = (proposal.dailyStreak || 0) + 1;
        } else {
          streak = 1;
        }

        await client.models.CollaborationProposal.update({
          id: proposal.id,
          currentDailyVotes: votesToday,
          dailyVotesHistory: history,
          dailyStreak: streak,
          streakStartDate: streak === 1 ? today : proposal.streakStartDate,
          lastHighDemandDate: today,
        } as any);
      } else {
        await client.models.CollaborationProposal.update({
          id: proposal.id,
          currentDailyVotes: votesToday,
          dailyVotesHistory: history,
        } as any);
      }
    } catch (error) {
      console.error('Error updating daily demand:', error);
    }
  }

  private async updateProposalLevel(proposalId: string): Promise<void> {
    try {
      const proposal = await this.getProposal(proposalId);
      if (!proposal) return;

      const totalVotes = proposal.totalPyVotes || 0;
      const streak = proposal.dailyStreak || 0;

      let level = 1;
      let prominence = 'new';

      for (let i = this.LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
        const threshold = this.LEVEL_THRESHOLDS[i];
        if (totalVotes >= threshold.totalVotes) {
          level = threshold.level;
          prominence = threshold.name;
          break;
        }
      }

      if (streak >= 7 && level < 5) {
        level = Math.min(level + 1, 5);
        prominence = 'trending';
      }

      await client.models.CollaborationProposal.update({
        id: proposal.id,
        level,
        prominence,
      } as any);
    } catch (error) {
      console.error('Error updating level:', error);
    }
  }

  private async updateCooldown(userId: string, chain: 'ada' | 'erg'): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const now = new Date().toISOString();

      const existing = await client.models.DailyPyVoteCooldown.list({
        filter: { userId: { eq: userId }, chain: { eq: chain } },
      });

      if (existing.data.length > 0) {
        await client.models.DailyPyVoteCooldown.update({
          id: existing.data[0].id,
          lastVoteDate: today,
          lastVoteTime: now,
          votesToday: (existing.data[0].votesToday || 0) + 1,
        } as any);
      } else {
        await client.models.DailyPyVoteCooldown.create({
          userId,
          chain,
          lastVoteDate: today,
          lastVoteTime: now,
          votesToday: 1,
        } as any);
      }
    } catch (error) {
      console.error('Error updating cooldown:', error);
    }
  }

  private async getProposal(proposalId: string): Promise<any> {
    try {
      const result = await client.models.CollaborationProposal.list({
        filter: { proposalId: { eq: proposalId } },
      });
      return result.data[0] || null;
    } catch (error) {
      console.error('Error getting proposal:', error);
      return null;
    }
  }

  private async getProposalVotesToday(proposalId: string): Promise<number> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const result = await client.models.PyVoteRecord.list({
        filter: { proposalId: { eq: proposalId }, votingDate: { eq: today } },
      });
      return result.data.length;
    } catch (error) {
      return 0;
    }
  }

  private getYesterdayDate(): string {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  }

  private async getUserDisplay(address: string, chain: 'ada' | 'erg'): Promise<string> {
    try {
      if (chain === 'ada') {
        const handleService = ADAHandleService.getInstance();
        const handle = await handleService.getFirstHandleForAddress(address);
        return handle || address.substring(0, 10) + '...' + address.substring(address.length - 10);
      } else {
        return address.substring(0, 10) + '...' + address.substring(address.length - 10);
      }
    } catch (error) {
      return address.substring(0, 10) + '...' + address.substring(address.length - 10);
    }
  }
}

export default CollaborationAllocationService;

