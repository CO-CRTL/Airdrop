/**
 * OAuth Provider Requirement Service
 * Handles notifications when users don't meet OAuth provider requirements
 * (starter pack, payment issues, etc.) - OAuth provider notifies to cut off cloud
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import NotificationService from './NotificationService';
import MultiProviderService from './MultiProviderService';

const client = generateClient<Schema>();

export interface OAuthRequirementStatus {
  userId: string;
  oauthProvider: string;
  requirement: 'starter_pack' | 'payment' | 'verification' | 'usage_limit' | 'other';
  status: 'compliant' | 'non_compliant' | 'warning' | 'suspended';
  message: string;
  actionRequired: string;
  notifiedAt?: Date;
  resolvedAt?: Date;
}

export interface CloudAccessCutoff {
  userId: string;
  oauthProvider: string;
  cloudProvider: string;
  reason: string;
  cutoffAt: Date;
  canReconnect: boolean;
  reconnectUrl?: string;
}

class OAuthProviderRequirementService {
  private static instance: OAuthProviderRequirementService;
  private requirements: Map<string, OAuthRequirementStatus> = new Map();
  private cutoffs: Map<string, CloudAccessCutoff> = new Map();

  private constructor() {}

  public static getInstance(): OAuthProviderRequirementService {
    if (!OAuthProviderRequirementService.instance) {
      OAuthProviderRequirementService.instance = new OAuthProviderRequirementService();
    }
    return OAuthProviderRequirementService.instance;
  }

  /**
   * Handle OAuth provider notification about requirement non-compliance
   * When they don't meet requirements, OAuth provider notifies to cut off cloud
   */
  async handleOAuthProviderNotification(params: {
    userId: string;
    oauthProvider: string;
    requirement: OAuthRequirementStatus['requirement'];
    status: OAuthRequirementStatus['status'];
    message: string;
    actionRequired: string;
    webhookSignature?: string; // For webhook validation
  }): Promise<{ 
    success: boolean; 
    cloudCutoff?: CloudAccessCutoff;
    error?: string 
  }> {
    try {
      // Validate webhook signature if provided
      if (params.webhookSignature) {
        const isValid = await this.validateWebhookSignature(
          params.userId,
          params.oauthProvider,
          params.webhookSignature
        );
        if (!isValid) {
          return { success: false, error: 'Invalid webhook signature' };
        }
      }
      
      // Store requirement status
      const requirementId = `${params.userId}_${params.oauthProvider}_${params.requirement}`;
      const requirement: OAuthRequirementStatus = {
        userId: params.userId,
        oauthProvider: params.oauthProvider,
        requirement: params.requirement,
        status: params.status,
        message: params.message,
        actionRequired: params.actionRequired,
        notifiedAt: new Date(),
      };
      
      this.requirements.set(requirementId, requirement);
      await this.saveRequirement(requirement);
      
      // If non-compliant or suspended, cut off cloud access
      if (params.status === 'non_compliant' || params.status === 'suspended') {
        const cutoff = await this.cutOffCloudAccess({
          userId: params.userId,
          oauthProvider: params.oauthProvider,
          reason: params.message,
          requirement: params.requirement,
        });
        
        // Notify user
        await this.notifyUserOfCutoff(params.userId, cutoff);
        
        return { success: true, cloudCutoff: cutoff };
      }
      
      // If warning, just notify user
      if (params.status === 'warning') {
        await this.notifyUserOfRequirementWarning(params.userId, requirement);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error handling OAuth provider notification:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to handle notification',
      };
    }
  }

  /**
   * Cut off cloud access when OAuth provider requirements not met
   */
  private async cutOffCloudAccess(params: {
    userId: string;
    oauthProvider: string;
    reason: string;
    requirement: OAuthRequirementStatus['requirement'];
  }): Promise<CloudAccessCutoff> {
    // Get user's cloud provider setup
    const providerService = MultiProviderService.getInstance();
    const setup = await providerService.getUserProviderSetup(params.userId);
    
    // Find cloud provider associated with OAuth
    const cloudProvider = this.getCloudProviderFromOAuth(params.oauthProvider);
    
    // Disable cloud provider
    if (cloudProvider) {
      const activeProvider = setup.activeProviders.find(
        p => p.providerId === cloudProvider && p.connectedVia === params.oauthProvider
      );
      
      if (activeProvider) {
        activeProvider.enabled = false;
        await providerService.saveProviderSetup(setup);
      }
    }
    
    // Create cutoff record
    const cutoff: CloudAccessCutoff = {
      userId: params.userId,
      oauthProvider: params.oauthProvider,
      cloudProvider: cloudProvider || 'unknown',
      reason: params.reason,
      cutoffAt: new Date(),
      canReconnect: true,
      reconnectUrl: this.getReconnectUrl(params.oauthProvider, params.requirement),
    };
    
    this.cutoffs.set(`${params.userId}_${params.oauthProvider}`, cutoff);
    await this.saveCutoff(cutoff);
    
    return cutoff;
  }

  /**
   * Notify user of cloud access cutoff
   */
  private async notifyUserOfCutoff(
    userId: string,
    cutoff: CloudAccessCutoff
  ): Promise<void> {
    const notificationService = NotificationService.getInstance();
    
    const message = `Your ${cutoff.cloudProvider} cloud access has been suspended due to ${cutoff.oauthProvider} requirements not being met: ${cutoff.reason}. ${cutoff.canReconnect ? 'You can reconnect by meeting the requirements.' : ''}`;
    
    await notificationService.sendNotification(
      userId,
      'error',
      'Cloud Access Suspended',
      message,
      {
        oauthProvider: cutoff.oauthProvider,
        cloudProvider: cutoff.cloudProvider,
        reason: cutoff.reason,
        reconnectUrl: cutoff.reconnectUrl,
        action: 'reconnect_oauth',
      }
    );
  }

  /**
   * Notify user of requirement warning
   */
  private async notifyUserOfRequirementWarning(
    userId: string,
    requirement: OAuthRequirementStatus
  ): Promise<void> {
    const notificationService = NotificationService.getInstance();
    
    await notificationService.sendNotification(
      userId,
      'warning',
      `${requirement.oauthProvider} Requirement Warning`,
      requirement.message,
      {
        requirement: requirement.requirement,
        actionRequired: requirement.actionRequired,
        oauthProvider: requirement.oauthProvider,
      }
    );
  }

  /**
   * Get cloud provider from OAuth provider
   */
  private getCloudProviderFromOAuth(oauthProvider: string): string | null {
    const mapping: Record<string, string> = {
      google: 'gcp',
      microsoft: 'azure',
      aws: 'aws',
      huawei: 'huawei',
    };
    
    return mapping[oauthProvider] || null;
  }

  /**
   * Get reconnect URL based on requirement
   */
  private getReconnectUrl(
    oauthProvider: string,
    requirement: OAuthRequirementStatus['requirement']
  ): string {
    const baseUrls: Record<string, string> = {
      google: 'https://cloud.google.com',
      microsoft: 'https://azure.microsoft.com',
      aws: 'https://aws.amazon.com',
      huawei: 'https://www.huaweicloud.com',
    };
    
    const baseUrl = baseUrls[oauthProvider] || 'https://example.com';
    
    switch (requirement) {
      case 'starter_pack':
        return `${baseUrl}/starter-pack`;
      case 'payment':
        return `${baseUrl}/billing`;
      case 'verification':
        return `${baseUrl}/verify`;
      default:
        return `${baseUrl}/settings`;
    }
  }

  /**
   * Validate webhook signature
   */
  private async validateWebhookSignature(
    userId: string,
    oauthProvider: string,
    signature: string
  ): Promise<boolean> {
    // In production, validate webhook signature from OAuth provider
    // This would verify the signature matches the expected format
    return true; // Placeholder
  }

  /**
   * Check user's requirement status
   */
  async getUserRequirementStatus(
    userId: string,
    oauthProvider?: string
  ): Promise<OAuthRequirementStatus[]> {
    const statuses: OAuthRequirementStatus[] = [];
    
    for (const [id, requirement] of this.requirements.entries()) {
      if (requirement.userId === userId) {
        if (!oauthProvider || requirement.oauthProvider === oauthProvider) {
          statuses.push(requirement);
        }
      }
    }
    
    return statuses;
  }

  /**
   * Save requirement status
   */
  private async saveRequirement(requirement: OAuthRequirementStatus): Promise<void> {
    try {
      await client.models.OAuthRequirementStatus.create({
        userId: requirement.userId,
        oauthProvider: requirement.oauthProvider,
        requirement: requirement.requirement,
        status: requirement.status,
        message: requirement.message,
        actionRequired: requirement.actionRequired,
        notifiedAt: requirement.notifiedAt?.toISOString(),
        resolvedAt: requirement.resolvedAt?.toISOString(),
      });
    } catch (error) {
      console.error('Error saving requirement status:', error);
    }
  }

  /**
   * Save cutoff record
   */
  private async saveCutoff(cutoff: CloudAccessCutoff): Promise<void> {
    try {
      await client.models.CloudAccessCutoff.create({
        userId: cutoff.userId,
        oauthProvider: cutoff.oauthProvider,
        cloudProvider: cutoff.cloudProvider,
        reason: cutoff.reason,
        cutoffAt: cutoff.cutoffAt.toISOString(),
        canReconnect: cutoff.canReconnect,
        reconnectUrl: cutoff.reconnectUrl,
      });
    } catch (error) {
      console.error('Error saving cutoff:', error);
    }
  }
}

export default OAuthProviderRequirementService.getInstance();


