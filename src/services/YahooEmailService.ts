import Constants from 'expo-constants';

export interface YahooEmail {
  id: string;
  subject: string;
  from: {
    name: string;
    email: string;
  };
  to: Array<{
    name: string;
    email: string;
  }>;
  date: string;
  body: string;
  isRead: boolean;
  isImportant: boolean;
  hasAttachments: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    size: number;
    contentType: string;
  }>;
  folder: string;
  threadId?: string;
}

export interface YahooFolder {
  id: string;
  name: string;
  displayName: string;
  unreadCount: number;
  totalCount: number;
  isSystemFolder: boolean;
}

export interface YahooContact {
  id: string;
  name: string;
  email: string;
  displayName: string;
  isFavorite: boolean;
  lastContacted?: string;
}

export default class YahooEmailService {
  private static instance: YahooEmailService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): YahooEmailService {
    if (!YahooEmailService.instance) {
      YahooEmailService.instance = new YahooEmailService();
    }
    return YahooEmailService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's email folders
   */
  async getFolders(): Promise<YahooFolder[]> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch('https://api.login.yahoo.com/ws/v1/mail/folders', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Yahoo folders: ${response.statusText}`);
      }

      const data = await response.json();
      return data.folders || [];
    } catch (error) {
      console.error('Error fetching Yahoo folders:', error);
      throw error;
    }
  }

  /**
   * Get emails from a specific folder
   */
  async getEmails(folderId: string = 'inbox', limit: number = 50, offset: number = 0): Promise<YahooEmail[]> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch(`https://api.login.yahoo.com/ws/v1/mail/folders/${folderId}/messages?limit=${limit}&offset=${offset}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Yahoo emails: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages || [];
    } catch (error) {
      console.error('Error fetching Yahoo emails:', error);
      throw error;
    }
  }

  /**
   * Get a specific email by ID
   */
  async getEmail(emailId: string): Promise<YahooEmail> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch(`https://api.login.yahoo.com/ws/v1/mail/messages/${emailId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Yahoo email: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Yahoo email:', error);
      throw error;
    }
  }

  /**
   * Send an email
   */
  async sendEmail(emailData: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    body: string;
    isHtml?: boolean;
  }): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch('https://api.login.yahoo.com/ws/v1/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(emailData)
      });

      if (!response.ok) {
        throw new Error(`Failed to send Yahoo email: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending Yahoo email:', error);
      throw error;
    }
  }

  /**
   * Mark email as read/unread
   */
  async markAsRead(emailId: string, isRead: boolean = true): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch(`https://api.login.yahoo.com/ws/v1/mail/messages/${emailId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isRead })
      });

      if (!response.ok) {
        throw new Error(`Failed to mark Yahoo email as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking Yahoo email as read:', error);
      throw error;
    }
  }

  /**
   * Delete an email
   */
  async deleteEmail(emailId: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch(`https://api.login.yahoo.com/ws/v1/mail/messages/${emailId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete Yahoo email: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting Yahoo email:', error);
      throw error;
    }
  }

  /**
   * Get contacts
   */
  async getContacts(): Promise<YahooContact[]> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch('https://api.login.yahoo.com/ws/v1/contacts', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Yahoo contacts: ${response.statusText}`);
      }

      const data = await response.json();
      return data.contacts || [];
    } catch (error) {
      console.error('Error fetching Yahoo contacts:', error);
      throw error;
    }
  }

  /**
   * Search emails
   */
  async searchEmails(query: string, folderId?: string): Promise<YahooEmail[]> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const url = folderId 
        ? `https://api.login.yahoo.com/ws/v1/mail/folders/${folderId}/search?q=${encodeURIComponent(query)}`
        : `https://api.login.yahoo.com/ws/v1/mail/search?q=${encodeURIComponent(query)}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to search Yahoo emails: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages || [];
    } catch (error) {
      console.error('Error searching Yahoo emails:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Yahoo access token not set');
    }

    try {
      const response = await fetch('https://api.login.yahoo.com/openid/v1/userinfo', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Yahoo user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Yahoo user info:', error);
      throw error;
    }
  }
}
