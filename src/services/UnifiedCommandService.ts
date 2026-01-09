/**
 * Unified Command Service
 * Single / command system for the platform
 * Shows commands from OAuth connected services
 * Includes "Create command" option (always in 4th slot)
 */

export interface PlatformCommand {
  command: string;
  description: string;
  category: string;
  source: 'platform' | 'oauth' | 'custom';
  oauthProvider?: string;
  handler: (args: string[], context: CommandContext) => Promise<CommandResult>;
  estimatedOutput?: string; // For quick preview
}

export interface CommandContext {
  userId: string;
  chatId?: string;
  walletAddress?: string;
}

export interface CommandResult {
  success: boolean;
  output: string;
  data?: any;
  error?: string;
}

export interface CommandUsage {
  command: string;
  userId: string;
  count: number;
  lastUsed: Date;
}

class UnifiedCommandService {
  private static instance: UnifiedCommandService;
  private commands: Map<string, PlatformCommand> = new Map();
  private usageHistory: Map<string, CommandUsage[]> = new Map(); // userId -> CommandUsage[]
  private readonly CREATE_COMMAND_SLOT = 4; // Always 4th position

  private constructor() {
    this.initializePlatformCommands();
  }

  public static getInstance(): UnifiedCommandService {
    if (!UnifiedCommandService.instance) {
      UnifiedCommandService.instance = new UnifiedCommandService();
    }
    return UnifiedCommandService.instance;
  }

