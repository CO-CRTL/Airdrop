/**
 * ProviderIntegrationService - RSS/API integration for Travel, Shop, Analytics
 * Supports providers without OAuth via RSS feeds and APIs
 * Used in Travel, Shop, Analytics screens
 */

import ReferralRedirectService from './ReferralRedirectService';
import RSSNewsService from './RSSNewsService';

export interface ProviderIntegration {
  providerId: string;
  connectionType: 'oauth' | 'rss' | 'api' | 'referral';
  rssUrl?: string;
  apiEndpoint?: string;
  apiKey?: string;
  lastSynced?: Date;
  data?: any;
  userId?: string;
}

export default class ProviderIntegrationService {
  private static instance: ProviderIntegrationService;
  private integrations: Map<string, ProviderIntegration> = new Map();
  private referralService: ReferralRedirectService;
  
  private constructor() {
    this.referralService = ReferralRedirectService.getInstance();
  }
  
  public static getInstance(): ProviderIntegrationService {
    if (!ProviderIntegrationService.instance) {
      ProviderIntegrationService.instance = new ProviderIntegrationService();
    }
    return ProviderIntegrationService.instance;
  }

  /**
   * Connect provider via RSS/API (if OAuth not available)
   * Used in Travel, Shop, Analytics screens
   */
  async connectProvider(
    userId: string,
    providerId: string,
    connectionType: 'rss' | 'api',
    apiKey?: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const provider = this.referralService.getReferralLink(providerId);
      
      if (!provider) {
        return { success: false, error: 'Provider not found' };
      }
      
      if (connectionType === 'rss' && provider.rssUrl) {
        // Fetch RSS feed
        const rssData = await this.fetchRSSFeed(provider.rssUrl);
        
        // Store integration
        const integration: ProviderIntegration = {
          providerId,
          connectionType: 'rss',
          rssUrl: provider.rssUrl,
          lastSynced: new Date(),
          data: rssData,
          userId
        };
        this.integrations.set(`${userId}_${providerId}`, integration);
        
        return { success: true, data: rssData };
      }
      
      if (connectionType === 'api' && provider.apiEndpoint) {
        if (provider.apiKeyRequired && !apiKey) {
          return { success: false, error: 'API key required' };
        }
        
        // Call API
        const apiData = await this.callAPI(provider.apiEndpoint, apiKey);
        
        // Store integration
        const integration: ProviderIntegration = {
          providerId,
          connectionType: 'api',
          apiEndpoint: provider.apiEndpoint,
          apiKey,
          lastSynced: new Date(),
          data: apiData,
          userId
        };
        this.integrations.set(`${userId}_${providerId}`, integration);
        
        return { success: true, data: apiData };
      }
      
      return { success: false, error: 'RSS/API not available for this provider' };
    } catch (error: any) {
      console.error('Error connecting provider:', error);
      return { success: false, error: error.message || 'Failed to connect provider' };
    }
  }

  /**
   * Fetch RSS feed
   */
  private async fetchRSSFeed(url: string): Promise<any> {
    try {
      // Use existing RSSNewsService or fetch directly
      const response = await fetch(url, {
        headers: {
          'Accept': 'application/rss+xml, application/xml, text/xml',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch RSS feed: ${response.statusText}`);
      }

      const xmlText = await response.text();
      return this.parseRSSXML(xmlText);
    } catch (error: any) {
      console.error('Error fetching RSS feed:', error);
      throw error;
    }
  }

  /**
   * Parse RSS XML (simplified - in production use proper XML parser)
   */
  private parseRSSXML(xmlText: string): any[] {
    // Simple XML parsing (in production, use a proper XML parser like xml2js)
    const items: any[] = [];
    
    // Extract items from RSS XML
    const itemMatches = xmlText.match(/<item[^>]*>([\s\S]*?)<\/item>/gi);
    if (itemMatches) {
      itemMatches.forEach(itemXml => {
        const titleMatch = itemXml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const linkMatch = itemXml.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
        const descriptionMatch = itemXml.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
        const pubDateMatch = itemXml.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
        
        items.push({
          title: titleMatch ? titleMatch[1].trim() : '',
          link: linkMatch ? linkMatch[1].trim() : '',
          description: descriptionMatch ? descriptionMatch[1].trim() : '',
          pubDate: pubDateMatch ? pubDateMatch[1].trim() : '',
        });
      });
    }
    
    return items;
  }

  /**
   * Call API endpoint
   */
  private async callAPI(endpoint: string, apiKey?: string): Promise<any> {
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }
      
      const response = await fetch(endpoint, {
        headers,
      });
      
      if (!response.ok) {
        throw new Error(`API call failed: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error: any) {
      console.error('Error calling API:', error);
      throw error;
    }
  }

  /**
   * Get integration for user and provider
   */
  getIntegration(userId: string, providerId: string): ProviderIntegration | null {
    return this.integrations.get(`${userId}_${providerId}`) || null;
  }

  /**
   * Get all integrations for user
   */
  getUserIntegrations(userId: string): ProviderIntegration[] {
    const userIntegrations: ProviderIntegration[] = [];
    this.integrations.forEach((integration, key) => {
      if (integration.userId === userId) {
        userIntegrations.push(integration);
      }
    });
    return userIntegrations;
  }

  /**
   * Disconnect provider
   */
  disconnectProvider(userId: string, providerId: string): void {
    this.integrations.delete(`${userId}_${providerId}`);
  }
}


