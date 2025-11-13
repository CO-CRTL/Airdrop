/**
 * Repo Sync Service
 * 
 * Handles repository synchronization across multiple repos using voting system
 * Uses existing VotingService with communityLedDepth (50%+ for 7 days) to commit changes
 * 
 * Main goals:
 * - Let everyone code and collaborate
 * - Ensure everyone is as unified as possible but allowing experiments for innovation
 * - Options: let each repo go their own way (fragmentation, high possibilities but also downside)
 * - Preservative view: Gridlock on voting no access - they can get the code and host though
 * - People can fork and start their own site whenever
 */

import { client } from '../aws-config';
import VotingService, { Proposal } from './VotingService';
import DeveloperFoundationDonationService, { DeveloperSoftware } from './DeveloperFoundationDonationService';

export interface ConnectedRepo {
  id: string;
  userId: string;
  githubRepoId: string;
  fullName: string; // owner/repo
  name: string;
  owner: string;
  url: string;
  description?: string;
  connectedAt: string;
  lastSyncedAt?: string;
  isActive: boolean;
  canRunOnSite: boolean; // Can run repo on your own site (like Iagon)
}

export interface RepoChangeProposal {
  proposalId: string;
  title: string;
  description: string;
  changes: {
    repoId: string;
    changeType: 'merge' | 'update' | 'sync';
    branch?: string;
    commitHash?: string;
    files?: string[];
  }[];
  proposerWallet: string;
  proposerUserId: string;
  createdAt: string;
  votingProposalId: string; // Links to VotingService proposal
  status: 'pending_vote' | 'voting' | 'passed' | 'rejected' | 'synced' | 'failed';
  syncedRepos?: string[]; // Repos that have been synced
  failedRepos?: Array<{ repoId: string; error: string }>;
}

export interface RepoSyncResult {
  success: boolean;
  syncedRepos?: string[];
  failedRepos?: Array<{ repoId: string; error: string }>;
  error?: string;
}

class RepoSyncService {
  private static instance: RepoSyncService;
  private connectedRepos: Map<string, ConnectedRepo> = new Map();
  private changeProposals: Map<string, RepoChangeProposal> = new Map();
  private votingService: VotingService;
  private readonly SYNC_VOTING_DURATION_DAYS = 7; // 7 days voting period

  private constructor() {
    this.votingService = VotingService.getInstance();
  }

  public static getInstance(): RepoSyncService {
    if (!RepoSyncService.instance) {
      RepoSyncService.instance = new RepoSyncService();
    }
    return RepoSyncService.instance;
  }

  /**
   * Connect a GitHub repository
   * When GitHub OAuth is connected, repos are automatically available
   */
  async connectRepo(
    userId: string,
    githubRepoId: string,
    fullName: string,
    name: string,
    owner: string,
    url: string,
    description?: string
  ): Promise<{ success: boolean; repoId?: string; error?: string }> {
    try {
      const repoId = `repo_${userId}_${githubRepoId}`;
      
      const repo: ConnectedRepo = {
        id: repoId,
        userId,
        githubRepoId,
        fullName,
        name,
        owner,
        url,
        description,
        connectedAt: new Date().toISOString(),
        isActive: true,
        canRunOnSite: true, // Can run repo on your own site (like Iagon)
      };

      this.connectedRepos.set(repoId, repo);

      // Store in database
      try {
        await client.models.ConnectedRepo.create(repo as any);
      } catch (error) {
        // If model doesn't exist, use local storage as fallback
        console.warn('ConnectedRepo model not found, using fallback storage');
        await this.saveRepoFallback(repo);
      }

      return { success: true, repoId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect repo',
      };
    }
  }

  /**
   * Get all connected repos for a user
   */
  async getConnectedRepos(userId: string): Promise<ConnectedRepo[]> {
    try {
      // Load from database
      try {
        const repos = await client.models.ConnectedRepo.query({
          userId: { eq: userId },
          isActive: { eq: true },
        } as any);
        return repos.data || [];
      } catch (error) {
        // Fallback to local storage
        return await this.loadReposFallback(userId);
      }
    } catch (error) {
      console.error('Error loading connected repos:', error);
      return [];
    }
  }

