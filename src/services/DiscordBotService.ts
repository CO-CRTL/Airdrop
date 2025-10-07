import DiscordSlashCommandsService from './DiscordSlashCommandsService';
import DiscordWebhookService from './DiscordWebhookService';
import DiscordEmbedService from './DiscordEmbedService';

export interface BotConfig {
  token: string;
  clientId: string;
  guildId?: string; // For guild-specific commands
  prefix: string;
  enabled: boolean;
}

export interface BotCommand {
  name: string;
  description: string;
  usage: string;
  aliases?: string[];
  permissions?: string[];
  execute: (message: any, args: string[]) => Promise<void>;
}

class DiscordBotService {
  private static instance: DiscordBotService;
  private config: BotConfig | null = null;
  private commands: Map<string, BotCommand> = new Map();
  private slashCommandsService: DiscordSlashCommandsService;
  private webhookService: DiscordWebhookService;
  private embedService: DiscordEmbedService;

  constructor() {
    this.slashCommandsService = DiscordSlashCommandsService.getInstance();
    this.webhookService = DiscordWebhookService.getInstance();
    this.embedService = DiscordEmbedService.getInstance();
  }

  static getInstance(): DiscordBotService {
    if (!DiscordBotService.instance) {
      DiscordBotService.instance = new DiscordBotService();
    }
    return DiscordBotService.instance;
  }

  /**
   * Initialize the bot with configuration
   */
  async initialize(config: BotConfig): Promise<void> {
    this.config = config;
    
    // Initialize slash commands
    await this.slashCommandsService.initializeCommands();
    
    // Register custom commands
    this.registerCustomCommands();
    
    console.log('Discord bot initialized successfully');
  }

