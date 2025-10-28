import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Donation {
  id: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
  currency: 'ADA' | 'BTC' | 'USDC' | 'USDT' | 'PY';
  message?: string;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
  platform: 'onscreen' | 'content_chat' | 'discord';
}

export interface DonationStats {
  totalDonated: number;
  totalReceived: number;
  donationCount: number;
  receivedCount: number;
  topDonation: number;
  averageDonation: number;
  recentDonations: Donation[];
}

export interface DonationNotification {
  id: string;
  type: 'donation_received' | 'donation_sent';
  fromUserName: string;
  toUserName: string;
  amount: number;
  currency: string;
  message?: string;
  timestamp: Date;
  read: boolean;
  platform: 'onscreen' | 'content_chat' | 'discord';
}

class DonationService {
  private static instance: DonationService;
  private readonly DONATIONS_KEY = 'donations';
  private readonly DONATION_NOTIFICATIONS_KEY = 'donation_notifications';
  private readonly DONATION_STATS_KEY = 'donation_stats';

  public static getInstance(): DonationService {
    if (!DonationService.instance) {
      DonationService.instance = new DonationService();
    }
    return DonationService.instance;
  }

  /**
   * Create a new donation
   */
  public async createDonation(
    fromUserId: string,
    fromUserName: string,
    toUserId: string,
    toUserName: string,
    amount: number,
    currency: 'ADA' | 'BTC' | 'USDC' | 'USDT' | 'PY' | 'CO' | 'ERG',
    message?: string,
    platform: 'onscreen' | 'content_chat' | 'discord' = 'onscreen'
  ): Promise<Donation> {
    const donation: Donation = {
      id: `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      fromUserId,
      fromUserName,
      toUserId,
      toUserName,
      amount,
      currency,
      message,
      timestamp: new Date(),
      status: 'pending',
      platform,
    };

    // Save donation
    await this.saveDonation(donation);

    // Create notifications
    await this.createDonationNotifications(donation);

    // Update stats
    await this.updateDonationStats(fromUserId, toUserId, amount, currency);

    return donation;
  }

  /**
   * Get donations for a user
   */
  public async getUserDonations(userId: string): Promise<Donation[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DONATIONS_KEY}_${userId}`);
      if (!data) return [];

      const donations = JSON.parse(data);
      return donations.map((donation: any) => ({
        ...donation,
        timestamp: new Date(donation.timestamp),
      }));
    } catch (error) {
      console.error('Error getting user donations:', error);
      return [];
    }
  }

  /**
   * Get donations sent by a user
   */
  public async getDonationsSent(userId: string): Promise<Donation[]> {
    try {
      const allDonations = await this.getAllDonations();
      return allDonations.filter(donation => donation.fromUserId === userId);
    } catch (error) {
      console.error('Error getting donations sent:', error);
      return [];
    }
  }

  /**
   * Get donations received by a user
   */
  public async getDonationsReceived(userId: string): Promise<Donation[]> {
    try {
      const allDonations = await this.getAllDonations();
      return allDonations.filter(donation => donation.toUserId === userId);
    } catch (error) {
      console.error('Error getting donations received:', error);
      return [];
    }
  }

  /**
   * Get donation statistics for a user
   */
  public async getDonationStats(userId: string): Promise<DonationStats> {
    try {
      const data = await AsyncStorage.getItem(`${this.DONATION_STATS_KEY}_${userId}`);
      if (data) {
        const stats = JSON.parse(data);
        return {
          ...stats,
          recentDonations: stats.recentDonations.map((donation: any) => ({
            ...donation,
            timestamp: new Date(donation.timestamp),
          })),
        };
      }

      // Calculate stats from donations
      const sentDonations = await this.getDonationsSent(userId);
      const receivedDonations = await this.getDonationsReceived(userId);

      const totalDonated = sentDonations
        .filter(d => d.status === 'completed')
        .reduce((sum, d) => sum + d.amount, 0);

      const totalReceived = receivedDonations
        .filter(d => d.status === 'completed')
        .reduce((sum, d) => sum + d.amount, 0);

      const topDonation = Math.max(
        ...sentDonations.map(d => d.amount),
        ...receivedDonations.map(d => d.amount),
        0
      );

      const stats: DonationStats = {
        totalDonated,
        totalReceived,
        donationCount: sentDonations.length,
        receivedCount: receivedDonations.length,
        topDonation,
        averageDonation: sentDonations.length > 0 ? totalDonated / sentDonations.length : 0,
        recentDonations: [...sentDonations, ...receivedDonations]
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
          .slice(0, 10),
      };

      await this.saveDonationStats(userId, stats);
      return stats;
    } catch (error) {
      console.error('Error getting donation stats:', error);
      return {
        totalDonated: 0,
        totalReceived: 0,
        donationCount: 0,
        receivedCount: 0,
        topDonation: 0,
        averageDonation: 0,
        recentDonations: [],
      };
    }
  }

  /**
   * Get donation notifications
   */
  public async getDonationNotifications(userId: string): Promise<DonationNotification[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DONATION_NOTIFICATIONS_KEY}_${userId}`);
      if (!data) return [];

      const notifications = JSON.parse(data);
      return notifications.map((notification: any) => ({
        ...notification,
        timestamp: new Date(notification.timestamp),
      }));
    } catch (error) {
      console.error('Error getting donation notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  public async markNotificationAsRead(userId: string, notificationId: string): Promise<void> {
    try {
      const notifications = await this.getDonationNotifications(userId);
      const updatedNotifications = notifications.map(notification =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      );

      await AsyncStorage.setItem(
        `${this.DONATION_NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(updatedNotifications)
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Get all donations (for admin purposes)
   */
  private async getAllDonations(): Promise<Donation[]> {
    try {
      const data = await AsyncStorage.getItem(this.DONATIONS_KEY);
      if (!data) return [];

      const donations = JSON.parse(data);
      return donations.map((donation: any) => ({
        ...donation,
        timestamp: new Date(donation.timestamp),
      }));
    } catch (error) {
      console.error('Error getting all donations:', error);
      return [];
    }
  }

  /**
   * Save donation
   */
  private async saveDonation(donation: Donation): Promise<void> {
    try {
      // Save to user's donation list
      const userDonations = await this.getUserDonations(donation.fromUserId);
      userDonations.push(donation);
      await AsyncStorage.setItem(
        `${this.DONATIONS_KEY}_${donation.fromUserId}`,
        JSON.stringify(userDonations)
      );

      // Save to global donations list
      const allDonations = await this.getAllDonations();
      allDonations.push(donation);
      await AsyncStorage.setItem(this.DONATIONS_KEY, JSON.stringify(allDonations));
    } catch (error) {
      console.error('Error saving donation:', error);
    }
  }

  /**
   * Create donation notifications
   */
  private async createDonationNotifications(donation: Donation): Promise<void> {
    // Notification for sender
    const senderNotification: DonationNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'donation_sent',
      fromUserName: donation.fromUserName,
      toUserName: donation.toUserName,
      amount: donation.amount,
      currency: donation.currency,
      message: donation.message,
      timestamp: donation.timestamp,
      read: false,
      platform: donation.platform,
    };

    // Notification for receiver
    const receiverNotification: DonationNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'donation_received',
      fromUserName: donation.fromUserName,
      toUserName: donation.toUserName,
      amount: donation.amount,
      currency: donation.currency,
      message: donation.message,
      timestamp: donation.timestamp,
      read: false,
      platform: donation.platform,
    };

    // Save notifications
    await this.saveNotification(donation.fromUserId, senderNotification);
    await this.saveNotification(donation.toUserId, receiverNotification);
  }

  /**
   * Save notification
   */
  private async saveNotification(userId: string, notification: DonationNotification): Promise<void> {
    try {
      const notifications = await this.getDonationNotifications(userId);
      notifications.push(notification);
      await AsyncStorage.setItem(
        `${this.DONATION_NOTIFICATIONS_KEY}_${userId}`,
        JSON.stringify(notifications)
      );
    } catch (error) {
      console.error('Error saving notification:', error);
    }
  }

  /**
   * Update donation statistics
   */
  private async updateDonationStats(
    fromUserId: string,
    toUserId: string,
    amount: number,
    currency: string
  ): Promise<void> {
    try {
      // Update sender stats
      const senderStats = await this.getDonationStats(fromUserId);
      senderStats.totalDonated += amount;
      senderStats.donationCount += 1;
      await this.saveDonationStats(fromUserId, senderStats);

      // Update receiver stats
      const receiverStats = await this.getDonationStats(toUserId);
      receiverStats.totalReceived += amount;
      receiverStats.receivedCount += 1;
      await this.saveDonationStats(toUserId, receiverStats);
    } catch (error) {
      console.error('Error updating donation stats:', error);
    }
  }

  /**
   * Save donation statistics
   */
  private async saveDonationStats(userId: string, stats: DonationStats): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.DONATION_STATS_KEY}_${userId}`,
        JSON.stringify(stats)
      );
    } catch (error) {
      console.error('Error saving donation stats:', error);
    }
  }

  /**
   * Get top donors
   */
  public async getTopDonors(limit: number = 10): Promise<Array<{
    userId: string;
    userName: string;
    totalDonated: number;
    donationCount: number;
  }>> {
    try {
      const allDonations = await this.getAllDonations();
      const donorMap = new Map<string, { userName: string; totalDonated: number; donationCount: number }>();

      allDonations.forEach(donation => {
        if (donation.status === 'completed') {
          const existing = donorMap.get(donation.fromUserId);
          if (existing) {
            existing.totalDonated += donation.amount;
            existing.donationCount += 1;
          } else {
            donorMap.set(donation.fromUserId, {
              userName: donation.fromUserName,
              totalDonated: donation.amount,
              donationCount: 1,
            });
          }
        }
      });

      return Array.from(donorMap.entries())
        .map(([userId, data]) => ({ userId, ...data }))
        .sort((a, b) => b.totalDonated - a.totalDonated)
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting top donors:', error);
      return [];
    }
  }
}

export default DonationService;
