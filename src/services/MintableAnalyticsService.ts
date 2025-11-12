/**
 * Mintable Analytics Service
 * Users can mint analytics data from all screens for the "I" section
 * (Information, Compliance, Regulation, Trademark)
 * 
 * Two-tier engagement:
 * - Regular likes (cheap)
 * - Minted data (shows they "really liked the content more than liking")
 * 
 * ZK proofs enable cost-efficient minting
 */

import ZKProofService, { ZKProofResult } from './ZKProofService';
import PlutsTxBuilder from './PlutsTxBuilder';

export interface MintableAnalyticsData {
  id: string;
  userId: string;
  walletAddress: string;
  screen: string; // Screen name (e.g., 'Feed', 'Coin', 'Shop', etc.)
  dataType: 'analytics' | 'screen_state' | 'interaction' | 'compliance' | 'regulation' | 'trademark';
  data: any; // Analytics data, screen state, etc.
  targetId?: string; // Optional: target content/item ID
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
  // Shows they "really liked the content more than liking"
  engagementLevel: 'minted'; // Higher than regular like
}

export interface ISectionMint {
  id: string;
  userId: string;
  walletAddress: string;
  section: 'information' | 'compliance' | 'regulation' | 'trademark';
  data: any;
  chain: 'ada' | 'erg';
  txHash: string;
  zkProof: ZKProofResult;
  timestamp: string;
}

class MintableAnalyticsService {
  private static instance: MintableAnalyticsService;
  private mintedData: Map<string, MintableAnalyticsData[]> = new Map(); // userId -> minted data
  private iSectionMints: Map<string, ISectionMint[]> = new Map(); // userId -> I section mints
  private zkProofService: ZKProofService;
  private txBuilder: PlutsTxBuilder;

  private constructor() {
    this.zkProofService = ZKProofService.getInstance();
    this.txBuilder = PlutsTxBuilder.getInstance();
  }

  public static getInstance(): MintableAnalyticsService {
    if (!MintableAnalyticsService.instance) {
      MintableAnalyticsService.instance = new MintableAnalyticsService();
    }
    return MintableAnalyticsService.instance;
  }

  /**
   * Mint analytics data from any screen
   * Shows they "really liked the content more than liking"
   */
  async mintAnalyticsData(params: {
    userId: string;
    walletAddress: string;
    screen: string;
    dataType: MintableAnalyticsData['dataType'];
    data: any;
    targetId?: string;
    chain?: 'ada' | 'erg';
  }): Promise<{ success: boolean; minted?: MintableAnalyticsData; txHash?: string; error?: string }> {
    try {
      const chain = params.chain || 'ada';
      const mintId = `mint_analytics_${params.screen}_${params.userId}_${Date.now()}`;
      
      // Generate ZK proof for minted analytics
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'mint_analytics',
        operationId: mintId,
        data: {
          userId: params.userId,
          screen: params.screen,
          dataType: params.dataType,
          dataSize: JSON.stringify(params.data).length,
          targetId: params.targetId,
        },
        chainsIncluded: [chain],
        enablePrivacy: true,
        enableBatching: true,
      });

      // Submit on-chain transaction (mint as NFT or metadata)
      const txHash = await this.submitMintAnalytics({
        mintId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        screen: params.screen,
        dataType: params.dataType,
        data: params.data,
        targetId: params.targetId,
        chain,
        zkProof,
      });

      const minted: MintableAnalyticsData = {
        id: mintId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        screen: params.screen,
        dataType: params.dataType,
        data: params.data,
        targetId: params.targetId,
        chain,
        txHash,
        zkProof,
        timestamp: new Date().toISOString(),
        engagementLevel: 'minted',
      };

      // Store minted data
      const existing = this.mintedData.get(params.userId) || [];
      existing.push(minted);
      this.mintedData.set(params.userId, existing);

