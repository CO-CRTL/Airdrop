/**
 * HumanVerificationService
 * Distinguishes Humans from AI through multiple sensors and on-chain signing
 * 
 * Key Principles:
 * - Multiple sensors: No single data point can distinguish human from AI
 * - On-chain signing: Makes humans validate through secure wallet
 * - 24-hour window: Backed up with human financial incentives
 * - Queue system: Humans should always sign off on AI actions
 * - Signing enables AI to always be accounted for, confirming they're Human
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import OAuthService from './OAuthService';
import QualityPointsService from './QualityPointsService';
import CardanoActiveSignService from './CardanoActiveSignService';
import ErgoDispenserService from './ErgoDispenserService';

export interface HumanVerificationSensor {
  type: 'oauth' | 'onchain_sign' | 'qp_activity' | 'screen_interaction' | 'queue_participation' | 'financial_incentive';
  value: number;
  weight: number;
  timestamp: Date;
  verified: boolean; // On-chain verified
}

export interface HumanVerificationResult {
  isHuman: boolean;
  confidence: number; // 0-100
  sensors: HumanVerificationSensor[];
  onChainProof?: string; // Transaction hash proving human action
  requiresSignOff: boolean; // If AI action detected, requires human sign-off
  lastVerified: Date;
}

export interface AISignOffRequest {
  actionId: string;
  actionType: string;
  aiGenerated: boolean;
  requiresHumanApproval: boolean;
  queuePosition?: number;
}

export default class HumanVerificationService {
  private static instance: HumanVerificationService;
  private readonly STORAGE_KEY = 'human_verification_sensors';
  private readonly AI_SIGNOFF_QUEUE_KEY = 'ai_signoff_queue';
  
  public static getInstance(): HumanVerificationService {
    if (!HumanVerificationService.instance) {
      HumanVerificationService.instance = new HumanVerificationService();
    }
    return HumanVerificationService.instance;
  }

  /**
   * Verify if user is Human through multiple sensors
   * No single data point can distinguish - requires multiple signals
   */
  async verifyHuman(userId: string): Promise<HumanVerificationResult> {
    const sensors: HumanVerificationSensor[] = [];
    
    // Sensor 1: OAuth Connections (proves identity ownership)
    const oauthSensor = await this.collectOAuthSensor(userId);
    sensors.push(oauthSensor);
    
    // Sensor 2: On-chain Signing (proves wallet control)
    const onchainSensor = await this.collectOnChainSignSensor(userId);
    sensors.push(onchainSensor);
    
    // Sensor 3: QP Activity (proves energy contribution)
    const qpSensor = await this.collectQPSensor(userId);
    sensors.push(qpSensor);
    
    // Sensor 4: Screen Interactions (proves human behavior patterns)
    const screenSensor = await this.collectScreenSensor(userId);
    sensors.push(screenSensor);
    
    // Sensor 5: Queue Participation (proves human orderly behavior)
    const queueSensor = await this.collectQueueSensor(userId);
    sensors.push(queueSensor);
    
    // Sensor 6: Financial Incentives (24-hour window participation)
    const financialSensor = await this.collectFinancialSensor(userId);
    sensors.push(financialSensor);
    
    // Calculate confidence: Multiple sensors required, no single point decisive
    const verifiedSensors = sensors.filter(s => s.verified).length;
    const totalWeight = sensors.reduce((sum, s) => sum + (s.verified ? s.weight : 0), 0);
    const confidence = Math.min((verifiedSensors / sensors.length) * 50 + (totalWeight / 10) * 50, 100);
    
    // Requires at least 3 verified sensors to be considered human
    const isHuman = verifiedSensors >= 3 && confidence >= 50;
    
    // Check if AI action requires sign-off
    const requiresSignOff = await this.checkAISignOffRequired(userId);
    
    return {
      isHuman,
      confidence,
      sensors,
      onChainProof: onchainSensor.verified ? onchainSensor.value.toString() : undefined,
      requiresSignOff,
      lastVerified: new Date(),
    };
  }

  /**
   * Collect OAuth Sensor
   * Proves identity ownership through secure OAuth channels
   */
  private async collectOAuthSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      
      // OAuth connections prove identity ownership
      const connectionCount = oauthUsers.length;
      const walletLinked = oauthUsers.filter(u => u.walletAddress && u.walletManaged).length;
      
      // Verified if has OAuth + wallet link
      const verified = connectionCount > 0 && walletLinked > 0;
      
      return {
        type: 'oauth',
        value: connectionCount + walletLinked,
        weight: 15, // High weight - identity proof
        timestamp: new Date(),
        verified,
      };
    } catch (error) {
      return { type: 'oauth', value: 0, weight: 15, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Collect On-Chain Sign Sensor
   * Proves wallet control through on-chain signing
   */
  private async collectOnChainSignSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      // Check for recent on-chain signatures (24-hour window)
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      // Get wallet address
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      const walletAddress = oauthUsers[0]?.walletAddress;
      
      if (!walletAddress) {
        return { type: 'onchain_sign', value: 0, weight: 25, timestamp: new Date(), verified: false };
      }
      
      // Check for Active Sign transactions in last 24 hours
      const cardanoService = CardanoActiveSignService.getInstance();
      const cardanoStatus = await cardanoService.getQueueStatus(walletAddress);
      
      const ergoService = ErgoDispenserService.getInstance();
      const ergoStatus = await ergoService.getQueueStatus(walletAddress);
      
      // Verified if signed Active in last 24 hours
      const hasRecentSign = (cardanoStatus.isIn24HourWindow || ergoStatus.isIn24HourWindow);
      
      return {
        type: 'onchain_sign',
        value: hasRecentSign ? 1 : 0,
        weight: 25, // Highest weight - on-chain proof
        timestamp: new Date(),
        verified: hasRecentSign,
      };
    } catch (error) {
      return { type: 'onchain_sign', value: 0, weight: 25, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Collect QP Sensor
   * Proves energy contribution through Quality Points
   */
  private async collectQPSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      const qpService = QualityPointsService.getInstance();
      const userQP = await qpService.getUserQP(userId);
      const totalQP = userQP.manual + userQP.auto;
      
      // Verified if has meaningful QP activity
      const verified = totalQP > 100;
      
      return {
        type: 'qp_activity',
        value: totalQP,
        weight: 20, // High weight - energy contribution
        timestamp: new Date(),
        verified,
      };
    } catch (error) {
      return { type: 'qp_activity', value: 0, weight: 20, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Collect Screen Interaction Sensor
   * Proves human behavior patterns through screen usage
   */
  private async collectScreenSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      // Get screen usage data (anonymous, from AsyncStorage)
      const CircleOfTrustVerificationService = require('./CircleOfTrustVerificationService').default;
      const circleService = CircleOfTrustVerificationService.getInstance();
      const screenUsage = await circleService.getScreenUsageStats();
      
      // Calculate user's screen diversity (unique screens visited)
      const userScreens = await this.getUserScreenCount(userId);
      
      // Verified if has diverse screen usage
      const verified = userScreens >= 5;
      
      return {
        type: 'screen_interaction',
        value: userScreens,
        weight: 15, // Medium weight - behavior pattern
        timestamp: new Date(),
        verified,
      };
    } catch (error) {
      return { type: 'screen_interaction', value: 0, weight: 15, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Collect Queue Participation Sensor
   * Proves human orderly behavior through queue participation
   */
  private async collectQueueSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      // Check queue participation
      const FairAirdropQueueService = require('./FairAirdropQueueService').default;
      const queueService = FairAirdropQueueService.getInstance();
      const queuePosition = await queueService.getPlayerPosition(userId);
      
      // Verified if actively participating in queue
      const verified = queuePosition.position >= 0 && queuePosition.isOnline;
      
      return {
        type: 'queue_participation',
        value: queuePosition.position >= 0 ? 1 : 0,
        weight: 15, // Medium weight - orderly behavior
        timestamp: new Date(),
        verified,
      };
    } catch (error) {
      return { type: 'queue_participation', value: 0, weight: 15, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Collect Financial Incentive Sensor
   * Proves participation in 24-hour window with financial incentives
   */
  private async collectFinancialSensor(userId: string): Promise<HumanVerificationSensor> {
    try {
      // Check 24-hour window participation with financial incentives
      const ActiveSignService = require('./ActiveSignService').default;
      const activeSignService = ActiveSignService.getInstance();
      const session = await activeSignService.getSession(userId);
      
      // Verified if in 24-hour window and earning rewards
      const verified = session?.isConnected && (session.currentWindowEarnings || 0) > 0;
      
      return {
        type: 'financial_incentive',
        value: session?.currentWindowEarnings || 0,
        weight: 10, // Lower weight - supporting signal
        timestamp: new Date(),
        verified: verified || false,
      };
    } catch (error) {
      return { type: 'financial_incentive', value: 0, weight: 10, timestamp: new Date(), verified: false };
    }
  }

  /**
   * Request Human Sign-Off for AI Action
   * Queue system ensures humans always sign off on AI
   */
  async requestAISignOff(
    userId: string,
    actionId: string,
    actionType: string,
    aiGenerated: boolean
  ): Promise<{ success: boolean; queuePosition: number; requiresApproval: boolean }> {
    try {
      // Verify user is human first
      const verification = await this.verifyHuman(userId);
      
      if (!verification.isHuman) {
        return {
          success: false,
          queuePosition: -1,
          requiresApproval: true, // Must be human to approve
        };
      }
      
      // Add to AI sign-off queue
      const signOffRequest: AISignOffRequest = {
        actionId,
        actionType,
        aiGenerated,
        requiresHumanApproval: true,
      };
      
      const queue = await this.getAISignOffQueue();
      signOffRequest.queuePosition = queue.length;
      queue.push(signOffRequest);
      await this.saveAISignOffQueue(queue);
      
      return {
        success: true,
        queuePosition: signOffRequest.queuePosition,
        requiresApproval: true,
      };
    } catch (error) {
      console.error('Error requesting AI sign-off:', error);
      return { success: false, queuePosition: -1, requiresApproval: true };
    }
  }

  /**
   * Approve AI Action with On-Chain Signature
   * Human signs off on AI action through secure wallet
   */
  async approveAIAction(
    userId: string,
    actionId: string,
    signature: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      // Verify user is human
      const verification = await this.verifyHuman(userId);
      
      if (!verification.isHuman) {
        return { success: false, error: 'Must be verified human to approve AI actions' };
      }
      
      // Get sign-off request
      const queue = await this.getAISignOffQueue();
      const request = queue.find(r => r.actionId === actionId);
      
      if (!request) {
        return { success: false, error: 'Sign-off request not found' };
      }
      
      // Sign on-chain to approve AI action
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      const walletAddress = oauthUsers[0]?.walletAddress;
      
      if (!walletAddress) {
        return { success: false, error: 'No wallet address found' };
      }
      
      // Create on-chain signature for AI approval
      const cardanoService = CardanoActiveSignService.getInstance();
      const signResult = await cardanoService.signActive(walletAddress, signature);
      
      if (!signResult.success) {
        return { success: false, error: 'Failed to sign on-chain' };
      }
      
      // Remove from queue
      const updatedQueue = queue.filter(r => r.actionId !== actionId);
      await this.saveAISignOffQueue(updatedQueue);
      
      return {
        success: true,
        txHash: signResult.transactionHash,
      };
    } catch (error) {
      console.error('Error approving AI action:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Check if AI Sign-Off Required
   */
  private async checkAISignOffRequired(userId: string): Promise<boolean> {
    try {
      const queue = await this.getAISignOffQueue();
      const userRequests = queue.filter(r => r.requiresHumanApproval);
      return userRequests.length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Helper Methods
   */
  private async getUserScreenCount(userId: string): Promise<number> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!data) return 0;
      const sensors = JSON.parse(data);
      return sensors.screenCount || 0;
    } catch (error) {
      return 0;
    }
  }

  private async getAISignOffQueue(): Promise<AISignOffRequest[]> {
    try {
      const data = await AsyncStorage.getItem(this.AI_SIGNOFF_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveAISignOffQueue(queue: AISignOffRequest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.AI_SIGNOFF_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error saving AI sign-off queue:', error);
    }
  }
}

export default HumanVerificationService.getInstance();

