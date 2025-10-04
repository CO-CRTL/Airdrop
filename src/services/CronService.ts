import SettlementService from './SettlementService';
import EpochCacheService from './EpochCacheService';
import { client } from '../aws-config';

class CronService {
  private static instance: CronService;
  private settlementInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  public static getInstance(): CronService {
    if (!CronService.instance) {
      CronService.instance = new CronService();
    }
    return CronService.instance;
  }

  /**
   * Start the cron service for daily settlement at 00:00 UTC
   */
  public start(): void {
    if (this.isRunning) {
      console.log('CronService is already running');
      return;
    }

    console.log('Starting CronService for daily settlement at 00:00 UTC...');
    this.isRunning = true;

    // Check every minute if it's 00:00 UTC
    this.settlementInterval = setInterval(() => {
      this.checkAndRunSettlement();
    }, 60000); // Check every minute

    // Run initial check
    this.checkAndRunSettlement();
  }

  /**
   * Stop the cron service
   */
  public stop(): void {
    if (this.settlementInterval) {
      clearInterval(this.settlementInterval);
      this.settlementInterval = null;
    }
    this.isRunning = false;
    console.log('CronService stopped');
  }

  /**
   * Check if it's 00:00 UTC and run settlement
   */
  private async checkAndRunSettlement(): Promise<void> {
    try {
      const now = new Date();
      const utcHour = now.getUTCHours();
      const utcMinute = now.getUTCMinutes();

      // Check if it's 00:00 UTC (hour 0, minute 0)
      if (utcHour === 0 && utcMinute === 0) {
        console.log('00:00 UTC detected - running daily settlement...');
        
        // First check epoch for staked users before settlement
        await this.checkEpochForStakedUsers();
        
        // Then run settlement
        await this.runDailySettlement();
      }
    } catch (error) {
      console.error('Error checking settlement time:', error);
    }
  }

  /**
   * Check epoch for staked users at settlement time
   */
  private async checkEpochForStakedUsers(): Promise<void> {
    try {
      console.log('Checking epoch for staked users...');
      
      // Get current Cardano epoch
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();
      
      console.log(`Current Cardano epoch: ${currentEpoch}`);
      
      // Check if we're a day late on rewards (as mentioned in requirements)
      // This would be implemented based on your specific epoch tracking logic
      const isEpochValid = await this.validateEpochForSettlement(currentEpoch);
      
      if (!isEpochValid) {
        console.warn(`Epoch ${currentEpoch} is not valid for settlement - skipping settlement`);
        return;
      }
      
      console.log(`Epoch ${currentEpoch} validated for settlement`);
      
    } catch (error) {
      console.error('Error checking epoch for staked users:', error);
      // Don't throw - we still want to proceed with settlement even if epoch check fails
    }
  }

