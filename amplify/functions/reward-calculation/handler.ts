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
    
    // Get reward factors from environment
    const rewardFactors = JSON.parse(process.env.REWARD_FACTORS || '{}');
    
    // Apply CPS (Clicks Per Second) limit to prevent abuse
    const maxClicksAllowed = Math.min(clicks, rewardFactors.maxClicksPerSecond * 86400); // 24 hours
    const effectiveClicks = maxClicksAllowed;
    
    // BASE RATES CALCULATION
    // Online: 10 CO (only if verified)
    const onlineReward = verified ? rewardFactors.onlineBaseRate : 0;
    
    // Walking: 0.1 CO per 1000 steps (MAX 10 CO)
    const walkingReward = Math.min(
      Math.floor(steps / 1000) * rewardFactors.walkingRatePer1000Steps,
      10
    );
    
    // Clicking: 0.1 CO per 1000 clicks (MAX 10 CO, with CPS limit applied)
    const clickingReward = Math.min(
      Math.floor(effectiveClicks / 1000) * rewardFactors.clickingRatePer1000Clicks,
      10
    );
    
    const base = onlineReward + walkingReward + clickingReward;

    // CLOUDWATCH ALERTS FOR SUSPICIOUS ACTIVITY
    // Alert if user exceeds 5 CO from clicks (50,000 clicks)
    if (clickingReward > 5) {
      console.warn(`SUSPICIOUS ACTIVITY: User ${userId} earned ${clickingReward} CO from clicks (${effectiveClicks} clicks) - Potential abuse detected`);
    }
    
    // Alert if user exceeds 8 CO from steps (80,000 steps)
    if (walkingReward > 8) {
      console.warn(`SUSPICIOUS ACTIVITY: User ${userId} earned ${walkingReward} CO from steps (${steps} steps) - Potential abuse detected`);
    }

    // BOOSTERS CALCULATION
    let boosterMultiplier = 1.0;
    
    // Circle of Trust: 1x if exactly 7 members
    if (circleOfTrustMembers && circleOfTrustMembers === rewardFactors.circleOfTrustRequiredMembers) {
      boosterMultiplier += 1.0; // 1x booster
    }
    
    // Connect: 1x if wallet connected
    if (walletConnected) {
      boosterMultiplier += rewardFactors.connectBooster; // 1x booster
    }

    // BONUSES CALCULATION
    let bonusMultiplier = 1.0;
    
    // Bonds: 1% per bond online, max 100% for 100 bonds
    const bondsBonus = Math.min((bondsCount || 0) * rewardFactors.bondsPerPercent, rewardFactors.maxBondsBonus);
    bonusMultiplier += bondsBonus / 100; // Convert percentage to multiplier
    
    // Streak: 1% per day, max 100% for 100 days
    const streakBonus = Math.min(streakDays * rewardFactors.streakPerPercent, rewardFactors.maxStreakBonus);
    bonusMultiplier += streakBonus / 100; // Convert percentage to multiplier

    // FINAL CALCULATION: Base × Boosters × Bonuses
    const finalReward = Math.floor(base * boosterMultiplier * bonusMultiplier * 100) / 100;
    
    const response: RewardCalculationResponse = {
      userId,
      steps,
      clicks: effectiveClicks,
      verified,
      base,
      boosterMultiplier,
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
