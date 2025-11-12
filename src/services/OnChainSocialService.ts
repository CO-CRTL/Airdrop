/**
 * On-Chain Social Service
 * ZK proofs enable cost-efficient on-chain social features
 * - Likes (cheap, batched)
 * - Comments (immutable, especially first comment)
 * - Two-tier engagement: likes vs minted data
 */

import ZKProofService, { ZKProofResult } from './ZKProofService';
import PlutsTxBuilder from './PlutsTxBuilder';

export interface OnChainLike {
  id: string;
  userId: string;
  walletAddress: string;
  targetType: 'post' | 'video' | 'comment' | 'nft' | 'coin';
  targetId: string;
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
  batchId?: string; // For batched likes
}

export interface OnChainComment {
  id: string;
  userId: string;
  walletAddress: string;
  targetType: 'post' | 'video' | 'nft' | 'coin';
  targetId: string;
  content: string;
  isFirstComment: boolean; // Special status for first comment
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
  parentCommentId?: string; // For replies
  likes: number; // On-chain likes on this comment
}

export interface MintedEngagement {
  id: string;
  userId: string;
  walletAddress: string;
  targetType: 'post' | 'video' | 'nft' | 'coin' | 'screen' | 'analytics';
  targetId: string;
  data: any; // Minted data (analytics, screen state, etc.)
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
  // Shows they "really liked the content more than liking"
  engagementLevel: 'minted'; // Higher than regular like
}

export interface EngagementBatch {
  batchId: string;
  operations: Array<OnChainLike | OnChainComment | MintedEngagement>;
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
}

class OnChainSocialService {
  private static instance: OnChainSocialService;
  private likes: Map<string, OnChainLike[]> = new Map(); // targetId -> likes
  private comments: Map<string, OnChainComment[]> = new Map(); // targetId -> comments
  private mintedEngagements: Map<string, MintedEngagement[]> = new Map(); // targetId -> minted
  private batches: Map<string, EngagementBatch> = new Map();
  private zkProofService: ZKProofService;
  private txBuilder: PlutsTxBuilder;

  private constructor() {
    this.zkProofService = ZKProofService.getInstance();
    this.txBuilder = PlutsTxBuilder.getInstance();
  }

  public static getInstance(): OnChainSocialService {
    if (!OnChainSocialService.instance) {
      OnChainSocialService.instance = new OnChainSocialService();
    }
    return OnChainSocialService.instance;
  }

  /**
   * Like on-chain (batched for efficiency)
   * Cheap operation with ZK proof batching
   */
  async likeOnChain(params: {
    userId: string;
    walletAddress: string;
    targetType: OnChainLike['targetType'];
    targetId: string;
    chain?: 'ada' | 'erg';
  }): Promise<{ success: boolean; like?: OnChainLike; txHash?: string; error?: string }> {
    try {
      const chain = params.chain || 'ada';
      const likeId = `like_${params.targetType}_${params.targetId}_${params.userId}_${Date.now()}`;
      
      // Generate ZK proof for like
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'onchain_like',
        operationId: likeId,
        data: {
          userId: params.userId,
          targetType: params.targetType,
          targetId: params.targetId,
        },
        chainsIncluded: [chain],
        enablePrivacy: true,
        enableBatching: true,
      });

      // Build on-chain transaction (batched for efficiency)
      // In production, this would batch multiple likes together
      const txHash = await this.submitBatchedLike({
        likeId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        chain,
        zkProof,
      });

      const like: OnChainLike = {
        id: likeId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        chain,
        txHash,
        zkProof,
        timestamp: new Date().toISOString(),
      };

      // Store like
      const targetKey = `${params.targetType}_${params.targetId}`;
      const existingLikes = this.likes.get(targetKey) || [];
      existingLikes.push(like);
      this.likes.set(targetKey, existingLikes);

