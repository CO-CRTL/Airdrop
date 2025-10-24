import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface MiningRateCalculationRequest {
  userId: string;
  circleOfTrustMembers: number;
  bondsCount: number;
  streakDays: number;
  walletConnected: boolean;
}

interface MiningRateCalculationResponse {
  base: {
    online: number;
    walking: {
      stepsRequired: number;
      ratePerStep: number;
      total: number;
    };
    clicking: {
      ratePerClick: number;
      clicks: number;
      total: number;
      clicksRequired: number;
    };
  };
  boosters: {
    online: number;
    circleOfTrust: {
      members: number;
      ratePerMember: number;
      total: number;
    };
    connect: {
      connected: boolean;
      ratePerConnection: number;
      total: number;
    };
  };
  bonuses: {
    online: number;
    bonds: {
      count: number;
      ratePerBond: number;
      total: number;
    };
    streak: {
      days: number;
      ratePerDay: number;
      total: number;
      maxBonus: number;
    };
  };
  totalRate: number;
}

export const handler: Handler = async (event) => {
  try {
    // Only log in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Mining rate calculation triggered');
    }
    
    const request: MiningRateCalculationRequest = JSON.parse(event.body || '{}');
    const {
      userId,
      circleOfTrustMembers,
      bondsCount,
      streakDays,
      walletConnected
    } = request;

    // NO CO REWARDS - Only PY tokens are distributed on-chain
    // CO tokens are only minted through airdrops with 2k ADA value requirement
    
    const base = {
      online: 0, // No CO rewards
      walking: {
        stepsRequired: 0,
        ratePerStep: 0,
        total: 0
      },
      clicking: {
        ratePerClick: 0,
        clicks: 0,
        total: 0,
        clicksRequired: 0
      }
    };

    const boosters = {
      online: 0,
      circleOfTrust: {
        members: circleOfTrustMembers,
        ratePerMember: 0,
        total: 0
      },
      connect: {
        connected: walletConnected,
        ratePerConnection: 0,
        total: 0
      }
    };

    const bonuses = {
      online: 0,
      bonds: {
        count: bondsCount,
        ratePerBond: 0,
        total: 0
      },
      streak: {
        days: streakDays,
        ratePerDay: 0,
        total: 0,
        maxBonus: 0
      }
    };

    const baseTotal = 0;
    const boosterMultiplier = 0;
    const bonusMultiplier = 0;
    const totalRate = 0; // No CO rewards

    const calculation: MiningRateCalculationResponse = {
      base,
      boosters,
      bonuses,
      totalRate
    };

    // Save mining rate calculation to database
    await client.models.MiningRate.create({
      userId,
      baseRates: JSON.stringify(base),
      boosters: JSON.stringify(boosters),
      bonuses: JSON.stringify(bonuses),
      totalRate,
      lastCalculated: new Date().toISOString()
    });

    // Save mining reward record
    await client.models.MiningReward.create({
      userId,
      date: new Date().toISOString().split('T')[0],
      baseReward: baseTotal,
      boosterMultiplier,
      bonusMultiplier,
      finalReward: totalRate,
      circleOfTrustMembers,
      bondsCount,
      streakDays,
      walletConnected,
      calculatedAt: new Date().toISOString()
    });

    // Only log in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(`No CO rewards for user ${userId} - only PY tokens distributed on-chain`);
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        success: true,
        calculation,
        message: 'No CO rewards - only PY tokens distributed on-chain'
      })
    };

  } catch (error) {
    console.error('Error calculating mining rate:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        success: false,
        error: 'Failed to calculate mining rate',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};
