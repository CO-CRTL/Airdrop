import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface DiscordStream {
  id: string;
  userId: string;
  username: string;
  title: string;
  description?: string;
  category: 'gaming' | 'music' | 'art' | 'education' | 'other';
  startTime: string;
  endTime?: string;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  viewerCount: number;
  maxViewers: number;
  duration: number; // in seconds
  discordChannelId?: string;
  discordGuildId?: string;
  streamUrl: string;
  thumbnailUrl?: string;
  isScreenShare: boolean;
  isGamingContent: boolean;
  gameTitle?: string;
  tags: string[];
  earnings: {
    totalDonations: number;
    totalEcommerce: number;
    totalEarnings: number;
  };
  chatEnabled: boolean;
  donationsEnabled: boolean;
  ecommerceEnabled: boolean;
}

export interface DiscordBotValue {
  botId: string;
  botName: string;
  serverId: string;
  serverName: string;
  totalValueGenerated: number;
  totalValueADA: number;
  totalValueBTC: number;
  totalInteractions: number;
  totalCommands: number;
  totalUsers: number;
  averageValuePerUser: number;
  averageValuePerCommand: number;
  topCommands: { command: string; usage: number; value: number }[];
  monthlyValue: { month: string; value: number }[];
  lastUpdated: string;
  isActive: boolean;
  uptime: number; // in seconds
  errorRate: number; // percentage
}

export interface DiscordStreamingSettings {
  userId: string;
  enableDiscordStreaming: boolean;
  autoShareToDiscord: boolean;
  discordWebhookUrl?: string;
  discordChannelId?: string;
  discordGuildId?: string;
  shareGamingContent: boolean;
  shareScreenShare: boolean;
  shareArtContent: boolean;
  shareMusicContent: boolean;
  shareEducationContent: boolean;
  autoPostUpdates: boolean;
  includeEarnings: boolean;
  includeViewerCount: boolean;
  includeDuration: boolean;
}

class DiscordStreamingService {
  private static instance: DiscordStreamingService;
  private readonly STORAGE_KEY = 'discord_streams';
  private readonly BOT_VALUE_KEY = 'discord_bot_value';
  private readonly SETTINGS_KEY = 'discord_streaming_settings';

  // Discord streaming limits
  private readonly MAX_STREAM_DURATION = 8 * 60 * 60; // 8 hours
  private readonly MAX_CONCURRENT_STREAMS = 1;
  private readonly MAX_VIEWERS_PER_STREAM = 1000;

  private constructor() {}

  public static getInstance(): DiscordStreamingService {
    if (!DiscordStreamingService.instance) {
      DiscordStreamingService.instance = new DiscordStreamingService();
    }
    return DiscordStreamingService.instance;
  }

  /**
   * Start Discord streaming
   */
  public async startDiscordStream(
    title: string,
    description?: string,
    category: DiscordStream['category'] = 'other',
    tags: string[] = [],
    isScreenShare: boolean = false,
    isGamingContent: boolean = false,
    gameTitle?: string
  ): Promise<DiscordStream> {
    try {
      const user = await getCurrentUser();
      const settings = await this.getDiscordStreamingSettings();
      
      if (!settings.enableDiscordStreaming) {
        throw new Error('Discord streaming is disabled');
      }

      // Check if user already has an active stream
      const activeStreams = await this.getActiveDiscordStreams();
      const userActiveStream = activeStreams.find(stream => stream.userId === user.userId);
      
      if (userActiveStream) {
        throw new Error('You already have an active Discord stream');
      }

      const discordStream: DiscordStream = {
        id: `discord_stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: user.userId,
        username: user.username || 'Anonymous',
        title,
        description,
        category,
        startTime: new Date().toISOString(),
        status: 'live',
        viewerCount: 0,
        maxViewers: 0,
        duration: 0,
        discordChannelId: settings.discordChannelId,
        discordGuildId: settings.discordGuildId,
        streamUrl: `rtmp://discord-stream.example.com/live/${user.userId}`,
        isScreenShare,
        isGamingContent,
        gameTitle,
        tags,
        earnings: {
          totalDonations: 0,
          totalEcommerce: 0,
          totalEarnings: 0
        },
        chatEnabled: true,
        donationsEnabled: true,
        ecommerceEnabled: true
      };

      await this.storeDiscordStream(discordStream);
      
      // Auto-share to Discord if enabled
      if (settings.autoShareToDiscord) {
        await this.shareStreamToDiscord(discordStream);
      }
      
      return discordStream;
    } catch (error) {
      console.error('Error starting Discord stream:', error);
      throw error;
    }
  }

