/**
 * OBS & Movavi Streaming Service
 * Controls OBS Studio and Movavi Screen Recorder via WebSocket/API for streaming and content creation
 */

export interface OBSConnection {
  id: string;
  host: string;
  port: number;
  password?: string;
  isConnected: boolean;
  version?: string;
}

export interface MovaviConnection {
  id: string;
  apiKey?: string;
  isConnected: boolean;
}

export interface StreamSettings {
  server: string;
  key: string;
  serviceName?: string;
  bitrate?: number;
  width?: number;
  height?: number;
  fps?: number;
}

export interface RecordingSettings {
  quality: 'low' | 'medium' | 'high' | 'ultra';
  format: 'mp4' | 'mov' | 'mkv';
  includeAudio: boolean;
  includeCamera: boolean;
  watermark?: boolean;
}

export interface StreamStatus {
  streaming: boolean;
  recording: boolean;
  paused: boolean;
  bytesPerSec: number;
  kbitsPerSec: number;
  fps: number;
  cpuUsage: number;
  memoryUsage: number;
}

class OBSMovaviService {
  private static instance: OBSMovaviService;
  private obsConnections: Map<string, OBSConnection> = new Map();
  private movaviConnections: Map<string, MovaviConnection> = new Map();
  private wsConnections: Map<string, WebSocket> = new Map();
  private currentOBSConnectionId: string | null = null;
  private currentMovaviConnectionId: string | null = null;

  private constructor() {}

  public static getInstance(): OBSMovaviService {
    if (!OBSMovaviService.instance) {
      OBSMovaviService.instance = new OBSMovaviService();
    }
    return OBSMovaviService.instance;
  }

