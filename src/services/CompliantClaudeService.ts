export interface ClaudeOfflineCapability {
  mode: 'claude' | 'claude_plus';
  isOfflineCapable: boolean;
  offlineLimitations: string[];
  creditRequirements: {
    online: number;
    offline: number;
    syncRequired: boolean;
  };
  allowedActions: string[];
  restrictedActions: string[];
}

export interface ClaudeComplianceSettings {
  allowBridging: boolean;
  allowTrading: boolean;
  allowBotTrades: boolean;
  allowSendReceive: boolean;
  educationalOnly: boolean;
  disclaimerRequired: boolean;
  userAcknowledgment: boolean;
}

export interface ClaudeOfflineSession {
  id: string;
  userId: string;
  mode: 'claude' | 'claude_plus';
  startTime: string;
  lastSyncTime: string;
  offlineActions: OfflineAction[];
  creditsUsed: number;
  creditsPending: number;
  syncStatus: 'pending' | 'syncing' | 'synced' | 'failed';
}

export interface OfflineAction {
  id: string;
  type: 'question' | 'guidance' | 'education';
  content: string;
  timestamp: string;
  creditsUsed: number;
  synced: boolean;
}

class CompliantClaudeService {
  private static instance: CompliantClaudeService;
  
  private readonly COMPLIANCE_SETTINGS: ClaudeComplianceSettings = {
    allowBridging: false, // Disabled for compliance
    allowTrading: false, // Disabled for compliance
    allowBotTrades: false, // Disabled for compliance
    allowSendReceive: false, // Claude cannot execute transactions
    educationalOnly: true, // Claude can only provide education
    disclaimerRequired: true,
    userAcknowledgment: true
  };

  private readonly OFFLINE_CAPABILITIES: ClaudeOfflineCapability[] = [
    {
      mode: 'claude',
      isOfflineCapable: true,
      offlineLimitations: [
        'Cannot execute blockchain transactions',
        'Cannot validate real-time credit balances',
        'Cannot access live data',
        'Limited to cached knowledge base'
      ],
      creditRequirements: {
        online: 0,
        offline: 0, // Free offline for basic Claude
        syncRequired: false
      },
      allowedActions: [
        'Answer game knowledge questions',
        'Provide general information',
        'Explain concepts',
        'Give guidance and advice'
      ],
      restrictedActions: [
        'Execute transactions',
        'Access live data',
        'Validate credits in real-time',
        'Perform bridging operations'
      ]
    },
    {
      mode: 'claude_plus',
      isOfflineCapable: false, // Claude+ requires internet
      offlineLimitations: [
        'Requires internet connection',
        'Needs real-time credit validation',
        'Cannot access live AI models',
        'Cannot perform advanced processing'
      ],
      creditRequirements: {
        online: 1,
        offline: 0, // Not available offline
        syncRequired: true
      },
      allowedActions: [
        'Advanced AI assistance',
        'Real-time processing',
        'Live data access',
        'Credit validation'
      ],
      restrictedActions: [
        'Offline operation',
        'Cached responses only'
      ]
    }
  ];
  
  private constructor() {}

  public static getInstance(): CompliantClaudeService {
    if (!CompliantClaudeService.instance) {
      CompliantClaudeService.instance = new CompliantClaudeService();
    }
    return CompliantClaudeService.instance;
  }

  /**
   * Get compliance settings
   */
  public getComplianceSettings(): ClaudeComplianceSettings {
    return { ...this.COMPLIANCE_SETTINGS };
  }

  /**
   * Get offline capabilities for Claude mode
   */
  public getOfflineCapabilities(mode: 'claude' | 'claude_plus'): ClaudeOfflineCapability | null {
    return this.OFFLINE_CAPABILITIES.find(cap => cap.mode === mode) || null;
  }

