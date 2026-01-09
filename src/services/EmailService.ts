/**
 * Email Service
 * 
 * Email integration via APIs with cloud save
 * Connects email accounts and syncs with cloud storage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import CloudSaveService from './CloudSaveService';
import OAuthService from './OAuthService';

export interface EmailAccount {
  id: string;
  userId: string;
  email: string;
  provider: 'gmail' | 'outlook' | 'yahoo' | 'imap' | 'pop3' | 'smtp';
  oauthProvider?: string; // If connected via OAuth
  oauthProviderId?: string;
  apiKey?: string; // For API-based access
  accessToken?: string; // For OAuth access
  refreshToken?: string;
  cloudSaveEnabled: boolean;
  lastSynced?: Date;
  syncSettings: {
    syncInbox: boolean;
    syncSent: boolean;
    syncDrafts: boolean;
    syncFrequency: 'realtime' | 'hourly' | 'daily';
  };
}

export interface EmailMessage {
  id: string;
  accountId: string;
  threadId?: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  htmlBody?: string;
  attachments?: Array<{
    filename: string;
    contentType: string;
    size: number;
    url?: string;
  }>;
  receivedAt: Date;
  read: boolean;
  starred: boolean;
  labels?: string[];
  cloudSaved: boolean;
  cloudSaveLocation?: string;
}

export interface EmailSyncStatus {
  accountId: string;
  lastSync: Date;
  messagesSynced: number;
  errors: string[];
  status: 'syncing' | 'success' | 'error' | 'idle';
}

class EmailService {
  private static instance: EmailService;
  private readonly ACCOUNTS_KEY = 'email_accounts';
  private readonly MESSAGES_KEY = 'email_messages';
  private readonly SYNC_STATUS_KEY = 'email_sync_status';
  private accounts: Map<string, EmailAccount> = new Map();
  private messages: Map<string, EmailMessage[]> = new Map(); // accountId -> messages
  private syncStatuses: Map<string, EmailSyncStatus> = new Map();

  private constructor() {
    this.loadAccounts();
    this.loadMessages();
    this.loadSyncStatuses();
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  /**
   * Connect email account via OAuth or API
   */
  async connectAccount(params: {
    userId: string;
    email: string;
    provider: EmailAccount['provider'];
    oauthProvider?: string;
    apiKey?: string;
    cloudSaveEnabled?: boolean;
  }): Promise<{ success: boolean; accountId?: string; error?: string }> {
    try {
      const accountId = `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // If OAuth provider, get access token
      let accessToken: string | undefined;
      let refreshToken: string | undefined;
      let oauthProviderId: string | undefined;

      if (params.oauthProvider) {
        const oauthService = OAuthService.getInstance();
        const oauthUser = await oauthService.getOAuthUser(params.userId, params.oauthProvider as any);
        
        if (oauthUser) {
          oauthProviderId = oauthUser.id;
          // Access token would be retrieved from OAuth service
          // This is a placeholder - actual implementation would get token from OAuth provider
        }
      }

      // Check cloud save availability
      const cloudSaveService = CloudSaveService.getInstance();
      const cloudSaveEnabled = params.cloudSaveEnabled !== undefined 
        ? params.cloudSaveEnabled 
        : await cloudSaveService.isCloudSaveEnabled(params.userId);

      const account: EmailAccount = {
        id: accountId,
        userId: params.userId,
        email: params.email,
        provider: params.provider,
        oauthProvider: params.oauthProvider,
        oauthProviderId,
        apiKey: params.apiKey,
        accessToken,
        refreshToken,
        cloudSaveEnabled,
        syncSettings: {
          syncInbox: true,
          syncSent: true,
          syncDrafts: false,
          syncFrequency: 'hourly',
        },
      };

      this.accounts.set(accountId, account);
      await this.saveAccounts();

      // Initial sync
      if (cloudSaveEnabled) {
        await this.syncAccount(accountId);
      }

      return { success: true, accountId };
    } catch (error) {
      console.error('Error connecting email account:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect account',
      };
    }
  }

  /**
   * Sync email account with cloud save
   */
  async syncAccount(accountId: string): Promise<{ success: boolean; messagesSynced?: number; error?: string }> {
    try {
      const account = this.accounts.get(accountId);
      if (!account) {
        return { success: false, error: 'Account not found' };
      }

      if (!account.cloudSaveEnabled) {
        return { success: false, error: 'Cloud save not enabled for this account' };
      }

      // Update sync status
      const syncStatus: EmailSyncStatus = {
        accountId,
        lastSync: new Date(),
        messagesSynced: 0,
        errors: [],
        status: 'syncing',
      };
      this.syncStatuses.set(accountId, syncStatus);
      await this.saveSyncStatuses();

      // Fetch emails from API
      const messages = await this.fetchEmailsFromAPI(account);

      // Save to cloud storage
      const cloudSaveService = CloudSaveService.getInstance();
      const savedMessages: EmailMessage[] = [];

      for (const message of messages) {
        // Save message to cloud
        const cloudLocation = await this.saveMessageToCloud(account.userId, message);
        
        const emailMessage: EmailMessage = {
          ...message,
          cloudSaved: true,
          cloudSaveLocation: cloudLocation,
        };

        savedMessages.push(emailMessage);
      }

      // Update local storage
      const existingMessages = this.messages.get(accountId) || [];
      const updatedMessages = [...existingMessages, ...savedMessages];
      this.messages.set(accountId, updatedMessages);
      await this.saveMessages();

      // Update account last synced
      account.lastSynced = new Date();
      this.accounts.set(accountId, account);
      await this.saveAccounts();

      // Update sync status
      syncStatus.status = 'success';
      syncStatus.messagesSynced = savedMessages.length;
      this.syncStatuses.set(accountId, syncStatus);
      await this.saveSyncStatuses();

      return { success: true, messagesSynced: savedMessages.length };
    } catch (error) {
      console.error('Error syncing account:', error);
      
      const syncStatus = this.syncStatuses.get(accountId);
      if (syncStatus) {
        syncStatus.status = 'error';
        syncStatus.errors.push(error instanceof Error ? error.message : 'Unknown error');
        this.syncStatuses.set(accountId, syncStatus);
        await this.saveSyncStatuses();
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync account',
      };
    }
  }

  /**
   * Fetch emails from API (placeholder - would integrate with actual email APIs)
   */
  private async fetchEmailsFromAPI(account: EmailAccount): Promise<EmailMessage[]> {
    // This would integrate with Gmail API, Outlook API, etc.
    // For now, return empty array
    return [];
  }

  /**
   * Save message to cloud storage
   */
  private async saveMessageToCloud(userId: string, message: EmailMessage): Promise<string> {
    const cloudSaveService = CloudSaveService.getInstance();
    
    // Save message data to cloud
    const cloudLocation = `emails/${userId}/${message.id}.json`;
    
    // This would actually save to cloud storage (GCP, AWS, etc.)
    // For now, return placeholder location
    
    return cloudLocation;
  }

  /**
   * Get accounts for user
   */
  getAccounts(userId: string): EmailAccount[] {
    return Array.from(this.accounts.values()).filter(a => a.userId === userId);
  }

  /**
   * Get messages for account
   */
  getMessages(accountId: string, limit?: number): EmailMessage[] {
    const messages = this.messages.get(accountId) || [];
    return limit ? messages.slice(0, limit) : messages;
  }

  /**
   * Get sync status for account
   */
  getSyncStatus(accountId: string): EmailSyncStatus | null {
    return this.syncStatuses.get(accountId) || null;
  }

  /**
   * Update account sync settings
   */
  async updateSyncSettings(
    accountId: string,
    settings: Partial<EmailAccount['syncSettings']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const account = this.accounts.get(accountId);
      if (!account) {
        return { success: false, error: 'Account not found' };
      }

      account.syncSettings = {
        ...account.syncSettings,
        ...settings,
      };

      this.accounts.set(accountId, account);
      await this.saveAccounts();

      return { success: true };
    } catch (error) {
      console.error('Error updating sync settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update settings',
      };
    }
  }

  /**
   * Enable/disable cloud save for account
   */
  async setCloudSaveEnabled(
    accountId: string,
    enabled: boolean
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const account = this.accounts.get(accountId);
      if (!account) {
        return { success: false, error: 'Account not found' };
      }

      const cloudSaveService = CloudSaveService.getInstance();
      const canEnable = await cloudSaveService.isCloudSaveEnabled(account.userId);

      if (enabled && !canEnable) {
        return { success: false, error: 'Cloud save is not available for this user' };
      }

      account.cloudSaveEnabled = enabled;
      this.accounts.set(accountId, account);
      await this.saveAccounts();

      if (enabled) {
        // Trigger sync
        await this.syncAccount(accountId);
      }

      return { success: true };
    } catch (error) {
      console.error('Error setting cloud save:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set cloud save',
      };
    }
  }

  // Storage methods
  private async loadAccounts(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.ACCOUNTS_KEY);
      if (stored) {
        const accounts = JSON.parse(stored);
        accounts.forEach((a: any) => {
          this.accounts.set(a.id, {
            ...a,
            lastSynced: a.lastSynced ? new Date(a.lastSynced) : undefined,
          });
        });
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  }

  private async saveAccounts(): Promise<void> {
    try {
      const accounts = Array.from(this.accounts.values());
      await AsyncStorage.setItem(this.ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (error) {
      console.error('Error saving accounts:', error);
    }
  }

  private async loadMessages(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.MESSAGES_KEY);
      if (stored) {
        const messagesMap = JSON.parse(stored);
        Object.entries(messagesMap).forEach(([accountId, messages]: [string, any[]]) => {
          this.messages.set(
            accountId,
            messages.map(m => ({
              ...m,
              receivedAt: new Date(m.receivedAt),
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }

  private async saveMessages(): Promise<void> {
    try {
      const messagesMap: Record<string, any[]> = {};
      this.messages.forEach((messages, accountId) => {
        messagesMap[accountId] = messages;
      });
      await AsyncStorage.setItem(this.MESSAGES_KEY, JSON.stringify(messagesMap));
    } catch (error) {
      console.error('Error saving messages:', error);
    }
  }

  private async loadSyncStatuses(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.SYNC_STATUS_KEY);
      if (stored) {
        const statuses = JSON.parse(stored);
        statuses.forEach((s: any) => {
          this.syncStatuses.set(s.accountId, {
            ...s,
            lastSync: new Date(s.lastSync),
          });
        });
      }
    } catch (error) {
      console.error('Error loading sync statuses:', error);
    }
  }

  private async saveSyncStatuses(): Promise<void> {
    try {
      const statuses = Array.from(this.syncStatuses.values());
      await AsyncStorage.setItem(this.SYNC_STATUS_KEY, JSON.stringify(statuses));
    } catch (error) {
      console.error('Error saving sync statuses:', error);
    }
  }
}

export default EmailService.getInstance();

