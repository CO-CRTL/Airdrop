export interface BotSecurityLevel {
  level: 'low' | 'medium' | 'high' | 'maximum';
  permissions: string[];
  restrictions: string[];
  description: string;
}

export interface BotSettings {
  botId: string;
  serverId: string;
  securityLevel: BotSecurityLevel['level'];
  enabled: boolean;
  allowedChannels: string[];
  blockedChannels: string[];
  allowedRoles: string[];
  blockedRoles: string[];
  customPrefix?: string;
  autoModeration: boolean;
  loggingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AddBotRequest {
  serverId: string;
  securityLevel: BotSecurityLevel['level'];
  allowedChannels?: string[];
  blockedChannels?: string[];
  allowedRoles?: string[];
  blockedRoles?: string[];
  customPrefix?: string;
  autoModeration?: boolean;
  loggingEnabled?: boolean;
}

class DiscordBotManagementService {
  private static instance: DiscordBotManagementService;
  
  // In-memory storage - replace with persistent database
  private botSettings: Map<string, BotSettings> = new Map();
  private securityLevels: Map<string, BotSecurityLevel> = new Map();

  static getInstance(): DiscordBotManagementService {
    if (!DiscordBotManagementService.instance) {
      DiscordBotManagementService.instance = new DiscordBotManagementService();
      DiscordBotManagementService.instance.initializeSecurityLevels();
    }
    return DiscordBotManagementService.instance;
  }

  private initializeSecurityLevels(): void {
    this.securityLevels.set('low', {
      level: 'low',
      permissions: [
        'read_messages',
        'send_messages',
        'embed_links',
        'add_reactions',
        'use_slash_commands'
      ],
      restrictions: [
        'no_admin_commands',
        'no_moderation_commands',
        'no_user_data_access'
      ],
      description: 'Basic bot functionality with minimal permissions'
    });

    this.securityLevels.set('medium', {
      level: 'medium',
      permissions: [
        'read_messages',
        'send_messages',
        'embed_links',
        'add_reactions',
        'use_slash_commands',
        'manage_messages',
        'kick_members',
        'ban_members',
        'view_audit_log'
      ],
      restrictions: [
        'no_sensitive_data_access',
        'limited_user_data_access'
      ],
      description: 'Enhanced functionality with moderation capabilities'
    });

    this.securityLevels.set('high', {
      level: 'high',
      permissions: [
        'read_messages',
        'send_messages',
        'embed_links',
        'add_reactions',
        'use_slash_commands',
        'manage_messages',
        'kick_members',
        'ban_members',
        'view_audit_log',
        'manage_channels',
        'manage_roles',
        'manage_nicknames',
        'view_channel'
      ],
      restrictions: [
        'no_direct_database_access',
        'audit_all_actions'
      ],
      description: 'Advanced functionality with extensive permissions'
    });

    this.securityLevels.set('maximum', {
      level: 'maximum',
      permissions: [
        'administrator'
      ],
      restrictions: [
        'full_audit_logging',
        'admin_approval_required'
      ],
      description: 'Maximum permissions - use with extreme caution'
    });
  }

  /**
   * Add bot to server with security level
   */
  async addBot(request: AddBotRequest): Promise<{ success: boolean; botId?: string; error?: string }> {
    try {
      const botId = `bot_${request.serverId}_${Date.now()}`;
      const securityLevel = this.securityLevels.get(request.securityLevel);
      
      if (!securityLevel) {
        return {
          success: false,
          error: 'Invalid security level'
        };
      }

      // Check if bot already exists for this server
      const existingBot = Array.from(this.botSettings.values())
        .find(bot => bot.serverId === request.serverId);
      
      if (existingBot) {
        return {
          success: false,
          error: 'Bot already exists for this server. Use updateBot to modify settings.'
        };
      }

      const botSettings: BotSettings = {
        botId,
        serverId: request.serverId,
        securityLevel: request.securityLevel,
        enabled: true,
        allowedChannels: request.allowedChannels || [],
        blockedChannels: request.blockedChannels || [],
        allowedRoles: request.allowedRoles || [],
        blockedRoles: request.blockedRoles || [],
        customPrefix: request.customPrefix,
        autoModeration: request.autoModeration || false,
        loggingEnabled: request.loggingEnabled || true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.botSettings.set(botId, botSettings);

      return {
        success: true,
        botId
      };
    } catch (error) {
      console.error('Error adding bot:', error);
      return {
        success: false,
        error: 'Failed to add bot to server'
      };
    }
  }

  /**
   * Update bot settings
   */
  async updateBot(botId: string, updates: Partial<BotSettings>): Promise<{ success: boolean; error?: string }> {
    try {
      const existingBot = this.botSettings.get(botId);
      if (!existingBot) {
        return {
          success: false,
          error: 'Bot not found'
        };
      }

      const updatedBot: BotSettings = {
        ...existingBot,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      this.botSettings.set(botId, updatedBot);

      return { success: true };
    } catch (error) {
      console.error('Error updating bot:', error);
      return {
        success: false,
        error: 'Failed to update bot settings'
      };
    }
  }

  /**
   * Remove bot from server
   */
  async removeBot(botId: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.botSettings.has(botId)) {
        return {
          success: false,
          error: 'Bot not found'
        };
      }

      this.botSettings.delete(botId);

      return { success: true };
    } catch (error) {
      console.error('Error removing bot:', error);
      return {
        success: false,
        error: 'Failed to remove bot'
      };
    }
  }

  /**
   * Get bot settings
   */
  getBotSettings(botId: string): BotSettings | null {
    return this.botSettings.get(botId) || null;
  }

  /**
   * Get all bots for a server
   */
  getServerBots(serverId: string): BotSettings[] {
    return Array.from(this.botSettings.values())
      .filter(bot => bot.serverId === serverId);
  }

  /**
   * Get security level details
   */
  getSecurityLevel(level: string): BotSecurityLevel | null {
    return this.securityLevels.get(level) || null;
  }

  /**
   * Get all available security levels
   */
  getAllSecurityLevels(): BotSecurityLevel[] {
    return Array.from(this.securityLevels.values());
  }

  /**
   * Check if bot has permission for action
   */
  hasPermission(botId: string, action: string): boolean {
    const bot = this.botSettings.get(botId);
    if (!bot || !bot.enabled) return false;

    const securityLevel = this.securityLevels.get(bot.securityLevel);
    if (!securityLevel) return false;

    return securityLevel.permissions.includes(action) || 
           securityLevel.permissions.includes('administrator');
  }

  /**
   * Check if bot is restricted from action
   */
  isRestricted(botId: string, action: string): boolean {
    const bot = this.botSettings.get(botId);
    if (!bot || !bot.enabled) return true;

    const securityLevel = this.securityLevels.get(bot.securityLevel);
    if (!securityLevel) return true;

    return securityLevel.restrictions.includes(action);
  }

  /**
   * Validate bot configuration
   */
  validateBotConfig(config: Partial<BotSettings>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (config.securityLevel && !this.securityLevels.has(config.securityLevel)) {
      errors.push('Invalid security level');
    }

    if (config.customPrefix && config.customPrefix.length > 10) {
      errors.push('Custom prefix too long (max 10 characters)');
    }

    if (config.allowedChannels && config.allowedChannels.length > 50) {
      errors.push('Too many allowed channels (max 50)');
    }

    if (config.blockedChannels && config.blockedChannels.length > 50) {
      errors.push('Too many blocked channels (max 50)');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export default DiscordBotManagementService.getInstance();
