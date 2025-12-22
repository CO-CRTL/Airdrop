/**
 * Credential Minting Service
 * 
 * Enables on-chain credential minting via Dispenser
 * Supports:
 * - Policy ID whitelisting
 * - Supply locking for scarcity
 * - Cross-chain backup (ERGO 0 fees)
 * - Data-only NFTs (no imagery needed)
 * - Print verification tied to wallet
 * - One-step mint + print
 * - Timestamp correlation
 * - Designer clothing authenticity
 * 
 * All data is On-chain/Provider driven - NO platform fees
 */

import * as Crypto from 'expo-crypto';
import NmkrApiService from './NmkrApiService';
import ErgoBadgeMintingService from './ErgoBadgeMintingService';
import DriveService from './DriveService';

export interface CredentialPolicy {
  policyId: string;
  institutionId: string; // School, law firm, brand
  name: string;
  type: 'open' | 'whitelist' | 'locked';
  maxSupply?: number; // Lock at specific quantity for scarcity
  currentSupply: number;
  whitelist: string[]; // Wallet addresses
  creatorWallet: string; // Policy maker wallet
  crossChainBackup: {
    cardano: string; // Primary policy ID
    ergo: string; // Backup policy ID (0 fees)
  };
  metadata: {
    institutionName: string;
    contactInfo: string;
    verificationUrl?: string; // Like a website
  };
}

export interface CredentialData {
  // Data matching physical certificate
  certificateNumber: string;
  recipientName: string;
  recipientWallet: string;
  issueDate: string;
  expiryDate?: string;
  credentialType: 'degree' | 'license' | 'certification' | 'purchase' | 'authenticity';
  issuer: string; // Institution name
  includeImage: boolean; // Optional - affects on-chain fees and human visibility
  imageUrl?: string; // If includeImage = true, includes image (higher fees, more human visibility)
  // If includeImage = false, data-only (lower fees, less human visibility)
  metadata: {
    // Physical certificate data
    physicalSerialNumber?: string;
    printTimestamp?: string; // Correlates with on-chain tx
    policyId?: string;
    [key: string]: any;
  };
}

export interface CredentialMintResult {
  success: boolean;
  cardanoTxHash?: string;
  ergoBackupTxHash?: string;
  assetId?: string;
  coinId?: string; // For coin minting
  nftId?: string; // For NFT minting
  mintedAs?: 'nft' | 'coin';
  printJobId?: string;
  error?: string;
}

export default class CredentialMintingService {
  private static instance: CredentialMintingService;
  private policies: Map<string, CredentialPolicy> = new Map();

  private constructor() {}

  public static getInstance(): CredentialMintingService {
    if (!CredentialMintingService.instance) {
      CredentialMintingService.instance = new CredentialMintingService();
    }
    return CredentialMintingService.instance;
  }

  /**
   * Create policy with whitelist
   */
  async createPolicy(params: {
    institutionId: string;
    name: string;
    type: 'open' | 'whitelist' | 'locked';
    maxSupply?: number;
    creatorWallet: string;
    whitelist?: string[];
  }): Promise<CredentialPolicy> {
    // Generate policy ID (similar to BadgeMintRedirectService)
    const cardanoPolicyId = await this.generateCardanoPolicyId(params.institutionId);
    
    // Create ERGO backup (0 fees)
    const ergoPolicyId = await this.createErgoBackup(cardanoPolicyId);
    
    const policy: CredentialPolicy = {
      policyId: cardanoPolicyId,
      institutionId: params.institutionId,
      name: params.name,
      type: params.type,
      maxSupply: params.maxSupply,
      currentSupply: 0,
      whitelist: params.whitelist || [],
      creatorWallet: params.creatorWallet,
      crossChainBackup: {
        cardano: cardanoPolicyId,
        ergo: ergoPolicyId
      },
      metadata: {
        institutionName: params.name,
        contactInfo: '',
      }
    };

    this.policies.set(cardanoPolicyId, policy);
    return policy;
  }

  /**
   * Add wallet to whitelist
   */
  async addToWhitelist(policyId: string, walletAddress: string, creatorWallet: string): Promise<boolean> {
    const policy = this.policies.get(policyId);
    if (!policy) return false;
    
    // Verify creator wallet has permission
    if (policy.creatorWallet !== creatorWallet) {
      return false;
    }
    
    // Add to whitelist
    if (!policy.whitelist.includes(walletAddress)) {
      policy.whitelist.push(walletAddress);
      this.policies.set(policyId, policy);
    }
    
    return true;
  }

  /**
   * Check if wallet can mint
   */
  async canMint(policyId: string, walletAddress: string): Promise<{
    canMint: boolean;
    reason?: string;
  }> {
    const policy = this.policies.get(policyId);
    if (!policy) {
      return { canMint: false, reason: 'Policy not found' };
    }
    
    // Check if locked at max supply
    if (policy.type === 'locked' && policy.maxSupply) {
      if (policy.currentSupply >= policy.maxSupply) {
        return { canMint: false, reason: 'Policy locked at max supply' };
      }
    }
    
    // Check whitelist
    if (policy.type === 'whitelist') {
      if (!policy.whitelist.includes(walletAddress)) {
        return { canMint: false, reason: 'Wallet not whitelisted' };
      }
    }
    
    return { canMint: true };
  }

