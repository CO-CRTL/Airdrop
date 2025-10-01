import type { Handler } from 'aws-lambda';

/**
 * DEPRECATED: Monthly Fee Payout Handler
 * 
 * This handler is NO LONGER USED as fees are now distributed immediately 
 * upon settlement for each transaction (Claim, SUB, Active).
 * 
 * All on-chain transactions (1 ADA service fee) are now split 50/50 
 * directly to FEE_WALLET_A and FEE_WALLET_B at the time of settlement.
 * 
 * Previous behavior: Collected fees monthly, distributed on 7th
 * New behavior: Immediate 50/50 split on every settlement
 * 
 * This file is kept for reference but should not be scheduled.
 */

export const handler: Handler = async () => {
  console.log('DEPRECATED: Monthly fee payout is no longer used. Fees are distributed immediately on settlement.');
  return {
    statusCode: 200,
    body: JSON.stringify({ 
      deprecated: true,
      message: 'Fees are now distributed immediately on settlement, not monthly'
    })
  };
};


