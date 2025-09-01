import type { Handler } from 'aws-lambda';

interface RewardCalculationRequest {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  streakDays: number;
}

interface RewardCalculationResponse {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  baseReward: number;
  bonusMultiplier: number;
  finalReward: number;
  timestamp: string;
}

export const handler: Handler<RewardCalculationRequest, RewardCalculationResponse> = async (event) => {
  try {
    const { userId, steps, clicks, verified, streakDays } = event;
    
    // Get reward factors from environment
    const rewardFactors = JSON.parse(process.env.REWARD_FACTORS || '{}');
    
    // Calculate base reward
    const stepReward = Math.floor(steps / rewardFactors.stepsPerCoin);
    const clickReward = Math.floor(clicks / rewardFactors.clicksPerCoin);
    const baseReward = stepReward + clickReward;
    
    // Apply bonuses
    let bonusMultiplier = rewardFactors.baseMultiplier;
    
    if (verified) {
      bonusMultiplier *= rewardFactors.verificationBonus;
    }
    
    if (streakDays > 0) {
      const streakBonus = Math.min(streakDays * rewardFactors.streakBonus, 1.0);
      bonusMultiplier += streakBonus;
    }
    
    const finalReward = Math.floor(baseReward * bonusMultiplier * 100) / 100;
    
    const response: RewardCalculationResponse = {
      userId,
      steps,
      clicks,
      verified,
      baseReward,
      bonusMultiplier,
      finalReward,
      timestamp: new Date().toISOString()
    };
    
    return response;
  } catch (error) {
    console.error('Error calculating reward:', error);
    throw error;
  }
};
