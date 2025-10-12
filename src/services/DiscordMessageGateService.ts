export interface MessageGateStatus {
  canPost: boolean;
  canRead: boolean;
  canSearch: boolean;
  reason?: string;
  verificationRequired?: boolean;
}

export interface UserVerificationStatus {
  userId: string;
  isVerified: boolean;
  completedSteps: string[];
  currentStep: string;
  progress: number;
}

class DiscordMessageGateService {
  private static instance: DiscordMessageGateService;
  
  // In-memory storage - replace with persistent database
  private verifiedUsers: Set<string> = new Set();
  private userSteps: Map<string, Set<string>> = new Map();

  static getInstance(): DiscordMessageGateService {
    if (!DiscordMessageGateService.instance) {
      DiscordMessageGateService.instance = new DiscordMessageGateService();
    }
    return DiscordMessageGateService.instance;
  }

  /**
   * Check if user can perform message actions
   */
  checkMessageGate(userId: string, action: 'post' | 'read' | 'search'): MessageGateStatus {
    const verificationStatus = this.getUserVerificationStatus(userId);
    
    switch (action) {
      case 'post':
        if (!verificationStatus.isVerified) {
          return {
            canPost: false,
            canRead: true,
            canSearch: true,
            reason: 'You need to complete verification to post messages. Use `/play` to start!',
            verificationRequired: true
          };
        }
        return {
          canPost: true,
          canRead: true,
          canSearch: true
        };

      case 'read':
        return {
          canPost: verificationStatus.isVerified,
          canRead: true,
          canSearch: true
        };

      case 'search':
        return {
          canPost: verificationStatus.isVerified,
          canRead: true,
          canSearch: true
        };

      default:
        return {
          canPost: false,
          canRead: false,
          canSearch: false,
          reason: 'Invalid action'
        };
    }
  }

  /**
   * Get user verification status
   */
  getUserVerificationStatus(userId: string): UserVerificationStatus {
    const completedSteps = this.userSteps.get(userId) || new Set();
    const completedArray = Array.from(completedSteps);
    
    // Define step order
    const stepOrder = ['start', 'play', 'ad', 'sign', 'active'];
    const currentStepIndex = stepOrder.findIndex(step => !completedSteps.has(step));
    const currentStep = currentStepIndex === -1 ? 'completed' : stepOrder[currentStepIndex];
    
    const isVerified = completedSteps.has('active');
    const progress = completedArray.length / stepOrder.length;

    return {
      userId,
      isVerified,
      completedSteps: completedArray,
      currentStep,
      progress
    };
  }

  /**
   * Mark user as verified (called when they complete verification)
   */
  markUserVerified(userId: string): void {
    this.verifiedUsers.add(userId);
  }

  /**
   * Mark step as completed for user
   */
  markStepCompleted(userId: string, step: string): void {
    if (!this.userSteps.has(userId)) {
      this.userSteps.set(userId, new Set());
    }
    this.userSteps.get(userId)!.add(step);
  }

  /**
   * Check if user has completed a specific step
   */
  hasCompletedStep(userId: string, step: string): boolean {
    return this.userSteps.get(userId)?.has(step) || false;
  }

  /**
   * Get verification progress message for user
   */
  getVerificationProgressMessage(userId: string): string {
    const status = this.getUserVerificationStatus(userId);
    
    if (status.isVerified) {
      return `✅ **You're fully verified!** You can post messages and access all features.`;
    }

    const stepMessages = {
      'start': '🔐 **Step 1: Start (Login)** - Connect your account',
      'play': '🎮 **Step 2: Play** - Begin wallet flow', 
      'ad': '📺 **Step 3: AD** - Watch ads for rewards',
      'sign': '✍️ **Step 4: Sign (Connect)** - Sign message to verify',
      'active': '🚀 **Step 5: Active** - Submit on-chain transaction'
    };

    const currentStepMessage = stepMessages[status.currentStep as keyof typeof stepMessages] || 'Unknown step';
    const progressBar = '█'.repeat(Math.floor(status.progress * 10)) + '░'.repeat(10 - Math.floor(status.progress * 10));
    
    return `🔒 **Verification Required**\n\n` +
           `**Current Step:** ${currentStepMessage}\n` +
           `**Progress:** ${progressBar} ${Math.floor(status.progress * 100)}%\n\n` +
           `**To continue:** Use \`/play\` to proceed with verification!\n` +
           `**Completed Steps:** ${status.completedSteps.length}/${stepOrder.length}`;
  }

  /**
   * Handle slash-like commands in message search
   */
  handleMessageSearchCommand(userId: string, command: string): { handled: boolean; response?: string } {
    const lowerCommand = command.toLowerCase().trim();
    
    // Check if it's a slash-like command
    if (!lowerCommand.startsWith('/')) {
      return { handled: false };
    }

    const gateStatus = this.checkMessageGate(userId, 'search');
    if (!gateStatus.canSearch) {
      return {
        handled: true,
        response: `❌ **Search Restricted**\n\n${gateStatus.reason || 'You cannot search at this time.'}`
      };
    }

    // Handle common slash-like commands
    switch (lowerCommand) {
      case '/play':
        return {
          handled: true,
          response: this.getVerificationProgressMessage(userId)
        };
        
      case '/help':
        return {
          handled: true,
          response: `📚 **Available Commands**\n\n` +
                   `**🎯 REWARD FORMULA:**\n` +
                   `\`BASE × BUFFS × BENEFITS = Py/day\`\n\n` +
                   `**BASE:** Connect (10) + Active (10) + Guild (100) = 120 Py\n` +
                   `**BUFFS:** Party (100%) + Stake (100%) = 3.0x multiplier\n` +
                   `**BENEFITS:** Friends (100%) + Chain (100%) = 3.0x multiplier\n` +
                   `**RESULT:** 120 × 3.0 × 3.0 = **1,080 Py/day**\n\n` +
                   `**Verification Commands:**\n` +
                   `• \`/play\` - Start/continue verification\n` +
                   `• \`/account\` - Manage your account\n` +
                   `• \`/link\` - Link OAuth accounts\n` +
                   `• \`/wallet\` - Manage custodial wallet\n\n` +
                   `**After Verification:**\n` +
                   `• \`/balance\` - Check wallet balance\n` +
                   `• \`/price\` - Get coin prices\n` +
                   `• \`/claim\` - Claim rewards\n` +
                   `• \`/snek\` - Get SNEK widget`
        };
        
      case '/snek':
        return {
          handled: true,
          response: `🐍 **SNEK Widget**\n\n` +
                   `**Copy this embed to share SNEK info:**\n\n` +
                   `\`\`\`\n` +
                   `**🐍 SNEK Token**\n` +
                   `Price: $0.00085 USD\n` +
                   `Market Cap: $120M\n` +
                   `24h Change: -3.4%\n\n` +
                   `**How to Play:**\n` +
                   `1. Complete verification with /play\n` +
                   `2. Start mining SNEK tokens\n` +
                   `3. Earn rewards and airdrops\n\n` +
                   `**Join:** https://coins-online.app/snek\`\`\``
        };
        
      default:
        return {
          handled: true,
          response: `❓ **Unknown Command**\n\n` +
                   `Use \`/help\` to see available commands.\n` +
                   `Use \`/play\` to start verification if you haven't already.`
        };
    }
  }
}

export default DiscordMessageGateService.getInstance();
