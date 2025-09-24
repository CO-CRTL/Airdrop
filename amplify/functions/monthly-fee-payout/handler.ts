import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

function isSevenDaysBeforeMonthEnd(date = new Date()): boolean {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  // Last day of month
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  const diffMs = lastDay.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays === 7;
}

export const handler: Handler = async () => {
  try {
    if (!isSevenDaysBeforeMonthEnd(new Date())) {
      return { statusCode: 200, body: JSON.stringify({ skipped: true }) };
    }

    const FEE_WALLET_A = process.env.FEE_WALLET_A;
    const FEE_WALLET_B = process.env.FEE_WALLET_B;
    if (!FEE_WALLET_A || !FEE_WALLET_B) {
      throw new Error('Fee wallets not configured');
    }

    // Sum this month’s claim fees
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const { data: claims } = await client.models.AirdropClaim.list({});
    const monthlyClaims = (claims || []).filter(c => c.claimedAt && new Date(c.claimedAt) >= startOfMonth);
    const totalFeeAda = monthlyClaims.reduce((sum, c: any) => sum + (c.totalFeeAda || 0), 0);

    const half = totalFeeAda / 2;

    // TODO: Build and submit a single on-chain tx that sends half to each wallet
    // For now we mock a tx hash
    const mockTxHash = `monthly-fee-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    console.log(`Monthly fee payout: ${half} ADA -> ${FEE_WALLET_A}, ${half} ADA -> ${FEE_WALLET_B}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ txHash: mockTxHash, totalFeeAda, halfPerWallet: half })
    };
  } catch (e) {
    console.error('Monthly fee payout error:', e);
    return { statusCode: 500, body: JSON.stringify({ error: 'Monthly fee payout failed' }) };
  }
};


