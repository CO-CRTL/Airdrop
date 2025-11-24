/**
 * OAuth Token Minting Service
 * 
 * Handles minting OAuth tokens as NFTs/coins
 * Token issuer controls the string of tokens
 * Can be shared/sent but cannot mint your own and use it
 * Allows access to certain parts of OAuth token permissions
 */

export interface OAuthTokenMint {
  tokenId: string;
  oauthProvider: string;
  issuerWallet: string; // Token issuer controls the string
  mintedAs: 'nft' | 'coin';
  nftId?: string;
  coinId?: string;
  permissions: {
    drive?: boolean;
    resources?: boolean;
    allResources?: boolean; // All resources from across providers
  };
  canShare: boolean;
  canTransfer: boolean;
  sharedWith: string[]; // Wallet addresses
  mintedAt: Date;
  transactionHash: string;
}

export interface OAuthTokenShare {
  tokenId: string;
  recipientWallet: string;
  permissions: {
    drive?: boolean;
    resources?: boolean;
    allResources?: boolean;
  };
  sharedAt: Date;
}

class OAuthTokenMintingService {
  private static instance: OAuthTokenMintingService;
  private mintedTokens: Map<string, OAuthTokenMint> = new Map();
  private tokenShares: Map<string, OAuthTokenShare[]> = new Map();

  private constructor() {}

  public static getInstance(): OAuthTokenMintingService {
    if (!OAuthTokenMintingService.instance) {
      OAuthTokenMintingService.instance = new OAuthTokenMintingService();
    }
    return OAuthTokenMintingService.instance;
  }