  /**
   * Register custom bot commands
   */
  private registerCustomCommands(): void {
    // Market command
    this.registerCommand({
      name: 'market',
      description: 'Get market overview and top movers',
      usage: '!market [category]',
      aliases: ['m', 'markets'],
      execute: async (message, args) => {
        try {
          const category = args[0] || 'all';
          const marketData = await this.getMarketData(category);
          
          const embed = this.embedService.createTrendingCoinsEmbed(marketData);
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching market data');
        }
      }
    });

    // Wallet command
    this.registerCommand({
      name: 'wallet',
      description: 'Get wallet information and balance',
      usage: '!wallet [address]',
      aliases: ['w', 'balance'],
      execute: async (message, args) => {
        try {
          const address = args[0] || 'your-wallet';
          const walletData = await this.getWalletData(address);
          
          const embed = {
            title: '💰 Wallet Information',
            description: `**Address:** \`${address}\``,
            color: 0x3154A5,
            fields: [
              { name: 'Total Value', value: `₳${walletData.totalValue.toFixed(2)}`, inline: true },
              { name: 'Py Balance', value: `${walletData.pyBalance.toFixed(2)} Py`, inline: true },
              { name: 'Holdings', value: `${walletData.holdingsCount} assets`, inline: true }
            ],
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching wallet data');
        }
      }
    });

    // Airdrop command
    this.registerCommand({
      name: 'airdrop',
      description: 'Check available airdrops and claim status',
      usage: '!airdrop [token]',
      aliases: ['a', 'airdrops'],
      execute: async (message, args) => {
        try {
          const token = args[0];
          const airdropData = await this.getAirdropData(token);
          
          const embed = this.embedService.createAirdropNotificationEmbed({
            tokenName: airdropData.tokenName,
            tokenSymbol: airdropData.tokenSymbol,
            amount: airdropData.amount,
            valueADA: airdropData.valueADA,
            claimUrl: airdropData.claimUrl,
            expiresAt: airdropData.expiresAt
          });
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching airdrop data');
        }
      }
    });

    // Price command
    this.registerCommand({
      name: 'price',
      description: 'Get current price for a cryptocurrency',
      usage: '!price <symbol> [currency]',
      aliases: ['p', 'prices'],
      execute: async (message, args) => {
        try {
          const symbol = args[0]?.toUpperCase();
          const currency = args[1] || 'usd';
          
          if (!symbol) {
            await message.reply('❌ Please specify a coin symbol (e.g., `!price ADA`)');
            return;
          }
          
          const priceData = await this.getPriceData(symbol, currency);
          
          const embed = this.embedService.createCoinAnnouncementEmbed({
            coinName: priceData.name,
            symbol: priceData.symbol,
            price: priceData.price,
            priceChange24h: priceData.change24h,
            marketCap: priceData.marketCap,
            volume24h: priceData.volume24h,
            imageUrl: priceData.imageUrl
          });
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching price data');
        }
      }
    });

    // Help command
    this.registerCommand({
      name: 'help',
      description: 'Show available commands and usage',
      usage: '!help [command]',
      aliases: ['h', 'commands'],
      execute: async (message, args) => {
        const commandName = args[0];
        
        if (commandName) {
          const command = this.commands.get(commandName);
          if (command) {
            await message.reply(`**${command.name}**\n${command.description}\nUsage: \`${command.usage}\``);
          } else {
            await message.reply(`❌ Command "${commandName}" not found`);
          }
        } else {
          const commandList = Array.from(this.commands.values())
            .map(cmd => `**${cmd.name}** - ${cmd.description}`)
            .join('\n');
          
          const embed = {
            title: '🤖 Coins Online Bot Commands',
            description: commandList,
            color: 0x3154A5,
            footer: { text: 'Use !help <command> for detailed usage' },
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        }
      }
    });

    // Stats command
    this.registerCommand({
      name: 'stats',
      description: 'Get server and bot statistics',
      usage: '!stats',
      aliases: ['statistics', 'info'],
      execute: async (message, args) => {
        try {
          const stats = await this.getBotStats();
          
          const embed = {
            title: '📊 Bot Statistics',
            color: 0x10B981,
            fields: [
              { name: 'Servers', value: stats.servers.toString(), inline: true },
              { name: 'Users', value: stats.users.toString(), inline: true },
              { name: 'Commands', value: stats.commands.toString(), inline: true },
              { name: 'Uptime', value: stats.uptime, inline: true },
              { name: 'Memory Usage', value: stats.memory, inline: true },
              { name: 'Version', value: stats.version, inline: true }
            ],
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching bot statistics');
        }
      }
    });
  }

  /**
   * Register a custom command
   */
  private registerCommand(command: BotCommand): void {
    this.commands.set(command.name, command);
    
    // Register aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.commands.set(alias, command);
      });
    }
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message: any): Promise<void> {
    if (!this.config?.enabled) return;
    if (message.author.bot) return;
    
    const content = message.content;
    if (!content.startsWith(this.config.prefix)) return;
    
    const args = content.slice(this.config.prefix.length).trim().split(/ +/);
    const commandName = args.shift()?.toLowerCase();
    
    if (!commandName) return;
    
    const command = this.commands.get(commandName);
    if (command) {
      try {
        await command.execute(message, args);
      } catch (error) {
        console.error(`Error executing command ${commandName}:`, error);
        await message.reply('❌ An error occurred while executing the command');
      }
    }
  }

  /**
   * Handle slash command interactions
   */
  async handleSlashCommand(interaction: any): Promise<void> {
    try {
      const commandName = interaction.commandName;
      const options = interaction.options;
      const userId = interaction.user.id;
      
      const response = await this.slashCommandsService.handleCommand(
        commandName, 
        options, 
        userId
      );
      
      await interaction.reply({
        content: response.content,
        embeds: response.embeds,
        ephemeral: response.ephemeral
      });
    } catch (error) {
      console.error('Error handling slash command:', error);
      await interaction.reply({
        content: '❌ An error occurred while processing your command',
        ephemeral: true
      });
    }
  }

  /**
   * Get market data (mock implementation)
   */
  private async getMarketData(category: string): Promise<any[]> {
    // Mock data - replace with real API calls
    return [
      { name: 'Snek', symbol: 'SNEK', price: 0.045, change24h: 12.5, volume24h: 1250000 },
      { name: 'Cardano', symbol: 'ADA', price: 0.45, change24h: 3.2, volume24h: 8900000 },
      { name: 'Coins Online', symbol: 'CO', price: 0.025, change24h: -2.1, volume24h: 450000 }
    ];
  }

  /**
   * Get wallet data (mock implementation)
   */
  private async getWalletData(address: string): Promise<any> {
    // Mock data - replace with real wallet API calls
    return {
      totalValue: 1250.75,
      pyBalance: 5000.25,
      holdingsCount: 8
    };
  }

