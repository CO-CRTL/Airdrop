import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

export interface DiscordVoiceChannel {
  id: string;
  name: string;
  type: number; // 2 = voice channel
  guild_id: string;
  position: number;
  bitrate: number;
  user_limit: number;
  permission_overwrites: any[];
  parent_id?: string;
}

export interface DiscordVoiceState {
  user_id: string;
  channel_id: string;
  session_id: string;
  deaf: boolean;
  mute: boolean;
  self_deaf: boolean;
  self_mute: boolean;
  self_stream: boolean;
  self_video: boolean;
  suppress: boolean;
}

export interface VoiceCallSession {
  id: string;
  channelId: string;
  guildId: string;
  participants: string[];
  isActive: boolean;
  startTime: Date;
  endTime?: Date;
}

class DiscordVoiceService {
  private static instance: DiscordVoiceService;
  private accessToken: string | null = null;
  private voiceSession: VoiceCallSession | null = null;
  private isConnected: boolean = false;
  private currentChannel: DiscordVoiceChannel | null = null;

  // Discord Voice Gateway configuration
  private readonly VOICE_GATEWAY_URL = 'wss://voice-gateway.discord.gg';
  private readonly VOICE_VERSION = 4;
  private readonly VOICE_OPCODES = {
    IDENTIFY: 0,
    SELECT_PROTOCOL: 1,
    READY: 2,
    HEARTBEAT: 3,
    SESSION_DESCRIPTION: 4,
    SPEAKING: 5,
    HEARTBEAT_ACK: 6,
    RESUME: 7,
    HELLO: 8,
    RESUMED: 9,
    CLIENT_DISCONNECT: 13
  };

  private constructor() {}

  public static getInstance(): DiscordVoiceService {
    if (!DiscordVoiceService.instance) {
      DiscordVoiceService.instance = new DiscordVoiceService();
    }
    return DiscordVoiceService.instance;
  }

  /**
   * Initialize voice service with Discord access token
   */
  public initialize(accessToken: string): void {
    this.accessToken = accessToken;
  }

