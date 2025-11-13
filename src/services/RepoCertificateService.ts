/**
 * Repo Certificate Service
 * 
 * Certificates allow binding terms to repos:
 * - Bearer of certificate can sign off on pushes
 * - Sharing permissions
 * - Who can/cannot remove/delete
 * - Terms tied to a repo
 * 
 * People can list repos for sale as NFTs, Barter
 * Can showcase app and have people buy instantly through NFT (or trigger auction)
 * This can be done with anything on the platform
 */

import { client } from '../aws-config';
import CertificateNFTService, { CertificateNFT } from './CertificateNFTService';
import RepoSyncService, { ConnectedRepo } from './RepoSyncService';

export interface RepoCertificateTerms {
  // Push permissions
  canSignOffOnPushes: boolean; // Bearer can sign off on pushes
  requireCertificateForPush: boolean; // Must have certificate to push
  
  // Sharing permissions
  canShare: boolean;
  canFork: boolean;
  canClone: boolean;
  
  // Delete/Remove permissions
  canDelete: boolean;
  canRemove: boolean;
  whoCanDelete: 'owner' | 'certificate_bearer' | 'both' | 'neither';
  whoCanRemove: 'owner' | 'certificate_bearer' | 'both' | 'neither';
  
  // Additional terms
  terms: string; // Custom terms text
  expiryDate?: string;
  transferable: boolean; // Certificate can be transferred
  revocable: boolean; // Owner can revoke certificate
}

export interface RepoCertificate {
  certificateId: string;
  repoId: string;
  repoFullName: string;
  ownerWallet: string;
  bearerWallet?: string; // Current bearer (if transferred)
  originalBearer: string; // Original recipient
  certificateNFT: CertificateNFT; // The NFT certificate
  terms: RepoCertificateTerms;
  createdAt: string;
  activatedAt?: string;
  revokedAt?: string;
  isActive: boolean;
  transactionHash: string;
}

export interface RepoListing {
  listingId: string;
  repoId: string;
  repoFullName: string;
  ownerWallet: string;
  listingType: 'nft_sale' | 'barter' | 'auction' | 'instant_buy';
  price?: {
    ada?: number;
    erg?: number;
    usd?: number;
  };
  certificateIncluded: boolean; // Certificate comes with repo
  terms: RepoCertificateTerms;
  status: 'active' | 'sold' | 'cancelled' | 'expired';
  createdAt: string;
  soldAt?: string;
  buyerWallet?: string;
  nftId?: string; // If sold as NFT
  barterId?: string; // If listed for barter
  auctionId?: string; // If in auction
}

class RepoCertificateService {
  private static instance: RepoCertificateService;
  private certificates: Map<string, RepoCertificate> = new Map();
  private listings: Map<string, RepoListing> = new Map();
  private certificateService: CertificateNFTService;
  private repoSyncService: RepoSyncService;

  private constructor() {
    this.certificateService = CertificateNFTService.getInstance();
    this.repoSyncService = RepoSyncService.getInstance();
  }

  public static getInstance(): RepoCertificateService {
    if (!RepoCertificateService.instance) {
      RepoCertificateService.instance = new RepoCertificateService();
    }
    return RepoCertificateService.instance;
  }

