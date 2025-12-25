/**
 * CoinAR Service
 * When not logged in with camera access, scan airdropped coins for "Create wallet" signup
 * Wallets will have this if they generate a QR and OAuth for login
 */

export interface AirdroppedCoin {
  id: string;
  coinSymbol: string;
  coinName: string;
  amount: number;
  chain: 'cardano' | 'ergo';
  referralCode?: string;
  qrCodeId?: string;
  createdAt: string;
}

class CoinARService {
  private static instance: CoinARService;
  private scannedCoins: Map<string, AirdroppedCoin> = new Map();

  private constructor() {}

  public static getInstance(): CoinARService {
    if (!CoinARService.instance) {
      CoinARService.instance = new CoinARService();
    }
    return CoinARService.instance;
  }

  /**
   * Scan coin from QR code (when not logged in)
   * Fills referrals from airdropped coin and scanned for Create wallet signup
   */
  async scanCoinFromQR(qrData: string): Promise<{ success: boolean; coin?: AirdroppedCoin; error?: string }> {
    try {
      const data = JSON.parse(qrData);
      
      if (data.type !== 'airdropped_coin') {
        return { success: false, error: 'Invalid QR code type' };
      }

      const coin: AirdroppedCoin = {
        id: data.coinId || `coin_${Date.now()}`,
        coinSymbol: data.coinSymbol,
        coinName: data.coinName,
        amount: data.amount || 0,
        chain: data.chain || 'cardano',
        referralCode: data.referralCode,
        qrCodeId: data.qrCodeId,
        createdAt: new Date().toISOString(),
      };

      this.scannedCoins.set(coin.id, coin);

      return { success: true, coin };
    } catch (error) {
      console.error('Error scanning coin from QR:', error);
      return { success: false, error: 'Failed to scan coin' };
    }
  }

  /**
   * Create wallet with scanned coin referral
   */
  async createWalletWithCoinReferral(
    coinId: string,
    userId: string
  ): Promise<{ success: boolean; referralActivated?: boolean }> {
    const coin = this.scannedCoins.get(coinId);
    if (!coin) {
      return { success: false };
    }

    // Activate referral if QR code ID exists
    if (coin.qrCodeId && coin.referralCode) {
      const QRReferralService = require('./QRReferralService').default;
      const qrService = QRReferralService.getInstance();
      
      await qrService.recordSignup(coin.qrCodeId, userId, 'google'); // Default to google
      
      return { success: true, referralActivated: true };
    }

    return { success: true, referralActivated: false };
  }

  /**
   * Generate QR code for airdropped coin with referral
   */
  async generateCoinQR(
    coinSymbol: string,
    coinName: string,
    amount: number,
    chain: 'cardano' | 'ergo',
    referralCode?: string,
    qrCodeId?: string
  ): Promise<string> {
    const qrData = {
      type: 'airdropped_coin',
      coinSymbol,
      coinName,
      amount,
      chain,
      referralCode,
      qrCodeId,
      timestamp: new Date().toISOString(),
    };

    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(JSON.stringify(qrData))}`;
  }

  /**
   * Get scanned coins
   */
  getScannedCoins(): AirdroppedCoin[] {
    return Array.from(this.scannedCoins.values());
  }
}

export default CoinARService;


