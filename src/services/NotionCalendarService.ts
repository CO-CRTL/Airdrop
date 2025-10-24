import Constants from 'expo-constants';

export interface NotionDatabase {
  id: string;
  title: string;
  description?: string;
  url: string;
  created_time: string;
  last_edited_time: string;
  properties: Record<string, any>;
}

export interface NotionPage {
  id: string;
  created_time: string;
  last_edited_time: string;
  url: string;
  properties: Record<string, any>;
}

export interface NotionCalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location?: string;
  attendees: Array<{
    name: string;
    email: string;
    status: 'accepted' | 'declined' | 'tentative' | 'pending';
  }>;
  provider: 'notion';
  color: string;
  isOnline: boolean;
  meetingUrl?: string;
  pageUrl?: string;
  databaseId?: string;
}

export default class NotionCalendarService {
  private static instance: NotionCalendarService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): NotionCalendarService {
    if (!NotionCalendarService.instance) {
      NotionCalendarService.instance = new NotionCalendarService();
    }
    return NotionCalendarService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's accessible databases
   */
  async getDatabases(): Promise<NotionDatabase[]> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch('https://api.notion.com/v1/search', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          filter: {
            property: 'object',
            value: 'database'
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Notion databases: ${response.statusText}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching Notion databases:', error);
      throw error;
    }
  }

  /**
   * Query a specific database
   */
  async queryDatabase(databaseId: string, filter?: any, sorts?: any[]): Promise<NotionPage[]> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          filter,
          sorts
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to query Notion database: ${response.statusText}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error querying Notion database:', error);
      throw error;
    }
  }

  /**
   * Get pages from a database that could be calendar events
   */
  async getCalendarPages(databaseId: string): Promise<NotionPage[]> {
    try {
      // Query for pages that have date properties (potential calendar events)
      const pages = await this.queryDatabase(databaseId);
      
      // Filter pages that have date properties
      return pages.filter(page => {
        const properties = page.properties;
        return Object.values(properties).some((prop: any) => 
          prop.type === 'date' || prop.type === 'created_time' || prop.type === 'last_edited_time'
        );
      });
    } catch (error) {
      console.error('Error getting calendar pages:', error);
      throw error;
    }
  }

  /**
   * Create a new page in a database
   */
  async createPage(databaseId: string, properties: Record<string, any>): Promise<NotionPage> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          parent: {
            database_id: databaseId
          },
          properties
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to create Notion page: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating Notion page:', error);
      throw error;
    }
  }

  /**
   * Update a page
   */
  async updatePage(pageId: string, properties: Record<string, any>): Promise<NotionPage> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          properties
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to update Notion page: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating Notion page:', error);
      throw error;
    }
  }

  /**
   * Delete a page
   */
  async deletePage(pageId: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          archived: true
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to delete Notion page: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting Notion page:', error);
      throw error;
    }
  }

  /**
   * Convert Notion pages to calendar events
   */
  convertPagesToCalendarEvents(pages: NotionPage[], databaseId: string): NotionCalendarEvent[] {
    return pages.map(page => {
      const properties = page.properties;
      
      // Try to find date properties
      let startDate: Date | null = null;
      let endDate: Date | null = null;
      let title = 'Untitled Event';
      let description = '';

      // Look for common property names
      Object.entries(properties).forEach(([key, prop]: [string, any]) => {
        if (prop.type === 'title' && prop.title?.[0]?.text?.content) {
          title = prop.title[0].text.content;
        } else if (prop.type === 'rich_text' && prop.rich_text?.[0]?.text?.content) {
          description = prop.rich_text[0].text.content;
        } else if (prop.type === 'date' && prop.date?.start) {
          startDate = new Date(prop.date.start);
          if (prop.date.end) {
            endDate = new Date(prop.date.end);
          }
        }
      });

      // If no date found, use created time
      if (!startDate) {
        startDate = new Date(page.created_time);
        endDate = new Date(new Date(page.created_time).getTime() + 60 * 60 * 1000); // 1 hour default
      }

      // If no end date, add 1 hour to start date
      if (!endDate) {
        endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
      }

      return {
        id: page.id,
        title,
        description,
        start: startDate,
        end: endDate,
        allDay: false,
        location: 'Notion',
        attendees: [],
        provider: 'notion' as const,
        color: '#000000',
        isOnline: false,
        pageUrl: page.url,
        databaseId
      };
    });
  }

  /**
   * Get calendar events from Notion
   */
  async getCalendarEvents(databaseId?: string): Promise<NotionCalendarEvent[]> {
    try {
      let databases: NotionDatabase[];
      
      if (databaseId) {
        // Use specific database
        databases = [{ id: databaseId } as NotionDatabase];
      } else {
        // Get all databases
        databases = await this.getDatabases();
      }

      const allEvents: NotionCalendarEvent[] = [];

      for (const database of databases) {
        try {
          const pages = await this.getCalendarPages(database.id);
          const events = this.convertPagesToCalendarEvents(pages, database.id);
          allEvents.push(...events);
        } catch (error) {
          console.error(`Error getting events from database ${database.id}:`, error);
          // Continue with other databases
        }
      }

      return allEvents;
    } catch (error) {
      console.error('Error getting Notion calendar events:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch('https://api.notion.com/v1/users/me', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Notion-Version': '2022-06-28'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Notion user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Notion user info:', error);
      throw error;
    }
  }
}