  /**
   * Initialize platform commands
   */
  private initializePlatformCommands(): void {
    // Platform commands
    this.registerCommand({
      command: 'help',
      description: 'Show available commands',
      category: 'platform',
      source: 'platform',
      handler: async (args, context) => {
        const commands = this.getAvailableCommands(context);
        return {
          success: true,
          output: `Available commands:\n${commands.map(cmd => `/${cmd}`).join('\n')}`,
        };
      },
    });

    this.registerCommand({
      command: 'share',
      description: 'Share content (Link, Message, QR, Airdrop, Invite Code)',
      category: 'sharing',
      source: 'platform',
      estimatedOutput: 'Share link generated',
      handler: async (args, context) => {
        const shareType = args[0] as 'link' | 'message' | 'qr' | 'airdrop' | 'invite_code';
        if (!shareType) {
          return {
            success: false,
            output: 'Usage: /share <type> [content]\nTypes: link, message, qr, airdrop, invite_code',
            error: 'Missing share type',
          };
        }

        try {
          const SharingService = (await import('./SharingService')).default;
          const result = await SharingService.share({
            type: shareType,
            content: { description: args.slice(1).join(' ') },
          });

          // Track referral if someone signs up from share
          if (result.success && context.userId) {
            // Would trigger referral system
          }

          return {
            success: result.success,
            output: result.success 
              ? `Share created: ${result.link || result.inviteCode || 'Share ready'}`
              : `Failed: ${result.error}`,
            data: result,
          };
        } catch (error) {
          return {
            success: false,
            output: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      },
    });
  }

  /**
   * Load OAuth commands from connected services
   */
  public async loadOAuthCommands(userId: string): Promise<void> {
    try {
      const OAuthService = (await import('./OAuthService')).default;
      // Get connected OAuth providers
      const connectedProviders = await OAuthService.getConnectedProviders?.(userId) || [];

      for (const provider of connectedProviders) {
        // Load commands from OAuth provider
        await this.loadProviderCommands(provider, userId);
      }
    } catch (error) {
      console.error('Error loading OAuth commands:', error);
    }
  }

  /**
   * Load commands from a specific OAuth provider
   */
  private async loadProviderCommands(provider: string, userId: string): Promise<void> {
    // Example: GitHub commands
    if (provider === 'github') {
      this.registerCommand({
        command: 'github',
        description: 'GitHub operations',
        category: 'oauth',
        source: 'oauth',
        oauthProvider: 'github',
        estimatedOutput: 'GitHub command executed',
        handler: async (args, context) => {
          return {
            success: true,
            output: 'GitHub command executed',
          };
        },
      });
    }

    // Add more OAuth providers as needed
  }

  /**
   * Register a command
   */
  public registerCommand(command: PlatformCommand): void {
    this.commands.set(command.command.toLowerCase(), command);
  }

  /**
   * Get available commands for context (sorted by usage, with Create command in 4th slot)
   */
  public getAvailableCommands(context: CommandContext): string[] {
    const allCommands = Array.from(this.commands.keys());
    const userUsage = this.usageHistory.get(context.userId) || [];

    // Sort by usage count
    const sorted = allCommands.sort((a, b) => {
      const aUsage = userUsage.find(u => u.command === a)?.count || 0;
      const bUsage = userUsage.find(u => u.command === b)?.count || 0;
      return bUsage - aUsage;
    });

    // Insert "Create command" in 4th position (index 3)
    const createCommand = 'create';
    const withoutCreate = sorted.filter(cmd => cmd !== createCommand);
    const result = [...withoutCreate.slice(0, 3), createCommand, ...withoutCreate.slice(3)];

    return result;
  }

  /**
   * Get filtered commands based on input
   */
  public getFilteredCommands(query: string, context: CommandContext, limit: number = 10): PlatformCommand[] {
    const lowerQuery = query.toLowerCase();
    const userUsage = this.usageHistory.get(context.userId) || [];

    // Get all matching commands
    const matching = Array.from(this.commands.values())
      .filter(cmd => cmd.command.toLowerCase().startsWith(lowerQuery))
      .map(cmd => ({
        cmd,
        usage: userUsage.find(u => u.command === cmd.command)?.count || 0,
      }))
      .sort((a, b) => {
        // Sort by: exact match first, then usage count
        const aExact = a.cmd.command.toLowerCase() === lowerQuery;
        const bExact = b.cmd.command.toLowerCase() === lowerQuery;
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        return b.usage - a.usage;
      })
      .map(item => item.cmd)
      .slice(0, limit - 1); // Reserve space for Create command

    // Always include Create command in 4th position
    const createCommand = this.commands.get('create');
    if (createCommand && !matching.find(c => c.command === 'create')) {
      matching.splice(3, 0, createCommand);
    }

    return matching.slice(0, limit);
  }

  /**
   * Track command usage
   */
  public trackUsage(userId: string, command: string): void {
    let history = this.usageHistory.get(userId) || [];
    const existing = history.find(u => u.command === command);

    if (existing) {
      existing.count++;
      existing.lastUsed = new Date();
    } else {
      history.push({
        command,
        userId,
        count: 1,
        lastUsed: new Date(),
      });
    }

    // Sort by count
    history.sort((a, b) => b.count - a.count);
    this.usageHistory.set(userId, history);
  }

  /**
   * Execute command
   */
  public async executeCommand(
    command: string,
    context: CommandContext
  ): Promise<CommandResult> {
    const cmd = this.commands.get(command.toLowerCase());
    
    if (!cmd) {
      return {
        success: false,
        output: `Command '/${command}' not found. Type /help for available commands.`,
        error: 'Command not found',
      };
    }

    // Track usage
    this.trackUsage(context.userId, command);

    try {
      const args = command.split(' ').slice(1);
      return await cmd.handler(args, context);
    } catch (error) {
      return {
        success: false,
        output: `Error executing command: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get command by name
   */
  public getCommand(command: string): PlatformCommand | null {
    return this.commands.get(command.toLowerCase()) || null;
  }

  /**
   * Create custom command (for "Create command" feature)
   */
  public async createCustomCommand(
    userId: string,
    command: string,
    description: string,
    handler: (args: string[], context: CommandContext) => Promise<CommandResult>,
    cloudConnected?: boolean
  ): Promise<boolean> {
    // Check if command already exists
    if (this.commands.has(command.toLowerCase())) {
      return false;
    }

    this.registerCommand({
      command,
      description,
      category: 'custom',
      source: 'custom',
      handler,
      estimatedOutput: 'Custom command executed',
    });

    return true;
  }
}

export default UnifiedCommandService.getInstance();