  /**
   * Get available voice channels for a guild
   */
  public async getVoiceChannels(guildId: string): Promise<DiscordVoiceChannel[]> {
    if (!this.accessToken) {
      throw new Error('Voice service not initialized');
    }

    try {
      const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch voice channels: ${response.statusText}`);
      }

      const channels = await response.json();
      return channels.filter((channel: any) => channel.type === 2); // Voice channels
    } catch (error) {
      console.error('Error fetching voice channels:', error);
      return [];
    }
  }

  /**
   * Join a voice channel
   */
  public async joinVoiceChannel(channelId: string, guildId: string): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Voice service not initialized');
    }

    try {
      // Get voice server endpoint
      const voiceServer = await this.getVoiceServerEndpoint(guildId);
      if (!voiceServer) {
        throw new Error('Failed to get voice server endpoint');
      }

      // Create voice session
      this.voiceSession = {
        id: `voice_${Date.now()}`,
        channelId,
        guildId,
        participants: [],
        isActive: true,
        startTime: new Date()
      };

      // Connect to voice gateway
      await this.connectToVoiceGateway(voiceServer);

      this.isConnected = true;
      this.currentChannel = await this.getChannelById(channelId);

      console.log(`Joined voice channel: ${this.currentChannel?.name}`);
      return true;
    } catch (error) {
      console.error('Error joining voice channel:', error);
      return false;
    }
  }

  /**
   * Leave current voice channel
   */
  public async leaveVoiceChannel(): Promise<boolean> {
    try {
      if (this.voiceSession) {
        this.voiceSession.isActive = false;
        this.voiceSession.endTime = new Date();
      }

      // Disconnect from voice gateway
      await this.disconnectFromVoiceGateway();

      this.isConnected = false;
      this.currentChannel = null;
      this.voiceSession = null;

      console.log('Left voice channel');
      return true;
    } catch (error) {
      console.error('Error leaving voice channel:', error);
      return false;
    }
  }

  /**
   * Start voice call with screen sharing
   */
  public async startVoiceCallWithScreenShare(channelId: string, guildId: string): Promise<boolean> {
    try {
      const joined = await this.joinVoiceChannel(channelId, guildId);
      if (!joined) return false;

      // Request screen sharing permissions
      const hasPermission = await this.requestScreenSharePermission();
      if (!hasPermission) {
        console.log('Screen sharing permission denied');
        return false;
      }

      // Start screen sharing
      await this.startScreenShare();

      console.log('Started voice call with screen sharing');
      return true;
    } catch (error) {
      console.error('Error starting voice call with screen share:', error);
      return false;
    }
  }

  /**
   * Start video call
   */
  public async startVideoCall(channelId: string, guildId: string): Promise<boolean> {
    try {
      const joined = await this.joinVoiceChannel(channelId, guildId);
      if (!joined) return false;

      // Request camera permissions
      const hasPermission = await this.requestCameraPermission();
      if (!hasPermission) {
        console.log('Camera permission denied');
        return false;
      }

      // Start video stream
      await this.startVideoStream();

      console.log('Started video call');
      return true;
    } catch (error) {
      console.error('Error starting video call:', error);
      return false;
    }
  }

  /**
   * Mute/unmute microphone
   */
  public async toggleMute(): Promise<boolean> {
    try {
      if (!this.isConnected || !this.voiceSession) {
        throw new Error('Not connected to voice channel');
      }

      // Toggle mute state
      const isMuted = await this.getMuteState();
      await this.setMuteState(!isMuted);

      console.log(`Microphone ${!isMuted ? 'muted' : 'unmuted'}`);
      return !isMuted;
    } catch (error) {
      console.error('Error toggling mute:', error);
      return false;
    }
  }

  /**
   * Mute/unmute camera
   */
  public async toggleVideo(): Promise<boolean> {
    try {
      if (!this.isConnected || !this.voiceSession) {
        throw new Error('Not connected to voice channel');
      }

      // Toggle video state
      const isVideoOn = await this.getVideoState();
      await this.setVideoState(!isVideoOn);

      console.log(`Camera ${!isVideoOn ? 'turned on' : 'turned off'}`);
      return !isVideoOn;
    } catch (error) {
      console.error('Error toggling video:', error);
      return false;
    }
  }

  /**
   * Get current voice session info
   */
  public getCurrentSession(): VoiceCallSession | null {
    return this.voiceSession;
  }

  /**
   * Check if connected to voice channel
   */
  public isConnectedToVoice(): boolean {
    return this.isConnected && this.voiceSession?.isActive === true;
  }

  /**
   * Get current voice channel
   */
  public getCurrentChannel(): DiscordVoiceChannel | null {
    return this.currentChannel;
  }

  // Private methods

  private async getVoiceServerEndpoint(guildId: string): Promise<any> {
    try {
      const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/voice-regions`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get voice regions');
      }

      const regions = await response.json();
      return regions[0]; // Return first available region
    } catch (error) {
      console.error('Error getting voice server endpoint:', error);
      return null;
    }
  }

  private async connectToVoiceGateway(voiceServer: any): Promise<void> {
    // This would implement the Discord Voice Gateway protocol
    // For now, we'll simulate the connection
    console.log('Connecting to Discord Voice Gateway...');
    
    // In a real implementation, you would:
    // 1. Establish WebSocket connection to voice gateway
    // 2. Send identify payload
    // 3. Handle voice gateway events
    // 4. Set up audio/video streaming
  }

  private async disconnectFromVoiceGateway(): Promise<void> {
    // Disconnect from voice gateway
    console.log('Disconnecting from Discord Voice Gateway...');
  }

  private async getChannelById(channelId: string): Promise<DiscordVoiceChannel | null> {
    try {
      const response = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get channel info');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting channel info:', error);
      return null;
    }
  }

  private async requestScreenSharePermission(): Promise<boolean> {
    if (Platform.OS === 'web') {
      try {
        // Request screen sharing permission
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        
        // If we get here, permission was granted
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch (error) {
        console.error('Screen sharing permission denied:', error);
        return false;
      }
    } else {
      // For mobile, we'd need to implement native screen recording
      console.log('Screen sharing not supported on mobile yet');
      return false;
    }
  }

  private async requestCameraPermission(): Promise<boolean> {
    if (Platform.OS === 'web') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch (error) {
        console.error('Camera permission denied:', error);
        return false;
      }
    } else {
      // For mobile, we'd use expo-camera or similar
      console.log('Camera permission request not implemented for mobile yet');
      return false;
    }
  }

  private async startScreenShare(): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        
        // Send screen share stream to voice gateway
        console.log('Screen sharing started');
        
        // Store stream for later cleanup
        (this as any).screenShareStream = stream;
      } catch (error) {
        console.error('Error starting screen share:', error);
        throw error;
      }
    }
  }

  private async startVideoStream(): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        
        // Send video stream to voice gateway
        console.log('Video stream started');
        
        // Store stream for later cleanup
        (this as any).videoStream = stream;
      } catch (error) {
        console.error('Error starting video stream:', error);
        throw error;
      }
    }
  }

  private async getMuteState(): Promise<boolean> {
    // This would check the current mute state from the voice gateway
    return false; // Placeholder
  }

  private async setMuteState(muted: boolean): Promise<void> {
    // This would send mute/unmute command to voice gateway
    console.log(`Setting mute state to: ${muted}`);
  }

  private async getVideoState(): Promise<boolean> {
    // This would check the current video state from the voice gateway
    return false; // Placeholder
  }

  private async setVideoState(videoOn: boolean): Promise<void> {
    // This would send video on/off command to voice gateway
    console.log(`Setting video state to: ${videoOn}`);
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    if ((this as any).screenShareStream) {
      (this as any).screenShareStream.getTracks().forEach((track: any) => track.stop());
      (this as any).screenShareStream = null;
    }
    
    if ((this as any).videoStream) {
      (this as any).videoStream.getTracks().forEach((track: any) => track.stop());
      (this as any).videoStream = null;
    }

    this.leaveVoiceChannel();
  }
}

export default DiscordVoiceService.getInstance();
