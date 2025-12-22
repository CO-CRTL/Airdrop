import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PrivacySettings {
  chatAutoDeletionEnabled: boolean;
  chatDeletionDays: number;
  dataRetentionAcknowledged: boolean;
}

export interface ChatDeletionSettings {
  enabled: boolean;
  days: number;
  lastCleanup: Date;
}

exp                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         rt default class PrivacySettingsService {
  private static instance: PrivacySettingsService;
  private settings: PrivacySettings;
  private chatSettings: ChatDeletionSettings;

  private constructor() {
    this.settings = {
      chatAutoDeletionEnabled: true,
      chatDeletionDays: 7,
      dataRetentionAcknowledged: false
    };
    this.chatSettings = {
      enabled: true,
      days: 7,
      lastCleanup: new Date()
    };
  }

  public static getInstance(): PrivacySettingsService {
    if (!PrivacySettingsService.instance) {
      PrivacySettingsService.instance = new PrivacySettingsService();
    }
    return PrivacySettingsService.instance;
  }

  /**
   * Load privacy settings from storage
   */
  public async loadSettings(): Promise<PrivacySettings> {
    try {
      const stored = await AsyncStorage.getItem('privacy_settings');
      if (stored) {
        this.settings = { ...this.settings, ...JSON.parse(stored) };
      }
      return this.settings;
    } catch (error) {
      console.error('Error loading privacy settings:', error);
      return this.settings;
    }
  }

  /**
   * Save privacy settings to storage
   */
  public async saveSettings(settings: Partial<PrivacySettings>): Promise<void> {
    try {
      this.settings = { ...this.settings, ...settings };
      await AsyncStorage.setItem('privacy_settings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving privacy settings:', error);
    }
  }

  /**
   * Get current privacy settings
   */
  public getSettings(): PrivacySettings {
    return this.settings;
  }

  /**
   * Update chat auto-deletion settings
   */
  public async updateChatAutoDeletion(enabled: boolean, days: number = 7): Promise<void> {
    await this.saveSettings({
      chatAutoDeletionEnabled: enabled,
      chatDeletionDays: days
    });
    
    this.chatSettings = {
      enabled,
      days,
      lastCleanup: this.chatSettings.lastCleanup
    };
  }

  /**
   * Get chat deletion settings
   */
  public getChatDeletionSettings(): ChatDeletionSettings {
    return this.chatSettings;
  }

  /**
   * Check if chat auto-deletion is enabled
   */
  public isChatAutoDeletionEnabled(): boolean {
    return this.settings.chatAutoDeletionEnabled;
  }

  /**
   * Get chat deletion days
   */
  public getChatDeletionDays(): number {
    return this.settings.chatDeletionDays;
  }

  /**
   * Mark data retention policy as acknowledged
   */
  public async acknowledgeDataRetention(): Promise<void> {
    await this.saveSettings({
      dataRetentionAcknowledged: true
    });
  }

  /**
   * Check if data retention policy has been acknowledged
   */
  public isDataRetentionAcknowledged(): boolean {
    return this.settings.dataRetentionAcknowledged;
  }

  /**
   * Get chat deletion notice text
   */
  public getChatDeletionNotice(): string {
    return `Messages automatically delete after ${this.settings.chatDeletionDays} days. This helps protect your privacy while keeping the platform running smoothly.`;
  }

  /**
   * Get data retention notice
   */
  public getDataRetentionNotice(): string {
    return 'Wallet address and reward history are preserved for future rewards and settlement. This data is essential for the platform and cannot be deleted.';
  }

  /**
   * Clean up old chat messages based on settings
   */
  public async cleanupOldChatMessages(chatId: string, messages: any[]): Promise<any[]> {
    if (!this.settings.chatAutoDeletionEnabled) {
      return messages;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.settings.chatDeletionDays);

    const filteredMessages = messages.filter(message => {
      const messageDate = new Date(message.timestamp);
      return messageDate > cutoffDate;
    });

    // Update last cleanup time
    this.chatSettings.lastCleanup = new Date();

    return filteredMessages;
  }

  /**
   * Check if a message should be deleted based on settings
   */
  public shouldDeleteMessage(messageTimestamp: Date): boolean {
    if (!this.settings.chatAutoDeletionEnabled) {
      return false;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.settings.chatDeletionDays);

    return messageTimestamp < cutoffDate;
  }

  /**
   * Get days until message deletion
   */
  public getDaysUntilDeletion(messageTimestamp: Date): number {
    if (!this.settings.chatAutoDeletionEnabled) {
      return -1; // Never delete
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.settings.chatDeletionDays);
    
    const daysSinceMessage = Math.floor((Date.now() - messageTimestamp.getTime()) / (1000 * 60 * 60 * 24));
    const daysUntilDeletion = this.settings.chatDeletionDays - daysSinceMessage;
    
    return Math.max(0, daysUntilDeletion);
  }

  /**
   * Reset all settings to defaults
   */
  public async resetToDefaults(): Promise<void> {
    this.settings = {
      chatAutoDeletionEnabled: true,
      chatDeletionDays: 7,
      dataRetentionAcknowledged: false
    };
    this.chatSettings = {
      enabled: true,
      days: 7,
      lastCleanup: new Date()
    };
    
    await AsyncStorage.removeItem('privacy_settings');
  }
}
