/**
 * Wallet Opt-In Voting Service
 * 
 * Caster vs CORep System (to distinguish from Cardano DReps/Ambassadors):
 * - Caster (Voter): Actively carrying their individual vote and making proposals
 * - CORep (DRep): Hands-off but still community-driven approach for busy people, trust the professional, or anyone wanting to participate
 * 
 * Note: We use "Caster" and "CORep" to distinguish from Cardano's DRep and Ambassador system
 * 
 * Certificate System:
 * - Infinite supply: Wallets can mint as many certificates as they want and send them out
 * - Certificates can be sent as soulbound to people to get them involved
 * - Certificate timer only goes down once activated (first vote)
 * - Certificates can stack - you can un-frack any amount of certificates if willing to pay the fee
 * - Certificate only expires when no voting takes place (not after fixed time)
 * - Stake must remain active whilst holding the certificate
 * - Not counted in total until they stake and initially vote
 * - 30 day (24 hour) window until un-frack enhances participation - making the loop fully self-sustainable
 * - Certificate NFT has ADA value - receiver gets staking rewards (at no loss, actually a gain)
 * - Can always burn or utilize the certificate
 * 
 * Py Allocation System:
 * - 1 Py can be allocated to multiple DReps if total allocation equals 1 (e.g., 0.5 + 0.5)
 * - To split Py, total must equal 1 Py across infinite candidates
 * - Capacity: Iagon 5000 TPS, ADA 1500 tx bundled per block
 * - Iagon settles 5000 transactions and can verify back on Cardano in bulk
 * - Capacity scales with Iagon, ERG, and ADA growth (exact numbers may vary)
 * - One person can support a whole party and allocate to each favorite accordingly
 * - Total allocation per wallet/day is never greater than 1 Py
 * - Can fill a DRep's pot up but won't allocate to anyone else's share - just let them vote for you indefinitely
 * - Non-custodial Py lock with burn mechanisms and DAO treasury fueling
 * 
 * DRep Earnings:
 * - If wallet has allocated to DRep, 20% goes to DRep once the vote is casted (not on burn)
 * - DRep pot fills up, can spend at any speed
 * 
 * REQUIREMENTS:
 * - Must be staking Cardano to vote (for platform voting certificate)
 * - Stake must remain active whilst holding the certificate
 * - Vote on any proposal to activate participation (with on-chain fee)
 * - Certificate only expires when no voting takes place
 * - Certificate is for the DRep (they earn Py so they handle the fee)
 * - Soulbound items can burn if wallet holder chooses, unless agreed in co-sign as terms
 * - DReps can make queues, anyone can make queues
 * - Delegate on Wallet display of a DRep
 * - Show DRep tag near name
 * - Hovering over DRep shows proposals collaborated on as a DRep (Voted/certificate)
 * - Click shows all proposals they're DReps in more detail
 * - Can earn Py from being active in multiple communities
 * - Full flexibility: proposals can be created that don't require staking, certificates of any kind
 */

export interface OptedInWallet {
  walletAddress: string;
  optedInAt: string;
  lastActiveAt: string;
  lastVoteAt?: string; // Last time wallet voted (certificate expires when no voting)
  isActive: boolean;
  isCounted: boolean; // Not counted until they stake and initially vote
  role: 'caster' | 'corep' | 'both'; // Caster: active individual vote, CORep: hands-off delegation (distinguished from Cardano DReps)
  dRepAllocations: Map<string, number>; // DRep address -> Py amount (can split 1 Py across multiple)
  totalAllocationsToday: number; // Total Py allocated today (never > 1)
  lastAllocationDate: string; // Date of last allocation (for daily reset)
  totalAllocations: number; // Total Py allocated (historical)
  isStakingCardano: boolean; // Must be staking Cardano to vote
  stakePoolId?: string; // Cardano stake pool ID
  certificates: string[]; // Multiple certificates (infinite supply)
  activeCertificateId?: string; // Currently active certificate
  hasDelegatedElsewhere?: boolean; // Info if delegated elsewhere
  pyLocked: number; // Non-custodial Py lock amount
}

export interface DRep {
  walletAddress: string;
  certificateId: string; // Soulbound certificate NFT ID (for platform voting in 30d window)
  mintedAt: string;
  totalAllocations: number; // Total Py allocated to this DRep
  totalEarned: number; // Total Py earned (20% of burns)
  pot: number; // Current pot (can spend at any speed)
  spent: number; // Total spent
  queueCoverage: number; // Queue coverage outside raiding content
  isActive: boolean;
  votingSway: number; // Current voting sway percentage (max 1% per DRep)
  maxVotingSway: number; // Max voting sway (1% - encourages new DReps and opinions)
  delegatingWallets: string[]; // Wallets that have delegated to this DRep
  queuesCreated: string[]; // Queue IDs created by this DRep
  canDeleteSoulbound: boolean; // Can burn soulbound NFT (unless agreed in co-sign as terms)
  proposalsCollaboratedOn: string[]; // Proposal IDs where DRep collaborated (voted/certificate)
  proposalsAsDRep: Map<string, DRepProposalInfo>; // Detailed info about proposals where they're DReps
  communitiesActiveIn: string[]; // Communities where DRep is active (can earn Py from multiple)
  isPlatformDRep: boolean; // DRep for the platform (not just community)
}

