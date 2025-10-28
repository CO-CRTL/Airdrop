/**
 * Letters Service - Newsletters and Subscriptions
 * Handles newsletter discovery, subscription management, and content aggregation
 */

export interface Newsletter {
  id: string;
  name: string;
  category: 'crypto' | 'tech' | 'finance' | 'business' | 'gaming' | 'entertainment' | 'general';
  rssUrl?: string;
  subscribeUrl: string;
  publisher: string;
  description?: string;
  commercialUseAllowed: boolean;
  frequency?: 'daily' | 'weekly' | 'monthly';
  language?: string;
  country?: string;
  topics?: string[];
  isPaid?: boolean;
  price?: number;
  currency?: string;
}

export interface LetterItem {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  summary?: string;
  topics?: string[];
  isCrypto?: boolean;
  mentionedCoins?: string[];
}

export interface LettersSearchResult {
  newsletters: Newsletter[];
  items: LetterItem[];
  total: number;
}

class LettersService {
  private static instance: LettersService;
  private newsletters: Map<string, Newsletter> = new Map();
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  private constructor() {
    this.initializeNewsletters();
  }

  public static getInstance(): LettersService {
    if (!LettersService.instance) {
      LettersService.instance = new LettersService();
    }
    return LettersService.instance;
  }

  /**
   * Initialize newsletter directory
   */
  private initializeNewsletters(): void {
    const newsletterList: Newsletter[] = [
      // Crypto Newsletters
      {
        id: 'coindesk_daily',
        name: 'CoinDesk Daily',
        category: 'crypto',
        rssUrl: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
        subscribeUrl: 'https://www.coindesk.com/newsletters/',
        publisher: 'CoinDesk',
        description: 'Daily crypto news and market analysis',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['bitcoin', 'ethereum', 'defi', 'nft', 'regulation']
      },
      {
        id: 'cointelegraph',
        name: 'CoinTelegraph Newsletter',
        category: 'crypto',
        rssUrl: 'https://cointelegraph.com/rss',
        subscribeUrl: 'https://cointelegraph.com/newsletters',
        publisher: 'CoinTelegraph',
        description: 'Breaking crypto news and market insights',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['crypto', 'blockchain', 'trading', 'defi']
      },
      {
        id: 'decrypt',
        name: 'Decrypt Newsletter',
        category: 'crypto',
        rssUrl: 'https://decrypt.co/feed',
        subscribeUrl: 'https://decrypt.co/newsletter',
        publisher: 'Decrypt',
        description: 'Crypto news and Web3 insights',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['web3', 'defi', 'nft', 'dao']
      },
      {
        id: 'coinbureau',
        name: 'Coin Bureau Newsletter',
        category: 'crypto',
        subscribeUrl: 'https://www.coinbureau.com/newsletter/',
        publisher: 'Coin Bureau',
        description: 'In-depth crypto analysis and research',
        commercialUseAllowed: false,
        frequency: 'weekly',
        topics: ['analysis', 'research', 'altcoins']
      },
      {
        id: 'intothecryptoverse',
        name: 'Into The Cryptoverse',
        category: 'crypto',
        subscribeUrl: 'https://intothecryptoverse.com/',
        publisher: 'Ben Cowen',
        description: 'Bitcoin and crypto market analysis',
        commercialUseAllowed: false,
        frequency: 'weekly',
        topics: ['bitcoin', 'technical-analysis', 'market-cycle']
      },

      // Tech Newsletters
      {
        id: 'google_news',
        name: 'Google News',
        category: 'tech',
        rssUrl: 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en',
        subscribeUrl: 'https://news.google.com/',
        publisher: 'Google',
        description: 'Latest news from Google News aggregation',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['news', 'technology', 'world', 'business', 'science']
      },
      {
        id: 'google_news_tech',
        name: 'Google News - Technology',
        category: 'tech',
        rssUrl: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US%3Aen',
        subscribeUrl: 'https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US%3Aen',
        publisher: 'Google',
        description: 'Technology news from Google News',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['technology', 'software', 'hardware', 'ai', 'innovation']
      },
      {
        id: 'google_news_business',
        name: 'Google News - Business',
        category: 'business',
        rssUrl: 'https://news.google.com/rss/topics/CAAqIQgKIhtDQkFTRGdvSUwyMHZNR3QwTlRFU0FtVnVLZ0FQAQ?hl=en-US&gl=US&ceid=US%3Aen',
        subscribeUrl: 'https://news.google.com/topics/CAAqIQgKIhtDQkFTRGdvSUwyMHZNR3QwTlRFU0FtVnVLZ0FQAQ?hl=en-US&gl=US&ceid=US%3Aen',
        publisher: 'Google',
        description: 'Business news from Google News',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['business', 'economy', 'finance', 'markets', 'corporate']
      },
      {
        id: 'techcrunch',
        name: 'TechCrunch Newsletter',
        category: 'tech',
        rssUrl: 'https://techcrunch.com/feed/',
        subscribeUrl: 'https://techcrunch.com/newsletters/',
        publisher: 'TechCrunch',
        description: 'Startup and technology news',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['startups', 'venture-capital', 'tech', 'ai']
      },
      {
        id: 'theverge',
        name: 'The Verge Newsletter',
        category: 'tech',
        rssUrl: 'https://www.theverge.com/rss/index.xml',
        subscribeUrl: 'https://www.theverge.com/newsletter',
        publisher: 'The Verge',
        description: 'Technology, science, art, and culture',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['technology', 'science', 'culture', 'gaming']
      },
      {
        id: 'arstechnica',
        name: 'Ars Technica Newsletter',
        category: 'tech',
        rssUrl: 'https://feeds.arstechnica.com/arstechnica/index',
        subscribeUrl: 'https://arstechnica.com/newsletter/',
        publisher: 'Ars Technica',
        description: 'Technology news and analysis',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['technology', 'science', 'security', 'gaming']
      },
      {
        id: 'hackernews',
        name: 'Hacker News Digest',
        category: 'tech',
        subscribeUrl: 'https://news.ycombinator.com/news',
        publisher: 'Y Combinator',
        description: 'Tech news and discussions',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['programming', 'startups', 'technology']
      },

      // Finance Newsletters
      {
        id: 'bloomberg',
        name: 'Bloomberg Newsletter',
        category: 'finance',
        subscribeUrl: 'https://www.bloomberg.com/newsletters',
        publisher: 'Bloomberg',
        description: 'Financial markets and business news',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['markets', 'economy', 'business', 'finance']
      },
      {
        id: 'wsj',
        name: 'Wall Street Journal Newsletter',
        category: 'finance',
        subscribeUrl: 'https://www.wsj.com/newsletters',
        publisher: 'Wall Street Journal',
        description: 'Business and financial news',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['business', 'finance', 'markets', 'economy']
      },
      {
        id: 'ft',
        name: 'Financial Times Newsletter',
        category: 'finance',
        subscribeUrl: 'https://www.ft.com/newsletters',
        publisher: 'Financial Times',
        description: 'Global business and financial news',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['business', 'finance', 'markets', 'global']
      },

      // Business Newsletters
      {
        id: 'forbes',
        name: 'Forbes Newsletter',
        category: 'business',
        subscribeUrl: 'https://www.forbes.com/newsletters/',
        publisher: 'Forbes',
        description: 'Business, investing, and entrepreneurship',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['business', 'entrepreneurship', 'investing', 'leadership']
      },
      {
        id: 'inc',
        name: 'Inc. Newsletter',
        category: 'business',
        subscribeUrl: 'https://www.inc.com/newsletters',
        publisher: 'Inc.',
        description: 'Entrepreneurship and business growth',
        commercialUseAllowed: false,
        frequency: 'weekly',
        topics: ['entrepreneurship', 'business', 'leadership', 'growth']
      },

      // Gaming Newsletters
      {
        id: 'polygon',
        name: 'Polygon Newsletter',
        category: 'gaming',
        rssUrl: 'https://www.polygon.com/rss/index.xml',
        subscribeUrl: 'https://www.polygon.com/newsletter',
        publisher: 'Polygon',
        description: 'Gaming news and reviews',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['gaming', 'reviews', 'esports', 'indie-games']
      },
      {
        id: 'kotaku',
        name: 'Kotaku Newsletter',
        category: 'gaming',
        rssUrl: 'https://kotaku.com/rss',
        subscribeUrl: 'https://kotaku.com/newsletter',
        publisher: 'Kotaku',
        description: 'Gaming culture and news',
        commercialUseAllowed: true,
        frequency: 'daily',
        topics: ['gaming', 'culture', 'news', 'reviews']
      },

      // Entertainment Newsletters
      {
        id: 'variety',
        name: 'Variety Newsletter',
        category: 'entertainment',
        subscribeUrl: 'https://variety.com/newsletters/',
        publisher: 'Variety',
        description: 'Entertainment industry news',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['movies', 'tv', 'music', 'entertainment']
      },
      {
        id: 'hollywoodreporter',
        name: 'Hollywood Reporter Newsletter',
        category: 'entertainment',
        subscribeUrl: 'https://www.hollywoodreporter.com/newsletters',
        publisher: 'Hollywood Reporter',
        description: 'Entertainment industry insights',
        commercialUseAllowed: false,
        frequency: 'daily',
        topics: ['movies', 'tv', 'celebrity', 'industry']
      }
    ];

    // Add newsletters to map
    newsletterList.forEach(newsletter => {
      this.newsletters.set(newsletter.id, newsletter);
    });
  }

