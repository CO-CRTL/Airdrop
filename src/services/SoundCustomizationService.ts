/**
 * Sound Customization Service
 * Allows users to customize sounds for queue and wallet display notifications
 * Users can upload their own sound files
 */

import * as FileSystem from 'expo-file-system';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SoundCustomization {
  queueSound?: string; // File path or URI for queue notifications
  walletSound?: string; // File path or URI for wallet notifications
  queueSoundEnabled: boolean;
  walletSoundEnabled: boolean;
  volume: number; // 0.0 to 1.0
}

export interface SoundEvent {
  type: 'queue' | 'wallet' | 'queue_ready' | 'wallet_update';
  timestamp: Date;
}

class SoundCustomizationService {
  private static instance: SoundCustomizationService;
  private soundSettings: Map<string, SoundCustomization> = new Map(); // userId -> settings
  private soundCache: Map<string, Audio.Sound> = new Map(); // sound URI -> Audio.Sound
  private readonly STORAGE_KEY = 'sound_customizations';
  private readonly DEFAULT_VOLUME = 0.7;

  private constructor() {
    this.loadSettings();
  }

  public static getInstance(): SoundCustomizationService {
    if (!SoundCustomizationService.instance) {
      SoundCustomizationService.instance = new SoundCustomizationService();
    }
    return SoundCustomizationService.instance;
  }

  /**
   * Load sound settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        Object.entries(data).forEach(([userId, settings]) => {
          this.soundSettings.set(userId, settings as SoundCustomization);
        });
      }
    } catch (error) {
      console.error('Error loading sound settings:', error);
    }
  }

  /**
   * Save sound settings to storage
   */
  private async saveSettings(): Promise<void> {
    try {
      const data: { [key: string]: SoundCustomization } = {};
      this.soundSettings.forEach((settings, userId) => {
        data[userId] = settings;
      });
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving sound settings:', error);
    }
  }

  /**
   * Get sound customization for a user
   */
  public getSoundCustomization(userId: string): SoundCustomization {
    return this.soundSettings.get(userId) || {
      queueSoundEnabled: true,
      walletSoundEnabled: true,
      volume: this.DEFAULT_VOLUME,
    };
  }

  /**
   * Set custom sound for queue notifications
   */
  public async setQueueSound(
    userId: string,
    soundUri: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate sound file
      const fileInfo = await FileSystem.getInfoAsync(soundUri);
      if (!fileInfo.exists) {
        return { success: false, error: 'Sound file not found' };
      }

      // Test loading the sound
      try {
        const { sound } = await Audio.Sound.createAsync({ uri: soundUri });
        await sound.unloadAsync();
      } catch (error) {
        return {
          success: false,
          error: 'Invalid sound file format',
        };
      }

      const settings = this.getSoundCustomization(userId);
      settings.queueSound = soundUri;
      this.soundSettings.set(userId, settings);
      await this.saveSettings();

      return { success: true };
    } catch (error) {
      console.error('Error setting queue sound:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set sound',
      };
    }
  }

  /**
   * Set custom sound for wallet notifications
   */
  public async setWalletSound(
    userId: string,
    soundUri: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate sound file
      const fileInfo = await FileSystem.getInfoAsync(soundUri);
      if (!fileInfo.exists) {
        return { success: false, error: 'Sound file not found' };
      }

      // Test loading the sound
      try {
        const { sound } = await Audio.Sound.createAsync({ uri: soundUri });
        await sound.unloadAsync();
      } catch (error) {
        return {
          success: false,
          error: 'Invalid sound file format',
        };
      }

      const settings = this.getSoundCustomization(userId);
      settings.walletSound = soundUri;
      this.soundSettings.set(userId, settings);
      await this.saveSettings();

      return { success: true };
    } catch (error) {
      console.error('Error setting wallet sound:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set sound',
      };
    }
  }

  /**
   * Remove custom sound (revert to default)
   */
  public async removeCustomSound(
    userId: string,
    type: 'queue' | 'wallet'
  ): Promise<void> {
    const settings = this.getSoundCustomization(userId);
    if (type === 'queue') {
      delete settings.queueSound;
    } else {
      delete settings.walletSound;
    }
    this.soundSettings.set(userId, settings);
    await this.saveSettings();
  }

  /**
   * Enable/disable sounds
   */
  public async setSoundEnabled(
    userId: string,
    type: 'queue' | 'wallet',
    enabled: boolean
  ): Promise<void> {
    const settings = this.getSoundCustomization(userId);
    if (type === 'queue') {
      settings.queueSoundEnabled = enabled;
    } else {
      settings.walletSoundEnabled = enabled;
    }
    this.soundSettings.set(userId, settings);
    await this.saveSettings();
  }

  /**
   * Set volume
   */
  public async setVolume(userId: string, volume: number): Promise<void> {
    const settings = this.getSoundCustomization(userId);
    settings.volume = Math.max(0, Math.min(1, volume));
    this.soundSettings.set(userId, settings);
    await this.saveSettings();
  }

  /**
   * Play sound for a specific event
   */
  public async playSound(
    userId: string,
    eventType: 'queue' | 'wallet' | 'queue_ready' | 'wallet_update'
  ): Promise<void> {
    const settings = this.getSoundCustomization(userId);

    // Determine which sound to play
    let soundUri: string | undefined;
    let soundEnabled = false;

    if (eventType === 'queue' || eventType === 'queue_ready') {
      soundEnabled = settings.queueSoundEnabled;
      soundUri = settings.queueSound;
    } else if (eventType === 'wallet' || eventType === 'wallet_update') {
      soundEnabled = settings.walletSoundEnabled;
      soundUri = settings.walletSound;
    }

    if (!soundEnabled) {
      return; // Sound disabled
    }

    try {
      // Use custom sound if available, otherwise use default
      const finalSoundUri = soundUri || this.getDefaultSound(eventType);

      // Check cache first
      let sound = this.soundCache.get(finalSoundUri);
      if (!sound) {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: finalSoundUri },
          { shouldPlay: true, volume: settings.volume }
        );
        sound = newSound;
        this.soundCache.set(finalSoundUri, sound);
      } else {
        await sound.setVolumeAsync(settings.volume);
        await sound.replayAsync();
      }

      // Clean up after playback
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          // Sound finished playing
        }
      });
    } catch (error) {
      console.error('Error playing sound:', error);
    }
  }

  /**
   * Get default sound URI for event type
   */
  private getDefaultSound(eventType: string): string {
    // Return default system sounds or bundled sounds
    // For now, return empty string (would use system notification sound)
    return '';
  }

  /**
   * Clear sound cache
   */
  public async clearCache(): Promise<void> {
    for (const sound of this.soundCache.values()) {
      try {
        await sound.unloadAsync();
      } catch (error) {
        console.error('Error unloading sound:', error);
      }
    }
    this.soundCache.clear();
  }
}

export default SoundCustomizationService;

