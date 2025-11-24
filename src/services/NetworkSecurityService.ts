/**
 * Network Security Service
 * AI-powered block scanning for attack detection
 * Works on any flow but activates for validators
 * Automatically proposes fixes and notifies all validators immediately
 */

import CreativeAIService from './CreativeAIService';
import CardanoScanService from './CardanoScanService';
import ValidatorNotificationService from './ValidatorNotificationService';
import NetworkFixProposalService from './NetworkFixProposalService';

export interface BlockAnalysis {
  blockHash: string;
  blockHeight: number;
  timestamp: Date;
  network: string;
  suspiciousPatterns: SuspiciousPattern[];
  attackDetected: boolean;
  attackType?: AttackType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-1
  aiAnalysis: string;
}

export interface SuspiciousPattern {
  type: 'double_spend' | 'replay_attack' | 'unusual_volume' | 'validator_anomaly' | 'consensus_attack' | 'custom';
  description: string;
  evidence: any;
  confidence: number;
}

export type AttackType = 
  | 'double_spend'
  | 'replay_attack'
  | 'validator_collusion'
  | 'consensus_manipulation'
  | 'transaction_flooding'
  | 'unknown';

export interface AttackAlert {
  id: string;
  attackType: AttackType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  blockHash: string;
  blockHeight: number;
  network: string;
  detectedAt: Date;
  description: string;
  affectedValidators: string[];
  proposedFix?: string;
  fixProposalId?: string;
  notifiedValidators: string[];
}

class NetworkSecurityService {
  private static instance: NetworkSecurityService;
  private aiService = CreativeAIService.getInstance();
  private scanService = CardanoScanService.getInstance();
  private validatorNotificationService = ValidatorNotificationService.getInstance();
  private fixProposalService = NetworkFixProposalService.getInstance();
  private attackAlerts: Map<string, AttackAlert> = new Map();
  private isScanning: Map<string, boolean> = new Map(); // Track scanning per network
  private scanIntervals: Map<string, NodeJS.Timeout> = new Map();

  private constructor() {}

  public static getInstance(): NetworkSecurityService {
    if (!NetworkSecurityService.instance) {
      NetworkSecurityService.instance = new NetworkSecurityService();
    }
    return NetworkSecurityService.instance;
  }

  /**
   * Start continuous AI-powered block scanning
   * Can scan any flow/network but activates for validators
   */
  async startBlockScanning(network: 'cardano' | 'creative' | 'all' = 'creative'): Promise<void> {
    const networkKey = network;
    
    if (this.isScanning.get(networkKey)) {
      console.log(`Block scanning already active for ${network}`);
      return;
    }

    this.isScanning.set(networkKey, true);
    console.log(`Starting AI block scanning for ${network} network...`);

    // Scan blocks every 30 seconds
    const interval = setInterval(async () => {
      await this.scanLatestBlocks(network);
    }, 30000);

    this.scanIntervals.set(networkKey, interval);

    // Initial scan
    await this.scanLatestBlocks(network);
  }

  /**
   * Stop block scanning for a network
   */
  stopBlockScanning(network: 'cardano' | 'creative' | 'all' = 'creative'): void {
    const networkKey = network;
    const interval = this.scanIntervals.get(networkKey);
    
    if (interval) {
      clearInterval(interval);
      this.scanIntervals.delete(networkKey);
    }
    
    this.isScanning.set(networkKey, false);
    console.log(`Block scanning stopped for ${network}`);
  }

  /**
   * Scan latest blocks for attacks
   */
  private async scanLatestBlocks(network: 'cardano' | 'creative' | 'all'): Promise<void> {
    try {
      // Get latest block height
      const currentBlockHeight = await this.scanService.getCurrentBlockHeight();
      
      // Scan last 10 blocks
      const blocksToScan = 10;
      const startHeight = Math.max(1, currentBlockHeight - blocksToScan);

      for (let height = startHeight; height <= currentBlockHeight; height++) {
        await this.analyzeBlock(height, network);
      }
    } catch (error) {
      console.error(`Error scanning blocks for ${network}:`, error);
    }
  }

