/**
 * Stream Viewing Service
 * View streams from Watch, Live, chat/custom widget screens
 * Support team streams and co-signing
 */

export interface StreamSession {
  streamId: string;
  title: string;
  streamerId: string;
  streamerName: string;
  source: 'watch' | 'live' | 'chat' | 'widget_screen';
  chatId?: string;
  widgetScreenId?: string;
  isTeamStream: boolean;
  teamMembers: string[];
  requiresCoSign: boolean;
  coSigners: string[];
  isActive: boolean;
  startedAt: Date;
  viewerCount: number;
}

export interface StreamViewer {
  userId: string;
  userName: string;
  viewingFrom: 'watch' | 'live' | 'chat' | 'widget_screen';
  joinedAt: Date;
}

class StreamViewingService {
  private static instance: StreamViewingService;
  private activeStreams: Map<string, StreamSession> = new Map();
  private streamViewers: Map<string, StreamViewer[]> = new Map(); // streamId -> StreamViewer[]

  private constructor() {}

  public static getInstance(): StreamViewingService {
    if (!StreamViewingService.instance) {
      StreamViewingService.instance = new StreamViewingService();
    }
    return StreamViewingService.instance;
  }

  /**
   * Create or get stream session
   */
  public async createStreamSession(params: {
    streamId?: string;
    title: string;
    streamerId: string;
    streamerName: string;
    source: 'watch' | 'live' | 'chat' | 'widget_screen';
    chatId?: string;
    widgetScreenId?: string;
    isTeamStream?: boolean;
    teamMembers?: string[];
    requiresCoSign?: boolean;
  }): Promise<StreamSession> {
    const streamId = params.streamId || `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const session: StreamSession = {
      streamId,
      title: params.title,
      streamerId: params.streamerId,
      streamerName: params.streamerName,
      source: params.source,
      chatId: params.chatId,
      widgetScreenId: params.widgetScreenId,
      isTeamStream: params.isTeamStream || false,
      teamMembers: params.teamMembers || [],
      requiresCoSign: params.requiresCoSign || false,
      coSigners: [],
      isActive: true,
      startedAt: new Date(),
      viewerCount: 0,
    };

    this.activeStreams.set(streamId, session);
    return session;
  }

  /**
   * Get streams from same chat/screen
   */
  public getStreamsFromSource(
    source: 'chat' | 'widget_screen',
    sourceId: string
  ): StreamSession[] {
    return Array.from(this.activeStreams.values()).filter(stream => {
      if (source === 'chat') {
        return stream.source === 'chat' && stream.chatId === sourceId;
      } else {
        return stream.source === 'widget_screen' && stream.widgetScreenId === sourceId;
      }
    });
  }

  /**
   * Get team streams
   */
  public getTeamStreams(teamMemberIds: string[]): StreamSession[] {
    return Array.from(this.activeStreams.values()).filter(stream => {
      if (!stream.isTeamStream) return false;
      return stream.teamMembers.some(memberId => teamMemberIds.includes(memberId));
    });
  }

  /**
   * Join stream as viewer
   */
  public async joinStream(
    streamId: string,
    userId: string,
    userName: string,
    viewingFrom: 'watch' | 'live' | 'chat' | 'widget_screen'
  ): Promise<boolean> {
    const stream = this.activeStreams.get(streamId);
    if (!stream || !stream.isActive) {
      return false;
    }

    let viewers = this.streamViewers.get(streamId) || [];
    const existing = viewers.find(v => v.userId === userId);
    
    if (!existing) {
      viewers.push({
        userId,
        userName,
        viewingFrom,
        joinedAt: new Date(),
      });
      stream.viewerCount = viewers.length;
      this.streamViewers.set(streamId, viewers);
    }

    return true;
  }

  /**
   * Co-sign stream
   */
  public async coSignStream(streamId: string, userId: string): Promise<boolean> {
    const stream = this.activeStreams.get(streamId);
    if (!stream || !stream.requiresCoSign) {
      return false;
    }

    if (!stream.coSigners.includes(userId)) {
      stream.coSigners.push(userId);
    }

    return true;
  }

  /**
   * Get active stream
   */
  public getStream(streamId: string): StreamSession | null {
    return this.activeStreams.get(streamId) || null;
  }

  /**
   * Get stream viewers
   */
  public getStreamViewers(streamId: string): StreamViewer[] {
    return this.streamViewers.get(streamId) || [];
  }
}

export default StreamViewingService.getInstance();












