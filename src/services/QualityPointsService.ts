/**
 * Quality Points (QP) Service
 * 
 * Unified system for tracking Quality Points across Manual and Auto pillars
 * - I-VII tiers for each action (actions stack infinitely)
 * - I-∞ for long-form content (films, extended content)
 * - Words-based calculation (rounded up, like AI tokens)
 * - Check-in: Manual QP refresh on wallet
 * - Check-out: Mint trophies via Dispenser, burn CO
 * - QP ONLY from decentralized sources: 5+ decentralized sources + Iagon
 * - Trophies and QP don't expire - coins and NFTs are on-chain
 */

import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import ErgoDispenserService from './ErgoDispenserService';

const client = generateClient<Schema>();

// Allowed decentralized sources for QP validation (5+ sources + Iagon)
const ALLOWED_DECENTRALIZED_SOURCES = [
  'iagon',      // Required: Iagon
  'cardano',    // ADA
  'ergo',       // ERG
  'filecoin',   // FIL
  'ethereum',   // ETH
  'bitcoin',    // BTC
  'polygon',    // MATIC
  'solana',     // SOL
  'avalanche',  // AVAX
  'arbitrum',   // ARB
  'optimism',   // OP
  'base',       // BASE
] as const;

type DecentralizedSource = typeof ALLOWED_DECENTRALIZED_SOURCES[number];

export type QualityTier = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'Infinity';
export type PillarType = 'manual' | 'auto';
export type ContentType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'film' | 'long_form';

export interface QPInteraction {
  id: string;
  userId: string;
  pillar: PillarType;
  action: string;
  contentType?: ContentType;
  qualityTier: QualityTier;
  qpEarned: number;
  wordsCount?: number; // Total words (rounded up) for QP calculation
  timestamp: Date;
  proofHash: string;
  filecoinCid?: string; // Stored on Filecoin/IPFS
  metadata?: {
    duration?: number; // For video/film content (minutes)
    pages?: number; // For documents
    frames?: number; // For video/film
  };
}

export interface QPSession {
  id: string;
  userId: string;
  pillar: PillarType;
  startTime: Date;
  endTime?: Date;
  interactions: QPInteraction[];
  totalQP: number; // Can stack infinitely (no cap)
  status: 'active' | 'checked_in' | 'checked_out';
}

export interface TrophyMintRequest {
  trophyId: string;
  qpRequired: number;
  coRequired: number;
  name: string;
  description: string;
  imageUrl: string;
}

export interface CheckInResult {
  qpAdded: number;
  totalQP: number;
  interactionsProcessed: number;
  sessionQP: number;
}

export interface CheckOutResult {
  success: boolean;
  trophy?: TrophyMintRequest;
  txHash?: string;
  error?: string;
}

// Quality Tier to QP Mapping (I-VII for all task tips, Infinity for long-form)
const QUALITY_TIER_QP: Record<QualityTier, number> = {
  'I': 1,
  'II': 2,
  'III': 3,
  'IV': 4,
  'V': 5,
  'VI': 6,
  'VII': 7,
  'Infinity': Infinity, // For films and long-form content
};

/**
 * Calculate QP from steps with progressive boost
 * - 1 QP per step (starts at 1)
 * - Progressively increases to 3 QP per step
 * - Caps at 30,000 steps (3 QP per step max)
 * - Balances 1 to 3 = ~2 average
 * - Allows prolonged boosted rewards
 */
function calculateStepQP(steps: number): { qpPerStep: number; totalQP: number; tier: QualityTier } {
  // Progressive boost: 1 QP per step → 3 QP per step
  // Linear progression from 0 to 30,000 steps
  const maxSteps = 30000;
  const cappedSteps = Math.min(steps, maxSteps);
  
  // Calculate QP per step (1 to 3)
  // At 0 steps: 1 QP per step
  // At 30,000 steps: 3 QP per step
  // Linear: qpPerStep = 1 + (cappedSteps / maxSteps) * 2
  const qpPerStep = cappedSteps === 0 ? 1 : 1 + (cappedSteps / maxSteps) * 2;
  
  // Total QP = steps * qpPerStep
  const totalQP = Math.floor(cappedSteps * qpPerStep);
  
  // Determine tier based on total QP
  let tier: QualityTier = 'I';
  if (totalQP >= 60000) tier = 'VII'; // 30k steps * 3 = 90k QP
  else if (totalQP >= 40000) tier = 'VI';
  else if (totalQP >= 25000) tier = 'V';
  else if (totalQP >= 15000) tier = 'IV';
  else if (totalQP >= 8000) tier = 'III';
  else if (totalQP >= 3000) tier = 'II';
  
  return { qpPerStep, totalQP, tier };
}

/**
 * Calculate QP from words (rounded up, like AI tokens)
 */
