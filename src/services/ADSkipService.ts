import { client } from '../aws-config';

export interface ADSkipStatus {
  userId: string;
  isActivated: boolean;
  activationDate: string;
  dispenserValue: number;
  donationValue: number;
  totalValue: number;
  expiresAt: string;
  isDonPlus: boolean;
}

export interface ADSkipActivation {
  userId: string;
  dispenserValue: number;
  donationValue: number;
  totalValue: number;
  activatedAt: string;
  expiresAt: string;
}

class ADSkipService {
  private static instance: ADSkipService;
  private readonly AD_SKIP_THRESHOLD = 1; // $1 USD equivalent
  private readonly AD_SKIP_DURATION = 30; // 30 days
  private readonly DON_PLUS_THRESHOLD = 100; // $100 USD equivalent

  private constructor() {}

  public static getInstance(): ADSkipService {
    if (!ADSkipService.instance) {
      ADSkipService.instance = new ADSkipService();
    }
    return ADSkipService.instance;
  }

  /**
   * Check if user has AD skip activated
   */
  public async checkADSkipStatus(userId: string): Promise<ADSkipStatus> {
    try {
      const { data: adSkip } = await client.models.ADSkipStatus.get({ userId });
      
      if (!adSkip) {
        return {
          userId,
          isActivated: false,
          activationDate: '',
          dispenserValue: 0,
          donationValue: 0,
          totalValue: 0,
          expiresAt: '',
          isDonPlus: false
        };
      }

      const now = new Date();
      const expiresAt = new Date(adSkip.expiresAt);
      const isActivated = adSkip.isActivated && now < expiresAt;

      return {
        userId,
        isActivated,
        activationDate: adSkip.activationDate,
        dispenserValue: adSkip.dispenserValue,
        donationValue: adSkip.donationValue,
        totalValue: adSkip.totalValue,
        expiresAt: adSkip.expiresAt,
        isDonPlus: adSkip.totalValue >= this.DON_PLUS_THRESHOLD
      };
    } catch (error) {
      console.error('Error checking AD skip status:', error);
      return {
        userId,
        isActivated: false,
        activationDate: '',
        dispenserValue: 0,
        donationValue: 0,
        totalValue: 0,
        expiresAt: '',
        isDonPlus: false
      };
    }
  }

  /**
   * Activate AD skip based on dispenser value and donations
   */
  public async activateADSkip(params: {
    userId: string;
    dispenserValue: number;
    donationValue: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const totalValue = params.dispenserValue + params.donationValue;
      
      if (totalValue < this.AD_SKIP_THRESHOLD) {
        return {
          success: false,
          error: `Minimum $${this.AD_SKIP_THRESHOLD} required for AD skip activation`
        };
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + this.AD_SKIP_DURATION * 24 * 60 * 60 * 1000);

      const adSkipActivation: ADSkipActivation = {
        userId: params.userId,
        dispenserValue: params.dispenserValue,
        donationValue: params.donationValue,
        totalValue,
        activatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString()
      };

      // Create or update AD skip status
      await client.models.ADSkipStatus.create({
        userId: params.userId,
        isActivated: true,
        activationDate: now.toISOString(),
        dispenserValue: params.dispenserValue,
        donationValue: params.donationValue,
        totalValue,
        expiresAt: expiresAt.toISOString(),
        isDonPlus: totalValue >= this.DON_PLUS_THRESHOLD
      });

      return { success: true };
    } catch (error) {
      console.error('Error activating AD skip:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to activate AD skip'
      };
    }
  }

  /**
   * Update dispenser value for AD skip calculation
   */
  public async updateDispenserValue(userId: string, value: number): Promise<void> {
    try {
      const { data: adSkip } = await client.models.ADSkipStatus.get({ userId });
      
      if (adSkip) {
        const newTotalValue = value + adSkip.donationValue;
        
        await client.models.ADSkipStatus.update({
          userId,
          dispenserValue: value,
          totalValue: newTotalValue,
          isDonPlus: newTotalValue >= this.DON_PLUS_THRESHOLD
        });
      } else {
        // Create new record if doesn't exist
        await client.models.ADSkipStatus.create({
          userId,
          isActivated: false,
          activationDate: '',
          dispenserValue: value,
          donationValue: 0,
          totalValue: value,
          expiresAt: '',
          isDonPlus: value >= this.DON_PLUS_THRESHOLD
        });
      }
    } catch (error) {
      console.error('Error updating dispenser value:', error);
    }
  }

  /**
   * Update donation value for AD skip calculation
   */
  public async updateDonationValue(userId: string, value: number): Promise<void> {
    try {
      const { data: adSkip } = await client.models.ADSkipStatus.get({ userId });
      
      if (adSkip) {
        const newTotalValue = adSkip.dispenserValue + value;
        
        await client.models.ADSkipStatus.update({
          userId,
          donationValue: value,
          totalValue: newTotalValue,
          isDonPlus: newTotalValue >= this.DON_PLUS_THRESHOLD
        });
      } else {
        // Create new record if doesn't exist
        await client.models.ADSkipStatus.create({
          userId,
          isActivated: false,
          activationDate: '',
          dispenserValue: 0,
          donationValue: value,
          totalValue: value,
          expiresAt: '',
          isDonPlus: value >= this.DON_PLUS_THRESHOLD
        });
      }
    } catch (error) {
      console.error('Error updating donation value:', error);
    }
  }

  /**
   * Check if Cursor features should be active
   */
  public async areCursorFeaturesActive(userId: string): Promise<boolean> {
    try {
      const status = await this.checkADSkipStatus(userId);
      return status.isActivated;
    } catch (error) {
      console.error('Error checking Cursor features status:', error);
      return false;
    }
  }

  /**
   * Get AD skip statistics
   */
  public async getADSkipStats(): Promise<{
    totalActivated: number;
    totalDonPlus: number;
    totalValue: number;
    averageValue: number;
  }> {
    try {
      const { data: allADSkips } = await client.models.ADSkipStatus.list();
      
      if (!allADSkips) {
        return {
          totalActivated: 0,
          totalDonPlus: 0,
          totalValue: 0,
          averageValue: 0
        };
      }

      const activeSkips = allADSkips.filter(skip => skip.isActivated);
      const donPlusSkips = allADSkips.filter(skip => skip.isDonPlus);
      const totalValue = allADSkips.reduce((sum, skip) => sum + skip.totalValue, 0);

      return {
        totalActivated: activeSkips.length,
        totalDonPlus: donPlusSkips.length,
        totalValue,
        averageValue: allADSkips.length > 0 ? totalValue / allADSkips.length : 0
      };
    } catch (error) {
      console.error('Error getting AD skip stats:', error);
      return {
        totalActivated: 0,
        totalDonPlus: 0,
        totalValue: 0,
        averageValue: 0
      };
    }
  }
}

export default ADSkipService;
