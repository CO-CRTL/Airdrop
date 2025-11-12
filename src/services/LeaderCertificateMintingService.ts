/**
 * Leader Certificate Minting Service
 * 
 * Mints Soulbound Leader certificates
 * Can be minted by anyone
 * Encouraged everyone becomes a Leader
 * Certificates don't expire - it's their job to always have a say
 * Everyone loves to say how they think things should
 * Manage where contributions go on local scale
 */

import CertificateNFTService from './CertificateNFTService';
import WalletOptInVotingService from './WalletOptInVotingService';

export interface LeaderCertificateMintParams {
  walletAddress: string;
  adaName?: string; // Optional ADA name (default: "Leader")
  metadata?: {
    description?: string;
    localScale?: string; // Local scale management
  };
}

export interface LeaderCertificateMintResult {
  success: boolean;
  certificateId?: string;
  nftId?: string;
  transactionHash?: string;
  error?: string;
}

export default class LeaderCertificateMintingService {
  private static instance: LeaderCertificateMintingService;
  private certificateService: CertificateNFTService;
  private votingService: WalletOptInVotingService;

  private constructor() {
    this.certificateService = CertificateNFTService.getInstance();
    this.votingService = WalletOptInVotingService.getInstance();
  }

  public static getInstance(): LeaderCertificateMintingService {
    if (!LeaderCertificateMintingService.instance) {
      LeaderCertificateMintingService.instance = new LeaderCertificateMintingService();
    }
    return LeaderCertificateMintingService.instance;
  }

  /**
   * Mint Leader certificate (anyone can mint)
   * Soulbound, never expires
   */
  async mintLeaderCertificate(
    params: LeaderCertificateMintParams
  ): Promise<LeaderCertificateMintResult> {
    try {
      // Anyone can become a Leader
      // Encouraged everyone becomes a Leader
      // To ensure 50% vote and never seen before decentralization

      const adaName = params.adaName || 'Leader';
      const description = params.metadata?.description || 
        `Soulbound Leader certificate. Everyone can be a leader. It is your job to always have a say. ` +
        `Everyone loves to say how they think things should. ` +
        `Manage where contributions go on local scale.`;

      // Generate transaction hash
      const transactionHash = `leader_mint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Mint soulbound certificate NFT
      const certificate = await this.certificateService.createCertificateNFT({
        certificateData: {
          certificateNumber: `LEADER-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          recipientName: adaName,
          recipientWallet: params.walletAddress,
          issueDate: new Date().toISOString(),
          expiryDate: undefined, // Certificates don't expire
          credentialType: 'certification',
          issuer: 'CO Platform',
        },
        policyId: 'leader_policy', // Leader certificate policy
        binding: 'soul_bound',
        expiresAt: undefined, // Never expires
        soulBound: true, // Always soulbound
        canUnFrack: false, // Cannot be unfracked
        transactionHash,
      });

      // Register with voting service
      const votingResult = await this.votingService.mintLeaderCertificate(
        params.walletAddress,
        transactionHash
      );

      if (!votingResult.success) {
        return {
          success: false,
          error: votingResult.error || 'Failed to register leader',
        };
      }

      return {
        success: true,
        certificateId: votingResult.certificate?.certificateId,
        nftId: certificate.nftId,
        transactionHash: certificate.transactionHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint leader certificate',
      };
    }
  }

  /**
   * Check if wallet has leader certificate
   */
  async hasLeaderCertificate(walletAddress: string): Promise<boolean> {
    const certificate = this.votingService.getLeaderCertificateByWallet(walletAddress);
    return certificate !== undefined;
  }

  /**
   * Get leader certificate for wallet
   */
  async getLeaderCertificate(walletAddress: string) {
    return this.votingService.getLeaderCertificateByWallet(walletAddress);
  }
}

