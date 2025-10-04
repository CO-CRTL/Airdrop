import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import BlockfrostService from './BlockfrostService';

export interface DailyEarnings {
  userId: string;
  date: string;
  playEarned: number;
  adaValue: number;
  airdrops: {
    tokenPolicyId: string;
    tokenName: string;
    amount: number;
    adaValue: number;
  }[];
}

class DailyEarningsService {
  private static instance: DailyEarningsService;

  public static getInstance(): DailyEarningsService {
    if (!DailyEarningsService.instance) {
      DailyEarningsService.instance = new DailyEarningsService();
    }
    return DailyEarningsService.instance;
  }

  /**
   * Get user's earnings from yesterday's settlement
   */
  public async getYesterdayEarnings(): Promise<DailyEarnings | null> {
    try {
      const user = await getCurrentUser();
      if (!user?.userId) {
        return null;
      }

      const yesterday = this.getYesterdayDate();
      
      // Get user's settlement record from yesterday
      const { data: settlements } = await client.models.SettlementWindow.list({
        filter: {
          isSettled: { eq: true },
          endDate: { eq: yesterday }
        }
      });

      if (!settlements || settlements.length === 0) {
        return null;
      }

      // Get user's specific rewards from the settlement
      const userRewards = await this.getUserRewardsFromSettlement(user.userId, settlements[0].id);
      
      if (!userRewards) {
        return null;
      }

      // Calculate ADA value of PLAY earned
      const adaPrice = await this.getAdaPrice();
      const playAdaValue = userRewards.playEarned * adaPrice;

      // Calculate ADA value of airdrops
      const airdropsWithAdaValue = userRewards.airdrops.map(airdrop => ({
        tokenPolicyId: airdrop.tokenPolicyId,
        tokenName: airdrop.tokenName,
        amount: airdrop.userAmount,
        adaValue: airdrop.userAmount * adaPrice // Simplified - would need actual token prices
      }));

      return {
        userId: user.userId,
        date: yesterday,
        playEarned: userRewards.playEarned,
        adaValue: playAdaValue,
        airdrops: airdropsWithAdaValue
      };

    } catch (error) {
      console.error('Error getting yesterday earnings:', error);
      return null;
    }
  }

  /**
   * Show daily earnings notification to user
   */
  public async showDailyEarningsNotification(): Promise<void> {
    try {
      const earnings = await this.getYesterdayEarnings();
      
      if (!earnings) {
        console.log('No earnings found for yesterday');
        return;
      }

      const totalAdaValue = earnings.adaValue + earnings.airdrops.reduce((sum, airdrop) => sum + airdrop.adaValue, 0);
      
      // Show notification
      const message = this.formatEarningsMessage(earnings, totalAdaValue);
      this.showNotification('Daily Earnings', message);

    } catch (error) {
      console.error('Error showing daily earnings notification:', error);
    }
  }

  /**
   * Format earnings message for display
   */
  private formatEarningsMessage(earnings: DailyEarnings, totalAdaValue: number): string {
    let message = `You earned ₳${totalAdaValue.toFixed(2)} yesterday!\n\n`;
    
    message += `🎮 PLAY: ${earnings.playEarned.toFixed(1)} (₳${earnings.adaValue.toFixed(2)})\n`;
    
    if (earnings.airdrops.length > 0) {
      message += `🎁 Airdrops:\n`;
      earnings.airdrops.forEach(airdrop => {
        message += `• ${airdrop.tokenName}: ${airdrop.amount.toFixed(2)} (₳${airdrop.adaValue.toFixed(2)})\n`;
      });
    }
    
    message += `\n💰 Total: ₳${totalAdaValue.toFixed(2)}`;
    
    return message;
  }

  /**
   * Show notification to user
   */
  private showNotification(title: string, message: string): void {
    // This would integrate with your notification system
    // For now, we'll use console.log and could integrate with Alert
    console.log(`NOTIFICATION: ${title}`);
    console.log(message);
    
    // In a real implementation, you might use:
    // Alert.alert(title, message);
    // or your custom notification service
  }

  /**
   * Get yesterday's date in YYYY-MM-DD format
   */
  private getYesterdayDate(): string {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  }

  /**
   * Get user's rewards from a specific settlement
   */
  private async getUserRewardsFromSettlement(userId: string, settlementId: string): Promise<{
    playEarned: number;
    airdrops: {
      tokenPolicyId: string;
      tokenName: string;
      userAmount: number;
    }[];
  } | null> {
    try {
      // This would query your settlement data to get user-specific rewards
      // For now, return mock data
      return {
        playEarned: 45.5, // Mock data
        airdrops: [
          {
            tokenPolicyId: 'policy1',
            tokenName: 'ASSET1',
            userAmount: 100
          },
          {
            tokenPolicyId: 'policy2',
            tokenName: 'ASSET2',
            userAmount: 50
          }
        ]
      };
    } catch (error) {
      console.error('Error getting user rewards from settlement:', error);
      return null;
    }
  }

  /**
   * Get current ADA price
   */
  private async getAdaPrice(): Promise<number> {
    try {
      // This would integrate with your price service
      // For now, return a mock price
      return 0.45; // Mock ADA price
    } catch (error) {
      console.error('Error getting ADA price:', error);
      return 0.45; // Fallback price
    }
  }
}

export default DailyEarningsService.getInstance();
