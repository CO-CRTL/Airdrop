/**
 * AudioSettingsService - Manages per-page audio settings
 * Supports bass, treble, master volume, balance, and fade per page
 * Also supports AI auto-adjustment based on appliance and song
 */

import { ScreenType } from './ComprehensiveSettingsService';

export interface AudioSettings {
  bass: number; // -100 to 100
  treble: number; // -100 to 100
  masterVolume: number; // 0 to 100
  balance: number; // -100 (left) to 100 (right), 0 = center
  fade: number; // -100 (front) to 100 (rear), 0 = center
  aiAutoAdjust: boolean; // AI auto-adjustment enabled
}

export interface PageAudioSettings {
  [pageId: string]: AudioSettings;
}

export interface AudioDeviceInfo {
  deviceType: 'speaker' | 'headphones' | 'earbuds' | 'car' | 'tv' | 'soundbar' | 'unknown';
  deviceName?: string;
  supportsBalance?: boolean;
  supportsFade?: boolean;
}

class AudioSettingsService {
  private static instance: AudioSettingsService;
  private defaultSettings: AudioSettings = {
    bass: 0,
    treble: 0,
    masterVolume: 75,
    balance: 0,
    fade: 0,
    aiAutoAdjust: false,
  };

  private constructor() {}

  public static getInstance(): AudioSettingsService {
    if (!AudioSettingsService.instance) {
      AudioSettingsService.instance = new AudioSettingsService();
    }
    return AudioSettingsService.instance;
  }

  /**
   * Get audio settings for a specific page
   */
  public async getPageAudioSettings(userId: string, pageId: ScreenType | 'global'): Promise<AudioSettings> {
    try {
      // In a real implementation, this would load from storage/backend
      // For now, return default settings
      const stored = await this.loadFromStorage(userId);
      return stored[pageId] || { ...this.defaultSettings };
    } catch (error) {
      console.error('Error loading audio settings:', error);
      return { ...this.defaultSettings };
    }
  }

  /**
   * Update audio settings for a specific page
   */
  public async updatePageAudioSettings(
    userId: string,
    pageId: ScreenType | 'global',
    settings: Partial<AudioSettings>
  ): Promise<void> {
    try {
      const current = await this.getPageAudioSettings(userId, pageId);
      const updated = { ...current, ...settings };
      
      // Validate ranges
      updated.bass = Math.max(-100, Math.min(100, updated.bass));
      updated.treble = Math.max(-100, Math.min(100, updated.treble));
      updated.masterVolume = Math.max(0, Math.min(100, updated.masterVolume));
      updated.balance = Math.max(-100, Math.min(100, updated.balance));
      updated.fade = Math.max(-100, Math.min(100, updated.fade));

      await this.saveToStorage(userId, pageId, updated);
    } catch (error) {
      console.error('Error updating audio settings:', error);
      throw error;
    }
  }

  /**
   * Get all page audio settings for a user
   */
  public async getAllPageAudioSettings(userId: string): Promise<PageAudioSettings> {
    try {
      return await this.loadFromStorage(userId);
    } catch (error) {
      console.error('Error loading all audio settings:', error);
      return {};
    }
  }

  /**
   * Apply audio settings (would integrate with actual audio system)
   */
  public applyAudioSettings(settings: AudioSettings): void {
    // In a real implementation, this would apply to the audio system
    console.log('Applying audio settings:', settings);
  }

  /**
   * Detect audio device type
   */
  public async detectAudioDevice(): Promise<AudioDeviceInfo> {
    try {
      // In a real implementation, this would detect the connected audio device
      // For now, return a default
      return {
        deviceType: 'speaker',
        supportsBalance: true,
        supportsFade: false,
      };
    } catch (error) {
      console.error('Error detecting audio device:', error);
      return {
        deviceType: 'unknown',
        supportsBalance: false,
        supportsFade: false,
      };
    }
  }

  /**
   * AI auto-adjust audio based on device and song metadata
   */
  public async aiAutoAdjust(
    userId: string,
    pageId: ScreenType | 'global',
    deviceInfo: AudioDeviceInfo,
    songMetadata?: {
      genre?: string;
      bpm?: number;
      energy?: number;
    }
  ): Promise<AudioSettings> {
    try {
      const current = await this.getPageAudioSettings(userId, pageId);
      
      // AI-based adjustments (simplified - would use Claude AI in real implementation)
      let adjusted: AudioSettings = { ...current };

      // Device-based adjustments
      switch (deviceInfo.deviceType) {
        case 'headphones':
        case 'earbuds':
          adjusted.bass = Math.min(20, current.bass + 10);
          adjusted.treble = Math.min(20, current.treble + 5);
          break;
        case 'car':
          adjusted.bass = Math.min(30, current.bass + 15);
          adjusted.masterVolume = Math.min(85, current.masterVolume + 10);
          break;
        case 'tv':
        case 'soundbar':
          adjusted.bass = Math.min(25, current.bass + 10);
          adjusted.treble = Math.min(15, current.treble + 5);
          break;
      }

      // Song-based adjustments
      if (songMetadata) {
        if (songMetadata.genre === 'electronic' || songMetadata.genre === 'hip-hop') {
          adjusted.bass = Math.min(30, adjusted.bass + 15);
        } else if (songMetadata.genre === 'classical' || songMetadata.genre === 'jazz') {
          adjusted.treble = Math.min(20, adjusted.treble + 10);
        }

        if (songMetadata.bpm && songMetadata.bpm > 120) {
          adjusted.bass = Math.min(25, adjusted.bass + 10);
        }
      }

      // Save adjusted settings
      await this.updatePageAudioSettings(userId, pageId, adjusted);
      return adjusted;
    } catch (error) {
      console.error('Error in AI auto-adjust:', error);
      return await this.getPageAudioSettings(userId, pageId);
    }
  }

  private async loadFromStorage(userId: string): Promise<PageAudioSettings> {
    // In a real implementation, this would load from AsyncStorage or backend
    const key = `audio_settings_${userId}`;
    try {
      const stored = localStorage?.getItem(key);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  private async saveToStorage(userId: string, pageId: string, settings: AudioSettings): Promise<void> {
    // In a real implementation, this would save to AsyncStorage or backend
    const key = `audio_settings_${userId}`;
    try {
      const all = await this.loadFromStorage(userId);
      all[pageId] = settings;
      localStorage?.setItem(key, JSON.stringify(all));
    } catch (error) {
      console.error('Error saving audio settings:', error);
    }
  }
}

export default AudioSettingsService;












