/**
 * Weather Content Service - Fetches YouTube videos and articles related to weather
 * Integrates YouTube Data API v3 and News API for weather-related content
 */

export interface WeatherVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  duration: string;
  viewCount?: string;
  url: string;
}

export interface WeatherArticle {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  author?: string;
  publishedAt: string;
  imageUrl?: string;
  content?: string;
}

export interface WeatherContent {
  videos: WeatherVideo[];
  articles: WeatherArticle[];
}

class WeatherContentService {
  private static instance: WeatherContentService;
  private youtubeApiKey?: string;
  private newsApiKey?: string;

  private constructor() {
    this.youtubeApiKey = process.env.GOOGLE_API_KEY || process.env.YOUTUBE_API_KEY;
    this.newsApiKey = process.env.NEWS_API_KEY;
  }

  public static getInstance(): WeatherContentService {
    if (!WeatherContentService.instance) {
      WeatherContentService.instance = new WeatherContentService();
    }
    return WeatherContentService.instance;
  }

  /**
   * Set API keys
   */
  public setApiKeys(youtubeKey?: string, newsKey?: string): void {
    if (youtubeKey) this.youtubeApiKey = youtubeKey;
    if (newsKey) this.newsApiKey = newsKey;
  }

  /**
   * Get weather-related YouTube videos
   */
  public async getWeatherVideos(
    query: string = 'weather',
    location?: string,
    maxResults: number = 5
  ): Promise<WeatherVideo[]> {
    if (!this.youtubeApiKey) {
      console.warn('YouTube API key not configured');
      return this.getMockVideos();
    }

    try {
      const searchQuery = location 
        ? `${query} ${location} weather forecast`
        : `${query} weather`;

      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(searchQuery)}&type=video&maxResults=${maxResults}&key=${this.youtubeApiKey}`
      );

      if (!response.ok) {
        throw new Error(`YouTube API error: ${response.status}`);
      }

      const data = await response.json();

      return data.items.map((item: any) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default.url,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        duration: '', // Would need video details API call
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`
      }));
    } catch (error) {
      console.error('Error fetching YouTube videos:', error);
      return this.getMockVideos();
    }
  }

  /**
   * Get weather-related articles from News API
   */
  public async getWeatherArticles(
    query: string = 'weather',
    location?: string,
    maxResults: number = 5
  ): Promise<WeatherArticle[]> {
    if (!this.newsApiKey) {
      console.warn('News API key not configured');
      return this.getMockArticles();
    }

    try {
      const searchQuery = location 
        ? `${query} ${location}`
        : query;

      const response = await fetch(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${maxResults}&apiKey=${this.newsApiKey}`
      );

      if (!response.ok) {
        throw new Error(`News API error: ${response.status}`);
      }

      const data = await response.json();

      return data.articles.map((article: any) => ({
        id: article.url,
        title: article.title,
        description: article.description,
        url: article.url,
        source: article.source.name,
        author: article.author,
        publishedAt: article.publishedAt,
        imageUrl: article.urlToImage,
        content: article.content
      }));
    } catch (error) {
      console.error('Error fetching articles:', error);
      return this.getMockArticles();
    }
  }

  /**
   * Get comprehensive weather content (videos + articles)
   */
  public async getWeatherContent(
    location?: string,
    weatherCondition?: string
  ): Promise<WeatherContent> {
    const query = weatherCondition || 'weather';

    const [videos, articles] = await Promise.all([
      this.getWeatherVideos(query, location, 5),
      this.getWeatherArticles(query, location, 5)
    ]);

    return { videos, articles };
  }

  /**
   * Get mock videos for development
   */
  private getMockVideos(): WeatherVideo[] {
    return [
      {
        id: 'mock1',
        title: 'Weather Forecast Explained',
        description: 'Learn how to read weather forecasts and understand meteorological data.',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        channelTitle: 'Weather Channel',
        publishedAt: new Date().toISOString(),
        duration: '5:30',
        url: 'https://www.youtube.com/watch?v=mock1'
      },
      {
        id: 'mock2',
        title: 'Understanding Climate vs Weather',
        description: 'The difference between climate patterns and daily weather conditions.',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        channelTitle: 'Science Channel',
        publishedAt: new Date().toISOString(),
        duration: '8:15',
        url: 'https://www.youtube.com/watch?v=mock2'
      },
      {
        id: 'mock3',
        title: 'Extreme Weather Safety Tips',
        description: 'How to stay safe during hurricanes, tornadoes, and other severe weather.',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        channelTitle: 'Safety First',
        publishedAt: new Date().toISOString(),
        duration: '10:00',
        url: 'https://www.youtube.com/watch?v=mock3'
      }
    ];
  }

  /**
   * Get mock articles for development
   */
  private getMockArticles(): WeatherArticle[] {
    return [
      {
        id: '1',
        title: 'Understanding Weather Patterns: A Complete Guide',
        description: 'Learn about how weather patterns form and affect our daily lives.',
        url: 'https://example.com/article1',
        source: 'Weather Science',
        author: 'John Doe',
        publishedAt: new Date().toISOString(),
        imageUrl: 'https://via.placeholder.com/400x200',
        content: 'Weather patterns are influenced by various atmospheric conditions...'
      },
      {
        id: '2',
        title: 'Climate Change and Its Impact on Local Weather',
        description: 'Exploring how climate change affects local weather conditions globally.',
        url: 'https://example.com/article2',
        source: 'Environmental News',
        author: 'Jane Smith',
        publishedAt: new Date().toISOString(),
        imageUrl: 'https://via.placeholder.com/400x200',
        content: 'Climate change is causing significant shifts in weather patterns...'
      },
      {
        id: '3',
        title: 'How Technology is Revolutionizing Weather Prediction',
        description: 'AI and machine learning are improving weather forecast accuracy.',
        url: 'https://example.com/article3',
        source: 'Tech Weather',
        author: 'Bob Johnson',
        publishedAt: new Date().toISOString(),
        imageUrl: 'https://via.placeholder.com/400x200',
        content: 'Modern technology is transforming how we predict weather...'
      }
    ];
  }

  /**
   * Get trending weather topics
   */
  public getTrendingTopics(): string[] {
    return [
      'Climate Change',
      'Hurricane Season',
      'Winter Weather',
      'Drought Conditions',
      'Tornado Safety',
      'Wildfire Warnings',
      'Air Quality Index',
      'UV Radiation',
      'Ocean Currents',
      'El Niño'
    ];
  }
}

export default WeatherContentService;

