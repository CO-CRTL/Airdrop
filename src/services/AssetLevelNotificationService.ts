import { Alert } from 'react-native';
import { NotificationService } from './NotificationService';
import AssetLevelService from './AssetLevelService';

interface LevelUnlockNotification {
  tokenName: string;
  newLevel: number;
  levelInfo: any;
  totalAdaDispensed: number;
  totalPlayers: number;
}

class AssetLevelNotificationService {
  private static instance: AssetLevelNotificationService;

  private constructor() {}

  public static getInstance(): AssetLevelNotificationService {
    if (!AssetLevelNotificationService.instance) {
      AssetLevelNotificationService.instance = new AssetLevelNotificationService();
    }
    return AssetLevelNotificationService.instance;
  }

  /**
   * Send level unlock notification
   */
  public async sendLevelUnlockNotification(notification: LevelUnlockNotification): Promise<void> {
    try {
      const { tokenName, newLevel, levelInfo, totalAdaDispensed, totalPlayers } = notification;
      
      // Generate notification message
      const message = this.generateNotificationMessage(notification);
      
      // Send local notification
      await NotificationService.getInstance().sendLocalNotification({
        title: `🎉 ${tokenName} Level Unlock!`,
        body: message,
        data: {
          type: 'asset_level_unlock',
          tokenName,
          newLevel,
          totalAdaDispensed,
          totalPlayers,
          timestamp: new Date().toISOString()
        }
      });

      // Show alert for immediate feedback
      Alert.alert(
        `🎉 ${tokenName} Level Unlock!`,
        message,
        [{ text: 'Awesome!' }]
      );

      console.log(`Level unlock notification sent for ${tokenName}: Level ${newLevel}`);

    } catch (error) {
      console.error('Error sending level unlock notification:', error);
    }
  }

  /**
   * Send first-time token notification
   */
  public async sendFirstTimeTokenNotification(
    tokenName: string,
    adaValue: number,
    days: number
  ): Promise<void> {
    try {
      const message = `Token ${tokenName} is dispensing ${adaValue.toLocaleString()} ADA over ${days} Days!`;
      
      await NotificationService.getInstance().sendLocalNotification({
        title: '🆕 New Token Launch!',
        body: message,
        data: {
          type: 'first_time_token',
          tokenName,
          adaValue,
          days,
          timestamp: new Date().toISOString()
        }
      });

      Alert.alert(
        '🆕 New Token Launch!',
        message,
        [{ text: 'Exciting!' }]
      );

    } catch (error) {
      console.error('Error sending first-time token notification:', error);
    }
  }

  /**
   * Send daily minimum reminder
   */
  public async sendDailyMinimumReminder(
    tokenName: string,
    currentLevel: number,
    requiredAda: number,
    currentAda: number
  ): Promise<void> {
    try {
      const shortfall = requiredAda - currentAda;
      const message = `${tokenName} needs ${shortfall.toLocaleString()} more ADA today to maintain Level ${currentLevel}!`;
      
      await NotificationService.getInstance().sendLocalNotification({
        title: '⚠️ Daily Minimum Alert',
        body: message,
        data: {
          type: 'daily_minimum_reminder',
          tokenName,
          currentLevel,
          requiredAda,
          currentAda,
          shortfall,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('Error sending daily minimum reminder:', error);
    }
  }

  /**
   * Send PLAYFUL unlock notification
   */
  public async sendPlayfulUnlockNotification(
    tokenName: string,
    totalAdaDispensed: number
  ): Promise<void> {
    try {
      const message = `🎊 ${tokenName} has reached PLAYFUL level! This token is now fully decentralized with ${totalAdaDispensed.toLocaleString()} ADA dispensed!`;
      
      await NotificationService.getInstance().sendLocalNotification({
        title: '🎊 PLAYFUL Unlocked!',
        body: message,
        data: {
          type: 'playful_unlock',
          tokenName,
          totalAdaDispensed,
          timestamp: new Date().toISOString()
        }
      });

      Alert.alert(
        '🎊 PLAYFUL Unlocked!',
        message,
        [{ text: 'Incredible!' }]
      );

    } catch (error) {
      console.error('Error sending PLAYFUL unlock notification:', error);
    }
  }

  /**
   * Generate notification message based on level
   */
  private generateNotificationMessage(notification: LevelUnlockNotification): string {
    const { tokenName, newLevel, levelInfo, totalAdaDispensed, totalPlayers } = notification;
    
    if (newLevel === 1) {
      return `Token ${tokenName} is dispensing ${levelInfo.minAdaRequired.toLocaleString()} ADA over X Days!`;
    } else if (newLevel === 7) {
      return `Token ${tokenName} has reached PLAYFUL level! This token is now fully decentralized!`;
    } else {
      return `Token ${tokenName} has Unlocked Level ${newLevel}, start dispensing a minimum of ${levelInfo.minAdaRequired.toLocaleString()} ADA today!`;
    }
  }

  /**
   * Send batch notifications for multiple level unlocks
   */
  public async sendBatchLevelNotifications(notifications: LevelUnlockNotification[]): Promise<void> {
    try {
      for (const notification of notifications) {
        await this.sendLevelUnlockNotification(notification);
        // Add small delay between notifications
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error('Error sending batch level notifications:', error);
    }
  }

  /**
   * Send weekly level summary
   */
  public async sendWeeklyLevelSummary(summary: {
    totalTokens: number;
    levelUnlocks: number;
    totalAdaDispensed: number;
    topPerformingToken: string;
  }): Promise<void> {
    try {
      const message = `Weekly Summary: ${summary.levelUnlocks} level unlocks across ${summary.totalTokens} tokens. ${summary.topPerformingToken} is leading with ${summary.totalAdaDispensed.toLocaleString()} ADA dispensed!`;
      
      await NotificationService.getInstance().sendLocalNotification({
        title: '📊 Weekly Level Summary',
        body: message,
        data: {
          type: 'weekly_summary',
          ...summary,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('Error sending weekly level summary:', error);
    }
  }
}

export default AssetLevelNotificationService.getInstance();
