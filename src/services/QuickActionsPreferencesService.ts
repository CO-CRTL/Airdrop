/**
 * Quick Actions Preferences Service
 * 
 * Stores user preferences for Universal Component Header quick actions
 * Users can customize which actions to show/hide in settings
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { client } from '../aws-config';

export type QuickActionId = 
  | 'ai_reference'      // I (with circle) - AI reference
  | 'share'             // Share icon
  | 'copy'              // © Copy button
  | 'prediction'        // ™ Prediction market
  | 'minting'           // ® Real Minting
  | 'information'       // ℹ Information on minted back ups
  | 'donate'            // $ (with circle) Donate button
  | 'send_message';     // ℠ Send message

export interface QuickActionsPreferences {
  userId: string;
  actions: {
    [key in QuickActionId]: boolean;
  };
  lastUpdated: string;
}

// Default preferences - matches new layout
const DEFAULT_PREFERENCES: QuickActionsPreferences['actions'] = {
  ai_reference: true,    // I (with circle) - First
  share: true,          // Share icon - Second
  copy: true,           // © Copy - Third
  prediction: true,     // ™ Prediction - In dropdown
  minting: true,        // ® Minting - In dropdown
  information: true,    // ℹ Information - In dropdown
  donate: true,         // $ Donate - In dropdown
  send_message: true,   // ℠ Send Message - In dropdown
};

class QuickActionsPreferencesService {
  private static instance: QuickActionsPreferencesService;
  private preferencesCache: Map<string, QuickActionsPreferences> = new Map();

  private constructor() {}

  public static getInstance(): QuickActionsPreferencesService {
    if (!QuickActionsPreferencesService.instance) {
      QuickActionsPreferencesService.instance = new QuickActionsPreferencesService();
    }
    return QuickActionsPreferencesService.instance;
  }

  /**
   * Get user's quick actions preferences
   */
  async getPreferences(userId: string): Promise<QuickActionsPreferences> {
    // Check cache first
    if (this.preferencesCache.has(userId)) {
      return this.preferencesCache.get(userId)!;
    }

    try {
      // Try to load from database
      try {
        const result = await client.models.QuickActionsPreferences.get({ userId });
        if (result.data) {
          const prefs: QuickActionsPreferences = {
            userId: result.data.userId,
            actions: result.data.actions as any,
            lastUpdated: result.data.lastUpdated,
          };
          this.preferencesCache.set(userId, prefs);
          return prefs;
        }
      } catch (error) {
        // Model might not exist, try fallback
      }

      // Fallback to AsyncStorage
      const stored = await AsyncStorage.getItem(`quick_actions_prefs_${userId}`);
      if (stored) {
        const prefs = JSON.parse(stored) as QuickActionsPreferences;
        this.preferencesCache.set(userId, prefs);
        return prefs;
      }

      // Return defaults
      const defaultPrefs: QuickActionsPreferences = {
        userId,
        actions: { ...DEFAULT_PREFERENCES },
        lastUpdated: new Date().toISOString(),
      };
      this.preferencesCache.set(userId, defaultPrefs);
      return defaultPrefs;
    } catch (error) {
      console.error('Error loading quick actions preferences:', error);
      // Return defaults on error
      const defaultPrefs: QuickActionsPreferences = {
        userId,
        actions: { ...DEFAULT_PREFERENCES },
        lastUpdated: new Date().toISOString(),
      };
      return defaultPrefs;
    }
  }

  /**
   * Update user's quick actions preferences
   */
  async updatePreferences(
    userId: string,
    actions: Partial<QuickActionsPreferences['actions']>
  ): Promise<boolean> {
    try {
      const current = await this.getPreferences(userId);
      const updated: QuickActionsPreferences = {
        userId,
        actions: {
          ...current.actions,
          ...actions,
        },
        lastUpdated: new Date().toISOString(),
      };

      // Update cache
      this.preferencesCache.set(userId, updated);

      // Save to database
      try {
        await client.models.QuickActionsPreferences.create(updated as any);
      } catch (error) {
        // Fallback to AsyncStorage
        await AsyncStorage.setItem(
          `quick_actions_prefs_${userId}`,
          JSON.stringify(updated)
        );
      }

      return true;
    } catch (error) {
      console.error('Error updating quick actions preferences:', error);
      return false;
    }
  }

  /**
   * Toggle a specific action
   */
  async toggleAction(userId: string, actionId: QuickActionId): Promise<boolean> {
    const current = await this.getPreferences(userId);
    return await this.updatePreferences(userId, {
      [actionId]: !current.actions[actionId],
    });
  }

  /**
   * Reset to defaults
   */
  async resetToDefaults(userId: string): Promise<boolean> {
    return await this.updatePreferences(userId, { ...DEFAULT_PREFERENCES });
  }

  /**
   * Get action visibility array for UniversalComponentHeader
   * Maps to showActions prop: [ai_reference, copy, minting, prediction, information, donate, send_message, share]
   */
  async getActionVisibilityArray(userId: string): Promise<boolean[]> {
    const prefs = await this.getPreferences(userId);
    return [
      prefs.actions.ai_reference,  // 0: I (with circle)
      prefs.actions.copy,           // 1: © Copy
      prefs.actions.minting,        // 2: ® Minting
      prefs.actions.prediction,     // 3: ™ Prediction
      prefs.actions.information,    // 4: ℹ Information
      prefs.actions.donate,         // 5: $ Donate
      prefs.actions.send_message,   // 6: ℠ Send Message
      prefs.actions.share,          // 7: Share icon
    ];
  }
}

export default QuickActionsPreferencesService.getInstance();


