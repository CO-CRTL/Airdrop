export interface CustodialWallet {
  id: string;
  userId: string;
  address: string;
  privateKey: string; // Encrypted
  mnemonic: string; // Encrypted
  createdAt: string;
  isActive: boolean;
  balance: {
    ada: number;
    py: number;
    co: number;
  };
}

export interface CustodialWalletOptIn {
  userId: string;
  optedIn: boolean;
  createdAt: string;
  termsAccepted: boolean;
  riskAcknowledged: boolean;
}

class CustodialWalletService {
  private static instance: CustodialWalletService;
  
  // In-memory storage - replace with persistent database
  private custodialWallets: Map<string, CustodialWallet> = new Map();
  private optIns: Map<string, CustodialWalletOptIn> = new Map();

  static getInstance(): CustodialWalletService {
    if (!CustodialWalletService.instance) {
      CustodialWalletService.instance = new CustodialWalletService();
    }
    return CustodialWalletService.instance;
  }

  /**
   * Check if user has opted into custodial wallet
   */
  hasOptedIn(userId: string): boolean {
    const optIn = this.optIns.get(userId);
    return optIn?.optedIn === true && optIn?.termsAccepted === true;
  }

  /**
   * Opt user into custodial wallet service
   */
  async optIn(userId: string, termsAccepted: boolean, riskAcknowledged: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      if (!termsAccepted || !riskAcknowledged) {
        return {
          success: false,
          error: 'You must accept terms and acknowledge risks to opt into custodial wallet service.'
        };
      }

      // Check if already opted in
      if (this.hasOptedIn(userId)) {
        return {
          success: false,
          error: 'You are already opted into the custodial wallet service.'
        };
      }

      // Record opt-in
      this.optIns.set(userId, {
        userId,
        optedIn: true,
        createdAt: new Date().toISOString(),
        termsAccepted,
        riskAcknowledged
      });

      return { success: true };
    } catch (error) {
      console.error('Error opting into custodial wallet:', error);
      return {
        success: false,
        error: 'Failed to opt into custodial wallet service.'
      };
    }
  }

  /**
   * Opt out of custodial wallet service
   */
  async optOut(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Remove opt-in record
      this.optIns.delete(userId);
      
      // Deactivate any existing custodial wallet
      const wallet = this.custodialWallets.get(userId);
      if (wallet) {
        wallet.isActive = false;
        this.custodialWallets.set(userId, wallet);
      }

      return { success: true };
    } catch (error) {
      console.error('Error opting out of custodial wallet:', error);
      return {
        success: false,
        error: 'Failed to opt out of custodial wallet service.'
      };
    }
  }

  /**
   * Create custodial wallet for user
   */
  async createCustodialWallet(userId: string): Promise<{ success: boolean; wallet?: CustodialWallet; error?: string }> {
    try {
      // Check if user has opted in
      if (!this.hasOptedIn(userId)) {
        return {
          success: false,
          error: 'You must opt into the custodial wallet service first.'
        };
      }

      // Check if wallet already exists
      if (this.custodialWallets.has(userId)) {
        const existingWallet = this.custodialWallets.get(userId)!;
        if (existingWallet.isActive) {
          return {
            success: false,
            error: 'You already have an active custodial wallet.'
          };
        }
      }

      // Generate new wallet (this would integrate with actual wallet generation)
      const walletId = `custodial_${userId}_${Date.now()}`;
      const address = `addr1q${Math.random().toString(36).substring(2, 42)}`; // Mock address
      const privateKey = `encrypted_${Math.random().toString(36).substring(2, 32)}`; // Mock encrypted key
      const mnemonic = `encrypted_${Math.random().toString(36).substring(2, 32)}`; // Mock encrypted mnemonic

      const custodialWallet: CustodialWallet = {
        id: walletId,
        userId,
        address,
        privateKey,
        mnemonic,
        createdAt: new Date().toISOString(),
        isActive: true,
        balance: {
          ada: 0,
          py: 0,
          co: 0
        }
      };

      this.custodialWallets.set(userId, custodialWallet);

      return { success: true, wallet: custodialWallet };
    } catch (error) {
      console.error('Error creating custodial wallet:', error);
      return {
        success: false,
        error: 'Failed to create custodial wallet.'
      };
    }
  }

  /**
   * Get custodial wallet for user
   */
  getCustodialWallet(userId: string): CustodialWallet | null {
    const wallet = this.custodialWallets.get(userId);
    return wallet && wallet.isActive ? wallet : null;
  }

  /**
   * Get wallet balance
   */
  async getWalletBalance(userId: string): Promise<{ success: boolean; balance?: any; error?: string }> {
    try {
      const wallet = this.getCustodialWallet(userId);
      if (!wallet) {
        return {
          success: false,
          error: 'No active custodial wallet found. Use /wallet create to create one.'
        };
      }

      // This would integrate with actual blockchain queries
      return {
        success: true,
        balance: wallet.balance
      };
    } catch (error) {
      console.error('Error getting wallet balance:', error);
      return {
        success: false,
        error: 'Failed to retrieve wallet balance.'
      };
    }
  }

  /**
   * Generate deep link for widget access
   */
  generateWidgetDeepLink(userId: string, widgetType: 'portfolio' | 'staking' | 'trading' = 'portfolio'): string {
    const baseUrl = 'https://coins-online.app/widget';
    const params = new URLSearchParams({
      userId,
      type: widgetType,
      source: 'discord',
      custodial: 'true'
    });
    
    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Get opt-in status for user
   */
  getOptInStatus(userId: string): CustodialWalletOptIn | null {
    return this.optIns.get(userId) || null;
  }
}

export default CustodialWalletService.getInstance();