      return { success: true, minted, txHash };
    } catch (error) {
      console.error('Error minting analytics data:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to mint analytics data' };
    }
  }

  /**
   * Mint data for "I" section (Information, Compliance, Regulation, Trademark)
   */
  async mintISectionData(params: {
    userId: string;
    walletAddress: string;
    section: 'information' | 'compliance' | 'regulation' | 'trademark';
    data: any;
    chain?: 'ada' | 'erg';
  }): Promise<{ success: boolean; mint?: ISectionMint; txHash?: string; error?: string }> {
    try {
      const chain = params.chain || 'ada';
      const mintId = `mint_i_${params.section}_${params.userId}_${Date.now()}`;
      
      // Generate ZK proof for I section mint
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'mint_i_section',
        operationId: mintId,
        data: {
          userId: params.userId,
          section: params.section,
          dataSize: JSON.stringify(params.data).length,
        },
        chainsIncluded: [chain],
        enablePrivacy: true,
        enableBatching: true,
      });

      // Submit on-chain transaction
      const txHash = await this.submitMintISection({
        mintId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        section: params.section,
        data: params.data,
        chain,
        zkProof,
      });

      const mint: ISectionMint = {
        id: mintId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        section: params.section,
        data: params.data,
        chain,
        txHash,
        zkProof,
        timestamp: new Date().toISOString(),
      };

      // Store I section mint
      const existing = this.iSectionMints.get(params.userId) || [];
      existing.push(mint);
      this.iSectionMints.set(params.userId, existing);

      return { success: true, mint, txHash };
    } catch (error) {
      console.error('Error minting I section data:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to mint I section data' };
    }
  }

  /**
   * Submit mint analytics on-chain
   */
  private async submitMintAnalytics(params: {
    mintId: string;
    userId: string;
    walletAddress: string;
    screen: string;
    dataType: string;
    data: any;
    targetId?: string;
    chain: 'ada' | 'erg';
    zkProof: ZKProofResult;
  }): Promise<string> {
    const metadata = {
      type: 'mint_analytics',
      mintId: params.mintId,
      userId: params.userId,
      screen: params.screen,
      dataType: params.dataType,
      data: params.data,
      targetId: params.targetId,
      zkProofId: params.zkProof.proofId,
      timestamp: new Date().toISOString(),
    };

    // Build transaction with metadata (mint as NFT or metadata)
    const txCbor = await this.txBuilder.buildCardanoTx({
      chain: params.chain,
      fromAddress: params.walletAddress,
      recipients: [{ address: params.walletAddress, amount: 0 }], // Self-send with metadata
      metadata,
    });

    // In production, submit via CIP-30 or deep link
    return `mint_analytics_tx_${params.mintId}_${Date.now()}`;
  }

  /**
   * Submit mint I section on-chain
   */
  private async submitMintISection(params: {
    mintId: string;
    userId: string;
    walletAddress: string;
    section: string;
    data: any;
    chain: 'ada' | 'erg';
    zkProof: ZKProofResult;
  }): Promise<string> {
    const metadata = {
      type: 'mint_i_section',
      mintId: params.mintId,
      userId: params.userId,
      section: params.section,
      data: params.data,
      zkProofId: params.zkProof.proofId,
      timestamp: new Date().toISOString(),
    };

    // Build transaction with metadata
    const txCbor = await this.txBuilder.buildCardanoTx({
      chain: params.chain,
      fromAddress: params.walletAddress,
      recipients: [{ address: params.walletAddress, amount: 0 }], // Self-send with metadata
      metadata,
    });

    // In production, submit via CIP-30 or deep link
    return `mint_i_section_tx_${params.mintId}_${Date.now()}`;
  }

  /**
   * Get minted analytics data for a user
   */
  getMintedAnalytics(userId: string): MintableAnalyticsData[] {
    return this.mintedData.get(userId) || [];
  }

  /**
   * Get I section mints for a user
   */
  getISectionMints(userId: string): ISectionMint[] {
    return this.iSectionMints.get(userId) || [];
  }

  /**
   * Get minted analytics for a target (shows engagement)
   */
  getMintedAnalyticsForTarget(targetId: string): MintableAnalyticsData[] {
    const allMints: MintableAnalyticsData[] = [];
    this.mintedData.forEach(mints => {
      mints.forEach(mint => {
        if (mint.targetId === targetId) {
          allMints.push(mint);
        }
      });
    });
    return allMints;
  }
}

export default MintableAnalyticsService;

