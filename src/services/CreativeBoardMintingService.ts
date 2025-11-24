/**
 * Creative Board Minting Service
 * 
 * Creative board can be minted as NFT or Coin
 * Board can be NFT that updates with AI prompt changing the flow
 * OR just a Coin holding to access the page
 * Supports co-sign, Royalties, Soul-bound
 */

export interface CreativeBoardMint {
  boardId: string;
  prompt: string; // Starting component
  mintedAs: 'nft' | 'coin';
  nftId?: string;
  coinId?: string;
  nftUpdatesWithFlow: boolean; // NFT updates with AI prompt changing flow
  accessType: 'nft' | 'coin_holding'; // Access via NFT or coin holding
  requiredCoinAmount?: number; // If coin holding, required amount
  coSignEnabled: boolean;
  coSigners?: string[];
  royaltiesEnabled: boolean;
  royaltyPercentage?: number;
  soulBoundEnabled: boolean;
  soulBoundDuration?: number | 'forever'; // Years or forever
  mintedAt: Date;
  transactionHash: string;
}

class CreativeBoardMintingService {
  private static instance: CreativeBoardMintingService;
  private mintedBoards: Map<string, CreativeBoardMint> = new Map();

  private constructor() {}

  public static getInstance(): CreativeBoardMintingService {
    if (!CreativeBoardMintingService.instance) {
      CreativeBoardMintingService.instance = new CreativeBoardMintingService();
    }
    return CreativeBoardMintingService.instance;
  }

