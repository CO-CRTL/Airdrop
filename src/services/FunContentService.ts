/**
 * Fun Content Service
 * /fun - Funny video from provider (OAuth)
 * /cheese - Find funny content from outside OAuth
 */

export interface FunnyVideo {
  id: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  provider: string;
  duration?: number;
  views?: number;
}

export interface CheeseContent {
  id: string;
  title: string;
  url: string;
  source: string;
  type: 'video' | 'image' | 'text' | 'meme';
  thumbnailUrl?: string;
}

class FunContentService {
  private static instance: FunContentService;
  private readonly EXTERNAL_SOURCES = [
    'reddit',
    'imgur',
    'giphy',
    '9gag',
    'twitter',
  ];

  private constructor() {}

  public static getInstance(): FunContentService {
    if (!FunContentService.instance) {
      FunContentService.instance = new FunContentService();
    }
    return FunContentService.instance;
  }

  /**
   * Get funny video from provider (OAuth)
   */
  public async getFunnyVideo(userId?: string): Promise<FunnyVideo> {
    try {
      // Get user's connected OAuth providers
      let providers: string[] = [];
      if (userId) {
        try {
          const OAuthService = (await import('./OAuthService')).default;
          const oauthService = OAuthService.getInstance();
          providers = await oauthService.getConnectedProviders(userId);
        } catch (error) {
          console.warn('Failed to get OAuth providers:', error);
        }
      }
      
      // Filter to video providers
      const videoProviders = ['youtube', 'tiktok', 'instagram', 'facebook', 'twitter'].filter(
        p => providers.includes(p) || !userId
      );
      
      // Pick random provider or default
      const selectedProvider = videoProviders.length > 0
        ? videoProviders[Math.floor(Math.random() * videoProviders.length)]
        : 'youtube';
      
      // In production, would fetch actual funny video from provider
      // For now, return placeholder
      return {
        id: `video_${Date.now()}`,
        title: `Funny Video from ${selectedProvider}`,
        url: `https://${selectedProvider}.com/watch/funny`,
        thumbnailUrl: `https://example.com/thumbnails/${selectedProvider}.jpg`,
        provider: selectedProvider,
        duration: 60,
        views: Math.floor(Math.random() * 1000000),
      };
    } catch (error) {
      // Fallback
      return {
        id: `video_${Date.now()}`,
        title: 'Funny Video',
        url: 'https://youtube.com/watch/funny',
        provider: 'youtube',
      };
    }
  }

  /**
   * Get funny content from outside OAuth (/cheese)
   */
  public async getCheeseContent(): Promise<CheeseContent> {
    // Pick random external source
    const source = this.EXTERNAL_SOURCES[Math.floor(Math.random() * this.EXTERNAL_SOURCES.length)];
    
    // In production, would fetch actual content from external source
    // For now, return placeholder
    const contentTypes: CheeseContent['type'][] = ['video', 'image', 'text', 'meme'];
    const randomType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
    
    return {
      id: `cheese_${Date.now()}`,
      title: `Funny ${randomType} from ${source}`,
      url: `https://${source}.com/funny`,
      source,
      type: randomType,
      thumbnailUrl: `https://example.com/thumbnails/${source}.jpg`,
    };
  }

  /**
   * Get multiple cheese content items
   */
  public async getCheeseContentBatch(count: number = 5): Promise<CheeseContent[]> {
    const items: CheeseContent[] = [];
    for (let i = 0; i < count; i++) {
      items.push(await this.getCheeseContent());
    }
    return items;
  }
}

export default FunContentService.getInstance();

