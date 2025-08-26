import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { walletAuthFunction } from './backend/functions/wallet-auth';

export const backend = defineBackend({
  auth,
  data,
  walletAuthFunction,
});
