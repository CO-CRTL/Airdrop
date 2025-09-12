import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import CardanoSettlementService from './CardanoSettlementService';
import MiningSystemService from './MiningSystemService';
import OnlineStatusService from './OnlineStatusService';

export interface DailyResetStatus {
  nextResetTime: string;
  timeUntilReset: {
    hours: number;
    minutes: number;
    seconds: number;
  };
  currentWindow: {
    start: string;
    end: string;
  };
  isResetDay: boolean;
}

class DailyResetService {
  private static instance: DailyResetService;
  private settlementService: CardanoSettlementService;
  private miningSystemService: MiningSystemService;
  private onlineStatusService: OnlineStatusService;
  private readonly RESET_HOUR = 2; // 02:00 UTC
  private readonly RESET_MINUTE = 0;
  private readonly RESET_SECOND = 0;

  private constructor() {
    this.settlementService = CardanoSettlementService.getInstance();
    this.miningSystemService = MiningSystemService;
    this.onlineStatusService = OnlineStatusService;
  }

  public static getInstance(): DailyResetService {
    if (!DailyResetService.instance) {
      DailyResetService.instance = new DailyResetService();
    }
    return DailyResetService.instance;
  }

  /**
   * Get the next reset time
   */
  public getNextResetTime(): Date {
    const now = new Date();
    const nextReset = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      this.RESET_HOUR,
      this.RESET_MINUTE,
      this.RESET_SECOND
    ));
    
    // If we've already passed today's reset time, set to tomorrow
    if (now.getUTCHours() >= this.RESET_HOUR) {
      nextReset.setUTCDate(nextReset.getUTCDate() + 1);
    }
    
    return nextReset;
  }

  /**
   * Get the current mining window
   */
  public getCurrentWindow(): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      this.RESET_HOUR,
      this.RESET_MINUTE,
      this.RESET_SECOND
    ));
    
    // If we're before today's reset time, set start to yesterday
    if (now.getUTCHours() < this.RESET_HOUR) {
      start.setUTCDate(start.getUTCDate() - 1);
    }
    
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    
    return { start, end };
  }

  /**
   * Get time until next reset
   */
  public getTimeUntilReset(): { hours: number; minutes: number; seconds: number } {
    const now = new Date();
    const nextReset = this.getNextResetTime();
    
    const diffMs = nextReset.getTime() - now.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return { hours, minutes, seconds };
  }

  /**
   * Check if it's time to reset
   */
  public isResetTime(): boolean {
    const now = new Date();
    return now.getUTCHours() === this.RESET_HOUR && 
           now.getUTCMinutes() === this.RESET_MINUTE;
  }

  /**
   * Get daily reset status
   */
  public getDailyResetStatus(): DailyResetStatus {
    const nextReset = this.getNextResetTime();
    const timeUntilReset = this.getTimeUntilReset();
    const { start, end } = this.getCurrentWindow();
    
    return {
      nextResetTime: nextReset.toISOString(),
      timeUntilReset,
      currentWindow: {
        start: start.toISOString(),
        end: end.toISOString()
      },
      isResetDay: this.isResetTime()
    };
  }

  /**
   * Perform daily reset operations
   * This should be called by a scheduled Lambda function at 02:00 UTC
   */
  public async performDailyReset(): Promise<boolean> {
    try {
      console.log('Performing daily reset operations...');
      
      const today = new Date().toISOString().split('T')[0];
      
      // 1. Process settlement for yesterday's mining sessions
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      const settlementResult = await this.settlementService.processDailySettlement(yesterdayStr);
      console.log('Settlement result:', settlementResult);
      
      // 2. Reset daily streaks for users who didn't mine yesterday
      await this.resetInactiveStreaks(yesterdayStr);
      
      // 3. Update global stats
      await this.updateGlobalStats(today);
      
      console.log('Daily reset completed successfully');
      return true;
    } catch (error) {
      console.error('Error performing daily reset:', error);
      return false;
    }
  }

  /**
   * Reset streaks for users who didn't mine yesterday
   */
  private async resetInactiveStreaks(date: string): Promise<void> {
    try {
      // Get all users
      const { data: allUsers } = await client.models.User.list();
      
      // Get users who mined yesterday
      const { data: activeUsers } = await client.models.MiningVerification.list({
        filter: {
          date: { eq: date },
          isVerified: { eq: true }
        }
      });
      
      const activeUserIds = activeUsers.map(u => u.userId);
      
      // Reset streaks for inactive users
      for (const user of allUsers) {
        if (!activeUserIds.includes(user.id)) {
          // Get user's streak
          const { data: streaks } = await client.models.DailyStreak.list({
            filter: { userId: { eq: user.id } }
          });
          
          if (streaks.length > 0) {
            // Reset streak to 0
            await client.models.DailyStreak.update({
              id: streaks[0].id,
              currentStreak: 0,
              lastActiveDate: date
            });
          }
        }
      }
    } catch (error) {
      console.error('Error resetting inactive streaks:', error);
    }
  }

  /**
   * Update global stats
   */
  private async updateGlobalStats(date: string): Promise<void> {
    try {
      // Get total active users for yesterday
      const { data: activeUsers } = await client.models.MiningVerification.list({
        filter: {
          date: { eq: date },
          isVerified: { eq: true }
        }
      });
      
      // Calculate total CO earned
      let totalCO = 0;
      for (const user of activeUsers) {
        totalCO += user.coEarned || 0;
      }
      
      // Get current global stats
      const { data: globalStats } = await client.models.GlobalStats.list({
        limit: 1
      });
      
      if (globalStats.length > 0) {
        // Update global stats
        await client.models.GlobalStats.update({
          id: globalStats[0].id,
          dailyActiveUsers: activeUsers.length,
          dailyCOGenerated: totalCO,
          totalCOCirculating: (globalStats[0].totalCOCirculating || 0) + totalCO,
          lastUpdated: new Date().toISOString()
        });
      } else {
        // Create new global stats
        await client.models.GlobalStats.create({
          dailyActiveUsers: activeUsers.length,
          dailyCOGenerated: totalCO,
          totalCOCirculating: totalCO,
          totalNewUsers: activeUsers.length,
          lastUpdated: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error updating global stats:', error);
    }
  }

  /**
   * Schedule the next daily reset
   * This is used in the app to schedule a local notification
   */
  public scheduleNextReset(): void {
    try {
      const nextReset = this.getNextResetTime();
      const timeUntilReset = this.getTimeUntilReset();
      
      console.log('Next reset scheduled for:', nextReset.toISOString());
      console.log('Time until reset:', timeUntilReset);
      
      // In a real implementation, this would schedule a local notification
      // or set up a timer to refresh the app at reset time
    } catch (error) {
      console.error('Error scheduling next reset:', error);
    }
  }
}

export default DailyResetService.getInstance();
