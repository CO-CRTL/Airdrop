import { defineFunction } from '@aws-amplify/backend';

export const rewardCalculation = defineFunction({
  name: 'reward-calculation',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 30,
  environment: {
    REWARD_FACTORS: JSON.stringify({
      stepsPerCoin: 1000,
      clicksPerCoin: 10,
      baseMultiplier: 1.0,
      verificationBonus: 1.5,
      streakBonus: 0.1
    })
  }
});