  /**
   * Search newsletters and their content
   */
  public async searchLetters(
    query?: string,
    category?: string,
    limit: number = 20
  ): Promise<LettersSearchResult> {
    try {
      // Filter newsletters by category and query
      let filteredNewsletters = Array.from(this.newsletters.values());
      
      if (category && category !== 'all') {
        filteredNewsletters = filteredNewsletters.filter(n => n.category === category);
      }
      
      if (query) {
        filteredNewsletters = filteredNewsletters.filter(n => 
          n.name.toLowerCase().includes(query.toLowerCase()) ||
          n.description?.toLowerCase().includes(query.toLowerCase()) ||
          n.topics?.some(topic => topic.toLowerCase().includes(query.toLowerCase()))
        );
      }

      // Get recent items from RSS-enabled newsletters
      const items: LetterItem[] = [];
      const rssNewsletters = filteredNewsletters.filter(n => n.rssUrl);
      
      for (const newsletter of rssNewsletters.slice(0, 5)) { // Limit to 5 RSS feeds
        try {
          const newsletterItems = await this.fetchNewsletterItems(newsletter);
          items.push(...newsletterItems);
        } catch (error) {
          console.error(`Error fetching items for ${newsletter.name}:`, error);
        }
      }

      // Remove duplicates and sort by date
      const uniqueItems = this.removeDuplicateItems(items);
      const sortedItems = uniqueItems.sort((a, b) => 
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );

      return {
        newsletters: filteredNewsletters.slice(0, limit),
        items: sortedItems.slice(0, limit),
        total: filteredNewsletters.length
      };
    } catch (error) {
      console.error('Error searching letters:', error);
      return { newsletters: [], items: [], total: 0 };
    }
  }

