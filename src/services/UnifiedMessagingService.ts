/**
 * Unified Messaging Service
 * Aggregates messages from all platforms into one system
 */

export interface UnifiedMessage {
  id: string;
  platform: 'discord' | 'telegram' | 'slack' | 'twitter' | 'reddit' | 'native' | 'email' | 'snapchat';
  channelId: string;
  channelName: string;
  channelType: 'dm' | 'group' | 'server' | 'thread' | 'email';
  sender: {
    id: string;
    name: string;
    avatar: string;
    platform: string;
    verified: boolean;
    isBot: boolean;
  };
  content: {
    text?: string;
    attachments?: MessageAttachment[];
    embeds?: MessageEmbed[];
    reactions?: MessageReaction[];
    mentions?: MessageMention[];
  };
  timestamp: Date;
  editedAt?: Date;
  deletedAt?: Date;
  isRead: boolean;
  isStarred: boolean;
  isPinned: boolean;
  replyTo?: string;
  threadId?: string;
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  metadata: {
    platformMessageId: string;
    platformChannelId: string;
    platformGuildId?: string;
    platformThreadId?: string;
    platformUserId: string;
    platformUsername: string;
    platformDisplayName: string;
    platformAvatarUrl: string;
    platformVerified: boolean;
    platformBot: boolean;
    platformPremium: boolean;
    platformNitro: boolean;
    platformBooster: boolean;
    platformModerator: boolean;
    platformAdmin: boolean;
    platformOwner: boolean;
  };
}

export interface MessageAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  mimeType: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number;
  platform: string;
}

export interface MessageEmbed {
  id: string;
  title?: string;
  description?: string;
  url?: string;
  color?: string;
  thumbnail?: {
    url: string;
    width?: number;
    height?: number;
  };
  image?: {
    url: string;
    width?: number;
    height?: number;
  };
  author?: {
    name: string;
    url?: string;
    iconUrl?: string;
  };
  footer?: {
    text: string;
    iconUrl?: string;
  };
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  timestamp?: Date;
  platform: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  users: string[];
  platform: string;
}

export interface MessageMention {
  type: 'user' | 'role' | 'channel' | 'everyone' | 'here';
  id: string;
  name: string;
  platform: string;
}

export interface UnifiedChannel {
  id: string;
  platform: string;
  name: string;
  type: 'dm' | 'group' | 'server' | 'thread' | 'email';
  description?: string;
  icon?: string;
  isPrivate: boolean;
  isArchived: boolean;
  isMuted: boolean;
  isPinned: boolean;
  lastMessage?: UnifiedMessage;
  unreadCount: number;
  memberCount?: number;
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  metadata: {
    platformChannelId: string;
    platformGuildId?: string;
    platformCategoryId?: string;
    platformParentId?: string;
    platformTopic?: string;
    platformNsfw: boolean;
    platformSlowmode: number;
    platformBitrate?: number;
    platformUserLimit?: number;
    platformPosition: number;
    platformPermissions: string[];
  };
}

export interface MessageSearchResult {
  messages: UnifiedMessage[];
  totalResults: number;
  nextPageToken?: string;
  platformBreakdown: { [platform: string]: number };
  channelBreakdown: { [channelId: string]: number };
}

export interface MessagingStats {
  totalMessages: number;
  messagesByPlatform: { [platform: string]: number };
  messagesByChannel: { [channelId: string]: number };
  unreadMessages: number;
  starredMessages: number;
  pinnedMessages: number;
  totalChannels: number;
  activeChannels: number;
  mostActiveChannel: string;
  mostActivePlatform: string;
}

