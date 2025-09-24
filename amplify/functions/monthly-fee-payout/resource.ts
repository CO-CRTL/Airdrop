import { defineFunction } from '@aws-amplify/backend';

export const monthlyFeePayout = defineFunction({
  name: 'monthly-fee-payout-function',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 120,
  environment: {
    NODE_ENV: 'production'
  }
});


