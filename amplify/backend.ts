import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource.js';
import { data } from './data/resource.js';
import { storage } from './storage/resource.js';
import { miningSettlement } from './functions/mining-settlement/resource.js';
import { dailyScheduler } from './functions/daily-scheduler/resource.js';
import { monthlyFeePayout } from './functions/monthly-fee-payout/resource.js';
import { rewardCalculation } from './functions/reward-calculation/resource.js';
import { miningRateCalculator } from './functions/mining-rate-calculator/resource.js';
import { miningComponentsManager } from './functions/mining-components-manager/resource.js';
import { onlineStatusManager } from './functions/online-status-manager/resource.js';
import { clickVerification } from './functions/click-verification/resource.js';

/**
 * @see https://docs.amplify.aws/react/build-a-backend/ to add storage, functions, and more
 */
export const backend = defineBackend({
  auth,
  data,
  storage,
  miningSettlement,
  dailyScheduler,
  monthlyFeePayout,
  rewardCalculation,
  miningRateCalculator,
  miningComponentsManager,
  onlineStatusManager,
  clickVerification,
});