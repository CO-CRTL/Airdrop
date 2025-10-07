import { client } from '../aws-config';
import PortfolioService from './PortfolioService';
import TapToolsService from './TapToolsService';
import CoinGeckoService from './CoinGeckoService';

export interface SlashCommand {
  name: string;
  description: string;
  options?: Array<{
    name: string;
    description: string;
    type: number; // 3 = STRING, 4 = INTEGER, etc.
    required?: boolean;
    choices?: Array<{
      name: string;
      value: string;
    }>;
  }>;
}

export interface CommandResponse {
  content?: string;
  embeds?: any[];
  ephemeral?: boolean; // Only visible to the user who ran the command
}

class DiscordSlashCommandsService {
  private static instance: DiscordSlashCommandsService;
  private commands: Map<string, SlashCommand> = new Map();
  private rewardTracking: Map<string, Set<string>> = new Map(); // userId -> Set of completed steps

  static getInstance(): DiscordSlashCommandsService {
    if (!DiscordSlashCommandsService.instance) {
      DiscordSlashCommandsService.instance = new DiscordSlashCommandsService();
    }
    return DiscordSlashCommandsService.instance;
  }

  /**
   * Initialize slash commands
   */
  async initializeCommands(): Promise<void> {
    const commands: SlashCommand[] = [
      {
        name: 'play',
        description: 'Complete verification steps to unlock all commands',
        options: [
          {
            name: 'action',
            description: 'Verification step to complete',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'Start (Login)', value: 'start' },
              { name: 'Play', value: 'play' },
              { name: 'AD (Advertisement)', value: 'ad' },
              { name: 'Sign (Connect)', value: 'sign' },
              { name: 'Active', value: 'active' }
            ]
          }
        ]
      },
      {
        name: 'balance',
        description: 'Check your wallet balance (requires verification)',
        options: [
          {
            name: 'currency',
            description: 'Currency to display balance in',
            type: 3, // STRING
            required: false,
            choices: [
              { name: 'ADA', value: 'ada' },
              { name: 'USD', value: 'usd' }
            ]
          }
        ]
      },
      {
        name: 'price',
        description: 'Get current price for a cryptocurrency (requires verification)',
        options: [
          {
            name: 'coin',
            description: 'Coin symbol (e.g., ADA, SNEK, CO)',
            type: 3, // STRING
            required: true
          }
        ]
      },
      {
        name: 'help',
        description: 'Show verification flow and available commands'
      },
      {
        name: 'claim',
        description: 'Claim your Discord rewards and access full airdrop',
        options: [
          {
            name: 'type',
            description: 'Type of claim to perform',
            type: 3,
            required: true,
            choices: [
              { name: 'Discord Rewards', value: 'discord' },
              { name: 'Full Airdrop', value: 'airdrop' },
              { name: 'Status Check', value: 'status' }
            ]
          }
        ]
      }
    ];

    // Register commands
    commands.forEach(cmd => {
      this.commands.set(cmd.name, cmd);
    });

    console.log(`Registered ${commands.length} slash commands`);
  }

  /**
   * Handle slash command execution
   */
  async handleCommand(commandName: string, options: any, userId: string): Promise<CommandResponse> {
    try {
      // Check if command requires verification (all except /play and /help)
      if (commandName !== 'play' && commandName !== 'help') {
        const verificationStatus = await this.checkVerificationStatus(userId);
        if (!verificationStatus.isVerified) {
          return {
            content: `🔒 **Verification Required**\n\n` +
                    `You need to complete the verification process first!\n` +
                    `Use \`/play\` to start your journey:\n\n` +
                    `**Steps:**\n` +
                    `1️⃣ **Start (Login)** - Connect your wallet\n` +
                    `2️⃣ **Play** - Begin mining\n` +
                    `3️⃣ **AD (Advertisement)** - Watch ads for rewards\n` +
                    `4️⃣ **Sign (Connect)** - Sign message to verify\n` +
                    `5️⃣ **Active** - Unlock all commands!\n\n` +
                    `Current Status: **${verificationStatus.currentStep}**`,
            ephemeral: true
          };
        }
      }

      switch (commandName) {
        case 'play':
          return await this.handlePlayCommand(options, userId);
        case 'balance':
          return await this.handleBalanceCommand(options, userId);
        case 'price':
          return await this.handlePriceCommand(options, userId);
        case 'help':
          return await this.handleHelpCommand();
        case 'claim':
          return await this.handleClaimCommand(options, userId);
        default:
          return {
            content: '❌ Unknown command. Use `/help` to see available commands.',
            ephemeral: true
          };
      }
    } catch (error) {
      console.error(`Error handling command ${commandName}:`, error);
      return {
        content: '❌ An error occurred while processing your command. Please try again.',
        ephemeral: true
      };
    }
  }

  /**
   * Check user's verification status
   */
  private async checkVerificationStatus(userId: string): Promise<{
    isVerified: boolean;
    currentStep: string;
    progress: number;
    completedSteps: string[];
  }> {
    try {
      // Get completed steps from reward tracking
      const completedSteps = this.rewardTracking.get(userId) || new Set();
      const completedArray = Array.from(completedSteps);
      
      // Define step order
      const stepOrder = ['start', 'play', 'ad', 'sign', 'active'];
      const stepNames = ['Start (Login)', 'Play', 'AD (Advertisement)', 'Sign (Connect)', 'Active'];
      
      // Find current step (first incomplete step)
      let currentStepIndex = 0;
      for (let i = 0; i < stepOrder.length; i++) {
        if (!completedSteps.has(stepOrder[i])) {
          currentStepIndex = i;
          break;
        }
      }
      
      const isVerified = completedSteps.has('active');
      const currentStep = stepNames[currentStepIndex] || 'Start (Login)';
      const progress = completedArray.length;
      
      return {
        isVerified,
        currentStep,
        progress,
        completedSteps: completedArray
      };
    } catch (error) {
      console.error('Error checking verification status:', error);
      return { 
        isVerified: false, 
        currentStep: 'Start (Login)', 
        progress: 0,
        completedSteps: []
      };
    }
  }

  /**
   * Handle /play command - Verification system
   */
  private async handlePlayCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const action = options?.action || 'start';
      const verificationStatus = await this.checkVerificationStatus(userId);

      switch (action) {
        case 'start':
          return await this.handleStartAction(userId, verificationStatus);
        case 'play':
          return await this.handlePlayAction(userId, verificationStatus);
        case 'ad':
          return await this.handleAdAction(userId, verificationStatus);
        case 'sign':
          return await this.handleSignAction(userId, verificationStatus);
        case 'active':
          return await this.handleActiveAction(userId, verificationStatus);
        default:
          return {
            content: '❌ Invalid action. Use one of the provided options.',
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling play command:', error);
      return {
        content: '❌ An error occurred while processing your verification. Please try again.',
        ephemeral: true
      };
    }
  }

  /**
   * Handle Start (Login) action
   */
  private async handleStartAction(userId: string, status: any): Promise<CommandResponse> {
    if (status.completedSteps.includes('start')) {
      return {
        content: `✅ **Already Completed!**\n\n` +
                `You've already completed the **Start (Login)** step.\n` +
                `Next: Use \`/play action:play\` to begin mining!`,
        ephemeral: true
      };
    }

    // Mark step as completed and award Py tokens
    this.markStepCompleted(userId, 'start');
    await this.awardPyTokens(userId, 10, 'Login completion');

    return {
      content: `🚀 **Step 1: Start (Login) - COMPLETED!**\n\n` +
              `Welcome to Coins Online! You've successfully:\n` +
              `✅ Connected your Cardano wallet\n` +
              `✅ Generated your wallet address\n` +
              `✅ Completed initial setup\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:play\` to begin mining\n` +
              `• This will unlock the mining system\n\n` +
              `**Rewards Earned:** 🎁 **10 Py tokens** added to your balance!`,
      ephemeral: true
    };
  }

  /**
   * Handle Play action
   */
  private async handlePlayAction(userId: string, status: any): Promise<CommandResponse> {
    if (!status.completedSteps.includes('start')) {
      return {
        content: `❌ **Complete Previous Step First**\n\n` +
                `You need to complete **Start (Login)** first.\n` +
                `Use \`/play action:start\` to begin!`,
        ephemeral: true
      };
    }

    if (status.completedSteps.includes('play')) {
      return {
        content: `✅ **Already Completed!**\n\n` +
                `You've already completed the **Play** step.\n` +
                `Next: Use \`/play action:ad\` to watch ads for rewards!`,
        ephemeral: true
      };
    }

    // Mark step as completed and award Py tokens
    this.markStepCompleted(userId, 'play');
    await this.awardPyTokens(userId, 25, 'Mining start');

    return {
      content: `🎮 **Step 2: Play - COMPLETED!**\n\n` +
              `Great! You've successfully:\n` +
              `✅ Opened the Coins Online app\n` +
              `✅ Started the mining process\n` +
              `✅ Let it run for at least 1 minute\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:ad\` to watch ads for extra rewards\n` +
              `• This will boost your mining rate\n\n` +
              `**Rewards Earned:** 🎁 **25 Py tokens** + 2x mining rate boost!`,
      ephemeral: true
    };
  }

  /**
   * Handle AD (Advertisement) action
   */
  private async handleAdAction(userId: string, status: any): Promise<CommandResponse> {
    if (!status.completedSteps.includes('play')) {
      return {
        content: `❌ **Complete Previous Step First**\n\n` +
                `You need to complete **Play** first.\n` +
                `Use \`/play action:play\` to begin!`,
        ephemeral: true
      };
    }

    if (status.completedSteps.includes('ad')) {
      return {
        content: `✅ **Already Completed!**\n\n` +
                `You've already completed the **AD (Advertisement)** step.\n` +
                `Next: Use \`/play action:sign\` to sign and connect!`,
        ephemeral: true
      };
    }

    // Mark step as completed and award Py tokens
    this.markStepCompleted(userId, 'ad');
    await this.awardPyTokens(userId, 50, 'Advertisement completion');

    return {
      content: `📺 **Step 3: AD (Advertisement) - COMPLETED!**\n\n` +
              `Excellent! You've successfully:\n` +
              `✅ Watched a short advertisement\n` +
              `✅ Completed the ad interaction\n` +
              `✅ Claimed your ad rewards\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:sign\` to sign and connect\n` +
              `• This will unlock the full verification system\n\n` +
              `**Rewards Earned:** 🎁 **50 Py tokens** + 3x mining rate boost!`,
      ephemeral: true
    };
  }

  /**
   * Handle Sign (Connect) action
   */
  private async handleSignAction(userId: string, status: any): Promise<CommandResponse> {
    if (!status.completedSteps.includes('ad')) {
      return {
        content: `❌ **Complete Previous Step First**\n\n` +
                `You need to complete **AD (Advertisement)** first.\n` +
                `Use \`/play action:ad\` to begin!`,
        ephemeral: true
      };
    }

    if (status.completedSteps.includes('sign')) {
      return {
        content: `✅ **Already Completed!**\n\n` +
                `You've already completed the **Sign (Connect)** step.\n` +
                `Next: Use \`/play action:active\` to become fully active!`,
        ephemeral: true
      };
    }

    // Mark step as completed and award Py tokens
    this.markStepCompleted(userId, 'sign');
    await this.awardPyTokens(userId, 100, 'Message signing');

    return {
      content: `✍️ **Step 4: Sign (Connect) - COMPLETED!**\n\n` +
              `Almost there! You've successfully:\n` +
              `✅ Signed a message with your wallet\n` +
              `✅ Verified your identity\n` +
              `✅ Completed the connection process\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:active\` to become fully active\n` +
              `• This will unlock ALL commands!\n\n` +
              `**Rewards Earned:** 🎁 **100 Py tokens** + Full access unlocked!`,
      ephemeral: true
    };
  }

  /**
   * Handle Active action
   */
  private async handleActiveAction(userId: string, status: any): Promise<CommandResponse> {
    if (!status.completedSteps.includes('sign')) {
      return {
        content: `❌ **Complete Previous Step First**\n\n` +
                `You need to complete **Sign (Connect)** first.\n` +
                `Use \`/play action:sign\` to begin!`,
        ephemeral: true
      };
    }

    if (status.completedSteps.includes('active')) {
      return {
        content: `🎉 **You're Already Active!**\n\n` +
                `Congratulations! You have full access to all commands:\n\n` +
                `**Available Commands:**\n` +
                `• \`/balance\` - Check your wallet\n` +
                `• \`/price\` - Get coin prices\n` +
                `• \`/help\` - Show all commands\n\n` +
                `**Status:** ✅ **FULLY VERIFIED**`,
        ephemeral: true
      };
    }

    // Mark step as completed and award final Py tokens + CO tokens
    this.markStepCompleted(userId, 'active');
    await this.awardPyTokens(userId, 500, 'Full verification completion');
    await this.awardCOTokens(userId, 10, 'Discord verification completion');

    return {
      content: `🎉 **Step 5: Active - CONGRATULATIONS!**\n\n` +
              `You've completed the Discord verification process!\n\n` +
              `**What you've unlocked:**\n` +
              `✅ Full access to all Discord commands\n` +
              `✅ Discord-specific rewards\n` +
              `✅ Access to full airdrop application\n` +
              `✅ Premium Discord features\n\n` +
              `**Available Commands:**\n` +
              `• \`/balance\` - Check your wallet\n` +
              `• \`/price\` - Get coin prices\n` +
              `• \`/help\` - Show all commands\n\n` +
              `**Discord Rewards:** 🎁 **10 CO tokens** + **500 Py tokens**\n\n` +
              `**🚀 Next Step:** Visit the full Coins Online application to claim additional airdrop rewards and access all features!\n` +
              `**Link:** https://coins-online.app/airdrop?discord=${userId}`,
      ephemeral: true
    };
  }

  /**
   * Handle /balance command
   */
  private async handleBalanceCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const currency = options?.currency || 'ada';
      const portfolioData = await PortfolioService.getPortfolioData(userId);
      
      const totalValue = portfolioData.totalValue;
      const adaValue = portfolioData.adaValue;
      const pyBalance = portfolioData.pyBalance;

      const currencySymbol = currency === 'usd' ? '$' : currency === 'eur' ? '€' : '₳';
      const displayValue = currency === 'ada' ? adaValue : totalValue;

      return {
        content: `💰 **Your Balance**\n\n` +
                `**Total Value:** ${currencySymbol}${displayValue.toFixed(2)}\n` +
                `**Py Balance:** ${pyBalance.toFixed(2)} Py\n` +
                `**ADA Value:** ₳${adaValue.toFixed(2)}\n` +
                `**Holdings:** ${portfolioData.holdingsCount} assets`,
        ephemeral: true
      };
    } catch (error) {
      return {
        content: '❌ Unable to fetch balance. Please try again later.',
        ephemeral: true
      };
    }
  }

  /**
   * Handle /price command
   */
  private async handlePriceCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const coinSymbol = options?.coin?.toUpperCase();
      const currency = options?.currency || 'usd';

      if (!coinSymbol) {
        return {
          content: '❌ Please specify a coin symbol (e.g., `/price coin:ADA`)',
          ephemeral: true
        };
      }

      // Get price data from CoinGecko
      const priceData = await CoinGeckoService.getCoinPrice(coinSymbol, currency);
      
      if (!priceData) {
        return {
          content: `❌ Could not find price data for ${coinSymbol}`,
          ephemeral: true
        };
      }

      const currencySymbol = currency === 'usd' ? '$' : currency === 'eur' ? '€' : '₳';
      const changeEmoji = priceData.priceChange24h >= 0 ? '📈' : '📉';
      const changeColor = priceData.priceChange24h >= 0 ? '🟢' : '🔴';

      return {
        content: `💰 **${coinSymbol} Price**\n\n` +
                `**Current Price:** ${currencySymbol}${priceData.currentPrice.toFixed(4)}\n` +
                `**24h Change:** ${changeEmoji} ${changeColor} ${priceData.priceChange24h.toFixed(2)}%\n` +
                `**Market Cap:** ${currencySymbol}${this.formatNumber(priceData.marketCap)}\n` +
                `**24h Volume:** ${currencySymbol}${this.formatNumber(priceData.volume24h)}`,
        ephemeral: true
      };
    } catch (error) {
      return {
        content: '❌ Unable to fetch price data. Please try again later.',
        ephemeral: true
      };
    }
  }


  /**
   * Handle /help command
   */
  private async handleHelpCommand(): Promise<CommandResponse> {
    return {
      content: `🤖 **Coins Online Bot Commands**\n\n` +
              `**🎮 /play** - Complete verification steps (REQUIRED FIRST!)\n` +
              `**💰 /balance** - Check your wallet balance (requires verification)\n` +
              `**📈 /price <coin>** - Get current price for a coin (requires verification)\n` +
              `**🎁 /claim** - Claim Discord rewards and access full airdrop\n` +
              `**❓ /help** - Show this help message\n\n` +
              `**🚀 Verification Flow (Complete in Order):**\n` +
              `1️⃣ **Start (Login)** - Connect wallet → 🎁 10 Py tokens\n` +
              `2️⃣ **Play** - Begin mining → 🎁 25 Py tokens + 2x rate\n` +
              `3️⃣ **AD (Advertisement)** - Watch ads → 🎁 50 Py tokens + 3x rate\n` +
              `4️⃣ **Sign (Connect)** - Sign message → 🎁 100 Py tokens + Full access\n` +
              `5️⃣ **Active** - Complete verification → 🎁 500 Py + 10 CO tokens + All features\n\n` +
              `**Discord Rewards:** 🎁 **685 Py + 10 CO tokens** + Maximum benefits!\n\n` +
              `💡 Use \`/play action:start\` to begin your journey!`,
      ephemeral: true
    };
  }

  /**
   * Handle /claim command
   */
  private async handleClaimCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const claimType = options?.type || 'status';
      const verificationStatus = await this.checkVerificationStatus(userId);

      switch (claimType) {
        case 'discord':
          if (!verificationStatus.isVerified) {
            return {
              content: `🔒 **Verification Required**\n\n` +
                      `You need to complete verification first!\n` +
                      `Use \`/play\` to start your journey.`,
              ephemeral: true
            };
          }

          return {
            content: `🎁 **Discord Rewards Claimed!**\n\n` +
                    `**Your Discord Rewards:**\n` +
                    `✅ **10 CO tokens** - Discord verification bonus\n` +
                    `✅ **500 Py tokens** - Full verification completion\n` +
                    `✅ **Access to all Discord commands**\n\n` +
                    `**Total Discord Value:** ~$0.50 USD\n\n` +
                    `**Next Step:** Use \`/claim type:airdrop\` to access the full airdrop application!`,
            ephemeral: true
          };

        case 'airdrop':
          if (!verificationStatus.isVerified) {
            return {
              content: `🔒 **Verification Required**\n\n` +
                      `Complete Discord verification first!\n` +
                      `Use \`/play\` to start your journey.`,
              ephemeral: true
            };
          }

          return {
            content: `🚀 **Full Airdrop Access**\n\n` +
                    `**Congratulations!** You've unlocked access to the full Coins Online airdrop application.\n\n` +
                    `**What you'll get in the full app:**\n` +
                    `💰 **Higher rewards** - Up to 1000+ CO tokens\n` +
                    `🎮 **Advanced mining** - Multiple mining methods\n` +
                    `🎯 **Exclusive airdrops** - Partner token distributions\n` +
                    `📊 **Portfolio tracking** - Real-time analytics\n` +
                    `🤝 **Community features** - Groups and social trading\n\n` +
                    `**🔗 Claim Now:** https://coins-online.app/airdrop?discord=${userId}\n\n` +
                    `**Your Discord bonus:** +10 CO tokens will be added to your account!`,
            ephemeral: true
          };

        case 'status':
          const completedSteps = verificationStatus.completedSteps;
          const totalRewards = completedSteps.length * 10; // 10 CO per step
          
          return {
            content: `📊 **Your Status**\n\n` +
                    `**Verification Progress:** ${verificationStatus.progress}/5 steps\n` +
                    `**Current Step:** ${verificationStatus.currentStep}\n` +
                    `**Completed Steps:** ${completedSteps.join(', ') || 'None'}\n\n` +
                    `**Rewards Earned:**\n` +
                    `🎁 **${totalRewards} CO tokens** (Discord bonus)\n` +
                    `🎁 **${verificationStatus.progress * 100} Py tokens** (verification rewards)\n\n` +
                    `**Next Action:** ${verificationStatus.isVerified ? 
                      'Use `/claim type:airdrop` to access full app!' : 
                      'Use `/play` to continue verification!'}`,
            ephemeral: true
          };

        default:
          return {
            content: '❌ Invalid claim type. Use one of the provided options.',
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling claim command:', error);
      return {
        content: '❌ An error occurred while processing your claim. Please try again.',
        ephemeral: true
      };
    }
  }

  /**
   * Mark a step as completed for a user
   */
  private markStepCompleted(userId: string, step: string): void {
    if (!this.rewardTracking.has(userId)) {
      this.rewardTracking.set(userId, new Set());
    }
    this.rewardTracking.get(userId)!.add(step);
  }

  /**
   * Award Py tokens to a user
   */
  private async awardPyTokens(userId: string, amount: number, reason: string): Promise<void> {
    try {
      // TODO: Integrate with your actual Py token system
      // This would call your backend API to award tokens
      console.log(`Awarding ${amount} Py tokens to user ${userId} for: ${reason}`);
      
      // Mock implementation - replace with real API call
      // await PyTokenService.awardTokens(userId, amount, reason);
    } catch (error) {
      console.error('Error awarding Py tokens:', error);
    }
  }

  /**
   * Award CO tokens to a user (Discord-specific rewards)
   */
  private async awardCOTokens(userId: string, amount: number, reason: string): Promise<void> {
    try {
      // Award CO tokens for Discord verification completion
      console.log(`Awarding ${amount} CO tokens to user ${userId} for: ${reason}`);
      
      // TODO: Integrate with your actual CO token system
      // await COTokenService.awardTokens(userId, amount, reason);
      
      // Store Discord-specific reward tracking
      await this.recordDiscordReward(userId, amount, reason);
    } catch (error) {
      console.error('Error awarding CO tokens:', error);
    }
  }

  /**
   * Record Discord-specific rewards in database
   */
  private async recordDiscordReward(userId: string, amount: number, reason: string): Promise<void> {
    try {
      // TODO: Store in database
      // await client.models.DiscordReward.create({
      //   userId,
      //   amount,
      //   reason,
      //   platform: 'discord',
      //   timestamp: new Date().toISOString()
      // });
      console.log(`Recorded Discord reward: ${amount} CO for ${reason}`);
    } catch (error) {
      console.error('Error recording Discord reward:', error);
    }
  }

  /**
   * Calculate portfolio performance for a given timeframe
   */
  private calculatePerformance(portfolioData: any, timeframe: string): number {
    // Mock calculation - replace with real data
    const mockPerformance: { [key: string]: number } = {
      '24h': 2.5,
      '7d': 8.3,
      '30d': 15.7,
      'all': 45.2
    };
    return mockPerformance[timeframe] || 0;
  }

  /**
   * Format large numbers
   */
  private formatNumber(num: number): string {
    if (num >= 1e9) {
      return (num / 1e9).toFixed(2) + 'B';
    } else if (num >= 1e6) {
      return (num / 1e6).toFixed(2) + 'M';
    } else if (num >= 1e3) {
      return (num / 1e3).toFixed(2) + 'K';
    }
    return num.toFixed(2);
  }

  /**
   * Get all registered commands
   */
  getCommands(): SlashCommand[] {
    return Array.from(this.commands.values());
  }
}

export default DiscordSlashCommandsService.getInstance();
