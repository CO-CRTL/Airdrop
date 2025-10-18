export interface LiveStream {
  id: string;
  userId: string;
  username: string;
  title: string;
  description: string;
  category: 'music' | 'talk' | 'gaming' | 'education' | 'entertainment' | 'news' | 'sports';
  isLive: boolean;
  startTime: string;
  endTime?: string;
  viewerCount: number;
  screenType: 'feed' | 'watch' | 'listen';
  streamUrl: string;
  thumbnailUrl?: string;
  tags: string[];
  isRadioChannel: boolean;
  radioChannelId?: string;
  phoneClosedListeners: number; // For Listen algorithm
}

export interface RadioChannel {
  id: string;
  name: string;
  description: string;
  genre: string;
  isLive: boolean;
  currentShow: string;
  dj: string;
  streamUrl: string;
  thumbnailUrl: string;
  listenerCount: number;
  isFree: boolean;
  schedule: RadioSchedule[];
}

export interface RadioSchedule {
  day: string;
  startTime: string;
  endTime: string;
  showName: string;
  dj: string;
}

export interface LiveContentToggle {
  userId: string;
  allowLiveContent: boolean;
  allowRadioChannels: boolean;
  allowUserStreams: boolean;
  preferredCategories: string[];
  blockedUsers: string[];
}

export interface ListenAlgorithmData {
  userId: string;
  phoneClosedTime: number; // Minutes with phone closed
  preferredGenres: string[];
  listeningHistory: string[];
  activeTime: string; // When user is most active
}

class CrossScreenLivestreamService {
  private static instance: CrossScreenLivestreamService;
  
  // Free radio channels integration
  private readonly FREE_RADIO_CHANNELS = [
    {
      id: 'radio_1',
      name: 'AI Peace Radio',
      description: '24/7 AI-generated music for world peace',
      genre: 'ambient',
      isLive: true,
      currentShow: 'Peaceful Vibes',
      dj: 'AI Claude',
      streamUrl: 'https://stream.example.com/peace-radio',
      thumbnailUrl: 'https://example.com/peace-radio.jpg',
      listenerCount: 0,
      isFree: true,
      schedule: []
    },
    {
      id: 'radio_2',
      name: 'Educational Waves',
      description: 'Learning-focused content and discussions',
      genre: 'educational',
      isLive: true,
      currentShow: 'Knowledge Hour',
      dj: 'AI Professor',
      streamUrl: 'https://stream.example.com/edu-radio',
      thumbnailUrl: 'https://example.com/edu-radio.jpg',
      listenerCount: 0,
      isFree: true,
      schedule: []
    },
    {
      id: 'radio_3',
      name: 'Crypto News Radio',
      description: 'Latest crypto and blockchain news',
      genre: 'news',
      isLive: true,
      currentShow: 'Market Update',
      dj: 'AI Analyst',
      streamUrl: 'https://stream.example.com/crypto-radio',
      thumbnailUrl: 'https://example.com/crypto-radio.jpg',
      listenerCount: 0,
      isFree: true,
      schedule: []
    }
  ];
  
  private constructor() {}

  public static getInstance(): CrossScreenLivestreamService {
    if (!CrossScreenLivestreamService.instance) {
      CrossScreenLivestreamService.instance = new CrossScreenLivestreamService();
    }
    return CrossScreenLivestreamService.instance;
  }

