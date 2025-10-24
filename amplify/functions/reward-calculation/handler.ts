import type { Handler } from 'aws-lambda';

interface RewardCalculationRequest {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  streakDays: number;
  circleOfTrustMembers?: number;
  bondsCount?: number;
  walletConnected?: boolean;
}

interface RewardCalculationResponse {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  base: number;
  boosterMultiplier: number;
  bonusMultiplier: number;
  finalReward: number;
  timestamp: string;
}

export const handler: Handler<RewardCalculationRequest, RewardCalculationResponse> = async (event) => {
  try {
    const { userId, steps, clicks, verified, streakDays, circleOfTrustMembers, bondsCount, walletConnected } = event;
    
    // NO CO REWARDS - Only PY tokens are distributed on-chain
    // This function now returns 0 rewards as CO tokens are only minted through airdrops
    
    const response: RewardCalculationResponse = {
      userId,
      steps,
      clicks,
      verified,
      base: 0, // No CO rewards
      boosterMultiplier: 1.0,
      bonusMultiplier: 1.0,
      finalReward: 0, // No CO rewards
      timestamp: new Date().toISOString()
    };
    
    return response;
  } catch (error) {
    console.error('Error calculating reward:', error);
    throw error;
  }
};