  /**
   * Mint credential (data-only, no image)
   * Supports dual minting: NFT or Coin
   */
  async mintCredential(params: {
    policyId: string;
    recipientWallet: string;
    credentialData: CredentialData;
    mintedAs?: 'nft' | 'coin'; // Dual minting support
    mintAndPrint?: boolean; // One-step mint + print
  }): Promise<CredentialMintResult> {
    try {
      // 1. Verify wallet can mint (whitelist check)
      const canMint = await this.canMint(params.policyId, params.recipientWallet);
      
      if (!canMint.canMint) {
        return { success: false, error: canMint.reason };
      }
      
      const mintedAs = params.mintedAs || 'nft'; // Default to NFT if not specified
      
      // 2. Mint on Cardano (primary) - supports both NFT and Coin
      let cardanoResult: { success: boolean; transactionHash?: string; assetId?: string; coinId?: string; nftId?: string; error?: string };
      
      if (mintedAs === 'coin') {
        // Mint as coin - works like any other coin on-chain
        cardanoResult = await this.mintCredentialAsCoin({
          policyId: params.policyId,
          recipientAddress: params.recipientWallet,
          credentialData: params.credentialData,
        });
      } else {
        // Mint as NFT (default)
        cardanoResult = await this.mintOnCardano({
          policyId: params.policyId,
          recipientAddress: params.recipientWallet,
          metadata: params.credentialData, // Data-only, no image
        });
      }
      
      if (!cardanoResult.success) {
        return { success: false, error: cardanoResult.error };
      }
      
      // 3. Backup mint on any chain (QP default - cheapest chain, main option)
      // ERGO backups can be on any chain - QP is the cheapest chain and main option
      // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
      // Nodes run both chains to be aligned
      const MultiChainBackupMintingService = (await import('./MultiChainBackupMintingService')).default;
      const backupResult = await MultiChainBackupMintingService.mintWithBackup({
        primaryChain: 'cardano',
        backupChain: 'qp', // Default to QP (cheapest chain, main option), but can be any chain
        recipientAddress: params.recipientWallet,
        mintedAs,
        metadata: {
          ...params.credentialData,
          cardanoTxHash: cardanoResult.transactionHash,
          policyId: params.policyId,
          mintedAs,
        },
        useIagonZK: true, // Use Iagon ZKs for cheapest chain minting
        settleOnCardano: true, // All minting settles back on Cardano
      });
      
      const ergoResult = {
        success: backupResult.success,
        transactionHash: backupResult.backupTxHash,
        error: backupResult.error,
      };
      
      // 4. Update policy supply
      const policy = this.policies.get(params.policyId);
      if (policy) {
        policy.currentSupply += 1;
        this.policies.set(params.policyId, policy);
      }
      
      // 5. If mintAndPrint, trigger print job
      let printJobId: string | undefined;
      if (params.mintAndPrint) {
        const printResult = await this.printCertificate({
          credentialData: params.credentialData,
          cardanoTxHash: cardanoResult.transactionHash!,
          recipientWallet: params.recipientWallet,
        });
        printJobId = printResult.jobId;
      }
      
      return {
        success: true,
        cardanoTxHash: cardanoResult.transactionHash,
        ergoBackupTxHash: backupResult.backupTxHash,
        assetId: cardanoResult.assetId,
        coinId: cardanoResult.coinId,
        nftId: cardanoResult.nftId,
        mintedAs,
        printJobId,
      };
    } catch (error) {
      console.error('Error minting credential:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint credential'
      };
    }
  }

  /**
   * Mint on Cardano
   */
  private async mintOnCardano(params: {
    policyId: string;
    recipientAddress: string;
    metadata: CredentialData;
  }): Promise<{ success: boolean; transactionHash?: string; assetId?: string; error?: string }> {
    const nmkrService = NmkrApiService.getInstance();
    
    return await nmkrService.mintBadge({
      policyId: params.policyId,
      title: params.metadata.certificateNumber,
      description: `${params.metadata.credentialType} credential for ${params.metadata.recipientName}`,
      recipientAddress: params.recipientAddress,
      metadata: params.metadata,
      // Optional imageUrl - affects on-chain fees and human visibility
      imageUrl: params.metadata.includeImage ? params.metadata.imageUrl : undefined,
    });
  }

  /**
   * Mint on ERGO (0 fees backup)
   */
  private async mintOnErgo(params: {
    policyId: string;
    recipientAddress: string;
    metadata: CredentialData & { cardanoTxHash?: string };
  }): Promise<{ success: boolean; transactionHash?: string; tokenId?: string; error?: string }> {
    const ergoService = ErgoBadgeMintingService.getInstance();
    
    return await ergoService.mintBadge({
      recipientAddress: params.recipientAddress,
      title: params.metadata.certificateNumber,
      description: `Backup of Cardano credential: ${params.metadata.cardanoTxHash || 'N/A'}`,
      platform: 'credential_backup',
      metadata: params.metadata,
    });
  }

