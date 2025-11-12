/**
 * Iagon Authentication Service
 * Key-based authentication for Iagon nodes
 * Iagon uses API keys for node authentication
 */

import OnboarderService, { OnboarderCredentials } from './OnboarderService';
import QualityPointsService from './QualityPointsService';
import { OAuthUser, OAuthResult } from './OAuthService';
import IagonMultiChainService, { IagonChain } from './IagonMultiChainService';

export interface IagonAuthResult {
  success: boolean;
  userId?: string;
  nodeId?: string;
  error?: string;
  chain?: IagonChain; // Multi-chain support
}

export default class IagonAuthService {
  private static instance: IagonAuthService;
  private onboarderService: OnboarderService;
  private qpService: QualityPointsService;

  private constructor() {
    this.onboarderService = OnboarderService.getInstance();
    this.qpService = QualityPointsService.getInstance();
  }

  public static getInstance(): IagonAuthService {
    if (!IagonAuthService.instance) {
      IagonAuthService.instance = new IagonAuthService();
    }
    return IagonAuthService.instance;
  }

  /**
   * Authenticate with Iagon using API key
   * Iagon nodes use keys for authentication
   */
  async authenticateWithKey(apiKey: string): Promise<IagonAuthResult> {
    try {
      // Validate API key with Iagon API
      const response = await fetch('https://api.iagon.com/v1/auth/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      if (!response.ok) {
        return {
          success: false,
          error: 'Invalid Iagon API key',
        };
      }

      const data = await response.json();
      
      return {
        success: true,
        userId: data.userId,
        nodeId: data.nodeId,
      };
    } catch (error) {
      console.error('Iagon authentication error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Iagon authentication failed',
      };
    }
  }

  /**
   * Sign in with Iagon (key-based)
   * Creates wallet for Iagon users
   * Multi-chain support (like Privy) - supports ERG, ADA, FIL
   */
  async signInWithIagon(
    apiKey: string,
    preferredChain: IagonChain = 'ada'
  ): Promise<OAuthResult> {
    try {
      // Validate API key
      const authResult = await this.authenticateWithKey(apiKey);
      
      if (!authResult.success || !authResult.userId) {
        return {
          success: false,
          error: authResult.error || 'Iagon authentication failed',
        };
      }

      // Initialize Iagon multi-chain config (like Privy)
      const iagonMultiChain = IagonMultiChainService.getInstance();
      await iagonMultiChain.initializeIagonConfig(
        authResult.userId,
        preferredChain,
        apiKey
      );

      // Generate or retrieve Onboarder Wallet
      const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
        'iagon',
        authResult.userId,
        '0000'
      );

      if (!walletResult.success || !walletResult.credentials) {
        return {
          success: false,
          error: walletResult.error || 'Failed to create wallet',
        };
      }

      const oauthUser: OAuthUser = {
        id: authResult.userId,
        provider: 'iagon',
        walletAddress: walletResult.credentials.address,
        walletManaged: true,
        requiresPin: true,
        onboarderCredentials: walletResult.credentials,
      };

      // Award Quality Points for Iagon connection
      await this.awardQPForIagonConnection(authResult.userId);

      return {
        success: true,
        user: oauthUser,
      };
    } catch (error) {
      console.error('Iagon sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Iagon sign in failed',
      };
    }
  }
  
  /**
   * Authenticate with Iagon using multi-chain support
   * Like Privy - choose your chain (ERG, ADA, FIL)
   */
  async authenticateWithMultiChain(
    apiKey: string,
    preferredChain: IagonChain = 'ada'
  ): Promise<IagonAuthResult> {
    try {
      const authResult = await this.authenticateWithKey(apiKey);
      
      if (!authResult.success || !authResult.userId) {
        return {
          ...authResult,
          chain: preferredChain,
        };
      }
      
      // Initialize multi-chain config
      const iagonMultiChain = IagonMultiChainService.getInstance();
      await iagonMultiChain.initializeIagonConfig(
        authResult.userId,
        preferredChain,
        apiKey
      );
      
      return {
        ...authResult,
        chain: preferredChain,
      };
    } catch (error) {
      return {
        success: false,
        chain: preferredChain,
        error: error instanceof Error ? error.message : 'Multi-chain authentication failed',
      };
    }
  }
  
  /**
   * Select Iagon chain (like Privy chain selection)
   */
  async selectIagonChain(
    userId: string,
    chain: IagonChain
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const iagonMultiChain = IagonMultiChainService.getInstance();
      return await iagonMultiChain.selectIagonChain(userId, chain);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to select chain',
      };
    }
  }

  /**
   * Award Quality Points for Iagon connection
   */
  private async awardQPForIagonConnection(userId: string): Promise<void> {
    try {
      const action = 'oauth_connected_iagon';
      await this.qpService.recordManualInteraction({
        userId,
        action,
        words: 0,
        qualityTier: 'I',
      });
    } catch (error) {
      console.error('Error awarding QP for Iagon connection:', error);
    }
  }
}

