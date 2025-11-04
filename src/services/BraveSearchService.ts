/**
 * BraveSearchService - Integration with Brave Search API
 * Uses search.brave.co (confirmed working)
 */

export interface BraveSearchResult {
  query: string;
  results: BraveSearchItem[];
  totalResults: number;
  took: number;
}

export interface BraveSearchItem {
  title: string;
  url: string;
  description: string;
  age?: string;
  language?: string;
  meta_url?: {
    hostname: string;
  };
}

export default class BraveSearchService {
  private static instance: BraveSearchService;
  private apiKey?: string;
  private readonly BASE_URL = 'https://api.search.brave.co/res/v1/web/search';
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private cache = new Map<string, { data: BraveSearchResult; timestamp: number }>();

  static getInstance(): BraveSearchService {
    if (!BraveSearchService.instance) {
      BraveSearchService.instance = new BraveSearchService();
    }
    return BraveSearchService.instance;
  }

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async search(
    query: string,
    options?: {
      count?: number;
      offset?: number;
      country?: string;
      searchLang?: string;
      safesearch?: 'off' | 'moderate' | 'strict';
    }
  ): Promise<BraveSearchResult> {
    const cacheKey = `${query}_${JSON.stringify(options)}`;
    const cached = this.cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    if (!this.apiKey) {
      throw new Error('Brave Search API key not configured. Set API key using setApiKey().');
    }

    try {
      const params = new URLSearchParams({
        q: query,
        count: String(options?.count || 10),
        offset: String(options?.offset || 0),
        ...(options?.country && { country: options.country }),
        ...(options?.searchLang && { search_lang: options.searchLang }),
        ...(options?.safesearch && { safesearch: options.safesearch }),
      });

      const response = await fetch(`${this.BASE_URL}?${params}`, {
        headers: {
          'X-Subscription-Token': this.apiKey,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Brave Search API error: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();

      const result: BraveSearchResult = {
        query,
        results: (data.web?.results || []).map((item: any) => ({
          title: item.title,
          url: item.url,
          description: item.description,
          age: item.age,
          language: item.language,
          meta_url: item.meta_url,
        })),
        totalResults: data.web?.total_results || 0,
        took: data.web?.took || 0,
      };

      this.cache.set(cacheKey, { data: result, timestamp: Date.now() });
      return result;
    } catch (error) {
      console.error('Brave Search error:', error);
      throw error;
    }
  }

  /**
   * Search images using Brave Search
   */
  async searchImages(
    query: string,
    options?: {
      count?: number;
      offset?: number;
      safesearch?: 'off' | 'moderate' | 'strict';
    }
  ): Promise<BraveSearchResult> {
    if (!this.apiKey) {
      throw new Error('Brave Search API key not configured');
    }

    try {
      const params = new URLSearchParams({
        q: query,
        count: String(options?.count || 10),
        offset: String(options?.offset || 0),
        ...(options?.safesearch && { safesearch: options.safesearch }),
      });

      const response = await fetch(`${this.BASE_URL.replace('/web/', '/images/')}?${params}`, {
        headers: {
          'X-Subscription-Token': this.apiKey,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Brave Search Images API error: ${response.statusText}`);
      }

      const data = await response.json();

      return {
        query,
        results: (data.images?.results || []).map((item: any) => ({
          title: item.title,
          url: item.url,
          description: item.description || '',
        })),
        totalResults: data.images?.total_results || 0,
        took: data.images?.took || 0,
      };
    } catch (error) {
      console.error('Brave Search Images error:', error);
      throw error;
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

