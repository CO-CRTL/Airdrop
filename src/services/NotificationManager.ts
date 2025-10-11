import NotificationService from './NotificationService';
import { useAuth } from '../context/UnifiedAuthContext';

interface WalletStats {
  newWallets24h: number;
  totalWallets: number;
  growthRate: number;
}

interface PriceData {
  symbol: string;
  currentPrice: number;
  priceChange24h: number;
  priceChange7d: number;
}

interface MarketData {
  totalMarketCap: number;
  marketCapChange24h: number;
  totalVolume: number;
  volumeChange24h: number;
}

interface SocialActivity {
  newFriends: number;
  newMessages: number;
  newComments: number;
  newLikes: number;
}

class NotificationManager {
  private static instance: NotificationManager;
  private notificationService: NotificationService;
  private lastWalletCount: number = 0;
  private lastPriceCheck: { [key: string]: number } = {};
  private lastSocialCheck: number = Date.now();
  private lastMarketCheck: number = Date.now();

  // Thresholds for notifications
  private readonly WALLET_INFLUX_THRESHOLD = 100; // Notify when 100+ new wallets
  private readonly PRICE_CHANGE_THRESHOLD = 5; // Notify when price changes 5%+
  private readonly MARKET_CHANGE_THRESHOLD = 3; // Notify when market changes 3%+
  private readonly SOCIAL_ACTIVITY_THRESHOLD = 10; // Notify when 10+ social activities

