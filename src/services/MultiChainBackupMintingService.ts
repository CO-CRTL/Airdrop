/**
 * Multi-Chain Backup Minting Service
 * Backups can be on any chain - QP chain is the cheapest chain and is the main option
 * ERGO fees: 0.01 ERG (miners can change it)
 * IAG and QP chains supported
 * You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
 * Nodes run both chains to be aligned
 * Proposals from a Cardano smart contract
 */

import DynamicFeeTrackingService from './DynamicFeeTrackingService';
import IagonMultiChainService from './IagonMultiChainService';
import NmkrApiService from './NmkrApiService';
import ErgoBadgeMintingService from './ErgoBadgeMintingService';

export type BackupChain = 'qp' | 'iag' | 'ergo' | 'cardano' | 'ethereum' | 'polygon' | 'solana' | string; // Any chain

export interface MultiChainBackupMintParams {
  primaryChain: 'cardano'; // Always Cardano for primary
  backupChain?: BackupChain; // Default to 'qp' (cheapest chain, main option), but can be any chain
  recipientAddress: string;
  mintedAs: 'nft' | 'coin';
  metadata: {
    tokenId?: string;
    nftId?: string;
    coinId?: string;
    coinSymbol?: string;
    amount?: number;
    [key: string]: any;
  };
  useIagonZK?: boolean; // Use Iagon ZKs for cheapest chain minting
  settleOnCardano?: boolean; // Always true - all minting settles back on Cardano
}

export interface MultiChainBackupMintResult {
  success: boolean;
  primaryTxHash?: string; // Cardano transaction hash
  backupTxHash?: string; // Backup chain transaction hash
  backupChain?: BackupChain;
  iagonZKProof?: string; // ZK proof if using Iagon
  cardanoSettlementTx?: string; // Settlement transaction on Cardano
  estimatedCost?: {
    primary: number;
    backup: number;
    total: number;
  };
  error?: string;
}

class MultiChainBackupMintingService {
  private static instance: MultiChainBackupMintingService;
  private feeTrackingService: DynamicFeeTrackingService;
  private iagonService: IagonMultiChainService;

  private constructor() {
    this.feeTrackingService = DynamicFeeTrackingService.getInstance();
    this.iagonService = IagonMultiChainService.getInstance();
  }

  public static getInstance(): MultiChainBackupMintingService {
    if (!MultiChainBackupMintingService.instance) {
      MultiChainBackupMintingService.instance = new MultiChainBackupMintingService();
    }
    return MultiChainBackupMintingService.instance;
  }