export interface DRepCertificate {
  certificateId: string;
  walletAddress: string; // Current holder (can be transferred)
  originalMinter: string; // Original wallet that minted it
  type: 'drep' | 'voter'; // DRep or Voter certificate
  mintedAt: string;
  activatedAt?: string; // When certificate was first used (timer starts here)
  lastVoteAt?: string; // Last time holder voted (certificate expires when no voting)
  expiresAt?: string; // Only set when no voting takes place (30 day / 24 hour window)
  soulBound: true; // Always soulbound
  canUnFrack: boolean; // Can un-frack when expired
  canDelete: boolean; // Can burn soulbound NFT (unless agreed in co-sign as terms)
  adaValue: number; // ADA value in certificate (receiver gets staking rewards)
  isActive: boolean; // Active if staking and has voted recently
  timerStarted: boolean; // Timer only goes down once activated
  metadata: {
    title: 'DRep Certificate' | 'Voter Certificate';
    description: string;
    adaName: 'DRep' | 'Voter'; // ADA name
  };
  transactionHash: string;
  transferable: boolean; // Can be sent to others
}

export interface DRepProposalInfo {
  proposalId: string;
  proposalTitle: string;
  proposalDescription: string;
  communityId?: string; // Community this proposal belongs to (if any)
  role: 'voter' | 'certificate_holder' | 'collaborator'; // How DRep participated
  pyEarned: number; // Py earned from this proposal
  votedAt?: string; // When DRep voted
  certificateMintedAt?: string; // When certificate was minted for this proposal
  isPlatformProposal: boolean; // Is this a platform-level proposal
  requiresStaking: boolean; // Does this proposal require staking
  requiresCertificate: boolean; // Does this proposal require certificate
}

export interface Proposal {
  proposalId: string;
  title: string;
  description: string;
  proposerWallet: string;
  communityId?: string; // Community this proposal belongs to (if any)
  isPlatformProposal: boolean; // Is this a platform-level proposal
  requiresStaking: boolean; // Does this proposal require staking (full flexibility)
  requiresCertificate: boolean; // Does this proposal require certificate (full flexibility)
  createdAt: string;
  status: 'active' | 'passed' | 'rejected' | 'expired';
  dRepsInvolved: string[]; // Wallet addresses of DReps involved
}

export interface PyBurnAllocation {
  burnId: string;
  walletAddress: string;
  pyBurned: number;
  leaderAllocation?: string; // If allocated to DRep (keeping field name for compatibility)
  leaderEarned: number; // 20% of burn if allocated to DRep
  timestamp: string;
  transactionHash: string;
}

export default class WalletOptInVotingService {
  private static instance: WalletOptInVotingService;
  private optedInWallets: Map<string, OptedInWallet> = new Map();
  private dReps: Map<string, DRep> = new Map();
  private certificates: Map<string, DRepCertificate> = new Map();
  private proposals: Map<string, Proposal> = new Map(); // All proposals (including flexible ones)
  private pyBurns: Map<string, PyBurnAllocation> = new Map();
  
  private readonly INACTIVITY_THRESHOLD_DAYS = 30;
  private readonly DREP_EARN_PERCENTAGE = 0.20; // 20% of vote goes to DRep when vote is casted
  private readonly MAX_PY_PER_DAY = 1; // Total allocation per wallet/day is never greater than 1 Py
  private readonly CERTIFICATE_EXPIRY_DAYS = 30; // Certificate expires after 30 days of no voting
  private readonly CERTIFICATE_EXPIRY_HOURS = 24; // 24 hour window for un-frack
  // Iagon: 5000 TPS (transactions per second)
  // ADA: 1500 transactions bundled per block
  // Iagon settles 5000 transactions and can verify back on Cardano in bulk
  // Capacity scales with Iagon, ERG, and ADA growth (exact numbers may vary)

  private constructor() {}

  public static getInstance(): WalletOptInVotingService {
    if (!WalletOptInVotingService.instance) {
      WalletOptInVotingService.instance = new WalletOptInVotingService();
    }
    return WalletOptInVotingService.instance;
  }

