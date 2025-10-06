import AsyncStorage from '@react-native-async-storage/async-storage';

export type MiningVerificationMethod = 'online' | 'onchain';

class UserPreferencesService {
  private static instance: UserPreferencesService;
  private static readonly MINING_VERIFICATION_KEY = 'mining_verification_method';
  private static readonly NOTIFICATIONS_KEY = 'notifications_enabled';
  private static readonly DARK_MODE_KEY = 'dark_mode_enabled';

  private constructor() {}

  public static getInstance(): UserPreferencesService {
    if (!UserPreferencesService.instance) {
      UserPreferencesService.instance = new UserPreferencesService();
    }
    return UserPreferencesService.instance;
  }

  /**
   * Get the user's preferred mining verification method
   */
  public async getMiningVerificationMethod(): Promise<MiningVerificationMethod> {
    try {
      const method = await AsyncStorage.getItem(UserPreferencesService.MINING_VERIFICATION_KEY);
      return (method as MiningVerificationMethod) || 'online';
    } catch (error) {
      console.error('Error getting mining verification method:', error);
      return 'online';
    }
  }

  /**
   * Set the user's preferred mining verification method
   */
  public async setMiningVerificationMethod(method: MiningVerificationMethod): Promise<void> {
    try {
      await AsyncStorage.setItem(UserPreferencesService.MINING_VERIFICATION_KEY, method);
    } catch (error) {
      console.error('Error setting mining verification method:', error);
    }
  }

  /**
   * Get the user's notification preference
   */
  public async getNotificationsEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem(UserPreferencesService.NOTIFICATIONS_KEY);
      return enabled === 'true';
    } catch (error) {
      console.error('Error getting notifications preference:', error);
      return true; // Default to enabled
    }
  }

  /**
   * Set the user's notification preference
   */
  public async setNotificationsEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(UserPreferencesService.NOTIFICATIONS_KEY, enabled.toString());
    } catch (error) {
      console.error('Error setting notifications preference:', error);
    }
  }

  /**
   * Get the user's dark mode preference
   */
  public async getDarkModeEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem(UserPreferencesService.DARK_MODE_KEY);
      return enabled === 'true';
    } catch (error) {
      console.error('Error getting dark mode preference:', error);
      return false; // Default to light mode
    }
  }

  /**
   * Set the user's dark mode preference
   */
  public async setDarkModeEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(UserPreferencesService.DARK_MODE_KEY, enabled.toString());
    } catch (error) {
      console.error('Error setting dark mode preference:', error);
    }
  }

  /**
   * Clear all user preferences
   */
  public async clearAllPreferences(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        UserPreferencesService.MINING_VERIFICATION_KEY,
        UserPreferencesService.NOTIFICATIONS_KEY,
        UserPreferencesService.DARK_MODE_KEY,
      ]);
    } catch (error) {
      console.error('Error clearing user preferences:', error);
    }
  }

  /**
   * Get a string value by key
   */
  public async getString(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.error('Error getting string value:', error);
      return null;
    }
  }

  /**
   * Set a string value by key
   */
  public async setString(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.error('Error setting string value:', error);
    }
  }
}

export default UserPreferencesService;
