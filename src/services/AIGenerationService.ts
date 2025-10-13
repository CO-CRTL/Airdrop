import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface AIGenerationPlan {
  id: string;
  name: string;
  type: 'active' | 'pay_as_you_go' | 'monthly' | 'yearly_360';
  priceADA: number;
  imagePoints: number;
  videoPoints: number;
  duration: number; // in days, 0 for pay-as-you-go
  maxConcurrentGenerations: number;
  features: string[];
}

export interface UserAIBalance {
  userId: string;
  imagePoints: number;
  videoPoints: number;
  activeCredits: number; // From Active status
  plans: {
    active: number;
    payAsYouGo: number;
    monthly: number;
    yearly360: number;
  };
  lastActiveCheck: string;
  totalSpentADA: number;
}

export interface AIGenerationRequest {
  type: 'image' | 'video' | 'face_swap' | 'upscale' | 'background_remove' | 'voice_clone' | '3d_model';
  prompt: string;
  imagePoints: number;
  videoPoints: number;
  concurrentGenerations: number;
  videoDuration?: number; // in seconds
  settings?: {
    style?: string;
    quality?: 'standard' | 'high' | 'ultra';
    aspectRatio?: string;
  };
}

export interface AIGenerationResult {
  id: string;
  type: string;
  prompt: string;
  result: {
    imageUrl?: string;
    videoUrl?: string;
    audioUrl?: string;
    modelUrl?: string;
  };
  pointsUsed: {
    imagePoints: number;
    videoPoints: number;
  };
  timestamp: string;
  userId: string;
}

class AIGenerationService {
  private static instance: AIGenerationService;
  private readonly STORAGE_KEY = 'ai_generation_balance';
  private readonly PLANS_KEY = 'ai_generation_plans';

  // Pricing Plans
  private readonly PLANS: AIGenerationPlan[] = [
    {
      id: 'active',
      name: 'Active Player',
      type: 'active',
      priceADA: 0,
      imagePoints: 1,
      videoPoints: 0.1, // 10 active = 1 video
      duration: 0,
      maxConcurrentGenerations: 1,
      features: ['Basic AI Generation', '1 Image per Active', 'Stack with paid plans']
    },
    {
      id: 'pay_as_you_go_1',
      name: '$1 ADA Package',
      type: 'pay_as_you_go',
      priceADA: 1,
      imagePoints: 12,
      videoPoints: 2, // 2 videos under 4 seconds
      duration: 0,
      maxConcurrentGenerations: 1,
      features: ['12 Images', '2 Videos (under 4s)', 'Pay as you go']
    },
    {
      id: 'pay_as_you_go_10',
      name: '$10 ADA Package',
      type: 'pay_as_you_go',
      priceADA: 10,
      imagePoints: 200,
      videoPoints: 20,
      duration: 0,
      maxConcurrentGenerations: 4,
      features: ['200 Images', '20 Videos', '4 Concurrent Generations', 'Premium Features']
    },
    {
      id: 'monthly',
      name: 'Monthly Plan',
      type: 'monthly',
      priceADA: 15,
      imagePoints: 300,
      videoPoints: 30,
      duration: 30,
      maxConcurrentGenerations: 4,
      features: ['300 Images/month', '30 Videos/month', '4 Concurrent Generations', 'All Features']
    },
    {
      id: 'yearly_360',
      name: '360 Plan',
      type: 'yearly_360',
      priceADA: 150, // 20% off monthly
      imagePoints: 3600,
      videoPoints: 360,
      duration: 360,
      maxConcurrentGenerations: 4,
      features: ['3600 Images/year', '360 Videos/year', '20% Discount', '30D Rewards', 'All Features']
    }
  ];

  // Point costs for different features
  private readonly FEATURE_COSTS = {
    image: { imagePoints: 1, videoPoints: 0 },
    video: { imagePoints: 0, videoPoints: 1 },
    face_swap: { imagePoints: 1, videoPoints: 0 },
    upscale: { imagePoints: 1, videoPoints: 0 },
    background_remove: { imagePoints: 1, videoPoints: 0 },
    voice_clone: { imagePoints: 0, videoPoints: 1 },
    '3d_model': { imagePoints: 0, videoPoints: 1 }
  };