function calculateQPFromWords(words: number, contentType?: ContentType): { tier: QualityTier; qp: number } {
  const roundedWords = Math.ceil(words);
  
  // Long-form content (films, extended videos) can earn I-∞
  if (contentType === 'film' || contentType === 'long_form') {
    if (roundedWords >= 100000) return { tier: 'Infinity', qp: Infinity };
    if (roundedWords >= 50000) return { tier: 'VII', qp: 7 };
    if (roundedWords >= 25000) return { tier: 'VI', qp: 6 };
    if (roundedWords >= 10000) return { tier: 'V', qp: 5 };
    if (roundedWords >= 5000) return { tier: 'IV', qp: 4 };
    if (roundedWords >= 1000) return { tier: 'III', qp: 3 };
    if (roundedWords >= 500) return { tier: 'II', qp: 2 };
    return { tier: 'I', qp: 1 };
  }
  
  // Standard content (I-VII)
  if (roundedWords >= 10000) return { tier: 'VII', qp: 7 };
  if (roundedWords >= 5000) return { tier: 'VI', qp: 6 };
  if (roundedWords >= 2500) return { tier: 'V', qp: 5 };
  if (roundedWords >= 1000) return { tier: 'IV', qp: 4 };
  if (roundedWords >= 500) return { tier: 'III', qp: 3 };
  if (roundedWords >= 100) return { tier: 'II', qp: 2 };
  return { tier: 'I', qp: 1 };
}

/**
 * Determine quality tier for action
 */
