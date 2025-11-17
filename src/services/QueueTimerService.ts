/**
 * Queue Timer Service
 * 
 * Manages 24-hour timers for queues:
 * - Main queue has a 24-hour timer
 * - Main queue becomes available when allocated queue timers are possible
 * - Tracks individual queue timers
 * - Provides timer status for UI display
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import CustomQueueService from './CustomQueueService';
import FairAirdropQueueService from './FairAirdropQueueService';

export interface QueueTimer {
  queueId: string;
  queueName: string;
  isMainQueue: boolean;
  isAllocated: boolean; // Part of allocated section
  lastJoinTime: Date | null;
  timerDurationMs: number; // 24 hours = 24 * 60 * 60 * 1000
  isReady: boolean; // Timer has expired, queue is ready
  timeRemainingMs: number; // Time left until ready
}

export interface MainQueueTimerStatus {
  isReady: boolean;
  timeRemainingMs: number;
  rainbowColorIndex: number; // Current rainbow color (0-6 for 7 colors)
  allocatedQueuesReady: number; // Number of allocated queues that are ready
  totalAllocatedQueues: number;
}

class QueueTimerService {
  private static instance: QueueTimerService;
  private readonly TIMER_STORAGE_KEY = 'queue_timers';
  private readonly MAIN_QUEUE_TIMER_KEY = 'main_queue_timer';
  private readonly TIMER_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
  private readonly RAINBOW_COLORS = [
    '#FF0000', // Red
    '#FF7F00', // Orange
    '#FFFF00', // Yellow
    '#00FF00', // Green
    '#0000FF', // Blue
    '#4B0082', // Indigo
    '#9400D3'  // Violet
  ];
  
  private timers: Map<string, QueueTimer> = new Map();
  private rainbowColorIndex: number = 0;
  private lastColorRotation: Date = new Date();

  private constructor() {
    this.loadTimers();
    this.startColorRotation();
  }

  public static getInstance(): QueueTimerService {
    if (!QueueTimerService.instance) {
      QueueTimerService.instance = new QueueTimerService();
    }
    return QueueTimerService.instance;
  }

  /**
   * Record a join time for a queue (when user joins)
   */
  async recordJoinTime(queueId: string, queueName: string, walletAddress: string, isMainQueue: boolean = false, isAllocated: boolean = false): Promise<void> {
    try {
      const now = new Date();
      
      const timer: QueueTimer = {
        queueId,
        queueName,
        isMainQueue,
        isAllocated,
        lastJoinTime: now,
        timerDurationMs: this.TIMER_DURATION_MS,
        isReady: false,
        timeRemainingMs: this.TIMER_DURATION_MS
      };

      this.timers.set(queueId, timer);
      await this.saveTimers();
    } catch (error) {
      console.error('Error recording join time:', error);
    }
  }

  /**
   * Get timer status for a specific queue
   */
  async getQueueTimer(queueId: string, walletAddress: string): Promise<QueueTimer | null> {
    try {
      // Check if timer exists
      let timer = this.timers.get(queueId);
      
      if (!timer) {
        // Try to get last join time from queue service
        const customQueueService = CustomQueueService.getInstance();
        const queue = customQueueService.getQueue(queueId);
        
        if (queue) {
          const entries = customQueueService.getQueueEntries(queueId);
          const userEntry = entries.find(e => e.walletAddress === walletAddress);
          
          if (userEntry) {
            await this.recordJoinTime(
              queueId,
              queue.name,
              walletAddress,
              queueId === customQueueService.getMainQueueId(),
              false // TODO: Check if allocated
            );
            timer = this.timers.get(queueId);
          }
        }
      }

      if (!timer) return null;

      // Update timer status
      const now = new Date();
      if (timer.lastJoinTime) {
        const timeSinceJoin = now.getTime() - timer.lastJoinTime.getTime();
        timer.timeRemainingMs = Math.max(0, this.TIMER_DURATION_MS - timeSinceJoin);
        timer.isReady = timer.timeRemainingMs === 0;
      } else {
        timer.isReady = true;
        timer.timeRemainingMs = 0;
      }

      return timer;
    } catch (error) {
      console.error('Error getting queue timer:', error);
      return null;
    }
  }

  /**
   * Get main queue timer status with rainbow color
   */
  async getMainQueueTimerStatus(walletAddress: string): Promise<MainQueueTimerStatus> {
    try {
      const customQueueService = CustomQueueService.getInstance();
      const mainQueueId = customQueueService.getMainQueueId();
      
      // If no custom main queue, use default FairAirdropQueueService
      let mainQueueTimer: QueueTimer | null = null;
      
      if (mainQueueId) {
        mainQueueTimer = await this.getQueueTimer(mainQueueId, walletAddress);
      } else {
        // Default main queue - check if timer exists
        const defaultTimer = this.timers.get('main_queue_default');
        if (defaultTimer) {
          mainQueueTimer = defaultTimer;
        } else {
          // No timer yet - user hasn't joined or timer hasn't been recorded
          // Timer will be created when user joins via FairAirdropQueueService.addToQueue
          // For now, return null (queue is ready if no timer exists)
          mainQueueTimer = null;
        }
      }

      // Get allocated queues
      const allocatedQueues = Array.from(this.timers.values()).filter(t => t.isAllocated);
      const allocatedQueuesReady = allocatedQueues.filter(t => {
        const now = new Date();
        if (!t.lastJoinTime) return true;
        const timeSinceJoin = now.getTime() - t.lastJoinTime.getTime();
        return timeSinceJoin >= this.TIMER_DURATION_MS;
      }).length;

      // Main queue is ready if:
      // 1. No timer exists (user hasn't joined yet), OR
      // 2. Its own 24-hour timer has expired, OR
      // 3. Any allocated queue timer is ready
      const mainQueueReady = !mainQueueTimer || mainQueueTimer.isReady || allocatedQueuesReady > 0;

      // Calculate time remaining
      let timeRemainingMs = 0;
      if (mainQueueTimer && mainQueueTimer.lastJoinTime) {
        const now = new Date();
        const timeSinceJoin = now.getTime() - mainQueueTimer.lastJoinTime.getTime();
        timeRemainingMs = Math.max(0, this.TIMER_DURATION_MS - timeSinceJoin);
      }

      // If allocated queues are ready, main queue is ready (no time remaining)
      if (allocatedQueuesReady > 0 && timeRemainingMs > 0) {
        timeRemainingMs = 0;
      }
      
      // If no timer exists, queue is ready
      if (!mainQueueTimer) {
        timeRemainingMs = 0;
      }

      return {
        isReady: mainQueueReady,
        timeRemainingMs,
        rainbowColorIndex: this.rainbowColorIndex,
        allocatedQueuesReady,
        totalAllocatedQueues: allocatedQueues.length
      };
    } catch (error) {
      console.error('Error getting main queue timer status:', error);
      return {
        isReady: false,
        timeRemainingMs: this.TIMER_DURATION_MS,
        rainbowColorIndex: 0,
        allocatedQueuesReady: 0,
        totalAllocatedQueues: 0
      };
    }
  }

  /**
   * Get all queue timers for a user
   */
  async getAllQueueTimers(walletAddress: string): Promise<QueueTimer[]> {
    try {
      const timers: QueueTimer[] = [];
      
      // Get main queue timer
      const mainQueueStatus = await this.getMainQueueTimerStatus(walletAddress);
      const customQueueService = CustomQueueService.getInstance();
      const mainQueueId = customQueueService.getMainQueueId();
      
      if (mainQueueId) {
        const mainTimer = await this.getQueueTimer(mainQueueId, walletAddress);
        if (mainTimer) {
          timers.push(mainTimer);
        }
      }

      // Get all other queue timers
      for (const [queueId, timer] of this.timers.entries()) {
        if (queueId !== mainQueueId) {
          const updatedTimer = await this.getQueueTimer(queueId, walletAddress);
          if (updatedTimer) {
            timers.push(updatedTimer);
          }
        }
      }

      return timers;
    } catch (error) {
      console.error('Error getting all queue timers:', error);
      return [];
    }
  }

  /**
   * Get rainbow color for main queue ready state
   */
  getRainbowColor(index?: number): string {
    const colorIndex = index !== undefined ? index : this.rainbowColorIndex;
    return this.RAINBOW_COLORS[colorIndex % this.RAINBOW_COLORS.length];
  }

  /**
   * Rotate rainbow color (called when allocation changes)
   */
  rotateRainbowColor(): void {
    this.rainbowColorIndex = (this.rainbowColorIndex + 1) % this.RAINBOW_COLORS.length;
    this.lastColorRotation = new Date();
  }

  /**
   * Start automatic color rotation
   */
  private startColorRotation(): void {
    // Rotate color every time an allocation changes
    // This will be called externally when allocations change
  }

  /**
   * Format time remaining as human-readable string
   */
  formatTimeRemaining(ms: number): string {
    if (ms <= 0) return 'Ready';
    
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Format exact time remaining for hover tooltip
   */
  formatExactTimeRemaining(ms: number): string {
    if (ms <= 0) return 'Ready now';
    
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  /**
   * Check if main queue is available (24h timer expired or allocated queues ready)
   */
  async isMainQueueAvailable(walletAddress: string): Promise<boolean> {
    const status = await this.getMainQueueTimerStatus(walletAddress);
    return status.isReady;
  }

  private async loadTimers(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.TIMER_STORAGE_KEY);
      if (stored) {
        const timers = JSON.parse(stored);
        timers.forEach((t: any) => {
          this.timers.set(t.queueId, {
            ...t,
            lastJoinTime: t.lastJoinTime ? new Date(t.lastJoinTime) : null
          });
        });
      }
    } catch (error) {
      console.error('Error loading timers:', error);
    }
  }

  private async saveTimers(): Promise<void> {
    try {
      const timers = Array.from(this.timers.values()).map(t => ({
        ...t,
        lastJoinTime: t.lastJoinTime?.toISOString() || null
      }));
      await AsyncStorage.setItem(this.TIMER_STORAGE_KEY, JSON.stringify(timers));
    } catch (error) {
      console.error('Error saving timers:', error);
    }
  }
}

export default QueueTimerService;

