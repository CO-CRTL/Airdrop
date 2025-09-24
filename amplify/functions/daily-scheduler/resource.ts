import { defineFunction } from '@aws-amplify/backend';

export const dailyScheduler = defineFunction({
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 300, // 5 minutes
  environment: {
    SETTLEMENT_TIME: '02:00',
    TIMEZONE: 'UTC',
  }
});