  static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }
    return NotificationManager.instance;
  }

  constructor() {
    this.notificationService = NotificationService.getInstance();
  }

  // Check for wallet influx notifications
  async checkWalletInflux(walletStats: WalletStats): Promise<void> {
    try {
      const { newWallets24h } = walletStats;
      
      // Only send notification if there's a significant influx
      if (newWallets24h >= this.WALLET_INFLUX_THRESHOLD) {
        // Check if this is a new high (to avoid spam)
        if (newWallets24h > this.lastWalletCount) {
          await this.notificationService.sendWalletInfluxNotification(newWallets24h);
          this.lastWalletCount = newWallets24h;
        }
      }
    } catch (error) {
      console.error('Error checking wallet influx:', error);
    }
  }

  // Check for price alert notifications
  async checkPriceAlerts(priceData: PriceData[]): Promise<void> {
    try {
      for (const coin of priceData) {
        const { symbol, currentPrice, priceChange24h } = coin;
        const lastPrice = this.lastPriceCheck[symbol] || currentPrice;
        
        // Check if price change is significant
        if (Math.abs(priceChange24h) >= this.PRICE_CHANGE_THRESHOLD) {
          // Only notify if this is a new significant change
          const priceChangeFromLast = ((currentPrice - lastPrice) / lastPrice) * 100;
          
          if (Math.abs(priceChangeFromLast) >= this.PRICE_CHANGE_THRESHOLD) {
            await this.notificationService.sendPriceAlertNotification(
              symbol,
              priceChange24h,
              currentPrice
            );
            this.lastPriceCheck[symbol] = currentPrice;
          }
        }
      }
    } catch (error) {
      console.error('Error checking price alerts:', error);
    }
  }

  // Check for market trend notifications
  async checkMarketTrends(marketData: MarketData): Promise<void> {
    try {
      const { marketCapChange24h, volumeChange24h } = marketData;
      const now = Date.now();
      
      // Only check every hour to avoid spam
      if (now - this.lastMarketCheck < 60 * 60 * 1000) return;
      
      if (Math.abs(marketCapChange24h) >= this.MARKET_CHANGE_THRESHOLD) {
        const trend = marketCapChange24h >= 0 ? 'Bullish' : 'Bearish';
        await this.notificationService.sendMarketTrendNotification(
          trend,
          marketCapChange24h
        );
        this.lastMarketCheck = now;
      }
    } catch (error) {
      console.error('Error checking market trends:', error);
    }
  }

  // Check for social activity notifications
  async checkSocialActivity(socialData: SocialActivity): Promise<void> {
    try {
      const { newFriends, newMessages, newComments, newLikes } = socialData;
      const totalActivity = newFriends + newMessages + newComments + newLikes;
      const now = Date.now();
      
      // Only check every 30 minutes
      if (now - this.lastSocialCheck < 30 * 60 * 1000) return;
      
      if (totalActivity >= this.SOCIAL_ACTIVITY_THRESHOLD) {
        await this.notificationService.sendSocialActivityNotification(
          'activities',
          totalActivity
        );
        this.lastSocialCheck = now;
      }
    } catch (error) {
      console.error('Error checking social activity:', error);
    }
  }

  // Send reward boost notification
  async sendRewardBoostNotification(boostAmount: number, reason: string): Promise<void> {
    try {
      await this.notificationService.sendRewardBoostNotification(boostAmount, reason);
    } catch (error) {
      console.error('Error sending reward boost notification:', error);
    }
  }

  // Send achievement notification
  async sendAchievementNotification(achievement: string, reward?: string): Promise<void> {
    try {
      await this.notificationService.sendAchievementNotification(achievement, reward);
    } catch (error) {
      console.error('Error sending achievement notification:', error);
    }
  }

  // Send system update notification
  async sendSystemUpdateNotification(update: string): Promise<void> {
    try {
      await this.notificationService.sendSystemUpdateNotification(update);
    } catch (error) {
      console.error('Error sending system update notification:', error);
    }
  }

  // Check for daily reward notifications
  async checkDailyRewards(userEarnings: number, previousEarnings: number): Promise<void> {
    try {
      const increase = userEarnings - previousEarnings;
      
      // Notify if user earned significantly more than yesterday
      if (increase > previousEarnings * 0.5) { // 50% increase
        await this.sendRewardBoostNotification(
          Math.round((increase / previousEarnings) * 100),
          'Daily earnings boost!'
        );
      }
    } catch (error) {
      console.error('Error checking daily rewards:', error);
    }
  }

  // Check for milestone notifications
  async checkMilestones(userStats: any): Promise<void> {
    try {
      const { totalEarnings, daysActive, friendsCount, oauthConnections } = userStats;
      
      // Check for earning milestones
      if (totalEarnings >= 1000 && totalEarnings < 1001) {
        await this.sendAchievementNotification(
          'Earned 1,000 ADA!',
          '100 ADA bonus'
        );
      } else if (totalEarnings >= 10000 && totalEarnings < 10001) {
        await this.sendAchievementNotification(
          'Earned 10,000 ADA!',
          '1,000 ADA bonus'
        );
      }
      
      // Check for activity milestones
      if (daysActive === 7) {
        await this.sendAchievementNotification(
          '7 Days Active!',
          '50 ADA bonus'
        );
      } else if (daysActive === 30) {
        await this.sendAchievementNotification(
          '30 Days Active!',
          '200 ADA bonus'
        );
      }
      
      // Check for social milestones
      if (friendsCount === 10) {
        await this.sendAchievementNotification(
          '10 Friends Connected!',
          '25 ADA bonus'
        );
      } else if (friendsCount === 100) {
        await this.sendAchievementNotification(
          '100 Friends Connected!',
          '100 ADA bonus'
        );
      }
      
      // Check for OAuth milestones
      if (oauthConnections === 5) {
        await this.sendAchievementNotification(
          '5 OAuth Connections!',
          '50 ADA bonus'
        );
      } else if (oauthConnections === 20) {
        await this.sendAchievementNotification(
          '20 OAuth Connections!',
          '200 ADA bonus'
        );
      }
    } catch (error) {
      console.error('Error checking milestones:', error);
    }
  }

  // Send welcome notification for new users
  async sendWelcomeNotification(): Promise<void> {
    try {
      await this.notificationService.sendNotification({
        title: '🎉 Welcome to Cardano Wallet!',
        body: 'You\'re all set up! Start earning rewards by connecting your wallet and exploring the platform.',
        type: 'system_update',
        priority: 'high',
        data: { isWelcome: true, timestamp: Date.now() },
      });
    } catch (error) {
      console.error('Error sending welcome notification:', error);
    }
  }

  // Send maintenance notification
  async sendMaintenanceNotification(startTime: Date, endTime: Date): Promise<void> {
    try {
      const startStr = startTime.toLocaleString();
      const endStr = endTime.toLocaleString();
      
      await this.notificationService.sendNotification({
        title: '🔧 Scheduled Maintenance',
        body: `The app will be under maintenance from ${startStr} to ${endStr}. Some features may be unavailable.`,
        type: 'system_update',
        priority: 'medium',
        data: { 
          maintenance: true, 
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          timestamp: Date.now() 
        },
      });
    } catch (error) {
      console.error('Error sending maintenance notification:', error);
    }
  }

  // Send feature announcement
  async sendFeatureAnnouncement(feature: string, description: string): Promise<void> {
    try {
      await this.notificationService.sendNotification({
        title: `✨ New Feature: ${feature}`,
        body: description,
        type: 'system_update',
        priority: 'medium',
        data: { 
          feature: true, 
          featureName: feature,
          timestamp: Date.now() 
        },
      });
    } catch (error) {
      console.error('Error sending feature announcement:', error);
    }
  }

  // Reset all notification timers (useful for testing)
  resetTimers(): void {
    this.lastWalletCount = 0;
    this.lastPriceCheck = {};
    this.lastSocialCheck = Date.now();
    this.lastMarketCheck = Date.now();
  }
}

export default NotificationManager;