  /**
   * Fetch items from a newsletter's RSS feed
   */
  private async fetchNewsletterItems(newsletter: Newsletter): Promise<LetterItem[]> {
    if (!newsletter.rssUrl) return [];

    const cacheKey = `newsletter_${newsletter.id}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await fetch(newsletter.rssUrl);
      if (!response.ok) {
        throw new Error(`RSS fetch error: ${response.status}`);
      }

      const xmlText = await response.text();
      const items = this.parseRSSFeed(xmlText, newsletter);
      
      // Cache the results
      this.cache.set(cacheKey, {
        data: items,
        timestamp: Date.now()
      });

      return items;
    } catch (error) {
      console.error(`Error fetching RSS for ${newsletter.name}:`, error);
      return [];
    }
  }

  /**
   * Parse RSS feed XML
   */
  private parseRSSFeed(xmlText: string, newsletter: Newsletter): LetterItem[] {
    const items: LetterItem[] = [];
    
    // Extract items from RSS
    const itemMatches = xmlText.matchAll(/<item>(.*?)<\/item>/gs);
    
    for (const match of itemMatches) {
      const itemXml = match[1];
      const title = this.extractXMLTag(itemXml, 'title');
      const link = this.extractXMLTag(itemXml, 'link');
      const description = this.extractXMLTag(itemXml, 'description');
      const pubDate = this.extractXMLTag(itemXml, 'pubDate');
      
      if (title && link) {
        const mentionedCoins = this.extractMentionedCoins(title + ' ' + description);
        
        items.push({
          id: link,
          title: this.cleanHTML(title),
          url: link,
          source: newsletter.name,
          publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          summary: this.cleanHTML(description),
          topics: newsletter.topics,
          isCrypto: newsletter.category === 'crypto',
          mentionedCoins
        });
      }
    }
    
    return items;
  }

  /**
   * Extract mentioned cryptocurrencies from text
   */
  private extractMentionedCoins(text: string): string[] {
    const cryptoKeywords = [
      'bitcoin', 'btc', 'ethereum', 'eth', 'cardano', 'ada', 'solana', 'sol',
      'polkadot', 'dot', 'chainlink', 'link', 'litecoin', 'ltc', 'ripple', 'xrp',
      'dogecoin', 'doge', 'shiba', 'shib', 'avalanche', 'avax', 'polygon', 'matic',
      'cosmos', 'atom', 'algorand', 'algo', 'stellar', 'xlm', 'vechain', 'vet',
      'tezos', 'xtz', 'monero', 'xmr', 'zcash', 'zec', 'dash', 'dash',
      'neo', 'neo', 'eos', 'eos', 'tron', 'trx', 'binance', 'bnb'
    ];

    const mentionedCoins: string[] = [];
    const lowerText = text.toLowerCase();
    
    cryptoKeywords.forEach(keyword => {
      if (lowerText.includes(keyword)) {
        mentionedCoins.push(keyword.toUpperCase());
      }
    });

    return [...new Set(mentionedCoins)]; // Remove duplicates
  }

  /**
   * Extract XML tag content
   */
  private extractXMLTag(xml: string, tag: string): string | undefined {
    const regex = new RegExp(`<${tag}[^>]*>(.*?)<\/${tag}>`, 's');
    const match = xml.match(regex);
    return match ? match[1].trim() : undefined;
  }

  /**
   * Clean HTML tags
   */
  private cleanHTML(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ').trim();
  }

  /**
   * Remove duplicate items
   */
  private removeDuplicateItems(items: LetterItem[]): LetterItem[] {
    const seen = new Set<string>();
    return items.filter(item => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }

  /**
   * Get newsletters by category
   */
  public getNewslettersByCategory(category: string): Newsletter[] {
    return Array.from(this.newsletters.values()).filter(n => n.category === category);
  }

  /**
   * Get all categories
   */
  public getAllCategories(): string[] {
    const categories = new Set<string>();
    Array.from(this.newsletters.values()).forEach(n => categories.add(n.category));
    return Array.from(categories);
  }

  /**
   * Get newsletter by ID
   */
  public getNewsletter(id: string): Newsletter | undefined {
    return this.newsletters.get(id);
  }

  /**
   * Add custom newsletter
   */
  public addNewsletter(newsletter: Newsletter): void {
    this.newsletters.set(newsletter.id, newsletter);
  }

  /**
   * Remove newsletter
   */
  public removeNewsletter(id: string): void {
    this.newsletters.delete(id);
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default LettersService;
