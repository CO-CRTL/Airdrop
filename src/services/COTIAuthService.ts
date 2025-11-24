/**
 * COTI Chain Authentication Service
 * 
 * COTI is its own chain at login
 * DJED is on Cardano (not linked to USDM)
 * Supports COTI chain wallet connection and DJED operations
 */

import OAuthService from './OAuthService';
import OnboarderService from './OnboarderService';
import COTIChainPromotionService, { COTIPromotion } from './COTIChainPromotionService';

export interface COTIWallet {
  address: string;
  chain: 'coti';
  djedBalance?: number; // DJED on Cardano
  cotiBalance?: number; // COTI native token
}

export interface COTIAuthResult {
  success: boolean;
  wallet?: COTIWallet;
  promotion?: COTIPromotion; // Chain, brand, coin promotion (100% each)
  error?: string;
}

class COTIAuthService {
  private static instance: COTIAuthService;
  private onboarderService: OnboarderService;
  private promotionService: COTIChainPromotionService;

  private constructor() {
    this.onboarderService = OnboarderService.getInstance();
    this.promotionService = COTIChainPromotionService.getInstance();
  }

  public static getInstance(): COTIAuthService {
    if (!COTIAuthService.instance) {
      COTIAuthService.instance = new COTIAuthService();
    }
    return COTIAuthService.instance;
  }

  /**
   * Sign in with COTI chain
   * COTI is its own chain, separate from Cardano
   */
  async signInWithCOTI(): Promise<COTIAuthResult> {
    try {
      // In production, this would:
      // 1. Connect to COTI chain wallet
      // 2. Get COTI address
      // 3. Get Cardano address for DJED operations
      // 4. Create or retrieve wallet via Onboarder
      
      const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
        'coti',
        `coti_${Date.now()}`,
        '0000'
      );

      if (!walletResult.success || !walletResult.credentials) {
        return {
          success: false,
          error: walletResult.error || 'Failed to create COTI wallet'
        };
      }

      const wallet: COTIWallet = {
        address: walletResult.credentials.address,
        chain: 'coti',
        cotiBalance: 0,
        djedBalance: 0 // DJED is on Cardano, not COTI chain
      };

      // Get COTI promotion (chain, brand, coin at 100% - underlying token can multiply)
      const promotionResult = await this.promotionService.getCOTIPromotion();

      return {
        success: true,
        wallet,
        promotion: promotionResult.promotion, // 100% promotion for chain, brand, coin
      };
    } catch (error) {
      console.error('Error signing in with COTI:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'COTI sign in failed'
      };
    }
  }

  /**
   * Get DJED balance (DJED is on Cardano, not COTI chain)
   */
  async getDJEDBalance(cardanoAddress: string): Promise<number> {
    try {
      // In production, this would query Cardano blockchain for DJED balance
      // DJED is a Cardano native token, not on COTI chain
      return 0;
    } catch (error) {
      console.error('Error getting DJED balance:', error);
      return 0;
    }
  }
}

export default COTIAuthService;