  /**
   * Analyze a single block using AI
   */
  private async analyzeBlock(blockHeight: number, network: string): Promise<BlockAnalysis | null> {
    try {
      // Get block data (would need to implement block fetching for Creative network)
      const blockData = await this.getBlockData(blockHeight, network);
      if (!blockData) return null;

      // Use Creative AI to analyze block for attacks
      const aiTask = await this.aiService.addTaskToFlow(
        'network_security_flow',
        'analytics_check',
        {
          blockHeight,
          blockHash: blockData.hash,
          transactions: blockData.transactions,
          timestamp: blockData.timestamp,
          validator: blockData.validator,
          previousBlockHash: blockData.previousBlockHash,
          network,
          analysisType: 'security_attack_detection',
          instructions: `
            Analyze this blockchain block for potential attacks:
            1. Check for double-spend attempts
            2. Detect replay attacks
            3. Identify unusual transaction volumes
            4. Look for validator anomalies
            5. Check for consensus manipulation
            6. Detect transaction flooding
            
            Return analysis with:
            - attackDetected: boolean
            - attackType: if attack detected
            - suspiciousPatterns: array of patterns found
            - severity: low/medium/high/critical
            - confidence: 0-1
            - description: detailed explanation
          `,
        },
        ['claude'] // Use Claude for analysis
      );

      // Wait for AI analysis to complete (in production, would wait for task completion)
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Parse AI results (in production, would get from completed task)
      const analysisResult = this.parseAIAnalysis({
        attackDetected: false, // Would come from AI response
        attackType: undefined,
        patterns: [],
        severity: 'low',
        confidence: 0,
        description: 'Block analysis completed',
      });

      const blockAnalysis: BlockAnalysis = {
        blockHash: blockData.hash,
        blockHeight,
        timestamp: new Date(blockData.timestamp),
        network,
        suspiciousPatterns: analysisResult.patterns,
        attackDetected: analysisResult.attackDetected,
        attackType: analysisResult.attackType,
        severity: analysisResult.severity,
        confidence: analysisResult.confidence,
        aiAnalysis: JSON.stringify(analysisResult),
      };

      // If attack detected, create alert and notify validators
      if (blockAnalysis.attackDetected && blockAnalysis.confidence > 0.7) {
        await this.handleAttackDetected(blockAnalysis);
      }

      return blockAnalysis;
    } catch (error) {
      console.error(`Error analyzing block ${blockHeight} on ${network}:`, error);
      return null;
    }
  }

  /**
   * Handle detected attack
   * Immediately notifies all validators and proposes fixes
   */
  private async handleAttackDetected(analysis: BlockAnalysis): Promise<void> {
    const alertId = `attack_${Date.now()}_${analysis.blockHash.substring(0, 8)}`;

    // Generate proposed fix using AI
    const fixProposal = await this.fixProposalService.proposeFix({
      attackType: analysis.attackType!,
      blockHash: analysis.blockHash,
      blockHeight: analysis.blockHeight,
      severity: analysis.severity,
      description: analysis.aiAnalysis,
      network: analysis.network,
    });

    const alert: AttackAlert = {
      id: alertId,
      attackType: analysis.attackType!,
      severity: analysis.severity,
      blockHash: analysis.blockHash,
      blockHeight: analysis.blockHeight,
      network: analysis.network,
      detectedAt: new Date(),
      description: analysis.aiAnalysis,
      affectedValidators: [], // Would be determined from block analysis
      proposedFix: fixProposal.fixDescription,
      fixProposalId: fixProposal.proposalId,
      notifiedValidators: [],
    };

    this.attackAlerts.set(alertId, alert);

    // Notify all validators immediately
    await this.validatorNotificationService.notifyAllValidators({
      type: 'attack_detected',
      title: `🚨 Network Attack Detected: ${analysis.attackType}`,
      message: `Attack detected at block ${analysis.blockHeight} on ${analysis.network}. Severity: ${analysis.severity}. Fix proposal available.`,
      urgency: analysis.severity === 'critical' ? 'critical' : 'high',
      network: analysis.network,
    });

    // If critical, also propose emergency hardfork if needed
    if (analysis.severity === 'critical') {
      await this.proposeEmergencyFix(alert);
    }
  }

