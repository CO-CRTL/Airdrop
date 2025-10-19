/**
 * App Extension Service
 * Manages extensions for Figma, Adobe, VS Code, Chrome, and other platforms
 */

export interface AppExtension {
  id: string;
  name: string;
  description: string;
  version: string;
  platform: 'figma' | 'adobe' | 'vscode' | 'chrome' | 'firefox' | 'safari' | 'edge';
  category: 'productivity' | 'design' | 'development' | 'browser' | 'utility';
  icon: string;
  color: string;
  author: {
    id: string;
    name: string;
    email: string;
    avatar: string;
  };
  permissions: ExtensionPermission[];
  features: string[];
  pricing: {
    type: 'free' | 'freemium' | 'paid' | 'subscription';
    price?: number;
    currency?: string;
    trialDays?: number;
  };
  ratings: {
    average: number;
    count: number;
    distribution: { [rating: string]: number };
  };
  downloads: number;
  lastUpdated: Date;
  compatibility: {
    minVersion: string;
    maxVersion?: string;
    platforms: string[];
    requirements: string[];
  };
  status: 'active' | 'beta' | 'deprecated' | 'pending';
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  metadata: {
    manifest: any;
    screenshots: string[];
    documentation: string;
    supportUrl: string;
    privacyPolicy: string;
    termsOfService: string;
    changelog: ExtensionChangelog[];
    dependencies: string[];
    conflicts: string[];
  };
}

export interface ExtensionPermission {
  id: string;
  name: string;
  description: string;
  required: boolean;
  category: 'storage' | 'network' | 'system' | 'user_data' | 'platform_specific';
  scope: string[];
  warning?: string;
}

export interface ExtensionChangelog {
  version: string;
  date: Date;
  changes: string[];
  bugFixes: string[];
  newFeatures: string[];
  breakingChanges: string[];
}

export interface ExtensionInstallation {
  id: string;
  extensionId: string;
  userId: string;
  platform: string;
  version: string;
  installedAt: Date;
  lastUsed: Date;
  isEnabled: boolean;
  settings: { [key: string]: any };
  permissions: string[];
  status: 'installed' | 'enabled' | 'disabled' | 'error' | 'updating';
  error?: string;
}

export interface ExtensionUsage {
  extensionId: string;
  userId: string;
  platform: string;
  action: string;
  timestamp: Date;
  duration?: number;
  data?: any;
}

export interface ExtensionStore {
  platform: string;
  extensions: AppExtension[];
  categories: string[];
  featured: string[];
  trending: string[];
  newReleases: string[];
  updated: string[];
}