  /**
   * Start cross-screen livestream
   */
  public async startCrossScreenStream(
    userId: string,
    streamData: {
      title: string;
      description: string;
      category: string;
      tags: string[];
      screens: ('feed' | 'watch' | 'listen')[];
    }
  ): Promise<{
    success: boolean;
    stream?: LiveStream;
    error?: string;
  }> {
    try {
      const streamId = `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const stream: LiveStream = {
        id: streamId,
        userId,
        username: await this.getUsername(userId),
        title: streamData.title,
        description: streamData.description,
        category: streamData.category as any,
        isLive: true,
        startTime: new Date().toISOString(),
        viewerCount: 0,
        screenType: streamData.screens[0], // Primary screen
        streamUrl: `https://stream.example.com/${streamId}`,
        thumbnailUrl: `https://example.com/thumbnails/${streamId}.jpg`,
        tags: streamData.tags,
        isRadioChannel: false,
        phoneClosedListeners: 0
      };

      // Create stream on all requested screens
      for (const screen of streamData.screens) {
        await this.createStreamOnScreen(streamId, screen, stream);
      }

      // Store stream
      await this.storeStream(stream);

      // Start cross-screen monitoring
      this.startCrossScreenMonitoring(streamId);

      return {
        success: true,
        stream
      };
    } catch (error) {
      console.error('Error starting cross-screen stream:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start stream'
      };
    }
  }

  /**
   * Get live streams for specific screen
   */
  public async getLiveStreamsForScreen(
    screenType: 'feed' | 'watch' | 'listen',
    userId?: string
  ): Promise<LiveStream[]> {
    try {
      let streams = await this.getAllLiveStreams();
      
      // Filter by screen type
      streams = streams.filter(stream => 
        stream.screenType === screenType || 
        stream.screenType === 'feed' // Feed shows all
      );

      // Apply user's live content preferences
      if (userId) {
        const userPreferences = await this.getUserLiveContentToggle(userId);
        if (userPreferences) {
          streams = this.filterStreamsByPreferences(streams, userPreferences);
        }
      }

      // Sort by viewer count and recency
      streams.sort((a, b) => {
        if (a.viewerCount !== b.viewerCount) {
          return b.viewerCount - a.viewerCount;
        }
        return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
      });

      return streams;
    } catch (error) {
      console.error('Error getting live streams for screen:', error);
      return [];
    }
  }

  /**
   * Get radio channels for Listen screen
   */
  public async getRadioChannels(): Promise<RadioChannel[]> {
    try {
      // Return free radio channels
      return this.FREE_RADIO_CHANNELS.map(channel => ({
        ...channel,
        listenerCount: await this.getRadioListenerCount(channel.id)
      }));
    } catch (error) {
      console.error('Error getting radio channels:', error);
      return [];
    }
  }

  /**
   * Get personalized Listen feed based on phone closed status
   */
  public async getPersonalizedListenFeed(
    userId: string,
    phoneClosedMinutes: number
  ): Promise<{
    streams: LiveStream[];
    radioChannels: RadioChannel[];
    algorithm: string;
  }> {
    try {
      const algorithmData = await this.getListenAlgorithmData(userId);
      const allStreams = await this.getAllLiveStreams();
      const radioChannels = await this.getRadioChannels();

      // Algorithm based on phone closed time
      let algorithm = 'balanced';
      let filteredStreams = allStreams.filter(stream => 
        stream.screenType === 'listen' || stream.screenType === 'feed'
      );

      if (phoneClosedMinutes > 60) {
        // User has been away for over an hour - show trending content
        algorithm = 'trending';
        filteredStreams = filteredStreams
          .sort((a, b) => b.viewerCount - a.viewerCount)
          .slice(0, 10);
      } else if (phoneClosedMinutes > 30) {
        // User has been away for 30-60 minutes - show personalized content
        algorithm = 'personalized';
        filteredStreams = this.personalizeStreams(filteredStreams, algorithmData);
      } else {
        // User is active - show live and interactive content
        algorithm = 'live';
        filteredStreams = filteredStreams.filter(stream => 
          stream.isLive && stream.viewerCount > 0
        );
      }

      // Update phone closed listener count for streams
      filteredStreams.forEach(stream => {
        if (phoneClosedMinutes > 30) {
          stream.phoneClosedListeners += 1;
        }
      });

      return {
        streams: filteredStreams,
        radioChannels: radioChannels.filter(channel => channel.isLive),
        algorithm
      };
    } catch (error) {
      console.error('Error getting personalized listen feed:', error);
      return {
        streams: [],
        radioChannels: [],
        algorithm: 'error'
      };
    }
  }

  /**
   * Update live content toggle for user
   */
  public async updateLiveContentToggle(
    userId: string,
    toggle: Partial<LiveContentToggle>
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const currentToggle = await this.getUserLiveContentToggle(userId);
      const updatedToggle: LiveContentToggle = {
        userId,
        allowLiveContent: toggle.allowLiveContent ?? currentToggle?.allowLiveContent ?? true,
        allowRadioChannels: toggle.allowRadioChannels ?? currentToggle?.allowRadioChannels ?? true,
        allowUserStreams: toggle.allowUserStreams ?? currentToggle?.allowUserStreams ?? true,
        preferredCategories: toggle.preferredCategories ?? currentToggle?.preferredCategories ?? [],
        blockedUsers: toggle.blockedUsers ?? currentToggle?.blockedUsers ?? []
      };

      await this.storeLiveContentToggle(updatedToggle);

      return {
        success: true
      };
    } catch (error) {
      console.error('Error updating live content toggle:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update toggle'
      };
    }
  }

  /**
   * Join stream across all screens
   */
  public async joinStream(
    streamId: string,
    userId: string,
    screenType: 'feed' | 'watch' | 'listen'
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const stream = await this.getStream(streamId);
      if (!stream) {
        return {
          success: false,
          error: 'Stream not found'
        };
      }

      // Add viewer to stream
      await this.addViewerToStream(streamId, userId, screenType);

      // Update viewer count
      await this.updateViewerCount(streamId);

      // Start cross-screen popup if user is on different screen
      if (stream.screenType !== screenType) {
        await this.showCrossScreenPopup(streamId, userId, screenType);
      }

      return {
        success: true
      };
    } catch (error) {
      console.error('Error joining stream:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join stream'
      };
    }
  }

  /**
   * Show cross-screen popup for stream
   */
  public async showCrossScreenPopup(
    streamId: string,
    userId: string,
    currentScreen: 'feed' | 'watch' | 'listen'
  ): Promise<void> {
    try {
      const stream = await this.getStream(streamId);
      if (!stream) return;

      // Create popup notification
      const popup = {
        id: `popup_${Date.now()}`,
        streamId,
        userId,
        currentScreen,
        streamTitle: stream.title,
        streamUsername: stream.username,
        streamThumbnail: stream.thumbnailUrl,
        timestamp: new Date().toISOString()
      };

      // Store popup
      await this.storeCrossScreenPopup(popup);

      // Send notification to user
      await this.sendCrossScreenNotification(userId, popup);
    } catch (error) {
      console.error('Error showing cross-screen popup:', error);
    }
  }

  // Helper methods
  private async getUsername(userId: string): Promise<string> {
    // This would query user data
    return `User_${userId.substring(0, 8)}`;
  }

  private async createStreamOnScreen(
    streamId: string,
    screenType: 'feed' | 'watch' | 'listen',
    stream: LiveStream
  ): Promise<void> {
    console.log(`Creating stream ${streamId} on ${screenType} screen`);
  }

  private async storeStream(stream: LiveStream): Promise<void> {
    console.log('Storing stream:', stream);
  }

  private async getAllLiveStreams(): Promise<LiveStream[]> {
    // This would query the database
    return [];
  }

  private async getUserLiveContentToggle(userId: string): Promise<LiveContentToggle | null> {
    // This would query user preferences
    return null;
  }

  private filterStreamsByPreferences(
    streams: LiveStream[],
    preferences: LiveContentToggle
  ): LiveStream[] {
    return streams.filter(stream => {
      if (!preferences.allowLiveContent) return false;
      if (!preferences.allowUserStreams && !stream.isRadioChannel) return false;
      if (!preferences.allowRadioChannels && stream.isRadioChannel) return false;
      if (preferences.blockedUsers.includes(stream.userId)) return false;
      if (preferences.preferredCategories.length > 0 && 
          !preferences.preferredCategories.includes(stream.category)) return false;
      return true;
    });
  }

  private async getListenAlgorithmData(userId: string): Promise<ListenAlgorithmData> {
    // This would query user's listening behavior
    return {
      userId,
      phoneClosedTime: 0,
      preferredGenres: [],
      listeningHistory: [],
      activeTime: '12:00'
    };
  }

  private personalizeStreams(
    streams: LiveStream[],
    algorithmData: ListenAlgorithmData
  ): LiveStream[] {
    // Personalize based on user's listening history and preferences
    return streams.sort((a, b) => {
      // Prioritize streams from preferred categories
      const aPreference = algorithmData.preferredGenres.includes(a.category) ? 1 : 0;
      const bPreference = algorithmData.preferredGenres.includes(b.category) ? 1 : 0;
      
      if (aPreference !== bPreference) {
        return bPreference - aPreference;
      }
      
      return b.viewerCount - a.viewerCount;
    });
  }

  private async getRadioListenerCount(channelId: string): Promise<number> {
    // This would query real-time listener count
    return Math.floor(Math.random() * 1000);
  }

  private async getStream(streamId: string): Promise<LiveStream | null> {
    // This would query the database
    return null;
  }

  private async addViewerToStream(
    streamId: string,
    userId: string,
    screenType: 'feed' | 'watch' | 'listen'
  ): Promise<void> {
    console.log(`Adding viewer ${userId} to stream ${streamId} on ${screenType}`);
  }

  private async updateViewerCount(streamId: string): Promise<void> {
    console.log(`Updating viewer count for stream ${streamId}`);
  }

  private async storeLiveContentToggle(toggle: LiveContentToggle): Promise<void> {
    console.log('Storing live content toggle:', toggle);
  }

  private async storeCrossScreenPopup(popup: any): Promise<void> {
    console.log('Storing cross-screen popup:', popup);
  }

  private async sendCrossScreenNotification(userId: string, popup: any): Promise<void> {
    console.log('Sending cross-screen notification to user:', userId, popup);
  }

  private startCrossScreenMonitoring(streamId: string): void {
    console.log('Starting cross-screen monitoring for stream:', streamId);
  }
}

export default CrossScreenLivestreamService;