  /**
   * Propose emergency fix for critical attacks
   */
  private async proposeEmergencyFix(alert: AttackAlert): Promise<void> {
    // Create emergency hardfork proposal
    await this.validatorNotificationService.proposeHardfork({
      name: `Emergency Fix: ${alert.attackType}`,
      description: `Emergency fix for ${alert.attackType} attack detected at block ${alert.blockHeight} on ${alert.network}. ${alert.proposedFix}`,
      proposedBy: 'network_security_ai',
      blockHeight: alert.blockHeight + 100, // Activate 100 blocks after detection
      estimatedDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      votingDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours for emergency
      requiredApprovalPercentage: 66.67,
      network: alert.network,
    });
  }

  /**
   * Parse AI analysis results
   */
  private parseAIAnalysis(aiResult: any): {
    attackDetected: boolean;
    attackType?: AttackType;
    patterns: SuspiciousPattern[];
    severity: 'low' | 'medium' | 'high' | 'critical';
    confidence: number;
  } {
    // Parse AI response (would need proper JSON parsing in production)
    try {
      if (typeof aiResult === 'string') {
        const parsed = JSON.parse(aiResult);
        return {
          attackDetected: parsed.attackDetected || false,
          attackType: parsed.attackType,
          patterns: parsed.suspiciousPatterns || [],
          severity: parsed.severity || 'low',
          confidence: parsed.confidence || 0.5,
        };
      }
      
      // Handle object response
      if (typeof aiResult === 'object') {
        return {
          attackDetected: aiResult.attackDetected || false,
          attackType: aiResult.attackType,
          patterns: aiResult.suspiciousPatterns || aiResult.patterns || [],
          severity: aiResult.severity || 'low',
          confidence: aiResult.confidence || 0.5,
        };
      }
    } catch (error) {
      console.error('Error parsing AI analysis:', error);
    }

    return {
      attackDetected: false,
      patterns: [],
      severity: 'low',
      confidence: 0,
    };
  }

  /**
   * Get block data (placeholder - would need actual Creative network integration)
   */
  private async getBlockData(blockHeight: number, network: string): Promise<any> {
    // In production, this would fetch from Creative network or Cardano
    // For now, return mock data structure
    return {
      hash: `${network}_block_${blockHeight}`,
      height: blockHeight,
      timestamp: new Date().toISOString(),
      transactions: [],
      validator: 'validator_address',
      previousBlockHash: `${network}_block_${blockHeight - 1}`,
    };
  }

  /**
   * Get recent attack alerts
   */
  getRecentAlerts(network?: string, limit: number = 10): AttackAlert[] {
    let alerts = Array.from(this.attackAlerts.values());
    
    if (network) {
      alerts = alerts.filter(alert => alert.network === network || alert.network === 'all');
    }
    
    return alerts
      .sort((a, b) => b.detectedAt.getTime() - a.detectedAt.getTime())
      .slice(0, limit);
  }

  /**
   * Get attack alert by ID
   */
  getAttackAlert(alertId: string): AttackAlert | null {
    return this.attackAlerts.get(alertId) || null;
  }

  /**
   * Check if scanning is active for a network
   */
  isScanningActive(network: string): boolean {
    return this.isScanning.get(network) || false;
  }
}

export default NetworkSecurityService.getInstance();

