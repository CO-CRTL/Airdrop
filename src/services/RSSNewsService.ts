/**
 * RSS News Service
 * Aggregates news from various RSS feeds (no web scraping)
 */

export interface RSSFeedItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  author?: string;
  category?: string[];
  guid?: string;
}

export interface RSSFeed {
  id: string;
  name: string;
  url: string;
  description: string;
  icon?: string;
  color?: string;
}

class RSSNewsService {
  private static instance: RSSNewsService;
  
  private readonly RSS_FEEDS: RSSFeed[] = [
    {
      id: 'nytimes',
      name: 'New York Times',
      url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
      description: 'Top stories from NYT',
      icon: 'newspaper',
      color: '#000000',
    },
    {
      id: 'guardian',
      name: 'The Guardian',
      url: 'https://www.theguardian.com/world/rss',
      description: 'World news from The Guardian',
      icon: 'newspaper',
      color: '#052962',
    },
    {
      id: 'times_uk',
      name: 'The Times',
      url: 'https://www.thetimes.co.uk/rss',
      description: 'UK news from The Times',
      icon: 'newspaper',
      color: '#000000',
    },
    {
      id: 'independent',
      name: 'Independent',
      url: 'https://www.independent.co.uk/rss',
      description: 'Independent news coverage',
      icon: 'newspaper',
      color: '#013371',
    },
    {
      id: 'cnbc',
      name: 'CNBC',
      url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html',
      description: 'Business and financial news',
      icon: 'business',
      color: '#000000',
    },
    {
      id: 'bloomberg',
      name: 'Bloomberg',
      url: 'https://www.bloomberg.com/feed/topics/economics',
      description: 'Economic and financial news',
      icon: 'trending-up',
      color: '#000000',
    },
  ];

  private constructor() {}

  static getInstance(): RSSNewsService {
    if (!RSSNewsService.instance) {
      RSSNewsService.instance = new RSSNewsService();
    }
    return RSSNewsService.instance;
  }

  /**
   * Get all available RSS feeds
   */
  getAvailableFeeds(): RSSFeed[] {
    return this.RSS_FEEDS;
  }

  /**
   * Fetch RSS feed items
   */
  async fetchFeed(feedId: string): Promise<RSSFeedItem[]> {
    const feed = this.RSS_FEEDS.find(f => f.id === feedId);
    if (!feed) {
      throw new Error(`Feed ${feedId} not found`);
    }

    try {
      const response = await fetch(feed.url, {
        headers: {
          'Accept': 'application/rss+xml, application/xml, text/xml',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch RSS feed: ${response.statusText}`);
      }

      const xmlText = await response.text();
      return this.parseRSSXML(xmlText);
    } catch (error) {
      console.error(`Error fetching RSS feed ${feedId}:`, error);
      throw error;
    }
  }

  /**
   * Parse RSS XML into feed items
   */
  private parseRSSXML(xmlText: string): RSSFeedItem[] {
    // Simple XML parsing (in production, use a proper XML parser)
    const items: RSSFeedItem[] = [];
    const itemMatches = xmlText.matchAll(/<item>(.*?)<\/item>/gs);
    
    for (const match of itemMatches) {
      const itemXml = match[1];
      const titleMatch = itemXml.match(/<title>(.*?)<\/title>/);
      const linkMatch = itemXml.match(/<link>(.*?)<\/link>/);
      const descriptionMatch = itemXml.match(/<description>(.*?)<\/description>/);
      const pubDateMatch = itemXml.match(/<pubDate>(.*?)<\/pubDate>/);
      
      if (titleMatch && linkMatch) {
        items.push({
          title: this.decodeHTMLEntities(titleMatch[1]),
          link: linkMatch[1],
          description: descriptionMatch ? this.decodeHTMLEntities(descriptionMatch[1]) : '',
          pubDate: pubDateMatch ? pubDateMatch[1] : new Date().toISOString(),
        });
      }
    }
    
    return items;
  }

  /**
   * Decode HTML entities
   */
  private decodeHTMLEntities(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  /**
   * Fetch all feeds
   */
  async fetchAllFeeds(): Promise<Record<string, RSSFeedItem[]>> {
    const results: Record<string, RSSFeedItem[]> = {};
    
    for (const feed of this.RSS_FEEDS) {
      try {
        results[feed.id] = await this.fetchFeed(feed.id);
      } catch (error) {
        console.error(`Error fetching feed ${feed.id}:`, error);
        results[feed.id] = [];
      }
    }
    
    return results;
  }

  /**
   * Get combined feed (all sources merged)
   */
  async getCombinedFeed(limit: number = 50): Promise<RSSFeedItem[]> {
    const allFeeds = await this.fetchAllFeeds();
    const allItems: RSSFeedItem[] = [];
    
    Object.values(allFeeds).forEach(items => {
      allItems.push(...items);
    });
    
    // Sort by pubDate (most recent first)
    allItems.sort((a, b) => {
      const dateA = new Date(a.pubDate).getTime();
      const dateB = new Date(b.pubDate).getTime();
      return dateB - dateA;
    });
    
    return allItems.slice(0, limit);
  }

  /**
   * Subscribe to email newsletter (sends daily digest)
   */
  async subscribeToNewsletter(email: string, feeds: string[] = []): Promise<{ success: boolean; error?: string }> {
    try {
      // Store subscription preference
      // In production, this would integrate with email service (SendGrid, AWS SES, etc.)
      const subscription = {
        email,
        feeds: feeds.length > 0 ? feeds : this.RSS_FEEDS.map(f => f.id),
        subscribedAt: new Date().toISOString(),
        frequency: 'daily',
      };
      
      // TODO: Save to database and schedule email digest
      console.log('Newsletter subscription:', subscription);
      
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Failed to subscribe to newsletter' };
    }
  }

  /**
   * Generate daily newsletter content
   */
  async generateNewsletter(feeds: string[]): Promise<{
    subject: string;
    html: string;
    text: string;
  }> {
    const allItems = await this.getCombinedFeed(20);
    const date = new Date().toLocaleDateString();
    
    const html = `
      <html>
        <body>
          <h1>Daily News Digest - ${date}</h1>
          ${allItems.map(item => `
            <article>
              <h2>${item.title}</h2>
              <p>${item.description}</p>
              <a href="${item.link}">Read more</a>
              <small>Source: ${item.guid || 'RSS Feed'}</small>
            </article>
          `).join('')}
        </body>
      </html>
    `;
    
    const text = allItems.map(item => 
      `${item.title}\n${item.description}\n${item.link}\n---`
    ).join('\n\n');
    
    return {
      subject: `Daily News Digest - ${date}`,
      html,
      text,
    };
  }
}

export default RSSNewsService.getInstance();

