/**
 * Chat Channel Service
 * Handles channel creation in chats and custom widget screens
 */

export interface ChatChannel {
  channelId: string;
  name: string;
  description?: string;
  type: 'chat' | 'widget_screen' | 'live_stream';
  createdBy: string;
  chatId?: string;
  widgetScreenId?: string;
  streamId?: string;
  members: string[];
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

class ChatChannelService {
  private static instance: ChatChannelService;
  private channels: Map<string, ChatChannel> = new Map();

  private constructor() {}

  public static getInstance(): ChatChannelService {
    if (!ChatChannelService.instance) {
      ChatChannelService.instance = new ChatChannelService();
    }
    return ChatChannelService.instance;
  }

  /**
   * Create a new channel
   */
  public async createChannel(params: {
    name: string;
    description?: string;
    type: 'chat' | 'widget_screen' | 'live_stream';
    createdBy: string;
    chatId?: string;
    widgetScreenId?: string;
    streamId?: string;
    isPrivate?: boolean;
  }): Promise<ChatChannel> {
    const channelId = `channel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const channel: ChatChannel = {
      channelId,
      name: params.name,
      description: params.description,
      type: params.type,
      createdBy: params.createdBy,
      chatId: params.chatId,
      widgetScreenId: params.widgetScreenId,
      streamId: params.streamId,
      members: [params.createdBy],
      isPrivate: params.isPrivate || false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.channels.set(channelId, channel);
    return channel;
  }

  /**
   * Get channel by ID
   */
  public getChannel(channelId: string): ChatChannel | null {
    return this.channels.get(channelId) || null;
  }

  /**
   * Get channels for a user
   */
  public getUserChannels(userId: string): ChatChannel[] {
    return Array.from(this.channels.values()).filter(
      channel => channel.members.includes(userId)
    );
  }

  /**
   * Join a channel
   */
  public async joinChannel(channelId: string, userId: string): Promise<boolean> {
    const channel = this.channels.get(channelId);
    if (!channel) {
      return false;
    }

    if (!channel.members.includes(userId)) {
      channel.members.push(userId);
      channel.updatedAt = new Date();
    }

    return true;
  }

  /**
   * Leave a channel
   */
  public async leaveChannel(channelId: string, userId: string): Promise<boolean> {
    const channel = this.channels.get(channelId);
    if (!channel) {
      return false;
    }

    channel.members = channel.members.filter(id => id !== userId);
    channel.updatedAt = new Date();

    return true;
  }

  /**
   * Delete a channel
   */
  public async deleteChannel(channelId: string, userId: string): Promise<boolean> {
    const channel = this.channels.get(channelId);
    if (!channel) {
      return false;
    }

    if (channel.createdBy !== userId) {
      return false; // Only creator can delete
    }

    this.channels.delete(channelId);
    return true;
  }
}

export default ChatChannelService.getInstance();


