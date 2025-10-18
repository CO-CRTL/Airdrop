export interface DiscordComment {
  id: string;
  messageId: string;
  channelId: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  content: string;
  timestamp: string;
  isModerator: boolean;
  isPinned: boolean;
  reactions: DiscordReaction[];
  replyTo?: string;
}

export interface DiscordReaction {
  emoji: string;
  count: number;
  users: string[];
}

export interface DiscordSyncSettings {
  userId: string;
  serverId: string;
  channelId: string;
  syncEnabled: boolean;
  syncTypes: ('livestream' | 'education' | 'general')[];
  autoModeration: boolean;
  filterKeywords: string[];
  allowReplies: boolean;
  showTimestamps: boolean;
  maxCommentsPerMinute: number;
}

export interface ContentComment {
  id: string;
  contentId: string;
  contentType: 'livestream' | 'course' | 'lesson' | 'general';
  userId: string;
  username: string;
  content: string;
  timestamp: string;
  isDiscordSync: boolean;
  discordMessageId?: string;
  reactions: ContentReaction[];
  replyTo?: string;
  isModerated: boolean;
}

export interface ContentReaction {
  emoji: string;
  count: number;
  users: string[];
}

class DiscordCommentsSyncService {
  private static instance: DiscordCommentsSyncService;
  
  private readonly DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
  private readonly DISCORD_API_URL = 'https://discord.com/api/v10';
  
  private constructor() {}

  public static getInstance(): DiscordCommentsSyncService {
    if (!DiscordCommentsSyncService.instance) {
      DiscordCommentsSyncService.instance = new DiscordCommentsSyncService();
    }
    return DiscordCommentsSyncService.instance;
  }

  /**
   * Enable Discord comments sync for content
   */
  public async enableDiscordSync(
    userId: string,
    contentId: string,
    contentType: 'livestream' | 'course' | 'lesson',
    serverId: string,
    channelId: string,
    settings: Partial<DiscordSyncSettings> = {}
  ): Promise<{
    success: boolean;
    syncSettings?: DiscordSyncSettings;
    error?: string;
  }> {
    try {
      // Check if user has permission to sync in this server
      const hasPermission = await this.checkDiscordPermissions(userId, serverId, channelId);
      if (!hasPermission) {
        return {
          success: false,
          error: 'You do not have permission to sync comments in this Discord server'
        };
      }

      const syncSettings: DiscordSyncSettings = {
        userId,
        serverId,
        channelId,
        syncEnabled: true,
        syncTypes: settings.syncTypes || [contentType],
        autoModeration: settings.autoModeration ?? true,
        filterKeywords: settings.filterKeywords || [],
        allowReplies: settings.allowReplies ?? true,
        showTimestamps: settings.showTimestamps ?? true,
        maxCommentsPerMinute: settings.maxCommentsPerMinute || 10
      };

      // Store sync settings
      await this.storeDiscordSyncSettings(contentId, syncSettings);

      // Send Discord notification about sync activation
      await this.sendDiscordSyncNotification(serverId, channelId, contentId, contentType);

      return {
        success: true,
        syncSettings
      };
    } catch (error) {
      console.error('Error enabling Discord sync:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable Discord sync'
      };
    }
  }

  /**
   * Sync comment from platform to Discord
   */
  public async syncToDiscord(
    contentId: string,
    comment: ContentComment
  ): Promise<{
    success: boolean;
    discordMessageId?: string;
    error?: string;
  }> {
    try {
      const syncSettings = await this.getDiscordSyncSettings(contentId);
      if (!syncSettings || !syncSettings.syncEnabled) {
        return {
          success: false,
          error: 'Discord sync not enabled for this content'
        };
      }

      // Check if comment type is allowed
      if (!syncSettings.syncTypes.includes(comment.contentType as any)) {
        return {
          success: false,
          error: 'Comment type not allowed for sync'
        };
      }

      // Apply moderation filters
      if (syncSettings.autoModeration) {
        const isModerated = await this.moderateComment(comment.content, syncSettings.filterKeywords);
        if (isModerated) {
          comment.isModerated = true;
          // Still sync but mark as moderated
        }
      }

      // Format comment for Discord
      const discordMessage = this.formatCommentForDiscord(comment, syncSettings);

      // Send to Discord
      const discordResponse = await this.sendDiscordMessage(
        syncSettings.channelId,
        discordMessage
      );

      if (discordResponse.success) {
        // Update comment with Discord message ID
        await this.updateCommentWithDiscordId(comment.id, discordResponse.messageId);
        
        return {
          success: true,
          discordMessageId: discordResponse.messageId
        };
      } else {
        return {
          success: false,
          error: discordResponse.error
        };
      }
    } catch (error) {
      console.error('Error syncing comment to Discord:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync to Discord'
      };
    }
  }

