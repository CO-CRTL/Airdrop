import { defineFunction } from '@aws-amplify/backend';

export const rewardCalculation = defineFunction({
  name: 'claim-fee-distribution',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 30,
  environment: {
    REWARD_FACTORS: JSON.stringify({
      // Base Rates (as specified)
      onlineBaseRate: 10,                    // 10 CO for being online and verified
      walkingRatePer1000Steps: 0.1,          // 0.1 CO per 1000 steps
      clickingRatePer1000Clicks: 0.1,        // 0.1 CO per 1000 clicks
      
      // Boosters
      circleOfTrustRequiredMembers: 7,       // 7 members required for 1x booster
      connectBooster: 1,                     // 1x for wallet connection
      
      // Bonuses
      maxBondsBonus: 100,                    // 100% bonus for 100 bonds online
      maxStreakBonus: 100,                   // 100% bonus for 100 day streak
      bondsPerPercent: 1,                    // 1% per bond online
      streakPerPercent: 1,                   // 1% per day streak
      
      // Click Rate Limiting
      maxClicksPerSecond: 1                  // 1 CPS limit
    })
  }
});