import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { miningSettlement } from './functions/mining-settlement/resource';
import { dailyScheduler } from './functions/daily-scheduler/resource';
import { rewardCalculation } from './functions/reward-calculation/resource';
import { miningRateCalculator } from './functions/mining-rate-calculator/resource';
import { miningComponentsManager } from './functions/mining-components-manager/resource';
import { onlineStatusManager } from './functions/online-status-manager/resource';

/**
 * @see https://docs.amplify.aws/react/build-a-backend/ to add storage, functions, and more
 */
export const backend = defineBackend({
  auth,
  data,
  storage,
  miningSettlement,
  dailyScheduler,
  rewardCalculation,
  miningRateCalculator,
  miningComponentsManager,
  onlineStatusManager,
});

// Grant functions access to data and storage
// Note: In Amplify Gen 2, permissions are handled differently
// Functions will have access to resources defined in the same backend

// Set up EventBridge schedule for daily settlement at 2 AM UTC
// Note: EventBridge scheduling will be configured via AWS Console or CLI
// The function is ready to be triggered by EventBridge with cron expression: cron(0 2 * * ? *)

// CloudWatch monitoring is automatically enabled for all Lambda functions
// You can view logs and metrics in the AWS CloudWatch console
// Key metrics to monitor:
// - Function invocations
// - Function errors
// - Function duration
// - Function throttles
// - Function concurrent executions

// Recommended CloudWatch alarms to set up manually in AWS Console:
// 1. Daily Scheduler Errors: AWS/Lambda Errors > 0
// 2. Mining Settlement Errors: AWS/Lambda Errors > 0  
// 3. Function Duration: AWS/Lambda Duration > 4 minutes
// 4. Function Throttles: AWS/Lambda Throttles > 0
