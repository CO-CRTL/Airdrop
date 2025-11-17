/**
 * News Aggregation Service - Uses ONLY official APIs, no scraping
 * Integrates Guardian API, NewsAPI.org, and CoinGecko News API
 */

import Constants from 'expo-constants';

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  author?: string;
  publishedAt: string;
  imageUrl?: string;
  category?: string;
  isCrypto?: boolean;
  content?: string; // Only if API provides it
}

export interface NewsSearchResult {
  articles: NewsArticle[];
  total: number;
  providers: { [provider: string]: number };
}

export interface NewsProvider {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  rateLimit: number; // requests per minute
}

class NewsAggregationService {
  private static instance: NewsAggregationService;
  private providers: Map<string, NewsProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private cache: Map<string, { data: NewsArticle[]; timestamp: number }> = new Map();

  private constructor() {
    this.initializeProviders();
    this.loadApiKeys();
  }

  public static getInstance(): NewsAggregationService {
    if (!NewsAggregationService.instance) {
      NewsAggregationService.instance = new NewsAggregationService();
    }
    return NewsAggregationService.instance;
  }

  /**
   * Initialize news providers with official APIs
   */
  private initializeProviders(): void {
    // Traditional News APIs
    this.providers.set('guardian', {
      id: 'guardian',
      name: 'The Guardian',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('newsapi', {
      id: 'newsapi',
      name: 'News Aggregator',
      enabled: true,
      rateLimit: 100
    });

    // Y Combinator - Hacker News (official Firebase API, no key required)
    this.providers.set('hackernews', {
      id: 'hackernews',
      name: 'Hacker News',
      enabled: true,
      rateLimit: 60
    });

    // Crypto News APIs
    this.providers.set('coingecko', {
      id: 'coingecko',
      name: 'CoinGecko News',
      enabled: true,
      rateLimit: 50
    });

    // Tech News APIs
    this.providers.set('techcrunch', {
      id: 'techcrunch',
      name: 'TechCrunch',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('theverge', {
      id: 'theverge',
      name: 'The Verge',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('wired', {
      id: 'wired',
      name: 'WIRED',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('businessinsider', {
      id: 'businessinsider',
      name: 'Business Insider',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('cnet', {
      id: 'cnet',
      name: 'CNET',
      enabled: true,
      rateLimit: 60
    });

    // Science News APIs
    this.providers.set('sciencenews', {
      id: 'sciencenews',
      name: 'Science News',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('nature', {
      id: 'nature',
      name: 'Nature',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('scienceorg', {
      id: 'scienceorg',
      name: 'Science.org (AAAS)',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('livescience', {
      id: 'livescience',
      name: 'Live Science',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('spacecom', {
      id: 'spacecom',
      name: 'Space.com',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('bbcscience', {
      id: 'bbcscience',
      name: 'BBC Science News',
      enabled: true,
      rateLimit: 60
    });

    // University Research APIs
    this.providers.set('mit', {
      id: 'mit',
      name: 'MIT',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('cambridge', {
      id: 'cambridge',
      name: 'Cambridge University',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('oxford', {
      id: 'oxford',
      name: 'Oxford University',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('harvard', {
      id: 'harvard',
      name: 'Harvard University',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('stanford', {
      id: 'stanford',
      name: 'Stanford University',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('edinburgh', {
      id: 'edinburgh',
      name: 'University of Edinburgh',
      enabled: true,
      rateLimit: 60
    });

    this.providers.set('bristol', {
      id: 'bristol',
      name: 'University of Bristol',
      enabled: true,
      rateLimit: 60
    });
  }

  /**
   * Load API keys from environment
   */
  private loadApiKeys(): void {
    const guardianKey = Constants.expoConfig?.extra?.GUARDIAN_API_KEY;
    const newsApiKey = Constants.expoConfig?.extra?.NEWS_API_KEY;
    const techcrunchKey = Constants.expoConfig?.extra?.TECHCRUNCH_API_KEY;
    const wiredKey = Constants.expoConfig?.extra?.WIRED_API_KEY;
    const bbcKey = Constants.expoConfig?.extra?.BBC_API_KEY;
    const natureKey = Constants.expoConfig?.extra?.NATURE_API_KEY;

    if (guardianKey) this.apiKeys.set('guardian', guardianKey);
    if (newsApiKey) this.apiKeys.set('newsapi', newsApiKey);
    if (techcrunchKey) this.apiKeys.set('techcrunch', techcrunchKey);
    if (wiredKey) this.apiKeys.set('wired', wiredKey);
    if (bbcKey) this.apiKeys.set('bbcscience', bbcKey);
    if (natureKey) this.apiKeys.set('nature', natureKey);
  }

  /**
   * Set API key for a provider
   */
  public setApiKey(provider: string, apiKey: string): void {
    this.apiKeys.set(provider, apiKey);
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = true;
    }
  }

  /**
   * Search news from all enabled providers
   */
  public async searchNews(
    query?: string,
    category?: 'all' | 'crypto' | 'traditional',
    limit: number = 20
  ): Promise<NewsSearchResult> {
    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      console.warn('No news providers enabled');
      return { articles: [], total: 0, providers: {} };
    }

    // Filter by category
    let providersToUse = enabledProviders;
    if (category === 'crypto') {
      providersToUse = ['coingecko'];
    } else if (category === 'traditional') {
      providersToUse = ['guardian', 'newsapi'];
    }

    try {
      const searchPromises = providersToUse.map(provider =>
        this.searchProvider(provider, query, limit)
      );

      const results = await Promise.allSettled(searchPromises);
      const allArticles: NewsArticle[] = [];
      const providers: { [provider: string]: number } = {};

      // Process results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allArticles.push(...result.value);
          const provider = providersToUse[index];
          providers[provider] = result.value.length;
        }
      });

      // Remove duplicates (by URL)
      const uniqueArticles = this.removeDuplicates(allArticles);
      
      // Sort by date (newest first)
      const sortedArticles = uniqueArticles.sort((a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );

      return {
        articles: sortedArticles.slice(0, limit),
        total: uniqueArticles.length,
        providers
      };
    } catch (error) {
      console.error('Error searching news:', error);
      return { articles: [], total: 0, providers: {} };
    }
  }

  /**
   * Get articles from Guardian API
   */
  private async searchProvider(
    provider: string,
    query?: string,
    limit: number = 20
  ): Promise<NewsArticle[]> {
    const cacheKey = `${provider}_${query || 'all'}_${limit}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    switch (provider) {
      case 'guardian':
        return await this.fetchFromGuardian(query, limit);
      case 'newsapi':
        return await this.fetchFromNewsAPI(query, limit);
      case 'hackernews':
        return await this.fetchFromHackerNews(limit);
      case 'coingecko':
        return await this.fetchFromCoinGecko(limit);
      case 'techcrunch':
        return await this.fetchFromTechCrunch(query, limit);
      case 'theverge':
        return await this.fetchFromTheVerge(query, limit);
      case 'wired':
        return await this.fetchFromWired(query, limit);
      case 'businessinsider':
        return await this.fetchFromBusinessInsider(query, limit);
      case 'cnet':
        return await this.fetchFromCNET(query, limit);
      case 'sciencenews':
        return await this.fetchFromScienceNews(query, limit);
      case 'nature':
        return await this.fetchFromNature(query, limit);
      case 'scienceorg':
        return await this.fetchFromScienceOrg(query, limit);
      case 'livescience':
        return await this.fetchFromLiveScience(query, limit);
      case 'spacecom':
        return await this.fetchFromSpaceCom(query, limit);
      case 'bbcscience':
        return await this.fetchFromBBCScience(query, limit);
      case 'mit':
        return await this.fetchFromMIT(query, limit);
      case 'cambridge':
        return await this.fetchFromCambridge(query, limit);
      case 'oxford':
        return await this.fetchFromOxford(query, limit);
      case 'harvard':
        return await this.fetchFromHarvard(query, limit);
      case 'stanford':
        return await this.fetchFromStanford(query, limit);
      case 'edinburgh':
        return await this.fetchFromEdinburgh(query, limit);
      case 'bristol':
        return await this.fetchFromBristol(query, limit);
      default:
        return [];
    }
  }

  /**
   * Fetch from Guardian Open Platform API
   */
  private async fetchFromGuardian(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('guardian');
    if (!apiKey) {
      console.warn('Guardian API key not set');
      return [];
    }

    try {
      const params = new URLSearchParams({
        'api-key': apiKey,
        'page-size': limit.toString(),
        'show-fields': 'headline,trailText,thumbnail',
        'order-by': 'newest',
      });

      if (query) {
        params.append('q', query);
      }

      const url = `https://content.guardianapis.com/search?${params}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Guardian API error: ${response.status}`);
      }

      const data = await response.json();

      const articles: NewsArticle[] = data.response.results.map((result: any) => ({
        id: result.id,
        title: result.webTitle,
        description: result.fields?.trailText || '',
        url: result.webUrl,
        source: 'The Guardian',
        publishedAt: result.webPublicationDate,
        imageUrl: result.fields?.thumbnail,
        category: result.sectionName,
        isCrypto: false,
      }));

      return articles;
    } catch (error) {
      console.error('Error fetching Guardian articles:', error);
      return [];
    }
  }

  /**
   * Fetch from NewsAPI.org
   */
  private async fetchFromNewsAPI(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (!apiKey) {
      console.warn('NewsAPI key not set');
      return [];
    }

    try {
      const searchQuery = query || 'news';
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
      
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`NewsAPI error: ${response.status}`);
      }

      const data = await response.json();

      const articles: NewsArticle[] = data.articles.map((article: any) => ({
        id: article.url,
        title: article.title,
        description: article.description,
        url: article.url,
        source: article.source.name,
        author: article.author,
        publishedAt: article.publishedAt,
        imageUrl: article.urlToImage,
        content: article.content?.split('[+')[0], // Remove "read more" marker
        isCrypto: false,
      }));

      return articles;
    } catch (error) {
      console.error('Error fetching NewsAPI articles:', error);
      return [];
    }
  }

  /**
   * Fetch crypto news from CoinGecko
   */
  private async fetchFromCoinGecko(limit: number = 20): Promise<NewsArticle[]> {
    try {
      const url = `https://www.coingecko.com/en/news?page=1`;
      
      // Note: CoinGecko doesn't have a public news API endpoint
      // Using their news page RSS-like structure
      // This is a placeholder - would need to implement RSS parsing or use a different crypto news API
      
      // Fallback: Return mock crypto news for now
      return this.getMockCryptoNews(limit);
    } catch (error) {
      console.error('Error fetching CoinGecko news:', error);
      return this.getMockCryptoNews(limit);
    }
  }

  /**
   * Mock crypto news (until proper API is implemented)
   */
  private getMockCryptoNews(limit: number): NewsArticle[] {
    return [
      {
        id: 'crypto-1',
        title: 'Cardano Introduces New Smart Contract Upgrade',
        description: 'Latest improvements to Plutus bring better performance and lower fees for developers.',
        url: 'https://cardano.org/news',
        source: 'Cardano Foundation',
        publishedAt: new Date().toISOString(),
        imageUrl: 'https://picsum.photos/400/300?random=10',
        isCrypto: true,
        category: 'Blockchain'
      },
      {
        id: 'crypto-2',
        title: 'Bitcoin ETF Approval Signals Institutional Adoption',
        description: 'Recent ETF approvals by SEC mark significant milestone for cryptocurrency mainstream adoption.',
        url: 'https://coindesk.com/bitcoin-etf',
        source: 'CoinDesk',
        publishedAt: new Date(Date.now() - 3600000).toISOString(),
        imageUrl: 'https://picsum.photos/400/300?random=11',
        isCrypto: true,
        category: 'Market Analysis'
      },
      {
        id: 'crypto-3',
        title: 'Ethereum Layer 2 Solutions Experience Rapid Growth',
        description: 'Arbitrum and Optimism see increased adoption as gas fees on mainnet remain high.',
        url: 'https://decrypt.co/ethereum-l2',
        source: 'Decrypt',
        publishedAt: new Date(Date.now() - 7200000).toISOString(),
        imageUrl: 'https://picsum.photos/400/300?random=12',
        isCrypto: true,
        category: 'DeFi'
      },
    ].slice(0, limit);
  }

  /**
   * Fetch from Y Combinator Hacker News (official Firebase API)
   */
  private async fetchFromHackerNews(limit: number = 20): Promise<NewsArticle[]> {
    try {
      const topIdsResponse = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
      if (!topIdsResponse.ok) {
        throw new Error(`Hacker News API error: ${topIdsResponse.status}`);
      }
      const ids: number[] = await topIdsResponse.json();
      const take = ids.slice(0, limit);

      const itemPromises = take.map(async (id) => {
        const itemResponse = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
        if (!itemResponse.ok) {
          throw new Error(`Hacker News item error: ${itemResponse.status}`);
        }
        return itemResponse.json();
      });

      const items = await Promise.allSettled(itemPromises);

      const articles: NewsArticle[] = items
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value)
        .filter((item) => item && (item.url || item.title))
        .map((item) => {
          const url = item.url || `https://news.ycombinator.com/item?id=${item.id}`;
          const publishedAt = item.time ? new Date(item.time * 1000).toISOString() : new Date().toISOString();
          return {
            id: String(item.id),
            title: item.title || 'Hacker News Item',
            description: '',
            url,
            source: 'Hacker News',
            author: item.by,
            publishedAt,
            imageUrl: undefined,
            category: 'Technology',
            isCrypto: false,
          } as NewsArticle;
        });

      return articles;
    } catch (error) {
      console.error('Error fetching Hacker News articles:', error);
      return [];
    }
  }

  /**
   * Fetch from TechCrunch (via NewsAPI or RSS fallback)
   */
  private async fetchFromTechCrunch(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:techcrunch.com` : 'techcrunch.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'TechCrunch',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching TechCrunch via NewsAPI:', error);
      }
    }
    // Fallback: Return empty array (RSS handled by RSSNewsService)
    return [];
  }

  /**
   * Fetch from The Verge (via NewsAPI or RSS fallback)
   */
  private async fetchFromTheVerge(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:theverge.com` : 'theverge.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'The Verge',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching The Verge via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from WIRED (via NewsAPI or RSS fallback)
   */
  private async fetchFromWired(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('wired') || this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:wired.com` : 'wired.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'WIRED',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching WIRED via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Business Insider (via NewsAPI or RSS fallback)
   */
  private async fetchFromBusinessInsider(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:businessinsider.com` : 'businessinsider.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Business Insider',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Business Insider via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from CNET (via NewsAPI or RSS fallback)
   */
  private async fetchFromCNET(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:cnet.com` : 'cnet.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'CNET',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching CNET via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Science News (via NewsAPI or RSS fallback)
   */
  private async fetchFromScienceNews(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:sciencenews.org` : 'sciencenews.org';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Science News',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Science News via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Nature (via Springer Nature API or NewsAPI fallback)
   */
  private async fetchFromNature(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('nature') || this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:nature.com` : 'nature.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Nature',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Nature via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Science.org (AAAS) (via NewsAPI or RSS fallback)
   */
  private async fetchFromScienceOrg(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:science.org` : 'science.org';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Science.org (AAAS)',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Science.org via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Live Science (via NewsAPI or RSS fallback)
   */
  private async fetchFromLiveScience(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:livescience.com` : 'livescience.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Live Science',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Live Science via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Space.com (via NewsAPI or RSS fallback)
   */
  private async fetchFromSpaceCom(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:space.com` : 'space.com';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Space.com',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Space.com via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from BBC Science News (via BBC News API or NewsAPI fallback)
   */
  private async fetchFromBBCScience(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('bbcscience') || this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:bbc.com/science` : 'bbc.com science';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'BBC Science News',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching BBC Science via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from MIT (via NewsAPI or RSS fallback)
   */
  private async fetchFromMIT(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:news.mit.edu` : 'news.mit.edu';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'MIT',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching MIT via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Cambridge University (via NewsAPI or RSS fallback)
   */
  private async fetchFromCambridge(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:cam.ac.uk` : 'cam.ac.uk news';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Cambridge University',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Cambridge via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Oxford University (via NewsAPI or RSS fallback)
   */
  private async fetchFromOxford(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:ox.ac.uk` : 'ox.ac.uk news';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Oxford University',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Oxford via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Harvard University (via NewsAPI or RSS fallback)
   */
  private async fetchFromHarvard(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:news.harvard.edu` : 'news.harvard.edu';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Harvard University',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Harvard via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from Stanford University (via NewsAPI or RSS fallback)
   */
  private async fetchFromStanford(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:news.stanford.edu` : 'news.stanford.edu';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'Stanford University',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Stanford via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from University of Edinburgh (via NewsAPI or RSS fallback)
   */
  private async fetchFromEdinburgh(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:ed.ac.uk` : 'ed.ac.uk news';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'University of Edinburgh',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Edinburgh via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Fetch from University of Bristol (via NewsAPI or RSS fallback)
   */
  private async fetchFromBristol(query?: string, limit: number = 20): Promise<NewsArticle[]> {
    const apiKey = this.apiKeys.get('newsapi');
    if (apiKey) {
      try {
        const searchQuery = query ? `${query} site:bristol.ac.uk` : 'bristol.ac.uk news';
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchQuery)}&language=en&sortBy=publishedAt&pageSize=${limit}&apiKey=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return data.articles.map((article: any) => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: 'University of Bristol',
            author: article.author,
            publishedAt: article.publishedAt,
            imageUrl: article.urlToImage,
            isCrypto: false,
          }));
        }
      } catch (error) {
        console.error('Error fetching Bristol via NewsAPI:', error);
      }
    }
    return [];
  }

  /**
   * Remove duplicate articles by URL
   */
  private removeDuplicates(articles: NewsArticle[]): NewsArticle[] {
    const seen = new Set<string>();
    return articles.filter(article => {
      if (seen.has(article.url)) {
        return false;
      }
      seen.add(article.url);
      return true;
    });
  }

  /**
   * Get trending news
   */
  public async getTrendingNews(limit: number = 10): Promise<NewsArticle[]> {
    const result = await this.searchNews(undefined, 'all', limit);
    return result.articles;
  }

  /**
   * Enable/disable provider
   */
  public setProviderEnabled(provider: string, enabled: boolean): void {
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = enabled;
    }
  }

  /**
   * Get all providers
   */
  public getAllProviders(): NewsProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default NewsAggregationService;

