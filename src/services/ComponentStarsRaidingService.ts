/**
 * ComponentStarsRaidingService
 * Manages component display system for earning stars and raiding capabilities
 * Components can be displayed to earn more stars and unlock raiding features
 */

import { generateClient } from 'aws-amplify/data';
import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';

export interface ComponentDisplay {
  id: string;
  userId: string;
  componentId: string;
  componentType: 'mint' | 'message' | 'quote' | 'custom' | 'content' | 'widget_screen' | 'data_point';
  starsEarned: number;
  raidingCapability: number; // 0-100, unlocks raiding features
  displayedAt: Date;
  metadata?: {
    quote?: string;
    mintHash?: string;
    messageId?: string;
    contentId?: string;
    widgetScreenId?: string;
    dataPointId?: string;
    creativeCreation?: boolean; // For creative creations
  };
}

export interface ComponentReward {
  stars: number;
  raidingPoints: number;
  unlockedFeatures: string[];
}

export default class ComponentStarsRaidingService {
  private static instance: ComponentStarsRaidingService;

  static getInstance(): ComponentStarsRaidingService {
    if (!ComponentStarsRaidingService.instance) {
      ComponentStarsRaidingService.instance = new ComponentStarsRaidingService();
    }
    return ComponentStarsRaidingService.instance;
  }

  /**
   * Display a component (mint, message, quote) to earn stars and raiding capabilities
   */
  async displayComponent(
    userId: string,
    componentType: ComponentDisplay['componentType'],
    metadata?: ComponentDisplay['metadata']
  ): Promise<{ success: boolean; reward?: ComponentReward; error?: string }> {
    try {
      const componentId = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Calculate rewards based on component type
      const reward = this.calculateReward(componentType, metadata);
      
      // Create component display record
      const display: ComponentDisplay = {
        id: componentId,
        userId,
        componentId,
        componentType,
        starsEarned: reward.stars,
        raidingCapability: reward.raidingPoints,
        displayedAt: new Date(),
        metadata,
      };

      // Store component display (would integrate with database)
      // For now, we'll log it
      console.log('Component displayed:', display);

      // Update user's total stars and raiding capability
      await this.updateUserStats(userId, reward);

      return { success: true, reward };
    } catch (error) {
      console.error('Error displaying component:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to display component',
      };
    }
  }

  /**
   * Calculate rewards for displaying a component
   * Stars are given by people for posting content or custom widget screens about creative creations
   * Stars are applied to data points, custom widget screens, and components
   */
  private calculateReward(
    componentType: ComponentDisplay['componentType'],
    metadata?: ComponentDisplay['metadata']
  ): ComponentReward {
    let stars = 0;
    let raidingPoints = 0;
    const unlockedFeatures: string[] = [];

    switch (componentType) {
      case 'mint':
        // Minting components give more stars
        stars = 5;
        raidingPoints = 10;
        unlockedFeatures.push('mint_raiding');
        break;
      case 'message':
        // Messages give moderate rewards
        stars = 3;
        raidingPoints = 5;
        unlockedFeatures.push('message_raiding');
        break;
      case 'quote':
        // Quotes from minted messages give bonus
        stars = 4;
        raidingPoints = 8;
        unlockedFeatures.push('quote_raiding');
        if (metadata?.mintHash) {
          stars += 2; // Bonus for minted quotes
          raidingPoints += 5;
        }
        break;
      case 'content':
        // Content about creative creations - stars given by people
        stars = metadata?.creativeCreation ? 4 : 2;
        raidingPoints = metadata?.creativeCreation ? 7 : 3;
        unlockedFeatures.push('content_raiding');
        break;
      case 'widget_screen':
        // Custom widget screens about creative creations
        stars = metadata?.creativeCreation ? 5 : 3;
        raidingPoints = metadata?.creativeCreation ? 8 : 4;
        unlockedFeatures.push('widget_screen_raiding');
        break;
      case 'data_point':
        // Data points can receive stars
        stars = 1;
        raidingPoints = 2;
        unlockedFeatures.push('data_point_raiding');
        break;
      case 'custom':
        // Custom components give variable rewards
        stars = 2;
        raidingPoints = 3;
        break;
    }

    return { stars, raidingPoints, unlockedFeatures };
  }

  /**
   * Give stars to a component (called by people viewing content/widget screens)
   */
  async giveStars(
    userId: string,
    targetId: string,
    targetType: 'content' | 'widget_screen' | 'data_point' | 'component',
    stars: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Record star given
      console.log(`User ${userId} gave ${stars} stars to ${targetType} ${targetId}`);
      
      // Update target's star count
      // TODO: Integrate with database to track stars per target
      
      return { success: true };
    } catch (error) {
      console.error('Error giving stars:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to give stars',
      };
    }
  }

  /**
   * Update user's total stars and raiding capability
   */
  private async updateUserStats(userId: string, reward: ComponentReward): Promise<void> {
    try {
      // TODO: Integrate with user stats service
      // This would update the user's total stars and raiding capability
      console.log(`Updating stats for user ${userId}:`, reward);
    } catch (error) {
      console.error('Error updating user stats:', error);
    }
  }

  /**
   * Get user's total stars and raiding capability
   */
  async getUserStats(userId: string): Promise<{
    totalStars: number;
    totalRaidingCapability: number;
    unlockedFeatures: string[];
  }> {
    try {
      // TODO: Fetch from database
      // For now, return mock data
      return {
        totalStars: 0,
        totalRaidingCapability: 0,
        unlockedFeatures: [],
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        totalStars: 0,
        totalRaidingCapability: 0,
        unlockedFeatures: [],
      };
    }
  }

  /**
   * Get all components displayed by user
   */
  async getUserComponents(userId: string): Promise<ComponentDisplay[]> {
    try {
      // TODO: Fetch from database
      return [];
    } catch (error) {
      console.error('Error getting user components:', error);
      return [];
    }
  }

  /**
   * Check if user can raid (has enough raiding capability)
   */
  async canRaid(userId: string, requiredCapability: number = 50): Promise<boolean> {
    try {
      const stats = await this.getUserStats(userId);
      return stats.totalRaidingCapability >= requiredCapability;
    } catch (error) {
      console.error('Error checking raid capability:', error);
      return false;
    }
  }
}

