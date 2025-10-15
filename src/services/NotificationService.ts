import AsyncStorage from '@react-native-async-storage/async-storage';
import { Notification } from '../types/notificationSystem';

class NotificationService {
  private static instance: NotificationService;
  private readonly NOTIFICATIONS_KEY = 'notifications';

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Send notification
   */
  public async sendNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
    data?: any
  ): Promise<{ success: boolean; notificationId?: string; error?: string }> {
    try {
      const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const notification: Notification = {
        id: notificationId,
        userId,
        type,
        title,
        message,
        data,
        isRead: false,
        createdAt: new Date(),
      };

      // Save notification
      const existingNotifications = await this.getNotifications(userId);
      const updatedNotifications = [notification, ...existingNotifications].slice(0, 1000); // Keep last 1000
      
      await AsyncStorage.setItem(
        `${this.NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(updatedNotifications)
      );

      return { success: true, notificationId };
    } catch (error) {
      console.error('Error sending notification:', error);
      return { success: false, error: 'Failed to send notification' };
    }
  }

  /**
   * Get notifications for a user
   */
  public async getNotifications(userId: string, limit: number = 50): Promise<Notification[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.NOTIFICATIONS_KEY}_${userId}`);
      if (!data) return [];
      const notifications = JSON.parse(data);
      return notifications
        .sort((a: Notification, b: Notification) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  public async markAsRead(userId: string, notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const notifications = await this.getNotifications(userId, 1000);
      const updatedNotifications = notifications.map(notification => {
        if (notification.id === notificationId) {
          notification.isRead = true;
        }
        return notification;
      });

      await AsyncStorage.setItem(
        `${this.NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(updatedNotifications)
      );

      return { success: true };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return { success: false, error: 'Failed to mark notification as read' };
    }
  }

  /**
   * Mark all notifications as read
   */
  public async markAllAsRead(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const notifications = await this.getNotifications(userId, 1000);
      const updatedNotifications = notifications.map(notification => ({
        ...notification,
        isRead: true,
      }));

      await AsyncStorage.setItem(
        `${this.NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(updatedNotifications)
      );

      return { success: true };
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return { success: false, error: 'Failed to mark all notifications as read' };
    }
  }

  /**
   * Delete notification
   */
  public async deleteNotification(userId: string, notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const notifications = await this.getNotifications(userId, 1000);
      const updatedNotifications = notifications.filter(notification => notification.id !== notificationId);

      await AsyncStorage.setItem(
        `${this.NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(updatedNotifications)
      );

      return { success: true };
    } catch (error) {
      console.error('Error deleting notification:', error);
      return { success: false, error: 'Failed to delete notification' };
    }
  }

  /**
   * Get unread notification count
   */
  public async getUnreadCount(userId: string): Promise<number> {
    try {
      const notifications = await this.getNotifications(userId, 1000);
      return notifications.filter(notification => !notification.isRead).length;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Send quest completion notification
   */
  public async sendQuestCompletionNotification(
    userId: string,
    questTitle: string,
    pyReward: number
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'quest_completion',
      'Quest Completed!',
      `You completed "${questTitle}" and earned ${pyReward} Py tokens!`,
      { questTitle, pyReward }
    );
  }

  /**
   * Send achievement unlock notification
   */
  public async sendAchievementUnlockNotification(
    userId: string,
    achievementTitle: string,
    rarity: string,
    pyReward: number
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'achievement_unlock',
      'Achievement Unlocked!',
      `You unlocked "${achievementTitle}" (${rarity}) and earned ${pyReward} Py tokens!`,
      { achievementTitle, rarity, pyReward }
    );
  }

  /**
   * Send course completion notification
   */
  public async sendCourseCompletionNotification(
    userId: string,
    courseTitle: string,
    grade: string,
    edPoints: number
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'course_completion',
      'Course Completed!',
      `You completed "${courseTitle}" with grade ${grade} and earned ${edPoints} ED points!`,
      { courseTitle, grade, edPoints }
    );
  }

  /**
   * Send AI token earned notification
   */
  public async sendAITokenEarnedNotification(
    userId: string,
    amount: number, 
    source: string
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'ai_token_earned',
      'AI Tokens Earned!',
      `You earned ${amount} AI tokens from ${source}!`,
      { amount, source }
    );
  }

  /**
   * Send staking reward notification
   */
  public async sendStakingRewardNotification(
    userId: string,
    pyReward: number,
    stakedAmount: number
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'staking_reward',
      'Staking Reward!',
      `You earned ${pyReward} Py tokens from staking ${stakedAmount} PY!`,
      { pyReward, stakedAmount }
    );
  }

  /**
   * Send bridge completion notification
   */
  public async sendBridgeCompletionNotification(
    userId: string,
    asset: string,
    amount: number,
    fromChain: string,
    toChain: string
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'bridge_completion',
      'Bridge Complete!',
      `Successfully bridged ${amount} ${asset} from ${fromChain} to ${toChain}!`,
      { asset, amount, fromChain, toChain }
    );
  }

  /**
   * Send class invitation notification
   */
  public async sendClassInvitationNotification(
    userId: string,
    className: string,
    teacherName: string
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'class_invitation',
      'Class Invitation',
      `${teacherName} invited you to join "${className}"`,
      { className, teacherName }
    );
  }

  /**
   * Send daily quest reset notification
   */
  public async sendDailyQuestResetNotification(
    userId: string,
    questCount: number
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'daily_reset',
      'New Daily Quests Available!',
      `${questCount} new daily quests are now available!`,
      { questCount }
    );
  }

  /**
   * Send education rank up notification
   */
  public async sendEducationRankUpNotification(
    userId: string,
    newLevel: number,
    rankName: string
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'education_rank_up',
      'Education Rank Up!',
      `Congratulations! You reached Education Rank ${newLevel} (${rankName})!`,
      { newLevel, rankName }
    );
  }
}

export default NotificationService;