  /**
   * Create certificate for repo with binding terms
   */
  async createRepoCertificate(params: {
    repoId: string;
    repoFullName: string;
    ownerWallet: string;
    bearerWallet: string;
    terms: RepoCertificateTerms;
    transactionHash: string;
  }): Promise<{ success: boolean; certificate?: RepoCertificate; error?: string }> {
    try {
      // Create certificate NFT
      const certificateNFT = await this.certificateService.createCertificateNFT({
        certificateData: {
          certificateNumber: `REPO_${params.repoId}_${Date.now()}`,
          recipientName: params.bearerWallet,
          recipientWallet: params.bearerWallet,
          issueDate: new Date().toISOString(),
          expiryDate: params.terms.expiryDate,
          credentialType: 'purchase',
          issuer: params.ownerWallet,
        },
        policyId: `repo_cert_${params.repoId}`,
        binding: params.terms.transferable ? 'standard' : 'soul_bound',
        expiresAt: params.terms.expiryDate ? new Date(params.terms.expiryDate) : undefined,
        soulBound: !params.terms.transferable,
        canUnFrack: false,
        transactionHash: params.transactionHash,
      });

      const certificateId = `repo_cert_${params.repoId}_${Date.now()}`;
      const certificate: RepoCertificate = {
        certificateId,
        repoId: params.repoId,
        repoFullName: params.repoFullName,
        ownerWallet: params.ownerWallet,
        bearerWallet: params.bearerWallet,
        originalBearer: params.bearerWallet,
        certificateNFT,
        terms: params.terms,
        createdAt: new Date().toISOString(),
        isActive: true,
        transactionHash: params.transactionHash,
      };

      this.certificates.set(certificateId, certificate);

      // Store in database
      try {
        await client.models.RepoCertificate.create(certificate as any);
      } catch (error) {
        console.warn('RepoCertificate model not found, using fallback storage');
        await this.saveCertificateFallback(certificate);
      }

      return { success: true, certificate };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create repo certificate',
      };
    }
  }

  /**
   * Check if wallet can perform action on repo
   */
  async canPerformAction(
    repoId: string,
    walletAddress: string,
    action: 'push' | 'delete' | 'remove' | 'share' | 'fork' | 'clone'
  ): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const repo = await this.repoSyncService.getConnectedRepos(walletAddress);
      const targetRepo = repo.find(r => r.id === repoId);
      
      if (!targetRepo) {
        return { allowed: false, reason: 'Repo not found' };
      }

      // Check if user is owner
      const isOwner = targetRepo.userId === walletAddress;

      // Find certificate for this repo
      const certificate = Array.from(this.certificates.values()).find(
        c => c.repoId === repoId && c.isActive && !c.revokedAt
      );

      if (!certificate) {
        // No certificate - owner has full control
        return { allowed: isOwner, reason: isOwner ? undefined : 'No certificate and not owner' };
      }

      const isBearer = certificate.bearerWallet === walletAddress || certificate.originalBearer === walletAddress;

      // Check action-specific permissions
      switch (action) {
        case 'push':
          if (certificate.terms.requireCertificateForPush) {
            return {
              allowed: certificate.terms.canSignOffOnPushes && isBearer,
              reason: isBearer ? undefined : 'Certificate required for push',
            };
          }
          return { allowed: isOwner || (isBearer && certificate.terms.canSignOffOnPushes) };

        case 'delete':
          if (certificate.terms.whoCanDelete === 'neither') {
            return { allowed: false, reason: 'Delete not allowed by certificate terms' };
          }
          if (certificate.terms.whoCanDelete === 'owner') {
            return { allowed: isOwner };
          }
          if (certificate.terms.whoCanDelete === 'certificate_bearer') {
            return { allowed: isBearer && certificate.terms.canDelete };
          }
          return { allowed: (isOwner || isBearer) && certificate.terms.canDelete };

        case 'remove':
          if (certificate.terms.whoCanRemove === 'neither') {
            return { allowed: false, reason: 'Remove not allowed by certificate terms' };
          }
          if (certificate.terms.whoCanRemove === 'owner') {
            return { allowed: isOwner };
          }
          if (certificate.terms.whoCanRemove === 'certificate_bearer') {
            return { allowed: isBearer && certificate.terms.canRemove };
          }
          return { allowed: (isOwner || isBearer) && certificate.terms.canRemove };

        case 'share':
          return { allowed: certificate.terms.canShare };

        case 'fork':
          return { allowed: certificate.terms.canFork };

        case 'clone':
          return { allowed: certificate.terms.canClone };

        default:
          return { allowed: false, reason: 'Unknown action' };
      }
    } catch (error) {
      return { allowed: false, reason: error instanceof Error ? error.message : 'Permission check failed' };
    }
  }

  /**
   * List repo for sale as NFT
   */
  async listRepoForSale(params: {
    repoId: string;
    repoFullName: string;
    ownerWallet: string;
    price: { ada?: number; erg?: number; usd?: number };
    certificateIncluded: boolean;
    terms: RepoCertificateTerms;
    listingType: 'nft_sale' | 'instant_buy';
  }): Promise<{ success: boolean; listingId?: string; nftId?: string; error?: string }> {
    try {
      const listingId = `repo_listing_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create NFT for repo if instant buy
      let nftId: string | undefined;
      if (params.listingType === 'instant_buy' || params.listingType === 'nft_sale') {
        // Create repo NFT
        nftId = await this.createRepoNFT(params.repoId, params.ownerWallet);
      }

      const listing: RepoListing = {
        listingId,
        repoId: params.repoId,
        repoFullName: params.repoFullName,
        ownerWallet: params.ownerWallet,
        listingType: params.listingType,
        price: params.price,
        certificateIncluded: params.certificateIncluded,
        terms: params.terms,
        status: 'active',
        createdAt: new Date().toISOString(),
        nftId,
      };

      this.listings.set(listingId, listing);

      // Store in database
      try {
        await client.models.RepoListing.create(listing as any);
      } catch (error) {
        await this.saveListingFallback(listing);
      }

      return { success: true, listingId, nftId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list repo',
      };
    }
  }

  /**
   * List repo for barter
   */
  async listRepoForBarter(params: {
    repoId: string;
    repoFullName: string;
    ownerWallet: string;
    wants: Array<{ type: string; description: string; value?: number }>;
    certificateIncluded: boolean;
    terms: RepoCertificateTerms;
  }): Promise<{ success: boolean; listingId?: string; barterId?: string; error?: string }> {
    try {
      const listingId = `repo_barter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create barter listing (integrate with BarterService)
      const BarterService = (await import('./BarterService')).default;
      const barterService = BarterService.getInstance();
      
      const barterResult = await barterService.createBarter({
        creatorWallet: params.ownerWallet,
        creatorName: params.ownerWallet,
        items: [{
          type: 'asset',
          name: params.repoFullName,
          description: `Repository: ${params.repoFullName}`,
          value: 0, // Value determined by barter
          data: { repoId: params.repoId, type: 'repository' },
        }],
        wants: params.wants,
        chain: 'ada',
      });

      const listing: RepoListing = {
        listingId,
        repoId: params.repoId,
        repoFullName: params.repoFullName,
        ownerWallet: params.ownerWallet,
        listingType: 'barter',
        certificateIncluded: params.certificateIncluded,
        terms: params.terms,
        status: 'active',
        createdAt: new Date().toISOString(),
        barterId: barterResult.barterId,
      };

      this.listings.set(listingId, listing);

      return { success: true, listingId, barterId: barterResult.barterId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list repo for barter',
      };
    }
  }

  /**
   * List repo for auction
   */
  async listRepoForAuction(params: {
    repoId: string;
    repoFullName: string;
    ownerWallet: string;
    startingBid: { ada?: number; erg?: number; usd?: number };
    duration: number; // Days
    certificateIncluded: boolean;
    terms: RepoCertificateTerms;
  }): Promise<{ success: boolean; listingId?: string; auctionId?: string; error?: string }> {
    try {
      const listingId = `repo_auction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create auction (integrate with BazaarAuctionService)
      const BazaarAuctionService = (await import('./BazaarAuctionService')).default;
      const auctionService = BazaarAuctionService.getInstance();
      
      const auctionResult = await auctionService.createAuction({
        creatorWallet: params.ownerWallet,
        item: {
          type: 'asset',
          name: params.repoFullName,
          description: `Repository: ${params.repoFullName}`,
          data: { repoId: params.repoId, type: 'repository' },
        },
        startingBid: params.startingBid.ada || params.startingBid.erg || 0,
        currency: params.startingBid.ada ? 'ada' : 'erg',
        duration: params.duration,
        chain: params.startingBid.ada ? 'ada' : 'erg',
      });

      const listing: RepoListing = {
        listingId,
        repoId: params.repoId,
        repoFullName: params.repoFullName,
        ownerWallet: params.ownerWallet,
        listingType: 'auction',
        price: params.startingBid,
        certificateIncluded: params.certificateIncluded,
        terms: params.terms,
        status: 'active',
        createdAt: new Date().toISOString(),
        auctionId: auctionResult.auctionId,
      };

      this.listings.set(listingId, listing);

      return { success: true, listingId, auctionId: auctionResult.auctionId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list repo for auction',
      };
    }
  }

  /**
   * Buy repo instantly (through NFT)
   */
  async buyRepoInstantly(
    listingId: string,
    buyerWallet: string,
    payment: { ada?: number; erg?: number; usd?: number }
  ): Promise<{ success: boolean; certificate?: RepoCertificate; error?: string }> {
    try {
      const listing = this.listings.get(listingId);
      if (!listing || listing.status !== 'active') {
        return { success: false, error: 'Listing not found or not active' };
      }

      if (listing.listingType !== 'instant_buy' && listing.listingType !== 'nft_sale') {
        return { success: false, error: 'Listing is not available for instant buy' };
      }

      // Verify payment
      if (listing.price) {
        if (listing.price.ada && (!payment.ada || payment.ada < listing.price.ada)) {
          return { success: false, error: 'Insufficient payment' };
        }
        if (listing.price.erg && (!payment.erg || payment.erg < listing.price.erg)) {
          return { success: false, error: 'Insufficient payment' };
        }
      }

      // Transfer repo ownership (or create certificate)
      if (listing.certificateIncluded) {
        // Create certificate for buyer
        const certificateResult = await this.createRepoCertificate({
          repoId: listing.repoId,
          repoFullName: listing.repoFullName,
          ownerWallet: listing.ownerWallet,
          bearerWallet: buyerWallet,
          terms: listing.terms,
          transactionHash: `buy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        });

        if (!certificateResult.success) {
          return { success: false, error: certificateResult.error };
        }

        // Update listing
        listing.status = 'sold';
        listing.soldAt = new Date().toISOString();
        listing.buyerWallet = buyerWallet;
        this.listings.set(listingId, listing);

        return { success: true, certificate: certificateResult.certificate };
      } else {
        // Transfer full ownership (would need repo transfer logic)
        listing.status = 'sold';
        listing.soldAt = new Date().toISOString();
        listing.buyerWallet = buyerWallet;
        this.listings.set(listingId, listing);

        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to buy repo',
      };
    }
  }

  /**
   * Create NFT for repo
   */
  private async createRepoNFT(repoId: string, ownerWallet: string): Promise<string> {
    // This would create an NFT representing the repo
    // Integration with NFT minting service
    return `repo_nft_${repoId}_${Date.now()}`;
  }

  /**
   * Get certificate for repo
   */
  async getRepoCertificate(repoId: string): Promise<RepoCertificate | null> {
    const certificate = Array.from(this.certificates.values()).find(
      c => c.repoId === repoId && c.isActive && !c.revokedAt
    );
    return certificate || null;
  }

  /**
   * Get all listings for repos
   */
  async getRepoListings(filters?: {
    listingType?: 'nft_sale' | 'barter' | 'auction' | 'instant_buy';
    status?: 'active' | 'sold' | 'cancelled';
  }): Promise<RepoListing[]> {
    let listings = Array.from(this.listings.values());

    if (filters) {
      if (filters.listingType) {
        listings = listings.filter(l => l.listingType === filters.listingType);
      }
      if (filters.status) {
        listings = listings.filter(l => l.status === filters.status);
      }
    }

    return listings;
  }

  /**
   * Fallback storage
   */
  private async saveCertificateFallback(certificate: RepoCertificate): Promise<void> {
    try {
      const key = `repo_certificates_${certificate.repoId}`;
      const existing = localStorage.getItem(key);
      const certificates = existing ? JSON.parse(existing) : [];
      certificates.push(certificate);
      localStorage.setItem(key, JSON.stringify(certificates));
    } catch (error) {
      console.error('Error saving certificate fallback:', error);
    }
  }

  private async saveListingFallback(listing: RepoListing): Promise<void> {
    try {
      const key = 'repo_listings';
      const existing = localStorage.getItem(key);
      const listings = existing ? JSON.parse(existing) : [];
      listings.push(listing);
      localStorage.setItem(key, JSON.stringify(listings));
    } catch (error) {
      console.error('Error saving listing fallback:', error);
    }
  }
}

export default RepoCertificateService.getInstance();

