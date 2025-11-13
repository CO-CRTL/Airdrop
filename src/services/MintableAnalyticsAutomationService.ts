/**
 * Mintable Analytics Automation Service
 * Users can automate what is minted and where via settings
 * Similar to filling the pot up or have AI automate transactions if you sign off on it
 */

import MintableAnalyticsService from './MintableAnalyticsService';
import OnChainSocialService from './OnChainSocialService';
import ZKProofService, { ZKProofResult } from './ZKProofService';

export interface MintAutomationRule {
  id: string;
  userId: string;
  name: string;
  enabled: boolean;
  trigger: {
    type: 'screen_view' | 'interaction' | 'time_interval' | 'ai_detected' | 'engagement_threshold';
    screen?: string; // Screen name (e.g., 'Feed', 'Coin', 'Shop')
    interactionType?: string; // e.g., 'like', 'comment', 'view', 'share'
    timeInterval?: number; // Minutes
    engagementThreshold?: number; // Minimum engagement score
  };
  mintConfig: {
    dataType: 'analytics' | 'screen_state' | 'interaction' | 'compliance' | 'regulation' | 'trademark';
    targetChain: 'ada' | 'erg';
    autoMint: boolean; // Auto-mint without confirmation
    batchSize?: number; // Batch multiple mints together
    minValue?: number; // Minimum value threshold to mint
  };
  aiAutomation?: {
    enabled: boolean;
    signOffRequired: boolean; // User must sign off on AI decisions
    aiModel?: string; // AI model to use
    confidenceThreshold?: number; // Minimum AI confidence to auto-mint
    maxMintsPerDay?: number; // Limit AI automation
  };
  createdAt: string;
  updatedAt: string;
}

export interface AITransactionProposal {
  id: string;
  userId: string;
  ruleId: string;
  proposalType: 'mint_analytics' | 'mint_engagement' | 'batch_mint';
  data: any;
  estimatedCost: number; // Estimated transaction cost
  aiConfidence: number; // AI confidence score (0-1)
  aiReasoning: string; // Why AI thinks this should be minted
  requiresSignOff: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'executed';
  createdAt: string;
  executedAt?: string;
  txHash?: string;
  zkProof?: ZKProofResult;
}

export interface AutomationSettings {
  userId: string;
  globalAutoMint: boolean; // Global auto-mint setting
  aiAutomationEnabled: boolean; // Enable AI automation
  aiSignOffRequired: boolean; // Require sign-off for AI transactions
  defaultChain: 'ada' | 'erg';
  batchMinting: boolean; // Batch multiple mints together
  batchSize: number; // Number of mints per batch
  minValueThreshold: number; // Minimum value to mint
  maxMintsPerDay: number; // Daily mint limit
  maxMintsPerHour: number; // Hourly mint limit
  costLimit: number; // Maximum cost per day
  updatedAt: string;
}

class MintableAnalyticsAutomationService {
  private static instance: MintableAnalyticsAutomationService;
  private automationRules: Map<string, MintAutomationRule[]> = new Map(); // userId -> rules
  private aiProposals: Map<string, AITransactionProposal[]> = new Map(); // userId -> proposals
  private settings: Map<string, AutomationSettings> = new Map(); // userId -> settings
  private mintCounts: Map<string, { day: number; hour: number; lastReset: string }> = new Map(); // userId -> counts
  private mintableAnalyticsService: MintableAnalyticsService;
  private onChainSocialService: OnChainSocialService;
  private zkProofService: ZKProofService;

  private constructor() {
    this.mintableAnalyticsService = MintableAnalyticsService.getInstance();
    this.onChainSocialService = OnChainSocialService.getInstance();
    this.zkProofService = ZKProofService.getInstance();
  }

  public static getInstance(): MintableAnalyticsAutomationService {
    if (!MintableAnalyticsAutomationService.instance) {
      MintableAnalyticsAutomationService.instance = new MintableAnalyticsAutomationService();
    }
    return MintableAnalyticsAutomationService.instance;
  }

