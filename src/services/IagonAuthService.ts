/**
 * Iagon Authentication Service
 * Key-based authentication for Iagon nodes
 * Iagon uses API keys for node authentication
 */

import OnboarderService, { OnboarderCredentials } from './OnboarderService';
import QualityPointsService from './QualityPointsService';
import { OAuthUser, OAuthResult } from './OAuthService';

export interface IagonAuthResult {
  success: boolean;
  userId?: string;
  nodeId?: string;
  error?: string;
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
   */
  async signInWithIagon(apiKey: string): Promise<OAuthResult> {
    try {
      // Validate API key
      const authResult = await this.authenticateWithKey(apiKey);
      
      if (!authResult.success || !authResult.userId) {
        return {
          success: false,
          error: authResult.error || 'Iagon authentication failed',
        };
      }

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