  /**
   * Create a proposal to sync changes across all repos
   * Uses voting system: 50%+ for 7 days to commit changes
   */
  async createSyncProposal(params: {
    title: string;
    description: string;
    changes: {
      repoId?: string; // If not specified, applies to all connected repos
      changeType: 'merge' | 'update' | 'sync';
      branch?: string;
      commitHash?: string;
      files?: string[];
    }[];
    proposerWallet: string;
    proposerUserId: string;
  }): Promise<{ success: boolean; proposalId?: string; votingProposalId?: string; error?: string }> {
    try {
      // Get all connected repos if repoId not specified
      const repos = await this.getConnectedRepos(params.proposerUserId);
      const changes = params.changes.map(change => ({
        ...change,
        repoId: change.repoId || 'all', // 'all' means all connected repos
      }));

      // Create voting proposal with communityLedDepth (50%+ for 7 days)
      const votingEndsAt = new Date();
      votingEndsAt.setDate(votingEndsAt.getDate() + this.SYNC_VOTING_DURATION_DAYS);

      const votingProposal = await this.votingService.createProposal({
        title: params.title,
        description: params.description,
        proposerWallet: params.proposerWallet,
        communityLedDepth: true, // 50%+ for 7 days
        votingEndsAt,
      });

      // Create repo change proposal
      const proposalId = `repo_change_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const repoProposal: RepoChangeProposal = {
        proposalId,
        title: params.title,
        description: params.description,
        changes,
        proposerWallet: params.proposerWallet,
        proposerUserId: params.proposerUserId,
        createdAt: new Date().toISOString(),
        votingProposalId: votingProposal.proposalId,
        status: 'voting',
      };

      this.changeProposals.set(proposalId, repoProposal);

      // Store in database
      try {
        await client.models.RepoChangeProposal.create(repoProposal as any);
      } catch (error) {
        console.warn('RepoChangeProposal model not found, using fallback storage');
        await this.saveProposalFallback(repoProposal);
      }

      return {
        success: true,
        proposalId,
        votingProposalId: votingProposal.proposalId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create sync proposal',
      };
    }
  }

  /**
   * Check and sync repos when voting proposal passes
   * This is called when a voting proposal with communityLedDepth passes (50%+ for 7 days)
   */
  async syncReposOnProposalPass(proposalId: string): Promise<RepoSyncResult> {
    try {
      const proposal = this.changeProposals.get(proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      if (proposal.status !== 'voting') {
        return { success: false, error: 'Proposal is not in voting status' };
      }

      // Check if voting proposal passed
      const votingProposal = this.votingService.getProposal(proposal.votingProposalId);
      if (!votingProposal) {
        return { success: false, error: 'Voting proposal not found' };
      }

      // Finalize voting proposal to check if it passed
      const finalized = await this.votingService.finalizeProposal(proposal.votingProposalId);
      if (!finalized || finalized.status !== 'passed') {
        proposal.status = 'rejected';
        this.changeProposals.set(proposalId, proposal);
        return { success: false, error: 'Voting proposal did not pass' };
      }

      // Proposal passed - sync changes to all repos
      proposal.status = 'syncing';
      this.changeProposals.set(proposalId, proposal);

      const repos = await this.getConnectedRepos(proposal.proposerUserId);
      const syncedRepos: string[] = [];
      const failedRepos: Array<{ repoId: string; error: string }> = [];

      for (const change of proposal.changes) {
        const targetRepos = change.repoId === 'all'
          ? repos
          : repos.filter(r => r.id === change.repoId);

        for (const repo of targetRepos) {
          try {
            // Sync changes to repo (with certificate permission check)
            await this.syncChangesToRepo(repo, change, proposal.proposerWallet);
            syncedRepos.push(repo.id);
            
            // Update last synced time
            repo.lastSyncedAt = new Date().toISOString();
            this.connectedRepos.set(repo.id, repo);
          } catch (error) {
            failedRepos.push({
              repoId: repo.id,
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        }
      }

      proposal.status = syncedRepos.length > 0 ? 'synced' : 'failed';
      proposal.syncedRepos = syncedRepos;
      proposal.failedRepos = failedRepos;
      this.changeProposals.set(proposalId, proposal);

      return {
        success: syncedRepos.length > 0,
        syncedRepos,
        failedRepos: failedRepos.length > 0 ? failedRepos : undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync repos',
      };
    }
  }

  /**
   * Sync changes to a specific repo
   * Checks certificate permissions before allowing push
   */
  private async syncChangesToRepo(
    repo: ConnectedRepo,
    change: RepoChangeProposal['changes'][0],
    proposerWallet?: string
  ): Promise<void> {
    // Check certificate permissions if certificate system is enabled
    if (proposerWallet) {
      const RepoCertificateService = (await import('./RepoCertificateService')).default;
      const certService = RepoCertificateService.getInstance();
      
      const permissionCheck = await certService.canPerformAction(
        repo.id,
        proposerWallet,
        'push'
      );

      if (!permissionCheck.allowed) {
        throw new Error(`Push not allowed: ${permissionCheck.reason || 'Certificate required'}`);
      }
    }

    // Implementation: Sync changes to GitHub repo
    // This would:
    // 1. Create/update branch if needed
    // 2. Merge changes
    // 3. Update files
    // 4. Commit changes
    
    // For now, this is a placeholder that would integrate with GitHub API
    console.log(`Syncing changes to repo ${repo.fullName}:`, change);
    
    // In production, this would use GitHub API to:
    // - Create pull request
    // - Merge changes
    // - Update files
  }

  /**
   * Get all active sync proposals
   */
  async getActiveProposals(userId?: string): Promise<RepoChangeProposal[]> {
    const proposals = Array.from(this.changeProposals.values());
    return userId
      ? proposals.filter(p => p.proposerUserId === userId && p.status === 'voting')
      : proposals.filter(p => p.status === 'voting');
  }

  /**
   * Fork a repo (create your own copy)
   * People can fork and start their own site whenever
   */
  async forkRepo(
    userId: string,
    repoId: string,
    newName?: string
  ): Promise<{ success: boolean; forkedRepoId?: string; error?: string }> {
    try {
      const repo = this.connectedRepos.get(repoId);
      if (!repo) {
        return { success: false, error: 'Repo not found' };
      }

      // Fork repo - create new connected repo entry
      const forkedRepoId = `repo_${userId}_fork_${Date.now()}`;
      const forkedRepo: ConnectedRepo = {
        ...repo,
        id: forkedRepoId,
        userId,
        name: newName || `${repo.name}-fork`,
        fullName: `${userId}/${newName || `${repo.name}-fork`}`,
        connectedAt: new Date().toISOString(),
        lastSyncedAt: undefined,
      };

      this.connectedRepos.set(forkedRepoId, forkedRepo);

      // Store in database
      try {
        await client.models.ConnectedRepo.create(forkedRepo as any);
      } catch (error) {
        await this.saveRepoFallback(forkedRepo);
      }

      return { success: true, forkedRepoId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fork repo',
      };
    }
  }

  /**
   * Fallback storage methods
   */
  private async saveRepoFallback(repo: ConnectedRepo): Promise<void> {
    try {
      const key = `connected_repos_${repo.userId}`;
      const existing = localStorage.getItem(key);
      const repos = existing ? JSON.parse(existing) : [];
      repos.push(repo);
      localStorage.setItem(key, JSON.stringify(repos));
    } catch (error) {
      console.error('Error saving repo fallback:', error);
    }
  }

  private async loadReposFallback(userId: string): Promise<ConnectedRepo[]> {
    try {
      const key = `connected_repos_${userId}`;
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading repos fallback:', error);
      return [];
    }
  }

  private async saveProposalFallback(proposal: RepoChangeProposal): Promise<void> {
    try {
      const key = `repo_change_proposals_${proposal.proposerUserId}`;
      const existing = localStorage.getItem(key);
      const proposals = existing ? JSON.parse(existing) : [];
      proposals.push(proposal);
      localStorage.setItem(key, JSON.stringify(proposals));
    } catch (error) {
      console.error('Error saving proposal fallback:', error);
    }
  }
}

export default RepoSyncService.getInstance();


