/**
 * Custom Widget Service
 * Create custom widget screens and website creation across all social mediums
 * Display analytics, datasets, and model results
 */

export interface CustomWidget {
  widgetId: string;
  userId: string;
  name: string;
  description: string;
  widgetType: 'analytics' | 'dataset' | 'model_result' | 'chart' | 'embed';
  dataSource: {
    type: 'minted_data' | 'analytics' | 'model' | 'sequence' | 'custom';
    sourceId: string;
  };
  layout: {
    width: number;
    height: number;
    position: { x: number; y: number };
    style: any;
  };
  socialPlatforms: Array<'twitter' | 'facebook' | 'instagram' | 'linkedin' | 'tiktok' | 'youtube' | 'custom'>;
  embedCode?: string;
  shareUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomWebsite {
  websiteId: string;
  userId: string;
  name: string;
  domain?: string;
  pages: Array<{
    pageId: string;
    name: string;
    widgets: string[]; // Widget IDs
    layout: any;
  }>;
  socialIntegration: {
    platforms: string[];
    autoShare: boolean;
  };
  published: boolean;
  publishedUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

class CustomWidgetService {
  private static instance: CustomWidgetService;
  private widgets: Map<string, CustomWidget> = new Map();
  private websites: Map<string, CustomWebsite> = new Map();

  private constructor() {}

  public static getInstance(): CustomWidgetService {
    if (!CustomWidgetService.instance) {
      CustomWidgetService.instance = new CustomWidgetService();
    }
    return CustomWidgetService.instance;
  }

  /**
   * Create custom widget
   */
  async createWidget(
    userId: string,
    widget: Omit<CustomWidget, 'widgetId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; widgetId?: string; embedCode?: string; error?: string }> {
    try {
      const widgetId = `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const fullWidget: CustomWidget = {
        ...widget,
        widgetId,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Generate embed code
      const embedCode = this.generateEmbedCode(fullWidget);
      fullWidget.embedCode = embedCode;

      // Generate share URL
      const shareUrl = this.generateShareUrl(fullWidget);
      fullWidget.shareUrl = shareUrl;

      this.widgets.set(widgetId, fullWidget);

      return {
        success: true,
        widgetId,
        embedCode
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create widget'
      };
    }
  }

  /**
   * Generate embed code for widget
   */
  private generateEmbedCode(widget: CustomWidget): string {
    // In production, this would generate actual embed code
    return `<iframe src="${widget.shareUrl}" width="${widget.layout.width}" height="${widget.layout.height}" frameborder="0"></iframe>`;
  }

  /**
   * Generate share URL for widget
   */
  private generateShareUrl(widget: CustomWidget): string {
    return `https://cohw.app/widget/${widget.widgetId}`;
  }

  /**
   * Create custom website
   */
  async createWebsite(
    userId: string,
    website: Omit<CustomWebsite, 'websiteId' | 'createdAt' | 'updatedAt' | 'published'>
  ): Promise<{ success: boolean; websiteId?: string; error?: string }> {
    try {
      const websiteId = `website_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const fullWebsite: CustomWebsite = {
        ...website,
        websiteId,
        published: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      this.websites.set(websiteId, fullWebsite);

      return { success: true, websiteId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create website'
      };
    }
  }

  /**
   * Publish website
   */
  async publishWebsite(
    websiteId: string,
    domain?: string
  ): Promise<{ success: boolean; publishedUrl?: string; error?: string }> {
    try {
      const website = this.websites.get(websiteId);
      if (!website) {
        return { success: false, error: 'Website not found' };
      }

      website.published = true;
      website.domain = domain;
      website.publishedUrl = domain || `https://cohw.app/sites/${websiteId}`;
      website.updatedAt = new Date();

      // Auto-share to social platforms if enabled
      if (website.socialIntegration.autoShare) {
        await this.autoShareToSocial(website);
      }

      return {
        success: true,
        publishedUrl: website.publishedUrl
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to publish website'
      };
    }
  }

  /**
   * Auto-share website to social platforms
   */
  private async autoShareToSocial(website: CustomWebsite): Promise<void> {
    // In production, this would:
    // 1. Generate social media posts for each platform
    // 2. Use OAuth to post to Twitter, Facebook, Instagram, etc.
    // 3. Schedule posts if needed

    for (const platform of website.socialIntegration.platforms) {
      console.log(`Auto-sharing to ${platform}: ${website.publishedUrl}`);
    }
  }

  /**
   * Share widget to social platform
   */
  async shareWidgetToSocial(
    widgetId: string,
    platform: CustomWidget['socialPlatforms'][0]
  ): Promise<{ success: boolean; shareUrl?: string; error?: string }> {
    try {
      const widget = this.widgets.get(widgetId);
      if (!widget) {
        return { success: false, error: 'Widget not found' };
      }

      // Generate platform-specific share URL
      const shareUrl = this.generateSocialShareUrl(widget, platform);

      return {
        success: true,
        shareUrl
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to share widget'
      };
    }
  }

  /**
   * Generate social platform share URL
   */
  private generateSocialShareUrl(
    widget: CustomWidget,
    platform: string
  ): string {
    const baseUrl = widget.shareUrl || `https://cohw.app/widget/${widget.widgetId}`;
    
    switch (platform) {
      case 'twitter':
        return `https://twitter.com/intent/tweet?url=${encodeURIComponent(baseUrl)}&text=${encodeURIComponent(widget.name)}`;
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(baseUrl)}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(baseUrl)}`;
      default:
        return baseUrl;
    }
  }

  /**
   * Get user's widgets
   */
  getUserWidgets(userId: string): CustomWidget[] {
    return Array.from(this.widgets.values())
      .filter(w => w.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get user's websites
   */
  getUserWebsites(userId: string): CustomWebsite[] {
    return Array.from(this.websites.values())
      .filter(w => w.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get widget by ID
   */
  getWidget(widgetId: string): CustomWidget | undefined {
    return this.widgets.get(widgetId);
  }

  /**
   * Get website by ID
   */
  getWebsite(websiteId: string): CustomWebsite | undefined {
    return this.websites.get(websiteId);
  }
}

export default CustomWidgetService.getInstance();