  /**
   * Get airdrop data (mock implementation)
   */
  private async getAirdropData(token?: string): Promise<any> {
    // Mock data - replace with real airdrop API calls
    return {
      tokenName: 'Snek Token',
      tokenSymbol: 'SNEK',
      amount: 1000,
      valueADA: 45.50,
      claimUrl: 'https://app.coinsonline.com/airdrop/snek',
      expiresAt: '2024-12-31T23:59:59Z'
    };
  }

  /**
   * Get price data (mock implementation)
   */
  private async getPriceData(symbol: string, currency: string): Promise<any> {
    // Mock data - replace with real price API calls
    return {
      name: 'Cardano',
      symbol: 'ADA',
      price: 0.45,
      change24h: 3.2,
      marketCap: 15000000000,
      volume24h: 8900000,
      imageUrl: 'https://example.com/ada-logo.png'
    };
  }

  /**
   * Get bot statistics (mock implementation)
   */
  private async getBotStats(): Promise<any> {
    // Mock data - replace with real bot statistics
    return {
      servers: 15,
      users: 2500,
      commands: this.commands.size,
      uptime: '7 days, 12 hours',
      memory: '45.2 MB',
      version: '1.0.0'
    };
  }

  /**
   * Send announcement to all servers
   */
  async sendAnnouncement(announcement: {
    title: string;
    description: string;
    type: 'info' | 'warning' | 'success' | 'error';
  }): Promise<void> {
    const colorMap = {
      info: 0x3154A5,
      warning: 0xF59E0B,
      success: 0x10B981,
      error: 0xEF4444
    };

    const embed = {
      title: announcement.title,
      description: announcement.description,
      color: colorMap[announcement.type],
      timestamp: new Date().toISOString()
    };

    // Send to all registered webhooks
    // Implementation would iterate through all server webhooks
    console.log('Sending announcement:', announcement);
  }

  /**
   * Get bot configuration
   */
  getConfig(): BotConfig | null {
    return this.config;
  }

  /**
   * Update bot configuration
   */
  updateConfig(newConfig: Partial<BotConfig>): void {
    if (this.config) {
      this.config = { ...this.config, ...newConfig };
    }
  }
}

export default DiscordBotService.getInstance();
import DiscordWebhookService from './DiscordWebhookService';
import DiscordEmbedService from './DiscordEmbedService';

export interface BotConfig {
  token: string;
  clientId: string;
  guildId?: string; // For guild-specific commands
  prefix: string;
  enabled: boolean;
}

export interface BotCommand {
  name: string;
  description: string;
  usage: string;
  aliases?: string[];
  permissions?: string[];
  execute: (message: any, args: string[]) => Promise<void>;
}

class DiscordBotService {
  private static instance: DiscordBotService;
  private config: BotConfig | null = null;
  private commands: Map<string, BotCommand> = new Map();
  private slashCommandsService: DiscordSlashCommandsService;
  private webhookService: DiscordWebhookService;
  private embedService: DiscordEmbedService;

  constructor() {
    this.slashCommandsService = DiscordSlashCommandsService.getInstance();
    this.webhookService = DiscordWebhookService.getInstance();
    this.embedService = DiscordEmbedService.getInstance();
  }

  static getInstance(): DiscordBotService {
    if (!DiscordBotService.instance) {
      DiscordBotService.instance = new DiscordBotService();
    }
    return DiscordBotService.instance;
  }

  /**
   * Initialize the bot with configuration
   */
  async initialize(config: BotConfig): Promise<void> {
    this.config = config;
    
    // Initialize slash commands
    await this.slashCommandsService.initializeCommands();
    
    // Register custom commands
    this.registerCustomCommands();
    
    console.log('Discord bot initialized successfully');
  }