  /**
   * Activate 30d participation by voting on any proposal
   * Must be staking Cardano to vote
   * Vote on any proposal to activate 30d participation (with on-chain fee)
   */
  async activateParticipationByVoting(
    walletAddress: string,
    proposalId: string,
    transactionHash: string, // On-chain fee transaction hash
    blockfrostService?: any // BlockfrostService for staking verification
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if wallet is staking Cardano (required to vote)
      if (blockfrostService) {
        const delegation = await blockfrostService.getStakeDelegation(walletAddress);
        if (!delegation.isDelegated) {
          return {
            success: false,
            error: 'Must be staking Cardano to vote and activate participation',
          };
        }
      }

      // Activate participation - certificate only expires when no voting takes place
      const now = new Date();

      let wallet = this.optedInWallets.get(walletAddress);
      if (!wallet) {
        // Create new opted-in wallet
        wallet = {
          walletAddress,
          optedInAt: now.toISOString(),
          lastActiveAt: now.toISOString(),
          lastVoteAt: now.toISOString(),
          isActive: true,
          isCounted: true, // Now counted after staking and initial vote
          role: 'voter',
          dRepAllocations: new Map(),
          totalAllocationsToday: 0,
          lastAllocationDate: now.toISOString().split('T')[0],
          totalAllocations: 0,
          isStakingCardano: true,
          stakePoolId: blockfrostService ? (await blockfrostService.getStakeDelegation(walletAddress)).poolId : undefined,
          certificates: [],
          pyLocked: 0,
        };
      } else {
        // Update existing wallet
        wallet.lastActiveAt = now.toISOString();
        wallet.lastVoteAt = now.toISOString();
        wallet.isActive = true;
        wallet.isStakingCardano = true;
        wallet.isCounted = true; // Counted after voting
        if (blockfrostService) {
          const delegation = await blockfrostService.getStakeDelegation(walletAddress);
          wallet.stakePoolId = delegation.poolId;
        }
      }

      // Update certificate expiration - only expires when no voting takes place
      // Activate timer on first vote
      if (wallet.activeCertificateId) {
        const certificate = this.certificates.get(wallet.activeCertificateId);
        if (certificate) {
          // Activate timer on first vote
          if (!certificate.timerStarted) {
            certificate.timerStarted = true;
            certificate.activatedAt = now.toISOString();
          }
          certificate.lastVoteAt = now.toISOString();
          certificate.expiresAt = undefined; // Clear expiration - active as long as voting
          certificate.isActive = true;
          this.certificates.set(wallet.activeCertificateId, certificate);
        }
      }

      this.optedInWallets.set(walletAddress, wallet);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to activate participation',
      };
    }
  }

  /**
   * Opt-in wallet for voting
   * Must be staking Cardano to vote
   * Vote on any proposal to activate 30d participation (with on-chain fee)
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

        const now = new Date();
        const optedIn: OptedInWallet = {
          walletAddress,
          optedInAt: now.toISOString(),
          lastActiveAt: now.toISOString(),
          isActive: true,
          isCounted: false, // Not counted until they stake and initially vote
          role: 'voter',
          dRepAllocations: new Map(),
          totalAllocationsToday: 0,
          lastAllocationDate: now.toISOString().split('T')[0],
          totalAllocations: 0,
          isStakingCardano: true,
          stakePoolId: delegation.poolId,
          certificates: [],
          pyLocked: 0,
        };

        this.optedInWallets.set(walletAddress, optedIn);
        return { success: true };
      } else {
        // Without BlockfrostService, assume staking is verified elsewhere
        const now = new Date();
        const optedIn: OptedInWallet = {
          walletAddress,
          optedInAt: now.toISOString(),
          lastActiveAt: now.toISOString(),
          isActive: true,
          isCounted: false, // Not counted until they stake and initially vote
          role: 'voter',
          dRepAllocations: new Map(),
          totalAllocationsToday: 0,
          lastAllocationDate: now.toISOString().split('T')[0],
          totalAllocations: 0,
          isStakingCardano: true, // Assumed verified
          certificates: [],
          pyLocked: 0,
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
   * Not counted until they stake and initially vote
   */
  getTotalOptedIn(): number {
    return Array.from(this.optedInWallets.values()).filter(w => w.isCounted).length;
  }

  /**
   * Get active opted-in wallets
   * Only counted wallets that are active
   */
  getActiveOptedIn(): OptedInWallet[] {
    const now = new Date();
    const threshold = new Date(now.getTime() - this.INACTIVITY_THRESHOLD_DAYS * 24 * 60 * 60 * 1000);

    return Array.from(this.optedInWallets.values()).filter(wallet => {
      return wallet.isCounted && wallet.isActive && new Date(wallet.lastActiveAt) > threshold;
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
   * Mint certificate (Soulbound, Infinite Supply)
   * Wallets can mint as many certificates as they want and send them out
   * Certificate can be sent as soulbound to people to get them involved
   * Certificate only expires when no voting takes place
   * Stake must remain active whilst holding the certificate
   * Certificate NFT has ADA value - receiver gets staking rewards
   */
  async mintCertificate(
    walletAddress: string,
    transactionHash: string,
    type: 'drep' | 'voter' = 'drep',
    adaValue: number = 0, // ADA value in certificate (receiver gets staking rewards)
    canBurn: boolean = true,
    transferable: boolean = true, // Can be sent to others
    recipientAddress?: string // If sending to someone else
  ): Promise<{ success: boolean; certificate?: DRepCertificate; error?: string }> {
    try {
      // Check wallet is staking Cardano (stake must remain active whilst holding certificate)
      const wallet = this.optedInWallets.get(walletAddress);
      if (!wallet || !wallet.isStakingCardano) {
        return {
          success: false,
          error: 'Must be staking Cardano to mint certificate (stake must remain active whilst holding)',
        };
      }

      const certificateId = `${type}_cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      // Certificate only expires when no voting takes place (not after fixed time)
      // Timer only goes down once activated (first vote)
      // Certificates can stack - you can un-frack multiple at once
      const certificate: DRepCertificate = {
        certificateId,
        walletAddress: recipientAddress || walletAddress, // Can be sent to others
        originalMinter: walletAddress,
        type,
        mintedAt: now.toISOString(),
        activatedAt: undefined, // Set when first used (timer starts)
        lastVoteAt: undefined, // Set when holder votes
        expiresAt: undefined, // Only set when no voting takes place
        soulBound: true,
        canUnFrack: true,
        canDelete: canBurn,
        adaValue, // ADA value - receiver gets staking rewards
        isActive: false, // Active if staking and has voted recently
        timerStarted: false, // Timer only goes down once activated
        metadata: {
          title: type === 'drep' ? 'DRep Certificate' : 'Voter Certificate',
          description: type === 'drep' 
            ? 'Soulbound certificate granting DRep status. Timer only goes down once activated. Certificates can stack.'
            : 'Soulbound certificate granting Voter status. Timer only goes down once activated.',
          adaName: type === 'drep' ? 'DRep' : 'Voter',
        },
        transactionHash,
        transferable,
      };

      this.certificates.set(certificateId, certificate);

      // Update wallet with certificate (infinite supply - can mint many)
      if (!wallet.certificates) {
        wallet.certificates = [];
      }
      wallet.certificates.push(certificateId);
      
      // If this is for the wallet itself, set as active
      if (!recipientAddress) {
        wallet.activeCertificateId = certificateId;
      }

      this.optedInWallets.set(walletAddress, wallet);

      // If DRep type, create/update DRep record
      if (type === 'drep') {
        const dRepAddress = recipientAddress || walletAddress;
        let dRep = this.dReps.get(dRepAddress);
        if (!dRep) {
          dRep = {
            walletAddress: dRepAddress,
            certificateId,
            mintedAt: now.toISOString(),
            totalAllocations: 0,
            totalEarned: 0,
            pot: 0,
            spent: 0,
            queueCoverage: 0,
            isActive: false,
            votingSway: 0,
            maxVotingSway: 0.01,
            delegatingWallets: [],
            queuesCreated: [],
            canDeleteSoulbound: canBurn,
            proposalsCollaboratedOn: [],
            proposalsAsDRep: new Map(),
            communitiesActiveIn: [],
            isPlatformDRep: true,
          };
        } else {
          dRep.certificateId = certificateId; // Update to latest certificate
        }
        this.dReps.set(dRepAddress, dRep);
      }

      return { success: true, certificate };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint certificate',
      };
    }
  }

  /**
   * Allocate Py to DRep(s) with flexible splitting
   * 1 Py can be allocated to multiple DReps if total allocation equals 1 (e.g., 0.5 + 0.5)
   * Total allocation per wallet/day is never greater than 1 Py
   * Can fill a DRep's pot up but won't allocate to anyone else's share
   */
  async allocateToDRep(
    walletAddress: string,
    allocations: Array<{ dRepAddress: string; pyAmount: number }>, // Can split 1 Py across multiple
    fillPotOnly: boolean = false // If true, just fill pot without allocation share
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const wallet = this.optedInWallets.get(walletAddress);
      if (!wallet) {
        return { success: false, error: 'Wallet not opted-in' };
      }

      // Check staking is active (stake must remain active whilst holding certificate)
      if (!wallet.isStakingCardano) {
        return { success: false, error: 'Stake must remain active whilst holding certificate' };
      }

      // Check certificate is valid (only expires when no voting takes place)
      if (wallet.activeCertificateId) {
        const certificate = this.certificates.get(wallet.activeCertificateId);
        if (certificate && !certificate.isActive) {
          return {
            success: false,
            error: 'Certificate expired (no voting). Please vote to reactivate.',
          };
        }
      }

      const today = new Date().toISOString().split('T')[0];
      
      // Reset daily allocation if new day
      if (wallet.lastAllocationDate !== today) {
        wallet.totalAllocationsToday = 0;
        wallet.lastAllocationDate = today;
      }

      // Calculate total allocation amount
      const totalAllocation = allocations.reduce((sum, a) => sum + a.pyAmount, 0);

      // Check daily limit: Total allocation per wallet/day is never greater than 1 Py
      if (!fillPotOnly && wallet.totalAllocationsToday + totalAllocation > this.MAX_PY_PER_DAY) {
        return {
          success: false,
          error: `Daily allocation limit exceeded. Maximum ${this.MAX_PY_PER_DAY} Py per day. Already allocated: ${wallet.totalAllocationsToday}`,
        };
      }

      // Validate: To split Py, total must equal 1 Py across infinite candidates
      if (!fillPotOnly && totalAllocation !== 1 && allocations.length > 1) {
        return {
          success: false,
          error: 'To split Py across multiple DReps, total must equal exactly 1 Py',
        };
      }

      // Process allocations
      for (const allocation of allocations) {
        const dRep = this.dReps.get(allocation.dRepAddress);
        if (!dRep) {
          return { success: false, error: `DRep not found: ${allocation.dRepAddress}` };
        }

        if (fillPotOnly) {
          // Just fill pot without allocation share
          dRep.pot += allocation.pyAmount;
        } else {
          // Allocate Py share
          const currentAllocation = wallet.dRepAllocations.get(allocation.dRepAddress) || 0;
          wallet.dRepAllocations.set(allocation.dRepAddress, currentAllocation + allocation.pyAmount);
          
          if (!dRep.delegatingWallets.includes(walletAddress)) {
            dRep.delegatingWallets.push(walletAddress);
          }
          dRep.totalAllocations += allocation.pyAmount;
          dRep.pot += allocation.pyAmount; // Fill up DRep's pot
        }

        this.dReps.set(allocation.dRepAddress, dRep);
      }

      // Update wallet
      if (!fillPotOnly) {
        wallet.totalAllocationsToday += totalAllocation;
        wallet.totalAllocations += totalAllocation;
        wallet.pyLocked += totalAllocation; // Non-custodial Py lock
      }

      this.optedInWallets.set(walletAddress, wallet);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to allocate to DRep',
      };
    }
  }

  /**
   * Record vote and allocate 20% to DRep when vote is casted
   * If wallet has allocated to DRep, 20% goes to DRep once the vote is casted (not on burn)
   */
  async recordVote(params: {
    walletAddress: string;
    proposalId: string;
    voteAmount: number; // Py amount used for vote
    transactionHash: string;
  }): Promise<{ success: boolean; dRepEarned?: number; error?: string }> {
    try {
      const wallet = this.optedInWallets.get(params.walletAddress);
      if (!wallet) {
        return { success: false, error: 'Wallet not found' };
      }

      // Update last vote time (certificate only expires when no voting takes place)
      const now = new Date();
      wallet.lastVoteAt = now.toISOString();
      wallet.lastActiveAt = now.toISOString();

      // Update certificate - voting keeps it active and starts timer if not already started
      if (wallet.activeCertificateId) {
        const certificate = this.certificates.get(wallet.activeCertificateId);
        if (certificate) {
          // Activate timer on first vote
          if (!certificate.timerStarted) {
            certificate.timerStarted = true;
            certificate.activatedAt = now.toISOString();
          }
          certificate.lastVoteAt = now.toISOString();
          certificate.expiresAt = undefined; // Clear expiration - active as long as voting
          certificate.isActive = true;
          this.certificates.set(wallet.activeCertificateId, certificate);
        }
      }

      // Calculate DRep earnings from all allocations
      let totalDRepEarned = 0;
      const dRepEarnings: Map<string, number> = new Map();

      // If wallet has allocated to DRep(s), 20% goes to each DRep when vote is casted
      for (const [dRepAddress, pyAllocated] of wallet.dRepAllocations.entries()) {
        // Calculate proportional earnings based on allocation share
        const allocationShare = pyAllocated / wallet.totalAllocations;
        const dRepEarned = params.voteAmount * this.DREP_EARN_PERCENTAGE * allocationShare;
        
        const dRep = this.dReps.get(dRepAddress);
        if (dRep) {
          dRep.totalEarned += dRepEarned;
          dRep.pot += dRepEarned; // Keep filling up DRep's pot
          totalDRepEarned += dRepEarned;
          dRepEarnings.set(dRepAddress, dRepEarned);
          this.dReps.set(dRepAddress, dRep);
        }
      }

      this.optedInWallets.set(params.walletAddress, wallet);

      return { success: true, dRepEarned: totalDRepEarned };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record vote',
      };
    }
  }

  /**
   * Record Py burn (separate from vote allocation)
   */
  async recordPyBurn(params: {
    walletAddress: string;
    pyBurned: number;
    transactionHash: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const burn: PyBurnAllocation = {
        burnId: `burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        walletAddress: params.walletAddress,
        pyBurned: params.pyBurned,
        timestamp: new Date().toISOString(),
        transactionHash: params.transactionHash,
      };

      this.pyBurns.set(burn.burnId, burn);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record Py burn',
      };
    }
  }

  /**
   * DRep can spend from pot at any speed
   */
  async dRepSpend(
    dRepAddress: string,
    amount: number,
    purpose: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const dRep = this.dReps.get(dRepAddress);
      if (!dRep) {
        return { success: false, error: 'DRep not found' };
      }

      if (dRep.pot < amount) {
        return { success: false, error: 'Insufficient pot balance' };
      }

      dRep.pot -= amount;
      dRep.spent += amount;

      this.dReps.set(dRepAddress, dRep);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to spend from pot',
      };
    }
  }

  /**
   * Add queue coverage (another stream for covering Queues outside Raiding content)
   */
  async addQueueCoverage(
    dRepAddress: string,
    coverage: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const dRep = this.dReps.get(dRepAddress);
      if (!dRep) {
        return { success: false, error: 'DRep not found' };
      }

      dRep.queueCoverage += coverage;
      this.dReps.set(dRepAddress, dRep);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add queue coverage',
      };
    }
  }

  /**
   * Get DRep by wallet address
   */
  getDRep(walletAddress: string): DRep | undefined {
    return this.dReps.get(walletAddress);
  }

  /**
   * Get all DReps
   */
  getAllDReps(): DRep[] {
    return Array.from(this.dReps.values());
  }

  /**
   * Get opted-in wallet
   */
  getOptedInWallet(walletAddress: string): OptedInWallet | undefined {
    return this.optedInWallets.get(walletAddress);
  }

  /**
   * Get DRep certificate
   */
  getDRepCertificate(certificateId: string): DRepCertificate | undefined {
    return this.certificates.get(certificateId);
  }

  /**
   * Get DRep certificate by wallet
   */
  getDRepCertificateByWallet(walletAddress: string): DRepCertificate | undefined {
    return Array.from(this.certificates.values()).find(
      cert => cert.walletAddress === walletAddress
    );
  }

  /**
   * Check if wallet is a DRep
   */
  isDRep(walletAddress: string): boolean {
    return this.dReps.has(walletAddress);
  }

  /**
   * Get total active voters (for 50% threshold)
   * Only counts wallets that are counted (staked and voted)
   */
  getTotalActiveVoters(): number {
    return this.getActiveOptedIn().length;
  }

  /**
   * Get DRep statistics
   */
  getDRepStats(dRepAddress: string): {
    dRep: DRep;
    allocations: number;
    totalEarned: number;
    pot: number;
    spent: number;
    queueCoverage: number;
  } | null {
    const dRep = this.dReps.get(dRepAddress);
    if (!dRep) return null;

    // Count wallets that have allocated to this DRep
    const allocations = Array.from(this.optedInWallets.values()).filter(
      w => w.dRepAllocations.has(dRepAddress) && w.dRepAllocations.get(dRepAddress)! > 0
    ).length;

    return {
      dRep,
      allocations,
      totalEarned: dRep.totalEarned,
      pot: dRep.pot,
      spent: dRep.spent,
      queueCoverage: dRep.queueCoverage,
    };
  }

  /**
   * Un-frack expired certificate
   * Soulbound certificate expires and you un-frack
   * Fee must be paid for each certificate un-fracked
   */
  async unFrackCertificate(
    walletAddress: string,
    certificateId: string,
    unFrackService?: any // UnFrackService for un-fracking (handles fee payment)
  ): Promise<{ success: boolean; newCertificateId?: string; error?: string }> {
    try {
      const certificate = this.certificates.get(certificateId);
      if (!certificate || certificate.walletAddress !== walletAddress) {
        return { success: false, error: 'Certificate not found or not owned' };
      }

      // Check if certificate is expired (timer must have started)
      if (!this.isCertificateExpired(certificateId)) {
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

        // Create new certificate with reset timer
        const now = new Date();
        const newCertificateId = `${certificate.type}_cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newCertificate: DRepCertificate = {
          ...certificate,
          certificateId: newCertificateId,
          mintedAt: now.toISOString(),
          activatedAt: undefined, // Reset - timer starts on first vote
          lastVoteAt: undefined,
          expiresAt: undefined,
          isActive: false,
          timerStarted: false, // Reset timer
        };

        this.certificates.set(newCertificateId, newCertificate);

        // Update wallet
        const wallet = this.optedInWallets.get(walletAddress);
        if (wallet) {
          if (!wallet.certificates) {
            wallet.certificates = [];
          }
          wallet.certificates.push(newCertificateId);
          // Optionally set as active certificate
          if (!wallet.activeCertificateId) {
            wallet.activeCertificateId = newCertificateId;
          }
          this.optedInWallets.set(walletAddress, wallet);
        }

        // Update DRep if applicable
        if (certificate.type === 'drep') {
          const dRep = this.dReps.get(walletAddress);
          if (dRep) {
            dRep.certificateId = newCertificateId;
            this.dReps.set(walletAddress, dRep);
          }
        }

        return { success: true, newCertificateId };
      } else {
        // Without UnFrackService, reset certificate timer
        certificate.activatedAt = undefined;
        certificate.lastVoteAt = undefined;
        certificate.expiresAt = undefined;
        certificate.isActive = false;
        certificate.timerStarted = false; // Reset timer
        this.certificates.set(certificateId, certificate);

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
   * Un-frack multiple certificates at once
   * You can un-frack any amount of certificates if willing to pay the fee for each
   * No limit on quantity - fee must be paid for each certificate un-fracked
   */
  async unFrackMultipleCertificates(
    walletAddress: string,
    certificateIds: string[],
    unFrackService?: any // UnFrackService handles fee payment for each certificate
  ): Promise<{ success: boolean; unFrackedCount?: number; newCertificateIds?: string[]; error?: string }> {
    try {
      let unFrackedCount = 0;
      const newCertificateIds: string[] = [];

      for (const certificateId of certificateIds) {
        const certificate = this.certificates.get(certificateId);
        if (!certificate || certificate.walletAddress !== walletAddress) {
          continue;
        }

        if (!this.isCertificateExpired(certificateId)) {
          continue; // Not expired, skip
        }

        // Un-frack certificate (rejuvenate or mint fresh)
        const result = await this.unFrackCertificate(walletAddress, certificateId, unFrackService);
        if (result.success && result.newCertificateId) {
          unFrackedCount++;
          newCertificateIds.push(result.newCertificateId);
        }
      }

      return {
        success: true,
        unFrackedCount,
        newCertificateIds,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to un-frack multiple certificates',
      };
    }
  }

  /**
   * Burn soulbound NFT from wallet
   * Soulbound items can burn if wallet holder chooses
   * Unless agreed in co-sign as terms
   */
  async burnSoulboundNFT(
    walletAddress: string,
    certificateId: string,
    checkCoSigners: boolean = true
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const certificate = this.certificates.get(certificateId);
      if (!certificate || certificate.walletAddress !== walletAddress) {
        return { success: false, error: 'Certificate not found or not owned' };
      }

      // Soulbound items can burn if wallet holder chooses
      // Unless agreed in co-sign as terms
      if (!certificate.canDelete) {
        return {
          success: false,
          error: 'This soulbound NFT cannot be burned (agreed in co-sign as terms)',
        };
      }

      // Check if co-signers exist (unless agreed in co-sign as terms)
      if (checkCoSigners) {
        // TODO: Check for co-signers on this certificate
        // If co-signers exist and terms restrict burning, prevent burn
      }

      // Delete certificate
      this.certificates.delete(certificateId);

      // Update wallet
      const wallet = this.optedInWallets.get(walletAddress);
      if (wallet) {
        wallet.certificates = wallet.certificates.filter(id => id !== certificateId);
        if (wallet.activeCertificateId === certificateId) {
          wallet.activeCertificateId = undefined;
        }
        this.optedInWallets.set(walletAddress, wallet);
      }

      // Update DRep
      const dRep = this.dReps.get(walletAddress);
      if (dRep && dRep.certificateId === certificateId) {
        dRep.isActive = false; // DRep becomes inactive without certificate
        this.dReps.set(walletAddress, dRep);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to burn soulbound NFT',
      };
    }
  }

  /**
   * Create queue (DReps can make queues, anyone can make queues)
   */
  async createQueue(params: {
    creatorAddress: string;
    queueName: string;
    queueType: string;
    isDRep: boolean; // Whether creator is a DRep
  }): Promise<{ success: boolean; queueId?: string; error?: string }> {
    try {
      // Anyone can make queues (not just DReps)
      const queueId = `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // If creator is a DRep, track it
      if (params.isDRep) {
        const dRep = this.dReps.get(params.creatorAddress);
        if (dRep) {
          dRep.queuesCreated.push(queueId);
          this.dReps.set(params.creatorAddress, dRep);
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
   * Get wallet display info for DRep
   * Delegate on Wallet display of a DRep
   * Show DRep tag near name
   * Show info if someone has delegated elsewhere
   */
  getWalletDisplayInfo(walletAddress: string): {
    isDRep: boolean;
    dRepTag?: string;
    allocatedDRep?: string;
    hasDelegatedElsewhere: boolean;
    delegatingWallets?: string[]; // If this is a DRep, show who delegated
    votingSway?: number;
    certificateExpiresAt?: string;
    proposalsCollaboratedOn?: string[]; // For hover display
  } {
    const wallet = this.optedInWallets.get(walletAddress);
    const dRep = this.dReps.get(walletAddress);

    const isDRep = dRep !== undefined;
    const allocatedDReps = wallet?.dRepAllocations ? Array.from(wallet.dRepAllocations.keys()) : [];
    const hasDelegatedElsewhere = wallet?.hasDelegatedElsewhere || false;

    // Get certificate expiration (only expires when no voting takes place)
    let certificateExpiresAt: string | undefined;
    if (wallet?.activeCertificateId) {
      const cert = this.certificates.get(wallet.activeCertificateId);
      if (cert && this.isCertificateExpired(cert.certificateId) && cert.expiresAt) {
        certificateExpiresAt = cert.expiresAt;
      }
    }

    return {
      isDRep,
      dRepTag: isDRep ? 'DRep' : undefined,
      allocatedDRep: allocatedDReps.length > 0 ? allocatedDReps[0] : undefined, // First DRep for compatibility
      hasDelegatedElsewhere,
      delegatingWallets: dRep?.delegatingWallets,
      votingSway: dRep?.votingSway,
      certificateExpiresAt,
      proposalsCollaboratedOn: dRep?.proposalsCollaboratedOn || [],
    };
  }

  /**
   * Get proposals collaborated on as a DRep (for hover display)
   * Hovering over DRep on the wallet display shows proposals collaborated on as a DRep (Voted/certificate)
   */
  getDRepProposalsForHover(walletAddress: string): DRepProposalInfo[] {
    const dRep = this.dReps.get(walletAddress);
    if (!dRep) return [];

    return Array.from(dRep.proposalsAsDRep.values());
  }

  /**
   * Get detailed proposal info for DRep (for click display)
   * Click shows all proposals they're DReps in more detail
   * Can earn Py from being active in multiple communities
   */
  getDRepProposalsDetailed(walletAddress: string): {
    proposals: DRepProposalInfo[];
    totalPyEarned: number;
    communitiesActiveIn: string[];
    isPlatformDRep: boolean;
  } {
    const dRep = this.dReps.get(walletAddress);
    if (!dRep) {
      return {
        proposals: [],
        totalPyEarned: 0,
        communitiesActiveIn: [],
        isPlatformDRep: false,
      };
    }

    const proposals = Array.from(dRep.proposalsAsDRep.values());
    const totalPyEarned = proposals.reduce((sum, p) => sum + p.pyEarned, 0);

    return {
      proposals,
      totalPyEarned,
      communitiesActiveIn: dRep.communitiesActiveIn,
      isPlatformDRep: dRep.isPlatformDRep,
    };
  }

  /**
   * Check if wallet has delegated elsewhere
   * Show info if someone has delegated elsewhere
   */
  async checkDelegatedElsewhere(walletAddress: string): Promise<boolean> {
    const wallet = this.optedInWallets.get(walletAddress);
    if (!wallet) return false;

    // Check if wallet has allocated to a DRep
    // If allocatedLeader exists but wallet is also a DRep with delegations,
    // they might have delegated elsewhere
    const hasAllocatedDRep = wallet.allocatedLeader !== undefined;
    const isDRep = this.dReps.has(walletAddress);
    const dRep = isDRep ? this.dReps.get(walletAddress) : undefined;
    const hasDelegations = dRep && dRep.delegatingWallets.length > 0;

    // If wallet is a DRep with delegations AND has allocated to another DRep,
    // they have delegated elsewhere
    if (hasAllocatedDRep && hasDelegations) {
      wallet.hasDelegatedElsewhere = true;
      this.optedInWallets.set(walletAddress, wallet);
      return true;
    }

    return false;
  }

  /**
   * Get all delegating wallets for a DRep
   */
  getDelegatingWallets(dRepAddress: string): string[] {
    const dRep = this.dReps.get(dRepAddress);
    return dRep?.delegatingWallets || [];
  }

  /**
   * Check if certificate is expired
   * Certificate timer only goes down once activated (first vote)
   * Certificates can stack - you can un-frack any amount if willing to pay the fee
   * Certificate only expires when no voting takes place (30 days of no voting)
   */
  isCertificateExpired(certificateId: string): boolean {
    const certificate = this.certificates.get(certificateId);
    if (!certificate) return true;

    // Timer only starts once activated (first vote)
    if (!certificate.timerStarted || !certificate.activatedAt) {
      return false; // Not expired if timer hasn't started
    }

    // If certificate has expiration date set, check it
    if (certificate.expiresAt) {
      return new Date(certificate.expiresAt) < new Date();
    }

    // Check if 30 days passed since last vote (timer only counts down after activation)
    if (certificate.lastVoteAt) {
      const daysSinceLastVote = (new Date().getTime() - new Date(certificate.lastVoteAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLastVote >= this.CERTIFICATE_EXPIRY_DAYS) {
        // Set expiration date (30 day / 24 hour window for un-frack)
        const expiresAt = new Date(certificate.lastVoteAt);
        expiresAt.setDate(expiresAt.getDate() + this.CERTIFICATE_EXPIRY_DAYS);
        expiresAt.setHours(expiresAt.getHours() + this.CERTIFICATE_EXPIRY_HOURS);
        certificate.expiresAt = expiresAt.toISOString();
        certificate.isActive = false;
        this.certificates.set(certificateId, certificate);
        return true;
      }
    }

    return false;
  }

  /**
   * Transfer certificate to another wallet
   * Certificate can be sent as soulbound to people to get them involved
   * Certificate NFT has ADA value - receiver gets staking rewards
   */
  async transferCertificate(
    certificateId: string,
    fromAddress: string,
    toAddress: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const certificate = this.certificates.get(certificateId);
      if (!certificate) {
        return { success: false, error: 'Certificate not found' };
      }

      if (certificate.walletAddress !== fromAddress) {
        return { success: false, error: 'Certificate not owned by sender' };
      }

      if (!certificate.transferable) {
        return { success: false, error: 'Certificate is not transferable' };
      }

      // Update certificate holder
      certificate.walletAddress = toAddress;

      // Update wallets
      const fromWallet = this.optedInWallets.get(fromAddress);
      if (fromWallet) {
        fromWallet.certificates = fromWallet.certificates.filter(id => id !== certificateId);
        if (fromWallet.activeCertificateId === certificateId) {
          fromWallet.activeCertificateId = undefined;
        }
        this.optedInWallets.set(fromAddress, fromWallet);
      }

      const toWallet = this.optedInWallets.get(toAddress);
      if (toWallet) {
        if (!toWallet.certificates) {
          toWallet.certificates = [];
        }
        toWallet.certificates.push(certificateId);
        // Receiver gets staking rewards from ADA value in certificate
      }

      this.certificates.set(certificateId, certificate);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transfer certificate',
      };
    }
  }

  /**
   * Get expired certificates for wallet
   */
  getExpiredCertificates(walletAddress: string): DRepCertificate[] {
    return Array.from(this.certificates.values()).filter(
      cert => cert.walletAddress === walletAddress && this.isCertificateExpired(cert.certificateId)
    );
  }

  /**
   * Create flexible proposal (full flexibility)
   * Proposals can be created that don't require staking, certificates of any kind
   * This unlocks possibilities and data sets
   */
  async createFlexibleProposal(params: {
    title: string;
    description: string;
    proposerWallet: string;
    communityId?: string;
    isPlatformProposal?: boolean;
    requiresStaking?: boolean; // Full flexibility - can be false
    requiresCertificate?: boolean; // Full flexibility - can be false
  }): Promise<{ success: boolean; proposalId?: string; error?: string }> {
    try {
      const proposalId = `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const proposal: Proposal = {
        proposalId,
        title: params.title,
        description: params.description,
        proposerWallet: params.proposerWallet,
        communityId: params.communityId,
        isPlatformProposal: params.isPlatformProposal ?? false,
        requiresStaking: params.requiresStaking ?? false, // Full flexibility
        requiresCertificate: params.requiresCertificate ?? false, // Full flexibility
        createdAt: new Date().toISOString(),
        status: 'active',
        dRepsInvolved: [],
      };

      this.proposals.set(proposalId, proposal);

      return { success: true, proposalId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create flexible proposal',
      };
    }
  }

  /**
   * Record DRep participation in proposal
   * DRep can vote, hold certificate, or collaborate
   * Can earn Py from being active in multiple communities
   */
  async recordDRepProposalParticipation(params: {
    dRepAddress: string;
    proposalId: string;
    role: 'voter' | 'certificate_holder' | 'collaborator';
    pyEarned?: number;
    communityId?: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const dRep = this.dReps.get(params.dRepAddress);
      if (!dRep) {
        return { success: false, error: 'DRep not found' };
      }

      const proposal = this.proposals.get(params.proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      // Add to proposals collaborated on
      if (!dRep.proposalsCollaboratedOn.includes(params.proposalId)) {
        dRep.proposalsCollaboratedOn.push(params.proposalId);
      }

      // Add detailed proposal info
      const proposalInfo: DRepProposalInfo = {
        proposalId: params.proposalId,
        proposalTitle: proposal.title,
        proposalDescription: proposal.description,
        communityId: params.communityId || proposal.communityId,
        role: params.role,
        pyEarned: params.pyEarned || 0,
        votedAt: params.role === 'voter' ? new Date().toISOString() : undefined,
        certificateMintedAt: params.role === 'certificate_holder' ? new Date().toISOString() : undefined,
        isPlatformProposal: proposal.isPlatformProposal,
        requiresStaking: proposal.requiresStaking,
        requiresCertificate: proposal.requiresCertificate,
      };

      dRep.proposalsAsDRep.set(params.proposalId, proposalInfo);

      // Track community activity (can earn Py from multiple communities)
      if (params.communityId && !dRep.communitiesActiveIn.includes(params.communityId)) {
        dRep.communitiesActiveIn.push(params.communityId);
      }

      // Add DRep to proposal's involved list
      if (!proposal.dRepsInvolved.includes(params.dRepAddress)) {
        proposal.dRepsInvolved.push(params.dRepAddress);
      }

      this.dReps.set(params.dRepAddress, dRep);
      this.proposals.set(params.proposalId, proposal);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record DRep proposal participation',
      };
    }
  }
}