  /**
   * End Discord stream
   */
  public async endDiscordStream(streamId: string): Promise<void> {
    try {
      const discordStream = await this.getDiscordStream(streamId);
      if (!discordStream) {
        throw new Error('Stream not found');
      }

      if (discordStream.status !== 'live') {
        throw new Error('Stream is not active');
      }

      const endTime = new Date().toISOString();
      const duration = Math.floor((new Date(endTime).getTime() - new Date(discordStream.startTime).getTime()) / 1000);

      discordStream.endTime = endTime;
      discordStream.status = 'ended';
      discordStream.duration = duration;

      await this.storeDiscordStream(discordStream);
      
      // Post stream summary to Discord
      await this.postStreamSummaryToDiscord(discordStream);
    } catch (error) {
      console.error('Error ending Discord stream:', error);
      throw error;
    }
  }

  /**
   * Share stream to Discord
   */
  public async shareStreamToDiscord(stream: DiscordStream): Promise<void> {
    try {
      const settings = await this.getDiscordStreamingSettings();
      
      if (!settings.discordWebhookUrl) {
        throw new Error('Discord webhook URL not configured');
      }

      const embed = {
        title: `🎮 ${stream.title}`,
        description: stream.description || 'Live stream started!',
        color: 0x00ff00,
        fields: [
          {
            name: 'Streamer',
            value: stream.username,
            inline: true
          },
          {
            name: 'Category',
            value: stream.category,
            inline: true
          },
          {
            name: 'Viewers',
            value: stream.viewerCount.toString(),
            inline: true
          }
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: 'Discord Streaming Integration'
        }
      };

      if (stream.isGamingContent && stream.gameTitle) {
        embed.fields.push({
          name: 'Game',
          value: stream.gameTitle,
          inline: true
        });
      }

      if (stream.isScreenShare) {
        embed.fields.push({
          name: 'Type',
          value: 'Screen Share',
          inline: true
        });
      }

      // Send webhook
      await this.sendDiscordWebhook(settings.discordWebhookUrl, {
        content: `🔴 **${stream.username}** is now live!`,
        embeds: [embed]
      });
    } catch (error) {
      console.error('Error sharing stream to Discord:', error);
    }
  }

  /**
   * Post stream summary to Discord
   */
  public async postStreamSummaryToDiscord(stream: DiscordStream): Promise<void> {
    try {
      const settings = await this.getDiscordStreamingSettings();
      
      if (!settings.discordWebhookUrl) {
        return;
      }

      const durationMinutes = Math.floor(stream.duration / 60);
      const durationHours = Math.floor(durationMinutes / 60);
      const durationText = durationHours > 0 
        ? `${durationHours}h ${durationMinutes % 60}m`
        : `${durationMinutes}m`;

      const embed = {
        title: `📊 Stream Summary: ${stream.title}`,
        description: 'Stream has ended. Here are the stats:',
        color: 0x0099ff,
        fields: [
          {
            name: 'Duration',
            value: durationText,
            inline: true
          },
          {
            name: 'Max Viewers',
            value: stream.maxViewers.toString(),
            inline: true
          },
          {
            name: 'Total Earnings',
            value: `${stream.earnings.totalEarnings} ADA`,
            inline: true
          }
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: 'Discord Streaming Integration'
        }
      };

      if (stream.earnings.totalDonations > 0) {
        embed.fields.push({
          name: 'Donations',
          value: `${stream.earnings.totalDonations} ADA`,
          inline: true
        });
      }

      if (stream.earnings.totalEcommerce > 0) {
        embed.fields.push({
          name: 'Ecommerce',
          value: `${stream.earnings.totalEcommerce} ADA`,
          inline: true
        });
      }

      await this.sendDiscordWebhook(settings.discordWebhookUrl, {
        content: `✅ **${stream.username}**'s stream has ended!`,
        embeds: [embed]
      });
    } catch (error) {
      console.error('Error posting stream summary to Discord:', error);
    }
  }

