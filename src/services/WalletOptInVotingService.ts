/**
 * Wallet Opt-In Voting Service
 * 
 * Wallet opt-in for voting
 * Opted-in people are counted in the total
 * Inactive after 30 days
 * When active, can allocate to a Leader (essentially a DRep)
 * Leader earns 20% of Py burn when allocated to
 * Keep filling up Leader's pot, they can spend at any speed
 * 1 Py per DRep allocation
 * Anyone can become a DRep
 * Another stream for covering Queues outside Raiding
 * Leaders are Soulbound certificates, can be minted by anyone
 * Encouraged everyone becomes a Leader to ensure 50% vote and never seen before decentralization
 * Ambassador and Leader are ADA names - going with Leader
 * Everyone can be a leader
 * 
 * NEW REQUIREMENTS:
 * - Must be staking Cardano to vote
 * - Manually opt-in via voting to mint certificate
 * - Certificate confirms right to vote on 30d window
 * - Soulbound certificate expires and you un-frack
 * - Can delete soulbound NFTs from wallet (co-signers might not want this)
 * - Each DRep can only have 1% max voting sway until leader is maxed
 * - Leaders can make queues, anyone can make queues
 * - One leader per delegating wallet for EDI (decentralization)
 * - Delegate on Wallet display of a Leader
 * - Show Leader tag near name
 * - Show info if someone has delegated elsewhere
 */

export interface OptedInWallet {
  walletAddress: string;
  optedInAt: string;
  lastActiveAt: string;
  isActive: boolean;
  allocatedLeader?: string; // Leader wallet address (one leader per wallet for EDI)
  totalAllocations: number; // Total Py allocated
  isStakingCardano: boolean; // Must be staking Cardano to vote
  stakePoolId?: string; // Cardano stake pool ID
  certificateId?: string; // Leader certificate ID (minted via voting opt-in)
  certificateExpiresAt?: string; // Certificate expires after 30d window
  hasDelegatedElsewhere?: boolean; // Info if delegated elsewhere
}

export interface Leader {
  walletAddress: string;
  certificateId: string; // Soulbound certificate NFT ID
  mintedAt: string;
  totalAllocations: number; // Total Py allocated to this leader
  totalEarned: number; // Total Py earned (20% of burns)
  pot: number; // Current pot (can spend at any speed)
  spent: number; // Total spent
  queueCoverage: number; // Queue coverage outside raiding
  isActive: boolean;
  votingSway: number; // Current voting sway percentage (max 1% per DRep)
  maxVotingSway: number; // Max voting sway (1% until leader is maxed)
  delegatingWallets: string[]; // Wallets that have delegated to this leader
  queuesCreated: string[]; // Queue IDs created by this leader
  canDeleteSoulbound: boolean; // Can delete soulbound NFT (co-signers might not want this)
}

export interface LeaderCertificate {
  certificateId: string;
  walletAddress: string;
  type: 'leader'; // Soulbound certificate
  mintedAt: string;
  expiresAt: string; // Certificate expires after 30d window (confirms right to vote)
  soulBound: true; // Always soulbound
  canUnFrack: boolean; // Can un-frack when expired
  canDelete: boolean; // Can delete soulbound NFT (co-signers might not want this)
  metadata: {
    title: 'Leader Certificate';
    description: 'Soulbound certificate granting Leader (DRep) status. Everyone can be a leader. It is your job to always have a say.';
    adaName: 'Leader'; // ADA name
  };
  transactionHash: string;
}

export interface PyBurnAllocation {
  burnId: string;
  walletAddress: string;
  pyBurned: number;
  leaderAllocation?: string; // If allocated to leader
  leaderEarned: number; // 20% of burn if allocated
  timestamp: string;
  transactionHash: string;
}

export default class WalletOptInVotingService {
  private static instance: WalletOptInVotingService;
  private optedInWallets: Map<string, OptedInWallet> = new Map();
  private leaders: Map<string, Leader> = new Map();
  private certificates: Map<string, LeaderCertificate> = new Map();
  private pyBurns: Map<string, PyBurnAllocation> = new Map();
  
