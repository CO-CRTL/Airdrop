import { Platform } from 'react-native';
import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import { client } from '../aws-config';
import { clickBatchingService } from './ClickBatchingService';

export interface ClickData {
  timestamp: string;
  userId: string;
  type: 'ad' | 'mining' | 'claim';
  metadata?: Record<string, any>;
}

class ClickService {
  private static instance: ClickService;
  private clickCount: number = 0;
  private lastClickTime: number = 0;
  private clickCooldown: number = 1000; // 1 second cooldown
  private pendingClicks: number = 0; // Track clicks that haven't been bundled yet between clicks

  private constructor() {}

  public static getInstance(): ClickService {
    if (!ClickService.instance) {
      ClickService.instance = new ClickService();
    }
    return ClickService.instance;
  }

  public async recordClick(type: ClickData['type'], metadata?: Record<string, any>): Promise<ClickData | null> {
    const now = Date.now();
    
    // Check cooldown
    if (now - this.lastClickTime < this.clickCooldown) {
      return null;
    }

    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      this.clickCount++;
      this.pendingClicks++;
      this.lastClickTime = now;

      // For mining clicks, use batching system for cost efficiency
      if (type === 'mining') {
        await clickBatchingService.addClick(user.userId);
      } else {
        // For non-mining clicks (ads, claims), still record individually
        const clickData: ClickData = {
          timestamp: new Date().toISOString(),
          userId: user.userId,
          type,
          metadata
        };

        await client.models.ClickData.create({
          userId: user.userId,
          type,
          timestamp: clickData.timestamp,
          metadata: metadata ? JSON.stringify(metadata) : null
        });

        return clickData;
      }

      return {
        timestamp: new Date().toISOString(),
        userId: user.userId,
        type,
        metadata
      };
    } catch (error) {
      console.error('Error recording click:', error);
      return null;
    }
  }

  // New method for bundling clicks to reduce database records
  public async recordBundledClicks(type: ClickData['type'], clickCount: number, metadata?: Record<string, any>): Promise<ClickData | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const clickData: ClickData = {
        timestamp: new Date().toISOString(),
        userId: user.userId,
        type,
        metadata: {
          ...metadata,
          bundledClickCount: clickCount,
          bundledAt: new Date().toISOString()
        }
      };

      // Store single bundled click record instead of individual clicks
      await client.models.ClickData.create({
        userId: user.userId,
        type,
        timestamp: clickData.timestamp,
        metadata: JSON.stringify(clickData.metadata)
      });

      return clickData;
    } catch (error) {
      console.error('Error recording bundled clicks:', error);
      return null;
    }
  }

  public getClickCount(): number {
    return this.clickCount;
  }

  public getPendingClicks(): number {
    return this.pendingClicks;
  }

  // Get batching progress for mining clicks
  public getBatchingProgress(): { clickCount: number; progress: number } {
    return {
      clickCount: clickBatchingService.getCurrentClickCount(),
      progress: clickBatchingService.getBatchProgress()
    };
  }

  // Force submit any pending mining click batches
  public async forceSubmitBatches(): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (user) {
        await clickBatchingService.forceSubmitBatch(user.userId);
      }
    } catch (error) {
      console.error('Error force submitting batches:', error);
    }
  }

  // Method to bundle remaining clicks when user logs out or app closes
  public async bundleRemainingClicks(type: ClickData['type'] = 'mining', clickCount: number, metadata?: Record<string, any>): Promise<void> {
    if (clickCount > 0) {
      try {
        await this.recordBundledClicks(type, clickCount, {
          ...metadata,
          bundledAt: new Date().toISOString(),
          reason: 'app_close_or_logout'
        });
        this.pendingClicks = Math.max(0, this.pendingClicks - clickCount); // Reset pending clicks
      } catch (error) {
        console.error('Error bundling remaining clicks:', error);
      }
    }
  }

  public resetClickCount() {
    this.clickCount = 0;
    this.pendingClicks = 0;
  }

  // Method to handle app state changes and ensure bundling happens
  public async handleAppStateChange(nextAppState: string): Promise<void> {
    if (nextAppState === 'background' || nextAppState === 'inactive') {
      // Bundle any pending clicks when app goes to background
      if (this.pendingClicks > 0) {
        try {
          await this.recordBundledClicks('mining', this.pendingClicks, {
            bundledAt: new Date().toISOString(),
            reason: 'app_background',
            appState: nextAppState
          });
          this.pendingClicks = 0; // Reset after bundling
        } catch (error) {
          console.error('Error bundling clicks on app state change:', error);
        }
      }
    }
  }

  // Recovery method to check for unbundled clicks on app start
  public async recoverUnbundledClicks(): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return;
      }

      // Check if there are any recent unbundled clicks (within last hour)
      const oneHourAgo = new Date();
      oneHourAgo.setHours(oneHourAgo.getHours() - 1);

      const { data: recentClicks } = await client.models.ClickData.list({
        filter: { 
          userId: { eq: user.userId },
          timestamp: { ge: oneHourAgo.toISOString() }
        }
      });

      // Count individual clicks (not bundled ones)
      const individualClicks = recentClicks.filter(click => 
        !click.metadata || 
        !JSON.parse(click.metadata || '{}').bundledClickCount
      );

      if (individualClicks.length > 0) {
        console.log(`Found ${individualClicks.length} unbundled clicks, bundling them...`);
        
        // Bundle the individual clicks
        await this.recordBundledClicks('mining', individualClicks.length, {
          bundledAt: new Date().toISOString(),
          reason: 'recovery_bundling',
          recoveredFrom: individualClicks.length
        });

        // Delete the individual click records
        for (const click of individualClicks) {
          try {
            await client.models.ClickData.delete({ id: click.id });
          } catch (error) {
            console.error(`Error deleting recovered click ${click.id}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('Error recovering unbundled clicks:', error);
    }
  }

  // Cleanup method to remove old ClickData records (older than 30 days)
  public async cleanupOldClickData(daysOld: number = 30): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      // Get all ClickData records for the user
      const { data: allClicks } = await client.models.ClickData.list({
        filter: { userId: { eq: user.userId } }
      });

      // Filter old records
      const oldClicks = allClicks.filter(click => 
        new Date(click.timestamp) < cutoffDate
      );

      // Delete old records
      let deletedCount = 0;
      for (const click of oldClicks) {
        try {
          await client.models.ClickData.delete({ id: click.id });
          deletedCount++;
        } catch (error) {
          console.error(`Error deleting click record ${click.id}:`, error);
        }
      }

      console.log(`Cleaned up ${deletedCount} old ClickData records`);
      return deletedCount;
    } catch (error) {
      console.error('Error cleaning up old click data:', error);
      return 0;
    }
  }

  public setClickCooldown(milliseconds: number) {
    this.clickCooldown = milliseconds;
  }

  public async getUserClicks(userId: string, type?: ClickData['type']): Promise<ClickData[]> {
    try {
      const filter: any = { userId: { eq: userId } };
      if (type) {
        filter.type = { eq: type };
      }

      const { data: clicks } = await client.models.ClickData.list({ filter });

      return clicks.map(click => ({
        timestamp: click.timestamp,
        userId: click.userId,
        type: click.type as ClickData['type'],
        metadata: click.metadata ? JSON.parse(click.metadata) : undefined
      }));
    } catch (error) {
      console.error('Error fetching user clicks:', error);
      return [];
    }
  }
}

export default ClickService.getInstance(); 