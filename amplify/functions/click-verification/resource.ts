import { defineFunction } from '@aws-amplify/backend';

export const clickVerification = defineFunction({
  name: 'click-verification',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 60,
  environment: {
    NODE_ENV: 'production'
  }
});