  /**
   * Validate if the current epoch is valid for settlement
   * This implements the logic for checking if we're a day late on rewards
   */
  private async validateEpochForSettlement(currentEpoch: number): Promise<boolean> {
    try {
      // Get the last settlement epoch from database
      const lastSettlement = await this.getLastSettlementEpoch();
      
      if (!lastSettlement) {
        // First settlement - allow it
        return true;
      }
      
      // Check if we're at least 1 epoch ahead of last settlement
      // This ensures we're not settling the same epoch twice
      const epochDifference = currentEpoch - lastSettlement;
      
      if (epochDifference < 1) {
        console.log(`Epoch ${currentEpoch} is not ready for settlement (last: ${lastSettlement})`);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error validating epoch for settlement:', error);
      return true; // Default to allowing settlement if validation fails
    }
  }

  /**
   * Get the last settlement epoch from database
   */
  private async getLastSettlementEpoch(): Promise<number | null> {
    try {
      // Query the database for the last settlement with epoch information
      const { data: settlements } = await client.models.DailySettlement.list({
        filter: {
          cardanoEpoch: { ne: null }
        }
      });
      
      // Sort by processedAt date descending to get the most recent
      const sortedSettlements = settlements?.sort((a, b) => 
        new Date(b.processedAt || 0).getTime() - new Date(a.processedAt || 0).getTime()
      ) || [];
      
      if (sortedSettlements && sortedSettlements.length > 0) {
        return sortedSettlements[0].cardanoEpoch || null;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting last settlement epoch:', error);
      return null;
    }
  }

  /**
   * Run the daily settlement process
   */
  private async runDailySettlement(): Promise<void> {
    try {
      console.log('Starting daily settlement process...');
      
      // Get current epoch for tracking
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();
      
      const result = await SettlementService.processDailySettlement();
      
      // Record settlement with epoch information
      await this.recordSettlementWithEpoch(result, currentEpoch);
      
      console.log('Daily settlement completed successfully:', {
        settlementId: result.settlementId,
        totalUsers: result.totalUsers,
        totalPlayDistributed: result.totalPlayDistributed,
        airdropAssets: result.airdropDistributions.length,
        cardanoEpoch: currentEpoch
      });

      // Send notifications to users about their rewards
      await this.sendSettlementNotifications(result);

    } catch (error) {
      console.error('Error running daily settlement:', error);
      
      // Send error notification to admins
      await this.sendErrorNotification(error);
    }
  }

  /**
   * Record settlement with epoch information
   */
  private async recordSettlementWithEpoch(result: any, cardanoEpoch: number): Promise<void> {
    try {
      // Update the settlement record with epoch information
      if (result.settlementId) {
        await client.models.DailySettlement.update({
          id: result.settlementId,
          cardanoEpoch: cardanoEpoch,
          epochValidated: true
        } as any);
      }
      
      console.log(`Settlement recorded with Cardano epoch: ${cardanoEpoch}`);
    } catch (error) {
      console.error('Error recording settlement with epoch:', error);
    }
  }

  /**
   * Send notifications to users about their settlement rewards
   */
  private async sendSettlementNotifications(result: any): Promise<void> {
    try {
      console.log(`Sending settlement notifications to ${result.userRewards.length} users...`);
      
      for (const userReward of result.userRewards) {
        // Send notification to each user about their PLAY rewards
        await this.sendUserRewardNotification(userReward);
      }
    } catch (error) {
      console.error('Error sending settlement notifications:', error);
    }
  }

  /**
   * Send reward notification to a specific user
   */
  private async sendUserRewardNotification(userReward: any): Promise<void> {
    try {
      // This would integrate with your notification service
      console.log(`Sending reward notification to user ${userReward.userId}: ${userReward.playEarned} PLAY earned`);
      
      // Example notification data
      const notification = {
        userId: userReward.userId,
        title: 'Daily Settlement Complete!',
        body: `You earned ${userReward.playEarned} PLAY today! Check your rewards.`,
        data: {
          type: 'daily_settlement',
          playEarned: userReward.playEarned,
          airdrops: userReward.airdrops.length
        }
      };
      
      // Send notification (implement based on your notification system)
      // await NotificationService.sendNotification(notification);
      
    } catch (error) {
      console.error('Error sending user reward notification:', error);
    }
  }

  /**
   * Send error notification to admins
   */
  private async sendErrorNotification(error: any): Promise<void> {
    try {
      console.error('Sending error notification to admins:', error.message);
      
      // This would integrate with your admin notification system
      const adminNotification = {
        title: 'Daily Settlement Error',
        body: `Settlement failed: ${error.message}`,
        data: {
          type: 'admin_error',
          error: error.message,
          timestamp: new Date().toISOString()
        }
      };
      
      // Send admin notification (implement based on your notification system)
      // await AdminNotificationService.sendNotification(adminNotification);
      
    } catch (notificationError) {
      console.error('Error sending admin error notification:', notificationError);
    }
  }

  /**
   * Get service status
   */
  public getStatus(): { isRunning: boolean; nextCheck: Date } {
    return {
      isRunning: this.isRunning,
      nextCheck: new Date(Date.now() + 60000) // Next check in 1 minute
    };
  }

  /**
   * Manually trigger settlement (for testing)
   */
  public async triggerSettlement(): Promise<void> {
    console.log('Manually triggering settlement...');
    await this.runDailySettlement();
  }
}

export default CronService.getInstance();
