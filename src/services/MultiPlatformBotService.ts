import BotPricingService from './BotPricingService';
import ClaudeAIService from './ClaudeAIService';
import GitHubBotService from './GitHubBotService';

export interface PlatformConfig {
  platform: 'discord' | 'meta' | 'slack' | 'github';
  botToken: string;
  webhookUrl?: string;
  apiKey?: string;
  serverId: string;
  serverName: string;
  ownerId: string;
  // GitHub-specific fields
  appId?: string;
  privateKey?: string;
  webhookSecret?: string;
  installationId?: string;
  repositoryId?: string;
  repositoryName?: string;
  ownerName?: string;
}

export interface PlatformLimitations {
  discord: {
    maxMessageLength: 2000;
    supportsEmbeds: true;
    supportsReactions: true;
    supportsSlashCommands: true;
    supportsButtons: true;
    supportsModals: true;
    apiRateLimit: 50; // per second
  };
  slack: {
    maxMessageLength: 4000;
    supportsEmbeds: false;
    supportsReactions: true;
    supportsSlashCommands: true;
    supportsButtons: true;
    supportsModals: true;
    apiRateLimit: 1; // per second
  };
  meta: {
    maxMessageLength: 4096;
    supportsEmbeds: false;
    supportsReactions: false;
    supportsSlashCommands: false;
    supportsButtons: true;
    supportsModals: false;
    apiRateLimit: 80; // per minute
    platforms: ['facebook', 'whatsapp', 'instagram', 'messenger'];
  };
  github: {
    maxMessageLength: 65536;
    supportsEmbeds: true;
    supportsReactions: true;
    supportsSlashCommands: true;
    supportsButtons: false;
    supportsModals: false;
    apiRateLimit: 5000; // per hour
    features: ['issues', 'prs', 'labels', 'milestones', 'reviews', 'webhooks'];
  };
}

export interface BotResponse {
  success: boolean;
  message?: string;
  error?: string;
  platform: string;
  timestamp: string;
}

class MultiPlatformBotService {
  private static instance: MultiPlatformBotService;
  private pricingService: BotPricingService;
  private aiService: ClaudeAIService;
  private githubService: GitHubBotService;
  private platformConfigs: Map<string, PlatformConfig> = new Map();
  private readonly PLATFORM_LIMITATIONS: PlatformLimitations = {
    discord: {
      maxMessageLength: 2000,
      supportsEmbeds: true,
      supportsReactions: true,
      supportsSlashCommands: true,
      supportsButtons: true,
      supportsModals: true,
      apiRateLimit: 50
    },
    slack: {
      maxMessageLength: 4000,
      supportsEmbeds: false,
      supportsReactions: true,
      supportsSlashCommands: true,
      supportsButtons: true,
      supportsModals: true,
      apiRateLimit: 1
    },
    meta: {
      maxMessageLength: 4096,
      supportsEmbeds: false,
      supportsReactions: false,
      supportsSlashCommands: false,
      supportsButtons: true,
      supportsModals: false,
      apiRateLimit: 80,
      platforms: ['facebook', 'whatsapp', 'instagram', 'messenger']
    },
    github: {
      maxMessageLength: 65536,
      supportsEmbeds: true,
      supportsReactions: true,
      supportsSlashCommands: true,
      supportsButtons: false,
      supportsModals: false,
      apiRateLimit: 5000,
      features: ['issues', 'prs', 'labels', 'milestones', 'reviews', 'webhooks']
    }
  };

  private constructor() {
    this.pricingService = BotPricingService.getInstance();
    this.aiService = ClaudeAIService.getInstance();
    this.githubService = GitHubBotService.getInstance();
  }

  public static getInstance(): MultiPlatformBotService {
    if (!MultiPlatformBotService.instance) {
      MultiPlatformBotService.instance = new MultiPlatformBotService();
    }
    return MultiPlatformBotService.instance;
  }

  /**
   * Register a bot for a specific platform
   */
  public async registerBot(config: PlatformConfig): Promise<BotResponse> {
    try {
      // Validate platform-specific requirements
      const validation = this.validatePlatformConfig(config);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          platform: config.platform,
          timestamp: new Date().toISOString()
        };
      }

      // Handle GitHub-specific registration
      if (config.platform === 'github') {
        const githubConfig = {
          appId: config.appId,
          privateKey: config.privateKey,
          webhookSecret: config.webhookSecret,
          installationId: config.installationId,
          repositoryId: config.repositoryId!,
          repositoryName: config.repositoryName!,
          ownerId: config.ownerId,
          ownerName: config.ownerName!
        };

        const githubResult = await this.githubService.registerBot(githubConfig);
        if (!githubResult.success) {
          return {
            success: false,
            error: githubResult.error,
            platform: config.platform,
            timestamp: new Date().toISOString()
          };
        }
      }

      // Store platform configuration
      this.platformConfigs.set(`${config.platform}_${config.serverId}`, config);

