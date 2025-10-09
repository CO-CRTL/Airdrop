import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';
import amplifyconfig from '../aws-config';

Amplify.configure(amplifyconfig);
const client = generateClient();

export interface DeveloperProfitShare {
  userId: string;
  developerWallet: string;
  widgetProfits: number;
  discordBotProfits: number;
  totalProfits: number;
  snekShare: number; // 25%
  platformShare: number; // 25%
  developerShare: number; // 50%
  lastPayout: string;
  nextPayout: string;
}

export interface MonthlyPayoutRecord {
  id: string;
  month: string; // YYYY-MM format
  totalProfits: number;
  snekAmount: number;
  platformAmount: number;
  developerAmount: number;
  payoutDate: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHashes: {
    snek: string;
    platform: string;
    developer: string;
  };
}

class ProfitSharingService {
  private static instance: ProfitSharingService;
  
  // Donation split wallets (10%/90%)
  private readonly BURNSNEK_WALLET = process.env.DONATION_BURNSNEK_WALLET || '';
  private readonly TREASURY_WALLET = process.env.DONATION_TREASURY_WALLET || '';
  
  // Old profit/AD systems removed. Donations only.

  // Donation split: 10% BurnSnek, 90% Cardano Treasury
  private readonly DONATION_SPLITS = {
    BURNSNEK: 0.10,
    TREASURY: 0.90,
  };

  private constructor() {}

  public static getInstance(): ProfitSharingService {
    if (!ProfitSharingService.instance) {
      ProfitSharingService.instance = new ProfitSharingService();
    }
    return ProfitSharingService.instance;
  }

  /**
   * Calculate monthly profits for widget and Discord bot developers
   */
  public async calculateMonthlyProfits(): Promise<never> {
    throw new Error('Deprecated: Profit calculation removed. Use donation flow only.');
  }

  /**
   * Process monthly payout on the 7th of each month
   */
  public async processMonthlyPayout(): Promise<never> {
    throw new Error('Deprecated: Monthly payout removed. Donations only.');
  }

  /**
   * Send payout to wallet address
   */
  private async sendPayout(walletAddress: string, amount: number, description: string): Promise<string> {
    try {
      // Use your existing transaction service
      const PlutsTxBuilder = (await import('./PlutsTxBuilder')).default;
      const txBuilder = PlutsTxBuilder.getInstance();
      
      // Build and send transaction
      const txHash = await txBuilder.buildSelfSendTxCbor({
        fromAddress: process.env.PLATFORM_WALLET_ADDRESS || '',
        amountAda: amount,
        metadataJson: {
          description,
          type: 'profit_share',
          timestamp: new Date().toISOString()
        }
      });

      return txHash;
    } catch (error) {
      console.error('Error sending payout:', error);
      throw error;
    }
  }

  /**
   * Process a 1 ADA donation: 10% to BurnSnek, 90% to Cardano Treasury
   */
  public async processOneAdaDonation(): Promise<{ burnTx: string; treasuryTx: string }> {
    if (!this.BURNSNEK_WALLET || !this.TREASURY_WALLET) {
      throw new Error('Donation wallets not configured (DONATION_BURNSNEK_WALLET, DONATION_TREASURY_WALLET)');
    }
    const total = 1.0;
    const burnAmount = parseFloat((total * this.DONATION_SPLITS.BURNSNEK).toFixed(6));
    const treasuryAmount = parseFloat((total * this.DONATION_SPLITS.TREASURY).toFixed(6));

    const burnTx = await this.sendPayout(
      this.BURNSNEK_WALLET,
      burnAmount,
      'DON donation - BurnSnek 10%'
    );
    const treasuryTx = await this.sendPayout(
      this.TREASURY_WALLET,
      treasuryAmount,
      'DON donation - Cardano Treasury 90%'
    );

    return { burnTx, treasuryTx };
  }

  /**
   * Update developer's last payout record
   */
  private async updateDeveloperPayout(userId: string, txHash: string): Promise<void> {
    try {
      await client.models.DeveloperProfile.update({
        userId,
        lastPayout: new Date().toISOString(),
        lastPayoutTxHash: txHash
      });
    } catch (error) {
      console.error('Error updating developer payout:', error);
    }
  }

  /**
   * Store payout record in database
   */
  private async storePayoutRecord(record: MonthlyPayoutRecord): Promise<void> {
    try {
      await client.models.MonthlyPayoutRecord.create(record);
    } catch (error) {
      console.error('Error storing payout record:', error);
    }
  }

  /**
   * Get next payout date (7th of next month)
   */
  private getNextPayoutDate(): string {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 7);
    return nextMonth.toISOString();
  }

  /**
   * Check if it's time for monthly payout (7th of the month)
   */
  public shouldProcessMonthlyPayout(): boolean {
    const today = new Date();
    return today.getDate() === 7;
  }

  /**
   * Track AD revenue sharing
   */
  public async trackADRevenue(): Promise<never> {
    throw new Error('Deprecated: AD revenue tracking handled externally.');
  }

  /**
   * Get developer's profit history
   */
  public async getDeveloperProfitHistory(): Promise<never> {
    throw new Error('Deprecated: Developer profit history removed.');
  }
}

export default ProfitSharingService.getInstance();