  /**
   * Get Discord bot value tracking
   */
  public async getDiscordBotValue(botId: string): Promise<DiscordBotValue | null> {
    try {
      const key = `${this.BOT_VALUE_KEY}_${botId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting Discord bot value:', error);
      return null;
    }
  }

  /**
   * Update Discord bot value
   */
  public async updateDiscordBotValue(
    botId: string,
    botName: string,
    serverId: string,
    serverName: string,
    valueGenerated: number,
    currency: 'ADA' | 'BTC',
    command: string,
    userId: string
  ): Promise<void> {
    try {
      let botValue = await this.getDiscordBotValue(botId);
      
      if (!botValue) {
        botValue = {
          botId,
          botName,
          serverId,
          serverName,
          totalValueGenerated: 0,
          totalValueADA: 0,
          totalValueBTC: 0,
          totalInteractions: 0,
          totalCommands: 0,
          totalUsers: 0,
          averageValuePerUser: 0,
          averageValuePerCommand: 0,
          topCommands: [],
          monthlyValue: [],
          lastUpdated: new Date().toISOString(),
          isActive: true,
          uptime: 0,
          errorRate: 0
        };
      }

      // Update values
      botValue.totalValueGenerated += valueGenerated;
      botValue.totalInteractions += 1;
      botValue.totalCommands += 1;
      botValue.lastUpdated = new Date().toISOString();

      if (currency === 'ADA') {
        botValue.totalValueADA += valueGenerated;
      } else {
        botValue.totalValueBTC += valueGenerated;
      }

      // Update command usage
      const existingCommand = botValue.topCommands.find(c => c.command === command);
      if (existingCommand) {
        existingCommand.usage += 1;
        existingCommand.value += valueGenerated;
      } else {
        botValue.topCommands.push({
          command,
          usage: 1,
          value: valueGenerated
        });
      }

      // Sort commands by usage
      botValue.topCommands.sort((a, b) => b.usage - a.usage);
      botValue.topCommands = botValue.topCommands.slice(0, 10); // Keep top 10

      // Update averages
      botValue.averageValuePerCommand = botValue.totalValueGenerated / botValue.totalCommands;
      botValue.averageValuePerUser = botValue.totalValueGenerated / Math.max(botValue.totalUsers, 1);

      await this.storeDiscordBotValue(botValue);
    } catch (error) {
      console.error('Error updating Discord bot value:', error);
    }
  }

  /**
   * Get Discord streaming settings
   */
  public async getDiscordStreamingSettings(): Promise<DiscordStreamingSettings> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (data) {
        return JSON.parse(data);
      }

      // Default settings
      const defaultSettings: DiscordStreamingSettings = {
        userId: user.userId,
        enableDiscordStreaming: false,
        autoShareToDiscord: false,
        shareGamingContent: true,
        shareScreenShare: true,
        shareArtContent: true,
        shareMusicContent: true,
        shareEducationContent: true,
        autoPostUpdates: true,
        includeEarnings: true,
        includeViewerCount: true,
        includeDuration: true
      };

      await this.updateDiscordStreamingSettings(defaultSettings);
      return defaultSettings;
    } catch (error) {
      console.error('Error getting Discord streaming settings:', error);
      throw error;
    }
  }

  /**
   * Update Discord streaming settings
   */
  public async updateDiscordStreamingSettings(settings: DiscordStreamingSettings): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(settings));
    } catch (error) {
      console.error('Error updating Discord streaming settings:', error);
      throw error;
    }
  }

  /**
   * Get active Discord streams
   */
  public async getActiveDiscordStreams(): Promise<DiscordStream[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];

      const streams: DiscordStream[] = JSON.parse(data);
      return streams.filter(stream => stream.status === 'live');
    } catch (error) {
      console.error('Error getting active Discord streams:', error);
      return [];
    }
  }

  /**
   * Get Discord stream by ID
   */
  public async getDiscordStream(streamId: string): Promise<DiscordStream | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return null;

      const streams: DiscordStream[] = JSON.parse(data);
      return streams.find(stream => stream.id === streamId) || null;
    } catch (error) {
      console.error('Error getting Discord stream:', error);
      return null;
    }
  }

  /**
   * Send Discord webhook
   */
  private async sendDiscordWebhook(webhookUrl: string, payload: any): Promise<void> {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Discord webhook failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error sending Discord webhook:', error);
    }
  }

  /**
   * Store Discord stream
   */
  private async storeDiscordStream(stream: DiscordStream): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      let streams: DiscordStream[] = data ? JSON.parse(data) : [];
      
      const existingIndex = streams.findIndex(s => s.id === stream.id);
      if (existingIndex >= 0) {
        streams[existingIndex] = stream;
      } else {
        streams.push(stream);
      }
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(streams));
    } catch (error) {
      console.error('Error storing Discord stream:', error);
    }
  }

  /**
   * Store Discord bot value
   */
  private async storeDiscordBotValue(botValue: DiscordBotValue): Promise<void> {
    try {
      const key = `${this.BOT_VALUE_KEY}_${botValue.botId}`;
      await AsyncStorage.setItem(key, JSON.stringify(botValue));
    } catch (error) {
      console.error('Error storing Discord bot value:', error);
    }
  }
}

export default DiscordStreamingService;
