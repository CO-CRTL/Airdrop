/**
 * OAuth Token Minting Service
 * 
 * Handles minting OAuth tokens as NFTs/coins
 * Token issuer controls the string of tokens
 * Can be shared/sent but cannot mint your own and use it
 * Allows access to certain parts of OAuth token permissions
 * 
 * Features:
 * - Head Wallet: Controls fractured tokens
 * - Fracturing: Split tokens into smaller pieces
 * - Mesh: Combine one or multiple OAuth tokens into a token
 * - Levels: Hierarchical mesh structure (2+ levels)
 * - Timers: Enable/disable time-based access
 * - Soul-bound: Prevent trading/selling
 * - Royalties: Optional royalties when others mint copies
 */

export interface OAuthTokenMint {
  tokenId: string;
  oauthProvider: string;
  issuerWallet: string; // Token issuer controls the string
  headWallet?: string; // Head wallet that controls fractured tokens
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
  // New features
  isFractured?: boolean;
  parentTokenId?: string; // If this is a fractured token
  fracturedTokens?: string[]; // Child tokens if this was fractured
  meshId?: string; // If part of a mesh
  meshLevel?: number; // Level in mesh hierarchy (1 = top, 2+ = nested)
  timerEnabled?: boolean;
  timerExpiresAt?: Date;
  soulBound?: boolean;
  royaltiesEnabled?: boolean;
  royaltyPercentage?: number; // Percentage for minting copies
  allowMinting?: boolean; // Allow others to mint copies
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
  meshLevel?: number; // Level in mesh when shared
  timerExpiresAt?: Date; // Timer for this specific share
}

export interface FracturedToken {
  fracturedTokenId: string;
  parentTokenId: string;
  headWallet: string; // Head wallet controls all fractured tokens
  permissions: {
    drive?: boolean;
    resources?: boolean;
    allResources?: boolean;
  };
  fracturedAt: Date;
  transactionHash: string;
}

export interface OAuthTokenMesh {
  meshId: string;
  name: string;
  headWallet: string;
  oauthTokenIds: string[]; // One or multiple OAuth tokens combined
  levels: MeshLevel[];
  createdAt: Date;
  soulBound?: boolean;
  royaltiesEnabled?: boolean;
  royaltyPercentage?: number;
}

export interface MeshLevel {
  level: number; // 1 = top level, 2+ = nested
  wallets: string[];
  permissions: {
    drive?: boolean;
    resources?: boolean;
    allResources?: boolean;
  };
  timerEnabled?: boolean;
  timerExpiresAt?: Date;
  canRevoke?: boolean; // Can revoke access to this level
}

