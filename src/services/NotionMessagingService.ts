import Constants from 'expo-constants';

export interface NotionMessage {
  id: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  timestamp: string;
  pageId: string;
  pageTitle: string;
  databaseId?: string;
  databaseTitle?: string;
  blocks: Array<{
    id: string;
    type: string;
    content: any;
  }>;
  comments?: Array<{
    id: string;
    content: string;
    author: string;
    timestamp: string;
  }>;
}

export interface NotionPage {
  id: string;
  title: string;
  url: string;
  created_time: string;
  last_edited_time: string;
  created_by: {
    id: string;
    name: string;
  };
  last_edited_by: {
    id: string;
    name: string;
  };
  parent: {
    type: string;
    database_id?: string;
    page_id?: string;
  };
  properties: Record<string, any>;
  archived: boolean;
}

export interface NotionDatabase {
  id: string;
  title: string;
  description?: string;
  url: string;
  created_time: string;
  last_edited_time: string;
  created_by: {
    id: string;
    name: string;
  };
  last_edited_by: {
    id: string;
    name: string;
  };
  properties: Record<string, any>;
  archived: boolean;
}

export interface NotionUser {
  id: string;
  name: string;
  avatar_url?: string;
  type: 'person' | 'bot';
  person?: {
    email: string;
  };
  bot?: {
    owner: {
      type: string;
      user: any;
    };
  };
}

export default class NotionMessagingService {
  private static instance: NotionMessagingService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): NotionMessagingService {
    if (!NotionMessagingService.instance) {
      NotionMessagingService.instance = new NotionMessagingService();
    }
    return NotionMessagingService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's accessible pages
   */
  async getPages(): Promise<NotionPage[]> {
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
            value: 'page'
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Notion pages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching Notion pages:', error);
      throw error;
    }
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
   * Get page content (blocks)
   */
  async getPageContent(pageId: string): Promise<NotionMessage[]> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Notion-Version': '2022-06-28'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Notion page content: ${response.statusText}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching Notion page content:', error);
      throw error;
    }
  }

  /**
   * Create a new page
   */
  async createPage(parentId: string, title: string, content?: string): Promise<NotionPage> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const pageData: any = {
        parent: {
          database_id: parentId
        },
        properties: {
          title: {
            title: [
              {
                text: {
                  content: title
                }
              }
            ]
          }
        }
      };

      if (content) {
        pageData.children = [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [
                {
                  text: {
                    content: content
                  }
                }
              ]
            }
          }
        ];
      }

      const response = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify(pageData)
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
   * Add content to a page
   */
  async addContentToPage(pageId: string, content: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          children: [
            {
              object: 'block',
              type: 'paragraph',
              paragraph: {
                rich_text: [
                  {
                    text: {
                      content: content
                    }
                  }
                ]
              }
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to add content to Notion page: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error adding content to Notion page:', error);
      throw error;
    }
  }

  /**
   * Search pages and databases
   */
  async search(query: string): Promise<{ pages: NotionPage[]; databases: NotionDatabase[] }> {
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
          query,
          filter: {
            property: 'object',
            value: 'page'
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to search Notion: ${response.statusText}`);
      }

      const data = await response.json();
      const pages = data.results.filter((item: any) => item.object === 'page');
      const databases = data.results.filter((item: any) => item.object === 'database');

      return { pages, databases };
    } catch (error) {
      console.error('Error searching Notion:', error);
      throw error;
    }
  }

  /**
   * Get comments on a page
   */
  async getPageComments(pageId: string): Promise<Array<{
    id: string;
    content: string;
    author: string;
    timestamp: string;
  }>> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch(`https://api.notion.com/v1/comments?block_id=${pageId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Notion-Version': '2022-06-28'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Notion comments: ${response.statusText}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching Notion comments:', error);
      throw error;
    }
  }

  /**
   * Add a comment to a page
   */
  async addComment(pageId: string, content: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Notion access token not set');
    }

    try {
      const response = await fetch('https://api.notion.com/v1/comments', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          parent: {
            page_id: pageId
          },
          rich_text: [
            {
              text: {
                content: content
              }
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to add Notion comment: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error adding Notion comment:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<NotionUser> {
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
