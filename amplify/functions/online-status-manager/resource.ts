import { defineFunction } from '@aws-amplify/backend';

export const onlineStatusManager = defineFunction({
  name: 'online-status-manager-function',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    NODE_ENV: 'production'
  }
});