  /**
   * Initialize automation settings for a user
   */
  async initializeSettings(userId: string): Promise<AutomationSettings> {
    const defaultSettings: AutomationSettings = {
      userId,
      globalAutoMint: false,
      aiAutomationEnabled: false,
      aiSignOffRequired: true,
      defaultChain: 'ada',
      batchMinting: true,
      batchSize: 10,
      minValueThreshold: 0.01, // Minimum 0.01 ADA/ERG
      maxMintsPerDay: 100,
      maxMintsPerHour: 10,
      costLimit: 1.0, // Maximum 1 ADA/ERG per day
      updatedAt: new Date().toISOString(),
    };

    this.settings.set(userId, defaultSettings);
    return defaultSettings;
  }

  /**
   * Get automation settings for a user
   */
  getSettings(userId: string): AutomationSettings | null {
    return this.settings.get(userId) || null;
  }

  /**
   * Update automation settings
   */
  async updateSettings(userId: string, updates: Partial<AutomationSettings>): Promise<AutomationSettings> {
    let settings = this.settings.get(userId);
    if (!settings) {
      settings = await this.initializeSettings(userId);
    }

    const updatedSettings: AutomationSettings = {
      ...settings,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.settings.set(userId, updatedSettings);
    return updatedSettings;
  }

  /**
   * Create automation rule
   */
  async createRule(userId: string, rule: Omit<MintAutomationRule, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<MintAutomationRule> {
    const ruleId = `rule_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const newRule: MintAutomationRule = {
      ...rule,
      id: ruleId,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingRules = this.automationRules.get(userId) || [];
    existingRules.push(newRule);
    this.automationRules.set(userId, existingRules);

    return newRule;
  }

  /**
   * Get automation rules for a user
   */
  getRules(userId: string): MintAutomationRule[] {
    return this.automationRules.get(userId) || [];
  }

  /**
   * Update automation rule
   */
  async updateRule(userId: string, ruleId: string, updates: Partial<MintAutomationRule>): Promise<MintAutomationRule | null> {
    const rules = this.automationRules.get(userId) || [];
    const ruleIndex = rules.findIndex(r => r.id === ruleId);
    
    if (ruleIndex === -1) {
      return null;
    }

    const updatedRule: MintAutomationRule = {
      ...rules[ruleIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    rules[ruleIndex] = updatedRule;
    this.automationRules.set(userId, rules);

    return updatedRule;
  }

  /**
   * Delete automation rule
   */
  async deleteRule(userId: string, ruleId: string): Promise<boolean> {
    const rules = this.automationRules.get(userId) || [];
    const filteredRules = rules.filter(r => r.id !== ruleId);
    
    if (filteredRules.length === rules.length) {
      return false; // Rule not found
    }

    this.automationRules.set(userId, filteredRules);
    return true;
  }

  /**
   * Process automation trigger (called when user interacts with app)
   */
  async processTrigger(params: {
    userId: string;
    walletAddress: string;
    triggerType: MintAutomationRule['trigger']['type'];
    screen?: string;
    interactionType?: string;
    data?: any;
  }): Promise<{ processed: boolean; minted?: boolean; proposalCreated?: boolean }> {
    const settings = this.getSettings(params.userId);
    if (!settings) {
      return { processed: false };
    }

    const rules = this.getRules(params.userId).filter(r => r.enabled);
    
    for (const rule of rules) {
      // Check if trigger matches
      if (!this.matchesTrigger(rule.trigger, params)) {
        continue;
      }

      // Check limits
      if (!this.checkLimits(params.userId, settings)) {
        continue;
      }

      // Process rule
      if (rule.mintConfig.autoMint && !rule.aiAutomation?.enabled) {
        // Direct auto-mint
        await this.executeAutoMint(params.userId, params.walletAddress, rule, params.data);
        return { processed: true, minted: true };
      } else if (rule.aiAutomation?.enabled) {
        // AI automation (may require sign-off)
        const proposal = await this.createAIProposal(params.userId, params.walletAddress, rule, params.data);
        if (proposal && !proposal.requiresSignOff) {
          // Auto-execute if sign-off not required
          await this.executeAIProposal(params.userId, proposal.id);
        }
        return { processed: true, proposalCreated: true };
      }
    }

    return { processed: false };
  }

  /**
   * Create AI transaction proposal
   */
  async createAIProposal(
    userId: string,
    walletAddress: string,
    rule: MintAutomationRule,
    data: any
  ): Promise<AITransactionProposal | null> {
    const settings = this.getSettings(userId);
    if (!settings) {
      return null;
    }

    // Simulate AI analysis (in production, this would use actual AI)
    const aiConfidence = this.simulateAIAnalysis(data, rule);
    const aiReasoning = this.generateAIReasoning(data, rule, aiConfidence);

    const proposalId = `proposal_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const requiresSignOff = rule.aiAutomation?.signOffRequired ?? settings.aiSignOffRequired;
    const estimatedCost = this.estimateMintCost(rule.mintConfig.targetChain);

    const proposal: AITransactionProposal = {
      id: proposalId,
      userId,
      ruleId: rule.id,
      proposalType: 'mint_analytics',
      data,
      estimatedCost,
      aiConfidence,
      aiReasoning,
      requiresSignOff,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const existingProposals = this.aiProposals.get(userId) || [];
    existingProposals.push(proposal);
    this.aiProposals.set(userId, existingProposals);

    return proposal;
  }

  /**
   * Get AI proposals for a user
   */
  getAIProposals(userId: string, status?: AITransactionProposal['status']): AITransactionProposal[] {
    const proposals = this.aiProposals.get(userId) || [];
    if (status) {
      return proposals.filter(p => p.status === status);
    }
    return proposals;
  }

  /**
   * Approve AI proposal (user sign-off)
   */
  async approveAIProposal(userId: string, proposalId: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    const proposals = this.aiProposals.get(userId) || [];
    const proposal = proposals.find(p => p.id === proposalId);
    
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    if (proposal.status !== 'pending') {
      return { success: false, error: 'Proposal already processed' };
    }

    proposal.status = 'approved';
    
    // Execute proposal
    return await this.executeAIProposal(userId, proposalId);
  }

  /**
   * Reject AI proposal
   */
  async rejectAIProposal(userId: string, proposalId: string): Promise<boolean> {
    const proposals = this.aiProposals.get(userId) || [];
    const proposal = proposals.find(p => p.id === proposalId);
    
    if (!proposal) {
      return false;
    }

    proposal.status = 'rejected';
    return true;
  }

  /**
   * Execute AI proposal
   */
  private async executeAIProposal(userId: string, proposalId: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    const proposals = this.aiProposals.get(userId) || [];
    const proposal = proposals.find(p => p.id === proposalId);
    
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    const rule = this.getRules(userId).find(r => r.id === proposal.ruleId);
    if (!rule) {
      return { success: false, error: 'Rule not found' };
    }

    const settings = this.getSettings(userId);
    if (!settings) {
      return { success: false, error: 'Settings not found' };
    }

    // Get wallet address (in production, from user profile)
    const walletAddress = 'addr1...'; // TODO: Get from user profile

    // Execute mint
    const result = await this.mintableAnalyticsService.mintAnalyticsData({
      userId,
      walletAddress,
      screen: proposal.data.screen || 'unknown',
      dataType: rule.mintConfig.dataType,
      data: proposal.data,
      chain: rule.mintConfig.targetChain,
    });

    if (result.success && result.minted) {
      proposal.status = 'executed';
      proposal.executedAt = new Date().toISOString();
      proposal.txHash = result.txHash;
      proposal.zkProof = result.minted.zkProof;

      // Update mint counts
      this.updateMintCounts(userId);

      return { success: true, txHash: result.txHash };
    }

    return { success: false, error: result.error || 'Failed to execute proposal' };
  }

  /**
   * Execute auto-mint (direct minting without AI)
   */
  private async executeAutoMint(
    userId: string,
    walletAddress: string,
    rule: MintAutomationRule,
    data: any
  ): Promise<void> {
    await this.mintableAnalyticsService.mintAnalyticsData({
      userId,
      walletAddress,
      screen: data.screen || 'unknown',
      dataType: rule.mintConfig.dataType,
      data,
      chain: rule.mintConfig.targetChain,
    });

    this.updateMintCounts(userId);
  }

  /**
   * Check if trigger matches rule
   */
  private matchesTrigger(
    trigger: MintAutomationRule['trigger'],
    params: { triggerType: string; screen?: string; interactionType?: string }
  ): boolean {
    if (trigger.type !== params.triggerType) {
      return false;
    }

    switch (trigger.type) {
      case 'screen_view':
        return trigger.screen === params.screen;
      case 'interaction':
        return trigger.interactionType === params.interactionType;
      case 'time_interval':
      case 'ai_detected':
      case 'engagement_threshold':
        return true; // These are handled separately
      default:
        return false;
    }
  }

  /**
   * Check if limits are within bounds
   */
  private checkLimits(userId: string, settings: AutomationSettings): boolean {
    const counts = this.mintCounts.get(userId) || { day: 0, hour: 0, lastReset: new Date().toISOString() };
    const now = new Date();
    const lastReset = new Date(counts.lastReset);

    // Reset daily count if new day
    if (now.getDate() !== lastReset.getDate()) {
      counts.day = 0;
      counts.hour = 0;
      counts.lastReset = now.toISOString();
    }

    // Reset hourly count if new hour
    if (now.getHours() !== lastReset.getHours()) {
      counts.hour = 0;
    }

    // Check limits
    if (counts.day >= settings.maxMintsPerDay) {
      return false;
    }

    if (counts.hour >= settings.maxMintsPerHour) {
      return false;
    }

    return true;
  }

  /**
   * Update mint counts
   */
  private updateMintCounts(userId: string): void {
    const counts = this.mintCounts.get(userId) || { day: 0, hour: 0, lastReset: new Date().toISOString() };
    counts.day++;
    counts.hour++;
    this.mintCounts.set(userId, counts);
  }

  /**
   * Simulate AI analysis (in production, use actual AI)
   */
  private simulateAIAnalysis(data: any, rule: MintAutomationRule): number {
    // Simulate AI confidence based on data quality
    let confidence = 0.5; // Base confidence

    // Increase confidence based on data richness
    if (data && typeof data === 'object') {
      const keys = Object.keys(data);
      confidence += Math.min(keys.length * 0.1, 0.3);
    }

    // Apply AI confidence threshold if set
    const threshold = rule.aiAutomation?.confidenceThreshold || 0.7;
    if (confidence < threshold) {
      confidence = 0; // Below threshold
    }

    return Math.min(confidence, 1.0);
  }

  /**
   * Generate AI reasoning (in production, use actual AI)
   */
  private generateAIReasoning(data: any, rule: MintAutomationRule, confidence: number): string {
    if (confidence < 0.5) {
      return 'Low confidence: Data quality is insufficient for minting.';
    }

    return `High confidence (${(confidence * 100).toFixed(0)}%): Data shows strong engagement and meets minting criteria. This would create valuable on-chain analytics.`;
  }

  /**
   * Estimate mint cost
   */
  private estimateMintCost(chain: 'ada' | 'erg'): number {
    // Estimate based on chain
    if (chain === 'ada') {
      return 0.17; // ~0.17 ADA
    } else {
      return 0.001; // ~0.001 ERG
    }
  }
}

export default MintableAnalyticsAutomationService;