function determineQualityTier(action: string, words?: number, contentType?: ContentType): QualityTier {
  if (words !== undefined) {
    return calculateQPFromWords(words, contentType).tier;
  }
  
  // Action-based tier mapping
  const actionTierMap: Record<string, QualityTier> = {
    // Typing/Text
    'typing_words_correctly': 'I',
    'spell_check_pass': 'II',
    'grammar_check_pass': 'III',
    'document_edited': 'IV',
    'document_published': 'V',
    
    // Media
    'taking_picture': 'I',
    'saving_picture': 'II',
    'editing_picture': 'III',
    'uploading_picture': 'IV',
    'picture_shared': 'V',
    
    // Video/Film
    'video_created': 'IV',
    'film_created': 'Infinity',
    'long_form_content': 'Infinity',
    
    // Professional - CV Example: Making CV (I+) then posting it = VII
    'creating_cv': 'II', // Making CV (I+)
    'posting_cv_for_job': 'VII', // Posting CV = VII (completion and collaboration)
    'applying_for_job': 'III',
    'completing_job_interview': 'IV',
    'getting_hired': 'VI',
    
    // Work Activities (Work IS part of living - QP for everything with outputs)
    // I-VII for all task tips, QP is all-around completion end to end
    'completing_work_task': 'II',
    'submitting_work_deliverable': 'III',
    'work_output_created': 'III', // Any work that produces output
    'service_delivered': 'IV', // Service completion
    'client_satisfaction_high': 'V', // Quality work
    
    // OAuth/On-chain Tasks Measuring Reputation (II-VII)
    'oauth_send_transaction': 'II', // Send via OAuth
    'oauth_receive_transaction': 'II', // Receive via OAuth
    'onchain_send_transaction': 'III', // Send on-chain
    'onchain_receive_transaction': 'III', // Receive on-chain
    
    // Collaboration Tasks (Higher based on gravitas - sparking collaboration)
    'collaboration_task_tax_client': 'V', // Walking through tax with client
    'collaboration_task_high_gravitas': 'VI', // High gravitas collaboration
    'collaboration_task_completion': 'VII', // Completion and collaboration (VII)
    
    // Animal Care Work
    'completing_dog_walk': 'II', // Animal care work
    'completing_pet_sitting': 'III',
    'completing_pet_care': 'III', // General pet care
    'completing_horse_riding_service': 'IV',
    'completing_zoo_job': 'V',
    'completing_animal_care': 'III', // All animal care activities
    
    // Work Life Balance & Engagement
    'getting_client': 'IV', // Networking/engagement
    'exploring_community': 'II', // Platform engagement
    'exploring_clubs': 'II',
    'work_life_balance_activity': 'III', // Living around work
    'platform_engagement': 'II', // Clicking, exploring platform
    'community_participation': 'II', // Joining communities/clubs
    
    // Property
    'viewing_property': 'II',
    'scheduling_viewing': 'III',
    'making_offer': 'V',
    'purchasing_property': 'VII',
    
    // Gaming
    'downloading_game': 'I',
    'completing_game': 'IV',
    'achieving_highscore': 'V',
    
    // Cloud Tasks (1 QP)
    'cloud_task_completed': 'I', // Cloud tasks = 1 QP
    
    // OAuth Button Click (1 QP + 20% green bonus)
    'oauth_button_clicked': 'I', // End user clicking OAuth button = 1 QP + 20% green bonus
    
    // OAuth Provider Connections (Quality Points for connecting providers)
    // QP is accounting for connecting to OAuth on-chain
    'oauth_connected_google': 'II',
    'oauth_connected_microsoft': 'II',
    'oauth_connected_facebook': 'II',
    'oauth_connected_instagram': 'II',
    'oauth_connected_threads': 'II',
    'oauth_connected_messenger': 'II',
    'oauth_connected_whatsapp': 'II',
    'oauth_connected_discord': 'II',
    'oauth_connected_snapchat': 'II',
    'oauth_connected_github': 'III',
    'oauth_connected_airtable': 'III',
    'oauth_connected_twitch': 'II',
    'oauth_connected_twitter': 'II',
    'oauth_connected_spotify': 'II',
    'oauth_connected_shopify': 'III',
    'oauth_connected_depop': 'III',
    'oauth_connected_vinted': 'III',
    'oauth_connected_stockx': 'III',
    'oauth_connected_stripe': 'III',
    'oauth_connected_brave': 'I',
    'oauth_connected_chrome': 'I',
    'oauth_connected_edge': 'I',
    'oauth_connected_bing': 'I',
    'oauth_connected_firefox': 'I',
    'oauth_connected_safari': 'I',
    'oauth_connected_opera': 'I',
    'oauth_connected_vivaldi': 'I',
    
    // OAuth Actions (Verified actions on partner/parent platforms - not the platform itself)
    // More OAuth connections = more QP potential
    // Friend once and it benefits all platforms
    'oauth_action_facebook_like': 'I',
    'oauth_action_facebook_share': 'II',
    'oauth_action_facebook_comment': 'II',
    'oauth_action_facebook_post': 'IV',
    'oauth_action_facebook_react': 'I',
    
    'oauth_action_instagram_like': 'I',
    'oauth_action_instagram_share': 'II',
    'oauth_action_instagram_comment': 'II',
    'oauth_action_instagram_post': 'IV',
    'oauth_action_instagram_save': 'I',
    
    'oauth_action_twitter_like': 'I',
    'oauth_action_twitter_retweet': 'II',
    'oauth_action_twitter_reply': 'II',
    'oauth_action_twitter_post': 'IV',
    'oauth_action_twitter_follow': 'III',
    
    'oauth_action_discord_react': 'I',
    'oauth_action_discord_comment': 'II',
    'oauth_action_discord_post': 'IV',
    'oauth_action_discord_follow': 'III',
    
    'oauth_action_snapchat_share': 'II',
    'oauth_action_snapchat_post': 'IV',
    
    'oauth_action_whatsapp_share': 'II',
    'oauth_action_whatsapp_reply': 'II',
    
    'oauth_action_messenger_share': 'II',
    'oauth_action_messenger_reply': 'II',
    
    'oauth_action_threads_like': 'I',
    'oauth_action_threads_share': 'II',
    'oauth_action_threads_comment': 'II',
    'oauth_action_threads_post': 'IV',
    
    'oauth_action_github_comment': 'II',
    'oauth_action_github_follow': 'III',
    'oauth_action_github_post': 'IV',
    
    'oauth_action_twitch_follow': 'III',
    'oauth_action_twitch_comment': 'II',
    
    'oauth_action_spotify_save': 'I',
    'oauth_action_spotify_share': 'II',
    
    // Generic OAuth actions (for any provider)
    'oauth_action_like': 'I',
    'oauth_action_share': 'II',
    'oauth_action_comment': 'II',
    'oauth_action_post': 'IV',
    'oauth_action_follow': 'III',
    'oauth_action_react': 'I',
    'oauth_action_save': 'I',
    'oauth_action_retweet': 'II',
    'oauth_action_reply': 'II',
    
    // Apple HomeKit / Appliances
    'appliance_connected_homekit': 'III',
    'appliance_active_homekit': 'II',
    'appliance_efficient_homekit': 'III',
    'appliance_data_shared_homekit': 'II',
    'appliance_maintenance_homekit': 'VI',
    
    // Widget Sharing (Sharer gets NO QP, friend gets QP when using with OAuth)
    'widget_shared': 'I', // Sharing widget = I (but NO QP awarded to sharer - special handling)
    'widget_used_with_oauth': 'II', // Friend using shared widget with OAuth = II
  };
  
  return actionTierMap[action] || 'I';
}

class QualityPointsService {
  private static instance: QualityPointsService;
  private sessions: Map<string, QPSession> = new Map();
  private userQP: Map<string, { manual: number; auto: number }> = new Map();

  private constructor() {}

  /**
   * Validate that QP source is from allowed decentralized sources
   * QP ONLY from decentralized sources: 5+ sources + Iagon
   */
  private validateDecentralizedSource(source: string): boolean {
    const normalizedSource = source.toLowerCase();
    return ALLOWED_DECENTRALIZED_SOURCES.includes(normalizedSource as DecentralizedSource);
  }

