/**
 * No OAuth Demo Service
 * 
 * Give users the entire application without OAuth
 * Show standard no login content from these platforms evenly
 * to show what it's like to have them all connected
 */

export interface PlatformDemoContent {
  platformId: string;
  platformName: string;
  contentType: string;
  content: any;
  isStandard: boolean; // Standard no-login content
  displayOrder: number; // For even distribution
}

export interface DemoContentConfig {
  userId: string;
  platforms: string[]; // Platforms to show content from
  evenDistribution: boolean; // Show content evenly
  contentTypes: string[]; // Types of content to show
}

class NoOAuthDemoService {
  private static instance: NoOAuthDemoService;
  private demoConfigs: Map<string, DemoContentConfig> = new Map(); // userId -> config
  private platformContent: Map<string, PlatformDemoContent[]> = new Map(); // platformId -> content

  private readonly STANDARD_PLATFORMS = [
    'youtube', 'twitter', 'reddit', 'github', 'discord', 'spotify',
    'instagram', 'facebook', 'linkedin', 'tiktok', 'twitch',
  ];

  private constructor() {
    this.initializeStandardContent();
  }

  public static getInstance(): NoOAuthDemoService {
    if (!NoOAuthDemoService.instance) {
      NoOAuthDemoService.instance = new NoOAuthDemoService();
    }
    return NoOAuthDemoService.instance;
  }

  /**
   * Initialize standard no-login content for platforms
   */
  private initializeStandardContent(): void {
    this.STANDARD_PLATFORMS.forEach((platform, index) => {
      const content: PlatformDemoContent[] = [
        {
          platformId: platform,
          platformName: platform.charAt(0).toUpperCase() + platform.slice(1),
          contentType: 'feed',
          content: {
            title: `Sample ${platform} content`,
            description: `This is what ${platform} content looks like when connected`,
          },
          isStandard: true,
          displayOrder: index,
        },
      ];
      this.platformContent.set(platform, content);
    });
  }

  /**
   * Initialize demo for user (no OAuth)
   */
  async initializeDemo(userId: string): Promise<DemoContentConfig> {
    const config: DemoContentConfig = {
      userId,
      platforms: [...this.STANDARD_PLATFORMS],
      evenDistribution: true,
      contentTypes: ['feed', 'posts', 'videos', 'music'],
    };

    this.demoConfigs.set(userId, config);
    return config;
  }

  /**
   * Get demo content for user (evenly distributed)
   */
  async getDemoContent(userId: string, limit: number = 20): Promise<PlatformDemoContent[]> {
    const config = this.demoConfigs.get(userId);
    if (!config) {
      await this.initializeDemo(userId);
      return this.getDemoContent(userId, limit);
    }

    const allContent: PlatformDemoContent[] = [];

    // Get content from all platforms
    config.platforms.forEach(platformId => {
      const platformContent = this.platformContent.get(platformId) || [];
      allContent.push(...platformContent);
    });

    // Evenly distribute if enabled
    if (config.evenDistribution) {
      return this.distributeEvenly(allContent, limit);
    }

    return allContent.slice(0, limit);
  }

  /**
   * Distribute content evenly across platforms
   */
  private distributeEvenly(content: PlatformDemoContent[], limit: number): PlatformDemoContent[] {
    // Group by platform
    const byPlatform = new Map<string, PlatformDemoContent[]>();
    content.forEach(item => {
      const existing = byPlatform.get(item.platformId) || [];
      existing.push(item);
      byPlatform.set(item.platformId, existing);
    });

    // Distribute evenly
    const distributed: PlatformDemoContent[] = [];
    const platforms = Array.from(byPlatform.keys());
    const itemsPerPlatform = Math.ceil(limit / platforms.length);

    platforms.forEach(platformId => {
      const platformContent = byPlatform.get(platformId) || [];
      distributed.push(...platformContent.slice(0, itemsPerPlatform));
    });

    return distributed.slice(0, limit);
  }

  /**
   * Get demo config for user
   */
  getDemoConfig(userId: string): DemoContentConfig | null {
    return this.demoConfigs.get(userId) || null;
  }

  /**
   * Update demo config
   */
  async updateDemoConfig(
    userId: string,
    updates: Partial<DemoContentConfig>
  ): Promise<DemoContentConfig> {
    const existing = this.demoConfigs.get(userId) || await this.initializeDemo(userId);
    const updated = { ...existing, ...updates };
    this.demoConfigs.set(userId, updated);
    return updated;
  }
}

export default NoOAuthDemoService.getInstance();


