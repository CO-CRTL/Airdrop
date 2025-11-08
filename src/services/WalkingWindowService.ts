/**
 * WalkingWindowService - 24-hour rolling windows based on wallet creation
 * Everyone's on their own time (athlete-style maintenance)
 * Window starts from wallet creation time, not calendar days
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface WalkingWindow {
  windowNumber: number;
  windowStart: Date;
  windowEnd: Date;
  steps: number;
  qpEarned: number;
  qpPerStep: number;
  isActive: boolean;
}

export default class WalkingWindowService {
  private static instance: WalkingWindowService;
  
  private constructor() {}
  
  public static getInstance(): WalkingWindowService {
    if (!WalkingWindowService.instance) {
      WalkingWindowService.instance = new WalkingWindowService();
    }
    return WalkingWindowService.instance;
  }

  /**
   * Get wallet creation time for user
   */
  private async getWalletCreationTime(userId: string): Promise<Date> {
    try {
      // Query user's earliest wallet connection
      const connections = await client.models.WalletConnectionLog.list({
        filter: { userId: { eq: userId } },
        limit: 1,
        sortDirection: 'ASC'
      });
      
      if (connections.data && connections.data.length > 0) {
        const earliestConnection = connections.data[0];
        if (earliestConnection.connectedAt) {
          return new Date(earliestConnection.connectedAt);
        }
      }
      
      // Fallback to current time
      return new Date();
    } catch (error) {
      console.error('Error getting wallet creation time:', error);
      return new Date();
    }
  }

  /**
   * Get current 24-hour window for user
   * Window starts from wallet creation time
   */
  async getCurrentWindow(userId: string): Promise<WalkingWindow> {
    try {
      const walletCreationTime = await this.getWalletCreationTime(userId);
      const now = new Date();
      
      // Calculate which window we're in
      const timeSinceCreation = now.getTime() - walletCreationTime.getTime();
      const windowNumber = Math.floor(timeSinceCreation / (24 * 60 * 60 * 1000));
      const windowStart = new Date(walletCreationTime.getTime() + (windowNumber * 24 * 60 * 60 * 1000));
      const windowEnd = new Date(windowStart.getTime() + (24 * 60 * 60 * 1000));
      
      // Get steps for this window
      const steps = await this.getStepsForWindow(userId, windowStart);
      
      // Calculate QP (1-3 per step, caps at 30,000)
      const stepQP = this.calculateStepQP(steps);
      
      const isActive = now >= windowStart && now < windowEnd;
      
      return {
        windowNumber,
        windowStart,
        windowEnd,
        steps,
        qpEarned: stepQP.totalQP,
        qpPerStep: stepQP.qpPerStep,
        isActive
      };
    } catch (error) {
      console.error('Error getting current window:', error);
      throw error;
    }
  }

  /**
   * Calculate QP from steps with progressive boost
   * - 1 QP per step (starts at 1)
   * - Progressively increases to 3 QP per step
   * - Caps at 30,000 steps (3 QP per step max)
   */
  private calculateStepQP(steps: number): { qpPerStep: number; totalQP: number } {
    const maxSteps = 30000;
    const cappedSteps = Math.min(steps, maxSteps);
    
    // Calculate QP per step (1 to 3)
    const qpPerStep = cappedSteps === 0 ? 1 : 1 + (cappedSteps / maxSteps) * 2;
    
    // Total QP = steps * qpPerStep
    const totalQP = Math.floor(cappedSteps * qpPerStep);
    
    return { qpPerStep, totalQP };
  }

  /**
   * Get steps for a specific window
   */
  private async getStepsForWindow(userId: string, windowStart: Date): Promise<number> {
    try {
      // Query database for steps in this window
      // Store window identifier: userId_windowNumber
      const windowNumber = Math.floor((windowStart.getTime() - (await this.getWalletCreationTime(userId)).getTime()) / (24 * 60 * 60 * 1000));
      const windowKey = `walking_${userId}_${windowNumber}`;
      
      // In production, query from database table for walking windows
      // For now, return 0 (will be stored when steps are recorded)
      return 0;
    } catch (error) {
      console.error('Error getting steps for window:', error);
      return 0;
    }
  }

  /**
   * Update steps for a window
   */
  async updateWindowSteps(userId: string, windowStart: Date, steps: number): Promise<void> {
    try {
      const walletCreationTime = await this.getWalletCreationTime(userId);
      const windowNumber = Math.floor((windowStart.getTime() - walletCreationTime.getTime()) / (24 * 60 * 60 * 1000));
      const windowKey = `walking_${userId}_${windowNumber}`;
      
      // In production, store in database table for walking windows
      // For now, this is a placeholder
    } catch (error) {
      console.error('Error updating window steps:', error);
    }
  }

  /**
   * Get all windows for user (history)
   */
  async getWindowHistory(userId: string, limit: number = 30): Promise<WalkingWindow[]> {
    try {
      const walletCreationTime = await this.getWalletCreationTime(userId);
      const now = new Date();
      const timeSinceCreation = now.getTime() - walletCreationTime.getTime();
      const totalWindows = Math.floor(timeSinceCreation / (24 * 60 * 60 * 1000));
      
      const windows: WalkingWindow[] = [];
      const startWindow = Math.max(0, totalWindows - limit);
      
      for (let i = startWindow; i <= totalWindows; i++) {
        const windowStart = new Date(walletCreationTime.getTime() + (i * 24 * 60 * 60 * 1000));
        const windowEnd = new Date(windowStart.getTime() + (24 * 60 * 60 * 1000));
        const steps = await this.getStepsForWindow(userId, windowStart);
        const stepQP = this.calculateStepQP(steps);
        
        windows.push({
          windowNumber: i,
          windowStart,
          windowEnd,
          steps,
          qpEarned: stepQP.totalQP,
          qpPerStep: stepQP.qpPerStep,
          isActive: now >= windowStart && now < windowEnd
        });
      }
      
      return windows;
    } catch (error) {
      console.error('Error getting window history:', error);
      return [];
    }
  }
}