  private constructor() {}

  public static getInstance(): AIGenerationService {
    if (!AIGenerationService.instance) {
      AIGenerationService.instance = new AIGenerationService();
    }
    return AIGenerationService.instance;
  }

  /**
   * Get user's AI generation balance
   */
  public async getUserBalance(): Promise<UserAIBalance> {
    try {
      const user = await getCurrentUser();
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${user.userId}`);
      
      if (data) {
        return JSON.parse(data);
      }

      // Initialize new user balance
      const newBalance: UserAIBalance = {
        userId: user.userId,
        imagePoints: 0,
        videoPoints: 0,
        activeCredits: 0,
        plans: {
          active: 0,
          payAsYouGo: 0,
          monthly: 0,
          yearly360: 0
        },
        lastActiveCheck: new Date().toISOString(),
        totalSpentADA: 0
      };

      await this.updateUserBalance(newBalance);
      return newBalance;
    } catch (error) {
      console.error('Error getting user AI balance:', error);
      throw error;
    }
  }

  /**
   * Update active credits based on user's Active status
   */
  public async updateActiveCredits(): Promise<void> {
    try {
      const balance = await this.getUserBalance();
      const user = await getCurrentUser();
      
      // Check if user is Active (has completed Connect + Active states)
      const isActive = await this.checkUserActiveStatus();
      
      if (isActive) {
        // Grant 1 image point per active status
        balance.activeCredits = 1;
        balance.imagePoints += 1;
        balance.plans.active = 1;
      } else {
        balance.activeCredits = 0;
        balance.plans.active = 0;
      }

      balance.lastActiveCheck = new Date().toISOString();
      await this.updateUserBalance(balance);
    } catch (error) {
      console.error('Error updating active credits:', error);
    }
  }

  /**
   * Purchase a plan with ADA
   */
  public async purchasePlan(planId: string, adaAmount: number): Promise<boolean> {
    try {
      const plan = this.PLANS.find(p => p.id === planId);
      if (!plan) {
        throw new Error('Plan not found');
      }

      if (adaAmount < plan.priceADA) {
        throw new Error('Insufficient ADA amount');
      }

      const balance = await this.getUserBalance();
      
      // Add points to user balance
      balance.imagePoints += plan.imagePoints;
      balance.videoPoints += plan.videoPoints;
      balance.totalSpentADA += plan.priceADA;
      
      // Update plan count
      if (plan.type === 'pay_as_you_go') {
        balance.plans.payAsYouGo += 1;
      } else if (plan.type === 'monthly') {
        balance.plans.monthly += 1;
      } else if (plan.type === 'yearly_360') {
        balance.plans.yearly360 += 1;
      }

      await this.updateUserBalance(balance);
      return true;
    } catch (error) {
      console.error('Error purchasing plan:', error);
      return false;
    }
  }

  /**
   * Generate AI content
   */
  public async generateContent(request: AIGenerationRequest): Promise<AIGenerationResult> {
    try {
      const balance = await this.getUserBalance();
      
      // Check if user has enough points
      if (balance.imagePoints < request.imagePoints || balance.videoPoints < request.videoPoints) {
        throw new Error('Insufficient points for generation');
      }

      // Check concurrent generation limit
      const maxConcurrent = this.getMaxConcurrentGenerations(balance);
      if (request.concurrentGenerations > maxConcurrent) {
        throw new Error(`Maximum ${maxConcurrent} concurrent generations allowed`);
      }

      // Deduct points
      balance.imagePoints -= request.imagePoints;
      balance.videoPoints -= request.videoPoints;
      await this.updateUserBalance(balance);

      // Generate content (placeholder - integrate with actual AI service)
      const result = await this.callAIGenerationService(request);

      // Store generation result
      const generationResult: AIGenerationResult = {
        id: `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: request.type,
        prompt: request.prompt,
        result: result,
        pointsUsed: {
          imagePoints: request.imagePoints,
          videoPoints: request.videoPoints
        },
        timestamp: new Date().toISOString(),
        userId: balance.userId
      };

      await this.storeGenerationResult(generationResult);
      return generationResult;
    } catch (error) {
      console.error('Error generating content:', error);
      throw error;
    }
  }

  /**
   * Get available plans
   */
  public getAvailablePlans(): AIGenerationPlan[] {
    return this.PLANS;
  }

  /**
   * Get feature costs
   */
  public getFeatureCosts() {
    return this.FEATURE_COSTS;
  }

  /**
   * Check if user can generate content
   */
  public async canGenerateContent(type: string, concurrentGenerations: number = 1): Promise<{
    canGenerate: boolean;
    reason?: string;
    cost: { imagePoints: number; videoPoints: number };
  }> {
    try {
      const balance = await this.getUserBalance();
      const cost = this.FEATURE_COSTS[type as keyof typeof this.FEATURE_COSTS];
      
      if (!cost) {
        return { canGenerate: false, reason: 'Invalid generation type', cost: { imagePoints: 0, videoPoints: 0 } };
      }

      const maxConcurrent = this.getMaxConcurrentGenerations(balance);
      if (concurrentGenerations > maxConcurrent) {
        return { 
          canGenerate: false, 
          reason: `Maximum ${maxConcurrent} concurrent generations allowed`, 
          cost 
        };
      }

      const totalImageCost = cost.imagePoints * concurrentGenerations;
      const totalVideoCost = cost.videoPoints * concurrentGenerations;

      if (balance.imagePoints < totalImageCost || balance.videoPoints < totalVideoCost) {
        return { 
          canGenerate: false, 
          reason: 'Insufficient points', 
          cost: { imagePoints: totalImageCost, videoPoints: totalVideoCost }
        };
      }

      return { canGenerate: true, cost: { imagePoints: totalImageCost, videoPoints: totalVideoCost } };
    } catch (error) {
      console.error('Error checking generation capability:', error);
      return { canGenerate: false, reason: 'Error checking capability', cost: { imagePoints: 0, videoPoints: 0 } };
    }
  }

  /**
   * Get max concurrent generations based on user's plans
   */
  private getMaxConcurrentGenerations(balance: UserAIBalance): number {
    if (balance.plans.yearly360 > 0 || balance.plans.monthly > 0 || balance.plans.payAsYouGo >= 2) {
      return 4; // Premium users
    }
    return 1; // Basic users
  }

  /**
   * Check if user has Active status
   */
  private async checkUserActiveStatus(): Promise<boolean> {
    try {
      // This should integrate with your existing Active status check
      // For now, returning a placeholder
      return true; // Replace with actual Active status check
    } catch (error) {
      console.error('Error checking Active status:', error);
      return false;
    }
  }

  /**
   * Call actual AI generation service
   */
  private async callAIGenerationService(request: AIGenerationRequest): Promise<any> {
    // Placeholder for actual AI service integration
    // This would call your trained Stable Diffusion model
    return {
      imageUrl: `https://generated-content.example.com/${request.type}_${Date.now()}.jpg`,
      videoUrl: request.type === 'video' ? `https://generated-content.example.com/video_${Date.now()}.mp4` : undefined
    };
  }

  /**
   * Store generation result
   */
  private async storeGenerationResult(result: AIGenerationResult): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `ai_generation_result_${user.userId}_${result.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(result));
    } catch (error) {
      console.error('Error storing generation result:', error);
    }
  }

  /**
   * Update user balance
   */
  private async updateUserBalance(balance: UserAIBalance): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.STORAGE_KEY}_${user.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(balance));
    } catch (error) {
      console.error('Error updating user balance:', error);
      throw error;
    }
  }
}

export default AIGenerationService;