  /**
   * Mint creative board
   * Board can be NFT (updates with flow) or Coin (holding for access)
   */
  async mintCreativeBoard(params: {
    boardId: string;
    prompt: string;
    mintedAs: 'nft' | 'coin';
    nftUpdatesWithFlow?: boolean; // If NFT, can update with AI prompt changes
    accessType: 'nft' | 'coin_holding';
    requiredCoinAmount?: number;
    coSignEnabled?: boolean;
    coSigners?: string[];
    royaltiesEnabled?: boolean;
    royaltyPercentage?: number;
    soulBoundEnabled?: boolean;
    soulBoundDuration?: number | 'forever';
  }): Promise<{ success: boolean; mintId?: string; error?: string }> {
    try {
      const mintId = `board_mint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Execute mint transaction
      const mintResult = await this.executeMint({
        mintId,
        boardId: params.boardId,
        prompt: params.prompt,
        mintedAs: params.mintedAs,
        coSignEnabled: params.coSignEnabled || false,
        coSigners: params.coSigners || [],
        royaltiesEnabled: params.royaltiesEnabled || false,
        royaltyPercentage: params.royaltyPercentage,
        soulBoundEnabled: params.soulBoundEnabled || false,
        soulBoundDuration: params.soulBoundDuration,
      });

      if (!mintResult.success) {
        return { success: false, error: mintResult.error };
      }

      const boardMint: CreativeBoardMint = {
        boardId: params.boardId,
        prompt: params.prompt,
        mintedAs: params.mintedAs,
        nftId: params.mintedAs === 'nft' ? mintResult.nftId : undefined,
        coinId: params.mintedAs === 'coin' ? mintResult.coinId : undefined,
        nftUpdatesWithFlow: params.nftUpdatesWithFlow || false,
        accessType: params.accessType,
        requiredCoinAmount: params.requiredCoinAmount,
        coSignEnabled: params.coSignEnabled || false,
        coSigners: params.coSigners,
        royaltiesEnabled: params.royaltiesEnabled || false,
        royaltyPercentage: params.royaltyPercentage,
        soulBoundEnabled: params.soulBoundEnabled || false,
        soulBoundDuration: params.soulBoundDuration,
        mintedAt: new Date(),
        transactionHash: mintResult.transactionHash,
      };

      this.mintedBoards.set(mintId, boardMint);

      return { success: true, mintId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint creative board',
      };
    }
  }

  /**
   * Update NFT board with new flow (if nftUpdatesWithFlow is enabled)
   */
  async updateBoardFlow(
    mintId: string,
    newPrompt: string
  ): Promise<{ success: boolean; error?: string }> {
    const board = this.mintedBoards.get(mintId);
    if (!board) {
      return { success: false, error: 'Board mint not found' };
    }

    if (board.mintedAs !== 'nft') {
      return { success: false, error: 'Only NFT boards can update with flow' };
    }

    if (!board.nftUpdatesWithFlow) {
      return { success: false, error: 'This board does not update with flow' };
    }

    // Update prompt
    board.prompt = newPrompt;

    // Update NFT on-chain
    await this.updateNFTOnChain(board.nftId!, newPrompt);

    return { success: true };
  }

  /**
   * Check if wallet has access to board
   */
  async checkBoardAccess(
    mintId: string,
    walletAddress: string
  ): Promise<{ hasAccess: boolean; reason?: string }> {
    const board = this.mintedBoards.get(mintId);
    if (!board) {
      return { hasAccess: false, reason: 'Board not found' };
    }

    if (board.accessType === 'nft') {
      // Check if wallet owns the NFT
      const ownsNFT = await this.checkNFTOwnership(board.nftId!, walletAddress);
      return { hasAccess: ownsNFT };
    } else {
      // Check if wallet holds required coin amount
      const coinBalance = await this.checkCoinBalance(board.coinId!, walletAddress);
      const hasEnough = coinBalance >= (board.requiredCoinAmount || 0);
      return {
        hasAccess: hasEnough,
        reason: hasEnough ? undefined : 'Insufficient coin balance',
      };
    }
  }

  /**
   * Execute mint transaction
   * All forms of minting can support both NFT and Coin standards depending on future use cases
   * Dual backups: Cardano (primary) + ERGO (0 fees backup)
   */
  private async executeMint(params: {
    mintId: string;
    boardId: string;
    prompt: string;
    mintedAs: 'nft' | 'coin';
    coSignEnabled: boolean;
    coSigners: string[];
    royaltiesEnabled: boolean;
    royaltyPercentage?: number;
    soulBoundEnabled: boolean;
    soulBoundDuration?: number | 'forever';
  }): Promise<{
    success: boolean;
    nftId?: string;
    coinId?: string;
    transactionHash?: string;
    cardanoTxHash?: string;
    ergoBackupTxHash?: string;
    error?: string;
  }> {
    try {
      const NmkrApiService = (await import('./NmkrApiService')).default;
      const ErgoBadgeMintingService = (await import('./ErgoBadgeMintingService')).default;
      
      if (params.mintedAs === 'coin') {
        // Mint as coin - works like any other coin on-chain
        const coinId = `board_coin_${params.boardId}_${params.mintId}`;
        const coinSymbol = `BOARD${params.boardId.substring(0, 3).toUpperCase()}`;
        
        // Mint on Cardano (primary)
        const cardanoResult = await NmkrApiService.getInstance().mintBadge({
          recipientAddress: '', // Would get from context
          title: `Creative Board: ${params.boardId}`,
          description: params.prompt,
          metadata: {
            mintId: params.mintId,
            boardId: params.boardId,
            prompt: params.prompt,
            type: 'creative_board',
            mintedAs: 'coin',
            coinId,
            coinSymbol,
            amount: 1,
            coSignEnabled: params.coSignEnabled,
            coSigners: params.coSigners,
            royaltiesEnabled: params.royaltiesEnabled,
            royaltyPercentage: params.royaltyPercentage,
            soulBoundEnabled: params.soulBoundEnabled,
            soulBoundDuration: params.soulBoundDuration,
          },
        });
        
        if (!cardanoResult.success) {
          return { success: false, error: cardanoResult.error };
        }
        
        // Dual backup on ERGO (0 fees)
        // Dual backup on any chain (ERGO default) - all forms of minting support dual backups
        // ERGO backups can be on any chain - ERG is recommended as the default option
        // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
        const MultiChainBackupMintingService = (await import('./MultiChainBackupMintingService')).default;
        const backupResult = await MultiChainBackupMintingService.mintWithBackup({
          primaryChain: 'cardano',
          backupChain: 'ergo', // Default to ERGO, but can be any chain
          recipientAddress: '', // Would get from context
          mintedAs: 'coin',
          metadata: {
            mintId: params.mintId,
            boardId: params.boardId,
            prompt: params.prompt,
            type: 'creative_board',
            mintedAs: 'coin',
            coinId,
            coinSymbol,
            cardanoTxHash: cardanoResult.transactionHash,
          },
          useIagonZK: true, // Use Iagon ZKs for cheapest chain minting
          settleOnCardano: true, // All minting settles back on Cardano
        });
        
        const ergoResult = {
          success: backupResult.success,
          transactionHash: backupResult.backupTxHash,
        };
        
        return {
          success: true,
          coinId,
          transactionHash: cardanoResult.transactionHash,
          cardanoTxHash: cardanoResult.transactionHash,
          ergoBackupTxHash: ergoResult.transactionHash,
        };
      } else {
        // Mint as NFT
        const nftId = `board_nft_${params.boardId}_${params.mintId}`;
        
        // Mint on Cardano (primary)
        const cardanoResult = await NmkrApiService.getInstance().mintBadge({
          recipientAddress: '', // Would get from context
          title: `Creative Board: ${params.boardId}`,
          description: params.prompt,
          metadata: {
            mintId: params.mintId,
            boardId: params.boardId,
            prompt: params.prompt,
            type: 'creative_board',
            mintedAs: 'nft',
            nftId,
            coSignEnabled: params.coSignEnabled,
            coSigners: params.coSigners,
            royaltiesEnabled: params.royaltiesEnabled,
            royaltyPercentage: params.royaltyPercentage,
            soulBoundEnabled: params.soulBoundEnabled,
            soulBoundDuration: params.soulBoundDuration,
          },
        });
        
        if (!cardanoResult.success) {
          return { success: false, error: cardanoResult.error };
        }
        
        // Dual backup on ERGO (0 fees)
        // Dual backup on any chain (ERGO default) - all forms of minting support dual backups
        // ERGO backups can be on any chain - ERG is recommended as the default option
        // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
        const MultiChainBackupMintingService = (await import('./MultiChainBackupMintingService')).default;
        const backupResult = await MultiChainBackupMintingService.mintWithBackup({
          primaryChain: 'cardano',
          backupChain: 'ergo', // Default to ERGO, but can be any chain
          recipientAddress: '', // Would get from context
          mintedAs: 'nft',
          metadata: {
            mintId: params.mintId,
            boardId: params.boardId,
            prompt: params.prompt,
            type: 'creative_board',
            mintedAs: 'nft',
            nftId,
            cardanoTxHash: cardanoResult.transactionHash,
          },
          useIagonZK: true, // Use Iagon ZKs for cheapest chain minting
          settleOnCardano: true, // All minting settles back on Cardano
        });
        
        const ergoResult = {
          success: backupResult.success,
          transactionHash: backupResult.backupTxHash,
        };
        
        return {
          success: true,
          nftId,
          transactionHash: cardanoResult.transactionHash,
          cardanoTxHash: cardanoResult.transactionHash,
          ergoBackupTxHash: ergoResult.transactionHash,
        };
      }
    } catch (error) {
      console.error('Error executing creative board mint:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint creative board',
      };
    }
  }

  /**
   * Update NFT on-chain with new prompt
   */
  private async updateNFTOnChain(nftId: string, newPrompt: string): Promise<void> {
    // TODO: Implement NFT update on-chain
  }

  /**
   * Check NFT ownership
   */
  private async checkNFTOwnership(nftId: string, walletAddress: string): Promise<boolean> {
    // TODO: Check on-chain NFT ownership
    return false;
  }

  /**
   * Check coin balance
   */
  private async checkCoinBalance(coinId: string, walletAddress: string): Promise<number> {
    // TODO: Check on-chain coin balance
    return 0;
  }
}

export default CreativeBoardMintingService.getInstance();

