import { defineFunction } from '@aws-amplify/backend';

export const miningComponentsManager = defineFunction({
  name: 'mining-components-manager-function',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    NODE_ENV: 'production'
  }
});
