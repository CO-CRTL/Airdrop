import NmkrApiService from './NmkrApiService';
import ErgoBadgeMintingService from './ErgoBadgeMintingService';
import { Badge } from './BadgesService';

export default class BadgeMintRedirectService {
  // Platform-specific policy IDs for Cardano (one per platform)
  private static readonly CARDANO_PLATFORM_POLICY_IDS: Record<string, string> = {
    'x': 'CARDANO_X_PLATFORM_POLICY_ID', // Replace with actual Cardano policy ID for X badges
    'discord': 'CARDANO_DISCORD_PLATFORM_POLICY_ID', // Replace with actual Cardano policy ID for Discord badges
  };

  /**
   * Get Cardano policy ID for a platform badge
   */
  public static getCardanoPlatformPolicyId(platform: string): string | undefined {
    return this.CARDANO_PLATFORM_POLICY_IDS[platform.toLowerCase()];
  }

  /**
   * Check if a badge is mintable (X and Discord are mintable, subscriptions are not)
   */
  public static isBadgeMintable(badge: Badge): boolean {
    // Only X and Discord badges can be minted
    if (badge.kind === 'x' || badge.kind === 'discord') {
      return true;
    }
    // Subscriptions and other off-chain badges are not mintable
    return false;
  }

  /**
   * Mint badge directly on Cardano via NMKR API
   */
  public static async mintOnCardano(params: {
    badge: Badge;
    recipientAddress: string;
    projectId?: string;
  }): Promise<{ success: boolean; transactionHash?: string; assetId?: string; error?: string }> {
    const nmkrService = NmkrApiService.getInstance();
    const platform = params.badge.meta?.platform || params.badge.kind;
    const policyId = this.getCardanoPlatformPolicyId(platform);
    
    if (!policyId) {
      return {
        success: false,
        error: `No policy ID configured for platform: ${platform}`
      };
    }
    
    return await nmkrService.mintBadge({
      projectId: params.projectId,
      title: params.badge.meta?.title || params.badge.id,
      description: params.badge.meta?.description,
      imageUrl: params.badge.meta?.imageUrl,
      policyId,
      recipientAddress: params.recipientAddress,
      metadata: {
        platform,
        verifiedBy: params.badge.meta?.verifiedBy || [platform],
        kind: params.badge.kind
      }
    });
  }

  /**
   * Mint badge directly on ERGO (0 fees)
   */
  public static async mintOnErgo(params: {
    badge: Badge;
    recipientAddress: string;
  }): Promise<{ success: boolean; transactionHash?: string; tokenId?: string; error?: string }> {
    const ergoService = ErgoBadgeMintingService.getInstance();
    const platform = params.badge.meta?.platform || params.badge.kind;
    
    return await ergoService.mintBadge({
      recipientAddress: params.recipientAddress,
      title: params.badge.meta?.title || params.badge.id,
      description: params.badge.meta?.description,
      imageUrl: params.badge.meta?.imageUrl,
      platform,
      metadata: {
        verifiedBy: params.badge.meta?.verifiedBy || [platform],
        kind: params.badge.kind
      }
    });
  }

  // Build a NMKR Studio mint URL with optional prefill metadata (for redirects)
  public static buildNmkrUrl(params: {
    projectId?: string;
    title?: string;
    description?: string;
    image?: string;
    policyIdHint?: string;
    platform?: string; // For platform-specific policy IDs
  }): string {
    const base = 'https://www.nmkr.io/mint';
    const q: Record<string, string> = {};
    
    // Use platform policy ID if provided, otherwise use hint
    let policyId = params.policyIdHint;
    if (params.platform) {
      const platformPolicyId = this.getCardanoPlatformPolicyId(params.platform);
      if (platformPolicyId) {
        policyId = platformPolicyId;
      }
    }
    
    if (params.projectId) q['project'] = params.projectId;
    if (params.title) q['name'] = params.title;
    if (params.description) q['desc'] = params.description;
    if (params.image) q['img'] = params.image;
    if (policyId) q['policy'] = policyId;
    
    const usp = new URLSearchParams(q);
    return `${base}?${usp.toString()}`;
  }

  // Build a SNEKX mint URL (placeholder paramization)
  public static buildSnekxUrl(params: {
    title?: string;
    image?: string;
    platform?: string;
    policyIdHint?: string;
  }): string {
    const base = 'https://snekx.io/mint';
    const q: Record<string, string> = {};
    
    // Use platform policy ID if provided
    let policyId = params.policyIdHint;
    if (params.platform) {
      const platformPolicyId = this.getCardanoPlatformPolicyId(params.platform);
      if (platformPolicyId) {
        policyId = platformPolicyId;
      }
    }
    
    if (params.title) q['name'] = params.title;
    if (params.image) q['img'] = params.image;
    if (policyId) q['policy'] = policyId;
    
    const usp = new URLSearchParams(q);
    return `${base}?${usp.toString()}`;
  }
}


