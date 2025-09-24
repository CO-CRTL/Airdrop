import { defineFunction } from '@aws-amplify/backend';

export const miningSettlement = defineFunction({
  entry: './handler.ts',
  timeoutSeconds: 900,
  environment: {
    BLOCKFROST_API_KEY: process.env.BLOCKFROST_API_KEY,
    BLOCKFROST_URL: process.env.BLOCKFROST_URL
  }
});