  /**
   * Check if action is allowed offline
   */
  public isActionAllowedOffline(
    mode: 'claude' | 'claude_plus',
    action: string
  ): {
    allowed: boolean;
    reason?: string;
    alternative?: string;
  } {
    const capabilities = this.getOfflineCapabilities(mode);
    if (!capabilities) {
      return {
        allowed: false,
        reason: 'Claude mode not found'
      };
    }

    if (!capabilities.isOfflineCapable) {
      return {
        allowed: false,
        reason: 'This Claude mode requires internet connection',
        alternative: 'Use Claude (free) for offline assistance'
      };
    }

    if (capabilities.restrictedActions.includes(action)) {
      return {
        allowed: false,
        reason: 'This action is not allowed offline',
        alternative: 'Connect to internet and use Claude+ for this action'
      };
    }

    return { allowed: true };
  }

  /**
   * Start offline session
   */
  public async startOfflineSession(
    userId: string,
    mode: 'claude' | 'claude_plus'
  ): Promise<{
    success: boolean;
    session?: ClaudeOfflineSession;
    error?: string;
  }> {
    try {
      const capabilities = this.getOfflineCapabilities(mode);
      if (!capabilities) {
        return {
          success: false,
          error: 'Claude mode not found'
        };
      }

      if (!capabilities.isOfflineCapable) {
        return {
          success: false,
          error: 'This Claude mode is not available offline'
        };
      }

      // Check if user has pending credits to sync
      const pendingCredits = await this.getPendingOfflineCredits(userId);
      if (pendingCredits > 0) {
        return {
          success: false,
          error: `You have ${pendingCredits} pending credits to sync. Please connect to internet first.`
        };
      }

      const session: ClaudeOfflineSession = {
        id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        mode,
        startTime: new Date().toISOString(),
        lastSyncTime: new Date().toISOString(),
        offlineActions: [],
        creditsUsed: 0,
        creditsPending: 0,
        syncStatus: 'pending'
      };

      await this.storeOfflineSession(session);
      return {
        success: true,
        session
      };
    } catch (error) {
      console.error('Error starting offline session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start offline session'
      };
    }
  }

  /**
   * Process offline action
   */
  public async processOfflineAction(
    sessionId: string,
    action: string,
    content: string
  ): Promise<{
    success: boolean;
    response?: string;
    creditsUsed?: number;
    error?: string;
  }> {
    try {
      const session = await this.getOfflineSession(sessionId);
      if (!session) {
        return {
          success: false,
          error: 'Offline session not found'
        };
      }

      const capabilities = this.getOfflineCapabilities(session.mode);
      if (!capabilities) {
        return {
          success: false,
          error: 'Invalid Claude mode'
        };
      }

      // Check if action is allowed offline
      const actionCheck = this.isActionAllowedOffline(session.mode, action);
      if (!actionCheck.allowed) {
        return {
          success: false,
          error: actionCheck.reason,
          response: actionCheck.alternative
        };
      }

      // Process action (offline)
      const response = await this.processOfflineClaudeAction(action, content, capabilities);
      const creditsUsed = capabilities.creditRequirements.offline;

      // Record action
      const offlineAction: OfflineAction = {
        id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: action as any,
        content,
        timestamp: new Date().toISOString(),
        creditsUsed,
        synced: false
      };

      session.offlineActions.push(offlineAction);
      session.creditsUsed += creditsUsed;
      session.creditsPending += creditsUsed;

      await this.updateOfflineSession(session);

      return {
        success: true,
        response,
        creditsUsed
      };
    } catch (error) {
      console.error('Error processing offline action:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process offline action'
      };
    }
  }

