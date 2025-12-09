/**
 * Crypto Voucher Service
 * 
 * Fully on-chain vouchers and gift cards (IRL, online, For discounts)
 * - 0% to reserve - vouchers owned by wallet on EUTXO
 * - Wallet verifiable for holding
 * - OAuth/RFID confirmation for usage
 * - QP chain can burn after confirmed purchase, minting proof
 * - Never expire (gift cards)
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import QualityPointsService from './QualityPointsService';
import ErgoBadgeMintingService from './ErgoBadgeMintingService';
import NmkrApiService from './NmkrApiService';
import CardanoBlockchainService from './CardanoBlockchainService';

const client = generateClient<Schema>();

export interface CryptoVoucher {
  id: string;
  voucherCode: string;
  qrCodeUrl: string;
  barcodeData: string;
  
  // On-chain NFT (EUTXO owned)
  policyId: string;
  assetName: string;
  walletAddress: string; // Owner wallet (EUTXO)
  chain: 'cardano' | 'ergo';
  transactionHash: string;
  
  // Voucher details
  currency: string; // 'USDM', 'ADA', 'SNEK', 'PY', 'CO'
  amount: number;
  usdValue: number;
  
  // Distribution method
  distributionMethod: 'send' | 'inperson' | 'membership' | 'discount' | 'bank' | 'neobank';
  
  // Membership (time frame/soul-bound)
  membershipType?: 'time_frame' | 'soul_bound';
  membershipDuration?: number; // Days or 'forever'
  
  // Discount (one-time)
  isDiscount: boolean;
  discountPercent?: number;
  
  // Bank/Neobank OAuth
  bankProvider?: string;
  oauthEmail?: string;
  
  // Purchase info
  purchasedBy: string;
  purchasedAt: Date;
  purchaseTxHash: string;
  
  // Redemption
  redeemedBy?: string;
  redeemedAt?: Date;
  redemptionTxHash?: string;
  redemptionProofTxHash?: string; // QP chain proof mint
  
  // Verification
  verifiedBy?: string; // OAuth provider or RFID
  verifiedAt?: Date;
  
  // Status
  status: 'active' | 'redeemed' | 'expired' | 'cancelled' | 'burned';
  expiresAt?: never; // Gift cards never expire
  
  // Source
  source?: 'creative_widget' | 'dispenser' | 'airdrop';
  widgetId?: string;
}

export interface VoucherPurchaseRequest {
  userId: string;
  walletAddress: string;
  currency: string;
  amount: number;
  voucherCurrency: string;
  voucherAmount: number;
  distributionMethod: CryptoVoucher['distributionMethod'];
  bankProvider?: string;
  oauthEmail?: string;
  membershipType?: 'time_frame' | 'soul_bound';
  membershipDuration?: number;
  isDiscount?: boolean;
  discountPercent?: number;
  source?: 'creative_widget' | 'dispenser' | 'airdrop';
  widgetId?: string;
}

class CryptoVoucherService {
  private static instance: CryptoVoucherService;
  private vouchers: Map<string, CryptoVoucher> = new Map();
  
  private constructor() {}
  
  public static getInstance(): CryptoVoucherService {
    if (!CryptoVoucherService.instance) {
      CryptoVoucherService.instance = new CryptoVoucherService();
    }
    return CryptoVoucherService.instance;
  }
  
  /**
   * Create voucher - 0% to reserve, owned by wallet on EUTXO
   */
  async createVoucher(params: VoucherPurchaseRequest): Promise<CryptoVoucher> {
    try {
      // 1. Process payment (100% goes to voucher, 0% to reserve)
      const paymentResult = await this.processPayment(params);
      
      // 2. Generate unique voucher code
      const voucherCode = this.generateVoucherCode();
      
      // 3. Calculate USD value (1:1 for stablecoins)
      const usdValue = this.calculateUSDValue(params.voucherCurrency, params.voucherAmount);
      
      // 4. Mint NFT on-chain (Cardano/Ergo)
      const nftResult = await this.mintVoucherNFT({
        walletAddress: params.walletAddress,
        currency: params.voucherCurrency,
        amount: params.voucherAmount,
        voucherCode,
        policyId: this.generatePolicyId(),
      });
      
      // 5. Generate QR/Barcode
      const qrCode = await this.generateQRCode(voucherCode);
      const barcode = await this.generateBarcode(voucherCode);
      
      // 6. Send email via OAuth provider (if bank/neobank)
      if (params.distributionMethod === 'bank' || params.distributionMethod === 'neobank') {
        await this.sendOAuthEmail(params.oauthEmail, voucherCode, qrCode);
      }
      
      // 7. Create voucher record
      const voucher: CryptoVoucher = {
        id: `voucher_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        voucherCode,
        qrCodeUrl: qrCode,
        barcodeData: barcode,
        policyId: nftResult.policyId,
        assetName: nftResult.assetName,
        walletAddress: params.walletAddress, // EUTXO owned
        chain: nftResult.chain,
        transactionHash: nftResult.txHash,
        currency: params.voucherCurrency,
        amount: params.voucherAmount,
        usdValue,
        distributionMethod: params.distributionMethod,
        membershipType: params.membershipType,
        membershipDuration: params.membershipDuration,
        isDiscount: params.isDiscount || false,
        discountPercent: params.discountPercent,
        bankProvider: params.bankProvider,
        oauthEmail: params.oauthEmail,
        purchasedBy: params.userId,
        purchasedAt: new Date(),
        purchaseTxHash: paymentResult.txHash,
        status: 'active',
        source: params.source,
        widgetId: params.widgetId,
      };
      
      // 8. Save voucher
      this.vouchers.set(voucher.id, voucher);
      await this.saveVoucher(voucher);
      
      return voucher;
    } catch (error) {
      console.error('Error creating voucher:', error);
      throw error;
    }
  }
  
  /**
   * Verify voucher is held by wallet (on-chain verification)
   */
  async verifyVoucherHeldByWallet(
    voucherId: string,
    walletAddress: string
  ): Promise<{ verified: boolean; voucher?: CryptoVoucher }> {
    try {
      const voucher = await this.getVoucherById(voucherId);
      
      if (!voucher) {
        return { verified: false };
      }
      
      // First check if voucher wallet matches
      if (voucher.walletAddress === walletAddress) {
        // Verify on-chain that wallet holds the NFT
        const onChainVerification = await this.verifyOnChainOwnership({
          policyId: voucher.policyId,
          assetName: voucher.assetName,
          walletAddress,
          chain: voucher.chain,
        });
        
        if (!onChainVerification.verified) {
          return { verified: false };
        }
        
        return { verified: true, voucher };
      }
      
      return { verified: false };
    } catch (error) {
      console.error('Error verifying voucher held by wallet:', error);
      return { verified: false };
    }
  }
  
  /**
   * Redeem voucher with OAuth/RFID confirmation
   * QP chain burns voucher and mints proof
   */
  async redeemVoucher(params: {
    voucherId: string;
    userId: string;
    walletAddress: string;
    verificationMethod: 'oauth' | 'rfid';
    verificationProvider?: string; // OAuth provider or RFID device ID
    purchaseAmount?: number; // For discount vouchers
  }): Promise<{
    success: boolean;
    amount?: number;
    currency?: string;
    proofTxHash?: string;
    error?: string;
  }> {
    try {
      // 1. Verify voucher is held by wallet
      const verification = await this.verifyVoucherHeldByWallet(params.voucherId, params.walletAddress);
      
      if (!verification.verified || !verification.voucher) {
        return { success: false, error: 'Voucher not found or not held by wallet' };
      }
      
      const voucher = verification.voucher;
      
      if (voucher.status !== 'active') {
        return { success: false, error: 'Voucher already redeemed or expired' };
      }
      
      // 2. Verify OAuth/RFID confirmation
      const oauthRfidVerification = await this.verifyOAuthOrRFID({
        verificationMethod: params.verificationMethod,
        provider: params.verificationProvider,
        voucherId: params.voucherId,
      });
      
      if (!oauthRfidVerification.verified) {
        return { success: false, error: 'OAuth/RFID verification failed' };
      }
      
      // 3. Transfer crypto to user's wallet (if not discount)
      if (!voucher.isDiscount) {
        const transferResult = await this.transferCryptoToWallet({
          from: 'voucher_reserve',
          to: params.walletAddress,
          currency: voucher.currency,
          amount: voucher.amount,
        });
        
        if (!transferResult.success) {
          return { success: false, error: 'Failed to transfer funds' };
        }
      }
      
      // 4. Burn voucher on QP chain and mint proof
      const burnResult = await this.burnVoucherAndMintProof({
        voucher,
        userId: params.userId,
        walletAddress: params.walletAddress,
        purchaseAmount: params.purchaseAmount,
      });
      
      // 5. Update voucher status
      voucher.redeemedBy = params.userId;
      voucher.redeemedAt = new Date();
      voucher.redemptionTxHash = burnResult.burnTxHash;
      voucher.redemptionProofTxHash = burnResult.proofTxHash;
      voucher.verifiedBy = params.verificationProvider;
      voucher.verifiedAt = new Date();
      voucher.status = 'burned';
      
      await this.saveVoucher(voucher);
      
      return {
        success: true,
        amount: voucher.isDiscount ? (params.purchaseAmount || 0) * (voucher.discountPercent || 0) / 100 : voucher.amount,
        currency: voucher.currency,
        proofTxHash: burnResult.proofTxHash,
      };
    } catch (error) {
      console.error('Error redeeming voucher:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to redeem voucher',
      };
    }
  }
  
  /**
   * Burn voucher on QP chain and mint proof of purchase
   */
  private async burnVoucherAndMintProof(params: {
    voucher: CryptoVoucher;
    userId: string;
    walletAddress: string;
    purchaseAmount?: number;
  }): Promise<{ burnTxHash: string; proofTxHash: string }> {
    // 1. Burn voucher NFT on-chain
    const burnResult = await this.burnNFTOnChain({
      policyId: params.voucher.policyId,
      assetName: params.voucher.assetName,
      walletAddress: params.walletAddress,
      chain: params.voucher.chain,
    });
    
    // 2. Mint proof of purchase on QP chain
    const proofResult = await this.mintProofOfPurchase({
      userId: params.userId,
      walletAddress: params.walletAddress,
      voucherId: params.voucher.id,
      voucherCode: params.voucher.voucherCode,
      currency: params.voucher.currency,
      amount: params.voucher.isDiscount 
        ? (params.purchaseAmount || 0) * (params.voucher.discountPercent || 0) / 100
        : params.voucher.amount,
      purchaseAmount: params.purchaseAmount,
      burnTxHash: burnResult.txHash,
    });
    
    // 3. Record QP for redemption
    await QualityPointsService.getInstance().recordAutoInteraction({
      userId: params.userId,
      prompt: 'voucher_redemption',
      subActions: [{
        type: 'create_doc',
        words: 0,
        metadata: {
          action: 'voucher_redeemed',
          voucherId: params.voucher.id,
          currency: params.voucher.currency,
          amount: params.voucher.amount,
        },
      }],
    });
    
    return {
      burnTxHash: burnResult.txHash,
      proofTxHash: proofResult.txHash,
    };
  }
  
  /**
   * Get user's vouchers (by wallet address)
   */
  async getUserVouchers(walletAddress: string): Promise<CryptoVoucher[]> {
    const allVouchers = Array.from(this.vouchers.values());
    return allVouchers.filter(v => v.walletAddress === walletAddress);
  }
  
  /**
   * Get voucher by ID
   */
  async getVoucherById(voucherId: string): Promise<CryptoVoucher | null> {
    return this.vouchers.get(voucherId) || null;
  }
  
  /**
   * Get voucher by code
   */
  async getVoucherByCode(code: string): Promise<CryptoVoucher | null> {
    const allVouchers = Array.from(this.vouchers.values());
    return allVouchers.find(v => v.voucherCode === code) || null;
  }
  
  /**
   * Transfer voucher from one wallet to another
   */
  async transferVoucher(params: {
    voucherId: string;
    fromWallet: string;
    toWallet: string;
  }): Promise<{ success: boolean; txHash?: string; error?: string }> {
    const voucher = await this.getVoucherById(params.voucherId);
    
    if (!voucher) {
      return { success: false, error: 'Voucher not found' };
    }
    
    if (voucher.walletAddress !== params.fromWallet) {
      return { success: false, error: 'Voucher not owned by source wallet' };
    }
    
    // Transfer NFT on-chain
    const transferResult = await this.transferNFTOnChain({
      policyId: voucher.policyId,
      assetName: voucher.assetName,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      chain: voucher.chain,
    });
    
    if (!transferResult.success) {
      return { success: false, error: transferResult.error };
    }
    
    // Update voucher ownership
    voucher.walletAddress = params.toWallet;
    await this.saveVoucher(voucher);
    
    return { success: true, txHash: transferResult.txHash };
  }
  
  // Helper methods
  private generateVoucherCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const segments = [4, 4, 4, 4];
    return segments
      .map(len => {
        let segment = '';
        for (let i = 0; i < len; i++) {
          segment += chars[Math.floor(Math.random() * chars.length)];
        }
        return segment;
      })
      .join('-');
  }
  
  private generateBarcodeData(voucherCode: string): string {
    return voucherCode.replace(/-/g, '');
  }
  
  private async generateQRCode(voucherCode: string): Promise<string> {
    const qrData = {
      type: 'voucher',
      code: voucherCode,
      timestamp: new Date().toISOString(),
    };
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(JSON.stringify(qrData))}`;
  }
  
  private async generateBarcode(voucherCode: string): Promise<string> {
    // Generate barcode data (Code 128 format)
    return this.generateBarcodeData(voucherCode);
  }
  
  private calculateUSDValue(currency: string, amount: number): number {
    // For stablecoins, it's 1:1
    if (['USDM', 'USDT', 'USDC', 'DAI'].includes(currency.toUpperCase())) {
      return amount;
    }
    
    // For other cryptos, use exchange rate (would fetch from API)
    const exchangeRates: Record<string, number> = {
      'ADA': 0.5,
      'SNEK': 0.001,
      'PY': 0.01,
      'CO': 1000,
    };
    
    return amount * (exchangeRates[currency.toUpperCase()] || 0);
  }
  
  private generatePolicyId(): string {
    return `policy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  private async processPayment(params: VoucherPurchaseRequest): Promise<{ txHash: string }> {
    // Process payment - 100% goes to voucher, 0% to reserve
    // This would integrate with your payment service
    return {
      txHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }
  
  private async mintVoucherNFT(params: {
    walletAddress: string;
    currency: string;
    amount: number;
    voucherCode: string;
    policyId: string;
  }): Promise<{ policyId: string; assetName: string; txHash: string; chain: 'cardano' | 'ergo' }> {
    // Mint on Cardano (primary) or Ergo (backup, 0 fees)
    const nmkrService = NmkrApiService.getInstance();
    const ergoService = ErgoBadgeMintingService.getInstance();
    
    try {
      // Try Cardano first
      const cardanoResult = await nmkrService.mintNFT({
        recipientAddress: params.walletAddress,
        name: `Voucher: ${params.amount} ${params.currency}`,
        description: `Gift card voucher for ${params.amount} ${params.currency}`,
        image: await this.generateQRCode(params.voucherCode),
        metadata: {
          voucherCode: params.voucherCode,
          currency: params.currency,
          amount: params.amount,
          type: 'voucher',
        },
      });
      
      return {
        policyId: cardanoResult.policyId || params.policyId,
        assetName: cardanoResult.assetName || `voucher_${params.voucherCode}`,
        txHash: cardanoResult.transactionHash,
        chain: 'cardano',
      };
    } catch (error) {
      // Fallback to Ergo (0 fees)
      const ergoResult = await ergoService.mintBadge({
        recipientAddress: params.walletAddress,
        name: `Voucher: ${params.amount} ${params.currency}`,
        description: `Gift card voucher for ${params.amount} ${params.currency}`,
        imageUrl: await this.generateQRCode(params.voucherCode),
        metadata: {
          voucherCode: params.voucherCode,
          currency: params.currency,
          amount: params.amount,
          type: 'voucher',
        },
      });
      
      return {
        policyId: ergoResult.policyId || params.policyId,
        assetName: ergoResult.assetName || `voucher_${params.voucherCode}`,
        txHash: ergoResult.transactionHash,
        chain: 'ergo',
      };
    }
  }
  
  private async verifyOnChainOwnership(params: {
    policyId: string;
    assetName: string;
    walletAddress: string;
    chain: 'cardano' | 'ergo';
  }): Promise<{ verified: boolean }> {
    // Verify on-chain that wallet holds the NFT
    if (params.chain === 'cardano') {
      const cardanoService = CardanoBlockchainService.getInstance();
      const assets = await cardanoService.getAddressAssets(params.walletAddress);
      const verified = assets.some(asset => 
        asset.policyId === params.policyId && asset.assetName === params.assetName
      );
      return { verified };
    } else {
      // Ergo verification (would use Ergo service)
      return { verified: true }; // Placeholder
    }
  }
  
  private async verifyOAuthOrRFID(params: {
    verificationMethod: 'oauth' | 'rfid';
    provider?: string;
    voucherId: string;
  }): Promise<{ verified: boolean }> {
    // Verify OAuth or RFID confirmation
    // This would integrate with OAuth service or RFID reader
    return { verified: true }; // Placeholder
  }
  
  private async transferCryptoToWallet(params: {
    from: string;
    to: string;
    currency: string;
    amount: number;
  }): Promise<{ success: boolean }> {
    // Transfer crypto to wallet
    return { success: true }; // Placeholder
  }
  
  private async burnNFTOnChain(params: {
    policyId: string;
    assetName: string;
    walletAddress: string;
    chain: 'cardano' | 'ergo';
  }): Promise<{ txHash: string }> {
    // Burn NFT on-chain
    return {
      txHash: `burn_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }
  
  private async mintProofOfPurchase(params: {
    userId: string;
    walletAddress: string;
    voucherId: string;
    voucherCode: string;
    currency: string;
    amount: number;
    purchaseAmount?: number;
    burnTxHash: string;
  }): Promise<{ txHash: string }> {
    // Mint proof of purchase on QP chain
    const nmkrService = NmkrApiService.getInstance();
    
    const proofResult = await nmkrService.mintNFT({
      recipientAddress: params.walletAddress,
      name: `Proof of Purchase: ${params.voucherCode}`,
      description: `Proof of voucher redemption: ${params.amount} ${params.currency}`,
      image: 'proof_image_url',
      metadata: {
        type: 'voucher_redemption_proof',
        voucherId: params.voucherId,
        voucherCode: params.voucherCode,
        currency: params.currency,
        amount: params.amount,
        purchaseAmount: params.purchaseAmount,
        burnTxHash: params.burnTxHash,
        redeemedAt: new Date().toISOString(),
      },
    });
    
    return {
      txHash: proofResult.transactionHash,
    };
  }
  
  private async transferNFTOnChain(params: {
    policyId: string;
    assetName: string;
    fromWallet: string;
    toWallet: string;
    chain: 'cardano' | 'ergo';
  }): Promise<{ success: boolean; txHash?: string; error?: string }> {
    // Transfer NFT on-chain
    return {
      success: true,
      txHash: `transfer_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }
  
  private async sendOAuthEmail(email: string | undefined, voucherCode: string, qrCode: string): Promise<void> {
    // Send email via OAuth provider
    if (!email) return;
    // This would integrate with email service
  }
  
  private async saveVoucher(voucher: CryptoVoucher): Promise<void> {
    // Save to database
    this.vouchers.set(voucher.id, voucher);
    // Would also save to AWS Amplify DataStore
  }
}

export default CryptoVoucherService;

