/**
 * CloudSaveService - Manages cloud save functionality
 * 
 * Features:
 * - Check if cloud save is enabled before saving
 * - Only save data when cloud save is enabled
 * - Support for OAuth cloud providers (Google, AWS, Azure, GCP)
 */

class CloudSaveService {
  private static instance: CloudSaveService;
  private cloudSaveEnabled: Map<string, boolean> = new Map(); // userId -> enabled

  private constructor() {}

  public static getInstance(): CloudSaveService {
    if (!CloudSaveService.instance) {
      CloudSaveService.instance = new CloudSaveService();
    }
    return CloudSaveService.instance;
  }

  /**
   * Check if cloud save is enabled for a user
   */
  async isCloudSaveEnabled(userId: string): Promise<boolean> {
    // Check if already cached
    if (this.cloudSaveEnabled.has(userId)) {
      return this.cloudSaveEnabled.get(userId)!;
    }

    // Check for cloud OAuth providers
    try {
      const OAuthService = require('./OAuthService').default;
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(userId);
      
      // Check for cloud OAuth providers (Google, AWS, Azure, GCP)
      const cloudProviders = ['google', 'aws', 'azure', 'gcp'];
      const hasOAuthCloud = connectedProviders.some(p => cloudProviders.includes(p.toLowerCase()));
      
      if (hasOAuthCloud) {
        this.cloudSaveEnabled.set(userId, true);
        return true;
      }

      // Check for rented compute
      const MultiProviderService = require('./MultiProviderService').default;
      const providerService = MultiProviderService.getInstance();
      const setup = await providerService.getUserProviderSetup(userId);
      
      if (setup.activeProviders.length > 0) {
        this.cloudSaveEnabled.set(userId, true);
        return true;
      }

      // Check for hardware operators
      const SelfHostingService = require('./SelfHostingService').default;
      const hostingService = SelfHostingService.getInstance();
      const operators = await hostingService.getUserOperators(userId);
      
      if (operators.length > 0) {
        this.cloudSaveEnabled.set(userId, true);
        return true;
      }

      this.cloudSaveEnabled.set(userId, false);
      return false;
    } catch (error) {
      console.error('Error checking cloud save status:', error);
      return false;
    }
  }

  /**
   * Enable cloud save for a user
   */
  async enableCloudSave(userId: string): Promise<void> {
    this.cloudSaveEnabled.set(userId, true);
  }

  /**
   * Disable cloud save for a user
   */
  async disableCloudSave(userId: string): Promise<void> {
    this.cloudSaveEnabled.set(userId, false);
  }

  /**
   * Save data only if cloud save is enabled
   */
  async saveIfEnabled(
    userId: string,
    saveFunction: () => Promise<void>
  ): Promise<{
    success: boolean;
    saved: boolean;
    error?: string;
  }> {
    try {
      const enabled = await this.isCloudSaveEnabled(userId);
      
      if (!enabled) {
        return {
          success: true,
          saved: false,
          error: 'Cloud save is not enabled',
        };
      }

      await saveFunction();
      return {
        success: true,
        saved: true,
      };
    } catch (error) {
      return {
        success: false,
        saved: false,
        error: error instanceof Error ? error.message : 'Failed to save',
      };
    }
  }
}

export default CloudSaveService.getInstance();

