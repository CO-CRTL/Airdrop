/**
 * Provider Cost Warning Service
 * Monitors provider usage and warns users when approaching free tier limits
 * Provides cost estimates and upgrade prompts
 */

import MultiProviderService, { CloudProvider } from './MultiProviderService';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface ProviderCostWarning {
  providerId: CloudProvider | string;
  currentUsage: {
    storage: number; // GB
    requests: number; // per month
    bandwidth: number; // GB per month
  };
  freeTierLimit: {
    storage: number;
    requests: number;
    bandwidth: number;
  };
  percentageUsed: {
    storage: number;
    requests: number;
    bandwidth: number;
  };
  warningLevel: 'info' | 'warning' | 'critical';
  estimatedCost: number;
  actionRequired: boolean;
  message: string;
  upgradeUrl: string;
}

class ProviderCostWarningService {
  private static instance: ProviderCostWarningService;
  private providerService = MultiProviderService.getInstance();

  private constructor() {}

  public static getInstance(): ProviderCostWarningService {
    if (!ProviderCostWarningService.instance) {
      ProviderCostWarningService.instance = new ProviderCostWarningService();
    }
    return ProviderCostWarningService.instance;
  }

  /**
   * Check provider usage and generate warnings
   */
  async checkProviderUsage(userId: string): Promise<ProviderCostWarning[]> {
    const setup = await this.providerService.getUserProviderSetup(userId);
    const warnings: ProviderCostWarning[] = [];
    
    for (const provider of setup.activeProviders) {
      if (!provider.enabled) continue;
      
      try {
        // Get usage from provider (this would query actual provider APIs)
        const usage = await this.getProviderUsage(userId, provider.providerId);
        const limits = this.providerService.getProviderFreeTierLimits(provider.providerId);
        
        // Calculate percentages
        const storagePercent = limits.storage > 0 ? (usage.storage / limits.storage) * 100 : 0;
        const requestsPercent = limits.requests > 0 ? (usage.requests / limits.requests) * 100 : 0;
        const bandwidthPercent = limits.bandwidth > 0 ? (usage.bandwidth / limits.bandwidth) * 100 : 0;
        
        // Get highest percentage for warning level
        const maxPercent = Math.max(storagePercent, requestsPercent, bandwidthPercent);
        
        let warningLevel: 'info' | 'warning' | 'critical' = 'info';
        if (maxPercent >= 90) warningLevel = 'critical';
        else if (maxPercent >= 70) warningLevel = 'warning';
        else if (maxPercent >= 50) warningLevel = 'info';
        
        // Only warn if approaching limits
        if (maxPercent >= 50) {
          const estimatedCost = this.providerService.calculateEstimatedCost(
            provider.providerId,
            usage
          );
          
          const message = this.generateWarningMessage(
            provider.providerId,
            maxPercent,
            warningLevel,
            estimatedCost
          );
          
          warnings.push({
            providerId: provider.providerId,
            currentUsage: usage,
            freeTierLimit: limits,
            percentageUsed: {
              storage: storagePercent,
              requests: requestsPercent,
              bandwidth: bandwidthPercent,
            },
            warningLevel,
            estimatedCost,
            actionRequired: warningLevel === 'critical',
            message,
            upgradeUrl: this.providerService.getReferralUrl(provider.providerId),
          });
        }
      } catch (error) {
        console.error(`Error checking usage for ${provider.providerId}:`, error);
        // Continue with other providers
      }
    }
    
    return warnings;
  }

  /**
   * Get provider usage (mock - would query actual provider APIs)
   */
  private async getProviderUsage(
    userId: string,
    providerId: CloudProvider | string
  ): Promise<{ storage: number; requests: number; bandwidth: number }> {
    // In production, this would query:
    // - AWS CloudWatch metrics
    // - GCP Cloud Monitoring
    // - Azure Monitor
    // - Supabase API
    // - Provider-specific APIs
    
    // For now, return mock data (would be replaced with actual API calls)
    try {
      // Try to get from database (if stored)
      const result = await client.models.ProviderUsage.list({
        filter: {
          userId: { eq: userId },
          providerId: { eq: providerId },
        },
      });
      
      if (result.data && result.data.length > 0) {
        const usage = result.data[0];
        return {
          storage: usage.storage || 0,
          requests: usage.requests || 0,
          bandwidth: usage.bandwidth || 0,
        };
      }
    } catch (error) {
      // ProviderUsage model might not exist yet
    }
    
    // Return mock data (would be replaced)
    return {
      storage: Math.random() * 2, // 0-2 GB
      requests: Math.random() * 30000, // 0-30k requests
      bandwidth: Math.random() * 1.5, // 0-1.5 GB
    };
  }

  /**
   * Generate warning message based on usage
   */
  private generateWarningMessage(
    providerId: CloudProvider | string,
    percentage: number,
    level: 'info' | 'warning' | 'critical',
    estimatedCost: number
  ): string {
    const providerName = providerId.toUpperCase();
    
    if (level === 'critical') {
      return `${providerName} free tier exceeded (${percentage.toFixed(0)}% used)! Estimated cost: $${estimatedCost.toFixed(2)}/month. Upgrade now to avoid service interruption.`;
    } else if (level === 'warning') {
      return `${providerName} approaching free tier limit (${percentage.toFixed(0)}% used). Estimated cost if exceeded: $${estimatedCost.toFixed(2)}/month. Consider upgrading soon.`;
    } else {
      return `${providerName} usage at ${percentage.toFixed(0)}% of free tier. Monitor usage to avoid charges.`;
    }
  }

  /**
   * Store provider usage (called periodically)
   */
  async storeProviderUsage(
    userId: string,
    providerId: CloudProvider | string,
    usage: { storage: number; requests: number; bandwidth: number }
  ): Promise<void> {
    try {
      const existing = await client.models.ProviderUsage.list({
        filter: {
          userId: { eq: userId },
          providerId: { eq: providerId },
        },
      });

      if (existing.data && existing.data.length > 0) {
        await client.models.ProviderUsage.update({
          id: existing.data[0].id,
          storage: usage.storage,
          requests: usage.requests,
          bandwidth: usage.bandwidth,
          lastUpdated: new Date().toISOString(),
        });
      } else {
        await client.models.ProviderUsage.create({
          userId,
          providerId,
          storage: usage.storage,
          requests: usage.requests,
          bandwidth: usage.bandwidth,
          lastUpdated: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Error storing provider usage:', error);
      // Don't throw - usage tracking is non-critical
    }
  }
}

export default ProviderCostWarningService;

