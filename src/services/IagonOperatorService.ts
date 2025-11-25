/**
 * Iagon Operator Service
 * Users can add Iagon to become an operator and earn QP
 * Integrates with existing SPO/Iagon system
 */

import QualityPointsService from './QualityPointsService';
import SelfHostingService from './SelfHostingService';
import IagonAuthService from './IagonAuthService';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface IagonOperatorConfig {
  userId: string;
  operatorId: string;
  iagonApiKey: string;
  iagonNodes: number; // 1+ nodes required
  cloudProviders: string[]; // Cloud providers backing Iagon
  qpEarned: number;
  status: 'active' | 'inactive' | 'pending';
  createdAt: Date;
  lastActive: Date;
}

export interface OperatorQPResult {
  qpEarned: number;
  totalQP: number;
  operatorLevel: number;
}

class IagonOperatorService {
  private static instance: IagonOperatorService;
  private operators: Map<string, IagonOperatorConfig> = new Map();
  private qpService: QualityPointsService;

  private constructor() {
    this.qpService = QualityPointsService.getInstance();
  }

  public static getInstance(): IagonOperatorService {
    if (!IagonOperatorService.instance) {
      IagonOperatorService.instance = new IagonOperatorService();
    }
    return IagonOperatorService.instance;
  }

  /**
   * Add Iagon to become an operator and earn QP
   * Can connect via existing API key OR sign up via OAuth to generate fresh key
   */
  async becomeOperator(params: {
    userId: string;
    method: 'existing_key' | 'oauth_signup';
    apiKey?: string; // For existing_key method
    oauthProvider?: 'google' | 'discord' | 'github'; // For oauth_signup method
    iagonNodes?: number; // Minimum 1, but allow multiple
    cloudProviders?: string[]; // Cloud providers backing Iagon
  }): Promise<{ 
    success: boolean; 
    operatorId?: string;
    apiKey?: string; // Generated key if OAuth signup
    qpEarned?: number;
    error?: string 
  }> {
    try {
      // Minimum 1 Iagon node required
      const iagonNodes = params.iagonNodes || 1;
      
      let apiKey: string;
      
      if (params.method === 'existing_key') {
        // Use existing API key
        if (!params.apiKey) {
          return { success: false, error: 'API key required for existing_key method' };
        }
        
        // Validate existing key
        const validation = await this.validateIagonKey(params.apiKey);
        if (!validation.valid) {
          return { success: false, error: validation.error || 'Invalid Iagon API key' };
        }
        
        apiKey = params.apiKey;
      } else {
        // OAuth signup - generate fresh key on cloud
        if (!params.oauthProvider) {
          return { success: false, error: 'OAuth provider required for oauth_signup method' };
        }
        
        // Sign up via OAuth and generate fresh key
        const oauthResult = await this.signUpViaOAuthAndGenerateKey(
          params.userId,
          params.oauthProvider
        );
        
        if (!oauthResult.success || !oauthResult.apiKey) {
          return { 
            success: false, 
            error: oauthResult.error || 'Failed to generate key via OAuth' 
          };
        }
        
        apiKey = oauthResult.apiKey;
      }
      
      // Create operator config
      const operatorId = `operator_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const operatorConfig: IagonOperatorConfig = {
        userId: params.userId,
        operatorId,
        iagonApiKey: apiKey,
        iagonNodes,
        cloudProviders: params.cloudProviders || [],
        qpEarned: 0,
        status: 'active',
        createdAt: new Date(),
        lastActive: new Date(),
      };
      
      // Save operator config
      await this.saveOperatorConfig(operatorConfig);
      
      // Create/update SPO config with Iagon
      const hostingService = SelfHostingService.getInstance();
      const existingSPO = await hostingService.getSPOConfig(params.userId);
      
      if (existingSPO) {
        // Update existing SPO with Iagon
        await hostingService.updateSPOConfig(params.userId, {
          iagonNodes,
          iagonBacked: true,
          cloudProviders: params.cloudProviders as any,
        });
      } else {
        // Create new SPO config with Iagon
        await hostingService.createSPOConfig({
          userId: params.userId,
          name: `Iagon Operator ${operatorId.slice(-8)}`,
          chain: 'iagon',
          walletAddress: params.userId, // Will be updated with actual wallet
          iagonNodes,
          iagonBacked: true,
          cloudProviders: params.cloudProviders as any,
        });
      }
      
      // Award initial QP for becoming operator
      const qpResult = await this.awardOperatorQP(params.userId, operatorId, 'operator_created');
      
      return {
        success: true,
        operatorId,
        apiKey: params.method === 'oauth_signup' ? apiKey : undefined, // Only return if newly generated
        qpEarned: qpResult.qpEarned,
      };
    } catch (error) {
      console.error('Error becoming Iagon operator:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to become operator',
      };
    }
  }

  /**
   * Sign up via OAuth and generate fresh key on cloud
   */
  private async signUpViaOAuthAndGenerateKey(
    userId: string,
    oauthProvider: 'google' | 'discord' | 'github'
  ): Promise<{ success: boolean; apiKey?: string; error?: string }> {
    try {
      // Authenticate with OAuth provider
      const oauthService = IagonAuthService.getInstance();
      
      let oauthResult;
      switch (oauthProvider) {
        case 'google':
          // Use existing OAuth service
          const OAuthService = (await import('./OAuthService')).default;
          const googleOAuth = OAuthService.getInstance();
          oauthResult = await googleOAuth.signInWithGoogle();
          break;
        case 'discord':
          const OAuthService2 = (await import('./OAuthService')).default;
          const discordOAuth = OAuthService2.getInstance();
          oauthResult = await discordOAuth.signInWithDiscord();
          break;
        case 'github':
          const OAuthService3 = (await import('./OAuthService')).default;
          const githubOAuth = OAuthService3.getInstance();
          oauthResult = await githubOAuth.signInWithGitHub();
          break;
        default:
          return { success: false, error: 'Unsupported OAuth provider' };
      }
      
      if (!oauthResult.success) {
        return { success: false, error: oauthResult.error || 'OAuth authentication failed' };
      }
      
      // Generate fresh Iagon API key on cloud
      const apiKey = await this.generateIagonKeyOnCloud(userId, oauthProvider);
      
      return { success: true, apiKey };
    } catch (error) {
      console.error('Error signing up via OAuth:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth signup failed',
      };
    }
  }

  /**
   * Generate Iagon API key on cloud via OAuth provider
   */
  private async generateIagonKeyOnCloud(
    userId: string,
    oauthProvider: string
  ): Promise<string> {
    // Call Iagon API to generate key using OAuth credentials
    // In production, this would call Iagon's API with OAuth token
    const response = await fetch('https://api.iagon.com/v1/keys/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `OAuth ${oauthProvider}`,
      },
      body: JSON.stringify({
        userId,
        oauthProvider,
        keyType: 'operator',
        lifecycle: 'extended', // Higher lifecycle for operator keys
      }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to generate Iagon key on cloud');
    }
    
    const data = await response.json();
    return data.apiKey;
  }

  /**
   * Validate Iagon API key
   */
  private async validateIagonKey(apiKey: string): Promise<{ 
    valid: boolean; 
    error?: string;
    expiresAt?: Date;
  }> {
    try {
      // Validate key with Iagon API
      const response = await fetch('https://api.iagon.com/v1/keys/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ apiKey }),
      });
      
      if (!response.ok) {
        return { valid: false, error: 'Invalid API key' };
      }
      
      const data = await response.json();
      return {
        valid: true,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      };
    } catch (error) {
      return { valid: false, error: 'Key validation failed' };
    }
  }

  /**
   * Award QP for operator activities
   */
  private async awardOperatorQP(
    userId: string,
    operatorId: string,
    action: string
  ): Promise<OperatorQPResult> {
    // Award QP for becoming operator (from Iagon - decentralized source)
    const qpResult = await this.qpService.recordManualInteraction({
      userId,
      action: `iagon_operator_${action}`,
      words: 0,
      qualityTier: 'II', // Base QP for operator activities
      metadata: {
        source: 'iagon', // QP from Iagon (decentralized source)
        operatorId,
      },
    });
    
    return {
      qpEarned: qpResult.qpEarned,
      totalQP: qpResult.totalQP,
      operatorLevel: this.calculateOperatorLevel(qpResult.totalQP),
    };
  }

  /**
   * Calculate operator level based on total QP
   */
  private calculateOperatorLevel(totalQP: number): number {
    if (totalQP < 100) return 1;
    if (totalQP < 500) return 2;
    if (totalQP < 1000) return 3;
    if (totalQP < 5000) return 4;
    return 5;
  }

  /**
   * Get operator status
   */
  async getOperatorStatus(userId: string): Promise<IagonOperatorConfig | null> {
    const operator = this.operators.get(userId);
    if (operator) {
      return operator;
    }
    
    // Try to load from database
    try {
      const result = await client.models.IagonOperator.list({
        filter: { userId: { eq: userId } },
      });
      
      if (result.data && result.data.length > 0) {
        const data = result.data[0];
        return {
          userId: data.userId,
          operatorId: data.operatorId,
          iagonApiKey: data.iagonApiKey,
          iagonNodes: data.iagonNodes || 1,
          cloudProviders: data.cloudProviders || [],
          qpEarned: data.qpEarned || 0,
          status: data.status as any,
          createdAt: new Date(data.createdAt),
          lastActive: new Date(data.lastActive),
        };
      }
    } catch (error) {
      console.error('Error loading operator from database:', error);
    }
    
    return null;
  }

  /**
   * Save operator config
   */
  private async saveOperatorConfig(config: IagonOperatorConfig): Promise<void> {
    this.operators.set(config.userId, config);
    
    // Save to database
    try {
      await client.models.IagonOperator.create({
        userId: config.userId,
        operatorId: config.operatorId,
        iagonApiKey: config.iagonApiKey,
        iagonNodes: config.iagonNodes,
        cloudProviders: config.cloudProviders,
        qpEarned: config.qpEarned,
        status: config.status,
        createdAt: config.createdAt.toISOString(),
        lastActive: config.lastActive.toISOString(),
      });
    } catch (error) {
      console.error('Error saving operator to database:', error);
    }
  }
}

export default IagonOperatorService.getInstance();