  /**
   * Connect to OBS WebSocket
   */
  public async connectOBS(
    host: string = 'localhost',
    port: number = 4455,
    password?: string
  ): Promise<{ success: boolean; connectionId?: string; error?: string }> {
    try {
      const connectionId = `obs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const wsUrl = `ws://${host}:${port}`;

      const ws = new WebSocket(wsUrl);

      return new Promise((resolve, reject) => {
        ws.onopen = async () => {
          try {
            if (password) {
              const authResult = await this.authenticateOBS(ws, password);
              if (!authResult.success) {
                ws.close();
                reject(new Error(authResult.error || 'Authentication failed'));
                return;
              }
            }

            const version = await this.getOBSVersion(ws);

            const connection: OBSConnection = {
              id: connectionId,
              host,
              port,
              password,
              isConnected: true,
              version,
            };

            this.obsConnections.set(connectionId, connection);
            this.wsConnections.set(connectionId, ws);
            this.currentOBSConnectionId = connectionId;

            resolve({ success: true, connectionId });
          } catch (error) {
            ws.close();
            reject(error);
          }
        };

        ws.onerror = (error) => {
          reject(new Error('Failed to connect to OBS: ' + (error instanceof Error ? error.message : 'Unknown error')));
        };

        ws.onclose = () => {
          const connection = this.obsConnections.get(connectionId);
          if (connection) {
            connection.isConnected = false;
            this.obsConnections.set(connectionId, connection);
          }
          this.wsConnections.delete(connectionId);
        };
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect to OBS',
      };
    }
  }

  /**
   * Connect to Movavi API
   */
  public async connectMovavi(apiKey?: string): Promise<{ success: boolean; connectionId?: string; error?: string }> {
    try {
      const connectionId = `movavi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Movavi API connection (would use their SDK/API)
      const connection: MovaviConnection = {
        id: connectionId,
        apiKey,
        isConnected: true,
      };

      this.movaviConnections.set(connectionId, connection);
      this.currentMovaviConnectionId = connectionId;

      return { success: true, connectionId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect to Movavi',
      };
    }
  }

  /**
   * Start streaming via OBS
   */
  public async startOBSStreaming(connectionId?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const ws = this.getOBSWebSocket(connectionId);
      if (!ws) {
        return { success: false, error: 'Not connected to OBS' };
      }

      const response = await this.sendOBSRequest(ws, 'StartStream');
      return { success: response.status === 'ok' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start streaming',
      };
    }
  }

  /**
   * Start recording via OBS
   */
  public async startOBSRecording(connectionId?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const ws = this.getOBSWebSocket(connectionId);
      if (!ws) {
        return { success: false, error: 'Not connected to OBS' };
      }

      const response = await this.sendOBSRequest(ws, 'StartRecord');
      return { success: response.status === 'ok' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start recording',
      };
    }
  }

  /**
   * Start recording via Movavi
   */
  public async startMovaviRecording(
    settings: RecordingSettings,
    connectionId?: string
  ): Promise<{ success: boolean; recordingId?: string; error?: string }> {
    try {
      const id = connectionId || this.currentMovaviConnectionId;
      const connection = this.movaviConnections.get(id || '');
      
      if (!connection || !connection.isConnected) {
        return { success: false, error: 'Not connected to Movavi' };
      }

      // Movavi API call to start recording
      // This would use Movavi's SDK/API
      const recordingId = `recording_${Date.now()}`;

      return { success: true, recordingId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start Movavi recording',
      };
    }
  }

  /**
   * Stop recording via Movavi
   */
  public async stopMovaviRecording(
    recordingId: string,
    connectionId?: string
  ): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      const id = connectionId || this.currentMovaviConnectionId;
      const connection = this.movaviConnections.get(id || '');
      
      if (!connection || !connection.isConnected) {
        return { success: false, error: 'Not connected to Movavi' };
      }

      // Movavi API call to stop recording and get file path
      const filePath = `movavi_recording_${recordingId}.mp4`;

      return { success: true, filePath };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to stop Movavi recording',
      };
    }
  }

  /**
   * Switch OBS scene
   */
  public async switchOBSScene(
    sceneName: string,
    connectionId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const ws = this.getOBSWebSocket(connectionId);
      if (!ws) {
        return { success: false, error: 'Not connected to OBS' };
      }

      const response = await this.sendOBSRequest(ws, 'SetCurrentScene', { 'scene-name': sceneName });
      return { success: response.status === 'ok' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to switch scene',
      };
    }
  }

  /**
   * Get OBS stream status
   */
  public async getOBSStreamStatus(connectionId?: string): Promise<{ success: boolean; status?: StreamStatus; error?: string }> {
    try {
      const ws = this.getOBSWebSocket(connectionId);
      if (!ws) {
        return { success: false, error: 'Not connected to OBS' };
      }

      const streamStatus = await this.sendOBSRequest(ws, 'GetStreamingStatus');
      const stats = await this.sendOBSRequest(ws, 'GetStats');

      if (streamStatus.status === 'ok' && stats.status === 'ok') {
        const status: StreamStatus = {
          streaming: streamStatus.streaming || false,
          recording: streamStatus.recording || false,
          paused: streamStatus.paused || false,
          bytesPerSec: stats['bytes-per-sec'] || 0,
          kbitsPerSec: stats['kbits-per-sec'] || 0,
          fps: stats.fps || 0,
          cpuUsage: stats['cpu-usage'] || 0,
          memoryUsage: stats['memory-usage'] || 0,
        };

        return { success: true, status };
      }

      return { success: false, error: 'Failed to get stream status' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get stream status',
      };
    }
  }

  /**
   * Set OBS stream settings
   */
  public async setOBSStreamSettings(
    settings: StreamSettings,
    connectionId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const ws = this.getOBSWebSocket(connectionId);
      if (!ws) {
        return { success: false, error: 'Not connected to OBS' };
      }

      const response = await this.sendOBSRequest(ws, 'SetStreamSettings', {
        type: 'rtmp_custom',
        settings: {
          server: settings.server,
          key: settings.key,
          serviceName: settings.serviceName,
        },
      });

      return { success: response.status === 'ok' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set stream settings',
      };
    }
  }

  /**
   * Disconnect from OBS
   */
  public async disconnectOBS(connectionId?: string): Promise<{ success: boolean }> {
    const id = connectionId || this.currentOBSConnectionId;
    if (!id) {
      return { success: false };
    }

    const ws = this.wsConnections.get(id);
    if (ws) {
      ws.close();
      this.wsConnections.delete(id);
    }

    const connection = this.obsConnections.get(id);
    if (connection) {
      connection.isConnected = false;
      this.obsConnections.set(id, connection);
    }

    if (this.currentOBSConnectionId === id) {
      this.currentOBSConnectionId = null;
    }

    return { success: true };
  }

  /**
   * Disconnect from Movavi
   */
  public async disconnectMovavi(connectionId?: string): Promise<{ success: boolean }> {
    const id = connectionId || this.currentMovaviConnectionId;
    if (!id) {
      return { success: false };
    }

    const connection = this.movaviConnections.get(id);
    if (connection) {
      connection.isConnected = false;
      this.movaviConnections.set(id, connection);
    }

    if (this.currentMovaviConnectionId === id) {
      this.currentMovaviConnectionId = null;
    }

    return { success: true };
  }

  /**
   * Get OBS WebSocket connection
   */
  private getOBSWebSocket(connectionId?: string): WebSocket | null {
    const id = connectionId || this.currentOBSConnectionId;
    if (!id) {
      return null;
    }
    return this.wsConnections.get(id) || null;
  }

  /**
   * Send OBS WebSocket request
   */
  private async sendOBSRequest(ws: WebSocket, requestType: string, params?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const messageId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const message = {
        'request-type': requestType,
        'message-id': messageId,
        ...params,
      };

      const handler = (event: MessageEvent) => {
        try {
          const response = JSON.parse(event.data);
          if (response['message-id'] === messageId) {
            ws.removeEventListener('message', handler);
            resolve(response);
          }
        } catch (error) {
          ws.removeEventListener('message', handler);
          reject(error);
        }
      };

      ws.addEventListener('message', handler);
      ws.send(JSON.stringify(message));

      setTimeout(() => {
        ws.removeEventListener('message', handler);
        reject(new Error('Request timeout'));
      }, 5000);
    });
  }

  /**
   * Authenticate with OBS
   */
  private async authenticateOBS(ws: WebSocket, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.sendOBSRequest(ws, 'Authenticate', { auth: password });
      return { success: response.status === 'ok' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication failed',
      };
    }
  }

  /**
   * Get OBS version
   */
  private async getOBSVersion(ws: WebSocket): Promise<string> {
    try {
      const response = await this.sendOBSRequest(ws, 'GetVersion');
      return response['obs-version'] || 'unknown';
    } catch {
      return 'unknown';
    }
  }
}

export default OBSMovaviService;