class AppExtensionService {
  private static instance: AppExtensionService;
  private extensions: Map<string, AppExtension> = new Map();
  private installations: Map<string, ExtensionInstallation[]> = new Map();
  private usage: Map<string, ExtensionUsage[]> = new Map();
  private stores: Map<string, ExtensionStore> = new Map();

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): AppExtensionService {
    if (!AppExtensionService.instance) {
      AppExtensionService.instance = new AppExtensionService();
    }
    return AppExtensionService.instance;
  }

  /**
   * Initialize the extension service
   */
  private initializeService(): void {
    console.log('App Extension Service initialized');
    this.initializeExtensions();
    this.initializeStores();
  }

  /**
   * Initialize sample extensions
   */
  private initializeExtensions(): void {
    const sampleExtensions = [
      // Figma Extensions
      {
        id: 'figma_universal_platform',
        name: 'Universal Platform Integration',
        description: 'Integrate your Figma designs with the Universal Platform ecosystem',
        version: '1.2.0',
        platform: 'figma',
        category: 'design',
        icon: '🎨',
        color: '#F24E1E',
        author: {
          id: 'author_1',
          name: 'Universal Platform Team',
          email: 'team@universalplatform.com',
          avatar: 'https://via.placeholder.com/40x40?text=UP'
        },
        permissions: [
          {
            id: 'figma_read',
            name: 'Read Figma Files',
            description: 'Access to read Figma file contents',
            required: true,
            category: 'platform_specific',
            scope: ['files:read']
          },
          {
            id: 'figma_write',
            name: 'Modify Figma Files',
            description: 'Ability to create and modify Figma components',
            required: false,
            category: 'platform_specific',
            scope: ['files:write']
          }
        ],
        features: [
          'Sync designs with Universal Platform',
          'Auto-generate platform components',
          'Real-time collaboration',
          'Version control integration',
          'Design system management'
        ],
        pricing: {
          type: 'freemium',
          price: 9.99,
          currency: 'USD',
          trialDays: 14
        },
        ratings: {
          average: 4.8,
          count: 1247,
          distribution: { '5': 892, '4': 267, '3': 67, '2': 15, '1': 6 }
        },
        downloads: 15420,
        lastUpdated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        compatibility: {
          minVersion: '1.0.0',
          platforms: ['figma'],
          requirements: ['Figma Desktop App', 'Internet Connection']
        },
        status: 'active',
        platformRank: 'diamond',
        trustScore: 95,
        metadata: {
          manifest: {
            name: 'Universal Platform Integration',
            version: '1.2.0',
            description: 'Integrate Figma with Universal Platform',
            main: 'code.js',
            ui: 'ui.html',
            permissions: ['files:read', 'files:write']
          },
          screenshots: [
            'https://via.placeholder.com/800x600?text=Figma+Extension+1',
            'https://via.placeholder.com/800x600?text=Figma+Extension+2'
          ],
          documentation: 'https://docs.universalplatform.com/figma',
          supportUrl: 'https://support.universalplatform.com/figma',
          privacyPolicy: 'https://universalplatform.com/privacy',
          termsOfService: 'https://universalplatform.com/terms',
          changelog: [
            {
              version: '1.2.0',
              date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              changes: ['Added real-time sync', 'Improved performance'],
              bugFixes: ['Fixed sync issues', 'Resolved UI bugs'],
              newFeatures: ['Auto-save', 'Batch operations'],
              breakingChanges: []
            }
          ],
          dependencies: ['universal-platform-core'],
          conflicts: []
        }
      },
      
      // Adobe Extensions
      {
        id: 'adobe_universal_platform',
        name: 'Universal Platform for Adobe',
        description: 'Seamlessly integrate Adobe Creative Suite with Universal Platform',
        version: '2.1.0',
        platform: 'adobe',
        category: 'design',
        icon: '🎭',
        color: '#FF0000',
        author: {
          id: 'author_1',
          name: 'Universal Platform Team',
          email: 'team@universalplatform.com',
          avatar: 'https://via.placeholder.com/40x40?text=UP'
        },
        permissions: [
          {
            id: 'adobe_read',
            name: 'Read Adobe Files',
            description: 'Access to read Adobe project files',
            required: true,
            category: 'platform_specific',
            scope: ['files:read', 'projects:read']
          },
          {
            id: 'adobe_export',
            name: 'Export Assets',
            description: 'Export assets to Universal Platform',
            required: true,
            category: 'platform_specific',
            scope: ['assets:export']
          }
        ],
        features: [
          'Photoshop integration',
          'Illustrator support',
          'After Effects workflow',
          'Premiere Pro sync',
          'Asset management',
          'Team collaboration'
        ],
        pricing: {
          type: 'subscription',
          price: 19.99,
          currency: 'USD',
          trialDays: 30
        },
        ratings: {
          average: 4.6,
          count: 892,
          distribution: { '5': 567, '4': 234, '3': 67, '2': 18, '1': 6 }
        },
        downloads: 8934,
        lastUpdated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        compatibility: {
          minVersion: '2.0.0',
          platforms: ['photoshop', 'illustrator', 'after-effects', 'premiere-pro'],
          requirements: ['Adobe Creative Cloud', 'Internet Connection']
        },
        status: 'active',
        platformRank: 'platinum',
        trustScore: 90,
        metadata: {
          manifest: {
            name: 'Universal Platform for Adobe',
            version: '2.1.0',
            description: 'Adobe Creative Suite integration',
            main: 'index.js',
            permissions: ['files:read', 'assets:export']
          },
          screenshots: [
            'https://via.placeholder.com/800x600?text=Adobe+Extension+1',
            'https://via.placeholder.com/800x600?text=Adobe+Extension+2'
          ],
          documentation: 'https://docs.universalplatform.com/adobe',
          supportUrl: 'https://support.universalplatform.com/adobe',
          privacyPolicy: 'https://universalplatform.com/privacy',
          termsOfService: 'https://universalplatform.com/terms',
          changelog: [
            {
              version: '2.1.0',
              date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
              changes: ['Added After Effects support', 'Improved performance'],
              bugFixes: ['Fixed export issues', 'Resolved memory leaks'],
              newFeatures: ['Batch processing', 'Cloud sync'],
              breakingChanges: ['Updated API requirements']
            }
          ],
          dependencies: ['universal-platform-core', 'adobe-sdk'],
          conflicts: ['old-adobe-extension']
        }
      },

      // VS Code Extensions
      {
        id: 'vscode_universal_platform',
        name: 'Universal Platform Dev Tools',
        description: 'Development tools and integrations for Universal Platform',
        version: '3.0.1',
        platform: 'vscode',
        category: 'development',
        icon: '💻',
        color: '#007ACC',
        author: {
          id: 'author_1',
          name: 'Universal Platform Team',
          email: 'team@universalplatform.com',
          avatar: 'https://via.placeholder.com/40x40?text=UP'
        },
        permissions: [
          {
            id: 'vscode_workspace',
            name: 'Workspace Access',
            description: 'Access to VS Code workspace files',
            required: true,
            category: 'platform_specific',
            scope: ['workspace:read', 'workspace:write']
          },
          {
            id: 'vscode_terminal',
            name: 'Terminal Access',
            description: 'Execute commands in VS Code terminal',
            required: false,
            category: 'system',
            scope: ['terminal:execute']
          }
        ],
        features: [
          'Code completion',
          'IntelliSense support',
          'Debugging tools',
          'Git integration',
          'API testing',
          'Deployment tools',
          'Live collaboration'
        ],
        pricing: {
          type: 'free'
        },
        ratings: {
          average: 4.9,
          count: 2156,
          distribution: { '5': 1892, '4': 201, '3': 45, '2': 12, '1': 6 }
        },
        downloads: 45678,
        lastUpdated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        compatibility: {
          minVersion: '1.60.0',
          platforms: ['vscode'],
          requirements: ['VS Code 1.60+', 'Node.js 16+']
        },
        status: 'active',
        platformRank: 'diamond',
        trustScore: 98,
        metadata: {
          manifest: {
            name: 'Universal Platform Dev Tools',
            version: '3.0.1',
            description: 'VS Code extension for Universal Platform development',
            main: './out/extension.js',
            activationEvents: ['onCommand:universalplatform.start'],
            contributes: {
              commands: [
                {
                  command: 'universalplatform.start',
                  title: 'Start Universal Platform'
                }
              ]
            }
          },
          screenshots: [
            'https://via.placeholder.com/800x600?text=VS+Code+Extension+1',
            'https://via.placeholder.com/800x600?text=VS+Code+Extension+2'
          ],
          documentation: 'https://docs.universalplatform.com/vscode',
          supportUrl: 'https://support.universalplatform.com/vscode',
          privacyPolicy: 'https://universalplatform.com/privacy',
          termsOfService: 'https://universalplatform.com/terms',
          changelog: [
            {
              version: '3.0.1',
              date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
              changes: ['Fixed IntelliSense', 'Improved performance'],
              bugFixes: ['Fixed debugger issues', 'Resolved memory leaks'],
              newFeatures: ['Live collaboration', 'Enhanced debugging'],
              breakingChanges: []
            }
          ],
          dependencies: ['universal-platform-core', 'typescript'],
          conflicts: []
        }
      },

      // Chrome Extensions
      {
        id: 'chrome_universal_platform',
        name: 'Universal Platform Browser',
        description: 'Browser extension for Universal Platform integration',
        version: '4.2.0',
        platform: 'chrome',
        category: 'browser',
        icon: '🌐',
        color: '#4285F4',
        author: {
          id: 'author_1',
          name: 'Universal Platform Team',
          email: 'team@universalplatform.com',
          avatar: 'https://via.placeholder.com/40x40?text=UP'
        },
        permissions: [
          {
            id: 'chrome_tabs',
            name: 'Tab Access',
            description: 'Access to browser tabs for Universal Platform integration',
            required: true,
            category: 'platform_specific',
            scope: ['tabs']
          },
          {
            id: 'chrome_storage',
            name: 'Storage Access',
            description: 'Store Universal Platform data locally',
            required: true,
            category: 'storage',
            scope: ['storage']
          }
        ],
        features: [
          'Universal Platform toolbar',
          'Quick access to all platforms',
          'Cross-platform sharing',
          'Real-time notifications',
          'Bookmark sync',
          'Password management',
          'Ad blocking',
          'Privacy protection'
        ],
        pricing: {
          type: 'free'
        },
        ratings: {
          average: 4.7,
          count: 3456,
          distribution: { '5': 2678, '4': 567, '3': 145, '2': 45, '1': 21 }
        },
        downloads: 78901,
        lastUpdated: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        compatibility: {
          minVersion: '88.0.0',
          platforms: ['chrome', 'edge', 'brave'],
          requirements: ['Chrome 88+', 'Internet Connection']
        },
        status: 'active',
        platformRank: 'diamond',
        trustScore: 92,
        metadata: {
          manifest: {
            name: 'Universal Platform Browser',
            version: '4.2.0',
            description: 'Browser extension for Universal Platform',
            manifest_version: 3,
            permissions: ['tabs', 'storage', 'notifications'],
            action: {
              default_popup: 'popup.html',
              default_title: 'Universal Platform'
            }
          },
          screenshots: [
            'https://via.placeholder.com/800x600?text=Chrome+Extension+1',
            'https://via.placeholder.com/800x600?text=Chrome+Extension+2'
          ],
          documentation: 'https://docs.universalplatform.com/chrome',
          supportUrl: 'https://support.universalplatform.com/chrome',
          privacyPolicy: 'https://universalplatform.com/privacy',
          termsOfService: 'https://universalplatform.com/terms',
          changelog: [
            {
              version: '4.2.0',
              date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
              changes: ['Added privacy features', 'Improved performance'],
              bugFixes: ['Fixed notification issues', 'Resolved sync problems'],
              newFeatures: ['Ad blocking', 'Enhanced security'],
              breakingChanges: []
            }
          ],
          dependencies: ['universal-platform-core'],
          conflicts: ['old-chrome-extension']
        }
      }
    ];

    sampleExtensions.forEach(extension => {
      this.extensions.set(extension.id, extension as AppExtension);
    });
  }

  /**
   * Initialize extension stores
   */
  private initializeStores(): void {
    const platforms = ['figma', 'adobe', 'vscode', 'chrome'];
    
    platforms.forEach(platform => {
      const platformExtensions = Array.from(this.extensions.values())
        .filter(ext => ext.platform === platform);
      
      this.stores.set(platform, {
        platform,
        extensions: platformExtensions,
        categories: [...new Set(platformExtensions.map(ext => ext.category))],
        featured: platformExtensions
          .sort((a, b) => b.ratings.average - a.ratings.average)
          .slice(0, 5)
          .map(ext => ext.id),
        trending: platformExtensions
          .sort((a, b) => b.downloads - a.downloads)
          .slice(0, 5)
          .map(ext => ext.id),
        newReleases: platformExtensions
          .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
          .slice(0, 5)
          .map(ext => ext.id),
        updated: platformExtensions
          .filter(ext => ext.lastUpdated > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
          .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
          .slice(0, 5)
          .map(ext => ext.id)
      });
    });
  }

  /**
   * Get extensions by platform
   */
  public getExtensionsByPlatform(platform: string): AppExtension[] {
    return Array.from(this.extensions.values())
      .filter(ext => ext.platform === platform)
      .sort((a, b) => b.ratings.average - a.ratings.average);
  }

  /**
   * Get extension by ID
   */
  public getExtension(extensionId: string): AppExtension | undefined {
    return this.extensions.get(extensionId);
  }

  /**
   * Search extensions
   */
  public searchExtensions(
    query: string,
    platform?: string,
    category?: string,
    limit: number = 20
  ): AppExtension[] {
    let filteredExtensions = Array.from(this.extensions.values());

    // Filter by platform
    if (platform) {
      filteredExtensions = filteredExtensions.filter(ext => ext.platform === platform);
    }

    // Filter by category
    if (category) {
      filteredExtensions = filteredExtensions.filter(ext => ext.category === category);
    }

    // Search by query
    if (query.trim()) {
      const searchQuery = query.toLowerCase();
      filteredExtensions = filteredExtensions.filter(ext =>
        ext.name.toLowerCase().includes(searchQuery) ||
        ext.description.toLowerCase().includes(searchQuery) ||
        ext.features.some(feature => feature.toLowerCase().includes(searchQuery))
      );
    }

    // Sort by rating and downloads
    filteredExtensions.sort((a, b) => {
      const ratingDiff = b.ratings.average - a.ratings.average;
      if (ratingDiff !== 0) return ratingDiff;
      return b.downloads - a.downloads;
    });

    return filteredExtensions.slice(0, limit);
  }

  /**
   * Install extension
   */
  public async installExtension(
    extensionId: string,
    userId: string,
    platform: string
  ): Promise<{
    success: boolean;
    installationId?: string;
    error?: string;
  }> {
    try {
      const extension = this.extensions.get(extensionId);
      if (!extension) {
        return { success: false, error: 'Extension not found' };
      }

      // Check if already installed
      const userInstallations = this.installations.get(userId) || [];
      const existingInstallation = userInstallations.find(
        inst => inst.extensionId === extensionId && inst.platform === platform
      );

      if (existingInstallation) {
        return { success: false, error: 'Extension already installed' };
      }

      // Create installation
      const installationId = `inst_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const installation: ExtensionInstallation = {
        id: installationId,
        extensionId,
        userId,
        platform,
        version: extension.version,
        installedAt: new Date(),
        lastUsed: new Date(),
        isEnabled: true,
        settings: {},
        permissions: extension.permissions
          .filter(perm => perm.required)
          .map(perm => perm.id),
        status: 'installed'
      };

      userInstallations.push(installation);
      this.installations.set(userId, userInstallations);

      return {
        success: true,
        installationId
      };

    } catch (error) {
      console.error('Install extension error:', error);
      return {
        success: false,
        error: 'Failed to install extension'
      };
    }
  }

  /**
   * Uninstall extension
   */
  public async uninstallExtension(
    extensionId: string,
    userId: string,
    platform: string
  ): Promise<boolean> {
    try {
      const userInstallations = this.installations.get(userId) || [];
      const installationIndex = userInstallations.findIndex(
        inst => inst.extensionId === extensionId && inst.platform === platform
      );

      if (installationIndex === -1) {
        return false;
      }

      userInstallations.splice(installationIndex, 1);
      this.installations.set(userId, userInstallations);

      return true;

    } catch (error) {
      console.error('Uninstall extension error:', error);
      return false;
    }
  }

  /**
   * Get user's installed extensions
   */
  public getUserExtensions(userId: string): ExtensionInstallation[] {
    return this.installations.get(userId) || [];
  }

  /**
   * Enable/disable extension
   */
  public async toggleExtension(
    extensionId: string,
    userId: string,
    platform: string,
    enabled: boolean
  ): Promise<boolean> {
    try {
      const userInstallations = this.installations.get(userId) || [];
      const installation = userInstallations.find(
        inst => inst.extensionId === extensionId && inst.platform === platform
      );

      if (!installation) {
        return false;
      }

      installation.isEnabled = enabled;
      installation.status = enabled ? 'enabled' : 'disabled';
      this.installations.set(userId, userInstallations);

      return true;

    } catch (error) {
      console.error('Toggle extension error:', error);
      return false;
    }
  }

  /**
   * Record extension usage
   */
  public recordUsage(
    extensionId: string,
    userId: string,
    platform: string,
    action: string,
    duration?: number,
    data?: any
  ): void {
    try {
      const usage: ExtensionUsage = {
        extensionId,
        userId,
        platform,
        action,
        timestamp: new Date(),
        duration,
        data
      };

      const userUsage = this.usage.get(userId) || [];
      userUsage.push(usage);
      this.usage.set(userId, userUsage);

      // Update last used time
      const userInstallations = this.installations.get(userId) || [];
      const installation = userInstallations.find(
        inst => inst.extensionId === extensionId && inst.platform === platform
      );

      if (installation) {
        installation.lastUsed = new Date();
        this.installations.set(userId, userInstallations);
      }

    } catch (error) {
      console.error('Record usage error:', error);
    }
  }

  /**
   * Get extension store
   */
  public getExtensionStore(platform: string): ExtensionStore | undefined {
    return this.stores.get(platform);
  }

  /**
   * Get featured extensions
   */
  public getFeaturedExtensions(platform?: string): AppExtension[] {
    if (platform) {
      const store = this.stores.get(platform);
      if (!store) return [];
      
      return store.featured
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
    }

    // Get featured from all platforms
    const allFeatured: AppExtension[] = [];
    this.stores.forEach(store => {
      const featured = store.featured
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
      allFeatured.push(...featured);
    });

    return allFeatured
      .sort((a, b) => b.ratings.average - a.ratings.average)
      .slice(0, 10);
  }

  /**
   * Get trending extensions
   */
  public getTrendingExtensions(platform?: string): AppExtension[] {
    if (platform) {
      const store = this.stores.get(platform);
      if (!store) return [];
      
      return store.trending
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
    }

    // Get trending from all platforms
    const allTrending: AppExtension[] = [];
    this.stores.forEach(store => {
      const trending = store.trending
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
      allTrending.push(...trending);
    });

    return allTrending
      .sort((a, b) => b.downloads - a.downloads)
      .slice(0, 10);
  }

  /**
   * Get new releases
   */
  public getNewReleases(platform?: string): AppExtension[] {
    if (platform) {
      const store = this.stores.get(platform);
      if (!store) return [];
      
      return store.newReleases
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
    }

    // Get new releases from all platforms
    const allNewReleases: AppExtension[] = [];
    this.stores.forEach(store => {
      const newReleases = store.newReleases
        .map(id => this.extensions.get(id))
        .filter(ext => ext !== undefined) as AppExtension[];
      allNewReleases.push(...newReleases);
    });

    return allNewReleases
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
      .slice(0, 10);
  }

  /**
   * Get extension statistics
   */
  public getExtensionStats(extensionId: string): {
    totalInstalls: number;
    activeInstalls: number;
    totalUsage: number;
    averageRating: number;
    platformBreakdown: { [platform: string]: number };
  } {
    const extension = this.extensions.get(extensionId);
    if (!extension) {
      return {
        totalInstalls: 0,
        activeInstalls: 0,
        totalUsage: 0,
        averageRating: 0,
        platformBreakdown: {}
      };
    }

    let totalInstalls = 0;
    let activeInstalls = 0;
    let totalUsage = 0;
    const platformBreakdown: { [platform: string]: number } = {};

    // Count installations
    this.installations.forEach(installations => {
      installations.forEach(installation => {
        if (installation.extensionId === extensionId) {
          totalInstalls++;
          if (installation.isEnabled) {
            activeInstalls++;
          }
          platformBreakdown[installation.platform] = 
            (platformBreakdown[installation.platform] || 0) + 1;
        }
      });
    });

    // Count usage
    this.usage.forEach(usageList => {
      usageList.forEach(usage => {
        if (usage.extensionId === extensionId) {
          totalUsage++;
        }
      });
    });

    return {
      totalInstalls,
      activeInstalls,
      totalUsage,
      averageRating: extension.ratings.average,
      platformBreakdown
    };
  }

  /**
   * Update extension settings
   */
  public updateExtensionSettings(
    extensionId: string,
    userId: string,
    platform: string,
    settings: { [key: string]: any }
  ): boolean {
    try {
      const userInstallations = this.installations.get(userId) || [];
      const installation = userInstallations.find(
        inst => inst.extensionId === extensionId && inst.platform === platform
      );

      if (!installation) {
        return false;
      }

      installation.settings = { ...installation.settings, ...settings };
      this.installations.set(userId, userInstallations);

      return true;

    } catch (error) {
      console.error('Update extension settings error:', error);
      return false;
    }
  }

  /**
   * Get extension categories
   */
  public getCategories(): string[] {
    const categories = new Set<string>();
    this.extensions.forEach(extension => {
      categories.add(extension.category);
    });
    return Array.from(categories);
  }

  /**
   * Get platforms
   */
  public getPlatforms(): string[] {
    const platforms = new Set<string>();
    this.extensions.forEach(extension => {
      platforms.add(extension.platform);
    });
    return Array.from(platforms);
  }
}

export default AppExtensionService;