  private readonly INACTIVITY_THRESHOLD_DAYS = 30;
  private readonly LEADER_EARN_PERCENTAGE = 0.20; // 20% of Py burn
  private readonly PY_PER_ALLOCATION = 1; // 1 Py per DRep allocation
  private readonly MAX_VOTING_SWAY_PERCENT = 0.01; // 1% max voting sway per DRep
  private readonly CERTIFICATE_VALIDITY_DAYS = 30; // Certificate valid for 30 days

  private constructor() {}

  public static getInstance(): WalletOptInVotingService {
    if (!WalletOptInVotingService.instance) {
      WalletOptInVotingService.instance = new WalletOptInVotingService();
    }
    return WalletOptInVotingService.instance;
  }

  /**
   * Opt-in wallet for voting
   * Must be staking Cardano to vote
   * Manually opt-in via voting to mint certificate
   */
  async optInWallet(
    walletAddress: string,
    blockfrostService?: any // BlockfrostService for staking verification
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if wallet is staking Cardano (required to vote)
      if (blockfrostService) {
        const delegation = await blockfrostService.getStakeDelegation(walletAddress);
        if (!delegation.isDelegated) {
          return {
            success: false,
            error: 'Must be staking Cardano to vote. Please stake your ADA first.',
          };
        }

        const optedIn: OptedInWallet = {
          walletAddress,
          optedInAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          isActive: true,
          totalAllocations: 0,
          isStakingCardano: true,
          stakePoolId: delegation.poolId,
        };

        this.optedInWallets.set(walletAddress, optedIn);
        return { success: true };
      } else {
        // Without BlockfrostService, assume staking is verified elsewhere
        const optedIn: OptedInWallet = {
          walletAddress,
          optedInAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          isActive: true,
          totalAllocations: 0,
          isStakingCardano: true, // Assumed verified
        };

        this.optedInWallets.set(walletAddress, optedIn);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to opt-in',
      };
    }
  }

  /**
   * Get total opted-in wallets (counted in total)
   */
  getTotalOptedIn(): number {
    return this.optedInWallets.size;
  }

  /**
   * Get active opted-in wallets
   */
  getActiveOptedIn(): OptedInWallet[] {
    const now = new Date();
    const threshold = new Date(now.getTime() - this.INACTIVITY_THRESHOLD_DAYS * 24 * 60 * 60 * 1000);

    return Array.from(this.optedInWallets.values()).filter(wallet => {
      const lastActive = new Date(wallet.lastActiveAt);
      return lastActive > threshold;
    });
  }

  /**
   * Update wallet activity
   */
  async updateActivity(walletAddress: string): Promise<void> {
    const wallet = this.optedInWallets.get(walletAddress);
    if (wallet) {
      wallet.lastActiveAt = new Date().toISOString();
      wallet.isActive = this.checkIsActive(wallet);
      this.optedInWallets.set(walletAddress, wallet);
    }
  }

  /**
   * Check if wallet is active (not inactive after 30 days)
   */
  private checkIsActive(wallet: OptedInWallet): boolean {
    const now = new Date();
    const lastActive = new Date(wallet.lastActiveAt);
    const daysSinceActive = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24);
    return daysSinceActive < this.INACTIVITY_THRESHOLD_DAYS;
  }

  /**
   * Mint Leader certificate (Soulbound, anyone can mint)
   * Manually opt-in via voting to mint certificate
   * Certificate confirms right to vote on 30d window
   * Certificate expires and you un-frack
   */
  async mintLeaderCertificate(
    walletAddress: string,
    transactionHash: string,
    canDelete: boolean = true // Can delete soulbound NFT (co-signers might not want this)
  ): Promise<{ success: boolean; certificate?: LeaderCertificate; error?: string }> {
    try {
      // Check wallet is opted-in (must be staking Cardano)
      const wallet = this.optedInWallets.get(walletAddress);
      if (!wallet || !wallet.isStakingCardano) {
        return {
          success: false,
          error: 'Must be opted-in and staking Cardano to mint Leader certificate',
        };
      }

      // Anyone can become a Leader
      // Encouraged everyone becomes a Leader to ensure 50% vote
      // Never seen before decentralization

      const certificateId = `leader_cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + this.CERTIFICATE_VALIDITY_DAYS); // 30d window

      const certificate: LeaderCertificate = {
        certificateId,
        walletAddress,
        type: 'leader',
        mintedAt: new Date().toISOString(),
        expiresAt: expiresAt.toISOString(), // Certificate expires after 30d window
        soulBound: true, // Always soulbound
        canUnFrack: true, // Can un-frack when expired
        canDelete, // Can delete soulbound NFT (co-signers might not want this)
        metadata: {
          title: 'Leader Certificate',
          description: 'Soulbound certificate granting Leader (DRep) status. Everyone can be a leader. It is your job to always have a say. Certificate confirms right to vote on 30d window.',
          adaName: 'Leader', // ADA name (Ambassador and Leader are ADA names - going with Leader)
        },
        transactionHash,
      };

      this.certificates.set(certificateId, certificate);

      // Update wallet with certificate
      wallet.certificateId = certificateId;
      wallet.certificateExpiresAt = expiresAt.toISOString();
      this.optedInWallets.set(walletAddress, wallet);

      // Create leader record
      const leader: Leader = {
        walletAddress,
        certificateId,
        mintedAt: new Date().toISOString(),
        totalAllocations: 0,
        totalEarned: 0,
        pot: 0,
        spent: 0,
        queueCoverage: 0,
        isActive: true,
        votingSway: 0,
        maxVotingSway: this.MAX_VOTING_SWAY_PERCENT, // 1% max until leader is maxed
        delegatingWallets: [],
        queuesCreated: [],
        canDeleteSoulbound: canDelete,
      };

      this.leaders.set(walletAddress, leader);

      return { success: true, certificate };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint leader certificate',
      };
    }
  }

  /**
   * Allocate to Leader (when active)
   * 1 Py per DRep allocation
   * One leader per delegating wallet for EDI (decentralization)
   * Each DRep can only have 1% max voting sway until leader is maxed
   */
  async allocateToLeader(
    walletAddress: string,
    leaderAddress: string,
    pyAmount: number = this.PY_PER_ALLOCATION
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check wallet is opted-in and active
      const wallet = this.optedInWallets.get(walletAddress);
      if (!wallet) {
        return { success: false, error: 'Wallet not opted-in' };
      }

      if (!this.checkIsActive(wallet)) {
        return { success: false, error: 'Wallet is inactive (30+ days)' };
      }

      // Check certificate is valid (30d window)
      if (wallet.certificateId) {
        const certificate = this.certificates.get(wallet.certificateId);
        if (certificate && new Date(certificate.expiresAt) < new Date()) {
          return {
            success: false,
            error: 'Certificate expired. Please un-frack or mint new certificate.',
          };
        }
      }

      // Check leader exists
      const leader = this.leaders.get(leaderAddress);
      if (!leader) {
        return { success: false, error: 'Leader not found' };
      }

      // Check if wallet already has a leader (one leader per wallet for EDI)
      if (wallet.allocatedLeader && wallet.allocatedLeader !== leaderAddress) {
        return {
          success: false,
          error: 'Already allocated to another leader. One leader per wallet for decentralization (EDI).',
        };
      }

      // Check voting sway limit (1% max per DRep until leader is maxed)
      const totalVoters = this.getTotalActiveVoters();
      const currentSway = leader.delegatingWallets.length / totalVoters;
      if (currentSway >= this.MAX_VOTING_SWAY_PERCENT && leader.votingSway >= leader.maxVotingSway) {
        return {
          success: false,
          error: 'Leader has reached max voting sway (1%). Cannot allocate more until leader is maxed.',
        };
      }

      // Allocate Py (1 Py per allocation)
      wallet.allocatedLeader = leaderAddress;
      wallet.totalAllocations += pyAmount;
      
      // Update leader
      if (!leader.delegatingWallets.includes(walletAddress)) {
        leader.delegatingWallets.push(walletAddress);
      }
      leader.totalAllocations += pyAmount;
      leader.pot += pyAmount; // Fill up leader's pot
      leader.votingSway = leader.delegatingWallets.length / totalVoters; // Update voting sway

      this.optedInWallets.set(walletAddress, wallet);
      this.leaders.set(leaderAddress, leader);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to allocate to leader',
      };
    }
  }

  /**
   * Record Py burn and allocate 20% to Leader
   * Leader earns 20% of Py burn when allocated to
   */
  async recordPyBurn(params: {
    walletAddress: string;
    pyBurned: number;
    transactionHash: string;
  }): Promise<{ success: boolean; leaderEarned?: number; error?: string }> {
    try {
      const wallet = this.optedInWallets.get(params.walletAddress);
      if (!wallet || !wallet.allocatedLeader) {
        // No leader allocation, no earnings
        const burn: PyBurnAllocation = {
          burnId: `burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          walletAddress: params.walletAddress,
          pyBurned: params.pyBurned,
          timestamp: new Date().toISOString(),
          transactionHash: params.transactionHash,
        };
        this.pyBurns.set(burn.burnId, burn);
        return { success: true, leaderEarned: 0 };
      }

      // Calculate leader earnings (20% of burn)
      const leaderEarned = params.pyBurned * this.LEADER_EARN_PERCENTAGE;

      // Update leader pot
      const leader = this.leaders.get(wallet.allocatedLeader);
      if (leader) {
        leader.totalEarned += leaderEarned;
        leader.pot += leaderEarned; // Keep filling up leader's pot
        this.leaders.set(wallet.allocatedLeader, leader);
      }

      // Record burn
      const burn: PyBurnAllocation = {
        burnId: `burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        walletAddress: params.walletAddress,
        pyBurned: params.pyBurned,
        leaderAllocation: wallet.allocatedLeader,
        leaderEarned,
        timestamp: new Date().toISOString(),
        transactionHash: params.transactionHash,
      };

      this.pyBurns.set(burn.burnId, burn);

      return { success: true, leaderEarned };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record Py burn',
      };
    }
  }

  /**
   * Leader can spend from pot at any speed
   */
  async leaderSpend(
    leaderAddress: string,
    amount: number,
    purpose: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const leader = this.leaders.get(leaderAddress);
      if (!leader) {
        return { success: false, error: 'Leader not found' };
      }

      if (leader.pot < amount) {
        return { success: false, error: 'Insufficient pot balance' };
      }

      leader.pot -= amount;
      leader.spent += amount;

      this.leaders.set(leaderAddress, leader);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to spend from pot',
      };
    }
  }

  /**
   * Add queue coverage (another stream for covering Queues outside Raiding)
   */
  async addQueueCoverage(
    leaderAddress: string,
    coverage: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const leader = this.leaders.get(leaderAddress);
      if (!leader) {
        return { success: false, error: 'Leader not found' };
      }

      leader.queueCoverage += coverage;
      this.leaders.set(leaderAddress, leader);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add queue coverage',
      };
    }
  }

  /**
   * Get leader by wallet address
   */
  getLeader(walletAddress: string): Leader | undefined {
    return this.leaders.get(walletAddress);
  }

  /**
   * Get all leaders
   */
  getAllLeaders(): Leader[] {
    return Array.from(this.leaders.values());
  }

  /**
   * Get opted-in wallet
   */
  getOptedInWallet(walletAddress: string): OptedInWallet | undefined {
    return this.optedInWallets.get(walletAddress);
  }

  /**
   * Get leader certificate
   */
  getLeaderCertificate(certificateId: string): LeaderCertificate | undefined {
    return this.certificates.get(certificateId);
  }

  /**
   * Get leader certificate by wallet
   */
  getLeaderCertificateByWallet(walletAddress: string): LeaderCertificate | undefined {
    return Array.from(this.certificates.values()).find(
      cert => cert.walletAddress === walletAddress
    );
  }

  /**
   * Check if wallet is a leader
   */
  isLeader(walletAddress: string): boolean {
    return this.leaders.has(walletAddress);
  }

  /**
   * Get total active voters (for 50% threshold)
   */
  getTotalActiveVoters(): number {
    return this.getActiveOptedIn().length;
  }

  /**
   * Get leader statistics
   */
  getLeaderStats(leaderAddress: string): {
    leader: Leader;
    allocations: number;
    totalEarned: number;
    pot: number;
    spent: number;
    queueCoverage: number;
  } | null {
    const leader = this.leaders.get(leaderAddress);
    if (!leader) return null;

    const allocations = Array.from(this.optedInWallets.values()).filter(
      w => w.allocatedLeader === leaderAddress
    ).length;

    return {
      leader,
      allocations,
      totalEarned: leader.totalEarned,
      pot: leader.pot,
      spent: leader.spent,
      queueCoverage: leader.queueCoverage,
    };
  }

  /**
   * Un-frack expired certificate
   * Soulbound certificate expires and you un-frack
   */
  async unFrackCertificate(
    walletAddress: string,
    certificateId: string,
    unFrackService?: any // UnFrackService for un-fracking
  ): Promise<{ success: boolean; newCertificateId?: string; error?: string }> {
    try {
      const certificate = this.certificates.get(certificateId);
      if (!certificate || certificate.walletAddress !== walletAddress) {
        return { success: false, error: 'Certificate not found or not owned' };
      }

      // Check if certificate is expired
      if (new Date(certificate.expiresAt) >= new Date()) {
        return { success: false, error: 'Certificate is not expired yet' };
      }

      // Un-frack the certificate (rejuvenate or mint fresh)
      if (unFrackService) {
        const unFrackResult = await unFrackService.rejuvenateAsset({
          assetId: certificateId,
          assetType: 'certificate',
        });

        if (!unFrackResult.success) {
          return { success: false, error: unFrackResult.error || 'Un-frack failed' };
        }

        // Create new certificate with extended validity
        const newExpiresAt = new Date();
        newExpiresAt.setDate(newExpiresAt.getDate() + this.CERTIFICATE_VALIDITY_DAYS);

        const newCertificateId = `leader_cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newCertificate: LeaderCertificate = {
          ...certificate,
          certificateId: newCertificateId,
          expiresAt: newExpiresAt.toISOString(),
          mintedAt: new Date().toISOString(),
        };

        this.certificates.set(newCertificateId, newCertificate);

        // Update wallet
        const wallet = this.optedInWallets.get(walletAddress);
        if (wallet) {
          wallet.certificateId = newCertificateId;
          wallet.certificateExpiresAt = newExpiresAt.toISOString();
          this.optedInWallets.set(walletAddress, wallet);
        }

        // Update leader
        const leader = this.leaders.get(walletAddress);
        if (leader) {
          leader.certificateId = newCertificateId;
          this.leaders.set(walletAddress, leader);
        }

        return { success: true, newCertificateId };
      } else {
        // Without UnFrackService, just extend certificate
        const newExpiresAt = new Date();
        newExpiresAt.setDate(newExpiresAt.getDate() + this.CERTIFICATE_VALIDITY_DAYS);
        certificate.expiresAt = newExpiresAt.toISOString();
        this.certificates.set(certificateId, certificate);

        const wallet = this.optedInWallets.get(walletAddress);
        if (wallet) {
          wallet.certificateExpiresAt = newExpiresAt.toISOString();
          this.optedInWallets.set(walletAddress, wallet);
        }

        return { success: true, newCertificateId: certificateId };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to un-frack certificate',
      };
    }
  }

  /**
   * Delete soulbound NFT from wallet
   * Co-signers might not want this
   */
  async deleteSoulboundNFT(
    walletAddress: string,
    certificateId: string,
    checkCoSigners: boolean = true
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const certificate = this.certificates.get(certificateId);
      if (!certificate || certificate.walletAddress !== walletAddress) {
        return { success: false, error: 'Certificate not found or not owned' };
      }

      if (!certificate.canDelete) {
        return {
          success: false,
          error: 'This soulbound NFT cannot be deleted (co-signers restriction)',
        };
      }

      // Check if co-signers exist (co-signers might not want this)
      if (checkCoSigners) {
        // TODO: Check for co-signers on this certificate
        // If co-signers exist, might need their approval
      }

      // Delete certificate
      this.certificates.delete(certificateId);

      // Update wallet
      const wallet = this.optedInWallets.get(walletAddress);
      if (wallet && wallet.certificateId === certificateId) {
        wallet.certificateId = undefined;
        wallet.certificateExpiresAt = undefined;
        this.optedInWallets.set(walletAddress, wallet);
      }

      // Update leader
      const leader = this.leaders.get(walletAddress);
      if (leader && leader.certificateId === certificateId) {
        leader.isActive = false; // Leader becomes inactive without certificate
        this.leaders.set(walletAddress, leader);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete soulbound NFT',
      };
    }
  }

  /**
   * Create queue (Leaders can make queues, anyone can make queues)
   */
  async createQueue(params: {
    creatorAddress: string;
    queueName: string;
    queueType: string;
    isLeader: boolean; // Whether creator is a Leader
  }): Promise<{ success: boolean; queueId?: string; error?: string }> {
    try {
      // Anyone can make queues (not just Leaders)
      const queueId = `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // If creator is a Leader, track it
      if (params.isLeader) {
        const leader = this.leaders.get(params.creatorAddress);
        if (leader) {
          leader.queuesCreated.push(queueId);
          this.leaders.set(params.creatorAddress, leader);
        }
      }

      return { success: true, queueId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create queue',
      };
    }
  }

  /**
   * Get wallet display info for Leader
   * Delegate on Wallet display of a Leader
   * Show Leader tag near name
   * Show info if someone has delegated elsewhere
   */
  getWalletDisplayInfo(walletAddress: string): {
    isLeader: boolean;
    leaderTag?: string;
    allocatedLeader?: string;
    hasDelegatedElsewhere: boolean;
    delegatingWallets?: string[]; // If this is a Leader, show who delegated
    votingSway?: number;
    certificateExpiresAt?: string;
  } {
    const wallet = this.optedInWallets.get(walletAddress);
    const leader = this.leaders.get(walletAddress);

    const isLeader = leader !== undefined;
    const allocatedLeader = wallet?.allocatedLeader;
    const hasDelegatedElsewhere = wallet?.hasDelegatedElsewhere || false;

    return {
      isLeader,
      leaderTag: isLeader ? 'Leader' : undefined,
      allocatedLeader,
      hasDelegatedElsewhere,
      delegatingWallets: leader?.delegatingWallets,
      votingSway: leader?.votingSway,
      certificateExpiresAt: wallet?.certificateExpiresAt,
    };
  }

  /**
   * Check if wallet has delegated elsewhere
   * Show info if someone has delegated elsewhere
   */
  async checkDelegatedElsewhere(walletAddress: string): Promise<boolean> {
    const wallet = this.optedInWallets.get(walletAddress);
    if (!wallet) return false;

    // Check if wallet has allocated to a leader
    // If allocatedLeader exists but wallet is also a Leader with delegations,
    // they might have delegated elsewhere
    const hasAllocatedLeader = wallet.allocatedLeader !== undefined;
    const isLeader = this.leaders.has(walletAddress);
    const leader = isLeader ? this.leaders.get(walletAddress) : undefined;
    const hasDelegations = leader && leader.delegatingWallets.length > 0;

    // If wallet is a Leader with delegations AND has allocated to another leader,
    // they have delegated elsewhere
    if (hasAllocatedLeader && hasDelegations) {
      wallet.hasDelegatedElsewhere = true;
      this.optedInWallets.set(walletAddress, wallet);
      return true;
    }

    return false;
  }

  /**
   * Get all delegating wallets for a Leader
   */
  getDelegatingWallets(leaderAddress: string): string[] {
    const leader = this.leaders.get(leaderAddress);
    return leader?.delegatingWallets || [];
  }

  /**
   * Check if certificate is expired
   */
  isCertificateExpired(certificateId: string): boolean {
    const certificate = this.certificates.get(certificateId);
    if (!certificate) return true;
    return new Date(certificate.expiresAt) < new Date();
  }

  /**
   * Get expired certificates for wallet
   */
  getExpiredCertificates(walletAddress: string): LeaderCertificate[] {
    return Array.from(this.certificates.values()).filter(
      cert => cert.walletAddress === walletAddress && this.isCertificateExpired(cert.certificateId)
    );
  }
}

