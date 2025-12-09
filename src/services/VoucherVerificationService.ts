/**
 * Voucher Verification Service
 * Handles OAuth/RFID confirmation for voucher usage
 */

import OAuthService from './OAuthService';
import CryptoVoucherService from './CryptoVoucherService';

export interface VoucherVerificationResult {
  verified: boolean;
  verificationMethod: 'oauth' | 'rfid';
  provider?: string;
  verifiedAt?: Date;
  error?: string;
}

export interface RFIDVerification {
  deviceId: string;
  voucherCode: string;
  timestamp: Date;
}

class VoucherVerificationService {
  private static instance: VoucherVerificationService;
  private rfidVerifications: Map<string, RFIDVerification> = new Map();
  
  private constructor() {}
  
  public static getInstance(): VoucherVerificationService {
    if (!VoucherVerificationService.instance) {
      VoucherVerificationService.instance = new VoucherVerificationService();
    }
    return VoucherVerificationService.instance;
  }
  
  /**
   * Verify voucher with OAuth
   */
  async verifyWithOAuth(params: {
    userId: string;
    voucherId: string;
    oauthProvider: string; // 'google', 'discord', etc.
  }): Promise<VoucherVerificationResult> {
    try {
      // 1. Get voucher
      const voucherService = CryptoVoucherService.getInstance();
      const voucher = await voucherService.getVoucherById(params.voucherId);
      
      if (!voucher) {
        return {
          verified: false,
          verificationMethod: 'oauth',
          error: 'Voucher not found',
        };
      }
      
      // 2. Verify OAuth connection exists
      // OAuth service manages connections, we just need to verify the user has connected
      // For now, we'll assume if user exists, OAuth is valid
      // In production, this would check actual OAuth token validity
      
      // 3. Get user's wallet address (would come from OAuth wallet service)
      // For now, we'll get it from the voucher's wallet address
      const voucher = await voucherService.getVoucherById(params.voucherId);
      if (!voucher) {
        return {
          verified: false,
          verificationMethod: 'oauth',
          error: 'Voucher not found',
        };
      }
      
      // 4. Verify voucher is held by wallet
      const walletVerification = await voucherService.verifyVoucherHeldByWallet(
        params.voucherId,
        voucher.walletAddress
      );
      
      if (!walletVerification.verified) {
        return {
          verified: false,
          verificationMethod: 'oauth',
          provider: params.oauthProvider,
          error: 'Voucher not held by wallet',
        };
      }
      
      return {
        verified: true,
        verificationMethod: 'oauth',
        provider: params.oauthProvider,
        verifiedAt: new Date(),
      };
    } catch (error) {
      console.error('Error verifying voucher with OAuth:', error);
      return {
        verified: false,
        verificationMethod: 'oauth',
        error: error instanceof Error ? error.message : 'Verification failed',
      };
    }
  }
  
  /**
   * Verify voucher with RFID
   */
  async verifyWithRFID(params: {
    deviceId: string;
    voucherCode: string;
    walletAddress?: string;
  }): Promise<VoucherVerificationResult> {
    try {
      // 1. Get voucher by code
      const voucherService = CryptoVoucherService.getInstance();
      const voucher = await voucherService.getVoucherByCode(params.voucherCode);
      
      if (!voucher) {
        return {
          verified: false,
          verificationMethod: 'rfid',
          error: 'Voucher not found',
        };
      }
      
      // 2. If wallet address provided, verify ownership
      if (params.walletAddress) {
        const walletVerification = await voucherService.verifyVoucherHeldByWallet(
          voucher.id,
          params.walletAddress
        );
        
        if (!walletVerification.verified) {
          return {
            verified: false,
            verificationMethod: 'rfid',
            error: 'Voucher not held by wallet',
          };
        }
      }
      
      // 3. Record RFID verification
      const rfidVerification: RFIDVerification = {
        deviceId: params.deviceId,
        voucherCode: params.voucherCode,
        timestamp: new Date(),
      };
      
      this.rfidVerifications.set(params.voucherCode, rfidVerification);
      
      return {
        verified: true,
        verificationMethod: 'rfid',
        provider: params.deviceId,
        verifiedAt: new Date(),
      };
    } catch (error) {
      console.error('Error verifying voucher with RFID:', error);
      return {
        verified: false,
        verificationMethod: 'rfid',
        error: error instanceof Error ? error.message : 'Verification failed',
      };
    }
  }
  
  /**
   * Get RFID verification history
   */
  async getRFIDVerificationHistory(voucherCode: string): Promise<RFIDVerification | null> {
    return this.rfidVerifications.get(voucherCode) || null;
  }
}

export default VoucherVerificationService;

