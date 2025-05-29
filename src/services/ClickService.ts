import { Platform } from 'react-native';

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

  public recordClick(type: ClickData['type'], metadata?: Record<string, any>): ClickData | null {
    const now = Date.now();
    
    // Check cooldown
    if (now - this.lastClickTime < this.clickCooldown) {
      return null;
    }

    this.clickCount++;
    this.lastClickTime = now;

    return {
      timestamp: new Date().toISOString(),
      userId: '', // This will be set by the caller
      type,
      metadata
    };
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
}

export default ClickService.getInstance(); 