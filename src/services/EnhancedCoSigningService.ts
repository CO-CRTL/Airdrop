/**
 * Enhanced Co-Signing Service
 * 
 * Existing wallets co-signing can be for joint signatures
 * All go into the window and sign
 * Leader - Co-signers can generate a new wallet together
 * Great for Teams, Guilds, or anyone in a joint trust
 * Agree on terms in the Co-sign window
 * How many wallets for signing
 * NFT can be minted to represent the terms
 * Co-sign options baked in through key interfaces:
 * - Proposals
 * - Send
 * - Any on-chain action
 */

export interface CoSignWallet {
  walletId: string;
  walletAddress: string;
  isLeader: boolean;
  isNewWallet: boolean; // Generated together for Teams/Guilds
  oauthProvider?: string; // OAuth shared (e.g., B and C share OAuth)
}

export interface CoSignTerms {
  termsId: string;
  walletId: string;
  requiredSignatures: number; // How many wallets for signing
  terms: {
    description: string;
    conditions: string[];
    expiration?: Date;
  };
  nftMinted: boolean; // NFT can be minted to represent the terms
  nftPolicyId?: string;
  nftAssetName?: string;
}

export interface CoSignSession {
  sessionId: string;
  walletId: string;
  actionType: 'proposal' | 'send' | 'on_chain_action' | 'custom';
  actionData: any;
  terms: CoSignTerms;
  signers: Array<{
    walletId: string;
    walletAddress: string;
    hasSigned: boolean;
    signature?: string;
    timestamp?: Date;
  }>;
  status: 'pending' | 'signing' | 'completed' | 'expired';
  createdAt: Date;
}

export interface JointWalletCreation {
  walletId: string;
  leaderWallet: string;
  coSigners: Array<{
    walletId: string;
    walletAddress: string;
  }>;
  terms: CoSignTerms;
  newWalletAddress: string; // Generated together
  createdAt: Date;
}

export default class EnhancedCoSigningService {
  private static instance: EnhancedCoSigningService;
  private coSignSessions: Map<string, CoSignSession> = new Map();
  private jointWallets: Map<string, JointWalletCreation> = new Map();
  private coSignTerms: Map<string, CoSignTerms> = new Map();

  private constructor() {}

  public static getInstance(): EnhancedCoSigningService {
    if (!EnhancedCoSigningService.instance) {
      EnhancedCoSigningService.instance = new EnhancedCoSigningService();
    }
    return EnhancedCoSigningService.instance;
  }

  /**
   * Create co-sign terms
   * Agree on terms in the Co-sign window
   * How many wallets for signing
   * NFT can be minted to represent the terms
   */
  async createCoSignTerms(params: {
    walletId: string;
    requiredSignatures: number;
    terms: {
      description: string;
      conditions: string[];
      expiration?: Date;
    };
    mintNFT?: boolean; // NFT can be minted to represent the terms
  }): Promise<CoSignTerms> {
    const termsId = `terms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const terms: CoSignTerms = {
      termsId,
      walletId: params.walletId,
      requiredSignatures: params.requiredSignatures,
      terms: params.terms,
      nftMinted: false,
    };

    // Mint NFT to represent the terms if requested
    if (params.mintNFT) {
      const nftResult = await this.mintTermsNFT(terms);
      terms.nftMinted = true;
      terms.nftPolicyId = nftResult.policyId;
      terms.nftAssetName = nftResult.assetName;
    }

    this.coSignTerms.set(termsId, terms);
    return terms;
  }

  /**
   * Generate new wallet together
   * Leader - Co-signers can generate a new wallet together
   * Great for Teams, Guilds, or anyone in a joint trust
   */
  async generateJointWallet(params: {
    leaderWallet: string;
    coSigners: Array<{
      walletId: string;
      walletAddress: string;
    }>;
    terms: CoSignTerms;
  }): Promise<JointWalletCreation> {
    const walletId = `joint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Generate new wallet address together
    const newWalletAddress = await this.generateNewWalletAddress();

    const jointWallet: JointWalletCreation = {
      walletId,
      leaderWallet: params.leaderWallet,
      coSigners: params.coSigners,
      terms: params.terms,
      newWalletAddress,
      createdAt: new Date(),
    };

    this.jointWallets.set(walletId, jointWallet);
    return jointWallet;
  }

  /**
   * Create co-sign session
   * All go into the window and sign
   * Co-sign options baked in through key interfaces
   */
  async createCoSignSession(params: {
    walletId: string;
    actionType: 'proposal' | 'send' | 'on_chain_action' | 'custom';
    actionData: any;
    terms: CoSignTerms;
    signers: Array<{
      walletId: string;
      walletAddress: string;
    }>;
  }): Promise<CoSignSession> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const session: CoSignSession = {
      sessionId,
      walletId: params.walletId,
      actionType: params.actionType,
      actionData: params.actionData,
      terms: params.terms,
      signers: params.signers.map(s => ({
        walletId: s.walletId,
        walletAddress: s.walletAddress,
        hasSigned: false,
      })),
      status: 'pending',
      createdAt: new Date(),
    };

    this.coSignSessions.set(sessionId, session);
    return session;
  }

  /**
   * Sign in co-sign window
   * All go into the window and sign
   */
  async signInCoSignWindow(params: {
    sessionId: string;
    walletId: string;
    signature: string;
  }): Promise<{
    success: boolean;
    completed: boolean;
  }> {
    const session = this.coSignSessions.get(params.sessionId);
    if (!session) {
      throw new Error('Co-sign session not found');
    }

    // Find signer and mark as signed
    const signer = session.signers.find(s => s.walletId === params.walletId);
    if (!signer) {
      throw new Error('Signer not found in session');
    }

    signer.hasSigned = true;
    signer.signature = params.signature;
    signer.timestamp = new Date();

    // Check if all required signatures are collected
    const signedCount = session.signers.filter(s => s.hasSigned).length;
    const completed = signedCount >= session.terms.requiredSignatures;

    if (completed) {
      session.status = 'completed';
      // Execute the action
      await this.executeCoSignedAction(session);
    } else {
      session.status = 'signing';
    }

    this.coSignSessions.set(params.sessionId, session);

    return {
      success: true,
      completed,
    };
  }

  /**
   * Mint NFT to represent the terms
   */
  private async mintTermsNFT(terms: CoSignTerms): Promise<{
    policyId: string;
    assetName: string;
  }> {
    // Mint NFT on-chain to represent the terms
    return {
      policyId: `policy_${terms.termsId}`,
      assetName: `TERMS_${terms.termsId}`,
    };
  }

  /**
   * Generate new wallet address
   */
  private async generateNewWalletAddress(): Promise<string> {
    // Generate new wallet address for joint wallet
    return `addr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Execute co-signed action
   */
  private async executeCoSignedAction(session: CoSignSession): Promise<void> {
    // Execute the action after all signatures are collected
    // This could be a proposal, send, or any on-chain action
  }
}