      return { success: true, like, txHash };
    } catch (error) {
      console.error('Error liking on-chain:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to like on-chain' };
    }
  }

  /**
   * Comment on-chain (immutable, especially first comment)
   */
  async commentOnChain(params: {
    userId: string;
    walletAddress: string;
    targetType: OnChainComment['targetType'];
    targetId: string;
    content: string;
    chain?: 'ada' | 'erg';
    parentCommentId?: string;
  }): Promise<{ success: boolean; comment?: OnChainComment; txHash?: string; error?: string }> {
    try {
      const chain = params.chain || 'ada';
      const commentId = `comment_${params.targetType}_${params.targetId}_${params.userId}_${Date.now()}`;
      
      // Check if this is the first comment
      const targetKey = `${params.targetType}_${params.targetId}`;
      const existingComments = this.comments.get(targetKey) || [];
      const isFirstComment = existingComments.length === 0;

      // Generate ZK proof for comment
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'onchain_comment',
        operationId: commentId,
        data: {
          userId: params.userId,
          targetType: params.targetType,
          targetId: params.targetId,
          isFirstComment,
          contentLength: params.content.length,
        },
        chainsIncluded: [chain],
        enablePrivacy: false, // Comments are public
        enableBatching: true,
      });

      // Build on-chain transaction
      const txHash = await this.submitComment({
        commentId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        content: params.content,
        chain,
        isFirstComment,
        zkProof,
      });

      const comment: OnChainComment = {
        id: commentId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        content: params.content,
        isFirstComment,
        chain,
        txHash,
        zkProof,
        timestamp: new Date().toISOString(),
        parentCommentId: params.parentCommentId,
        likes: 0,
      };

      // Store comment
      existingComments.push(comment);
      this.comments.set(targetKey, existingComments);

      return { success: true, comment, txHash };
    } catch (error) {
      console.error('Error commenting on-chain:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to comment on-chain' };
    }
  }

  /**
   * Mint engagement data (shows they "really liked the content more than liking")
   * For analytics, screen states, etc.
   */
  async mintEngagement(params: {
    userId: string;
    walletAddress: string;
    targetType: MintedEngagement['targetType'];
    targetId: string;
    data: any; // Analytics data, screen state, etc.
    chain?: 'ada' | 'erg';
  }): Promise<{ success: boolean; engagement?: MintedEngagement; txHash?: string; error?: string }> {
    try {
      const chain = params.chain || 'ada';
      const engagementId = `minted_${params.targetType}_${params.targetId}_${params.userId}_${Date.now()}`;
      
      // Generate ZK proof for minted engagement
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'minted_engagement',
        operationId: engagementId,
        data: {
          userId: params.userId,
          targetType: params.targetType,
          targetId: params.targetId,
          dataSize: JSON.stringify(params.data).length,
        },
        chainsIncluded: [chain],
        enablePrivacy: true,
        enableBatching: true,
      });

      // Build on-chain transaction (minting as NFT or metadata)
      const txHash = await this.submitMintedEngagement({
        engagementId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        data: params.data,
        chain,
        zkProof,
      });

      const engagement: MintedEngagement = {
        id: engagementId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        targetType: params.targetType,
        targetId: params.targetId,
        data: params.data,
        chain,
        txHash,
        zkProof,
        timestamp: new Date().toISOString(),
        engagementLevel: 'minted',
      };

      // Store minted engagement
      const targetKey = `${params.targetType}_${params.targetId}`;
      const existing = this.mintedEngagements.get(targetKey) || [];
      existing.push(engagement);
      this.mintedEngagements.set(targetKey, existing);

      return { success: true, engagement, txHash };
    } catch (error) {
      console.error('Error minting engagement:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to mint engagement' };
    }
  }

  /**
   * Submit batched like (multiple likes in one transaction)
   */
  private async submitBatchedLike(params: {
    likeId: string;
    userId: string;
    walletAddress: string;
    targetType: string;
    targetId: string;
    chain: 'ada' | 'erg';
    zkProof: ZKProofResult;
  }): Promise<string> {
    // In production, this would batch multiple likes together
    // For now, submit single like with ZK proof
    const metadata = {
      type: 'onchain_like',
      likeId: params.likeId,
      userId: params.userId,
      targetType: params.targetType,
      targetId: params.targetId,
      zkProofId: params.zkProof.proofId,
      timestamp: new Date().toISOString(),
    };

    // Build transaction with metadata
    const txCbor = await this.txBuilder.buildCardanoTx({
      chain: params.chain,
      fromAddress: params.walletAddress,
      recipients: [{ address: params.walletAddress, amount: 0 }], // Self-send with metadata
      metadata,
    });

    // In production, submit via CIP-30 or deep link
    return `like_tx_${params.likeId}_${Date.now()}`;
  }

  /**
   * Submit comment on-chain
   */
  private async submitComment(params: {
    commentId: string;
    userId: string;
    walletAddress: string;
    targetType: string;
    targetId: string;
    content: string;
    chain: 'ada' | 'erg';
    isFirstComment: boolean;
    zkProof: ZKProofResult;
  }): Promise<string> {
    const metadata = {
      type: 'onchain_comment',
      commentId: params.commentId,
      userId: params.userId,
      targetType: params.targetType,
      targetId: params.targetId,
      content: params.content,
      isFirstComment: params.isFirstComment,
      zkProofId: params.zkProof.proofId,
      timestamp: new Date().toISOString(),
    };

    // Build transaction with metadata (immutable comment)
    const txCbor = await this.txBuilder.buildCardanoTx({
      chain: params.chain,
      fromAddress: params.walletAddress,
      recipients: [{ address: params.walletAddress, amount: 0 }], // Self-send with metadata
      metadata,
    });

    // In production, submit via CIP-30 or deep link
    return `comment_tx_${params.commentId}_${Date.now()}`;
  }

  /**
   * Submit minted engagement on-chain
   */
  private async submitMintedEngagement(params: {
    engagementId: string;
    userId: string;
    walletAddress: string;
    targetType: string;
    targetId: string;
    data: any;
    chain: 'ada' | 'erg';
    zkProof: ZKProofResult;
  }): Promise<string> {
    const metadata = {
      type: 'minted_engagement',
      engagementId: params.engagementId,
      userId: params.userId,
      targetType: params.targetType,
      targetId: params.targetId,
      data: params.data,
      zkProofId: params.zkProof.proofId,
      timestamp: new Date().toISOString(),
    };

    // Build transaction with metadata (minted as NFT or metadata)
    const txCbor = await this.txBuilder.buildCardanoTx({
      chain: params.chain,
      fromAddress: params.walletAddress,
      recipients: [{ address: params.walletAddress, amount: 0 }], // Self-send with metadata
      metadata,
    });

    // In production, submit via CIP-30 or deep link
    return `minted_tx_${params.engagementId}_${Date.now()}`;
  }

  /**
   * Get likes for a target
   */
  getLikes(targetType: string, targetId: string): OnChainLike[] {
    const targetKey = `${targetType}_${targetId}`;
    return this.likes.get(targetKey) || [];
  }

  /**
   * Get comments for a target
   */
  getComments(targetType: string, targetId: string): OnChainComment[] {
    const targetKey = `${targetType}_${targetId}`;
    return this.comments.get(targetKey) || [];
  }

  /**
   * Get minted engagements for a target
   */
  getMintedEngagements(targetType: string, targetId: string): MintedEngagement[] {
    const targetKey = `${targetType}_${targetId}`;
    return this.mintedEngagements.get(targetKey) || [];
  }

  /**
   * Get first comment (special status)
   */
  getFirstComment(targetType: string, targetId: string): OnChainComment | null {
    const comments = this.getComments(targetType, targetId);
    return comments.find(c => c.isFirstComment) || null;
  }
}

export default OnChainSocialService;