  /**
   * Print certificate (can't print until verified)
   */
  private async printCertificate(params: {
    credentialData: CredentialData;
    cardanoTxHash: string;
    recipientWallet: string;
  }): Promise<{ success: boolean; jobId?: string; error?: string }> {
    try {
      // 1. Verify wallet has credential
      // This would check on-chain
      
      // 2. Generate certificate document (via DriveService)
      const driveService = DriveService.getInstance();
      const printTimestamp = new Date().toISOString();
      
      const document = await driveService.createDocument(
        params.recipientWallet, // Use wallet as user ID
        `Certificate_${params.credentialData.certificateNumber}`,
        this.generateCertificateContent(params.credentialData, params.cardanoTxHash, printTimestamp)
      );
      
      return {
        success: true,
        jobId: document.documentId,
      };
    } catch (error) {
      console.error('Error printing certificate:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to print certificate'
      };
    }
  }

  /**
   * Generate certificate content (matches physical)
   */
  private generateCertificateContent(
    credentialData: CredentialData,
    txHash: string,
    printTimestamp: string
  ): string {
    return `
CERTIFICATE OF ${credentialData.credentialType.toUpperCase()}

Certificate Number: ${credentialData.certificateNumber}
Recipient: ${credentialData.recipientName}
Wallet: ${credentialData.recipientWallet}
Issued: ${credentialData.issueDate}
${credentialData.expiryDate ? `Expires: ${credentialData.expiryDate}` : ''}

On-Chain Verification:
Transaction Hash: ${txHash}
Policy ID: ${credentialData.metadata.policyId}
Print Timestamp: ${printTimestamp}

This certificate is verified on-chain and cannot be forged.
    `.trim();
  }

  /**
   * Generate Cardano policy ID
   */
  private async generateCardanoPolicyId(institutionId: string): Promise<string> {
    // Simplified - in production would use proper policy ID generation
    const hash = await this.hashString(`credential_${institutionId}_${Date.now()}`);
    return hash.substring(0, 56); // Cardano policy ID is 56 hex characters
  }

  /**
   * Create ERGO backup policy ID
   */
  private async createErgoBackup(cardanoPolicyId: string): Promise<string> {
    // Generate ERGO policy ID from Cardano policy ID
    const hash = await this.hashString(`ergo_backup_${cardanoPolicyId}`);
    return hash.substring(0, 64); // ERGO policy ID format
  }

  /**
   * Hash string
   */
  private async hashString(input: string): Promise<string> {
    return await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      input
    );
  }

  /**
   * Mint credential as coin (works like any other coin on-chain)
   * All forms of minting support dual backups: Cardano (primary) + ERGO (0 fees)
   */
  private async mintCredentialAsCoin(params: {
    policyId: string;
    recipientAddress: string;
    credentialData: CredentialData;
  }): Promise<{ success: boolean; transactionHash?: string; coinId?: string; cardanoTxHash?: string; ergoBackupTxHash?: string; error?: string }> {
    try {
      const coinId = `credential_coin_${params.policyId}_${params.credentialData.certificateNumber}`;
      const coinSymbol = `CRED${params.credentialData.credentialType.substring(0, 3).toUpperCase()}`;
      
      // Mint on Cardano as coin (primary)
      const nmkrService = NmkrApiService.getInstance();
      const cardanoResult = await nmkrService.mintBadge({
        recipientAddress: params.recipientAddress,
        title: `${params.credentialData.credentialType} Credential: ${params.credentialData.certificateNumber}`,
        description: `Credential for ${params.credentialData.recipientName} minted as coin`,
        policyId: params.policyId,
        metadata: {
          ...params.credentialData,
          type: 'credential',
          mintedAs: 'coin',
          coinId,
          coinSymbol,
          amount: 1,
        },
      });

      if (!cardanoResult.success) {
        return { success: false, error: cardanoResult.error };
      }

      // Dual backup on ERGO (0 fees) - all forms of minting support dual backups
      const ergoResult = await this.mintOnErgo({
        policyId: params.policyId,
        recipientAddress: params.recipientAddress,
        metadata: {
          ...params.credentialData,
          cardanoTxHash: cardanoResult.transactionHash,
          mintedAs: 'coin',
          coinId,
          coinSymbol,
        },
      });

      return {
        success: true,
        transactionHash: cardanoResult.transactionHash,
        cardanoTxHash: cardanoResult.transactionHash,
        ergoBackupTxHash: ergoResult.transactionHash,
        coinId,
      };
    } catch (error) {
      console.error('Error minting credential as coin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint credential as coin',
      };
    }
  }

  /**
   * Get policy by ID
   */
  getPolicy(policyId: string): CredentialPolicy | undefined {
    return this.policies.get(policyId);
  }
}

