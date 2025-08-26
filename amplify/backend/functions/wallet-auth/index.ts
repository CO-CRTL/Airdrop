import { defineFunction } from '@aws-amplify/backend';

export const walletAuthFunction = defineFunction({
  name: 'wallet-auth',
  entry: './handler.ts',
});
