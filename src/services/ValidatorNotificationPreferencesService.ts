/**
 * Validator Notification Preferences Service
 * Manages opt-in/opt-out for validator notifications
 * Only validators who have this enabled can receive notifications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ValidatorNotificationPreferences {
  userId: string;
  validatorAddress: string;
  enabled: boolean;
  nodeUpdates: boolean;
  hardforkProposals: boolean;
  attackAlerts: boolean;
  criticalOnly: boolean; // Only receive critical notifications
  updatedAt: Date;
}

class ValidatorNotificationPreferencesService {
  private static instance: ValidatorNotificationPreferencesService;
  private preferences: Map<string, ValidatorNotificationPreferences> = new Map();
  private readonly PREFERENCES_KEY = 'validator_notification_preferences';

  private constructor() {
    this.loadPreferences();
  }

  public static getInstance(): ValidatorNotificationPreferencesService {
    if (!ValidatorNotificationPreferencesService.instance) {
      ValidatorNotificationPreferencesService.instance = new ValidatorNotificationPreferencesService();
    }
    return ValidatorNotificationPreferencesService.instance;
  }

  /**
   * Enable validator notifications for a user
   */
  async enableNotifications(
    userId: string,
    validatorAddress: string,
    options: {
      nodeUpdates?: boolean;
      hardforkProposals?: boolean;
      attackAlerts?: boolean;
      criticalOnly?: boolean;
    } = {}
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const preferences: ValidatorNotificationPreferences = {
        userId,
        validatorAddress,
        enabled: true,
        nodeUpdates: options.nodeUpdates ?? true,
        hardforkProposals: options.hardforkProposals ?? true,
        attackAlerts: options.attackAlerts ?? true,
        criticalOnly: options.criticalOnly ?? false,
        updatedAt: new Date(),
      };

      this.preferences.set(userId, preferences);
      await this.savePreferences();

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable notifications',
      };
    }
  }

  /**
   * Disable validator notifications
   */
  async disableNotifications(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const existing = this.preferences.get(userId);
      if (existing) {
        existing.enabled = false;
        existing.updatedAt = new Date();
        this.preferences.set(userId, existing);
        await this.savePreferences();
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable notifications',
      };
    }
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(
    userId: string,
    updates: Partial<Pick<ValidatorNotificationPreferences, 'nodeUpdates' | 'hardforkProposals' | 'attackAlerts' | 'criticalOnly'>>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const existing = this.preferences.get(userId);
      if (!existing || !existing.enabled) {
        return { success: false, error: 'Notifications not enabled' };
      }

      const updated: ValidatorNotificationPreferences = {
        ...existing,
        ...updates,
        updatedAt: new Date(),
      };

      this.preferences.set(userId, updated);
      await this.savePreferences();

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update preferences',
      };
    }
  }

  /**
   * Check if notifications are enabled for a user
   */
  isEnabled(userId: string): boolean {
    const prefs = this.preferences.get(userId);
    return prefs?.enabled ?? false;
  }

  /**
   * Get preferences for a user
   */
  getPreferences(userId: string): ValidatorNotificationPreferences | null {
    return this.preferences.get(userId) || null;
  }

  /**
   * Check if user should receive a specific notification type
   */
  shouldReceiveNotification(
    userId: string,
    type: 'node_update' | 'hardfork_proposal' | 'attack_detected',
    urgency?: 'low' | 'medium' | 'high' | 'critical'
  ): boolean {
    const prefs = this.preferences.get(userId);
    if (!prefs || !prefs.enabled) {
      return false;
    }

    // If critical only mode, only show critical notifications
    if (prefs.criticalOnly && urgency !== 'critical') {
      return false;
    }

    // Check specific notification type
    switch (type) {
      case 'node_update':
        return prefs.nodeUpdates;
      case 'hardfork_proposal':
        return prefs.hardforkProposals;
      case 'attack_detected':
        return prefs.attackAlerts;
      default:
        return false;
    }
  }

  /**
   * Load preferences from storage
   */
  private async loadPreferences(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.PREFERENCES_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        Object.entries(parsed).forEach(([userId, prefs]: [string, any]) => {
          this.preferences.set(userId, {
            ...prefs,
            updatedAt: new Date(prefs.updatedAt),
          });
        });
      }
    } catch (error) {
      console.error('Error loading validator notification preferences:', error);
    }
  }

  /**
   * Save preferences to storage
   */
  private async savePreferences(): Promise<void> {
    try {
      const data: Record<string, any> = {};
      this.preferences.forEach((prefs, userId) => {
        data[userId] = prefs;
      });
      await AsyncStorage.setItem(this.PREFERENCES_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving validator notification preferences:', error);
    }
  }
}

export default ValidatorNotificationPreferencesService.getInstance();


