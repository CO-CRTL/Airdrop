/**
 * Certificate NFT Service
 * 
 * NFT = Certificate
 * Coins are the stamp, NFTs are the stamp issuers
 * Similar to old fashioned wax sealed letters with a sign at the bottom of the message
 */

export interface CertificateNFT {
  // The NFT IS the certificate
  nftId: string;
  certificateData: {
    certificateNumber: string;
    recipientName: string;
    recipientWallet: string;
    issueDate: string;
    expiryDate?: string;
    credentialType: 'degree' | 'license' | 'certification' | 'purchase' | 'authenticity';
    issuer: string;
    // Coins are the stamp
    stampCoin?: {
      coinId: string;
      coinSymbol: string;
      amount: number;
      mintedAt: string;
    };
    // NFTs are the stamp issuers (sign at the bottom)
    stampIssuer?: {
      issuerWallet: string;
      issuerName: string;
      signature: string; // On-chain signature
    };
  };
  policyId: string;
  // Soul-bound OR expiry (set in contract)
  binding: 'soul_bound' | 'expiring' | 'standard';
  expiresAt?: Date;
  soulBound: boolean;
  // Un-Frack: Only if set in contract
  canUnFrack: boolean; // Contract allows minting new from expired
  lockedValue: {
    ada?: number;
    erg?: number;
  }; // ADA/ERG tied in EUTXO
  transactionHash: string;
  mintedAt: string;
}

export interface StampCoin {
  // Coins are the stamp
  coinId: string;
  coinSymbol: string;
  amount: number;
  certificateNftId: string; // Links to certificate NFT
  mintedAt: string;
  transactionHash: string;
}

export interface StampIssuer {
  // NFTs are the stamp issuers (sign at the bottom)
  issuerWallet: string;
  issuerName: string;
  certificateNftId: string; // Links to certificate NFT
  signature: string; // On-chain signature
  nftId: string; // Issuer NFT ID
}

export default class CertificateNFTService {
  private static instance: CertificateNFTService;
  private certificates: Map<string, CertificateNFT> = new Map();
  private stampCoins: Map<string, StampCoin> = new Map();
  private stampIssuers: Map<string, StampIssuer> = new Map();

  private constructor() {}

  public static getInstance(): CertificateNFTService {
    if (!CertificateNFTService.instance) {
      CertificateNFTService.instance = new CertificateNFTService();
    }
    return CertificateNFTService.instance;
  }

  /**
   * Create certificate NFT (the NFT IS the certificate)
   */
  async createCertificateNFT(params: {
    certificateData: CertificateNFT['certificateData'];
    policyId: string;
    binding: 'soul_bound' | 'expiring' | 'standard';
    expiresAt?: Date;
    soulBound: boolean;
    canUnFrack: boolean;
    transactionHash: string;
  }): Promise<CertificateNFT> {
    const nftId = `cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const certificate: CertificateNFT = {
      nftId,
      certificateData: params.certificateData,
      policyId: params.policyId,
      binding: params.binding,
      expiresAt: params.expiresAt,
      soulBound: params.soulBound,
      canUnFrack: params.canUnFrack,
      lockedValue: {
        ada: 0,
        erg: 0,
      },
      transactionHash: params.transactionHash,
      mintedAt: new Date().toISOString(),
    };

    this.certificates.set(nftId, certificate);
    return certificate;
  }

  /**
   * Mint stamp coin (coins are the stamp)
   */
  async mintStampCoin(params: {
    certificateNftId: string;
    coinSymbol: string;
    amount: number;
    transactionHash: string;
  }): Promise<StampCoin> {
    const coinId = `stamp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const stampCoin: StampCoin = {
      coinId,
      coinSymbol: params.coinSymbol,
      amount: params.amount,
      certificateNftId: params.certificateNftId,
      mintedAt: new Date().toISOString(),
      transactionHash: params.transactionHash,
    };

    this.stampCoins.set(coinId, stampCoin);
    
    // Link to certificate NFT
    const certificate = this.certificates.get(params.certificateNftId);
    if (certificate) {
      certificate.certificateData.stampCoin = {
        coinId,
        coinSymbol: params.coinSymbol,
        amount: params.amount,
        mintedAt: stampCoin.mintedAt,
      };
      this.certificates.set(params.certificateNftId, certificate);
    }

    return stampCoin;
  }

  /**
   * Create stamp issuer (NFTs are the stamp issuers - sign at the bottom)
   */
  async createStampIssuer(params: {
    certificateNftId: string;
    issuerWallet: string;
    issuerName: string;
    signature: string;
    nftId: string;
  }): Promise<StampIssuer> {
    const stampIssuer: StampIssuer = {
      issuerWallet: params.issuerWallet,
      issuerName: params.issuerName,
      certificateNftId: params.certificateNftId,
      signature: params.signature,
      nftId: params.nftId,
    };

    this.stampIssuers.set(params.certificateNftId, stampIssuer);
    
    // Link to certificate NFT
    const certificate = this.certificates.get(params.certificateNftId);
    if (certificate) {
      certificate.certificateData.stampIssuer = {
        issuerWallet: params.issuerWallet,
        issuerName: params.issuerName,
        signature: params.signature,
      };
      this.certificates.set(params.certificateNftId, certificate);
    }

    return stampIssuer;
  }

  /**
   * Get certificate NFT by ID
   */
  getCertificateNFT(nftId: string): CertificateNFT | undefined {
    return this.certificates.get(nftId);
  }

  /**
   * Get all certificates for a wallet
   */
  getCertificatesByWallet(walletAddress: string): CertificateNFT[] {
    return Array.from(this.certificates.values()).filter(
      cert => cert.certificateData.recipientWallet === walletAddress
    );
  }

  /**
   * Check if certificate is expired
   */
  isExpired(nftId: string): boolean {
    const certificate = this.certificates.get(nftId);
    if (!certificate || !certificate.expiresAt) return false;
    return new Date(certificate.expiresAt) < new Date();
  }

  /**
   * Get expired certificates for a wallet
   */
  getExpiredCertificates(walletAddress: string): CertificateNFT[] {
    return this.getCertificatesByWallet(walletAddress).filter(
      cert => this.isExpired(cert.nftId)
    );
  }
}

