import { Platform } from 'react-native';
import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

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
  private clickCooldown: number = 1000; // 1 second cooldown between clicks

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
      this.lastClickTime = now;

      const clickData: ClickData = {
        timestamp: new Date().toISOString(),
        userId: user.userId,
        type,
        metadata
      };

      // Store click data in Amplify
      await client.models.ClickData.create({
        userId: user.userId,
        type,
        timestamp: clickData.timestamp,
        metadata: metadata ? JSON.stringify(metadata) : null
      });

      return clickData;
    } catch (error) {
      console.error('Error recording click:', error);
      return null;
    }
  }

  public getClickCount(): number {
    return this.clickCount;
  }

  public resetClickCount() {
    this.clickCount = 0;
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