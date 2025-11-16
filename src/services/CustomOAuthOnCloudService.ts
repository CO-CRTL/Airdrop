/**
 * Custom OAuth on Cloud Service
 * Allows users to create custom OAuth providers on top of cloud infrastructure
 * Can be added under partner providers or as separate
 */

export interface CustomOAuthConfig {
  id: string;
  userId: string;
  cloudId: string;
  oauthName: string;
  oauthType: 'partner' | 'separate';
  oauthConfig: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    scopes: string[];
    authUrl: string;
    tokenUrl: string;
  };
  createdAt: Date;
  isActive: boolean;
}

export default class CustomOAuthOnCloudService {
  private static instance: CustomOAuthOnCloudService;
  private customOAuths: Map<string, CustomOAuthConfig> = new Map();

  private constructor() {}

  public static getInstance(): CustomOAuthOnCloudService {
    if (!CustomOAuthOnCloudService.instance) {
      CustomOAuthOnCloudService.instance = new CustomOAuthOnCloudService();
    }
    return CustomOAuthOnCloudService.instance;
  }

  /**
   * Create custom OAuth on top of cloud
   * Can be added under partner providers or as separate
   */
  async createCustomOAuthOnCloud(params: {
    userId: string;
    cloudId: string;
    oauthName: string;
    oauthType: 'partner' | 'separate';
    oauthConfig: CustomOAuthConfig['oauthConfig'];
  }): Promise<{ success: boolean; oauthId?: string; error?: string }> {
    try {
      const oauthId = `custom_oauth_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const customOAuth: CustomOAuthConfig = {
        id: oauthId,
        userId: params.userId,
        cloudId: params.cloudId,
        oauthName: params.oauthName,
        oauthType: params.oauthType,
        oauthConfig: params.oauthConfig,
        createdAt: new Date(),
        isActive: true,
      };

      this.customOAuths.set(oauthId, customOAuth);

      // If partner type, add to partner providers list
      if (params.oauthType === 'partner') {
        // TODO: Integrate with OAuthPartnersService to add as partner
      }

      return { success: true, oauthId };
    } catch (error) {
      console.error('Error creating custom OAuth on cloud:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create custom OAuth',
      };
    }
  }

  /**
   * Get all custom OAuths for a user
   */
  async getUserCustomOAuths(userId: string): Promise<CustomOAuthConfig[]> {
    return Array.from(this.customOAuths.values()).filter(oauth => oauth.userId === userId);
  }

  /**
   * Get custom OAuth by ID
   */
  async getCustomOAuth(oauthId: string): Promise<CustomOAuthConfig | null> {
    return this.customOAuths.get(oauthId) || null;
  }
}

