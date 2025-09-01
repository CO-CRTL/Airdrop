import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { miningSettlement } from './functions/mining-settlement/resource';
import { dailyScheduler } from './functions/daily-scheduler/resource';

/**
 * @see https://docs.amplify.aws/react/build-a-backend/ to add storage, functions, and more
 */
export const backend = defineBackend({
  auth,
  data,
  storage,
  miningSettlement,
  dailyScheduler,
});

// Grant functions access to data and storage
// Note: In Amplify Gen 2, permissions are handled differently
// Functions will have access to resources defined in the same backend
