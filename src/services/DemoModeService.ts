/**
 * Demo Mode Service
 * 
 * Enables demo mode for browsing other people's wallets:
 * - Browse positions, transactions, any on-chain data
 * - No permission to sign or edit anything
 * - OAuth as if not logged in (just on-chain actions)
 * - API calls visible when clicking into OAuth on wallet display
 * - DEMO button in Header (from friend button shown to non-logged in wallets)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import OAuthService from './OAuthService';
import PaymentFlowService from './PaymentFlowService';

export interface DemoModeSession {
  id: string;
  walletAddress: string;
  userId?: string;
  startedAt: Date;
  lastAccessed: Date;
  apiCalls: DemoAPICall[];
  viewedTransactions: string[];
  viewedPositions: string[];
}

export interface DemoAPICall {
  id: string;
  timestamp: Date;
  endpoint: string;
  method: string;
  status: number;
  responseTime: number;
  dataType: 'transaction' | 'position' | 'balance' | 'oauth' | 'other';
}

export interface WalletDemoData {
  walletAddress: string;
  balances: {
    ada: number;
    erg: number;
    [coinSymbol: string]: number;
  };
  transactions: Array<{
    id: string;
    hash: string;
    type: string;
    amount: number;
    timestamp: Date;
    status: 'pending' | 'confirmed' | 'failed';
  }>;
  positions: Array<{
    id: string;
    type: string;
    value: number;
    timestamp: Date;
  }>;
  oauthProviders: Array<{
    provider: string;
    connected: boolean;
    lastSync: Date;
  }>;
  onChainData: {
    cardano: any;
    ergo: any;
    midnight?: any;
    qp?: any;
  };
}

class DemoModeService {
  private static instance: DemoModeService;
  private readonly STORAGE_KEY_PREFIX = 'demo_session_';
  private readonly ACTIVE_SESSION_KEY = 'demo_active_session';
  private readonly API_CALLS_KEY_PREFIX = 'demo_api_calls_';

  private constructor() {}

  public static getInstance(): DemoModeService {
    if (!DemoModeService.instance) {
      DemoModeService.instance = new DemoModeService();
    }
    return DemoModeService.instance;
  }

  /**
   * Start demo mode for a wallet
   */
  public async startDemoMode(walletAddress: string, userId?: string): Promise<{
    success: boolean;
    sessionId?: string;
    error?: string;
  }> {
    try {
      const sessionId = `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const session: DemoModeSession = {
        id: sessionId,
        walletAddress,
        userId,
        startedAt: new Date(),
        lastAccessed: new Date(),
        apiCalls: [],
        viewedTransactions: [],
        viewedPositions: [],
      };

      await this.saveSession(session);
      await AsyncStorage.setItem(this.ACTIVE_SESSION_KEY, sessionId);

      return {
        success: true,
        sessionId,
      };
    } catch (error) {
      console.error('Error starting demo mode:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start demo mode',
      };
    }
  }

  /**
   * Get demo data for a wallet (read-only)
   */
  public async getWalletDemoData(walletAddress: string): Promise<{
    success: boolean;
    data?: WalletDemoData;
    error?: string;
  }> {
    try {
      const session = await this.getActiveSession();
      if (!session) {
        return {
          success: false,
          error: 'No active demo session',
        };
      }

      // Record API call
      await this.recordAPICall(session.id, {
        endpoint: `/wallet/${walletAddress}/demo`,
        method: 'GET',
        dataType: 'balance',
      });

      // Fetch wallet data (read-only)
      // TODO: Implement read-only wallet data fetching
      // const walletData = await PaymentFlowService.getUnifiedWallet(walletAddress);
      const walletData = null;
      
      // Fetch transactions (read-only)
      const transactions = await this.fetchTransactions(walletAddress);
      
      // Fetch positions (read-only)
      const positions = await this.fetchPositions(walletAddress);
      
      // Fetch OAuth providers (read-only)
      const oauthProviders = await this.fetchOAuthProviders(walletAddress);
      
      // Fetch on-chain data (read-only)
      const onChainData = await this.fetchOnChainData(walletAddress);

      const demoData: WalletDemoData = {
        walletAddress,
        balances: walletData?.balances || {},
        transactions,
        positions,
        oauthProviders,
        onChainData,
      };

      return {
        success: true,
        data: demoData,
      };
    } catch (error) {
      console.error('Error getting wallet demo data:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get wallet demo data',
      };
    }
  }

  /**
   * Browse transactions (read-only)
   */
  public async browseTransactions(walletAddress: string): Promise<{
    success: boolean;
    transactions?: WalletDemoData['transactions'];
    error?: string;
  }> {
    try {
      const session = await this.getActiveSession();
      if (!session) {
        return {
          success: false,
          error: 'No active demo session',
        };
      }

      await this.recordAPICall(session.id, {
        endpoint: `/wallet/${walletAddress}/transactions`,
        method: 'GET',
        dataType: 'transaction',
      });

      const transactions = await this.fetchTransactions(walletAddress);
      
      // Track viewed transactions
      session.viewedTransactions.push(...transactions.map(tx => tx.id));
      session.lastAccessed = new Date();
      await this.saveSession(session);

      return {
        success: true,
        transactions,
      };
    } catch (error) {
      console.error('Error browsing transactions:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to browse transactions',
      };
    }
  }

  /**
   * Browse positions (read-only)
   */
  public async browsePositions(walletAddress: string): Promise<{
    success: boolean;
    positions?: WalletDemoData['positions'];
    error?: string;
  }> {
    try {
      const session = await this.getActiveSession();
      if (!session) {
        return {
          success: false,
          error: 'No active demo session',
        };
      }

      await this.recordAPICall(session.id, {
        endpoint: `/wallet/${walletAddress}/positions`,
        method: 'GET',
        dataType: 'position',
      });

      const positions = await this.fetchPositions(walletAddress);
      
      // Track viewed positions
      session.viewedPositions.push(...positions.map(pos => pos.id));
      session.lastAccessed = new Date();
      await this.saveSession(session);

      return {
        success: true,
        positions,
      };
    } catch (error) {
      console.error('Error browsing positions:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to browse positions',
      };
    }
  }

  /**
   * View OAuth API calls for a wallet
   */
  public async viewOAuthAPICalls(walletAddress: string, provider: string): Promise<{
    success: boolean;
    apiCalls?: DemoAPICall[];
    error?: string;
  }> {
    try {
      const session = await this.getActiveSession();
      if (!session) {
        return {
          success: false,
          error: 'No active demo session',
        };
      }

      await this.recordAPICall(session.id, {
        endpoint: `/wallet/${walletAddress}/oauth/${provider}/calls`,
        method: 'GET',
        dataType: 'oauth',
      });

      // Fetch OAuth API calls (read-only)
      const apiCalls = await this.fetchOAuthAPICalls(walletAddress, provider);

      return {
        success: true,
        apiCalls,
      };
    } catch (error) {
      console.error('Error viewing OAuth API calls:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to view OAuth API calls',
      };
    }
  }

  /**
   * Stop demo mode
   */
  public async stopDemoMode(): Promise<{ success: boolean }> {
    try {
      await AsyncStorage.removeItem(this.ACTIVE_SESSION_KEY);
      return { success: true };
    } catch (error) {
      console.error('Error stopping demo mode:', error);
      return { success: false };
    }
  }

  /**
   * Get active demo session
   */
  public async getActiveSession(): Promise<DemoModeSession | null> {
    try {
      const sessionId = await AsyncStorage.getItem(this.ACTIVE_SESSION_KEY);
      if (!sessionId) return null;

      return await this.getSession(sessionId);
    } catch (error) {
      console.error('Error getting active session:', error);
      return null;
    }
  }

  /**
   * Get session by ID
   */
  private async getSession(sessionId: string): Promise<DemoModeSession | null> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${sessionId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;

      const session: DemoModeSession = JSON.parse(data);
      session.startedAt = new Date(session.startedAt);
      session.lastAccessed = new Date(session.lastAccessed);
      session.apiCalls = session.apiCalls.map(call => ({
        ...call,
        timestamp: new Date(call.timestamp),
      }));

      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  /**
   * Save session
   */
  private async saveSession(session: DemoModeSession): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${session.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(session));
    } catch (error) {
      console.error('Error saving session:', error);
    }
  }

  /**
   * Record API call
   */
  private async recordAPICall(sessionId: string, call: Partial<DemoAPICall>): Promise<void> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) return;

      const apiCall: DemoAPICall = {
        id: `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        endpoint: call.endpoint || '',
        method: call.method || 'GET',
        status: call.status || 200,
        responseTime: call.responseTime || 0,
        dataType: call.dataType || 'other',
      };

      session.apiCalls.push(apiCall);
      session.lastAccessed = new Date();
      await this.saveSession(session);
    } catch (error) {
      console.error('Error recording API call:', error);
    }
  }

  /**
   * Fetch transactions (read-only)
   */
  private async fetchTransactions(walletAddress: string): Promise<WalletDemoData['transactions']> {
    // TODO: Integrate with actual transaction service (read-only)
    // This would fetch from blockchain explorers or API
    return [];
  }

  /**
   * Fetch positions (read-only)
   */
  private async fetchPositions(walletAddress: string): Promise<WalletDemoData['positions']> {
    // TODO: Integrate with actual position service (read-only)
    return [];
  }

  /**
   * Fetch OAuth providers (read-only)
   */
  private async fetchOAuthProviders(walletAddress: string): Promise<WalletDemoData['oauthProviders']> {
    try {
      // Read-only OAuth provider info
      const oauthService = OAuthService.getInstance();
      // This would be a read-only method
      return [];
    } catch (error) {
      console.error('Error fetching OAuth providers:', error);
      return [];
    }
  }

  /**
   * Fetch OAuth API calls (read-only)
   */
  private async fetchOAuthAPICalls(walletAddress: string, provider: string): Promise<DemoAPICall[]> {
    // TODO: Integrate with OAuth service to get API call history (read-only)
    return [];
  }

  /**
   * Fetch on-chain data (read-only)
   */
  private async fetchOnChainData(walletAddress: string): Promise<WalletDemoData['onChainData']> {
    // TODO: Integrate with blockchain services to fetch on-chain data (read-only)
    return {
      cardano: {},
      ergo: {},
    };
  }

  /**
   * Check if demo mode is active
   */
  public async isDemoModeActive(): Promise<boolean> {
    const session = await this.getActiveSession();
    return session !== null;
  }

  /**
   * Get demo session API calls
   */
  public async getSessionAPICalls(sessionId?: string): Promise<DemoAPICall[]> {
    try {
      const id = sessionId || (await AsyncStorage.getItem(this.ACTIVE_SESSION_KEY));
      if (!id) return [];

      const session = await this.getSession(id);
      return session?.apiCalls || [];
    } catch (error) {
      console.error('Error getting session API calls:', error);
      return [];
    }
  }
}

export default DemoModeService;

