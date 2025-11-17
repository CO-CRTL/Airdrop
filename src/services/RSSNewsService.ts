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
    // Tech News Sources
    {
      id: 'hackernews',
      name: 'Hacker News',
      url: 'https://hnrss.org/frontpage',
      description: 'Popular platform where developers and tech professionals discuss technology, startups, and innovations',
      icon: 'code-slash',
      color: '#FF6600',
    },
    {
      id: 'techcrunch',
      name: 'TechCrunch',
      url: 'https://techcrunch.com/feed/',
      description: 'Detailed startup profiles, comprehensive reviews, and current tech news',
      icon: 'rocket',
      color: '#00A562',
    },
    {
      id: 'theverge',
      name: 'The Verge',
      url: 'https://www.theverge.com/rss/index.xml',
      description: 'Covers technology, science, art, and culture with news, reviews, and feature stories',
      icon: 'newspaper',
      color: '#000000',
    },
    {
      id: 'wired',
      name: 'WIRED',
      url: 'https://www.wired.com/feed/rss',
      description: 'In-depth coverage on future tech trends, expert opinions, and societal impact of technology',
      icon: 'globe',
      color: '#000000',
    },
    {
      id: 'businessinsider',
      name: 'Business Insider',
      url: 'https://www.businessinsider.com/rss',
      description: 'News, analyses, and in-depth features on corporate tech strategies and emerging trends',
      icon: 'briefcase',
      color: '#000000',
    },
    {
      id: 'cnet',
      name: 'CNET',
      url: 'https://www.cnet.com/rss/news/',
      description: 'Comprehensive coverage of technology news, reviews, and insights',
      icon: 'laptop',
      color: '#000000',
    },
    {
      id: 'theregister',
      name: 'The Register',
      url: 'https://www.theregister.com/headlines.atom',
      description: 'Sassy tone and reliable reporting on technology topics with sharp commentary',
      icon: 'newspaper',
      color: '#FF0000',
    },
    // Science News Sources
    {
      id: 'sciencenews',
      name: 'Science News',
      url: 'https://www.sciencenews.org/feed',
      description: 'Independent, nonprofit source providing accurate information on latest science, medicine, and technology news',
      icon: 'flask',
      color: '#003366',
    },
    {
      id: 'nature',
      name: 'Nature',
      url: 'https://www.nature.com/nature.rss',
      description: 'Online hub for Springer Nature\'s journals, offering research news, comment sections, and detailed podcasts',
      icon: 'leaf',
      color: '#009639',
    },
    {
      id: 'scienceorg',
      name: 'Science.org (AAAS)',
      url: 'https://www.science.org/action/showFeed?type=etoc&feed=rss&jc=science',
      description: 'Public-facing site for AAAS, providing free daily science news alongside subscription-based journal',
      icon: 'school',
      color: '#003366',
    },
    {
      id: 'livescience',
      name: 'Live Science',
      url: 'https://www.livescience.com/feeds/all',
      description: 'Covers scientific breakthroughs, research ventures, and fascinating facts across archaeology, health, and human behavior',
      icon: 'planet',
      color: '#000000',
    },
    {
      id: 'spacecom',
      name: 'Space.com',
      url: 'https://www.space.com/feeds/all',
      description: 'Focuses on space exploration and astronomy, reporting on discoveries from meteorites to total starlight',
      icon: 'rocket',
      color: '#000000',
    },
    {
      id: 'bbcscience',
      name: 'BBC Science News',
      url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
      description: 'Reliable coverage of scientific developments, including health, technology, and environmental issues',
      icon: 'radio',
      color: '#BB1919',
    },
    // University Research Sources
    {
      id: 'mit',
      name: 'MIT',
      url: 'https://news.mit.edu/rss/feed',
      description: 'Latest research, innovations, and news from Massachusetts Institute of Technology',
      icon: 'school',
      color: '#A31F34',
    },
    {
      id: 'cambridge',
      name: 'Cambridge University',
      url: 'https://www.cam.ac.uk/news/feed',
      description: 'Research news and discoveries from University of Cambridge',
      icon: 'school',
      color: '#A51C30',
    },
    {
      id: 'oxford',
      name: 'Oxford University',
      url: 'https://www.ox.ac.uk/news/rss',
      description: 'Research news and academic insights from University of Oxford',
      icon: 'school',
      color: '#002147',
    },
    {
      id: 'harvard',
      name: 'Harvard University',
      url: 'https://news.harvard.edu/gazette/feed/',
      description: 'Research news and innovations from Harvard University',
      icon: 'school',
      color: '#A51C30',
    },
    {
      id: 'stanford',
      name: 'Stanford University',
      url: 'https://news.stanford.edu/feed/',
      description: 'Research news and technological innovations from Stanford University',
      icon: 'school',
      color: '#8C1515',
    },
    {
      id: 'edinburgh',
      name: 'University of Edinburgh',
      url: 'https://www.ed.ac.uk/news/feed',
      description: 'Research news and academic insights from University of Edinburgh',
      icon: 'school',
      color: '#003366',
    },
    {
      id: 'bristol',
      name: 'University of Bristol',
      url: 'https://www.bristol.ac.uk/news/feed/',
      description: 'Research news and discoveries from University of Bristol',
      icon: 'school',
      color: '#AC145A',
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

