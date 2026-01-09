/**
 * On-Chain App Service
 * Post apps on-chain like videos
 * Open source option with cloud storage for private ownership
 * Access via AI models in header for redirects
 */

export interface OnChainApp {
  appId: string;
  name: string;
  description: string;
  creatorId: string;
  creatorName: string;
  isOpenSource: boolean;
  cloudStorageUrl?: string; // For private ownership
  sourceCodeUrl?: string; // For open source
  downloadLinks: Array<{
    platform: string;
    type: 'appstore' | 'download' | 'play_now';
    url: string;
  }>;
  pricing: {
    type: 'free' | 'paid' | 'freemium';
    price?: number;
    cloudComputeCost?: number;
  };
  monetization: {
    withinPlatform: boolean;
    external: boolean;
    onChainRewards: boolean;
  };
  onChainMetadata: {
    txHash?: string;
    policyId?: string;
    assetId?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AppPostRequest {
  name: string;
  description: string;
  creatorId: string;
  isOpenSource: boolean;
  cloudStorageUrl?: string;
  sourceCodeUrl?: string;
  downloadLinks: Array<{
    platform: string;
    type: 'appstore' | 'download' | 'play_now';
    url: string;
  }>;
  pricing: {
    type: 'free' | 'paid' | 'freemium';
    price?: number;
    cloudComputeCost?: number;
  };
}

class OnChainAppService {
  private static instance: OnChainAppService;
  private apps: Map<string, OnChainApp> = new Map();

  private constructor() {}

  public static getInstance(): OnChainAppService {
    if (!OnChainAppService.instance) {
      OnChainAppService.instance = new OnChainAppService();
    }
    return OnChainAppService.instance;
  }

  /**
   * Post app on-chain
   */
  public async postApp(request: AppPostRequest): Promise<OnChainApp> {
    const appId = `app_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const app: OnChainApp = {
      appId,
      name: request.name,
      description: request.description,
      creatorId: request.creatorId,
      creatorName: '', // Would get from user service
      isOpenSource: request.isOpenSource,
      cloudStorageUrl: request.cloudStorageUrl,
      sourceCodeUrl: request.sourceCodeUrl,
      downloadLinks: request.downloadLinks,
      pricing: request.pricing,
      monetization: {
        withinPlatform: request.pricing.type !== 'free',
        external: false,
        onChainRewards: true,
      },
      onChainMetadata: {
        // Would be populated after on-chain transaction
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Store app metadata on-chain (would integrate with blockchain service)
    // For now, just store locally
    this.apps.set(appId, app);

    return app;
  }

  /**
   * Get app by ID
   */
  public getApp(appId: string): OnChainApp | null {
    return this.apps.get(appId) || null;
  }

  /**
   * Get all on-chain apps
   */
  public getAllApps(): OnChainApp[] {
    return Array.from(this.apps.values());
  }

  /**
   * Get apps by creator
   */
  public getAppsByCreator(creatorId: string): OnChainApp[] {
    return Array.from(this.apps.values()).filter(app => app.creatorId === creatorId);
  }

  /**
   * Get open source apps
   */
  public getOpenSourceApps(): OnChainApp[] {
    return Array.from(this.apps.values()).filter(app => app.isOpenSource);
  }

  /**
   * Access app via AI redirect (for private ownership with cloud storage)
   */
  public async accessViaAI(appId: string, userId: string): Promise<string | null> {
    const app = this.apps.get(appId);
    if (!app) {
      return null;
    }

    // If open source, return source code URL
    if (app.isOpenSource && app.sourceCodeUrl) {
      return app.sourceCodeUrl;
    }

    // If private with cloud storage, check access permissions
    if (app.cloudStorageUrl) {
      // Would check if user has access
      // For now, return cloud storage URL
      return app.cloudStorageUrl;
    }

    return null;
  }
}

export default OnChainAppService.getInstance();