      // Create subscription (free tier by default)
      const subscription = await this.pricingService.getServerSubscription(config.serverId);
      
      if (!subscription) {
        return {
          success: false,
          error: 'Failed to create server subscription',
          platform: config.platform,
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        message: `Bot registered successfully for ${config.platform}`,
        platform: config.platform,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        platform: config.platform,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Process message from any platform
   */
  public async processMessage(params: {
    platform: 'discord' | 'meta' | 'slack' | 'github';
    serverId: string;
    userId: string;
    message: string;
    channelId?: string;
    threadId?: string;
  }): Promise<BotResponse> {
    try {
      // Check rate limits
      const rateLimit = await this.pricingService.checkRateLimit(params.serverId, params.userId);
      if (!rateLimit.allowed) {
        return {
          success: false,
          error: 'Rate limit exceeded. Please wait before sending another message.',
          platform: params.platform,
          timestamp: new Date().toISOString()
        };
      }

      // Get platform limitations
      const limitations = this.PLATFORM_LIMITATIONS[params.platform];
      
      // Truncate message if too long
      const truncatedMessage = params.message.length > limitations.maxMessageLength 
        ? params.message.substring(0, limitations.maxMessageLength - 3) + '...'
        : params.message;

      // Process with AI
      const aiResponse = await this.aiService.processQuery({
        message: truncatedMessage,
        userId: params.userId,
        serverId: params.serverId,
        commandType: params.platform
      });

      if (!aiResponse) {
        return {
          success: false,
          error: 'Failed to process message',
          platform: params.platform,
          timestamp: new Date().toISOString()
        };
      }

      // Format response for platform
      const formattedResponse = this.formatResponseForPlatform(aiResponse.content, params.platform, limitations);

      // Send response based on platform
      const sent = await this.sendPlatformMessage({
        platform: params.platform,
        serverId: params.serverId,
        channelId: params.channelId,
        threadId: params.threadId,
        message: formattedResponse
      });

      if (sent) {
        // Save to history
        await this.aiService.saveMessageHistory(params.userId, params.message, aiResponse.content);
      }

      return {
        success: sent,
        message: sent ? 'Message sent successfully' : 'Failed to send message',
        platform: params.platform,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        platform: params.platform,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Process donation for any platform
   */
  public async processDonation(params: {
    platform: 'discord' | 'meta' | 'slack' | 'github';
    serverId: string;
    userId: string;
    amount: number;
    donationType: 'command' | 'subscription';
  }): Promise<BotResponse> {
    try {
      const split = await this.pricingService.processDonation({
        serverId: params.serverId,
        userId: params.userId,
        amount: params.amount,
        donationType: params.donationType
      });

      const message = `Donation processed successfully!\n` +
        `Amount: ${params.amount} ADA\n` +
        `Split: Bot Owner ${split.botOwner}%, Dispenser ${split.dispenser}%, SNEK Burn ${split.snekBurn}%`;

      return {
        success: true,
        message,
        platform: params.platform,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Donation processing failed',
        platform: params.platform,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get platform-specific limitations
   */
  public getPlatformLimitations(platform: 'discord' | 'meta' | 'slack' | 'github') {
    return this.PLATFORM_LIMITATIONS[platform];
  }

  /**
   * Check if platform supports a feature
   */
  public supportsFeature(platform: 'discord' | 'meta' | 'slack', feature: keyof PlatformLimitations['discord']): boolean {
    return this.PLATFORM_LIMITATIONS[platform][feature] as boolean;
  }

  /**
   * Validate platform configuration
   */
  private validatePlatformConfig(config: PlatformConfig): { valid: boolean; error?: string } {
    switch (config.platform) {
      case 'discord':
        if (!config.botToken) {
          return { valid: false, error: 'Discord bot token is required' };
        }
        break;
      case 'slack':
        if (!config.botToken && !config.webhookUrl) {
          return { valid: false, error: 'Slack bot token or webhook URL is required' };
        }
        break;
      case 'meta':
        if (!config.apiKey) {
          return { valid: false, error: 'Meta API key is required for Facebook, WhatsApp, Instagram, Messenger' };
        }
        break;
      default:
        return { valid: false, error: 'Unsupported platform' };
    }

    if (!config.serverId || !config.serverName || !config.ownerId) {
      return { valid: false, error: 'Server ID, name, and owner ID are required' };
    }

    return { valid: true };
  }

  /**
   * Format response for specific platform
   */
  private formatResponseForPlatform(content: string, platform: 'discord' | 'meta' | 'slack', limitations: any): string {
    let formatted = content;

    // Truncate if too long
    if (formatted.length > limitations.maxMessageLength) {
      formatted = formatted.substring(0, limitations.maxMessageLength - 3) + '...';
    }

    // Platform-specific formatting
    switch (platform) {
      case 'discord':
        // Discord supports markdown and embeds
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '**$1**'); // Bold
        formatted = formatted.replace(/\*(.*?)\*/g, '*$1*'); // Italic
        break;
      case 'slack':
        // Slack uses different markdown syntax
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '*$1*'); // Bold
        formatted = formatted.replace(/\*(.*?)\*/g, '_$1_'); // Italic
        break;
      case 'meta':
        // Meta platforms (Facebook, WhatsApp, Instagram, Messenger) have limited formatting
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '*$1*'); // Bold
        formatted = formatted.replace(/\*(.*?)\*/g, '_$1_'); // Italic
        break;
    }

    return formatted;
  }

  /**
   * Send message to specific platform
   */
  private async sendPlatformMessage(params: {
    platform: 'discord' | 'meta' | 'slack';
    serverId: string;
    channelId?: string;
    threadId?: string;
    message: string;
  }): Promise<boolean> {
    try {
      const config = this.platformConfigs.get(`${params.platform}_${params.serverId}`);
      if (!config) {
        console.error(`No configuration found for ${params.platform} server ${params.serverId}`);
        return false;
      }

      switch (params.platform) {
        case 'discord':
          return await this.sendDiscordMessage(config, params);
        case 'slack':
          return await this.sendSlackMessage(config, params);
        case 'meta':
          return await this.sendMetaMessage(config, params);
        default:
          return false;
      }
    } catch (error) {
      console.error(`Error sending ${params.platform} message:`, error);
      return false;
    }
  }

  /**
   * Send Discord message
   */
  private async sendDiscordMessage(config: PlatformConfig, params: any): Promise<boolean> {
    try {
      const url = `https://discord.com/api/v10/channels/${params.channelId}/messages`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${config.botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: params.message,
          message_reference: params.threadId ? { message_id: params.threadId } : undefined
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending Discord message:', error);
      return false;
    }
  }

  /**
   * Send Slack message
   */
  private async sendSlackMessage(config: PlatformConfig, params: any): Promise<boolean> {
    try {
      const url = config.webhookUrl || 'https://slack.com/api/chat.postMessage';
      
      const payload = {
        channel: params.channelId,
        text: params.message,
        thread_ts: params.threadId
      };

      const headers: any = {
        'Content-Type': 'application/json'
      };

      if (config.botToken && !config.webhookUrl) {
        headers['Authorization'] = `Bearer ${config.botToken}`;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending Slack message:', error);
      return false;
    }
  }

  /**
   * Send Meta message (Facebook, WhatsApp, Instagram, Messenger)
   */
  private async sendMetaMessage(config: PlatformConfig, params: any): Promise<boolean> {
    try {
      const url = `https://graph.facebook.com/v17.0/${config.serverId}/messages`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp', // Can be 'whatsapp', 'messenger', 'instagram'
          to: params.channelId,
          type: 'text',
          text: {
            body: params.message
          }
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending Meta message:', error);
      return false;
    }
  }

  /**
   * Get pricing compatibility across platforms
   */
  public getPricingCompatibility(): {
    discord: { supported: true; notes: string };
    meta: { supported: true; notes: string };
    slack: { supported: true; notes: string };
  } {
    return {
      discord: {
        supported: true,
        notes: 'Full feature support including slash commands, embeds, and reactions'
      },
      meta: {
        supported: true,
        notes: 'Full feature support via Meta Business API (Facebook, WhatsApp, Instagram, Messenger)'
      },
      slack: {
        supported: true,
        notes: 'Full feature support with webhook or bot token authentication'
      }
    };
  }

  /**
   * Get platform-specific setup requirements
   */
  public getPlatformRequirements(platform: 'discord' | 'meta' | 'slack'): {
    requirements: string[];
    pricing: string;
    limitations: string[];
  } {
    const baseRequirements = [
      'Server ID and name',
      'Owner ID for billing',
      'Active subscription (free tier available)'
    ];

    const basePricing = 'Same pricing across all platforms: Free tier (10 commands/hour), Monthly Pro (10 ADA/month), Yearly Pro (100 ADA/year)';

    switch (platform) {
      case 'discord':
        return {
          requirements: [...baseRequirements, 'Discord bot token', 'Bot invite permissions'],
          pricing: basePricing,
          limitations: ['2000 character message limit', '50 requests/second API limit']
        };
      case 'slack':
        return {
          requirements: [...baseRequirements, 'Slack bot token OR webhook URL', 'Slack app permissions'],
          pricing: basePricing,
          limitations: ['4000 character message limit', '1 request/second API limit', 'No embeds support']
        };
      case 'meta':
        return {
          requirements: [...baseRequirements, 'Meta Business API key', 'Platform verification (Facebook/WhatsApp/Instagram/Messenger)'],
          pricing: basePricing,
          limitations: ['4096 character message limit', '80 requests/minute API limit', 'No embeds or reactions']
        };
      default:
        return {
          requirements: baseRequirements,
          pricing: basePricing,
          limitations: []
        };
    }
  }
}

export default MultiPlatformBotService;