  /**
   * Register custom bot commands
   */
  private registerCustomCommands(): void {
    // Market command
    this.registerCommand({
      name: 'market',
      description: 'Get market overview and top movers',
      usage: '!market [category]',
      aliases: ['m', 'markets'],
      execute: async (message, args) => {
        try {
          const category = args[0] || 'all';
          const marketData = await this.getMarketData(category);
          
          const embed = this.embedService.createTrendingCoinsEmbed(marketData);
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching market data');
        }
      }
    });

    // Wallet command
    this.registerCommand({
      name: 'wallet',
      description: 'Get wallet information and balance',
      usage: '!wallet [address]',
      aliases: ['w', 'balance'],
      execute: async (message, args) => {
        try {
          const address = args[0] || 'your-wallet';
          const walletData = await this.getWalletData(address);
          
          const embed = {
            title: '💰 Wallet Information',
            description: `**Address:** \`${address}\``,
            color: 0x3154A5,
            fields: [
              { name: 'Total Value', value: `₳${walletData.totalValue.toFixed(2)}`, inline: true },
              { name: 'Py Balance', value: `${walletData.pyBalance.toFixed(2)} Py`, inline: true },
              { name: 'Holdings', value: `${walletData.holdingsCount} assets`, inline: true }
            ],
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching wallet data');
        }
      }
    });

    // Airdrop command
    this.registerCommand({
      name: 'airdrop',
      description: 'Check available airdrops and claim status',
      usage: '!airdrop [token]',
      aliases: ['a', 'airdrops'],
      execute: async (message, args) => {
        try {
          const token = args[0];
          const airdropData = await this.getAirdropData(token);
          
          const embed = this.embedService.createAirdropNotificationEmbed({
            tokenName: airdropData.tokenName,
            tokenSymbol: airdropData.tokenSymbol,
            amount: airdropData.amount,
            valueADA: airdropData.valueADA,
            claimUrl: airdropData.claimUrl,
            expiresAt: airdropData.expiresAt
          });
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching airdrop data');
        }
      }
    });

    // Price command
    this.registerCommand({
      name: 'price',
      description: 'Get current price for a cryptocurrency',
      usage: '!price <symbol> [currency]',
      aliases: ['p', 'prices'],
      execute: async (message, args) => {
        try {
          const symbol = args[0]?.toUpperCase();
          const currency = args[1] || 'usd';
          
          if (!symbol) {
            await message.reply('❌ Please specify a coin symbol (e.g., `!price ADA`)');
            return;
          }
          
          const priceData = await this.getPriceData(symbol, currency);
          
          const embed = this.embedService.createCoinAnnouncementEmbed({
            coinName: priceData.name,
            symbol: priceData.symbol,
            price: priceData.price,
            priceChange24h: priceData.change24h,
            marketCap: priceData.marketCap,
            volume24h: priceData.volume24h,
            imageUrl: priceData.imageUrl
          });
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching price data');
        }
      }
    });

    // Help command
    this.registerCommand({
      name: 'help',
      description: 'Show available commands and usage',
      usage: '!help [command]',
      aliases: ['h', 'commands'],
      execute: async (message, args) => {
        const commandName = args[0];
        
        if (commandName) {
          const command = this.commands.get(commandName);
          if (command) {
            await message.reply(`**${command.name}**\n${command.description}\nUsage: \`${command.usage}\``);
          } else {
            await message.reply(`❌ Command "${commandName}" not found`);
          }
        } else {
          const commandList = Array.from(this.commands.values())
            .map(cmd => `**${cmd.name}** - ${cmd.description}`)
            .join('\n');
          
          const embed = {
            title: '🤖 Coins Online Bot Commands',
            description: commandList,
            color: 0x3154A5,
            footer: { text: 'Use !help <command> for detailed usage' },
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        }
      }
    });

    // Stats command
    this.registerCommand({
      name: 'stats',
      description: 'Get server and bot statistics',
      usage: '!stats',
      aliases: ['statistics', 'info'],
      execute: async (message, args) => {
        try {
          const stats = await this.getBotStats();
          
          const embed = {
            title: '📊 Bot Statistics',
            color: 0x10B981,
            fields: [
              { name: 'Servers', value: stats.servers.toString(), inline: true },
              { name: 'Users', value: stats.users.toString(), inline: true },
              { name: 'Commands', value: stats.commands.toString(), inline: true },
              { name: 'Uptime', value: stats.uptime, inline: true },
              { name: 'Memory Usage', value: stats.memory, inline: true },
              { name: 'Version', value: stats.version, inline: true }
            ],
            timestamp: new Date().toISOString()
          };
          
          await message.reply({ embeds: [embed] });
        } catch (error) {
          await message.reply('❌ Error fetching bot statistics');
        }
      }
    });
  }

  /**
   * Register a custom command
   */
  private registerCommand(command: BotCommand): void {
    this.commands.set(command.name, command);
    
    // Register aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.commands.set(alias, command);
      });
    }
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message: any): Promise<void> {
    if (!this.config?.enabled) return;
    if (message.author.bot) return;
    
    const content = message.content;
    if (!content.startsWith(this.config.prefix)) return;
    
    const args = content.slice(this.config.prefix.length).trim().split(/ +/);
    const commandName = args.shift()?.toLowerCase();
    
    if (!commandName) return;
    
    const command = this.commands.get(commandName);
    if (command) {
      try {
        await command.execute(message, args);
      } catch (error) {
        console.error(`Error executing command ${commandName}:`, error);
        await message.reply('❌ An error occurred while executing the command');
      }
    }
  }

  /**
   * Handle slash command interactions
   */
  async handleSlashCommand(interaction: any): Promise<void> {
    try {
      const commandName = interaction.commandName;
      const options = interaction.options;
      const userId = interaction.user.id;
      
      const response = await this.slashCommandsService.handleCommand(
        commandName, 
        options, 
        userId
      );
      
      await interaction.reply({
        content: response.content,
        embeds: response.embeds,
        ephemeral: response.ephemeral
      });
    } catch (error) {
      console.error('Error handling slash command:', error);
      await interaction.reply({
        content: '❌ An error occurred while processing your command',
        ephemeral: true
      });
    }
  }

  /**
   * Get market data (mock implementation)
   */
  private async getMarketData(category: string): Promise<any[]> {
    // Mock data - replace with real API calls
    return [
      { name: 'Snek', symbol: 'SNEK', price: 0.045, change24h: 12.5, volume24h: 1250000 },
      { name: 'Cardano', symbol: 'ADA', price: 0.45, change24h: 3.2, volume24h: 8900000 },
      { name: 'Coins Online', symbol: 'CO', price: 0.025, change24h: -2.1, volume24h: 450000 }
    ];
  }

  /**
   * Get wallet data (mock implementation)
   */
  private async getWalletData(address: string): Promise<any> {
    // Mock data - replace with real wallet API calls
    return {
      totalValue: 1250.75,
      pyBalance: 5000.25,
      holdingsCount: 8
    };
  }

  /**
   * Get airdrop data (mock implementation)
   */
  private async getAirdropData(token?: string): Promise<any> {
    // Mock data - replace with real airdrop API calls
    return {
      tokenName: 'Snek Token',
      tokenSymbol: 'SNEK',
      amount: 1000,
      valueADA: 45.50,
      claimUrl: 'https://app.coinsonline.com/airdrop/snek',
      expiresAt: '2024-12-31T23:59:59Z'
    };
  }

  /**
   * Get price data (mock implementation)
   */
  private async getPriceData(symbol: string, currency: string): Promise<any> {
    // Mock data - replace with real price API calls
    return {
      name: 'Cardano',
      symbol: 'ADA',
      price: 0.45,
      change24h: 3.2,
      marketCap: 15000000000,
      volume24h: 8900000,
      imageUrl: 'https://example.com/ada-logo.png'
    };
  }

  /**
   * Get bot statistics (mock implementation)
   */
  private async getBotStats(): Promise<any> {
    // Mock data - replace with real bot statistics
    return {
      servers: 15,
      users: 2500,
      commands: this.commands.size,
      uptime: '7 days, 12 hours',
      memory: '45.2 MB',
      version: '1.0.0'
    };
  }

  /**
   * Send announcement to all servers
   */
  async sendAnnouncement(announcement: {
    title: string;
    description: string;
    type: 'info' | 'warning' | 'success' | 'error';
  }): Promise<void> {
    const colorMap = {
      info: 0x3154A5,
      warning: 0xF59E0B,
      success: 0x10B981,
      error: 0xEF4444
    };

    const embed = {
      title: announcement.title,
      description: announcement.description,
      color: colorMap[announcement.type],
      timestamp: new Date().toISOString()
    };

    // Send to all registered webhooks
    // Implementation would iterate through all server webhooks
    console.log('Sending announcement:', announcement);
  }

  /**
   * Get bot configuration
   */
  getConfig(): BotConfig | null {
    return this.config;
  }

  /**
   * Update bot configuration
   */
  updateConfig(newConfig: Partial<BotConfig>): void {
    if (this.config) {
      this.config = { ...this.config, ...newConfig };
    }
  }
}

export default DiscordBotService.getInstance();