  /**
   * Get QP source from interaction metadata or action
   */
  private getQPSource(params: {
    action: string;
    metadata?: any;
    filecoinCid?: string;
  }): string | null {
    // Check metadata for explicit source
    if (params.metadata?.source) {
      return params.metadata.source;
    }

    // Check for Filecoin CID (indicates Filecoin source)
    if (params.filecoinCid) {
      return 'filecoin';
    }

    // Check action for chain indicators
    const action = params.action.toLowerCase();
    if (action.includes('iagon')) return 'iagon';
    if (action.includes('cardano') || action.includes('ada')) return 'cardano';
    if (action.includes('ergo') || action.includes('erg')) return 'ergo';
    if (action.includes('ethereum') || action.includes('eth')) return 'ethereum';
    if (action.includes('bitcoin') || action.includes('btc')) return 'bitcoin';
    if (action.includes('filecoin') || action.includes('fil')) return 'filecoin';

    // Default: assume Iagon-backed (most common)
    return 'iagon';
  }

  public static getInstance(): QualityPointsService {
    if (!QualityPointsService.instance) {
      QualityPointsService.instance = new QualityPointsService();
    }
    return QualityPointsService.instance;
  }

  /**
   * Record walking activity with 24-hour rolling window
   * Window starts from wallet creation time
   */
  async recordWalkingActivity(
    userId: string,
    steps: number
  ): Promise<{ qpEarned: number; tier: QualityTier; windowStart: Date; windowEnd: Date; qpPerStep: number }> {
    try {
      // Get wallet creation time
      const walletCreationTime = await this.getWalletCreationTime(userId);
      
      // Calculate current 24-hour window based on wallet creation
      const now = new Date();
      const timeSinceCreation = now.getTime() - walletCreationTime.getTime();
      const windowNumber = Math.floor(timeSinceCreation / (24 * 60 * 60 * 1000));
      const windowStart = new Date(walletCreationTime.getTime() + (windowNumber * 24 * 60 * 60 * 1000));
      const windowEnd = new Date(windowStart.getTime() + (24 * 60 * 60 * 1000));
      
      // Get steps for current window
      const windowSteps = await this.getStepsForWindow(userId, windowStart);
      const totalSteps = windowSteps + steps;
      
      // Calculate QP with progressive boost
      const stepQP = calculateStepQP(totalSteps);
      
      // Record interaction
      const result = await this.recordManualInteraction({
        userId,
        action: 'walking_steps',
        qualityTier: stepQP.tier,
        metadata: {
          steps: totalSteps,
          qpPerStep: stepQP.qpPerStep,
          windowStart: windowStart.toISOString(),
          windowEnd: windowEnd.toISOString(),
          windowNumber
        }
      });
      
      // Update window steps
      await this.updateWindowSteps(userId, windowStart, totalSteps);
      
      return {
        qpEarned: result.qpEarned,
        tier: result.tier,
        windowStart,
        windowEnd,
        qpPerStep: stepQP.qpPerStep
      };
    } catch (error: any) {
      console.error('Error recording walking activity:', error);
      throw error;
    }
  }

  /**
   * Get wallet creation time (from OnboarderService)
   */
  private async getWalletCreationTime(userId: string): Promise<Date> {
    try {
      // Query user's wallet creation time from database
      // For now, we'll use a simplified approach
      // In production, query WalletConnectionLog or similar table
      const { generateClient } = require('aws-amplify/data');
      const type = require('../../amplify/data/resource').type;
      const client = generateClient({ data: type });
      
      // Try to get earliest wallet connection for this user
      const connections = await client.models.WalletConnectionLog.list({
        filter: { userId: { eq: userId } },
        limit: 1,
        sortDirection: 'ASC'
      });
      
      if (connections.data && connections.data.length > 0) {
        const earliestConnection = connections.data[0];
        if (earliestConnection.connectedAt) {
          return new Date(earliestConnection.connectedAt);
        }
      }
      
      // Fallback: try to get from OnboarderService if available
      try {
        const OnboarderService = require('./OnboarderService').default;
        const onboarderService = OnboarderService.getInstance();
        // Note: This would need a method to get wallet by userId
        // For now, fallback to current time
      } catch (error) {
        // Ignore
      }
      
      // Final fallback to current time
      return new Date();
    } catch (error) {
      // Fallback to current time
      return new Date();
    }
  }