class OAuthTokenMintingService {
  private static instance: OAuthTokenMintingService;
  private mintedTokens: Map<string, OAuthTokenMint> = new Map();
  private tokenShares: Map<string, OAuthTokenShare[]> = new Map();
  private fracturedTokens: Map<string, FracturedToken> = new Map();
  private tokenMeshes: Map<string, OAuthTokenMesh> = new Map();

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
    headWallet?: string; // Optional head wallet for fractured tokens
    soulBound?: boolean;
    royaltiesEnabled?: boolean;
    royaltyPercentage?: number;
    allowMinting?: boolean; // Allow others to mint copies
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
        headWallet: params.headWallet || params.issuerWallet,
        mintedAs: params.mintedAs,
        nftId: params.mintedAs === 'nft' ? mintResult.nftId : undefined,
        coinId: params.mintedAs === 'coin' ? mintResult.coinId : undefined,
        permissions: params.permissions,
        canShare: true,
        canTransfer: !params.soulBound, // Soul-bound tokens cannot be transferred
        sharedWith: [],
        mintedAt: new Date(),
        transactionHash: mintResult.transactionHash,
        isFractured: false,
        soulBound: params.soulBound || false,
        royaltiesEnabled: params.royaltiesEnabled || false,
        royaltyPercentage: params.royaltyPercentage,
        allowMinting: params.allowMinting !== false, // Default to true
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
   * Fracture OAuth token into smaller pieces
   * Head wallet controls all fractured tokens
   */
  async fractureToken(params: {
    tokenId: string;
    headWallet: string;
    fractureCount: number; // Number of pieces to create
    permissions: {
      drive?: boolean;
      resources?: boolean;
      allResources?: boolean;
    };
  }): Promise<{ success: boolean; fracturedTokens?: string[]; error?: string }> {
    const token = this.mintedTokens.get(params.tokenId);
    if (!token) {
      return { success: false, error: 'Token not found' };
    }

    // Only head wallet or issuer can fracture
    const canFracture = token.headWallet === params.headWallet || token.issuerWallet === params.headWallet;
    if (!canFracture) {
      return { success: false, error: 'Only head wallet or issuer can fracture token' };
    }

    const fracturedTokenIds: string[] = [];

    for (let i = 0; i < params.fractureCount; i++) {
      const fracturedTokenId = `fractured_${params.tokenId}_${i}_${Date.now()}`;
      
      const fracturedToken: FracturedToken = {
        fracturedTokenId,
        parentTokenId: params.tokenId,
        headWallet: params.headWallet,
        permissions: params.permissions,
        fracturedAt: new Date(),
        transactionHash: `fracture_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };

      this.fracturedTokens.set(fracturedTokenId, fracturedToken);
      fracturedTokenIds.push(fracturedTokenId);
    }

    // Mark parent token as fractured
    token.isFractured = true;
    token.fracturedTokens = fracturedTokenIds;
    token.headWallet = params.headWallet;
    this.mintedTokens.set(params.tokenId, token);

    return { success: true, fracturedTokens: fracturedTokenIds };
  }

  /**
   * Create Mesh: Combine one or multiple OAuth tokens into a token
   * Supports hierarchical levels (2+)
   */
  async createMesh(params: {
    name: string;
    headWallet: string;
    oauthTokenIds: string[]; // One or multiple OAuth tokens
    levels: Array<{
      level: number;
      wallets: string[];
      permissions: {
        drive?: boolean;
        resources?: boolean;
        allResources?: boolean;
      };
      timerEnabled?: boolean;
      timerExpiresAt?: Date;
    }>;
    soulBound?: boolean;
    royaltiesEnabled?: boolean;
    royaltyPercentage?: number;
  }): Promise<{ success: boolean; meshId?: string; error?: string }> {
    // Validate all tokens exist
    for (const tokenId of params.oauthTokenIds) {
      const token = this.mintedTokens.get(tokenId);
      if (!token) {
        return { success: false, error: `Token not found: ${tokenId}` };
      }
      // Verify head wallet has control
      if (token.headWallet !== params.headWallet && token.issuerWallet !== params.headWallet) {
        return { success: false, error: `Head wallet does not control token: ${tokenId}` };
      }
    }

    const meshId = `mesh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const mesh: OAuthTokenMesh = {
      meshId,
      name: params.name,
      headWallet: params.headWallet,
      oauthTokenIds: params.oauthTokenIds,
      levels: params.levels.map(level => ({
        level: level.level,
        wallets: level.wallets,
        permissions: level.permissions,
        timerEnabled: level.timerEnabled || false,
        timerExpiresAt: level.timerExpiresAt,
        canRevoke: true,
      })),
      createdAt: new Date(),
      soulBound: params.soulBound || false,
      royaltiesEnabled: params.royaltiesEnabled || false,
      royaltyPercentage: params.royaltyPercentage,
    };

    this.tokenMeshes.set(meshId, mesh);

    // Link tokens to mesh
    for (const tokenId of params.oauthTokenIds) {
      const token = this.mintedTokens.get(tokenId);
      if (token) {
        token.meshId = meshId;
        token.meshLevel = 1; // Top level
        this.mintedTokens.set(tokenId, token);
      }
    }

    return { success: true, meshId };
  }

  /**
   * Revoke access to specific wallet in mesh
   */
  async revokeWalletAccess(params: {
    meshId: string;
    headWallet: string;
    walletAddress: string;
    level?: number; // If specified, only revoke from this level
  }): Promise<{ success: boolean; error?: string }> {
    const mesh = this.tokenMeshes.get(params.meshId);
    if (!mesh) {
      return { success: false, error: 'Mesh not found' };
    }

    if (mesh.headWallet !== params.headWallet) {
      return { success: false, error: 'Only head wallet can revoke access' };
    }

    if (params.level) {
      // Revoke from specific level
      const level = mesh.levels.find(l => l.level === params.level);
      if (level) {
        const index = level.wallets.indexOf(params.walletAddress);
        if (index !== -1) {
          level.wallets.splice(index, 1);
        }
      }
    } else {
      // Revoke from all levels
      for (const level of mesh.levels) {
        const index = level.wallets.indexOf(params.walletAddress);
        if (index !== -1) {
          level.wallets.splice(index, 1);
        }
      }
    }

    this.tokenMeshes.set(params.meshId, mesh);
    return { success: true };
  }

  /**
   * Revoke access to entire level in mesh
   */
  async revokeLevelAccess(params: {
    meshId: string;
    headWallet: string;
    level: number;
  }): Promise<{ success: boolean; error?: string }> {
    const mesh = this.tokenMeshes.get(params.meshId);
    if (!mesh) {
      return { success: false, error: 'Mesh not found' };
    }

    if (mesh.headWallet !== params.headWallet) {
      return { success: false, error: 'Only head wallet can revoke level access' };
    }

    const level = mesh.levels.find(l => l.level === params.level);
    if (level) {
      level.wallets = []; // Clear all wallets from this level
    }

    this.tokenMeshes.set(params.meshId, mesh);
    return { success: true };
  }

  /**
   * Enable/disable timer for mesh level
   */
  async setMeshLevelTimer(params: {
    meshId: string;
    headWallet: string;
    level: number;
    enabled: boolean;
    expiresAt?: Date;
  }): Promise<{ success: boolean; error?: string }> {
    const mesh = this.tokenMeshes.get(params.meshId);
    if (!mesh) {
      return { success: false, error: 'Mesh not found' };
    }

    if (mesh.headWallet !== params.headWallet) {
      return { success: false, error: 'Only head wallet can set timer' };
    }

    const level = mesh.levels.find(l => l.level === params.level);
    if (!level) {
      return { success: false, error: 'Level not found' };
    }

    level.timerEnabled = params.enabled;
    if (params.enabled && params.expiresAt) {
      level.timerExpiresAt = params.expiresAt;
    } else if (!params.enabled) {
      level.timerExpiresAt = undefined;
    }

    this.tokenMeshes.set(params.meshId, mesh);
    return { success: true };
  }

  /**
   * Set token as soul-bound (prevent trading/selling)
   */
  async setSoulBound(params: {
    tokenId: string;
    headWallet: string;
    soulBound: boolean;
  }): Promise<{ success: boolean; error?: string }> {
    const token = this.mintedTokens.get(params.tokenId);
    if (!token) {
      return { success: false, error: 'Token not found' };
    }

    const canModify = token.headWallet === params.headWallet || token.issuerWallet === params.headWallet;
    if (!canModify) {
      return { success: false, error: 'Only head wallet or issuer can set soul-bound' };
    }

    token.soulBound = params.soulBound;
    token.canTransfer = !params.soulBound; // Soul-bound tokens cannot be transferred
    this.mintedTokens.set(params.tokenId, token);

    return { success: true };
  }

  /**
   * Allow others to mint copies with optional royalties
   * If royalties off, just copy permissions for their version
   */
  async configureMinting(params: {
    tokenId: string;
    headWallet: string;
    allowMinting: boolean;
    royaltiesEnabled?: boolean;
    royaltyPercentage?: number;
  }): Promise<{ success: boolean; error?: string }> {
    const token = this.mintedTokens.get(params.tokenId);
    if (!token) {
      return { success: false, error: 'Token not found' };
    }

    const canModify = token.headWallet === params.headWallet || token.issuerWallet === params.headWallet;
    if (!canModify) {
      return { success: false, error: 'Only head wallet or issuer can configure minting' };
    }

    token.allowMinting = params.allowMinting;
    if (params.allowMinting) {
      token.royaltiesEnabled = params.royaltiesEnabled || false;
      token.royaltyPercentage = params.royaltyPercentage;
    }

    this.mintedTokens.set(params.tokenId, token);
    return { success: true };
  }

  /**
   * Mint a copy of OAuth token (if allowed)
   * If royalties enabled, pays royalties to original issuer
   * If royalties off, just copies permissions for their version
   */
  async mintCopy(params: {
    originalTokenId: string;
    recipientWallet: string;
    oauthProvider: string;
    mintedAs: 'nft' | 'coin';
  }): Promise<{ success: boolean; tokenId?: string; royaltyPaid?: number; error?: string }> {
    const originalToken = this.mintedTokens.get(params.originalTokenId);
    if (!originalToken) {
      return { success: false, error: 'Original token not found' };
    }

    if (!originalToken.allowMinting) {
      return { success: false, error: 'Minting copies not allowed for this token' };
    }

    // Mint new token with same permissions
    const mintResult = await this.mintOAuthToken({
      oauthProvider: params.oauthProvider,
      issuerWallet: params.recipientWallet,
      mintedAs: params.mintedAs,
      permissions: originalToken.permissions,
      soulBound: false, // Copies are not soul-bound
      royaltiesEnabled: false, // Copies don't have royalties
      allowMinting: false, // Copies cannot be minted again
    });

    if (!mintResult.success || !mintResult.tokenId) {
      return { success: false, error: mintResult.error };
    }

    // Calculate and pay royalties if enabled
    let royaltyPaid = 0;
    if (originalToken.royaltiesEnabled && originalToken.royaltyPercentage) {
      // In production, this would execute a royalty payment transaction
      royaltyPaid = originalToken.royaltyPercentage; // Simplified
    }

    return {
      success: true,
      tokenId: mintResult.tokenId,
      royaltyPaid,
    };
  }

  /**
   * Get mesh information
   */
  getMesh(meshId: string): OAuthTokenMesh | undefined {
    return this.tokenMeshes.get(meshId);
  }

  /**
   * Get all meshes for a head wallet
   */
  getMeshesForHeadWallet(headWallet: string): OAuthTokenMesh[] {
    return Array.from(this.tokenMeshes.values()).filter(
      mesh => mesh.headWallet === headWallet
    );
  }

  /**
   * Get statistics for OAuth token
   */
  getTokenStatistics(tokenId: string): {
    token?: OAuthTokenMint;
    shares: number;
    fracturedTokens: number;
    meshId?: string;
    meshLevel?: number;
  } {
    const token = this.mintedTokens.get(tokenId);
    if (!token) {
      return { shares: 0, fracturedTokens: 0 };
    }

    const shares = this.tokenShares.get(tokenId)?.length || 0;
    const fracturedTokens = token.fracturedTokens?.length || 0;

    return {
      token,
      shares,
      fracturedTokens,
      meshId: token.meshId,
      meshLevel: token.meshLevel,
    };
  }

  /**
   * Execute mint transaction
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
    // TODO: Implement actual on-chain minting
    return {
      success: true,
      nftId: params.mintedAs === 'nft' ? `nft_${params.tokenId}` : undefined,
      coinId: params.mintedAs === 'coin' ? `coin_${params.tokenId}` : undefined,
      transactionHash: `mint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  /**
   * Get OAuth tokens for wallet
   */
  getOAuthTokensForWallet(walletAddress: string): OAuthTokenMint[] {
    return Array.from(this.mintedTokens.values()).filter(
      token => 
        token.issuerWallet === walletAddress || 
        token.headWallet === walletAddress ||
        token.sharedWith.includes(walletAddress)
    );
  }

  /**
   * Get all tokens controlled by head wallet (including fractured)
   */
  getTokensForHeadWallet(headWallet: string): {
    tokens: OAuthTokenMint[];
    fracturedTokens: FracturedToken[];
    meshes: OAuthTokenMesh[];
  } {
    const tokens = Array.from(this.mintedTokens.values()).filter(
      token => token.headWallet === headWallet || token.issuerWallet === headWallet
    );

    const fracturedTokens = Array.from(this.fracturedTokens.values()).filter(
      ft => ft.headWallet === headWallet
    );

    const meshes = Array.from(this.tokenMeshes.values()).filter(
      mesh => mesh.headWallet === headWallet
    );

    return { tokens, fracturedTokens, meshes };
  }
}

export default OAuthTokenMintingService.getInstance();