  /**
   * Sync offline session when back online
   */
  public async syncOfflineSession(sessionId: string): Promise<{
    success: boolean;
    syncedActions: number;
    creditsDeducted: number;
    error?: string;
  }> {
    try {
      const session = await this.getOfflineSession(sessionId);
      if (!session) {
        return {
          success: false,
          syncedActions: 0,
          creditsDeducted: 0,
          error: 'Offline session not found'
        };
      }

      // Check if user has enough credits
      const hasCredits = await this.checkUserCredits(session.userId, session.creditsPending);
      if (!hasCredits) {
        return {
          success: false,
          syncedActions: 0,
          creditsDeducted: 0,
          error: `Insufficient credits to sync offline session. Need ${session.creditsPending} credits.`
        };
      }

      // Deduct credits
      await this.deductCredits(session.userId, session.creditsPending, 'Offline session sync');

      // Mark actions as synced
      session.offlineActions.forEach(action => {
        action.synced = true;
      });

      session.creditsPending = 0;
      session.syncStatus = 'synced';
      session.lastSyncTime = new Date().toISOString();

      await this.updateOfflineSession(session);

      return {
        success: true,
        syncedActions: session.offlineActions.length,
        creditsDeducted: session.creditsUsed
      };
    } catch (error) {
      console.error('Error syncing offline session:', error);
      return {
        success: false,
        syncedActions: 0,
        creditsDeducted: 0,
        error: error instanceof Error ? error.message : 'Failed to sync offline session'
      };
    }
  }

  /**
   * Get compliance disclaimer
   */
  public getComplianceDisclaimer(): string {
    return `IMPORTANT COMPLIANCE NOTICE:

🚫 Claude CANNOT:
- Execute blockchain transactions
- Perform bridging operations
- Execute external trading platform redirects
- Send or receive cryptocurrencies
- Access live financial data

✅ Claude CAN:
- Provide educational information
- Explain concepts and processes
- Give guidance and advice
- Answer questions about cryptocurrencies
- Help with general knowledge

⚠️ OFFLINE MODE:
- Claude (free) works offline with cached knowledge
- Claude+ requires internet connection
- Offline actions sync when back online
- Credits are deducted upon sync

📋 USER RESPONSIBILITY:
- You must execute your own transactions
- Claude provides education only
- All financial decisions are your responsibility
- Consult professionals for financial advice

By using Claude, you acknowledge these limitations and agree to use it for educational purposes only.`;
  }

  /**
   * Check if bridging is allowed
   */
  public isBridgingAllowed(): boolean {
    return this.COMPLIANCE_SETTINGS.allowBridging;
  }

  /**
   * Get alternative bridging solutions
   */
  public getAlternativeBridgingSolutions(): string[] {
    return [
      'Wanchain: Cross-chain infrastructure for decentralized applications',
      'LayerZero: Omnichain interoperability protocol',
      'Chainlink CCIP: Cross-chain interoperability protocol',
      'Cosmos IBC: Inter-blockchain communication protocol',
      'Polkadot XCMP: Cross-chain message passing'
    ];
  }

  // Helper methods
  private async processOfflineClaudeAction(
    action: string,
    content: string,
    capabilities: ClaudeOfflineCapability
  ): Promise<string> {
    // This would process the action using cached knowledge
    // For now, return a mock response
    return `Offline response for ${action}: ${content}`;
  }

  private async getPendingOfflineCredits(userId: string): Promise<number> {
    // This would check for pending offline credits
    return 0;
  }

  private async checkUserCredits(userId: string, credits: number): Promise<boolean> {
    // This would check user's credit balance
    return true;
  }

  private async deductCredits(userId: string, credits: number, reason: string): Promise<void> {
    console.log(`Deducting ${credits} credits from user ${userId} for: ${reason}`);
  }

  private async storeOfflineSession(session: ClaudeOfflineSession): Promise<void> {
    console.log('Storing offline session:', session);
  }

  private async getOfflineSession(sessionId: string): Promise<ClaudeOfflineSession | null> {
    console.log('Getting offline session:', sessionId);
    return null;
  }

  private async updateOfflineSession(session: ClaudeOfflineSession): Promise<void> {
    console.log('Updating offline session:', session);
  }
}

export default CompliantClaudeService;