  /**
   * Get steps for a specific window
   */
  private async getStepsForWindow(userId: string, windowStart: Date): Promise<number> {
    try {
      // Query database for steps in this window
      // For now, return 0 (will be implemented with database)
      const windowKey = `walking_window_${userId}_${windowStart.toISOString()}`;
      // In production, query from database
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Update steps for a window
   */
  private async updateWindowSteps(userId: string, windowStart: Date, steps: number): Promise<void> {
    try {
      // Store steps for this window
      const windowKey = `walking_window_${userId}_${windowStart.toISOString()}`;
      // In production, store in database
    } catch (error) {
      console.error('Error updating window steps:', error);
    }
  }

  /**
   * Record Manual Interaction
   * Words-based QP calculation (rounded up, like AI tokens)
   * Actions can stack infinitely (no cap)
   * OAuth button click gets +20% green bonus
   * QP ONLY from decentralized sources: 5+ sources + Iagon
   */
  async recordManualInteraction(params: {
    userId: string;
    action: string;
    words?: number;
    contentType?: ContentType;
    qualityTier?: QualityTier;
    metadata?: {
      duration?: number;
      pages?: number;
      frames?: number;
      steps?: number;
      qpPerStep?: number;
      windowStart?: string;
      windowEnd?: string;
      windowNumber?: number;
      greenBonus?: boolean; // For OAuth button click (+20%)
      source?: string; // Explicit decentralized source
    };
    filecoinCid?: string;
  }): Promise<{ qpEarned: number; totalQP: number; tier: QualityTier }> {
    // Validate QP source is from allowed decentralized sources
    const qpSource = this.getQPSource(params);
    if (!qpSource || !this.validateDecentralizedSource(qpSource)) {
      throw new Error(`QP can only be earned from decentralized sources: ${ALLOWED_DECENTRALIZED_SOURCES.join(', ')}. Source detected: ${qpSource || 'unknown'}`);
    }

    // Determine quality tier
    let tier = params.qualityTier;
    let qpEarned: number;
    
    if (params.words !== undefined) {
      const calculated = calculateQPFromWords(params.words, params.contentType);
      tier = calculated.tier;
      qpEarned = calculated.qp === Infinity ? 1000000 : calculated.qp; // Represent Infinity as very large number
    } else {
      tier = tier || determineQualityTier(params.action, params.words, params.contentType);
      qpEarned = QUALITY_TIER_QP[tier] === Infinity ? 1000000 : QUALITY_TIER_QP[tier];
    }
    
    // OAuth button click gets +20% green bonus
    if (params.action === 'oauth_button_clicked' || params.metadata?.greenBonus) {
      const greenBonus = qpEarned * 0.2; // Exact 20% bonus
      qpEarned = qpEarned + greenBonus;
    }
    
    // Widget sharing: Sharer gets NO QP (special case)
    if (params.action === 'widget_shared') {
      qpEarned = 0; // No QP for sharer
    }
    
    // Create interaction with source metadata
    const interaction: QPInteraction = {
      id: `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: params.userId,
      pillar: 'manual',
      action: params.action,
      contentType: params.contentType,
      qualityTier: tier,
      qpEarned,
      wordsCount: params.words,
      timestamp: new Date(),
      proofHash: await this.createProof(params),
      filecoinCid: params.filecoinCid,
      metadata: {
        ...params.metadata,
        source: qpSource, // Store validated source
      },
    };
    
    // Add to active session
    const session = await this.getOrCreateSession(params.userId, 'manual');
    session.interactions.push(interaction);
    session.totalQP += qpEarned; // Stack infinitely
    
    await this.saveSession(session);
    
    // Update user's total QP (not yet checked in)
    const userTotal = await this.getUserQP(params.userId);
    
    return {
      qpEarned,
      totalQP: session.totalQP,
      tier,
    };
  }

  /**
   * Record Auto Interaction (AI-Driven)
   * AI actions accumulate QP for each sub-action (image, web scan, text, doc)
   */
  async recordAutoInteraction(params: {
    userId: string;
    prompt: string;
    subActions: Array<{
      type: 'generate_image' | 'scan_web' | 'produce_text' | 'create_doc' | 'analyze_data' | 'create_video' | 'create_film';
      words?: number;
      contentType?: ContentType;
      qualityTier?: QualityTier;
      metadata?: {
        pages?: number;
        duration?: number;
        frames?: number;
      };
    }>;
    filecoinCid?: string;
  }): Promise<{
    qpEarned: number;
    promptQP: number;
    subActions: Array<{ type: string; qp: number; tier: QualityTier }>;
  }> {
    const session = await this.getOrCreateSession(params.userId, 'auto');
    let totalPromptQP = 0;
    const subActionResults: Array<{ type: string; qp: number; tier: QualityTier }> = [];
    
    for (const subAction of params.subActions) {
      // Calculate QP for each sub-action (same structure as manual)
      let tier = subAction.qualityTier;
      let qpEarned: number;
      
      if (subAction.words !== undefined) {
        const calculated = calculateQPFromWords(subAction.words, subAction.contentType);
        tier = calculated.tier;
        qpEarned = calculated.qp === Infinity ? 1000000 : calculated.qp;
      } else {
        tier = tier || determineQualityTier(subAction.type, subAction.words, subAction.contentType);
        qpEarned = QUALITY_TIER_QP[tier] === Infinity ? 1000000 : QUALITY_TIER_QP[tier];
      }
      
      totalPromptQP += qpEarned;
      
      subActionResults.push({
        type: subAction.type,
        qp: qpEarned,
        tier,
      });
      
      // Create interaction for each sub-action
      const interaction: QPInteraction = {
        id: `auto_${Date.now()}_${subAction.type}_${Math.random().toString(36).substr(2, 9)}`,
        userId: params.userId,
        pillar: 'auto',
        action: subAction.type,
        contentType: subAction.contentType,
        qualityTier: tier,
        qpEarned,
        wordsCount: subAction.words,
        timestamp: new Date(),
        proofHash: await this.createProof({ prompt: params.prompt, subAction }),
        filecoinCid: params.filecoinCid,
        metadata: subAction.metadata,
      };
      
      session.interactions.push(interaction);
    }
    
    session.totalQP += totalPromptQP; // Stack infinitely
    
    await this.saveSession(session);
    
    // Update user's total QP immediately (Auto updates in real-time)
    await this.addAutoQP(params.userId, totalPromptQP);
    
    return {
      qpEarned: totalPromptQP,
      promptQP: totalPromptQP,
      subActions: subActionResults,
    };
  }

  /**
   * Check-in: Manual QP refresh on wallet
   * Updates QP from pending interactions
   * QP updates on-chain when checking - drawing data from multiple OAuth providers and clouds to get consensus
   */
  async checkIn(userId: string): Promise<CheckInResult> {
    const session = await this.getActiveSession(userId, 'manual');
    
    if (!session || session.interactions.length === 0) {
      const userTotal = await this.getUserQP(userId);
      return {
        qpAdded: 0,
        totalQP: userTotal.manual + userTotal.auto,
        interactionsProcessed: 0,
        sessionQP: 0,
      };
    }
    
    // Get consensus from multiple OAuth providers and clouds
    const consensusQP = await this.getConsensusQP(userId, session);
    
    // Calculate total QP from session (stacked infinitely)
    const sessionQP = session.interactions.reduce((sum, i) => sum + i.qpEarned, 0);
    
    // Use consensus QP if available, otherwise use session QP
    const finalQP = consensusQP > 0 ? consensusQP : sessionQP;
    
    // Add to user's total Manual QP
    await this.addManualQP(userId, finalQP);
    
    // Mark session as checked in
    session.status = 'checked_in';
    session.endTime = new Date();
    await this.saveSession(session);
    
    // Create new session for next check-in cycle
    await this.createNewSession(userId, 'manual');
    
    const userTotal = await this.getUserQP(userId);
    
    return {
      qpAdded: finalQP,
      totalQP: userTotal.manual + userTotal.auto,
      interactionsProcessed: session.interactions.length,
      sessionQP: finalQP,
    };
  }
  
  /**
   * Get consensus QP from multiple OAuth providers and clouds
   * QP is accounting for connecting to OAuth on-chain
   * Drawing data from multiple sources to get consensus
   */
  private async getConsensusQP(userId: string, session: QPSession): Promise<number> {
    try {
      const OAuthService = (await import('./OAuthService')).default;
      const oauthService = OAuthService.getInstance();
      
      // Get all OAuth connections
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      const oauthProviders = oauthUsers.map(u => u.provider);
      
      // Get QP from each OAuth provider
      const oauthQPResults: number[] = [];
      for (const provider of oauthProviders) {
        // Get verified actions from this provider
        const OAuthActionTrackingService = (await import('./OAuthActionTrackingService')).default;
        const actionService = OAuthActionTrackingService.getInstance();
        const providerActions = await actionService.getUserOAuthActions(userId, provider);
        const providerQP = providerActions
          .filter(a => a.verified)
          .reduce((sum, a) => sum + a.qpAwarded, 0);
        oauthQPResults.push(providerQP);
      }
      
      // Get cloud task QP (1 QP per cloud task)
      const cloudTasks = session.interactions.filter(i => i.action === 'cloud_task_completed');
      const cloudQP = cloudTasks.length; // 1 QP per cloud task
      
      // Calculate consensus (average of OAuth providers + cloud tasks)
      const totalOAuthQP = oauthQPResults.reduce((sum, qp) => sum + qp, 0);
      const avgOAuthQP = oauthQPResults.length > 0 ? totalOAuthQP / oauthQPResults.length : 0;
      
      // Consensus = average OAuth QP + cloud QP
      const consensusQP = avgOAuthQP + cloudQP;
      
      return Math.floor(consensusQP);
    } catch (error) {
      console.error('Error getting consensus QP:', error);
      return 0; // Fallback to session QP if consensus fails
    }
  }

  /**
   * Check-out: Mint Trophy via Dispenser, burn CO
   * Simplified: 1 CO = 1 Trophy (regardless of QP requirement)
   */
  async checkOut(
    userId: string,
    trophyId: string
  ): Promise<CheckOutResult> {
    try {
      // Get total QP (manual + auto)
      const userTotal = await this.getUserQP(userId);
      const totalQP = userTotal.manual + userTotal.auto;
      
      // Get trophy requirements (from TrophyService)
      const TrophyService = (await import('./TrophyService')).default;
      const trophies = await TrophyService.getInstance().getUserTrophies(userId);
      const trophy = trophies.find(t => t.id === trophyId);
      
      if (!trophy) {
        return { success: false, error: 'Trophy not found' };
      }
      
      // Check QP requirement (using trophy points as QP requirement)
      if (totalQP < trophy.points) {
        return { 
          success: false, 
          error: `Need ${trophy.points} QP, have ${totalQP}` 
        };
      }
      
      // Simplified: 1 CO = 1 Trophy (always burn 1 CO)
      const coAmountToBurn = 1;
      
      // Verify CO burn transaction (on-chain verification)
      const burnTx = await this.verifyCOBurn(userId, coAmountToBurn);
      if (!burnTx.verified) {
        return { success: false, error: 'CO burn not verified' };
      }
      
      // Mint trophy via Dispenser
      const dispenserService = ErgoDispenserService.getInstance();
      const walletAddress = await this.getUserWalletAddress(userId);
      
      if (!walletAddress) {
        return { success: false, error: 'Wallet address not found' };
      }
      
      // Mint trophy NFT via dispenser
      const mintResult = await dispenserService.mintTrophyNFT({
        userId,
        trophyId,
        walletAddress,
        qpUsed: trophy.points,
        coBurned: coAmountToBurn,
        trophyName: trophy.name,
        trophyDescription: trophy.description,
        trophyIcon: trophy.icon,
        rarity: trophy.rarity,
      });
      
      if (!mintResult.success) {
        return { success: false, error: mintResult.error || 'Failed to mint trophy' };
      }
      
      // Deduct QP (from manual first, then auto)
      let remainingQP = trophy.points;
      if (userTotal.manual >= remainingQP) {
        await this.deductManualQP(userId, remainingQP);
        remainingQP = 0;
      } else {
        await this.deductManualQP(userId, userTotal.manual);
        remainingQP -= userTotal.manual;
        await this.deductAutoQP(userId, remainingQP);
      }
      
      // Mark session as checked out
      const session = await this.getActiveSession(userId, 'manual');
      if (session) {
        session.status = 'checked_out';
        await this.saveSession(session);
      }
      
      // Validate appliance logs via this on-chain transaction (CONTRIBUTING)
      if (mintResult.txHash) {
        try {
          const { onChainTransactionHook } = await import('./OnChainTransactionHook');
          await onChainTransactionHook(userId, mintResult.txHash, 'mint');
        } catch (error) {
          console.error('Error validating appliances on-chain:', error);
          // Don't fail check-out if validation fails
        }
      }
      
      const trophyRequest: TrophyMintRequest = {
        trophyId,
        qpRequired: trophy.points,
        coRequired: coAmountToBurn,
        name: trophy.name,
        description: trophy.description,
        imageUrl: trophy.icon, // Using icon as placeholder
      };
      
      return {
        success: true,
        trophy: trophyRequest,
        txHash: mintResult.txHash,
      };
    } catch (error) {
      console.error('Error checking out:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Check-out failed',
      };
    }
  }

  /**
   * Get total QP from both pillars
   */
  async getTotalQP(userId: string): Promise<{
    manual: { totalQP: number; pendingQP: number; lastCheckIn?: Date };
    auto: { totalQP: number };
    combined: number;
  }> {
    const userQP = await this.getUserQP(userId);
    const session = await this.getActiveSession(userId, 'manual');
    const pendingQP = session?.interactions.reduce((sum, i) => sum + i.qpEarned, 0) || 0;
    
    return {
      manual: {
        totalQP: userQP.manual,
        pendingQP,
        lastCheckIn: session?.endTime,
      },
      auto: {
        totalQP: userQP.auto,
      },
      combined: userQP.manual + userQP.auto,
    };
  }

  /**
   * Get QP breakdown by action type
   */
  async getQPBreakdown(userId: string): Promise<{
    manual: Record<string, number>;
    auto: Record<string, number>;
  }> {
    const manualSession = await this.getActiveSession(userId, 'manual');
    const autoSession = await this.getActiveSession(userId, 'auto');
    
    const manualBreakdown: Record<string, number> = {};
    manualSession?.interactions.forEach(i => {
      manualBreakdown[i.action] = (manualBreakdown[i.action] || 0) + i.qpEarned;
    });
    
    const autoBreakdown: Record<string, number> = {};
    autoSession?.interactions.forEach(i => {
      autoBreakdown[i.action] = (autoBreakdown[i.action] || 0) + i.qpEarned;
    });
    
    return { manual: manualBreakdown, auto: autoBreakdown };
  }

  // Private helper methods

  private async getOrCreateSession(userId: string, pillar: PillarType): Promise<QPSession> {
    const existing = await this.getActiveSession(userId, pillar);
    if (existing) return existing;
    
    return this.createNewSession(userId, pillar);
  }

  private async getActiveSession(userId: string, pillar: PillarType): Promise<QPSession | null> {
    const sessionId = `${userId}_${pillar}_active`;
    const stored = this.sessions.get(sessionId);
    
    if (stored && stored.status === 'active') {
      return stored;
    }
    
    // Try to load from database
    try {
      const { data: sessions } = await client.models.QPSession.list({
        filter: {
          userId: { eq: userId },
          pillar: { eq: pillar },
          status: { eq: 'active' },
        },
      } as any);
      
      if (sessions && sessions.length > 0) {
        const session = this.mapDbSessionToSession(sessions[0] as any);
        this.sessions.set(sessionId, session);
        return session;
      }
    } catch (error) {
      console.error('Error loading session:', error);
    }
    
    return null;
  }

  private async createNewSession(userId: string, pillar: PillarType): Promise<QPSession> {
    const session: QPSession = {
      id: `${userId}_${pillar}_${Date.now()}`,
      userId,
      pillar,
      startTime: new Date(),
      interactions: [],
      totalQP: 0,
      status: 'active',
    };
    
    const sessionId = `${userId}_${pillar}_active`;
    this.sessions.set(sessionId, session);
    
    await this.saveSession(session);
    
    return session;
  }

  private async saveSession(session: QPSession): Promise<void> {
    const sessionId = `${session.userId}_${session.pillar}_active`;
    this.sessions.set(sessionId, session);
    
    // Save to database
    try {
      await client.models.QPSession.upsert({
        id: session.id,
        userId: session.userId,
        pillar: session.pillar,
        startTime: session.startTime.toISOString(),
        endTime: session.endTime?.toISOString(),
        totalQP: session.totalQP,
        status: session.status,
      } as any);
    } catch (error) {
      console.error('Error saving session:', error);
    }
  }

  private async getUserQP(userId: string): Promise<{ manual: number; auto: number }> {
    const cached = this.userQP.get(userId);
    if (cached) return cached;
    
    // Load from database
    try {
      const { data: qpRecords } = await client.models.UserQP.list({
        filter: { userId: { eq: userId } },
      } as any);
      
      if (qpRecords && qpRecords.length > 0) {
        const record = qpRecords[0] as any;
        const result = {
          manual: record.manualQP || 0,
          auto: record.autoQP || 0,
        };
        this.userQP.set(userId, result);
        return result;
      }
    } catch (error) {
      console.error('Error loading QP:', error);
    }
    
    const defaultQP = { manual: 0, auto: 0 };
    this.userQP.set(userId, defaultQP);
    return defaultQP;
  }

  private async addManualQP(userId: string, qp: number): Promise<void> {
    const userQP = await this.getUserQP(userId);
    userQP.manual += qp;
    this.userQP.set(userId, userQP);
    
    await this.saveUserQP(userId, userQP);
  }

  private async addAutoQP(userId: string, qp: number): Promise<void> {
    const userQP = await this.getUserQP(userId);
    userQP.auto += qp;
    this.userQP.set(userId, userQP);
    
    await this.saveUserQP(userId, userQP);
  }

  private async deductManualQP(userId: string, qp: number): Promise<void> {
    const userQP = await this.getUserQP(userId);
    userQP.manual = Math.max(0, userQP.manual - qp);
    this.userQP.set(userId, userQP);
    
    await this.saveUserQP(userId, userQP);
  }

  private async deductAutoQP(userId: string, qp: number): Promise<void> {
    const userQP = await this.getUserQP(userId);
    userQP.auto = Math.max(0, userQP.auto - qp);
    this.userQP.set(userId, userQP);
    
    await this.saveUserQP(userId, userQP);
  }

  private async saveUserQP(userId: string, qp: { manual: number; auto: number }): Promise<void> {
    try {
      await client.models.UserQP.upsert({
        userId,
        manualQP: qp.manual,
        autoQP: qp.auto,
      } as any);
    } catch (error) {
      console.error('Error saving QP:', error);
    }
  }

  private async createProof(data: any): Promise<string> {
    const dataString = JSON.stringify(data);
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(dataString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private async verifyCOBurn(userId: string, coAmount: number): Promise<{ verified: boolean; txHash?: string }> {
    // TODO: Implement on-chain CO burn verification
    // This should verify a transaction on Cardano/ERGO that burns CO tokens
    return { verified: true }; // Placeholder
  }

  private async getUserWalletAddress(userId: string): Promise<string | null> {
    // TODO: Get user's wallet address from wallet service
    try {
      const WalletProviderService = (await import('./WalletProviderService')).default;
      const wallets = await WalletProviderService.getInstance().getUserWallets(userId);
      return wallets[0]?.address || null;
    } catch {
      return null;
    }
  }

  private mapDbSessionToSession(dbSession: any): QPSession {
    return {
      id: dbSession.id,
      userId: dbSession.userId,
      pillar: dbSession.pillar as PillarType,
      startTime: new Date(dbSession.startTime),
      endTime: dbSession.endTime ? new Date(dbSession.endTime) : undefined,
      interactions: dbSession.interactions || [],
      totalQP: dbSession.totalQP || 0,
      status: dbSession.status || 'active',
    };
  }
}

export default QualityPointsService;