class UnifiedMessagingService {
  private static instance: UnifiedMessagingService;
  private messages: Map<string, UnifiedMessage> = new Map();
  private channels: Map<string, UnifiedChannel> = new Map();
  private userChannels: Map<string, string[]> = new Map();
  private platformConnections: Map<string, boolean> = new Map();

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): UnifiedMessagingService {
    if (!UnifiedMessagingService.instance) {
      UnifiedMessagingService.instance = new UnifiedMessagingService();
    }
    return UnifiedMessagingService.instance;
  }

  /**
   * Initialize the messaging service
   */
  private initializeService(): void {
    console.log('Unified Messaging Service initialized');
    this.initializePlatformConnections();
    // Sample data removed - services will populate with real data
  }

  /**
   * Initialize platform connections
   */
  private initializePlatformConnections(): void {
    const platforms = ['discord', 'telegram', 'slack', 'twitter', 'reddit', 'native', 'email', 'snapchat'];
    platforms.forEach(platform => {
      this.platformConnections.set(platform, true);
    });
  }

  /**
   * Create sample data for demonstration - REMOVED, will be populated by real services
   */
  private createSampleData_DEPRECATED(): void {
    // Sample channels
    const sampleChannels = [
      {
        id: 'discord_general',
        platform: 'discord',
        name: 'General',
        type: 'server',
        description: 'General discussion channel',
        icon: '💬',
        isPrivate: false,
        isArchived: false,
        isMuted: false,
        isPinned: true,
        unreadCount: 5,
        memberCount: 150,
        platformRank: 'platinum',
        trustScore: 85,
        metadata: {
          platformChannelId: '123456789',
          platformGuildId: '987654321',
          platformTopic: 'General discussion for the community',
          platformNsfw: false,
          platformSlowmode: 0,
          platformPosition: 0,
          platformPermissions: ['SEND_MESSAGES', 'READ_MESSAGE_HISTORY']
        }
      },
      {
        id: 'telegram_group',
        platform: 'telegram',
        name: 'Crypto Discussion',
        type: 'group',
        description: 'Discussion about cryptocurrency and blockchain',
        icon: '₿',
        isPrivate: false,
        isArchived: false,
        isMuted: false,
        isPinned: false,
        unreadCount: 12,
        memberCount: 89,
        platformRank: 'gold',
        trustScore: 80,
        metadata: {
          platformChannelId: '-1001234567890',
          platformTopic: 'Crypto and blockchain discussion',
          platformNsfw: false,
          platformSlowmode: 0,
          platformPosition: 0,
          platformPermissions: ['SEND_MESSAGES']
        }
      },
      {
        id: 'slack_work',
        platform: 'slack',
        name: 'work-general',
        type: 'server',
        description: 'Work-related discussions',
        icon: '💼',
        isPrivate: false,
        isArchived: false,
        isMuted: false,
        isPinned: true,
        unreadCount: 3,
        memberCount: 25,
        platformRank: 'silver',
        trustScore: 70,
        metadata: {
          platformChannelId: 'C1234567890',
          platformGuildId: 'T1234567890',
          platformTopic: 'General work discussions',
          platformNsfw: false,
          platformSlowmode: 0,
          platformPosition: 0,
          platformPermissions: ['SEND_MESSAGES', 'READ_MESSAGE_HISTORY']
        }
      }
    ];

    sampleChannels.forEach(channel => {
      this.channels.set(channel.id, channel as UnifiedChannel);
    });

    // Sample messages
    const sampleMessages = [
      {
        id: 'msg_1',
        platform: 'discord',
        channelId: 'discord_general',
        channelName: 'General',
        channelType: 'server',
        sender: {
          id: 'user_1',
          name: 'John Doe',
          avatar: 'https://via.placeholder.com/40x40?text=JD',
          platform: 'discord',
          verified: true,
          isBot: false
        },
        content: {
          text: 'Hey everyone! How is the new platform working for you?',
          attachments: [],
          embeds: [],
          reactions: [
            { emoji: '👍', count: 5, users: ['user_2', 'user_3', 'user_4', 'user_5', 'user_6'], platform: 'discord' },
            { emoji: '❤️', count: 2, users: ['user_7', 'user_8'], platform: 'discord' }
          ],
          mentions: []
        },
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
        isRead: false,
        isStarred: false,
        isPinned: false,
        platformRank: 'platinum',
        trustScore: 85,
        metadata: {
          platformMessageId: '1234567890123456789',
          platformChannelId: '123456789',
          platformGuildId: '987654321',
          platformUserId: '123456789012345678',
          platformUsername: 'johndoe',
          platformDisplayName: 'John Doe',
          platformAvatarUrl: 'https://via.placeholder.com/40x40?text=JD',
          platformVerified: true,
          platformBot: false,
          platformPremium: true,
          platformNitro: true,
          platformBooster: false,
          platformModerator: false,
          platformAdmin: false,
          platformOwner: false
        }
      },
      {
        id: 'msg_2',
        platform: 'telegram',
        channelId: 'telegram_group',
        channelName: 'Crypto Discussion',
        channelType: 'group',
        sender: {
          id: 'user_2',
          name: 'Crypto Enthusiast',
          avatar: 'https://via.placeholder.com/40x40?text=CE',
          platform: 'telegram',
          verified: false,
          isBot: false
        },
        content: {
          text: 'The new PY token burning mechanism is really interesting! 🔥',
          attachments: [],
          embeds: [],
          reactions: [
            { emoji: '🔥', count: 8, users: ['user_1', 'user_3', 'user_4', 'user_5', 'user_6', 'user_7', 'user_8', 'user_9'], platform: 'telegram' }
          ],
          mentions: []
        },
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
        isRead: false,
        isStarred: true,
        isPinned: false,
        platformRank: 'gold',
        trustScore: 80,
        metadata: {
          platformMessageId: '12345',
          platformChannelId: '-1001234567890',
          platformUserId: '987654321',
          platformUsername: 'crypto_enthusiast',
          platformDisplayName: 'Crypto Enthusiast',
          platformAvatarUrl: 'https://via.placeholder.com/40x40?text=CE',
          platformVerified: false,
          platformBot: false,
          platformPremium: false,
          platformNitro: false,
          platformBooster: false,
          platformModerator: false,
          platformAdmin: false,
          platformOwner: false
        }
      }
    ];

    sampleMessages.forEach(message => {
      this.messages.set(message.id, message as UnifiedMessage);
    });
  }

  /**
   * Search messages across all platforms
   */
  public async searchMessages(
    query: string,
    platforms?: string[],
    channels?: string[],
    userId?: string,
    limit: number = 50
  ): Promise<MessageSearchResult> {
    try {
      let filteredMessages = Array.from(this.messages.values());

      // Filter by platforms
      if (platforms && platforms.length > 0) {
        filteredMessages = filteredMessages.filter(msg => platforms.includes(msg.platform));
      }

      // Filter by channels
      if (channels && channels.length > 0) {
        filteredMessages = filteredMessages.filter(msg => channels.includes(msg.channelId));
      }

      // Filter by user
      if (userId) {
        filteredMessages = filteredMessages.filter(msg => msg.sender.id === userId);
      }

      // Search by query
      if (query.trim()) {
        const searchQuery = query.toLowerCase();
        filteredMessages = filteredMessages.filter(msg => 
          msg.content.text?.toLowerCase().includes(searchQuery) ||
          msg.sender.name.toLowerCase().includes(searchQuery) ||
          msg.channelName.toLowerCase().includes(searchQuery)
        );
      }

      // Sort by timestamp (newest first)
      filteredMessages.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      // Calculate breakdowns
      const platformBreakdown = this.calculatePlatformBreakdown(filteredMessages);
      const channelBreakdown = this.calculateChannelBreakdown(filteredMessages);

      return {
        messages: filteredMessages.slice(0, limit),
        totalResults: filteredMessages.length,
        platformBreakdown,
        channelBreakdown
      };

    } catch (error) {
      console.error('Search messages error:', error);
      throw new Error('Failed to search messages');
    }
  }

  /**
   * Get messages for a channel
   */
  public async getChannelMessages(
    channelId: string,
    limit: number = 50,
    before?: string
  ): Promise<UnifiedMessage[]> {
    try {
      let messages = Array.from(this.messages.values())
        .filter(msg => msg.channelId === channelId)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      // Apply pagination
      if (before) {
        const beforeMessage = this.messages.get(before);
        if (beforeMessage) {
          messages = messages.filter(msg => msg.timestamp < beforeMessage.timestamp);
        }
      }

      return messages.slice(0, limit);

    } catch (error) {
      console.error('Get channel messages error:', error);
      throw new Error('Failed to get channel messages');
    }
  }

  /**
   * Send a message
   */
  public async sendMessage(
    channelId: string,
    content: string,
    senderId: string,
    senderName: string,
    platform: string,
    attachments?: MessageAttachment[],
    replyTo?: string
  ): Promise<{
    success: boolean;
    messageId?: string;
    error?: string;
  }> {
    try {
      const channel = this.channels.get(channelId);
      if (!channel) {
        return { success: false, error: 'Channel not found' };
      }

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const message: UnifiedMessage = {
        id: messageId,
        platform: platform as any,
        channelId,
        channelName: channel.name,
        channelType: channel.type,
        sender: {
          id: senderId,
          name: senderName,
          avatar: `https://via.placeholder.com/40x40?text=${senderName.charAt(0)}`,
          platform,
          verified: false,
          isBot: false
        },
        content: {
          text: content,
          attachments: attachments || [],
          embeds: [],
          reactions: [],
          mentions: this.extractMentions(content)
        },
        timestamp: new Date(),
        isRead: false,
        isStarred: false,
        isPinned: false,
        replyTo,
        platformRank: channel.platformRank,
        trustScore: channel.trustScore,
        metadata: {
          platformMessageId: messageId,
          platformChannelId: channel.metadata.platformChannelId,
          platformGuildId: channel.metadata.platformGuildId,
          platformUserId: senderId,
          platformUsername: senderName.toLowerCase().replace(/\s+/g, '_'),
          platformDisplayName: senderName,
          platformAvatarUrl: `https://via.placeholder.com/40x40?text=${senderName.charAt(0)}`,
          platformVerified: false,
          platformBot: false,
          platformPremium: false,
          platformNitro: false,
          platformBooster: false,
          platformModerator: false,
          platformAdmin: false,
          platformOwner: false
        }
      };

      this.messages.set(messageId, message);

      // Update channel's last message
      channel.lastMessage = message;
      this.channels.set(channelId, channel);

      return {
        success: true,
        messageId
      };

    } catch (error) {
      console.error('Send message error:', error);
      return {
        success: false,
        error: 'Failed to send message'
      };
    }
  }

  /**
   * Extract mentions from message content
   */
  private extractMentions(content: string): MessageMention[] {
    const mentions: MessageMention[] = [];
    
    // Extract @mentions
    const userMentions = content.match(/@(\w+)/g);
    if (userMentions) {
      userMentions.forEach(mention => {
        mentions.push({
          type: 'user',
          id: mention.substring(1),
          name: mention,
          platform: 'native'
        });
      });
    }

    // Extract #channel mentions
    const channelMentions = content.match(/#(\w+)/g);
    if (channelMentions) {
      channelMentions.forEach(mention => {
        mentions.push({
          type: 'channel',
          id: mention.substring(1),
          name: mention,
          platform: 'native'
        });
      });
    }

    return mentions;
  }

  /**
   * Get user's channels
   */
  public async getUserChannels(userId: string): Promise<UnifiedChannel[]> {
    try {
      const userChannelIds = this.userChannels.get(userId) || [];
      const allChannels = Array.from(this.channels.values());
      
      // For demo purposes, return all channels
      // In reality, this would filter based on user's access
      return allChannels.sort((a, b) => {
        // Sort by pinned first, then by last message time
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0);
      });

    } catch (error) {
      console.error('Get user channels error:', error);
      throw new Error('Failed to get user channels');
    }
  }

  /**
   * Mark message as read
   */
  public async markMessageAsRead(messageId: string): Promise<boolean> {
    try {
      const message = this.messages.get(messageId);
      if (message) {
        message.isRead = true;
        this.messages.set(messageId, message);
        return true;
      }
      return false;

    } catch (error) {
      console.error('Mark message as read error:', error);
      return false;
    }
  }

  /**
   * Star/unstar message
   */
  public async toggleMessageStar(messageId: string): Promise<boolean> {
    try {
      const message = this.messages.get(messageId);
      if (message) {
        message.isStarred = !message.isStarred;
        this.messages.set(messageId, message);
        return message.isStarred;
      }
      return false;

    } catch (error) {
      console.error('Toggle message star error:', error);
      return false;
    }
  }

  /**
   * Pin/unpin message
   */
  public async toggleMessagePin(messageId: string): Promise<boolean> {
    try {
      const message = this.messages.get(messageId);
      if (message) {
        message.isPinned = !message.isPinned;
        this.messages.set(messageId, message);
        return message.isPinned;
      }
      return false;

    } catch (error) {
      console.error('Toggle message pin error:', error);
      return false;
    }
  }

  /**
   * Add reaction to message
   */
  public async addReaction(
    messageId: string,
    emoji: string,
    userId: string
  ): Promise<boolean> {
    try {
      const message = this.messages.get(messageId);
      if (!message) return false;

      const existingReaction = message.content.reactions?.find(r => r.emoji === emoji);
      if (existingReaction) {
        if (!existingReaction.users.includes(userId)) {
          existingReaction.users.push(userId);
          existingReaction.count += 1;
        }
      } else {
        if (!message.content.reactions) {
          message.content.reactions = [];
        }
        message.content.reactions.push({
          emoji,
          count: 1,
          users: [userId],
          platform: message.platform
        });
      }

      this.messages.set(messageId, message);
      return true;

    } catch (error) {
      console.error('Add reaction error:', error);
      return false;
    }
  }

  /**
   * Calculate platform breakdown
   */
  private calculatePlatformBreakdown(messages: UnifiedMessage[]): { [platform: string]: number } {
    const breakdown: { [platform: string]: number } = {};
    messages.forEach(msg => {
      breakdown[msg.platform] = (breakdown[msg.platform] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Calculate channel breakdown
   */
  private calculateChannelBreakdown(messages: UnifiedMessage[]): { [channelId: string]: number } {
    const breakdown: { [channelId: string]: number } = {};
    messages.forEach(msg => {
      breakdown[msg.channelId] = (breakdown[msg.channelId] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Get messaging statistics
   */
  public getMessagingStats(): MessagingStats {
    const allMessages = Array.from(this.messages.values());
    const allChannels = Array.from(this.channels.values());

    const messagesByPlatform = this.calculatePlatformBreakdown(allMessages);
    const messagesByChannel = this.calculateChannelBreakdown(allMessages);

    const unreadMessages = allMessages.filter(msg => !msg.isRead).length;
    const starredMessages = allMessages.filter(msg => msg.isStarred).length;
    const pinnedMessages = allMessages.filter(msg => msg.isPinned).length;

    const mostActiveChannel = Object.keys(messagesByChannel).reduce((a, b) => 
      messagesByChannel[a] > messagesByChannel[b] ? a : b, 'none'
    );

    const mostActivePlatform = Object.keys(messagesByPlatform).reduce((a, b) => 
      messagesByPlatform[a] > messagesByPlatform[b] ? a : b, 'none'
    );

    return {
      totalMessages: allMessages.length,
      messagesByPlatform,
      messagesByChannel,
      unreadMessages,
      starredMessages,
      pinnedMessages,
      totalChannels: allChannels.length,
      activeChannels: allChannels.filter(ch => ch.unreadCount > 0).length,
      mostActiveChannel,
      mostActivePlatform
    };
  }

  /**
   * Get starred messages
   */
  public getStarredMessages(): UnifiedMessage[] {
    return Array.from(this.messages.values())
      .filter(msg => msg.isStarred)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get pinned messages for channel
   */
  public getPinnedMessages(channelId: string): UnifiedMessage[] {
    return Array.from(this.messages.values())
      .filter(msg => msg.channelId === channelId && msg.isPinned)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Connect to platform
   */
  public async connectPlatform(platform: string): Promise<boolean> {
    try {
      this.platformConnections.set(platform, true);
      console.log(`Connected to ${platform}`);
      return true;

    } catch (error) {
      console.error(`Connect to ${platform} error:`, error);
      return false;
    }
  }

  /**
   * Disconnect from platform
   */
  public async disconnectPlatform(platform: string): Promise<boolean> {
    try {
      this.platformConnections.set(platform, false);
      console.log(`Disconnected from ${platform}`);
      return true;

    } catch (error) {
      console.error(`Disconnect from ${platform} error:`, error);
      return false;
    }
  }

  /**
   * Get platform connection status
   */
  public getPlatformConnectionStatus(platform: string): boolean {
    return this.platformConnections.get(platform) || false;
  }

  /**
   * Get all connected platforms
   */
  public getConnectedPlatforms(): string[] {
    return Array.from(this.platformConnections.entries())
      .filter(([_, connected]) => connected)
      .map(([platform, _]) => platform);
  }

  /**
   * Sync Snapchat messages into unified system
   */
  public async syncSnapchatMessages(snapchatMessages: any[]): Promise<{ success: boolean; synced: number }> {
    try {
      let syncedCount = 0;
      
      for (const snapMsg of snapchatMessages) {
        // Create channel for conversation if it doesn't exist
        const channelId = `snapchat_${snapMsg.conversationId}`;
        if (!this.channels.has(channelId)) {
          const channel: UnifiedChannel = {
            id: channelId,
            platform: 'snapchat',
            name: snapMsg.to?.username || 'Snapchat Chat',
            type: 'dm',
            isPrivate: true,
            isArchived: false,
            isMuted: false,
            isPinned: false,
            unreadCount: snapMsg.isRead ? 0 : 1,
            platformRank: 'bronze',
            trustScore: 50,
            metadata: {
              platformChannelId: snapMsg.conversationId,
              platformNsfw: false,
              platformSlowmode: 0,
              platformPosition: 0,
              platformPermissions: []
            }
          };
          this.channels.set(channelId, channel);
        }

        // Convert Snapchat message to UnifiedMessage
        const unifiedMessage: UnifiedMessage = {
          id: snapMsg.id,
          platform: 'snapchat',
          channelId,
          channelName: snapMsg.to?.username || 'Snapchat Chat',
          channelType: 'dm',
          sender: {
            id: snapMsg.from.id,
            name: snapMsg.from.username,
            avatar: snapMsg.from.avatarUrl || `https://via.placeholder.com/40x40?text=${snapMsg.from.username.charAt(0)}`,
            platform: 'snapchat',
            verified: false,
            isBot: false
          },
          content: {
            text: snapMsg.content.text,
            attachments: snapMsg.content.imageUrl ? [{
              id: `snap_${snapMsg.id}`,
              name: 'Snap Image',
              url: snapMsg.content.imageUrl,
              size: 0,
              type: 'image',
              mimeType: 'image/jpeg',
              platform: 'snapchat'
            }] : [],
            embeds: [],
            reactions: [],
            mentions: []
          },
          timestamp: new Date(snapMsg.timestamp),
          isRead: snapMsg.isRead,
          isStarred: false,
          isPinned: false,
          platformRank: 'bronze',
          trustScore: 50,
          metadata: {
            platformMessageId: snapMsg.id,
            platformChannelId: snapMsg.conversationId,
            platformUserId: snapMsg.from.id,
            platformUsername: snapMsg.from.username,
            platformDisplayName: snapMsg.from.username,
            platformAvatarUrl: snapMsg.from.avatarUrl || '',
            platformVerified: false,
            platformBot: false,
            platformPremium: false,
            platformNitro: false,
            platformBooster: false,
            platformModerator: false,
            platformAdmin: false,
            platformOwner: false
          }
        };

        this.messages.set(snapMsg.id, unifiedMessage);
        syncedCount++;
      }

      return { success: true, synced: syncedCount };
    } catch (error) {
      console.error('Error syncing Snapchat messages:', error);
      return { success: false, synced: 0 };
    }
  }
}

export default UnifiedMessagingService;
