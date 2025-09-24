import { defineFunction } from '@aws-amplify/backend';

export const miningSettlement = defineFunction({
  name: 'mining-settlement-function',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 360,
  environment: {
    NODE_ENV: 'production'
  }
});