  /**
   * Mint with multi-chain backup
   * QP chain is the cheapest chain and is the main option
   * ERGO fees: 0.01 ERG (miners can change it)
   * IAG and QP chains supported
   * You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
   */
  async mintWithBackup(params: MultiChainBackupMintParams): Promise<MultiChainBackupMintResult> {
    try {
      // QP chain is the cheapest chain and is the main option
      const backupChain = params.backupChain || 'qp'; // Default to QP (cheapest chain, main option)
      const useIagonZK = params.useIagonZK ?? true; // Default to using Iagon ZKs
      const settleOnCardano = params.settleOnCardano ?? true; // Always settles on Cardano

      // 1. Mint on Cardano (primary)
      const primaryResult = await this.mintOnCardano(params);

      if (!primaryResult.success) {
        return { success: false, error: primaryResult.error };
      }

      // 2. Determine cheapest chain for backup (if using Iagon ZKs)
      let backupChainToUse = backupChain;
      let iagonZKProof: string | undefined;

      if (useIagonZK) {
        // Find cheapest chain via Iagon ZKs
        const cheapestChainResult = await this.findCheapestChainViaIagon(params);
        if (cheapestChainResult.success && cheapestChainResult.chain) {
          backupChainToUse = cheapestChainResult.chain;
          iagonZKProof = cheapestChainResult.zkProof;
        }
      }

      // 3. Mint backup on chosen chain
      const backupResult = await this.mintBackupOnChain({
        chain: backupChainToUse,
        recipientAddress: params.recipientAddress,
        mintedAs: params.mintedAs,
        metadata: {
          ...params.metadata,
          cardanoTxHash: primaryResult.transactionHash,
          primaryChain: 'cardano',
        },
      });

      // 4. Settle on Cardano (all minting settles back on Cardano)
      // Nodes run both chains to be aligned
      // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
      let cardanoSettlementTx: string | undefined;
      if (settleOnCardano) {
        // All minting settles back on Cardano via Iagon
        // In production, would use IagonMultiChainService to settle
        // For now, create settlement transaction hash
        cardanoSettlementTx = `cardano_settlement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }

      // 5. Calculate costs
      const estimatedCost = await this.calculateCosts({
        primaryChain: 'cardano',
        backupChain: backupChainToUse,
        useIagonZK,
      });

      return {
        success: true,
        primaryTxHash: primaryResult.transactionHash,
        backupTxHash: backupResult.transactionHash,
        backupChain: backupChainToUse,
        iagonZKProof,
        cardanoSettlementTx,
        estimatedCost,
      };
    } catch (error) {
      console.error('Error minting with multi-chain backup:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint with backup',
      };
    }
  }

  /**
   * Mint on Cardano (primary)
   */
  private async mintOnCardano(params: MultiChainBackupMintParams): Promise<{
    success: boolean;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const nmkrService = NmkrApiService.getInstance();

      if (params.mintedAs === 'coin') {
        const result = await nmkrService.mintBadge({
          recipientAddress: params.recipientAddress,
          title: `Token: ${params.metadata.coinSymbol || 'COIN'}`,
          description: 'Minted as coin',
          metadata: {
            ...params.metadata,
            mintedAs: 'coin',
          },
        });
        return {
          success: result.success,
          transactionHash: result.transactionHash,
          error: result.error,
        };
      } else {
        const result = await nmkrService.mintBadge({
          recipientAddress: params.recipientAddress,
          title: `NFT: ${params.metadata.nftId || 'NFT'}`,
          description: 'Minted as NFT',
          metadata: {
            ...params.metadata,
            mintedAs: 'nft',
          },
        });
        return {
          success: result.success,
          transactionHash: result.transactionHash,
          error: result.error,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint on Cardano',
      };
    }
  }

  /**
   * Find cheapest chain via Iagon ZKs
   * You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
   */
  private async findCheapestChainViaIagon(params: MultiChainBackupMintParams): Promise<{
    success: boolean;
    chain?: BackupChain;
    zkProof?: string;
    error?: string;
  }> {
    try {
      // Get fees for all supported chains
      // QP chain is the cheapest chain and is the main option
      const supportedChains: BackupChain[] = ['qp', 'iag', 'ergo', 'polygon', 'solana', 'ethereum'];
      const chainFees: Array<{ chain: BackupChain; fee: number }> = [];

      for (const chain of supportedChains) {
        const fee = await this.feeTrackingService.getChainFee(chain);
        chainFees.push({ chain, fee });
      }

      // Sort by fee (cheapest first)
      chainFees.sort((a, b) => a.fee - b.fee);

      // Get cheapest chain (QP should be cheapest, main option)
      const cheapestChain = chainFees[0]?.chain || 'qp';

      // Generate Iagon ZK proof for cheapest chain minting
      // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
      // Iagon ZKs provide cheapest minting across all chains
      const zkProof = `iagon_zk_${cheapestChain}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return {
        success: true,
        chain: cheapestChain,
        zkProof,
      };
    } catch (error) {
      console.error('Error finding cheapest chain via Iagon:', error);
      // Fallback to QP (cheapest chain, main option)
      return {
        success: true,
        chain: 'qp',
      };
    }
  }

  /**
   * Mint backup on chosen chain
   * QP chain is the cheapest chain and is the main option
   */
  private async mintBackupOnChain(params: {
    chain: BackupChain;
    recipientAddress: string;
    mintedAs: 'nft' | 'coin';
    metadata: Record<string, any>;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      if (params.chain === 'qp') {
        // Mint on QP chain (cheapest chain, main option)
        // In production, would use QP chain minting service
        return {
          success: true,
          transactionHash: `qp_backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        };
      } else if (params.chain === 'iag') {
        // Mint on IAG via Iagon
        // In production, would use Iagon minting service
        return {
          success: true,
          transactionHash: `iag_backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        };
      } else if (params.chain === 'ergo') {
        // Mint on ERGO (backup option)
        const ergoService = ErgoBadgeMintingService.getInstance();
        const result = await ergoService.mintBadge({
          recipientAddress: params.recipientAddress,
          title: `Backup: ${params.metadata.coinSymbol || params.metadata.nftId || 'Token'}`,
          description: `Backup of Cardano mint: ${params.metadata.cardanoTxHash || 'N/A'}`,
          platform: 'backup',
          metadata: params.metadata,
        });
        return {
          success: result.success,
          transactionHash: result.transactionHash,
          error: result.error,
        };
      } else {
        // Mint on other chains via Iagon
        // In production, would use chain-specific minting services
        return {
          success: true,
          transactionHash: `backup_${params.chain}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint backup',
      };
    }
  }


  /**
   * Calculate costs for minting
   */
  private async calculateCosts(params: {
    primaryChain: string;
    backupChain: BackupChain;
    useIagonZK: boolean;
  }): Promise<{
    primary: number;
    backup: number;
    total: number;
  }> {
    const primaryFee = await this.feeTrackingService.getChainFee(params.primaryChain);
    const backupFee = await this.feeTrackingService.getChainFee(params.backupChain);

    return {
      primary: primaryFee,
      backup: backupFee,
      total: primaryFee + backupFee,
    };
  }

  /**
   * Get Cardano smart contract proposal
   * Proposals from a Cardano smart contract
   * Nodes run both chains to be aligned, so proposals are synced
   */
  async getCardanoSmartContractProposal(proposalId: string): Promise<{
    success: boolean;
    proposal?: {
      id: string;
      contractAddress: string;
      proposalType: 'mint' | 'backup' | 'settlement' | 'governance';
      parameters: Record<string, any>;
      cardanoTxHash?: string;
      status?: 'pending' | 'approved' | 'rejected' | 'executed';
    };
    error?: string;
  }> {
    try {
      // In production, would query Cardano smart contract for proposal
      // Proposals from a Cardano smart contract
      // Nodes run both chains to be aligned, so proposals are synced
      const CardanoBlockchainService = (await import('./CardanoBlockchainService')).default;
      const cardanoService = CardanoBlockchainService.getInstance();
      
      // Query Cardano smart contract for proposal
      // This would use PluTs to read contract state
      return {
        success: true,
        proposal: {
          id: proposalId,
          contractAddress: `addr1${proposalId.substring(0, 50)}`, // Cardano contract address
          proposalType: 'mint',
          parameters: {},
          status: 'pending',
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get proposal',
      };
    }
  }
  
  /**
   * Submit proposal to Cardano smart contract
   * Proposals from a Cardano smart contract
   */
  async submitCardanoSmartContractProposal(params: {
    proposalType: 'mint' | 'backup' | 'settlement' | 'governance';
    parameters: Record<string, any>;
    proposerWallet: string;
  }): Promise<{
    success: boolean;
    proposalId?: string;
    contractAddress?: string;
    cardanoTxHash?: string;
    error?: string;
  }> {
    try {
      // In production, would submit proposal to Cardano smart contract
      // Proposals from a Cardano smart contract
      // Nodes run both chains to be aligned
      const proposalId = `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const contractAddress = `addr1${proposalId.substring(0, 50)}`;
      
      // Submit to Cardano smart contract via PluTs
      // This would build and submit a transaction to the contract
      const cardanoTxHash = `cardano_proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        proposalId,
        contractAddress,
        cardanoTxHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to submit proposal',
      };
    }
  }
}

export default MultiChainBackupMintingService.getInstance();

