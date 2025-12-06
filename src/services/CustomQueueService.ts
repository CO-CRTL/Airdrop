/**
 * Custom Queue Service
 * 
 * Allows games/communities to create fully customizable queues with:
 * - NFT requirements (game handles classification and rates)
 * - Coin/token requirements
 * - OAuth requirements (if sufficiently decentralized)
 * - Burn requirements to join
 * - Certificate buffing
 * - Custom queue share calculation
 * - Integration with main Active sign queue
 * 
 * Games define their own rules, rates, and rewards
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CustomQueue {
  queueId: string;
  creatorId: string; // Game/community creator
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  
  // Entry Requirements
  requirements: QueueRequirement[];
  
  // Burn Requirements
  burnRequirements?: BurnRequirement[];
  
  // Buff System
  buffRules: QueueBuffRule[];
  
  // Queue Share Calculation
  shareCalculation: QueueShareConfig;
  
  // Integration
  integratedWithMainQueue: boolean;
  mainQueueSignId?: string; // ID when signed to main queue
  
  // AI Restrictions
  aiCannotJoin: boolean; // AI cannot join this queue
  
  // 24-Hour Restriction
  mainQueue24hRestriction: boolean; // Main queue: each wallet can only join once every 24 hours
  otherQueuesCanDisable24h: boolean; // Other queues can turn off 24h restriction
  
  // Button Customization
  buttonCustomization?: QueueButtonCustomization;
  
  // Queue Update Strategy
  updateStrategy?: 'old' | 'new'; // Old: First to fill (oldest first), New: Jump to new queue
  version?: number; // Queue version for tracking updates
  
  // Custom Roles
  customRoles?: QueueCustomRole[];
  
  // Security Requirements for Interactions
  interactionSecurity?: InteractionSecurity;
}

export interface InteractionSecurity {
  requiresPassword?: boolean; // Password required for interactions
  requiresCoSigning?: boolean; // Co-signing required for interactions
  passwordType?: 'password' | 'pin' | 'biometric' | 'wallet_signature';
  coSigningConfig?: {
    requiredSignatures: number; // Number of required signatures
    signerWalletIds?: string[]; // Specific wallet IDs that must sign
  };
  interactionTypes?: string[]; // Which interaction types require security (e.g., ['button_click', 'form_submit'])
}

export interface QueueRequirement {
  requirementId: string;
  type: 'nft' | 'coin' | 'oauth' | 'certificate' | 'custom';
  required: boolean;
  metadata: {
    // NFT requirements - game handles classification
    nftPolicyId?: string;
    nftAssetName?: string;
    nftClassification?: string; // Game-defined classification
    minQuantity?: number;
    
    // Coin requirements
    coinPolicyId?: string;
    coinAssetName?: string;
    minAmount?: number;
    
    // OAuth requirements (if sufficiently decentralized)
    oauthProvider?: string;
    oauthMinLevel?: number;
    oauthMinPlayTime?: number; // minutes
    
    // Certificate requirements
    certificateType?: 'drep' | 'voter';
    certificateActive?: boolean;
    
    // Custom requirements (game-defined)
    customRule?: any;
  };
}

export interface BurnRequirement {
  burnId: string;
  type: 'token' | 'nft' | 'custom';
  required: boolean;
  metadata: {
    // Token burn
    tokenPolicyId?: string;
    tokenAssetName?: string;
    burnAmount?: number;
    
    // NFT burn
    nftPolicyId?: string;
    nftAssetName?: string;
    burnQuantity?: number;
    
    // Custom burn (game-defined)
    customBurnRule?: any;
  };
}

export interface QueueBuffRule {
  buffId: string;
  name: string;
  type: 'certificate' | 'nft' | 'coin' | 'oauth' | 'custom';
  multiplier: number; // Priority/position multiplier
  metadata: {
    // Certificate buff
    certificateType?: 'drep' | 'voter';
    certificateMultiplier?: number;
    
    // NFT buff - game handles classification
    nftPolicyId?: string;
    nftClassification?: string;
    nftMultiplier?: number;
    
    // Coin buff
    coinPolicyId?: string;
    coinMinAmount?: number;
    coinMultiplier?: number;
    
    // OAuth buff
    oauthProvider?: string;
    oauthLevelMultiplier?: number;
    oauthPlayTimeMultiplier?: number;
    
    // Custom buff (game-defined)
    customBuffRule?: any;
  };
}

export interface QueueShareConfig {
  enabled: boolean;
  calculationMethod: 'equal' | 'nft_based' | 'coin_based' | 'oauth_based' | 'custom';
  metadata: {
    // NFT-based share - game handles classification
    nftShareRules?: {
      classification: string;
      shareMultiplier: number;
    }[];
    
    // Coin-based share
    coinShareRules?: {
      policyId: string;
      assetName: string;
      sharePerUnit: number;
    }[];
    
    // OAuth-based share
    oauthShareRules?: {
      provider: string;
      levelShare: number; // Share per level
      playTimeShare: number; // Share per minute
    }[];
    
    // Custom share calculation (game-defined)
    customShareFunction?: string; // Function name or reference
  };
}

export interface CustomQueueEntry {
  entryId: string;
  queueId: string;
  userId: string;
  walletAddress: string;
  joinedAt: Date;
  lastActive: Date;
  isActive: boolean;
  isOnline?: boolean; // For main queue compatibility
  
  // Requirements met
  requirementsMet: Map<string, boolean>; // requirementId -> met
  burnsCompleted: Map<string, boolean>; // burnId -> completed
  
  // Active buffs
  activeBuffs: QueueBuffRule[];
  effectivePriority: number;
  
  // Queue share
  queueShare: number; // 0-1, calculated by game rules
  
  // Position in queue
  queuePosition: number;
  
  // Game-specific data
  gameData?: any; // Game can store custom data
}

export interface QueueSignResult {
  success: boolean;
  signId?: string;
  queueId: string;
  entriesSigned: number;
  error?: string;
}

export interface QueueMintActivity {
  queueId: string;
  walletAddress: string;
  mintedAt: Date;
  transactionHash?: string;
}

export interface QueueWindow {
  queueId: string;
  windowNumber: number; // Window number starting from first sign (0, 1, 2, ...)
  windowStart: Date; // Fixed 24-hour window start
  windowEnd: Date; // Fixed 24-hour window end
  uniqueWallets: Set<string>; // Unique wallets that minted in this window
  totalMints: number;
  epochNumber: number; // UTC epoch (5 windows per epoch)
}

export interface QueueProposal {
  queueId: string;
  startedAt: Date; // When proposal started (first window with majority)
  consecutiveWindows: number; // Consecutive windows with majority (need 7 to topple)
  lastWindowNumber: number; // Last window where majority was maintained
  isActive: boolean; // Still maintaining majority
}

export interface QueueFirstSign {
  queueId: string;
  firstSignAt: Date; // First sign time (starts window 0)
  currentWindowNumber: number; // Current window number
  lastChecked: Date; // Last time we checked for window transition
}

export interface QueueFavorite {
  userId: string;
  queueId: string;
  favoritedAt: Date;
  isLocalMain?: boolean; // User's local main queue (swapped out locally)
}

export interface QueueButtonCustomization {
  buttonText: string; // Default: "Play", can be customized
  iconType?: 'ionicon' | 'symbol' | 'gif' | 'image'; // Icon type
  iconValue?: string; // Icon name (Ionicons), Symbol text, GIF URL, or Image URL
  buttonColor?: string; // Hex color
  buttonBackgroundColor?: string; // Hex color
  buttonBorderColor?: string; // Hex color
  buttonBorderRadius?: number; // Border radius in pixels
  buttonFontSize?: number; // Font size
  buttonFontWeight?: 'normal' | 'bold' | '600' | '700';
  buttonPadding?: {
    horizontal: number;
    vertical: number;
  };
  buttonShadow?: {
    enabled: boolean;
    color?: string;
    offset?: { width: number; height: number };
    radius?: number;
    opacity?: number;
  };
  buttonAnimation?: {
    enabled: boolean;
    type?: 'pulse' | 'glow' | 'rotate' | 'none';
    speed?: number; // Animation speed multiplier
  };
  // 24-hour timer display (doesn't interfere with on-chain countdown)
  showTimer?: boolean; // Show 24h timer on button
  timerPosition?: 'top' | 'bottom' | 'left' | 'right'; // Timer position relative to button
  timerFormat?: 'compact' | 'full'; // Timer display format
  
  // Cursor Effects
  cursorEffect?: {
    enabled: boolean;
    type?: 'trail' | 'glow' | 'sparkle' | 'ripple' | 'none';
    color?: string; // Cursor effect color
    intensity?: number; // 0-1, effect intensity
    speed?: number; // Animation speed multiplier
  };
  
  // Dynamic Speed Based on 24h Airdrop Amount
  dynamicSpeed?: {
    enabled: boolean; // Enable dynamic speed based on airdrop amounts
    baseSpeed: number; // Base speed in seconds (1-3s range)
    qpRange: {
      min: number; // Minimum QP for -50% speed (1s)
      max: number; // Maximum QP for +50% speed (3s)
    };
    reverseTrailCorrelation: boolean; // Trail effect reverse correlated (3s for +50%, 1s for -50%)
  };
}

export interface QueueCustomRole {
  roleId: string;
  roleName: string;
  userId: string; // User with this role
  permissions: {
    canEditInteractions: boolean; // Control placed components (Interactions)
    canEditCreation: boolean; // Control future placing (Creation)
    canEditButton: boolean; // Can edit button customization
    canEditQueue: boolean; // Can edit queue settings
    canManageRoles: boolean; // Can manage other roles (only creator can manage creator role)
  };
  createdBy: string; // User who assigned this role
  createdAt: Date;
}

class CustomQueueService {
  private static instance: CustomQueueService;
  private queues: Map<string, CustomQueue> = new Map();
  private queueEntries: Map<string, CustomQueueEntry[]> = new Map(); // queueId -> entries
  private mainQueueId: string | null = null; // Current main queue (null = default FairAirdropQueueService)
  private mintActivities: Map<string, QueueMintActivity[]> = new Map(); // queueId -> activities
  private queueWindows: Map<string, Map<number, QueueWindow>> = new Map(); // queueId -> windowNumber -> window
  private queueProposals: Map<string, QueueProposal> = new Map(); // queueId -> proposal (for toppling main)
  private queueFirstSigns: Map<string, QueueFirstSign> = new Map(); // queueId -> first sign info
  private userFavorites: Map<string, QueueFavorite[]> = new Map(); // userId -> favorites
  private readonly QUEUE_STORAGE_KEY = 'custom_queues';
  private readonly ENTRIES_STORAGE_KEY = 'custom_queue_entries';
  private readonly MAIN_QUEUE_KEY = 'main_queue_id';
  private readonly MINT_ACTIVITIES_KEY = 'queue_mint_activities';
  private readonly QUEUE_WINDOWS_KEY = 'queue_windows';
  private readonly QUEUE_PROPOSALS_KEY = 'queue_proposals';
  private readonly QUEUE_FIRST_SIGNS_KEY = 'queue_first_signs';
  private readonly FAVORITES_KEY = 'queue_favorites';
  // Cardano epoch alignment: 5 days per epoch, epochs start at 9:45 UTC (aligned with Cardano internal clock)
  // Windows are personal to each wallet tracker (start from wallet's first sign)
  // Each wallet can be active for 5 windows per epoch (5 wallet signs per epoch)
  private readonly EPOCH_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days (Cardano epoch)
  private readonly WINDOW_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours (1 day per window)
  private readonly WINDOWS_PER_EPOCH = 5; // 5 windows per epoch (5 days)
  private readonly MAX_WINDOWS_PER_EPOCH = 5; // Max wallet signs per epoch
  private readonly WINDOWS_TO_TOPPLE = 7; // 7 consecutive epochs needed to topple main queue

  private constructor() {
    this.loadQueues();
    this.loadEntries();
    this.loadMainQueue();
    this.loadMintActivities();
    this.loadQueueWindows();
    this.loadQueueProposals();
    this.loadQueueFirstSigns();
    this.loadFavorites();
    this.startWindowCheckers();
  }

  public static getInstance(): CustomQueueService {
    if (!CustomQueueService.instance) {
      CustomQueueService.instance = new CustomQueueService();
    }
    return CustomQueueService.instance;
  }

  /**
   * Create a custom queue (game/community creates their own)
   */
  async createQueue(params: {
    creatorId: string;
    name: string;
    description?: string;
    requirements?: QueueRequirement[];
    burnRequirements?: BurnRequirement[];
    buffRules?: QueueBuffRule[];
    shareCalculation?: QueueShareConfig;
    buttonCustomization?: QueueButtonCustomization;
    updateStrategy?: 'old' | 'new';
    customRoles?: QueueCustomRole[];
  }): Promise<{ success: boolean; queueId?: string; error?: string }> {
    try {
      const queueId = `custom_queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      const queue: CustomQueue = {
        queueId,
        creatorId: params.creatorId,
        name: params.name,
        description: params.description,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        requirements: params.requirements || [],
        burnRequirements: params.burnRequirements || [],
        buffRules: params.buffRules || [],
        shareCalculation: params.shareCalculation || {
          enabled: false,
          calculationMethod: 'equal',
          metadata: {},
        },
        integratedWithMainQueue: false,
        buttonCustomization: params.buttonCustomization,
        updateStrategy: params.updateStrategy || 'old', // Default: Old (First to fill)
        version: 1,
        customRoles: params.customRoles || [],
      };

      this.queues.set(queueId, queue);
      this.queueEntries.set(queueId, []);
      await this.saveQueues();

      return { success: true, queueId };
    } catch (error) {
      console.error('Error creating custom queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create queue',
      };
    }
  }

  /**
   * Join a custom queue (with requirements and burns)
   */
  async joinQueue(
    queueId: string,
    userId: string,
    walletAddress: string,
    gameData?: any,
    isAI: boolean = false // Check if joining as AI
  ): Promise<{ success: boolean; entryId?: string; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      if (!queue.isActive) {
        return { success: false, error: 'Queue is not active' };
      }

      // Check AI restriction: AI cannot join if aiCannotJoin is true
      if (isAI && queue.aiCannotJoin) {
        return { success: false, error: 'AI cannot join this queue' };
      }

      // Check 24-hour restriction for main queue
      if (queue.mainQueue24hRestriction) {
        const lastJoin = await this.getLastJoinTime(queueId, walletAddress);
        if (lastJoin) {
          const hoursSinceLastJoin = (Date.now() - lastJoin.getTime()) / (1000 * 60 * 60);
          if (hoursSinceLastJoin < 24) {
            return {
              success: false,
              error: `Main queue: Each wallet can only join once every 24 hours. Last join: ${Math.ceil(24 - hoursSinceLastJoin)} hours ago`,
            };
          }
        }
      }

      // Other queues can disable 24h restriction
      // If otherQueuesCanDisable24h is true and this is not main queue, skip 24h check
      // (Main queue check already done above)

      // Check if already in queue
      const entries = this.queueEntries.get(queueId) || [];
      const existingEntry = entries.find(e => e.userId === userId);
      if (existingEntry) {
        return { success: false, error: 'Already in queue' };
      }

      // Validate requirements
      const requirementsCheck = await this.validateRequirements(
        queueId,
        userId,
        walletAddress
      );
      if (!requirementsCheck.success) {
        return requirementsCheck;
      }

      // Check burn requirements
      const burnCheck = await this.validateBurnRequirements(
        queueId,
        userId,
        walletAddress
      );
      if (!burnCheck.success) {
        return burnCheck;
      }

      // Calculate active buffs
      const activeBuffs = await this.calculateActiveBuffs(queueId, userId, walletAddress);

      // Calculate queue share
      const queueShare = await this.calculateQueueShare(
        queueId,
        userId,
        walletAddress,
        activeBuffs
      );

      // Create entry
      const entryId = `entry_${queueId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const entry: CustomQueueEntry = {
        entryId,
        queueId,
        userId,
        walletAddress,
        joinedAt: new Date(),
        lastActive: new Date(),
        isActive: true,
        requirementsMet: requirementsCheck.requirementsMet || new Map(),
        burnsCompleted: burnCheck.burnsCompleted || new Map(),
        activeBuffs,
        effectivePriority: this.calculateEffectivePriority(activeBuffs),
        queueShare,
        queuePosition: entries.length,
        gameData,
      };

      entries.push(entry);
      this.queueEntries.set(queueId, entries);
      await this.saveEntries();

      // Record join time for 24h restriction
      await this.recordJoinTime(queueId, walletAddress);

      // Record mint activity for King of the Hill
      await this.recordQueueMint(queueId, walletAddress);

      return { success: true, entryId };
    } catch (error) {
      console.error('Error joining queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join queue',
      };
    }
  }

  /**
   * Get last join time for wallet in queue (for 24h restriction)
   */
  private async getLastJoinTime(queueId: string, walletAddress: string): Promise<Date | null> {
    const entries = this.queueEntries.get(queueId) || [];
    const walletEntries = entries.filter(e => e.walletAddress === walletAddress);
    if (walletEntries.length === 0) return null;

    // Get most recent entry (active or inactive)
    const sorted = walletEntries.sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime());
    return sorted[0].joinedAt;
  }

  /**
   * Record join time for 24h restriction tracking
   */
  private async recordJoinTime(queueId: string, walletAddress: string): Promise<void> {
    // Join time is already recorded in entry.joinedAt
    // This method can be extended for additional tracking if needed
  }

  /**
   * Validate queue requirements
   */
  private async validateRequirements(
    queueId: string,
    userId: string,
    walletAddress: string
  ): Promise<{
    success: boolean;
    requirementsMet?: Map<string, boolean>;
    error?: string;
  }> {
    const queue = this.queues.get(queueId);
    if (!queue) {
      return { success: false, error: 'Queue not found' };
    }

    const requirementsMet = new Map<string, boolean>();

    for (const requirement of queue.requirements) {
      if (!requirement.required) continue;

      let met = false;

      switch (requirement.type) {
        case 'nft':
          // Game handles NFT classification - just check if exists
          met = await this.checkNFTRequirement(
            walletAddress,
            requirement.metadata
          );
          break;

        case 'coin':
          met = await this.checkCoinRequirement(
            walletAddress,
            requirement.metadata
          );
          break;

        case 'oauth':
          met = await this.checkOAuthRequirement(
            userId,
            requirement.metadata
          );
          break;

        case 'certificate':
          met = await this.checkCertificateRequirement(
            walletAddress,
            requirement.metadata
          );
          break;

        case 'custom':
          // Game handles custom requirement validation
          met = await this.checkCustomRequirement(
            userId,
            walletAddress,
            requirement.metadata
          );
          break;
      }

      requirementsMet.set(requirement.requirementId, met);

      if (requirement.required && !met) {
        return {
          success: false,
          error: `Requirement not met: ${requirement.requirementId}`,
        };
      }
    }

    return { success: true, requirementsMet };
  }

  /**
   * Validate burn requirements
   */
  private async validateBurnRequirements(
    queueId: string,
    userId: string,
    walletAddress: string
  ): Promise<{
    success: boolean;
    burnsCompleted?: Map<string, boolean>;
    error?: string;
  }> {
    const queue = this.queues.get(queueId);
    if (!queue || !queue.burnRequirements || queue.burnRequirements.length === 0) {
      return { success: true, burnsCompleted: new Map() };
    }

    const burnsCompleted = new Map<string, boolean>();

    for (const burnReq of queue.burnRequirements) {
      if (!burnReq.required) continue;

      // Check if burn was completed (game handles burn verification)
      const completed = await this.checkBurnCompleted(
        userId,
        walletAddress,
        burnReq
      );

      burnsCompleted.set(burnReq.burnId, completed);

      if (burnReq.required && !completed) {
        return {
          success: false,
          error: `Burn requirement not met: ${burnReq.burnId}`,
        };
      }
    }

    return { success: true, burnsCompleted };
  }

  /**
   * Calculate active buffs for a user
   */
  private async calculateActiveBuffs(
    queueId: string,
    userId: string,
    walletAddress: string
  ): Promise<QueueBuffRule[]> {
    const queue = this.queues.get(queueId);
    if (!queue) return [];

    const activeBuffs: QueueBuffRule[] = [];

    for (const buffRule of queue.buffRules) {
      let applies = false;

      switch (buffRule.type) {
        case 'certificate':
          applies = await this.checkCertificateBuff(
            walletAddress,
            buffRule.metadata
          );
          break;

        case 'nft':
          // Game handles NFT classification
          applies = await this.checkNFTBuff(walletAddress, buffRule.metadata);
          break;

        case 'coin':
          applies = await this.checkCoinBuff(walletAddress, buffRule.metadata);
          break;

        case 'oauth':
          applies = await this.checkOAuthBuff(userId, buffRule.metadata);
          break;

        case 'custom':
          // Game handles custom buff
          applies = await this.checkCustomBuff(userId, walletAddress, buffRule.metadata);
          break;
      }

      if (applies) {
        activeBuffs.push(buffRule);
      }
    }

    return activeBuffs;
  }

  /**
   * Calculate queue share based on game rules
   */
  private async calculateQueueShare(
    queueId: string,
    userId: string,
    walletAddress: string,
    activeBuffs: QueueBuffRule[]
  ): Promise<number> {
    const queue = this.queues.get(queueId);
    if (!queue || !queue.shareCalculation.enabled) {
      return 1.0; // Equal share if not configured
    }

    const config = queue.shareCalculation;

    switch (config.calculationMethod) {
      case 'equal':
        return 1.0;

      case 'nft_based':
        return await this.calculateNFTShare(walletAddress, config.metadata);

      case 'coin_based':
        return await this.calculateCoinShare(walletAddress, config.metadata);

      case 'oauth_based':
        return await this.calculateOAuthShare(userId, config.metadata);

      case 'custom':
        // Game handles custom share calculation
        return await this.calculateCustomShare(userId, walletAddress, config.metadata);

      default:
        return 1.0;
    }
  }

  /**
   * Sign queue to main Active sign queue
   * This allows custom queue entries to be added to the main FairAirdropQueueService
   */
  async signToMainQueue(
    queueId: string,
    userId: string
  ): Promise<QueueSignResult> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, queueId, error: 'Queue not found' };
      }

      // Get user's entry in the custom queue
      const entries = this.queueEntries.get(queueId) || [];
      const userEntry = entries.find(e => e.userId === userId && e.isActive);
      
      if (!userEntry) {
        return { success: false, queueId, error: 'User not in queue or entry not active' };
      }

      // Create sign ID
      const signId = `main_sign_${queueId}_${userId}_${Date.now()}`;

      // Mark queue as integrated (if not already)
      if (!queue.integratedWithMainQueue) {
        queue.integratedWithMainQueue = true;
        queue.updatedAt = new Date();
        this.queues.set(queueId, queue);
        await this.saveQueues();
      }

      // Return entry data for main queue integration
      return {
        success: true,
        signId,
        queueId,
        entriesSigned: 1,
      };
    } catch (error) {
      console.error('Error signing queue to main queue:', error);
      return {
        success: false,
        queueId,
        error: error instanceof Error ? error.message : 'Failed to sign queue',
      };
    }
  }

  /**
   * Get queue entry data for main queue integration
   * Returns the entry with all buffs and share calculations applied
   */
  async getEntryForMainSign(
    queueId: string,
    userId: string
  ): Promise<CustomQueueEntry | null> {
    const entries = this.queueEntries.get(queueId) || [];
    return entries.find(e => e.userId === userId && e.isActive) || null;
  }

  /**
   * Get queue entries for main queue integration
   */
  async getQueueEntriesForMainSign(queueId: string): Promise<CustomQueueEntry[]> {
    const entries = this.queueEntries.get(queueId) || [];
    return entries.filter(e => e.isActive);
  }

  // Helper methods for requirement checking (games can override/extend these)

  private async checkNFTRequirement(
    walletAddress: string,
    metadata: QueueRequirement['metadata']
  ): Promise<boolean> {
    // Game handles NFT classification - this is a placeholder
    // Games should implement their own NFT checking logic
    return false; // Placeholder
  }

  private async checkCoinRequirement(
    walletAddress: string,
    metadata: QueueRequirement['metadata']
  ): Promise<boolean> {
    // Check coin balance
    // Implementation depends on wallet service
    return false; // Placeholder
  }

  private async checkOAuthRequirement(
    userId: string,
    metadata: QueueRequirement['metadata']
  ): Promise<boolean> {
    // Check OAuth connection and level/playtime
    // Implementation depends on OAuth service
    return false; // Placeholder
  }

  private async checkCertificateRequirement(
    walletAddress: string,
    metadata: QueueRequirement['metadata']
  ): Promise<boolean> {
    // Check certificate
    // Implementation depends on certificate service
    return false; // Placeholder
  }

  private async checkCustomRequirement(
    userId: string,
    walletAddress: string,
    metadata: QueueRequirement['metadata']
  ): Promise<boolean> {
    // Game handles custom requirement
    return false; // Placeholder
  }

  private async checkBurnCompleted(
    userId: string,
    walletAddress: string,
    burnReq: BurnRequirement
  ): Promise<boolean> {
    // Game handles burn verification
    // Check if burn transaction exists and is verified
    return false; // Placeholder
  }

  private async checkCertificateBuff(
    walletAddress: string,
    metadata: QueueBuffRule['metadata']
  ): Promise<boolean> {
    // Check if certificate buff applies
    return false; // Placeholder
  }

  private async checkNFTBuff(
    walletAddress: string,
    metadata: QueueBuffRule['metadata']
  ): Promise<boolean> {
    // Game handles NFT classification for buffs
    return false; // Placeholder
  }

  private async checkCoinBuff(
    walletAddress: string,
    metadata: QueueBuffRule['metadata']
  ): Promise<boolean> {
    // Check coin balance for buff
    return false; // Placeholder
  }

  private async checkOAuthBuff(
    userId: string,
    metadata: QueueBuffRule['metadata']
  ): Promise<boolean> {
    // Check OAuth for buff
    return false; // Placeholder
  }

  private async checkCustomBuff(
    userId: string,
    walletAddress: string,
    metadata: QueueBuffRule['metadata']
  ): Promise<boolean> {
    // Game handles custom buff
    return false; // Placeholder
  }

  private calculateEffectivePriority(buffs: QueueBuffRule[]): number {
    let multiplier = 1.0;
    for (const buff of buffs) {
      multiplier *= buff.multiplier;
    }
    return multiplier;
  }

  private async calculateNFTShare(
    walletAddress: string,
    metadata: QueueShareConfig['metadata']
  ): Promise<number> {
    // Game handles NFT-based share calculation
    return 1.0; // Placeholder
  }

  private async calculateCoinShare(
    walletAddress: string,
    metadata: QueueShareConfig['metadata']
  ): Promise<number> {
    // Calculate share based on coin holdings
    return 1.0; // Placeholder
  }

  private async calculateOAuthShare(
    userId: string,
    metadata: QueueShareConfig['metadata']
  ): Promise<number> {
    // Calculate share based on OAuth (if sufficiently decentralized)
    return 1.0; // Placeholder
  }

  private async calculateCustomShare(
    userId: string,
    walletAddress: string,
    metadata: QueueShareConfig['metadata']
  ): Promise<number> {
    // Game handles custom share calculation
    return 1.0; // Placeholder
  }

  // Storage methods

  private async loadQueues(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_STORAGE_KEY);
      if (stored) {
        const queues = JSON.parse(stored);
        queues.forEach((q: any) => {
          this.queues.set(q.queueId, {
            ...q,
            createdAt: new Date(q.createdAt),
            updatedAt: new Date(q.updatedAt),
            customRoles: q.customRoles?.map((r: any) => ({
              ...r,
              createdAt: new Date(r.createdAt),
            })) || [],
          });
        });
      }
    } catch (error) {
      console.error('Error loading queues:', error);
    }
  }

  private async saveQueues(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping queue save');
        return;
      }
      
      const queues = Array.from(this.queues.values()).map(q => ({
        ...q,
        createdAt: q.createdAt.toISOString(),
        updatedAt: q.updatedAt.toISOString(),
        customRoles: q.customRoles?.map(r => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
        })) || [],
      }));
      await AsyncStorage.setItem(this.QUEUE_STORAGE_KEY, JSON.stringify(queues));
    } catch (error) {
      console.error('Error saving queues:', error);
    }
  }

  private async loadEntries(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.ENTRIES_STORAGE_KEY);
      if (stored) {
        const entriesMap = JSON.parse(stored);
        Object.entries(entriesMap).forEach(([queueId, entries]: [string, any[]]) => {
          this.queueEntries.set(
            queueId,
            entries.map((e: any) => ({
              ...e,
              joinedAt: new Date(e.joinedAt),
              lastActive: new Date(e.lastActive),
              requirementsMet: new Map(e.requirementsMet || []),
              burnsCompleted: new Map(e.burnsCompleted || []),
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading entries:', error);
    }
  }

  private async saveEntries(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping entries save');
        return;
      }
      
      const entriesMap: Record<string, any[]> = {};
      this.queueEntries.forEach((entries, queueId) => {
        entriesMap[queueId] = entries.map(e => ({
          ...e,
          joinedAt: e.joinedAt.toISOString(),
          lastActive: e.lastActive.toISOString(),
          requirementsMet: Array.from(e.requirementsMet.entries()),
          burnsCompleted: Array.from(e.burnsCompleted.entries()),
        }));
      });
      await AsyncStorage.setItem(this.ENTRIES_STORAGE_KEY, JSON.stringify(entriesMap));
    } catch (error) {
      console.error('Error saving entries:', error);
    }
  }

  /**
   * Update queue entry (e.g., when buffs change, requirements updated)
   */
  async updateQueueEntry(
    queueId: string,
    userId: string,
    updates: Partial<CustomQueueEntry>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const entries = this.queueEntries.get(queueId) || [];
      const entry = entries.find(e => e.userId === userId);
      
      if (!entry) {
        return { success: false, error: 'Entry not found' };
      }

      // Update entry
      Object.assign(entry, updates);
      entry.lastActive = new Date();

      // Recalculate if needed
      if (updates.activeBuffs || updates.queueShare === undefined) {
        const queue = this.queues.get(queueId);
        if (queue) {
          entry.activeBuffs = await this.calculateActiveBuffs(queueId, userId, entry.walletAddress);
          entry.effectivePriority = this.calculateEffectivePriority(entry.activeBuffs);
          entry.queueShare = await this.calculateQueueShare(
            queueId,
            userId,
            entry.walletAddress,
            entry.activeBuffs
          );
        }
      }

      await this.saveEntries();
      return { success: true };
    } catch (error) {
      console.error('Error updating queue entry:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update entry',
      };
    }
  }

  /**
   * Recalculate queue positions based on effective priority
   */
  async recalculateQueuePositions(queueId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const entries = this.queueEntries.get(queueId) || [];
      const queue = this.queues.get(queueId);
      
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      // Recalculate all entries
      for (const entry of entries) {
        if (entry.isActive) {
          entry.activeBuffs = await this.calculateActiveBuffs(queueId, entry.userId, entry.walletAddress);
          entry.effectivePriority = this.calculateEffectivePriority(entry.activeBuffs);
          entry.queueShare = await this.calculateQueueShare(
            queueId,
            entry.userId,
            entry.walletAddress,
            entry.activeBuffs
          );
        }
      }

      // Sort by effective priority (highest first)
      entries.sort((a, b) => b.effectivePriority - a.effectivePriority);

      // Reassign positions
      entries.forEach((entry, index) => {
        entry.queuePosition = index;
      });

      await this.saveEntries();
      return { success: true };
    } catch (error) {
      console.error('Error recalculating queue positions:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to recalculate positions',
      };
    }
  }

  // Public getters

  getQueue(queueId: string): CustomQueue | null {
    return this.queues.get(queueId) || null;
  }

  getQueueEntries(queueId: string): CustomQueueEntry[] {
    return this.queueEntries.get(queueId) || [];
  }

  getAllQueues(): CustomQueue[] {
    return Array.from(this.queues.values());
  }

  getQueuesByCreator(creatorId: string): CustomQueue[] {
    return Array.from(this.queues.values()).filter(q => q.creatorId === creatorId);
  }

  /**
   * Record minting activity for a queue (called when wallet mints in queue)
   * This initializes the queue's first sign if needed and records activity
   */
  async recordQueueMint(
    queueId: string,
    walletAddress: string,
    transactionHash?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const now = new Date();
      
      // Initialize first sign if this is the first mint for this queue
      let firstSign = this.queueFirstSigns.get(queueId);
      if (!firstSign) {
        firstSign = {
          queueId,
          firstSignAt: now,
          currentWindowNumber: 0,
          lastChecked: now,
        };
        this.queueFirstSigns.set(queueId, firstSign);
        await this.saveQueueFirstSigns();
      }

      // Get current window for this queue (based on its first sign)
      const currentWindow = this.getCurrentWindowForQueue(queueId);
      
      // Check if this wallet already minted in current window
      const windowActivities = this.mintActivities.get(queueId) || [];
      const windowMints = windowActivities.filter(
        a => a.mintedAt >= currentWindow.windowStart && a.mintedAt < currentWindow.windowEnd
      );
      
      const alreadyMinted = windowMints.some(a => a.walletAddress === walletAddress);
      
      // Only count unique wallets per window (one mint per wallet per window)
      if (!alreadyMinted) {
        const activity: QueueMintActivity = {
          queueId,
          walletAddress,
          mintedAt: now,
          transactionHash,
        };
        
        windowActivities.push(activity);
        this.mintActivities.set(queueId, windowActivities);
        await this.saveMintActivities();
        
        // Update current window stats
        await this.updateQueueWindow(queueId, currentWindow.windowNumber, walletAddress);
      }

      return { success: true };
    } catch (error) {
      console.error('Error recording queue mint:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record mint',
      };
    }
  }

  /**
   * Get current window for a queue (based on its first sign time)
   * Each queue has its own window timeline starting from first sign
   */
  private getCurrentWindowForQueue(queueId: string): QueueWindow {
    const firstSign = this.queueFirstSigns.get(queueId);
    if (!firstSign) {
      // No first sign yet, return placeholder
      const now = new Date();
      return {
        queueId,
        windowNumber: 0,
        windowStart: now,
        windowEnd: new Date(now.getTime() + this.WINDOW_DURATION_MS),
        uniqueWallets: new Set(),
        totalMints: 0,
        epochNumber: this.getEpochNumber(now),
      };
    }

    const now = new Date();
    const timeSinceFirstSign = now.getTime() - firstSign.firstSignAt.getTime();
    const windowNumber = Math.floor(timeSinceFirstSign / this.WINDOW_DURATION_MS);
    
    // Calculate window start/end based on first sign
    const windowStart = new Date(
      firstSign.firstSignAt.getTime() + (windowNumber * this.WINDOW_DURATION_MS)
    );
    const windowEnd = new Date(windowStart.getTime() + this.WINDOW_DURATION_MS);
    
    // Get or create window
    const windows = this.queueWindows.get(queueId) || new Map();
    let window = windows.get(windowNumber);
    
    if (!window) {
      window = {
        queueId,
        windowNumber,
        windowStart,
        windowEnd,
        uniqueWallets: new Set(),
        totalMints: 0,
        epochNumber: this.getEpochNumber(windowStart),
      };
      windows.set(windowNumber, window);
      this.queueWindows.set(queueId, windows);
    }

    // Update current window number if needed
    if (windowNumber > firstSign.currentWindowNumber) {
      firstSign.currentWindowNumber = windowNumber;
      firstSign.lastChecked = now;
      this.queueFirstSigns.set(queueId, firstSign);
      this.saveQueueFirstSigns();
    }

    return window;
  }

  /**
   * Get Cardano epoch number (aligned with Cardano internal clock)
   * Cardano epoch 0 started on September 23, 2017 at 21:44:51 UTC
   * User wants epochs to align at 9:45 UTC, so we adjust the reference
   */
  private getEpochNumber(date: Date): number {
    // Cardano epoch 0 started on September 23, 2017 at 21:44:51 UTC
    // Align to 9:45 UTC for queue epochs
    const cardanoEpoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
    const epoch0Start = cardanoEpoch0Start; // Use Cardano epoch 0 as reference
    const timeSinceEpoch0 = date.getTime() - epoch0Start;
    return Math.floor(timeSinceEpoch0 / this.EPOCH_DURATION_MS);
  }

  /**
   * Get epoch start time for a given epoch number (aligned with Cardano)
   */
  private getEpochStartTime(epochNumber: number): Date {
    const cardanoEpoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
    return new Date(cardanoEpoch0Start + (epochNumber * this.EPOCH_DURATION_MS));
  }

  /**
   * Get all Windows for a queue (for Calendar display)
   */
  public async getQueueWindows(queueId: string): Promise<QueueWindow[]> {
    const windows = this.queueWindows.get(queueId);
    if (!windows) return [];
    
    return Array.from(windows.values()).sort((a, b) => a.windowNumber - b.windowNumber);
  }

  /**
   * Get all Windows for all queues (for Calendar display)
   */
  public async getAllWindows(): Promise<Array<QueueWindow & { queueName?: string }>> {
    const allWindows: Array<QueueWindow & { queueName?: string }> = [];
    
    for (const [queueId, windows] of this.queueWindows.entries()) {
      const queue = this.queues.get(queueId);
      const queueName = queue?.name;
      
      for (const window of windows.values()) {
        allWindows.push({
          ...window,
          queueName,
        });
      }
    }
    
    return allWindows.sort((a, b) => a.windowStart.getTime() - b.windowStart.getTime());
  }

  /**
   * Update queue window with mint activity
   */
  private async updateQueueWindow(
    queueId: string,
    windowNumber: number,
    walletAddress: string
  ): Promise<void> {
    try {
      const windows = this.queueWindows.get(queueId) || new Map();
      let window = windows.get(windowNumber);
      
      if (!window) {
        const firstSign = this.queueFirstSigns.get(queueId);
        if (!firstSign) return;
        
        const windowStart = new Date(
          firstSign.firstSignAt.getTime() + (windowNumber * this.WINDOW_DURATION_MS)
        );
        const windowEnd = new Date(windowStart.getTime() + this.WINDOW_DURATION_MS);
        
        window = {
          queueId,
          windowNumber,
          windowStart,
          windowEnd,
          uniqueWallets: new Set(),
          totalMints: 0,
          epochNumber: this.getEpochNumber(windowStart),
        };
      }

      // Add unique wallet
      window.uniqueWallets.add(walletAddress);
      window.totalMints += 1;

      windows.set(windowNumber, window);
      this.queueWindows.set(queueId, windows);
      await this.saveQueueWindows();

      // Check if this queue should start/continue a proposal
      await this.checkQueueProposal(queueId, windowNumber);
    } catch (error) {
      console.error('Error updating queue window:', error);
    }
  }

  /**
   * Check if queue should start/continue a proposal to topple main queue
   * Requires 7 consecutive windows of unique wallet majority
   * Compares queues by overlapping time windows (each queue has its own timeline)
   */
  private async checkQueueProposal(queueId: string, windowNumber: number): Promise<void> {
    try {
      const currentWindow = this.getCurrentWindowForQueue(queueId);
      const allQueues = Array.from(this.queues.keys());
      
      // Get all queues' unique wallet counts for windows that overlap with current window
      // Each queue has its own timeline, so we compare by time overlap
      const queueCounts: Array<{ queueId: string; uniqueWallets: number }> = [];
      const now = new Date();
      
      for (const qId of allQueues) {
        // Get the window for this queue that overlaps with current time
        const qWindow = this.getCurrentWindowForQueue(qId);
        
        // Check if windows overlap in time (within same 24h period from their respective first signs)
        // We compare by checking if they're in similar time periods
        // For simplicity, compare current windows of all queues
        if (qWindow && qWindow.uniqueWallets.size > 0) {
          queueCounts.push({
            queueId: qId,
            uniqueWallets: qWindow.uniqueWallets.size,
          });
        }
      }

      // Sort by unique wallets (descending)
      queueCounts.sort((a, b) => b.uniqueWallets - a.uniqueWallets);
      
      // Check if this queue has majority (most unique wallets)
      const hasMajority = queueCounts.length > 0 && 
        queueCounts[0].queueId === queueId && 
        queueCounts[0].uniqueWallets > 0;

      let proposal = this.queueProposals.get(queueId);
      
      if (hasMajority) {
        if (!proposal) {
          // Start new proposal
          proposal = {
            queueId,
            startedAt: currentWindow.windowStart,
            consecutiveWindows: 1,
            lastWindowNumber: windowNumber,
            isActive: true,
          };
          this.queueProposals.set(queueId, proposal);
        } else if (proposal.isActive) {
          // Continue proposal if consecutive
          if (windowNumber === proposal.lastWindowNumber + 1) {
            proposal.consecutiveWindows += 1;
            proposal.lastWindowNumber = windowNumber;
          } else {
            // Window gap, reset proposal
            proposal.consecutiveWindows = 1;
            proposal.lastWindowNumber = windowNumber;
            proposal.startedAt = currentWindow.windowStart;
          }
        } else {
          // Restart proposal
          proposal.isActive = true;
          proposal.consecutiveWindows = 1;
          proposal.lastWindowNumber = windowNumber;
          proposal.startedAt = currentWindow.windowStart;
        }
      } else {
        // Lost majority, deactivate proposal
        if (proposal) {
          proposal.isActive = false;
        }
      }

      await this.saveQueueProposals();

      // Check if proposal is ready to topple main queue (7 consecutive windows)
      if (proposal && proposal.isActive && proposal.consecutiveWindows >= this.WINDOWS_TO_TOPPLE) {
        await this.toppleMainQueue(queueId);
      }
    } catch (error) {
      console.error('Error checking queue proposal:', error);
    }
  }

  /**
   * Topple main queue (queue has maintained 7 consecutive windows of majority)
   */
  private async toppleMainQueue(newMainQueueId: string): Promise<void> {
    try {
      const previousMainQueue = this.mainQueueId;
      
      // Demote previous main queue
      this.mainQueueId = newMainQueueId;
      await this.saveMainQueue();

      // Reset proposal (it succeeded)
      const proposal = this.queueProposals.get(newMainQueueId);
      if (proposal) {
        proposal.isActive = false;
        proposal.consecutiveWindows = 0;
        await this.saveQueueProposals();
      }

      console.log(
        `👑 Queue ${newMainQueueId} toppled main queue after 7 consecutive windows of majority!`
      );
    } catch (error) {
      console.error('Error toppling main queue:', error);
    }
  }

  /**
   * Check window transitions for all queues
   * Each queue checks every 24 hours from its first sign
   */
  private async checkWindowTransitions(): Promise<void> {
    try {
      const now = new Date();
      
      // Check each queue's window transition
      for (const [queueId, firstSign] of this.queueFirstSigns.entries()) {
        const timeSinceLastCheck = now.getTime() - firstSign.lastChecked.getTime();
        
        // Check if 24 hours have passed since last check (from first sign)
        if (timeSinceLastCheck >= this.WINDOW_DURATION_MS) {
          // Calculate new window number
          const timeSinceFirstSign = now.getTime() - firstSign.firstSignAt.getTime();
          const newWindowNumber = Math.floor(timeSinceFirstSign / this.WINDOW_DURATION_MS);
          
          if (newWindowNumber > firstSign.currentWindowNumber) {
            // Window transition occurred
            await this.onWindowTransition(queueId, firstSign.currentWindowNumber, newWindowNumber);
            
            firstSign.currentWindowNumber = newWindowNumber;
            firstSign.lastChecked = now;
            this.queueFirstSigns.set(queueId, firstSign);
            await this.saveQueueFirstSigns();
          }
        }
      }
    } catch (error) {
      console.error('Error checking window transitions:', error);
    }
  }

  /**
   * Handle window transition (evaluate proposals, check for toppling)
   */
  private async onWindowTransition(
    queueId: string,
    oldWindowNumber: number,
    newWindowNumber: number
  ): Promise<void> {
    try {
      // Finalize old window and check proposals
      const windows = this.queueWindows.get(queueId) || new Map();
      const oldWindow = windows.get(oldWindowNumber);
      
      if (oldWindow) {
        // Check if queue had majority in this window
        await this.checkQueueProposal(queueId, oldWindowNumber);
      }
    } catch (error) {
      console.error('Error handling window transition:', error);
    }
  }

  /**
   * Start window checkers for all queues
   * Each queue checks every 24 hours from its first sign
   */
  private startWindowCheckers(): void {
    // Check every hour for window transitions (more frequent check, but only transitions at 24h marks)
    setInterval(() => {
      this.checkWindowTransitions();
    }, 60 * 60 * 1000); // Check every hour
    
    // Also check immediately
    this.checkWindowTransitions();
  }

  /**
   * Add queue to user's favorites
   */
  async addQueueFavorite(
    userId: string,
    queueId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      const favorites = this.userFavorites.get(userId) || [];
      
      // Check if already favorited
      if (favorites.some(f => f.queueId === queueId)) {
        return { success: false, error: 'Queue already in favorites' };
      }

      const favorite: QueueFavorite = {
        userId,
        queueId,
        favoritedAt: new Date(),
        isLocalMain: false,
      };

      favorites.push(favorite);
      this.userFavorites.set(userId, favorites);
      await this.saveFavorites();

      return { success: true };
    } catch (error) {
      console.error('Error adding queue favorite:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add favorite',
      };
    }
  }

  /**
   * Remove queue from user's favorites
   */
  async removeQueueFavorite(
    userId: string,
    queueId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const favorites = this.userFavorites.get(userId) || [];
      const filtered = favorites.filter(f => f.queueId !== queueId);
      
      if (filtered.length === favorites.length) {
        return { success: false, error: 'Queue not in favorites' };
      }

      this.userFavorites.set(userId, filtered);
      await this.saveFavorites();

      return { success: true };
    } catch (error) {
      console.error('Error removing queue favorite:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove favorite',
      };
    }
  }

  /**
   * Set user's local main queue (swaps out main queue locally for this user)
   */
  async setLocalMainQueue(
    userId: string,
    queueId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      const favorites = this.userFavorites.get(userId) || [];
      
      // Remove local main flag from all favorites
      favorites.forEach(f => {
        f.isLocalMain = false;
      });

      // Find or create favorite for this queue
      let favorite = favorites.find(f => f.queueId === queueId);
      if (!favorite) {
        favorite = {
          userId,
          queueId,
          favoritedAt: new Date(),
          isLocalMain: true,
        };
        favorites.push(favorite);
      } else {
        favorite.isLocalMain = true;
      }

      this.userFavorites.set(userId, favorites);
      await this.saveFavorites();

      return { success: true };
    } catch (error) {
      console.error('Error setting local main queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set local main queue',
      };
    }
  }

  /**
   * Get user's local main queue (if set, otherwise returns global main queue)
   */
  getLocalMainQueue(userId: string): string | null {
    const favorites = this.userFavorites.get(userId) || [];
    const localMain = favorites.find(f => f.isLocalMain);
    
    if (localMain) {
      return localMain.queueId;
    }
    
    return this.mainQueueId;
  }

  /**
   * Get user's favorite queues
   */
  getUserFavorites(userId: string): QueueFavorite[] {
    return this.userFavorites.get(userId) || [];
  }

  /**
   * Get current window for a queue
   */
  getCurrentQueueWindow(queueId: string): QueueWindow | null {
    const windows = this.queueWindows.get(queueId);
    if (!windows) return null;
    
    const firstSign = this.queueFirstSigns.get(queueId);
    if (!firstSign) return null;
    
    const currentWindow = this.getCurrentWindowForQueue(queueId);
    return windows.get(currentWindow.windowNumber) || null;
  }

  /**
   * Get queue proposal status
   */
  getQueueProposal(queueId: string): QueueProposal | null {
    return this.queueProposals.get(queueId) || null;
  }

  /**
   * Update queue (editing after creation)
   * Updates apply based on updateStrategy:
   * - 'old': Updates apply to oldest queue version first (First to fill)
   * - 'new': Updates apply to new queue version (jump to new)
   * NOTE: Main queue is never updated - this is only for new queues
   */
  async updateQueue(
    queueId: string,
    userId: string,
    updates: {
      name?: string;
      description?: string;
      requirements?: QueueRequirement[];
      burnRequirements?: BurnRequirement[];
      buffRules?: QueueBuffRule[];
      shareCalculation?: QueueShareConfig;
      buttonCustomization?: QueueButtonCustomization;
      updateStrategy?: 'old' | 'new';
      interactionSecurity?: InteractionSecurity;
    }
  ): Promise<{ success: boolean; error?: string; newVersion?: number }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      // Main queue cannot be updated - it's set up once
      const mainQueueId = this.getMainQueueId();
      if (queueId === mainQueueId) {
        return { success: false, error: 'Main queue cannot be updated. Create a new queue for updates.' };
      }

      // Check permissions: creator or role with canEditQueue
      const canEdit = this.hasEditPermission(queueId, userId, 'canEditQueue');
      if (!canEdit) {
        return { success: false, error: 'You do not have permission to edit this queue' };
      }

      const updateStrategy = updates.updateStrategy || queue.updateStrategy || 'old';
      const currentVersion = queue.version || 1;

      if (updateStrategy === 'new') {
        // Create new version - new users get updated queue
        const newVersion = currentVersion + 1;
        queue.version = newVersion;
        
        // Apply updates
        if (updates.name) queue.name = updates.name;
        if (updates.description !== undefined) queue.description = updates.description;
        if (updates.requirements) queue.requirements = updates.requirements;
        if (updates.burnRequirements) queue.burnRequirements = updates.burnRequirements;
        if (updates.buffRules) queue.buffRules = updates.buffRules;
        if (updates.shareCalculation) queue.shareCalculation = updates.shareCalculation;
        if (updates.buttonCustomization) queue.buttonCustomization = updates.buttonCustomization;
        if (updates.updateStrategy) queue.updateStrategy = updates.updateStrategy;
        if (updates.interactionSecurity) queue.interactionSecurity = updates.interactionSecurity;
      } else {
        // Old strategy: Update existing queue (applies to oldest entries first)
        if (updates.name) queue.name = updates.name;
        if (updates.description !== undefined) queue.description = updates.description;
        if (updates.requirements) queue.requirements = updates.requirements;
        if (updates.burnRequirements) queue.burnRequirements = updates.burnRequirements;
        if (updates.buffRules) queue.buffRules = updates.buffRules;
        if (updates.shareCalculation) queue.shareCalculation = updates.shareCalculation;
        if (updates.buttonCustomization) queue.buttonCustomization = updates.buttonCustomization;
        if (updates.updateStrategy) queue.updateStrategy = updates.updateStrategy;
        if (updates.interactionSecurity) queue.interactionSecurity = updates.interactionSecurity;
      }

      queue.updatedAt = new Date();
      this.queues.set(queueId, queue);
      await this.saveQueues();

      return { 
        success: true, 
        newVersion: updateStrategy === 'new' ? queue.version : undefined 
      };
    } catch (error) {
      console.error('Error updating queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update queue',
      };
    }
  }

  /**
   * Update button customization (doesn't interfere with on-chain countdown)
   */
  async updateButtonCustomization(
    queueId: string,
    userId: string,
    customization: QueueButtonCustomization
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      // Check permissions: creator or role with canEditButton
      const canEdit = this.hasEditPermission(queueId, userId, 'canEditButton');
      if (!canEdit) {
        return { success: false, error: 'You do not have permission to edit button' };
      }

      // Update button customization (visual only, doesn't affect on-chain timer)
      queue.buttonCustomization = customization;
      queue.updatedAt = new Date();
      this.queues.set(queueId, queue);
      await this.saveQueues();

      return { success: true };
    } catch (error) {
      console.error('Error updating button customization:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update customization',
      };
    }
  }

  /**
   * Check if user has edit permission for a specific action
   */
  hasEditPermission(
    queueId: string,
    userId: string,
    permission: 'canEditInteractions' | 'canEditCreation' | 'canEditButton' | 'canEditQueue' | 'canManageRoles'
  ): boolean {
    const queue = this.queues.get(queueId);
    if (!queue) return false;

    // Creator has all permissions
    if (queue.creatorId === userId) {
      return true;
    }

    // Check custom roles
    if (queue.customRoles) {
      const userRole = queue.customRoles.find(role => role.userId === userId);
      if (userRole && userRole.permissions[permission]) {
        return true;
      }
    }

    return false;
  }

  /**
   * Add or update custom role
   */
  async addCustomRole(
    queueId: string,
    creatorId: string,
    role: Omit<QueueCustomRole, 'roleId' | 'createdAt'>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      // Only creator can manage roles (including creator role editing)
      if (queue.creatorId !== creatorId) {
        // Check if user has canManageRoles permission
        if (!this.hasEditPermission(queueId, creatorId, 'canManageRoles')) {
          return { success: false, error: 'Only creator or users with manage roles permission can add roles' };
        }
      }

      if (!queue.customRoles) {
        queue.customRoles = [];
      }

      // Check if role already exists for this user
      const existingIndex = queue.customRoles.findIndex(r => r.userId === role.userId);
      const roleId = existingIndex >= 0 
        ? queue.customRoles[existingIndex].roleId 
        : `role_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const newRole: QueueCustomRole = {
        roleId,
        ...role,
        createdAt: existingIndex >= 0 ? queue.customRoles[existingIndex].createdAt : new Date(),
      };

      if (existingIndex >= 0) {
        queue.customRoles[existingIndex] = newRole;
      } else {
        queue.customRoles.push(newRole);
      }

      queue.updatedAt = new Date();
      this.queues.set(queueId, queue);
      await this.saveQueues();

      return { success: true };
    } catch (error) {
      console.error('Error adding custom role:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add role',
      };
    }
  }

  /**
   * Remove custom role
   */
  async removeCustomRole(
    queueId: string,
    creatorId: string,
    roleId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const queue = this.queues.get(queueId);
      if (!queue) {
        return { success: false, error: 'Queue not found' };
      }

      // Only creator can remove roles
      if (queue.creatorId !== creatorId) {
        if (!this.hasEditPermission(queueId, creatorId, 'canManageRoles')) {
          return { success: false, error: 'Only creator or users with manage roles permission can remove roles' };
        }
      }

      if (!queue.customRoles) {
        return { success: false, error: 'No roles to remove' };
      }

      queue.customRoles = queue.customRoles.filter(r => r.roleId !== roleId);
      queue.updatedAt = new Date();
      this.queues.set(queueId, queue);
      await this.saveQueues();

      return { success: true };
    } catch (error) {
      console.error('Error removing custom role:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove role',
      };
    }
  }

  /**
   * Check if interaction requires password/co-signing
   */
  async checkInteractionSecurity(
    queueId: string,
    interactionType: string,
    userId: string
  ): Promise<{ requiresAuth: boolean; requiresPassword?: boolean; requiresCoSigning?: boolean; error?: string }> {
    const queue = this.queues.get(queueId);
    if (!queue || !queue.interactionSecurity) {
      return { requiresAuth: false };
    }

    const security = queue.interactionSecurity;

    // Check if this interaction type requires security
    if (security.interactionTypes && security.interactionTypes.length > 0) {
      if (!security.interactionTypes.includes(interactionType)) {
        return { requiresAuth: false };
      }
    }

    return {
      requiresAuth: true,
      requiresPassword: security.requiresPassword,
      requiresCoSigning: security.requiresCoSigning,
    };
  }

  /**
   * Get user's roles for a queue
   */
  getUserRoles(queueId: string, userId: string): QueueCustomRole[] {
    const queue = this.queues.get(queueId);
    if (!queue) return [];

    const roles: QueueCustomRole[] = [];

    // Check if user is creator
    if (queue.creatorId === userId) {
      // Creator has implicit full permissions role
      roles.push({
        roleId: 'creator',
        roleName: 'Creator',
        userId,
        permissions: {
          canEditInteractions: true,
          canEditCreation: true,
          canEditButton: true,
          canEditQueue: true,
          canManageRoles: true,
        },
        createdBy: userId,
        createdAt: queue.createdAt,
      });
    }

    // Add custom roles
    if (queue.customRoles) {
      const userCustomRoles = queue.customRoles.filter(r => r.userId === userId);
      roles.push(...userCustomRoles);
    }

    return roles;
  }

  /**
   * Get all queue stats (for leaderboard/ranking)
   * Shows current window stats and proposal progress
   */
  getAllQueueStats(): Array<{
    queueId: string;
    queueName: string;
    currentWindow: number;
    uniqueWallets: number;
    totalMints: number;
    epochNumber: number;
    proposalProgress: number; // Consecutive windows / 7 needed
    isMain: boolean;
  }> {
    const stats: Array<{
      queueId: string;
      queueName: string;
      currentWindow: number;
      uniqueWallets: number;
      totalMints: number;
      epochNumber: number;
      proposalProgress: number;
      isMain: boolean;
    }> = [];

    this.queues.forEach((queue, queueId) => {
      const currentWindow = this.getCurrentQueueWindow(queueId);
      const proposal = this.queueProposals.get(queueId);
      
      if (currentWindow) {
        stats.push({
          queueId,
          queueName: queue.name,
          currentWindow: currentWindow.windowNumber,
          uniqueWallets: currentWindow.uniqueWallets.size,
          totalMints: currentWindow.totalMints,
          epochNumber: currentWindow.epochNumber,
          proposalProgress: proposal?.isActive 
            ? proposal.consecutiveWindows / this.WINDOWS_TO_TOPPLE 
            : 0,
          isMain: queueId === this.mainQueueId,
        });
      }
    });

    // Sort by unique wallets (descending)
    stats.sort((a, b) => b.uniqueWallets - a.uniqueWallets);

    return stats;
  }

  /**
   * Reset to default main queue (FairAirdropQueueService)
   */
  async resetToDefaultMainQueue(): Promise<{ success: boolean }> {
    try {
      this.mainQueueId = null;
      await this.saveMainQueue();
      return { success: true };
    } catch (error) {
      console.error('Error resetting to default main queue:', error);
      return { success: false };
    }
  }

  /**
   * Get current main queue ID (null = default FairAirdropQueueService)
   */
  getMainQueueId(): string | null {
    return this.mainQueueId;
  }

  /**
   * Check if a custom queue is set as main queue
   */
  isCustomQueueMain(): boolean {
    return this.mainQueueId !== null;
  }

  /**
   * Get main queue (if custom queue is set as main)
   */
  getMainQueue(): CustomQueue | null {
    if (!this.mainQueueId) {
      return null;
    }
    return this.queues.get(this.mainQueueId) || null;
  }

  /**
   * Add user to main queue (if custom queue is set as main)
   * This is called by ActiveSignService when signing Active
   */
  async addToMainQueue(
    userId: string,
    cardanoAddress: string,
    ergoAddress: string,
    btcAddress: string,
    tokensRequested: string[],
    windowsScore: number = 0,
    preferredChain: 'cardano' | 'ergo' | 'both' = 'both'
  ): Promise<{ success: boolean; queuePosition: number; message: string }> {
    try {
      if (!this.mainQueueId) {
        return {
          success: false,
          queuePosition: -1,
          message: 'No custom main queue set, use default FairAirdropQueueService',
        };
      }

      const queue = this.queues.get(this.mainQueueId);
      if (!queue) {
        return {
          success: false,
          queuePosition: -1,
          message: 'Main queue not found',
        };
      }

      // Check if already in queue
      const entries = this.queueEntries.get(this.mainQueueId) || [];
      const existingEntry = entries.find(e => e.userId === userId);
      if (existingEntry) {
        return {
          success: false,
          queuePosition: existingEntry.queuePosition,
          message: 'Already in main queue',
        };
      }

      // Validate requirements (if any)
      const requirementsCheck = await this.validateRequirements(
        this.mainQueueId,
        userId,
        cardanoAddress
      );
      if (!requirementsCheck.success && queue.requirements.some(r => r.required)) {
        return {
          success: false,
          queuePosition: -1,
          message: requirementsCheck.error || 'Requirements not met',
        };
      }

      // Check burn requirements (if any)
      const burnCheck = await this.validateBurnRequirements(
        this.mainQueueId,
        userId,
        cardanoAddress
      );
      if (!burnCheck.success && queue.burnRequirements?.some(b => b.required)) {
        return {
          success: false,
          queuePosition: -1,
          message: burnCheck.error || 'Burn requirements not met',
        };
      }

      // Calculate active buffs
      const activeBuffs = await this.calculateActiveBuffs(this.mainQueueId, userId, cardanoAddress);

      // Calculate queue share
      const queueShare = await this.calculateQueueShare(
        this.mainQueueId,
        userId,
        cardanoAddress,
        activeBuffs
      );

      // Create entry
      const entryId = `entry_${this.mainQueueId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const entry: CustomQueueEntry = {
        entryId,
        queueId: this.mainQueueId,
        userId,
        walletAddress: cardanoAddress, // Use cardano address as primary
        joinedAt: new Date(),
        lastActive: new Date(),
        isActive: true,
        requirementsMet: requirementsCheck.requirementsMet || new Map(),
        burnsCompleted: burnCheck.burnsCompleted || new Map(),
        activeBuffs,
        effectivePriority: this.calculateEffectivePriority(activeBuffs),
        queueShare,
        queuePosition: entries.length,
        gameData: {
          cardanoAddress,
          ergoAddress,
          btcAddress,
          tokensRequested,
          windowsScore,
          preferredChain,
        },
      };

      entries.push(entry);
      this.queueEntries.set(this.mainQueueId, entries);
      await this.saveEntries();

      // Record mint activity for King of the Hill
      await this.recordQueueMint(this.mainQueueId, cardanoAddress);

      // Recalculate positions based on effective priority
      await this.recalculateQueuePositions(this.mainQueueId);

      // Get updated position
      const updatedEntries = this.queueEntries.get(this.mainQueueId) || [];
      const updatedEntry = updatedEntries.find(e => e.userId === userId);
      const finalPosition = updatedEntry?.queuePosition ?? entries.length - 1;

      return {
        success: true,
        queuePosition: finalPosition,
        message: `Added to main queue at position ${finalPosition}`,
      };
    } catch (error) {
      console.error('Error adding to main queue:', error);
      return {
        success: false,
        queuePosition: -1,
        message: error instanceof Error ? error.message : 'Failed to add to main queue',
      };
    }
  }

  /**
   * Update online status in main queue
   */
  async updateMainQueueOnlineStatus(
    userId: string,
    isOnline: boolean = true
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.mainQueueId) {
        return { success: false, message: 'No custom main queue set' };
      }

      const entries = this.queueEntries.get(this.mainQueueId) || [];
      const entry = entries.find(e => e.userId === userId);

      if (!entry) {
        return { success: false, message: 'Not in main queue' };
      }

      entry.isOnline = isOnline;
      entry.lastActive = new Date();
      await this.saveEntries();

      return {
        success: true,
        message: isOnline ? 'Marked as online in main queue' : 'Marked as offline in main queue',
      };
    } catch (error) {
      console.error('Error updating main queue online status:', error);
      return { success: false, message: 'Failed to update status' };
    }
  }

  /**
   * Get player position in main queue
   */
  async getMainQueuePosition(userId: string): Promise<{
    position: number;
    totalPlayers: number;
    isOnline: boolean;
    lastActive: Date;
    queueShare: number;
    effectivePriority: number;
  } | null> {
    try {
      if (!this.mainQueueId) {
        return null;
      }

      const entries = this.queueEntries.get(this.mainQueueId) || [];
      const entry = entries.find(e => e.userId === userId);

      if (!entry) {
        return null;
      }

      return {
        position: entry.queuePosition,
        totalPlayers: entries.length,
        isOnline: entry.isActive,
        lastActive: entry.lastActive,
        queueShare: entry.queueShare,
        effectivePriority: entry.effectivePriority,
      };
    } catch (error) {
      console.error('Error getting main queue position:', error);
      return null;
    }
  }

  private async loadMainQueue(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.MAIN_QUEUE_KEY);
      if (stored) {
        this.mainQueueId = stored === 'null' ? null : stored;
      }
    } catch (error) {
      console.error('Error loading main queue:', error);
    }
  }

  private async saveMainQueue(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping main queue save');
        return;
      }
      
      await AsyncStorage.setItem(
        this.MAIN_QUEUE_KEY,
        this.mainQueueId || 'null'
      );
    } catch (error) {
      console.error('Error saving main queue:', error);
    }
  }

  private async loadMintActivities(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.MINT_ACTIVITIES_KEY);
      if (stored) {
        const activitiesMap = JSON.parse(stored);
        Object.entries(activitiesMap).forEach(([queueId, activities]: [string, any[]]) => {
          this.mintActivities.set(
            queueId,
            activities.map((a: any) => ({
              ...a,
              mintedAt: new Date(a.mintedAt),
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading mint activities:', error);
    }
  }

  private async saveMintActivities(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping mint activities save');
        return;
      }
      
      const activitiesMap: Record<string, any[]> = {};
      this.mintActivities.forEach((activities, queueId) => {
        activitiesMap[queueId] = activities.map(a => ({
          ...a,
          mintedAt: a.mintedAt.toISOString(),
        }));
      });
      await AsyncStorage.setItem(this.MINT_ACTIVITIES_KEY, JSON.stringify(activitiesMap));
    } catch (error) {
      console.error('Error saving mint activities:', error);
    }
  }

  private async loadQueueWindows(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_WINDOWS_KEY);
      if (stored) {
        const windowsMap = JSON.parse(stored);
        Object.entries(windowsMap).forEach(([queueId, windows]: [string, any]) => {
          const windowMap = new Map<number, QueueWindow>();
          Object.entries(windows).forEach(([windowNum, window]: [string, any]) => {
            windowMap.set(parseInt(windowNum), {
              ...window,
              windowStart: new Date(window.windowStart),
              windowEnd: new Date(window.windowEnd),
              uniqueWallets: new Set(window.uniqueWallets || []),
            });
          });
          this.queueWindows.set(queueId, windowMap);
        });
      }
    } catch (error) {
      console.error('Error loading queue windows:', error);
    }
  }

  private async saveQueueWindows(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping queue windows save');
        return;
      }
      
      const windowsMap: Record<string, Record<number, any>> = {};
      this.queueWindows.forEach((windows, queueId) => {
        const windowsObj: Record<number, any> = {};
        windows.forEach((window, windowNum) => {
          windowsObj[windowNum] = {
            ...window,
            windowStart: window.windowStart.toISOString(),
            windowEnd: window.windowEnd.toISOString(),
            uniqueWallets: Array.from(window.uniqueWallets),
          };
        });
        windowsMap[queueId] = windowsObj;
      });
      await AsyncStorage.setItem(this.QUEUE_WINDOWS_KEY, JSON.stringify(windowsMap));
    } catch (error) {
      console.error('Error saving queue windows:', error);
    }
  }

  private async loadQueueProposals(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_PROPOSALS_KEY);
      if (stored) {
        const proposalsMap = JSON.parse(stored);
        Object.entries(proposalsMap).forEach(([queueId, proposal]: [string, any]) => {
          this.queueProposals.set(queueId, {
            ...proposal,
            startedAt: new Date(proposal.startedAt),
          });
        });
      }
    } catch (error) {
      console.error('Error loading queue proposals:', error);
    }
  }

  private async saveQueueProposals(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping queue proposals save');
        return;
      }
      
      const proposalsMap: Record<string, any> = {};
      this.queueProposals.forEach((proposal, queueId) => {
        proposalsMap[queueId] = {
          ...proposal,
          startedAt: proposal.startedAt.toISOString(),
        };
      });
      await AsyncStorage.setItem(this.QUEUE_PROPOSALS_KEY, JSON.stringify(proposalsMap));
    } catch (error) {
      console.error('Error saving queue proposals:', error);
    }
  }

  private async loadQueueFirstSigns(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_FIRST_SIGNS_KEY);
      if (stored) {
        const signsMap = JSON.parse(stored);
        Object.entries(signsMap).forEach(([queueId, sign]: [string, any]) => {
          this.queueFirstSigns.set(queueId, {
            ...sign,
            firstSignAt: new Date(sign.firstSignAt),
            lastChecked: new Date(sign.lastChecked),
          });
        });
      }
    } catch (error) {
      console.error('Error loading queue first signs:', error);
    }
  }

  private async saveQueueFirstSigns(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping queue first signs save');
        return;
      }
      
      const signsMap: Record<string, any> = {};
      this.queueFirstSigns.forEach((sign, queueId) => {
        signsMap[queueId] = {
          ...sign,
          firstSignAt: sign.firstSignAt.toISOString(),
          lastChecked: sign.lastChecked.toISOString(),
        };
      });
      await AsyncStorage.setItem(this.QUEUE_FIRST_SIGNS_KEY, JSON.stringify(signsMap));
    } catch (error) {
      console.error('Error saving queue first signs:', error);
    }
  }

  private async loadFavorites(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.FAVORITES_KEY);
      if (stored) {
        const favoritesMap = JSON.parse(stored);
        Object.entries(favoritesMap).forEach(([userId, favorites]: [string, any[]]) => {
          this.userFavorites.set(
            userId,
            favorites.map((f: any) => ({
              ...f,
              favoritedAt: new Date(f.favoritedAt),
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  }

  private async saveFavorites(): Promise<void> {
    try {
      // Only save if cloud save is enabled
      const cloudSaveEnabled = await this.checkCloudSaveEnabled();
      if (!cloudSaveEnabled) {
        console.log('Cloud save not enabled, skipping favorites save');
        return;
      }
      
      const favoritesMap: Record<string, any[]> = {};
      this.userFavorites.forEach((favorites, userId) => {
        favoritesMap[userId] = favorites.map(f => ({
          ...f,
          favoritedAt: f.favoritedAt.toISOString(),
        }));
      });
      await AsyncStorage.setItem(this.FAVORITES_KEY, JSON.stringify(favoritesMap));
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  }
}

export default CustomQueueService;

