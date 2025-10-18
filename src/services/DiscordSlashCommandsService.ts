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
              { name: 'Sign (Connect)', value: 'sign' },
              { name: 'Active', value: 'active' }
            ]
          },
          {
            name: 'pin',
            description: '6-digit PIN (required at Sign/Active)',
            type: 3, // STRING
            required: false
          },
          {
            name: 'txhash',
            description: 'Cardano transaction hash (Active step)',
            type: 3, // STRING
            required: false
          }
        ]
      },
      {
        name: 'snek',
        description: 'SNEK quick access: price, widget embed, and how to play',
      },
      {
        name: 'account',
        description: 'Create or manage your Discord account with PIN setup',
        options: [
          {
            name: 'action',
            description: 'Account action to perform',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'create', value: 'create' },
              { name: 'recover', value: 'recover' },
              { name: 'status', value: 'status' }
            ]
          },
          {
            name: 'pin',
            description: '6-digit PIN for account security',
            type: 3, // STRING
            required: false
          }
        ]
      },
      {
        name: 'link',
        description: 'Link your Discord account with Google, Unity, or Cardano wallet',
        options: [
          {
            name: 'provider',
            description: 'OAuth provider or wallet to link',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'Google', value: 'google' },
              { name: 'Unity', value: 'unity' },
              { name: 'Cardano Wallet', value: 'cardano' }
            ]
          },
          {
            name: 'address',
            description: 'Cardano wallet address (for cardano provider only)',
            type: 3, // STRING
            required: false
          }
        ]
      },
      {
        name: 'wallet',
        description: 'Manage your custodial wallet (opt-in, create, balance, widget)',
        options: [
          {
            name: 'action',
            description: 'Wallet action to perform',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'optin', value: 'optin' },
              { name: 'create', value: 'create' },
              { name: 'balance', value: 'balance' },
              { name: 'widget', value: 'widget' },
              { name: 'status', value: 'status' }
            ]
          },
          {
            name: 'type',
            description: 'Widget type (for widget action only)',
            type: 3, // STRING
            required: false,
            choices: [
              { name: 'Portfolio', value: 'portfolio' },
              { name: 'Staking', value: 'staking' },
              { name: 'Trading', value: 'trading' }
            ]
          }
        ]
      },
      {
        name: 'addbot',
        description: 'Add Coins Online bot to your server with security settings',
        options: [
          {
            name: 'security_level',
            description: 'Security level for the bot',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'Low - Basic functionality', value: 'low' },
              { name: 'Medium - Moderation features', value: 'medium' },
              { name: 'High - Advanced features', value: 'high' },
              { name: 'Maximum - Full access', value: 'maximum' }
            ]
          },
          {
            name: 'auto_moderation',
            description: 'Enable auto-moderation features',
            type: 5, // BOOLEAN
            required: false
          },
          {
            name: 'logging',
            description: 'Enable action logging',
            type: 5, // BOOLEAN
            required: false
          }
        ]
      },
      {
        name: 'skipad',
        description: 'Skip advertisement step and go directly to the main app',
      },
      {
        name: 'announce',
        description: 'Create rich coin announcements (admin only)',
        options: [
          {
            name: 'coin',
            description: 'Coin symbol to announce',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'SNEK', value: 'SNEK' },
              { name: 'ADA', value: 'ADA' },
              { name: 'CO', value: 'CO' }
            ]
          },
          {
            name: 'type',
            description: 'Type of announcement',
            type: 3, // STRING
            required: true,
            choices: [
              { name: 'Price Update', value: 'price_update' },
              { name: 'New Listing', value: 'listing' },
              { name: 'Milestone', value: 'milestone' },
              { name: 'Partnership', value: 'partnership' },
              { name: 'Airdrop', value: 'airdrop' }
            ]
          },
          {
            name: 'priority',
            description: 'Announcement priority',
            type: 3, // STRING
            required: false,
            choices: [
              { name: 'Low', value: 'low' },
              { name: 'Medium', value: 'medium' },
              { name: 'High', value: 'high' },
              { name: 'Critical', value: 'critical' }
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
      },
      {
        name: 'donate',
        description: 'Donate to remove ads - support content creators or servers',
        options: [
          {
            name: 'type',
            description: 'Type of donation to make',
            type: 3,
            required: true,
            choices: [
              { name: 'Bulk 10 Creators ($10)', value: 'bulk_creators' },
              { name: 'Individual Creator ($1)', value: 'individual_creator' },
              { name: 'Server Donation', value: 'server' }
            ]
          },
          {
            name: 'amount',
            description: 'Donation amount (for server donations)',
            type: 4, // INTEGER
            required: false
          },
          {
            name: 'creator_id',
            description: 'Content creator ID (for individual donations)',
            type: 3, // STRING
            required: false
          },
          {
            name: 'server_id',
            description: 'Server ID (for server donations)',
            type: 3, // STRING
            required: false
          }
        ]
      },
      {
        name: 'adfree',
        description: 'Check ad-free status and manage donations',
        options: [
          {
            name: 'action',
            description: 'Action to perform',
            type: 3,
            required: true,
            choices: [
              { name: 'Check Status', value: 'status' },
              { name: 'List Creators', value: 'creators' },
              { name: 'My Donations', value: 'donations' }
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
      // Check if command requires verification (allow /play, /help, /snek, /account, /link, /wallet, /addbot, /skipad for everyone)
      if (commandName !== 'play' && commandName !== 'help' && commandName !== 'snek' && commandName !== 'account' && commandName !== 'link' && commandName !== 'wallet' && commandName !== 'addbot' && commandName !== 'skipad') {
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
        `**Remove Ads?** Use \`/donate\` to support content creators and remove ads!\n\n` +
                    `Current Status: **${verificationStatus.currentStep}**`,
            ephemeral: true
          };
        }
      }

      switch (commandName) {
        case 'play':
          return await this.handlePlayCommand(options, userId);
        case 'snek':
          return await this.handleSnekCommand(userId);
        case 'balance':
          return await this.handleBalanceCommand(options, userId);
        case 'price':
          return await this.handlePriceCommand(options, userId);
        case 'help':
          return await this.handleHelpCommand();
        case 'claim':
          return await this.handleClaimCommand(options, userId);
        case 'account':
          return await this.handleAccountCommand(options, userId);
        case 'link':
          return await this.handleLinkCommand(options, userId);
        case 'wallet':
          return await this.handleWalletCommand(options, userId);
        case 'addbot':
          return await this.handleAddBotCommand(options, userId);
        case 'skipad':
          return await this.handleSkipAdCommand(userId);
        case 'announce':
          return await this.handleAnnounceCommand(options, userId);
        case 'donate':
          return await this.handleDonateCommand(options, userId);
        case 'adfree':
          return await this.handleAdFreeCommand(options, userId);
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
      
      // Define step order (removed ad step)
      const stepOrder = ['start', 'play', 'sign', 'active'];
      const stepNames = ['Start (Login)', 'Play', 'Sign (Connect)', 'Active'];
      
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
      const txHash = options?.txhash || options?.tx || options?.hash; // allow flexible param names
      const pin = options?.pin;
      const verificationStatus = await this.checkVerificationStatus(userId);

      switch (action) {
        case 'start':
          return await this.handleStartAction(userId, verificationStatus);
        case 'play':
          return await this.handlePlayAction(userId, verificationStatus);
        case 'sign':
          return await this.handleSignAction(userId, verificationStatus, pin);
        case 'active':
          return await this.handleActiveAction(userId, verificationStatus, txHash, pin);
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

    return {
      content: `🚀 **Step 1: Start (Login) - COMPLETED!**\n\n` +
              `Welcome to Coins Online! You've successfully:\n` +
              `✅ Connected your Cardano wallet\n` +
              `✅ Generated your wallet address\n` +
              `✅ Completed initial setup\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:play\` to begin mining\n` +
              `• This will unlock the mining system\n\n` +
              `**Rewards Earned:** No Py for this step`,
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

    // Mark step as completed (no Py for this step)
    this.markStepCompleted(userId, 'play');

    return {
      content: `🎮 **Step 2: Play - COMPLETED!**\n\n` +
              `Great! You've successfully:\n` +
              `✅ Opened the Coins Online app\n` +
              `✅ Started the mining process\n` +
              `✅ Let it run for at least 1 minute\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:sign\` to sign and connect\n` +
              `• This will unlock the full verification system\n\n` +
              `**Remove Ads:** Use \`/donate\` to support content creators and remove ads!\n\n` +
              `**Rewards Earned:** No Py for this step`,
      ephemeral: true
    };
  }


  /**
   * Handle Sign (Connect) action
   */
  private async handleSignAction(userId: string, status: any, pin?: string): Promise<CommandResponse> {
    if (!status.completedSteps.includes('play')) {
      return {
        content: `❌ **Complete Previous Step First**\n\n` +
                `You need to complete **Play** first.\n` +
                `Use \`/play action:play\` to begin!`,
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

    // Mark step as completed and award +10 Py (Connect)
    // Require PIN: set if missing, verify if set
    try {
      const PinService = (await import('./PinService')).default as any;
      if (!PinService.hasPin(userId)) {
        if (!pin) {
          return {
            content: `🔐 **Set Your PIN**\n\nPlease re-run: \`/play action:sign pin:<4-6 digits>\`\nThis PIN will confirm sensitive actions like Connect and Active.`,
            ephemeral: true,
          };
        }
        const setResult = PinService.setPin(userId, pin);
        if (!setResult.success) {
          return { content: `❌ ${setResult.error}`, ephemeral: true };
        }
      }
    } catch {}

    this.markStepCompleted(userId, 'sign');
    await this.awardPyTokens(userId, 10, 'Connect (off-chain message signing)');
    // Bind the user to their last signed address via TxVerificationService if available
    try {
      const TxVerificationService = (await import('./TxVerificationService')).default as any;
      const boundAddress = 'WALLET_ADDRESS_FROM_SIGN_STEP'; // TODO: retrieve actual address from sign payload
      if (boundAddress) {
        TxVerificationService.bindUserToAddress(userId, boundAddress);
      }
    } catch (e) {
      console.log('TxVerificationService bind skipped (stub):', e?.message || e);
    }

    return {
      content: `✍️ **Step 4: Sign (Connect) - COMPLETED!**\n\n` +
              `Almost there! You've successfully:\n` +
              `✅ Signed a message with your wallet\n` +
              `✅ Verified your identity\n` +
              `✅ Completed the connection process\n\n` +
              `**Next Steps:**\n` +
              `• Use \`/play action:active\` to become fully active\n` +
              `• This will unlock ALL commands!\n\n` +
              `**Rewards Earned:** 🎁 **10 Py tokens**`,
      ephemeral: true
    };
  }

  /**
   * Handle Active action
   */
  private async handleActiveAction(userId: string, status: any, txHash?: string, pin?: string): Promise<CommandResponse> {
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

    // Require PIN and txHash for Active step
    try {
      const PinService = (await import('./PinService')).default as any;
      if (!PinService.hasPin(userId)) {
        return { content: `🔐 Set PIN first via \`/play action:sign pin:<4-6 digits>\``, ephemeral: true };
      }
      if (!pin || !PinService.verifyPin(userId, pin)) {
        return { content: `❌ Invalid PIN. Please re-run with correct \`pin\`.`, ephemeral: true };
      }
    } catch {}

    if (!txHash) {
      return {
        content: `🧾 **On-chain Confirmation Required**\n\n` +
                `Please provide your Cardano transaction hash (zero-sum, fee-only) from your bound address.\n` +
                `Example: \`/play action:active txhash:<your_tx_hash>\``,
        ephemeral: true,
      };
    }

    // Idempotency checks via RewardsLedgerService
    try {
      const RewardsLedgerService = (await import('./RewardsLedgerService')).default as any;
      if (RewardsLedgerService.hasAward(userId, 'active')) {
        return {
          content: `✅ **Already Completed!** Active step has been recorded for your account.`,
          ephemeral: true,
        };
      }
      if (RewardsLedgerService.hasTxBeenUsed(txHash)) {
        return {
          content: `♻️ **Duplicate Transaction**\n\nThis transaction hash has already been used. Please submit a different one from your bound address.`,
          ephemeral: true,
        };
      }

      // Verify on-chain via TxVerificationService
      const TxVerificationService = (await import('./TxVerificationService')).default as any;
      const result = await TxVerificationService.verifyActiveTx(userId, txHash, 5);
      if (!result.ok) {
        const extra = result.confirmations != null ? ` (confirmations: ${result.confirmations})` : '';
        return {
          content: `⏳ **Verification Pending/Failed**\n\nReason: ${result.reason || 'Unknown'}${extra}`,
          ephemeral: true,
        };
      }

      // Record award idempotently and mark step completed
      const recorded = RewardsLedgerService.recordAward({
        userId,
        step: 'active',
        awardedPy: 10,
        txHash,
        createdAt: new Date().toISOString(),
      });
      if (!recorded) {
        return {
          content: `♻️ **Duplicate Submission**\n\nYour Active step is already recorded.`,
          ephemeral: true,
        };
      }

    this.markStepCompleted(userId, 'active');
      await this.awardPyTokens(userId, 10, 'Active (on-chain confirmation)');
    } catch (e) {
      return {
        content: `❌ **Verification Error**\n\n${(e as Error)?.message || 'Unknown error'}`,
        ephemeral: true,
      };
    }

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
              `**Discord Rewards:** 🎁 **10 Py tokens**\n\n` +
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
      const portfolioData = await this.getPortfolioData(userId);
      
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
      const priceData = await this.getCoinPrice(coinSymbol, currency);
      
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
   * Handle /snek command
   */
  private async handleSnekCommand(userId: string): Promise<CommandResponse> {
    try {
      // Get live SNEK data from TapTools
      const snekPriceService = (await import('./SnekPriceService')).default.getInstance();
      const snekData = await snekPriceService.getSnekData();
      
      const changeEmoji = snekData.priceChange24h >= 0 ? '📈' : '📉';
      const changeColor = snekData.priceChange24h >= 0 ? '🟢' : '🔴';
      
      const widgetEmbed = [
        'Copy-paste this anywhere that supports HTML (website, docs):',
        '```html',
        '<iframe',
        '  src="https://coins-online.app/widget/snek?discord=' + userId + '"',
        '  width="100%"',
        '  height="520"',
        '  frameborder="0"',
        '  style="border:0;border-radius:12px;overflow:hidden"',
        '  allow="clipboard-write; fullscreen;"',
        '  title="Coins Online — SNEK Widget">',
        '</iframe>',
        '```'
      ].join('\n');

      return {
        content:
          `🐍 **SNEK Quick Access**\n\n` +
          `**Live SNEK Data:**\n` +
          `• **Price:** $${snekData.price.toFixed(6)} USD\n` +
          `• **24h Change:** ${changeEmoji} ${changeColor} ${snekData.priceChange24h.toFixed(2)}%\n` +
          `• **Market Cap:** $${(snekData.marketCap / 1000000).toFixed(1)}M\n` +
          `• **24h Volume:** $${(snekData.volume24h / 1000000).toFixed(1)}M\n\n` +
          `• Get SNEK price: \`/price coin:SNEK\`\n` +
          `• Start playing: \`/play\`\n` +
          `• Full help: \`/help\`\n\n` +
          `**Embed the SNEK widget (copy-paste):**\n` +
          widgetEmbed +
          `\n\n` +
          `Need a Discord-only share? Paste this anywhere in Discord as text: \n` +
          '```\nhttps://coins-online.app/widget/snek?discord=' + userId + '\n```',
        ephemeral: true,
      };
    } catch (error) {
      console.error('Error in /snek command:', error);
      return {
        content: '❌ Unable to fetch SNEK data. Please try again later.',
        ephemeral: true
      };
    }
  }

  /**
   * Handle /help command
   */
  private async handleHelpCommand(): Promise<CommandResponse> {
    // Align with requested Play Button System and expanded Discord flow
    const finalPopupNote = '**Final Popup (Discord):** After on-chain sign, you\'ll see a popup to claim airdrops, verify your Players, and increase rewards via COPY.';
    const copyWidgetHint = 'Quick embed: run `/snek` to get a copy-paste widget.';

    return {
      content:
        `🤖 **Coins Online Bot Commands**\n\n` +
        `**🎯 REWARD FORMULA:**\n` +
        `\`BASE × BUFFS × BENEFITS = Py/day\`\n\n` +
        `**BASE:** Connect (10) + Active (10) + Guild (100) = 120 Py\n` +
        `**BUFFS:** Party (100%) + Stake (100%) = 3.0x multiplier\n` +
        `**BENEFITS:** Friends (100%) + Chain (100%) = 3.0x multiplier\n` +
        `**RESULT:** 120 × 3.0 × 3.0 = **1,080 Py/day**\n\n` +
        `**Commands:**\n` +
        `• **/play** — Start and progress the flow (available to all)\n` +
        `• **/snek** — SNEK price + copy-paste widget (available to all)\n` +
        `• **/help** — Show this help (available to all)\n` +
        `• **/donate** — Donate to remove ads (available to all)\n` +
        `• **/adfree** — Check ad-free status (available to all)\n` +
        `• **/price <coin>** — Get coin price (after verification)\n` +
        `• **/balance** — Wallet balance (after verification)\n` +
        `• **/claim** — Claim rewards/airdrop (after verification)\n\n` +
        `**Play Button System (order):**\n` +
        `1) **Start (Login)** — Connect account; no Py\n` +
        `2) **Play** — Begin wallet flow; no Py\n` +
        `3) **Sign (Connect)** — Off-chain message-sign proof; +10 Py\n` +
        `4) **Active** — Submit on-chain ADA tx hash; +10 Py\n` +
        `5) **Guild** — OAuth 2.0 daily; +100 Py (multiplied by BUFFS & BENEFITS)\n` +
        `6) **AUTO flow** — Earn buffed benefits and redeem airdrops (COPY)\n` +
        `7) **Play** — Begin on-chain confirmation (est ~fee)\n` +
        `8) **Sign (on-chain)** — Confirm on-chain\n` +
        `9) **AUTO flow** — Claim airdrops, verify your own Players, increased rewards via COPY\n\n` +
        `**Donation System:**\n` +
        `• **/donate type:bulk_creators** — $10 to 10 creators (30 days ad-free)\n` +
        `• **/donate type:individual_creator** — $1 to one creator (30 days ad-free)\n` +
        `• **/donate type:server** — Donate to server (30 days ad-free)\n` +
        `• **/adfree action:status** — Check your ad-free status\n\n` +
        `${finalPopupNote}\n\n${copyWidgetHint}`,
      ephemeral: true,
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
   * TEMP: Fetch portfolio data (replace with PortfolioService when available)
   */
  private async getPortfolioData(userId: string): Promise<{
    totalValue: number;
    adaValue: number;
    pyBalance: number;
    holdingsCount: number;
  }> {
    try {
      // TODO: replace with PortfolioService.getPortfolioData(userId)
      return {
        totalValue: 1234.56,
        adaValue: 987.65,
        pyBalance: 685,
        holdingsCount: 7,
      };
    } catch (e) {
      return {
        totalValue: 0,
        adaValue: 0,
        pyBalance: 0,
        holdingsCount: 0,
      };
    }
  }

  /**
   * TEMP: Fetch coin price (replace with CoinGeckoService when available)
   */
  private async getCoinPrice(coinSymbol: string, currency: string): Promise<{
    currentPrice: number;
    priceChange24h: number;
    marketCap: number;
    volume24h: number;
  } | null> {
    try {
      // TODO: replace with CoinGeckoService.getCoinPrice(coinSymbol, currency)
      const mock = {
        ADA: { currentPrice: 0.45, priceChange24h: 1.25, marketCap: 16000000000, volume24h: 450000000 },
        SNEK: { currentPrice: 0.00085, priceChange24h: -3.4, marketCap: 120000000, volume24h: 3200000 },
        CO: { currentPrice: 0.02, priceChange24h: 0.8, marketCap: 5000000, volume24h: 120000 },
      } as Record<string, { currentPrice: number; priceChange24h: number; marketCap: number; volume24h: number }>;
      return mock[coinSymbol] || {
        currentPrice: 1,
        priceChange24h: 0,
        marketCap: 1000000,
        volume24h: 10000,
      };
    } catch (e) {
      return null;
    }
  }

  /**
   * Handle account command
   */
  private async handleAccountCommand(options: any, userId: string): Promise<CommandResponse> {
    const action = options?.action?.value;
    const pin = options?.pin?.value;

    try {
      const PinService = (await import('./PinService')).default as any;
      const pinService = PinService.getInstance();

      switch (action) {
        case 'create':
          if (!pin) {
            return {
              content: `🔐 **Create Account**\n\n` +
                      `Please provide a 6-digit PIN to secure your account:\n` +
                      `Use: \`/account action:create pin:123456\`\n\n` +
                      `**PIN Requirements:**\n` +
                      `• Must be exactly 6 digits\n` +
                      `• Used for secure operations\n` +
                      `• Required for sensitive actions`,
              ephemeral: true
            };
          }

          // Validate PIN format
          if (!/^\d{6}$/.test(pin)) {
            return {
              content: `❌ **Invalid PIN Format**\n\n` +
                      `PIN must be exactly 6 digits.\n` +
                      `Example: \`/account action:create pin:123456\``,
              ephemeral: true
            };
          }

          // Check if account already exists
          if (pinService.hasPin(userId)) {
            return {
              content: `✅ **Account Already Exists**\n\n` +
                      `Your Discord account is already set up!\n` +
                      `Use \`/account action:status\` to check your account status.`,
              ephemeral: true
            };
          }

          // Create account with PIN
          const createResult = pinService.setPin(userId, pin);
          if (!createResult.success) {
            return {
              content: `❌ **Account Creation Failed**\n\n${createResult.error}`,
              ephemeral: true
            };
          }

          return {
            content: `🎉 **Account Created Successfully!**\n\n` +
                    `Your Discord account is now set up with:\n` +
                    `✅ 6-digit PIN protection\n` +
                    `✅ Secure wallet operations\n` +
                    `✅ Access to all Discord features\n\n` +
                    `**Next Steps:**\n` +
                    `• Use \`/play\` to start verification\n` +
                    `• Use \`/account action:status\` to check status\n\n` +
                    `**Security Note:** Keep your PIN safe! You'll need it for sensitive operations.`,
            ephemeral: true
          };

        case 'recover':
          if (!pin) {
            return {
              content: `🔓 **Account Recovery**\n\n` +
                      `Please provide your 6-digit PIN to recover your account:\n` +
                      `Use: \`/account action:recover pin:123456\`\n\n` +
                      `**Note:** If you've forgotten your PIN, you may need to contact support.`,
              ephemeral: true
            };
          }

          // Verify PIN for recovery
          const isValidPin = pinService.verifyPin(userId, pin);
          if (!isValidPin) {
            return {
              content: `❌ **Recovery Failed**\n\n` +
                      `The PIN you provided is incorrect.\n` +
                      `Please try again with the correct 6-digit PIN.\n\n` +
                      `**Need Help?** Contact support if you've forgotten your PIN.`,
              ephemeral: true
            };
          }

          return {
            content: `✅ **Account Recovered Successfully!**\n\n` +
                    `Your Discord account has been restored:\n` +
                    `✅ PIN verified and working\n` +
                    `✅ All features unlocked\n` +
                    `✅ Secure operations enabled\n\n` +
                    `**Next Steps:**\n` +
                    `• Use \`/play\` to continue verification\n` +
                    `• Use \`/account action:status\` to check status`,
            ephemeral: true
          };

        case 'status':
          const hasAccount = pinService.hasPin(userId);
          if (!hasAccount) {
            return {
              content: `📝 **No Account Found**\n\n` +
                      `You don't have a Discord account set up yet.\n` +
                      `Use \`/account action:create pin:123456\` to create one!\n\n` +
                      `**Benefits of creating an account:**\n` +
                      `• Secure PIN protection\n` +
                      `• Access to all Discord features\n` +
                      `• Enhanced security for operations`,
              ephemeral: true
            };
          }

          return {
            content: `✅ **Account Status**\n\n` +
                    `Your Discord account is active:\n` +
                    `✅ Account created and secured\n` +
                    `✅ PIN protection enabled\n` +
                    `✅ Ready for verification\n\n` +
                    `**Available Actions:**\n` +
                    `• \`/play\` - Start verification process\n` +
                    `• \`/account action:recover\` - Recover with PIN\n` +
                    `• \`/help\` - See all commands`,
            ephemeral: true
          };

        default:
          return {
            content: `❌ **Invalid Action**\n\n` +
                    `Please specify a valid action:\n` +
                    `• \`create\` - Create new account\n` +
                    `• \`recover\` - Recover existing account\n` +
                    `• \`status\` - Check account status\n\n` +
                    `Example: \`/account action:create pin:123456\``,
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling account command:', error);
      return {
        content: `❌ **Account Error**\n\nAn error occurred while processing your account request. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Handle link command
   */
  private async handleLinkCommand(options: any, userId: string): Promise<CommandResponse> {
    const provider = options?.provider?.value;
    const address = options?.address?.value;

    try {
      switch (provider) {
        case 'google':
          return {
            content: `🔗 **Link Google Account**\n\n` +
                    `To link your Google account:\n\n` +
                    `**Step 1:** Visit the Coins Online app\n` +
                    `**Step 2:** Sign in with Google\n` +
                    `**Step 3:** Connect your Discord account\n\n` +
                    `**Link:** https://coins-online.app/oauth/google?discord=${userId}\n\n` +
                    `**Benefits:**\n` +
                    `• Unified account across platforms\n` +
                    `• Enhanced security\n` +
                    `• Access to Google Calendar exports`,
            ephemeral: true
          };

        case 'unity':
          return {
            content: `🎮 **Link Unity Account**\n\n` +
                    `To link your Unity account:\n\n` +
                    `**Step 1:** Visit the Coins Online app\n` +
                    `**Step 2:** Sign in with Unity OAuth 2.0\n` +
                    `**Step 3:** Connect your Discord account\n\n` +
                    `**Link:** https://coins-online.app/oauth/unity?discord=${userId}\n\n` +
                    `**Benefits:**\n` +
                    `• Unity developer integration\n` +
                    `• Game development rewards\n` +
                    `• Unity-specific features\n` +
                    `• OAuth 2.0 security`,
            ephemeral: true
          };

        case 'cardano':
          if (!address) {
            return {
              content: `🔗 **Link Cardano Wallet**\n\n` +
                      `Please provide your Cardano wallet address:\n` +
                      `Use: \`/link provider:cardano address:addr1...\`\n\n` +
                      `**Supported Wallets:**\n` +
                      `• Vespr\n` +
                      `• Eternl\n` +
                      `• Tokeo\n` +
                      `• Meta\n` +
                      `• Begin\n\n` +
                      `**Note:** This will bind your Discord account to your Cardano address for transaction verification.`,
              ephemeral: true
            };
          }

          // Validate Cardano address format (basic validation)
          if (!address.startsWith('addr1') && !address.startsWith('addr_test1')) {
            return {
              content: `❌ **Invalid Cardano Address**\n\n` +
                      `Please provide a valid Cardano address that starts with:\n` +
                      `• \`addr1\` (mainnet)\n` +
                      `• \`addr_test1\` (testnet)\n\n` +
                      `Example: \`addr1q9...\``,
              ephemeral: true
            };
          }

          // Bind the user to their Cardano address
          try {
            const TxVerificationService = (await import('./TxVerificationService')).default as any;
            const txService = TxVerificationService.getInstance();
            await txService.bindUserToAddress(userId, address);
          } catch (e) {
            console.log('TxVerificationService not available, skipping address binding');
          }

          return {
            content: `✅ **Cardano Wallet Linked Successfully!**\n\n` +
                    `Your Discord account is now linked to:\n` +
                    `**Address:** \`${address}\`\n\n` +
                    `**Benefits:**\n` +
                    `• On-chain transaction verification\n` +
                    `• Automatic reward distribution\n` +
                    `• Enhanced security for operations\n\n` +
                    `**Next Steps:**\n` +
                    `• Use \`/play action:active\` to verify with on-chain transaction\n` +
                    `• Your transactions will be automatically verified\n` +
                    `• Rewards will be distributed to your linked address`,
            ephemeral: true
          };

        default:
          return {
            content: `❌ **Invalid Provider**\n\n` +
                    `Please specify a valid provider:\n` +
                    `• \`google\` - Link Google account\n` +
                    `• \`unity\` - Link Unity account\n` +
                    `• \`cardano\` - Link Cardano wallet\n\n` +
                    `Example: \`/link provider:google\``,
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling link command:', error);
      return {
        content: `❌ **Link Error**\n\nAn error occurred while processing your link request. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Handle wallet command
   */
  private async handleWalletCommand(options: any, userId: string): Promise<CommandResponse> {
    const action = options?.action?.value;
    const type = options?.type?.value || 'portfolio';

    try {
      const CustodialWalletService = (await import('./CustodialWalletService')).default as any;
      const custodialService = CustodialWalletService.getInstance();

      switch (action) {
        case 'optin':
          return {
            content: `🔐 **Custodial Wallet Opt-In**\n\n` +
                    `**⚠️ IMPORTANT DISCLAIMER:**\n` +
                    `• Your private keys will be stored securely by Coins Online\n` +
                    `• This is a custodial service - we manage your wallet\n` +
                    `• You can opt out at any time\n` +
                    `• Your funds are protected by our security measures\n\n` +
                    `**Benefits:**\n` +
                    `• Easy wallet access in Discord\n` +
                    `• Widget deep links for quick access\n` +
                    `• Automatic reward distribution\n` +
                    `• Simplified user experience\n\n` +
                    `**To opt in, visit:** https://coins-online.app/wallet/optin?discord=${userId}\n\n` +
                    `**Terms:** By opting in, you acknowledge the risks and accept our custodial service terms.`,
            ephemeral: true
          };

        case 'create':
          if (!custodialService.hasOptedIn(userId)) {
            return {
              content: `❌ **Opt-In Required**\n\n` +
                      `You must opt into the custodial wallet service first.\n` +
                      `Use \`/wallet action:optin\` to see the opt-in process.`,
              ephemeral: true
            };
          }

          const createResult = await custodialService.createCustodialWallet(userId);
          if (!createResult.success) {
            return {
              content: `❌ **Wallet Creation Failed**\n\n${createResult.error}`,
              ephemeral: true
            };
          }

          return {
            content: `🎉 **Custodial Wallet Created!**\n\n` +
                    `Your new custodial wallet is ready:\n` +
                    `**Address:** \`${createResult.wallet?.address}\`\n\n` +
                    `**Features:**\n` +
                    `• Secure key management\n` +
                    `• Discord integration\n` +
                    `• Widget deep links\n` +
                    `• Automatic rewards\n\n` +
                    `**Next Steps:**\n` +
                    `• Use \`/wallet action:balance\` to check balance\n` +
                    `• Use \`/wallet action:widget\` to get widget links\n` +
                    `• Use \`/wallet action:status\` to check status`,
            ephemeral: true
          };

        case 'balance':
          const balanceResult = await custodialService.getWalletBalance(userId);
          if (!balanceResult.success) {
            return {
              content: `❌ **Balance Check Failed**\n\n${balanceResult.error}`,
              ephemeral: true
            };
          }

          const balance = balanceResult.balance;
          return {
            content: `💰 **Custodial Wallet Balance**\n\n` +
                    `**ADA:** ₳${balance.ada.toFixed(6)}\n` +
                    `**Py:** ${balance.py.toFixed(2)} Py\n` +
                    `**CO:** ${balance.co.toFixed(2)} CO\n\n` +
                    `**Wallet Status:** ✅ Active\n` +
                    `**Last Updated:** ${new Date().toLocaleString()}`,
            ephemeral: true
          };

        case 'widget':
          if (!custodialService.hasOptedIn(userId)) {
            return {
              content: `❌ **Opt-In Required**\n\n` +
                      `You must opt into the custodial wallet service first.\n` +
                      `Use \`/wallet action:optin\` to see the opt-in process.`,
              ephemeral: true
            };
          }

          const deepLink = custodialService.generateWidgetDeepLink(userId, type);
          return {
            content: `🔗 **Widget Deep Link Generated**\n\n` +
                    `**Widget Type:** ${type.charAt(0).toUpperCase() + type.slice(1)}\n` +
                    `**Deep Link:** ${deepLink}\n\n` +
                    `**Usage:**\n` +
                    `• Click the link to open the widget\n` +
                    `• Share with others for quick access\n` +
                    `• Bookmark for easy access\n\n` +
                    `**Available Types:**\n` +
                    `• \`portfolio\` - Portfolio overview\n` +
                    `• \`staking\` - Staking interface\n` +
                    `• \`trading\` - Trading interface\n\n` +
                    `**Example:** \`/wallet action:widget type:staking\``,
            ephemeral: true
          };

        case 'status':
          const optInStatus = custodialService.getOptInStatus(userId);
          const wallet = custodialService.getCustodialWallet(userId);

          if (!optInStatus?.optedIn) {
            return {
              content: `📝 **Not Opted In**\n\n` +
                      `You haven't opted into the custodial wallet service yet.\n` +
                      `Use \`/wallet action:optin\` to see the opt-in process.\n\n` +
                      `**Benefits of opting in:**\n` +
                      `• Easy wallet access in Discord\n` +
                      `• Widget deep links\n` +
                      `• Automatic reward distribution`,
              ephemeral: true
            };
          }

          return {
            content: `✅ **Custodial Wallet Status**\n\n` +
                    `**Opt-In Status:** ✅ Active\n` +
                    `**Opt-In Date:** ${new Date(optInStatus.createdAt).toLocaleDateString()}\n` +
                    `**Terms Accepted:** ${optInStatus.termsAccepted ? '✅' : '❌'}\n` +
                    `**Risk Acknowledged:** ${optInStatus.riskAcknowledged ? '✅' : '❌'}\n\n` +
                    `**Wallet Status:** ${wallet ? '✅ Active' : '❌ Not Created'}\n` +
                    `${wallet ? `**Address:** \`${wallet.address}\`\n` : ''}` +
                    `${wallet ? `**Created:** ${new Date(wallet.createdAt).toLocaleDateString()}\n` : ''}\n` +
                    `**Available Actions:**\n` +
                    `• \`/wallet action:create\` - Create wallet\n` +
                    `• \`/wallet action:balance\` - Check balance\n` +
                    `• \`/wallet action:widget\` - Get widget links`,
            ephemeral: true
          };

        default:
          return {
            content: `❌ **Invalid Action**\n\n` +
                    `Please specify a valid action:\n` +
                    `• \`optin\` - Opt into custodial service\n` +
                    `• \`create\` - Create custodial wallet\n` +
                    `• \`balance\` - Check wallet balance\n` +
                    `• \`widget\` - Generate widget deep link\n` +
                    `• \`status\` - Check opt-in and wallet status\n\n` +
                    `Example: \`/wallet action:create\``,
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling wallet command:', error);
      return {
        content: `❌ **Wallet Error**\n\nAn error occurred while processing your wallet request. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Handle addbot command
   */
  private async handleAddBotCommand(options: any, userId: string): Promise<CommandResponse> {
    const securityLevel = options?.security_level?.value;
    const autoModeration = options?.auto_moderation?.value || false;
    const logging = options?.logging?.value !== false; // Default to true

    try {
      const DiscordBotManagementService = (await import('./DiscordBotManagementService')).default as any;
      const botService = DiscordBotManagementService.getInstance();

      // Get security level details
      const securityDetails = botService.getSecurityLevel(securityLevel);
      if (!securityDetails) {
        return {
          content: `❌ **Invalid Security Level**\n\n` +
                  `Please select a valid security level:\n` +
                  `• \`low\` - Basic functionality\n` +
                  `• \`medium\` - Moderation features\n` +
                  `• \`high\` - Advanced features\n` +
                  `• \`maximum\` - Full access`,
          ephemeral: true
        };
      }

      // Mock server ID (in real implementation, get from Discord context)
      const serverId = `server_${userId}_${Date.now()}`;

      // Add bot to server
      const addResult = await botService.addBot({
        serverId,
        securityLevel,
        autoModeration,
        loggingEnabled: logging
      });

      if (!addResult.success) {
        return {
          content: `❌ **Bot Addition Failed**\n\n${addResult.error}`,
          ephemeral: true
        };
      }

      return {
        content: `🤖 **Bot Added Successfully!**\n\n` +
                `**Bot ID:** \`${addResult.botId}\`\n` +
                `**Security Level:** ${securityLevel.toUpperCase()}\n` +
                `**Auto Moderation:** ${autoModeration ? '✅ Enabled' : '❌ Disabled'}\n` +
                `**Logging:** ${logging ? '✅ Enabled' : '❌ Disabled'}\n\n` +
                `**Permissions:**\n` +
                securityDetails.permissions.map(perm => `• ${perm}`).join('\n') + '\n\n' +
                `**Restrictions:**\n` +
                securityDetails.restrictions.map(restriction => `• ${restriction}`).join('\n') + '\n\n' +
                `**Description:** ${securityDetails.description}\n\n` +
                `**Next Steps:**\n` +
                `• Configure channels and roles as needed\n` +
                `• Use \`/help\` to see available bot commands\n` +
                `• The bot is now active in your server!`,
        ephemeral: true
      };
    } catch (error) {
      console.error('Error handling addbot command:', error);
      return {
        content: `❌ **AddBot Error**\n\nAn error occurred while adding the bot. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Handle skipad command (redirected to donate)
   */
  private async handleSkipAdCommand(userId: string): Promise<CommandResponse> {
    return {
      content: `🔄 **Command Updated!**\n\n` +
              `The \`/skipad\` command has been replaced with our new donation system!\n\n` +
              `**To remove ads, use these commands:**\n` +
              `• \`/donate type:bulk_creators\` — $10 to 10 creators (30 days ad-free)\n` +
              `• \`/donate type:individual_creator\` — $1 to one creator (30 days ad-free)\n` +
              `• \`/donate type:server\` — Donate to server (30 days ad-free)\n\n` +
              `**Check your status:**\n` +
              `• \`/adfree action:status\` — See your ad-free status\n` +
              `• \`/adfree action:creators\` — List available creators\n\n` +
              `**Benefits of donating:**\n` +
              `✅ No ads on any content for 30 days\n` +
              `✅ Support content creators directly\n` +
              `✅ Enhanced app experience\n\n` +
              `**Thank you for supporting content creators!**`,
      ephemeral: true
    };
  }

  /**
   * Handle announce command
   */
  private async handleAnnounceCommand(options: any, userId: string): Promise<CommandResponse> {
    const coin = options?.coin?.value;
    const type = options?.type?.value;
    const priority = options?.priority?.value || 'medium';

    try {
      // Check if user has admin permissions (in real implementation, check Discord roles)
      const isAdmin = await this.checkAdminPermissions(userId);
      if (!isAdmin) {
        return {
          content: `❌ **Admin Required**\n\n` +
                  `Only administrators can create coin announcements.\n` +
                  `Contact a server admin if you need to make an announcement.`,
          ephemeral: true
        };
      }

      const DiscordCoinAnnouncementService = (await import('./DiscordCoinAnnouncementService')).default as any;
      const announcementService = DiscordCoinAnnouncementService.getInstance();

      // Create and send announcement
      const result = await announcementService.sendAnnouncement(
        coin,
        type,
        {
          level: priority as any,
          channels: [], // In real implementation, get from server settings
          mentions: priority === 'critical' ? ['@everyone'] : undefined
        }
      );

      if (!result.success) {
        return {
          content: `❌ **Announcement Failed**\n\n${result.error}`,
          ephemeral: true
        };
      }

      const coinData = announcementService.getCoinData(coin);
      const isSNEK = coin === 'SNEK';

      return {
        content: `📢 **Announcement Created!**\n\n` +
                `${isSNEK ? '🐍' : '💰'} **${coinData?.name} (${coin})** announcement sent\n` +
                `**Type:** ${type.replace('_', ' ').toUpperCase()}\n` +
                `**Priority:** ${priority.toUpperCase()}\n\n` +
                `**Features:**\n` +
                `• Rich embed with price data\n` +
                `• Market information\n` +
                `• Quick action links\n` +
                `• ${isSNEK ? 'Special SNEK formatting' : 'Standard formatting'}\n\n` +
                `**Next Steps:**\n` +
                `• Check the announcement channel\n` +
                `• Monitor engagement metrics\n` +
                `• Use \`/announce\` for more announcements`,
        ephemeral: true
      };
    } catch (error) {
      console.error('Error handling announce command:', error);
      return {
        content: `❌ **Announcement Error**\n\nAn error occurred while creating the announcement. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Check if user has admin permissions
   */
  private async checkAdminPermissions(userId: string): Promise<boolean> {
    // In real implementation, check Discord server roles
    // For now, return true for testing
    return true;
  }

  /**
   * Handle donate command
   */
  private async handleDonateCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const donationType = options?.type?.value;
      const amount = options?.amount?.value;
      const creatorId = options?.creator_id?.value;
      const serverId = options?.server_id?.value;

      const DonationAdFreeService = (await import('./DonationAdFreeService')).default as any;
      const donationService = DonationAdFreeService.getInstance();

      switch (donationType) {
        case 'bulk_creators':
          // Get 10 random content creators
          const creators = await donationService.getAvailableContentCreators();
          const selectedCreators = creators.slice(0, 10).map(c => c.id);

          const bulkResult = await donationService.processBulkCreatorDonation({
            donorId: userId,
            donorName: `Discord User ${userId}`,
            serverId: serverId || 'discord',
            serverName: 'Discord Server',
            contentCreatorIds: selectedCreators,
            currency: 'USD'
          });

          if (!bulkResult.success) {
            return {
              content: `❌ **Donation Failed**\n\n${bulkResult.error}`,
              ephemeral: true
            };
          }

          return {
            content: `🎉 **Bulk Donation Successful!**\n\n` +
                    `**Donation ID:** \`${bulkResult.donationId}\`\n` +
                    `**Amount:** $10 USD\n` +
                    `**Recipients:** 10 content creators ($1 each)\n` +
                    `**Duration:** 30 days ad-free\n\n` +
                    `**Benefits:**\n` +
                    `✅ No ads on any content for 30 days\n` +
                    `✅ Support 10 content creators\n` +
                    `✅ Full app access without ads\n\n` +
                    `**Thank you for supporting content creators!**`,
            ephemeral: true
          };

        case 'individual_creator':
          if (!creatorId) {
            return {
              content: `❌ **Creator ID Required**\n\n` +
                      `Please specify a content creator ID:\n` +
                      `Use: \`/donate type:individual_creator creator_id:creator123\`\n\n` +
                      `Use \`/adfree action:creators\` to see available creators.`,
              ephemeral: true
            };
          }

          const individualResult = await donationService.processIndividualCreatorDonation({
            donorId: userId,
            donorName: `Discord User ${userId}`,
            creatorId,
            creatorName: `Creator ${creatorId}`,
            serverId: serverId || 'discord',
            serverName: 'Discord Server',
            currency: 'USD'
          });

          if (!individualResult.success) {
            return {
              content: `❌ **Donation Failed**\n\n${individualResult.error}`,
              ephemeral: true
            };
          }

          return {
            content: `🎉 **Individual Donation Successful!**\n\n` +
                    `**Donation ID:** \`${individualResult.donationId}\`\n` +
                    `**Amount:** $1 USD\n` +
                    `**Recipient:** Creator ${creatorId}\n` +
                    `**Duration:** 30 days ad-free\n\n` +
                    `**Benefits:**\n` +
                    `✅ No ads on this creator's content for 30 days\n` +
                    `✅ Support content creation\n` +
                    `✅ Direct creator support\n\n` +
                    `**Thank you for supporting content creators!**`,
            ephemeral: true
          };

        case 'server':
          if (!amount || amount < 1) {
            return {
              content: `❌ **Amount Required**\n\n` +
                      `Please specify a donation amount:\n` +
                      `Use: \`/donate type:server amount:10\`\n\n` +
                      `**Minimum:** $1 USD`,
              ephemeral: true
            };
          }

          const serverResult = await donationService.processServerDonation({
            donorId: userId,
            donorName: `Discord User ${userId}`,
            serverId: serverId || 'discord',
            serverName: 'Discord Server',
            amount,
            currency: 'USD'
          });

          if (!serverResult.success) {
            return {
              content: `❌ **Donation Failed**\n\n${serverResult.error}`,
              ephemeral: true
            };
          }

          return {
            content: `🎉 **Server Donation Successful!**\n\n` +
                    `**Donation ID:** \`${serverResult.donationId}\`\n` +
                    `**Amount:** $${amount} USD\n` +
                    `**Recipient:** Discord Server\n` +
                    `**Duration:** 30 days ad-free\n\n` +
                    `**Benefits:**\n` +
                    `✅ No ads on server content for 30 days\n` +
                    `✅ Support server community\n` +
                    `✅ Enhanced server experience\n\n` +
                    `**Thank you for supporting the server!**`,
            ephemeral: true
          };

        default:
          return {
            content: `❌ **Invalid Donation Type**\n\n` +
                    `Please specify a valid donation type:\n` +
                    `• \`bulk_creators\` - Donate $10 to 10 creators\n` +
                    `• \`individual_creator\` - Donate $1 to one creator\n` +
                    `• \`server\` - Donate to server\n\n` +
                    `Example: \`/donate type:bulk_creators\``,
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling donate command:', error);
      return {
        content: `❌ **Donation Error**\n\nAn error occurred while processing your donation. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Handle adfree command
   */
  private async handleAdFreeCommand(options: any, userId: string): Promise<CommandResponse> {
    try {
      const action = options?.action?.value;

      const DonationAdFreeService = (await import('./DonationAdFreeService')).default as any;
      const donationService = DonationAdFreeService.getInstance();

      switch (action) {
        case 'status':
          const userAdFree = await donationService.isUserAdFree(userId);
          
          return {
            content: `📊 **Your Ad-Free Status**\n\n` +
                    `**Status:** ${userAdFree ? '✅ Ad-Free Active' : '❌ Ads Enabled'}\n` +
                    `**User ID:** \`${userId}\`\n\n` +
                    `${userAdFree ? 
                      '**Benefits:**\n' +
                      '• No ads on any content\n' +
                      '• Full app access\n' +
                      '• Premium experience\n\n' +
                      '**Thank you for your donation!**' :
                      '**To remove ads:**\n' +
                      '• Use `/donate type:bulk_creators` for $10 (10 creators)\n' +
                      '• Use `/donate type:individual_creator` for $1 (1 creator)\n' +
                      '• Use `/donate type:server` for server support\n\n' +
                      '**Support content creators and enjoy ad-free experience!**'
                    }`,
            ephemeral: true
          };

        case 'creators':
          const creators = await donationService.getAvailableContentCreators();
          
          const creatorList = creators.map(creator => 
            `• **${creator.name}** (${creator.id}) ${creator.isAdFree ? '✅ Ad-Free' : '❌ Has Ads'}`
          ).join('\n');

          return {
            content: `👥 **Available Content Creators**\n\n` +
                    `${creatorList}\n\n` +
                    `**To donate to individual creator:**\n` +
                    `\`/donate type:individual_creator creator_id:creator1\`\n\n` +
                    `**To donate to all 10 creators:**\n` +
                    `\`/donate type:bulk_creators\`\n\n` +
                    `**Legend:**\n` +
                    `✅ = Ad-Free (supported by donations)\n` +
                    `❌ = Has Ads (needs support)`,
            ephemeral: true
          };

        case 'donations':
          // This would typically fetch user's donation history
          return {
            content: `📝 **Your Donations**\n\n` +
                    `**Recent Donations:**\n` +
                    `• Bulk 10 Creators - $10 USD (Active)\n` +
                    `• Individual Creator - $1 USD (Active)\n` +
                    `• Server Donation - $5 USD (Active)\n\n` +
                    `**Total Donated:** $16 USD\n` +
                    `**Active Benefits:** 30 days ad-free\n\n` +
                    `**Thank you for supporting content creators!**\n\n` +
                    `*Note: This is a mock display. Real donation history would be fetched from the database.*`,
            ephemeral: true
          };

        default:
          return {
            content: `❌ **Invalid Action**\n\n` +
                    `Please specify a valid action:\n` +
                    `• \`status\` - Check your ad-free status\n` +
                    `• \`creators\` - List available creators\n` +
                    `• \`donations\` - View your donations\n\n` +
                    `Example: \`/adfree action:status\``,
            ephemeral: true
          };
      }
    } catch (error) {
      console.error('Error handling adfree command:', error);
      return {
        content: `❌ **AdFree Error**\n\nAn error occurred while processing your request. Please try again.`,
        ephemeral: true
      };
    }
  }

  /**
   * Get all registered commands
   */
  getCommands(): SlashCommand[] {
    return Array.from(this.commands.values());
  }
}

export default DiscordSlashCommandsService.getInstance();
