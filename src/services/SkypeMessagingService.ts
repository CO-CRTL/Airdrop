import Constants from 'expo-constants';

export interface SkypeMessage {
  id: string;
  content: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
  timestamp: string;
  chatId: string;
  chatName: string;
  isRead: boolean;
  messageType: 'text' | 'html' | 'system';
  attachments?: Array<{
    id: string;
    name: string;
    contentType: string;
    size: number;
    contentUrl: string;
  }>;
  reactions?: Array<{
    emoji: string;
    count: number;
    users: string[];
  }>;
}

export interface SkypeChat {
  id: string;
  topic?: string;
  chatType: 'oneOnOne' | 'group' | 'meeting';
  createdDateTime: string;
  lastUpdatedDateTime: string;
  webUrl?: string;
  members: Array<{
    id: string;
    displayName: string;
    email: string;
    roles: string[];
  }>;
  lastMessagePreview?: {
    id: string;
    createdDateTime: string;
    body: {
      content: string;
    };
    from: {
      user: {
        id: string;
        displayName: string;
      };
    };
  };
}

export interface SkypeUser {
  id: string;
  displayName: string;
  email: string;
  jobTitle?: string;
  officeLocation?: string;
  businessPhones?: string[];
  mobilePhone?: string;
  preferredLanguage?: string;
  userPrincipalName: string;
}

export default class SkypeMessagingService {
  private static instance: SkypeMessagingService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): SkypeMessagingService {
    if (!SkypeMessagingService.instance) {
      SkypeMessagingService.instance = new SkypeMessagingService();
    }
    return SkypeMessagingService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's chats
   */
  async getChats(): Promise<SkypeChat[]> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me/chats', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Skype chats: ${response.statusText}`);
      }

      const data = await response.json();
      return data.value || [];
    } catch (error) {
      console.error('Error fetching Skype chats:', error);
      throw error;
    }
  }

  /**
   * Get messages from a specific chat
   */
  async getChatMessages(chatId: string, limit: number = 50): Promise<SkypeMessage[]> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/me/chats/${chatId}/messages?$top=${limit}&$orderby=createdDateTime desc`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Skype messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.value || [];
    } catch (error) {
      console.error('Error fetching Skype messages:', error);
      throw error;
    }
  }

  /**
   * Send a message to a chat
   */
  async sendMessage(chatId: string, content: string, messageType: 'text' | 'html' = 'text'): Promise<SkypeMessage> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/me/chats/${chatId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          body: {
            content: content,
            contentType: messageType
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send Skype message: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error sending Skype message:', error);
      throw error;
    }
  }

  /**
   * Create a new chat
   */
  async createChat(chatType: 'oneOnOne' | 'group', members: string[], topic?: string): Promise<SkypeChat> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const chatData: any = {
        chatType: chatType,
        members: members.map(memberId => ({
          '@odata.type': '#microsoft.graph.aadUserConversationMember',
          'userId': memberId,
          'roles': ['owner']
        }))
      };

      if (topic) {
        chatData.topic = topic;
      }

      const response = await fetch('https://graph.microsoft.com/v1.0/me/chats', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(chatData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create Skype chat: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating Skype chat:', error);
      throw error;
    }
  }

  /**
   * Get chat members
   */
  async getChatMembers(chatId: string): Promise<SkypeUser[]> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/me/chats/${chatId}/members`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Skype chat members: ${response.statusText}`);
      }

      const data = await response.json();
      return data.value || [];
    } catch (error) {
      console.error('Error fetching Skype chat members:', error);
      throw error;
    }
  }

  /**
   * Add members to a chat
   */
  async addChatMembers(chatId: string, memberIds: string[]): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/me/chats/${chatId}/members`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          '@odata.type': '#microsoft.graph.aadUserConversationMember',
          'userId': memberIds[0],
          'roles': ['owner']
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to add Skype chat members: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error adding Skype chat members:', error);
      throw error;
    }
  }

  /**
   * Search messages across chats
   */
  async searchMessages(query: string): Promise<SkypeMessage[]> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/me/chats?$search="${encodeURIComponent(query)}"`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to search Skype messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.value || [];
    } catch (error) {
      console.error('Error searching Skype messages:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<SkypeUser> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Skype user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Skype user info:', error);
      throw error;
    }
  }

  /**
   * Get online presence
   */
  async getPresence(): Promise<{
    availability: string;
    activity: string;
  }> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me/presence', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Skype presence: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Skype presence:', error);
      throw error;
    }
  }

  /**
   * Set online presence
   */
  async setPresence(availability: 'Available' | 'Away' | 'Busy' | 'DoNotDisturb' | 'BeRightBack' | 'Offline'): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Skype access token not set');
    }

    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me/presence/setPresence', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId: 'default',
          availability: availability,
          activity: 'Available'
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to set Skype presence: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error setting Skype presence:', error);
      throw error;
    }
  }
}