  /**
   * Mint OAuth token as NFT or Coin
   * Token issuer controls the string - cannot mint your own and use it
   */
  async mintOAuthToken(params: {
    oauthProvider: string;
    issuerWallet: string;
    mintedAs: 'nft' | 'coin';
    permissions: {
      drive?: boolean;
      resources?: boolean;
      allResources?: boolean;
    };
  }): Promise<{ success: boolean; tokenId?: string; error?: string }> {
    try {
      const tokenId = `oauth_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Mint on-chain
      const mintResult = await this.executeMint({
        tokenId,
        oauthProvider: params.oauthProvider,
        issuerWallet: params.issuerWallet,
        mintedAs: params.mintedAs,
      });

      if (!mintResult.success) {
        return { success: false, error: mintResult.error };
      }

      const token: OAuthTokenMint = {
        tokenId,
        oauthProvider: params.oauthProvider,
        issuerWallet: params.issuerWallet,
        mintedAs: params.mintedAs,
        nftId: params.mintedAs === 'nft' ? mintResult.nftId : undefined,
        coinId: params.mintedAs === 'coin' ? mintResult.coinId : undefined,
        permissions: params.permissions,
        canShare: true,
        canTransfer: true,
        sharedWith: [],
        mintedAt: new Date(),
        transactionHash: mintResult.transactionHash,
      };

      this.mintedTokens.set(tokenId, token);

      return { success: true, tokenId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint OAuth token',
      };
    }
  }

  /**
   * Share OAuth token with permissions
   * Can share to have OAuth across accounts
   */
  async shareOAuthToken(params: {
    tokenId: string;
    issuerWallet: string;
    recipientWallet: string;
    permissions: {
      drive?: boolean;
      resources?: boolean;
      allResources?: boolean;
    };
  }): Promise<{ success: boolean; error?: string }> {
    const token = this.mintedTokens.get(params.tokenId);
    if (!token) {
      return { success: false, error: 'Token not found' };
    }

    // Only issuer can share
    if (token.issuerWallet !== params.issuerWallet) {
      return { success: false, error: 'Only token issuer can share' };
    }

    if (!token.canShare) {
      return { success: false, error: 'Token cannot be shared' };
    }

    const share: OAuthTokenShare = {
      tokenId: params.tokenId,
      recipientWallet: params.recipientWallet,
      permissions: params.permissions,
      sharedAt: new Date(),
    };

    const shares = this.tokenShares.get(params.tokenId) || [];
    shares.push(share);
    this.tokenShares.set(params.tokenId, shares);

    token.sharedWith.push(params.recipientWallet);

    return { success: true };
  }

  /**
   * Transfer OAuth token (full custody)
   */
  async transferOAuthToken(
    tokenId: string,
    fromWallet: string,
    toWallet: string
  ): Promise<{ success: boolean; error?: string }> {
    const token = this.mintedTokens.get(tokenId);
    if (!token) {
      return { success: false, error: 'Token not found' };
    }

    // Only issuer or current holder can transfer
    if (token.issuerWallet !== fromWallet && !token.sharedWith.includes(fromWallet)) {
      return { success: false, error: 'Not authorized to transfer' };
    }

    if (!token.canTransfer) {
      return { success: false, error: 'Token cannot be transferred' };
    }

    // Update issuer if issuer is transferring
    if (token.issuerWallet === fromWallet) {
      token.issuerWallet = toWallet;
    }

    // Update shared list
    const shareIndex = token.sharedWith.indexOf(fromWallet);
    if (shareIndex !== -1) {
      token.sharedWith[shareIndex] = toWallet;
    } else {
      token.sharedWith.push(toWallet);
    }

    return { success: true };
  }

  /**
   * Airdrop OAuth login
   * Can OAuth airdrop their login to get people connected
   */
  async airdropOAuthLogin(params: {
    tokenId: string;
    issuerWallet: string;
    recipientWallets: string[];
  }): Promise<{ success: boolean; airdropped: number; error?: string }> {
    const token = this.mintedTokens.get(params.tokenId);
    if (!token) {
      return { success: false, airdropped: 0, error: 'Token not found' };
    }

    if (token.issuerWallet !== params.issuerWallet) {
      return { success: false, airdropped: 0, error: 'Only issuer can airdrop' };
    }

    let airdropped = 0;
    for (const wallet of params.recipientWallets) {
      const result = await this.shareOAuthToken({
        tokenId: params.tokenId,
        issuerWallet: params.issuerWallet,
        recipientWallet: wallet,
        permissions: token.permissions,
      });
      if (result.success) {
        airdropped++;
      }
    }

    return { success: true, airdropped };
  }

  /**
   * Execute mint transaction
   * Access tokens work like any other coin on-chain
   */
  private async executeMint(params: {
    tokenId: string;
    oauthProvider: string;
    issuerWallet: string;
    mintedAs: 'nft' | 'coin';
  }): Promise<{
    success: boolean;
    nftId?: string;
    coinId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      // Import minting services
      const NmkrApiService = (await import('./NmkrApiService')).default;
      const ErgoBadgeMintingService = (await import('./ErgoBadgeMintingService')).default;
      
      if (params.mintedAs === 'coin') {
        // Mint as coin - works like any other coin on-chain
        // Can be transferred, traded, used in swaps, etc.
        const coinId = `oauth_coin_${params.oauthProvider}_${params.tokenId}`;
        const coinSymbol = `OAuth${params.oauthProvider.substring(0, 3).toUpperCase()}`;
        
        // Mint on Cardano (primary) - works like any other coin on-chain
        const cardanoResult = await NmkrApiService.getInstance().mintBadge({
          recipientAddress: params.issuerWallet,
          title: `OAuth Access Token: ${params.oauthProvider}`,
          description: `Access token for ${params.oauthProvider} minted as coin`,
          metadata: {
            tokenId: params.tokenId,
            oauthProvider: params.oauthProvider,
            type: 'oauth_access_token',
            mintedAs: 'coin',
            coinId,
            coinSymbol,
            amount: 1, // Access token is 1 unit
          },
        });

        // Dual backup on any chain (ERGO default) - all forms of minting support dual backups
        // ERGO backups can be on any chain - ERG is recommended as the default option
        // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
        const MultiChainBackupMintingService = (await import('./MultiChainBackupMintingService')).default;
        const backupResult = await MultiChainBackupMintingService.mintWithBackup({
          primaryChain: 'cardano',
          backupChain: 'ergo', // Default to ERGO, but can be any chain
          recipientAddress: params.issuerWallet,
          mintedAs: 'coin',
          metadata: {
            tokenId: params.tokenId,
            oauthProvider: params.oauthProvider,
            type: 'oauth_access_token',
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
        };
      } else {
        // Mint as NFT
        const nftId = `oauth_nft_${params.oauthProvider}_${params.tokenId}`;
        
        // Mint on Cardano (primary)
        const cardanoResult = await NmkrApiService.getInstance().mintBadge({
          recipientAddress: params.issuerWallet,
          title: `OAuth Access Token: ${params.oauthProvider}`,
          description: `Access token for ${params.oauthProvider} minted as NFT`,
          metadata: {
            tokenId: params.tokenId,
            oauthProvider: params.oauthProvider,
            type: 'oauth_access_token',
            mintedAs: 'nft',
            nftId,
          },
        });

        if (!cardanoResult.success) {
          return { success: false, error: cardanoResult.error };
        }

        // Dual backup on any chain (ERGO default) - all forms of minting support dual backups
        // ERGO backups can be on any chain - ERG is recommended as the default option
        // You can mint on any chain, cheapest via Iagon ZKs (settles back on Cardano)
        const MultiChainBackupMintingService = (await import('./MultiChainBackupMintingService')).default;
        const backupResult = await MultiChainBackupMintingService.mintWithBackup({
          primaryChain: 'cardano',
          backupChain: 'ergo', // Default to ERGO, but can be any chain
          recipientAddress: params.issuerWallet,
          mintedAs: 'nft',
          metadata: {
            tokenId: params.tokenId,
            oauthProvider: params.oauthProvider,
            type: 'oauth_access_token',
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
        };
      }
    } catch (error) {
      console.error('Error executing OAuth token mint:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint OAuth token',
      };
    }
  }

  /**
   * Get OAuth tokens for wallet
   */
  getOAuthTokensForWallet(walletAddress: string): OAuthTokenMint[] {
    return Array.from(this.mintedTokens.values()).filter(
      token => token.issuerWallet === walletAddress || token.sharedWith.includes(walletAddress)
    );
  }
}

export default OAuthTokenMintingService.getInstance();

