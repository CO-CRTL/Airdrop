import { generateClient } from 'aws-amplify/data';
import { type Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

interface ClickBatchData {
  userId: string;
  clickCount: number;
  startTime: Date;
  endTime: Date;
}

class ClickBatchingService {
  private clickCount = 0;
  private batchStartTime: Date | null = null;
  private readonly BATCH_SIZE = 1000;
  private readonly BATCH_TIMEOUT = 5 * 60 * 1000; // 5 minutes
  private timeoutId: NodeJS.Timeout | null = null;

  constructor() {
    this.loadStoredClicks();
  }

  private async loadStoredClicks() {
    try {
      const stored = await AsyncStorage.getItem('clickCount');
      if (stored) {
        this.clickCount = parseInt(stored, 10);
      }
    } catch (error) {
      console.error('Error loading stored clicks:', error);
    }
  }

  private async saveClickCount() {
    try {
      await AsyncStorage.setItem('clickCount', this.clickCount.toString());
    } catch (error) {
      console.error('Error saving click count:', error);
    }
  }

  async addClick(userId: string): Promise<void> {
    this.clickCount++;
    await this.saveClickCount();

    if (this.batchStartTime === null) {
      this.batchStartTime = new Date();
    }

    // Check if we've reached the batch size
    if (this.clickCount >= this.BATCH_SIZE) {
      this.submitBatch(userId);
    } else {
      // Set timeout to submit batch even if not full
      this.resetTimeout(() => this.submitBatch(userId));
    }
  }

  private resetTimeout(callback: () => void) {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    this.timeoutId = setTimeout(callback, this.BATCH_TIMEOUT);
  }

  private async submitBatch(userId: string) {
    if (this.clickCount === 0 || this.batchStartTime === null) {
      return;
    }

    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const endTime = new Date();

    try {
      // Create the click batch record
      await client.models.ClickBatch.create({
        userId: [userId],
        batchId: [batchId],
        clickCount: [this.clickCount.toString()],
        startTime: [this.batchStartTime.toISOString()],
        endTime: [endTime.toISOString()],
        isVerified: [false.toString()], // Will be verified by backend
      });

      // Reset counters
      this.clickCount = 0;
      this.batchStartTime = null;
      this.saveClickCount();

      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }

      console.log(`Submitted click batch: ${batchId} with ${this.clickCount} clicks`);
    } catch (error) {
      console.error('Failed to submit click batch:', error);
      // Keep the clicks for retry
    }
  }

  // Force submit current batch (for app close, etc.)
  async forceSubmitBatch(userId: string) {
    if (this.clickCount > 0 && this.batchStartTime) {
      await this.submitBatch(userId);
    }
  }

  // Get current click count for display
  getCurrentClickCount(): number {
    return this.clickCount;
  }

  // Get progress towards next batch
  getBatchProgress(): number {
    return (this.clickCount / this.BATCH_SIZE) * 100;
  }
}

export const clickBatchingService = new ClickBatchingService();
