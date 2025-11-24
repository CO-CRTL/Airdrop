/**
 * Site Ownership Verification Service
 * 
 * Shows Policy ID of creator and certificate to prove ownership when loading a site
 * Optional but recommended - great gateway to on-chain verification
 */

export interface SiteOwnership {
  policyId: string;
  certificateId: string;
  certificateHash: string;
  creatorWallet: string;
  verified: boolean;
  verifiedAt?: string;
  metadata: {
    siteUrl: string;
    siteName: string;
    description?: string;
  };
}

export interface OwnershipVerificationResult {
  success: boolean;
  ownership?: SiteOwnership;
  error?: string;
}

class SiteOwnershipVerificationService {
  private static instance: SiteOwnershipVerificationService;
  private ownerships: Map<string, SiteOwnership> = new Map(); // Key: siteUrl

  private constructor() {}

  public static getInstance(): SiteOwnershipVerificationService {
    if (!SiteOwnershipVerificationService.instance) {
      SiteOwnershipVerificationService.instance = new SiteOwnershipVerificationService();
    }
    return SiteOwnershipVerificationService.instance;
  }

  /**
   * Register site ownership with Policy ID and Certificate
   */
  async registerSiteOwnership(params: {
    siteUrl: string;
    siteName: string;
    policyId: string;
    certificateId: string;
    certificateHash: string;
    creatorWallet: string;
    description?: string;
  }): Promise<OwnershipVerificationResult> {
    try {
      const ownership: SiteOwnership = {
        policyId: params.policyId,
        certificateId: params.certificateId,
        certificateHash: params.certificateHash,
        creatorWallet: params.creatorWallet,
        verified: false,
        metadata: {
          siteUrl: params.siteUrl,
          siteName: params.siteName,
          description: params.description
        }
      };

      // In production, this would:
      // 1. Verify Policy ID exists on-chain
      // 2. Verify Certificate NFT exists and is owned by creatorWallet
      // 3. Link certificate to site URL
      // 4. Store on-chain or IPFS

      this.ownerships.set(params.siteUrl, ownership);

      return {
        success: true,
        ownership
      };
    } catch (error) {
      console.error('Error registering site ownership:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register site ownership'
      };
    }
  }

  /**
   * Verify site ownership
   */
  async verifySiteOwnership(siteUrl: string): Promise<OwnershipVerificationResult> {
    try {
      const ownership = this.ownerships.get(siteUrl);
      
      if (!ownership) {
        return {
          success: false,
          error: 'Site ownership not registered'
        };
      }

      // In production, this would:
      // 1. Query on-chain for Policy ID
      // 2. Verify Certificate NFT exists and matches certificateHash
      // 3. Verify creatorWallet owns the certificate
      // 4. Update verified status

      ownership.verified = true;
      ownership.verifiedAt = new Date().toISOString();

      return {
        success: true,
        ownership
      };
    } catch (error) {
      console.error('Error verifying site ownership:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to verify site ownership'
      };
    }
  }

  /**
   * Get site ownership information
   */
  getSiteOwnership(siteUrl: string): SiteOwnership | undefined {
    return this.ownerships.get(siteUrl);
  }

  /**
   * Check if site has verified ownership
   */
  hasVerifiedOwnership(siteUrl: string): boolean {
    const ownership = this.ownerships.get(siteUrl);
    return ownership?.verified || false;
  }
}

export default SiteOwnershipVerificationService;