  /**
   * Sync comment from Discord to platform
   */
  public async syncFromDiscord(
    contentId: string,
    discordComment: DiscordComment
  ): Promise<{
    success: boolean;
    comment?: ContentComment;
    error?: string;
  }> {
    try {
      const syncSettings = await this.getDiscordSyncSettings(contentId);
      if (!syncSettings || !syncSettings.syncEnabled) {
        return {
          success: false,
          error: 'Discord sync not enabled for this content'
        };
      }

      // Convert Discord comment to platform format
      const contentComment: ContentComment = {
        id: `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        contentId,
        contentType: this.determineContentType(contentId),
        userId: await this.getUserIdFromDiscordId(discordComment.userId),
        username: discordComment.username,
        content: discordComment.content,
        timestamp: discordComment.timestamp,
        isDiscordSync: true,
        discordMessageId: discordComment.messageId,
        reactions: discordComment.reactions.map(reaction => ({
          emoji: reaction.emoji,
          count: reaction.count,
          users: reaction.users
        })),
        replyTo: discordComment.replyTo,
        isModerated: false
      };

      // Store comment
      await this.storeContentComment(contentComment);

      return {
        success: true,
        comment: contentComment
      };
    } catch (error) {
      console.error('Error syncing comment from Discord:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync from Discord'
      };
    }
  }

  /**
   * Get comments for content with Discord sync
   */
  public async getContentComments(
    contentId: string,
    includeDiscord: boolean = true
  ): Promise<ContentComment[]> {
    try {
      const platformComments = await this.getPlatformComments(contentId);
      
      if (!includeDiscord) {
        return platformComments;
      }

      const syncSettings = await this.getDiscordSyncSettings(contentId);
      if (!syncSettings || !syncSettings.syncEnabled) {
        return platformComments;
      }

      // Get Discord comments
      const discordComments = await this.getDiscordComments(syncSettings.channelId);
      
      // Convert Discord comments to platform format
      const syncedDiscordComments = await Promise.all(
        discordComments.map(discordComment => 
          this.convertDiscordToContentComment(contentId, discordComment)
        )
      );

      // Merge and sort by timestamp
      const allComments = [...platformComments, ...syncedDiscordComments];
      allComments.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      return allComments;
    } catch (error) {
      console.error('Error getting content comments:', error);
      return [];
    }
  }

  /**
   * Disable Discord sync
   */
  public async disableDiscordSync(
    contentId: string,
    userId: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const syncSettings = await this.getDiscordSyncSettings(contentId);
      if (!syncSettings || syncSettings.userId !== userId) {
        return {
          success: false,
          error: 'You do not have permission to disable sync for this content'
        };
      }

      // Update sync settings
      await this.updateDiscordSyncSettings(contentId, {
        syncEnabled: false
      });

      // Send Discord notification about sync deactivation
      await this.sendDiscordSyncDeactivationNotification(
        syncSettings.serverId,
        syncSettings.channelId,
        contentId
      );

      return {
        success: true
      };
    } catch (error) {
      console.error('Error disabling Discord sync:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable Discord sync'
      };
    }
  }

  // Helper methods
  private async checkDiscordPermissions(
    userId: string,
    serverId: string,
    channelId: string
  ): Promise<boolean> {
    try {
      // This would check if user has permission to manage webhooks in the channel
      return true; // Placeholder
    } catch (error) {
      console.error('Error checking Discord permissions:', error);
      return false;
    }
  }

  private async moderateComment(
    content: string,
    filterKeywords: string[]
  ): Promise<boolean> {
    const lowerContent = content.toLowerCase();
    return filterKeywords.some(keyword => 
      lowerContent.includes(keyword.toLowerCase())
    );
  }

  private formatCommentForDiscord(
    comment: ContentComment,
    settings: DiscordSyncSettings
  ): string {
    let message = `**${comment.username}**: ${comment.content}`;
    
    if (settings.showTimestamps) {
      const timestamp = new Date(comment.timestamp).toLocaleString();
      message += `\n*${timestamp}*`;
    }

    if (comment.isModerated) {
      message = `⚠️ *Moderated* ${message}`;
    }

    return message;
  }

  private async sendDiscordMessage(
    channelId: string,
    message: string
  ): Promise<{
    success: boolean;
    messageId?: string;
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.DISCORD_API_URL}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.DISCORD_BOT_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: message
        })
      });

      if (!response.ok) {
        throw new Error(`Discord API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        messageId: data.id
      };
    } catch (error) {
      console.error('Error sending Discord message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send Discord message'
      };
    }
  }

