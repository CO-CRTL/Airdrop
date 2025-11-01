/**
 * Security Camera Service
 * Integration with security cameras, doorbells, and home surveillance systems
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SecurityCamera {
  id: string;
  name: string;
  type: 'doorbell' | 'indoor' | 'outdoor' | 'garage' | 'gate' | 'other';
  manufacturer: string;
  model?: string;
  ipAddress?: string;
  rtspUrl?: string;
  webRtcUrl?: string;
  isOnline: boolean;
  isRecording: boolean;
  hasMotionDetection: boolean;
  hasNightVision: boolean;
  connectedAt: Date;
  lastSeen?: Date;
  location?: {
    room?: string;
    area?: string;
    coordinates?: { lat: number; lng: number };
  };
}

export interface SecurityEvent {
  id: string;
  cameraId: string;
  type: 'motion' | 'doorbell' | 'person' | 'vehicle' | 'package' | 'other';
  timestamp: Date;
  thumbnailUrl?: string;
  videoUrl?: string;
  duration?: number; // seconds
  isReviewed: boolean;
  confidence?: number;
  metadata?: {
    personDetected?: boolean;
    vehicleDetected?: boolean;
    packageDetected?: boolean;
    aiAnalysis?: string;
  };
}

export default class SecurityCameraService {
  private static instance: SecurityCameraService;
  private readonly CAMERAS_KEY = 'security_cameras';
  private readonly EVENTS_KEY = 'security_events';

  private constructor() {}

  public static getInstance(): SecurityCameraService {
    if (!SecurityCameraService.instance) {
      SecurityCameraService.instance = new SecurityCameraService();
    }
    return SecurityCameraService.instance;
  }

  /**
   * Add security camera
   */
  async addCamera(
    cameraData: Omit<SecurityCamera, 'id' | 'connectedAt' | 'isOnline' | 'isRecording'>
  ): Promise<{ success: boolean; camera?: SecurityCamera; error?: string }> {
    try {
      const cameras = await this.getCameras();
      
      const camera: SecurityCamera = {
        ...cameraData,
        id: `camera_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        connectedAt: new Date(),
        isOnline: true,
        isRecording: false,
      };

      cameras.push(camera);
      await AsyncStorage.setItem(this.CAMERAS_KEY, JSON.stringify(cameras));

      return { success: true, camera };
    } catch (error) {
      console.error('Error adding security camera:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add camera'
      };
    }
  }

  /**
   * Get all security cameras
   */
  async getCameras(): Promise<SecurityCamera[]> {
    try {
      const camerasJson = await AsyncStorage.getItem(this.CAMERAS_KEY);
      if (camerasJson) {
        const cameras = JSON.parse(camerasJson);
        return cameras.map((c: any) => ({
          ...c,
          connectedAt: new Date(c.connectedAt),
          lastSeen: c.lastSeen ? new Date(c.lastSeen) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting security cameras:', error);
      return [];
    }
  }

  /**
   * Get camera by ID
   */
  async getCamera(cameraId: string): Promise<SecurityCamera | null> {
    try {
      const cameras = await this.getCameras();
      return cameras.find(c => c.id === cameraId) || null;
    } catch (error) {
      console.error('Error getting camera:', error);
      return null;
    }
  }

  /**
   * Update camera status
   */
  async updateCameraStatus(
    cameraId: string,
    updates: Partial<Pick<SecurityCamera, 'isOnline' | 'isRecording' | 'lastSeen'>>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const cameras = await this.getCameras();
      const index = cameras.findIndex(c => c.id === cameraId);
      
      if (index === -1) {
        return {
          success: false,
          error: 'Camera not found'
        };
      }

      cameras[index] = {
        ...cameras[index],
        ...updates,
      };

      await AsyncStorage.setItem(this.CAMERAS_KEY, JSON.stringify(cameras));
      return { success: true };
    } catch (error) {
      console.error('Error updating camera status:', error);
      return {
        success: false,
        error: 'Failed to update camera status'
      };
    }
  }

  /**
   * Add security event
   */
  async addEvent(
    eventData: Omit<SecurityEvent, 'id' | 'timestamp' | 'isReviewed'>
  ): Promise<{ success: boolean; event?: SecurityEvent; error?: string }> {
    try {
      const event: SecurityEvent = {
        ...eventData,
        id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        isReviewed: false,
      };

      const events = await this.getEvents();
      events.unshift(event); // Add to beginning
      
      // Keep only last 1000 events
      if (events.length > 1000) {
        events.splice(1000);
      }

      await AsyncStorage.setItem(this.EVENTS_KEY, JSON.stringify(events));
      return { success: true, event };
    } catch (error) {
      console.error('Error adding security event:', error);
      return {
        success: false,
        error: 'Failed to add event'
      };
    }
  }

  /**
   * Get security events
   */
  async getEvents(cameraId?: string, limit: number = 50): Promise<SecurityEvent[]> {
    try {
      const eventsJson = await AsyncStorage.getItem(this.EVENTS_KEY);
      if (eventsJson) {
        const events = JSON.parse(eventsJson);
        const allEvents = events.map((e: any) => ({
          ...e,
          timestamp: new Date(e.timestamp),
        }));

        let filtered = allEvents;
        if (cameraId) {
          filtered = allEvents.filter((e: SecurityEvent) => e.cameraId === cameraId);
        }

        return filtered.slice(0, limit);
      }
      return [];
    } catch (error) {
      console.error('Error getting security events:', error);
      return [];
    }
  }

  /**
   * Mark event as reviewed
   */
  async markEventReviewed(eventId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const events = await this.getEvents();
      const index = events.findIndex(e => e.id === eventId);
      
      if (index === -1) {
        return {
          success: false,
          error: 'Event not found'
        };
      }

      events[index].isReviewed = true;
      await AsyncStorage.setItem(this.EVENTS_KEY, JSON.stringify(events));
      return { success: true };
    } catch (error) {
      console.error('Error marking event reviewed:', error);
      return {
        success: false,
        error: 'Failed to mark event reviewed'
      };
    }
  }

  /**
   * Remove camera
   */
  async removeCamera(cameraId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const cameras = await this.getCameras();
      const filtered = cameras.filter(c => c.id !== cameraId);
      
      await AsyncStorage.setItem(this.CAMERAS_KEY, JSON.stringify(filtered));
      return { success: true };
    } catch (error) {
      console.error('Error removing camera:', error);
      return {
        success: false,
        error: 'Failed to remove camera'
      };
    }
  }

  /**
   * Get camera stream URL
   */
  getCameraStreamUrl(camera: SecurityCamera): string | null {
    return camera.webRtcUrl || camera.rtspUrl || null;
  }

  /**
   * Get statistics
   */
  async getStatistics(): Promise<{
    totalCameras: number;
    onlineCameras: number;
    recordingCameras: number;
    totalEvents: number;
    unreadEvents: number;
    eventsToday: number;
  }> {
    try {
      const cameras = await this.getCameras();
      const events = await this.getEvents();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return {
        totalCameras: cameras.length,
        onlineCameras: cameras.filter(c => c.isOnline).length,
        recordingCameras: cameras.filter(c => c.isRecording).length,
        totalEvents: events.length,
        unreadEvents: events.filter(e => !e.isReviewed).length,
        eventsToday: events.filter(e => e.timestamp >= today).length,
      };
    } catch (error) {
      console.error('Error getting statistics:', error);
      return {
        totalCameras: 0,
        onlineCameras: 0,
        recordingCameras: 0,
        totalEvents: 0,
        unreadEvents: 0,
        eventsToday: 0,
      };
    }
  }
}

