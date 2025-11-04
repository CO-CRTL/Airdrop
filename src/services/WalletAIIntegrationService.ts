/**
 * WalletAIIntegrationService - Connect wallet seedphrase/keys to AI services
 * CREATE WALLET - SEEDPHRASE - KEYS -> AI Services
 */

export interface WalletAIConnection {
  walletId: string;
  aiService: 'claude' | 'openai' | 'gemini' | 'aws' | 'gcp' | 'azure' | 'perplexity' | 'groq' | 'coreweave' | 'windsurf' | 'mongodb' | 'netlify' | 'supabase';
  apiKey?: string; // Encrypted storage
  connected: boolean;
  connectedAt?: string;
  lastUsed?: string;
  usage?: {
    requests: number;
    tokens?: number;
    lastRequest?: string;
  };
}

export default class WalletAIIntegrationService {
  private static instance: WalletAIIntegrationService;
  private connections: Map<string, WalletAIConnection> = new Map();
  private readonly STORAGE_KEY = 'wallet_ai_connections';

  static getInstance(): WalletAIIntegrationService {
    if (!WalletAIIntegrationService.instance) {
      WalletAIIntegrationService.instance = new WalletAIIntegrationService();
      WalletAIIntegrationService.instance.loadConnections();
    }
    return WalletAIIntegrationService.instance;
  }

  /**
   * Connect wallet to AI service using seedphrase/keys
   */
  async connectWalletToAI(
    walletId: string,
    seedphrase: string, // Encrypted
    aiService: WalletAIConnection['aiService'],
    apiKey?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Store encrypted connection
      const connection: WalletAIConnection = {
        walletId,
        aiService,
        apiKey: apiKey ? this.encrypt(apiKey) : undefined,
        connected: true,
        connectedAt: new Date().toISOString(),
        lastUsed: new Date().toISOString(),
        usage: {
          requests: 0,
          tokens: 0
        }
      };

      this.connections.set(`${walletId}_${aiService}`, connection);
      await this.saveConnections();
      
      return { success: true };
    } catch (error) {
      console.error('Error connecting wallet to AI:', error);
      return { success: false, error: 'Failed to connect wallet to AI service' };
    }
  }

  /**
   * Disconnect wallet from AI service
   */
  async disconnectWalletFromAI(
    walletId: string,
    aiService: WalletAIConnection['aiService']
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const key = `${walletId}_${aiService}`;
      const connection = this.connections.get(key);
      
      if (connection) {
        connection.connected = false;
        connection.apiKey = undefined;
        this.connections.set(key, connection);
        await this.saveConnections();
      }
      
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Failed to disconnect' };
    }
  }

  /**
   * Get all connections for a wallet
   */
  getConnections(walletId: string): WalletAIConnection[] {
    return Array.from(this.connections.values())
      .filter(c => c.walletId === walletId && c.connected);
  }

  /**
   * Get connection for specific wallet and AI service
   */
  getConnection(walletId: string, aiService: WalletAIConnection['aiService']): WalletAIConnection | undefined {
    return this.connections.get(`${walletId}_${aiService}`);
  }

  /**
   * Update usage statistics
   */
  async updateUsage(
    walletId: string,
    aiService: WalletAIConnection['aiService'],
    tokens?: number
  ): Promise<void> {
    const connection = this.getConnection(walletId, aiService);
    if (connection && connection.usage) {
      connection.usage.requests += 1;
      if (tokens) {
        connection.usage.tokens = (connection.usage.tokens || 0) + tokens;
      }
      connection.usage.lastRequest = new Date().toISOString();
      connection.lastUsed = new Date().toISOString();
      await this.saveConnections();
    }
  }

  /**
   * Get decrypted API key (for use in API calls)
   */
  getDecryptedApiKey(walletId: string, aiService: WalletAIConnection['aiService']): string | null {
    const connection = this.getConnection(walletId, aiService);
    if (connection && connection.apiKey) {
      try {
        return this.decrypt(connection.apiKey);
      } catch (error) {
        console.error('Error decrypting API key:', error);
        return null;
      }
    }
    return null;
  }

  /**
   * Simple encryption (in production, use proper encryption)
   */
  private encrypt(data: string): string {
    // TODO: Implement proper encryption (e.g., using expo-crypto or react-native-crypto)
    // For now, base64 encoding as placeholder
    if (typeof btoa !== 'undefined') {
      return btoa(data);
    }
    // React Native fallback
    return Buffer.from(data).toString('base64');
  }

  /**
   * Simple decryption
   */
  private decrypt(encryptedData: string): string {
    // TODO: Implement proper decryption
    if (typeof atob !== 'undefined') {
      return atob(encryptedData);
    }
    // React Native fallback
    return Buffer.from(encryptedData, 'base64').toString('utf-8');
  }

  /**
   * Load connections from storage
   */
  private async loadConnections(): Promise<void> {
    try {
      // In production, load from AsyncStorage or secure storage
      // const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      // if (stored) {
      //   const data = JSON.parse(stored);
      //   this.connections = new Map(data);
      // }
    } catch (error) {
      console.error('Error loading connections:', error);
    }
  }

  /**
   * Save connections to storage
   */
  private async saveConnections(): Promise<void> {
    try {
      // In production, save to AsyncStorage or secure storage
      // const data = Array.from(this.connections.entries());
      // await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving connections:', error);
    }
  }

  /**
   * Get all connected services for a wallet
   */
  getConnectedServices(walletId: string): WalletAIConnection['aiService'][] {
    return this.getConnections(walletId).map(c => c.aiService);
  }

  /**
   * Check if wallet is connected to AI service
   */
  isConnected(walletId: string, aiService: WalletAIConnection['aiService']): boolean {
    const connection = this.getConnection(walletId, aiService);
    return connection?.connected || false;
  }
}