  private determineContentType(contentId: string): 'livestream' | 'course' | 'lesson' {
    // This would determine content type based on content ID
    return 'livestream'; // Placeholder
  }

  private async getUserIdFromDiscordId(discordUserId: string): Promise<string> {
    // This would map Discord user ID to platform user ID
    return `user_${discordUserId}`;
  }

  private async convertDiscordToContentComment(
    contentId: string,
    discordComment: DiscordComment
  ): Promise<ContentComment> {
    return {
      id: `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      contentId,
      contentType: this.determineContentType(contentId),
      userId: await this.getUserIdFromDiscordId(discordComment.userId),
      username: discordComment.username,
      content: discordComment.content,
      timestamp: discordComment.timestamp,
      isDiscordSync: true,
      discordMessageId: discordComment.messageId,
      reactions: discordComment.reactions.map(reaction => ({
        emoji: reaction.emoji,
        count: reaction.count,
        users: reaction.users
      })),
      replyTo: discordComment.replyTo,
      isModerated: false
    };
  }

  // Database methods (placeholders)
  private async storeDiscordSyncSettings(contentId: string, settings: DiscordSyncSettings): Promise<void> {
    console.log('Storing Discord sync settings:', contentId, settings);
  }

  private async getDiscordSyncSettings(contentId: string): Promise<DiscordSyncSettings | null> {
    console.log('Getting Discord sync settings for:', contentId);
    return null;
  }

  private async updateDiscordSyncSettings(contentId: string, updates: Partial<DiscordSyncSettings>): Promise<void> {
    console.log('Updating Discord sync settings:', contentId, updates);
  }

  private async storeContentComment(comment: ContentComment): Promise<void> {
    console.log('Storing content comment:', comment);
  }

  private async getPlatformComments(contentId: string): Promise<ContentComment[]> {
    console.log('Getting platform comments for:', contentId);
    return [];
  }

  private async getDiscordComments(channelId: string): Promise<DiscordComment[]> {
    console.log('Getting Discord comments for channel:', channelId);
    return [];
  }

  private async updateCommentWithDiscordId(commentId: string, discordMessageId: string): Promise<void> {
    console.log('Updating comment with Discord ID:', commentId, discordMessageId);
  }

  private async sendDiscordSyncNotification(
    serverId: string,
    channelId: string,
    contentId: string,
    contentType: string
  ): Promise<void> {
    console.log('Sending Discord sync notification:', serverId, channelId, contentId, contentType);
  }

  private async sendDiscordSyncDeactivationNotification(
    serverId: string,
    channelId: string,
    contentId: string
  ): Promise<void> {
    console.log('Sending Discord sync deactivation notification:', serverId, channelId, contentId);
  }
}

export default DiscordCommentsSyncService;
