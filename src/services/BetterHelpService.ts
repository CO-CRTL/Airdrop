/**
 * BetterHelp Service
 * Provides RSS feed integration and redirect functionality for BetterHelp mental health services
 * No APIs - RSS and Redirect only
 */

export interface BetterHelpRSSItem {
  id: string;
  title: string;
  link: string;
  description: string;
  publishedAt: string;
  author?: string;
  category?: string[];
}

export interface BetterHelpInfo {
  name: string;
  description: string;
  websiteUrl: string;
  rssFeedUrl: string;
  icon: string;
  color: string;
}

class BetterHelpService {
  private static instance: BetterHelpService;
  
  private readonly BETTERHELP_INFO: BetterHelpInfo = {
    name: 'BetterHelp',
    description: 'Online therapy and counseling services connecting you with licensed therapists',
    websiteUrl: 'https://www.betterhelp.com/',
    rssFeedUrl: 'https://www.betterhelp.com/advice/rss/', // Common RSS feed pattern
    icon: 'chatbubbles',
    color: '#4A90E2',
  };

  private constructor() {}

  static getInstance(): BetterHelpService {
    if (!BetterHelpService.instance) {
      BetterHelpService.instance = new BetterHelpService();
    }
    return BetterHelpService.instance;
  }

  /**
   * Get BetterHelp information
   */
  getInfo(): BetterHelpInfo {
    return this.BETTERHELP_INFO;
  }

  /**
   * Fetch RSS feed items from BetterHelp
   */
  async fetchRSSFeed(): Promise<BetterHelpRSSItem[]> {
    try {
      const response = await fetch(this.BETTERHELP_INFO.rssFeedUrl, {
        headers: {
          'Accept': 'application/rss+xml, application/xml, text/xml',
        },
      });

      if (!response.ok) {
        // If RSS feed doesn't exist, return default/helpful content
        return this.getDefaultContent();
      }

      const xmlText = await response.text();
      return this.parseRSSXML(xmlText);
    } catch (error) {
      console.error('Error fetching BetterHelp RSS feed:', error);
      // Return default content on error
      return this.getDefaultContent();
    }
  }

  /**
   * Parse RSS XML into feed items
   */
  private parseRSSXML(xmlText: string): BetterHelpRSSItem[] {
    const items: BetterHelpRSSItem[] = [];
    
    try {
      // Try to match RSS items
      const itemMatches = xmlText.matchAll(/<item>(.*?)<\/item>/gs);
      
      for (const match of itemMatches) {
        const itemXml = match[1];
        const titleMatch = itemXml.match(/<title>(.*?)<\/title>/);
        const linkMatch = itemXml.match(/<link>(.*?)<\/link>/);
        const descriptionMatch = itemXml.match(/<description>(.*?)<\/description>/);
        const pubDateMatch = itemXml.match(/<pubDate>(.*?)<\/pubDate>/);
        const authorMatch = itemXml.match(/<author>(.*?)<\/author>/);
        
        if (titleMatch && linkMatch) {
          items.push({
            id: `betterhelp_${Date.now()}_${items.length}`,
            title: this.decodeHTMLEntities(titleMatch[1]),
            link: linkMatch[1],
            description: descriptionMatch ? this.decodeHTMLEntities(descriptionMatch[1]).substring(0, 200) : '',
            publishedAt: pubDateMatch ? pubDateMatch[1] : new Date().toISOString(),
            author: authorMatch ? this.decodeHTMLEntities(authorMatch[1]) : undefined,
          });
        }
      }
    } catch (error) {
      console.error('Error parsing RSS XML:', error);
    }
    
    // If no items found, return default content
    if (items.length === 0) {
      return this.getDefaultContent();
    }
    
    // Limit to 10 most recent items
    return items.slice(0, 10);
  }

  /**
   * Get default content when RSS feed is unavailable
   */
  private getDefaultContent(): BetterHelpRSSItem[] {
    return [
      {
        id: 'betterhelp_1',
        title: 'Understanding Online Therapy',
        link: 'https://www.betterhelp.com/advice/therapy/',
        description: 'Learn about online therapy and how it can help you access mental health support from anywhere.',
        publishedAt: new Date().toISOString(),
        category: ['therapy', 'mental-health'],
      },
      {
        id: 'betterhelp_2',
        title: 'Finding the Right Therapist',
        link: 'https://www.betterhelp.com/advice/therapy/',
        description: 'Tips for finding a therapist that matches your needs and preferences.',
        publishedAt: new Date().toISOString(),
        category: ['therapy', 'matching'],
      },
      {
        id: 'betterhelp_3',
        title: 'Mental Health Resources',
        link: 'https://www.betterhelp.com/advice/',
        description: 'Access articles, guides, and resources about mental health and wellness.',
        publishedAt: new Date().toISOString(),
        category: ['mental-health', 'resources'],
      },
      {
        id: 'betterhelp_4',
        title: 'Getting Started with Therapy',
        link: 'https://www.betterhelp.com/advice/therapy/',
        description: 'A guide to starting your therapy journey and what to expect in your first session.',
        publishedAt: new Date().toISOString(),
        category: ['therapy', 'getting-started'],
      },
    ];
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
      .replace(/&nbsp;/g, ' ')
      .replace(/<[^>]*>/g, ''); // Remove HTML tags
  }

  /**
   * Get redirect URL for BetterHelp
   */
  getRedirectUrl(): string {
    return this.BETTERHELP_INFO.websiteUrl;
  }

  /**
   * Get BetterHelp service description
   */
  getServiceDescription(): string {
    return `BetterHelp is the world's largest therapy platform, making professional counseling accessible, affordable, and convenient. Get matched with a licensed therapist in as little as 48 hours.`;
  }

  /**
   * Get key features of BetterHelp
   */
  getKeyFeatures(): string[] {
    return [
      'Licensed professional therapists',
      'Secure and confidential sessions',
      'Flexible scheduling (video, phone, or chat)',
      'Affordable pricing with financial aid available',
      'Cancel or change therapist anytime',
      'Available 24/7 messaging support',
    ];
  }
}

export default BetterHelpService.getInstance();

