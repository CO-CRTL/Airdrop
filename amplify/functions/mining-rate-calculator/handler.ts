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

    // Calculate base according to new specification (removed steps/click tracking)
    const walkingTotal = 0; // No longer tracking steps
    const clickingTotal = 0; // No longer tracking clicks
    
    const base = {
      online: 10, // Fixed rate at 10 CO for being online and verified
      walking: {
        stepsRequired: 0, // No longer tracking steps
        ratePerStep: 0.1,
        total: walkingTotal // 0 CO (tracking removed)
      },
      clicking: {
        ratePerClick: 0.1,
        clicks: 0, // No longer tracking clicks
        total: clickingTotal, // 0 CO (tracking removed)
        clicksRequired: 0
      }
    };

    // Calculate boosters according to new specification
    const boosters = {
      online: 1, // 100% base
      circleOfTrust: {
        members: circleOfTrustMembers,
        ratePerMember: circleOfTrustMembers === 7 ? 1.0 : 0, // 1x if exactly 7 members
        total: circleOfTrustMembers === 7 ? 1.0 : 0
      },
      connect: {
        connected: walletConnected,
        ratePerConnection: 1.0, // 1x booster for wallet connection
        total: walletConnected ? 1.0 : 0
      }
    };

    // Calculate bonuses according to new specification
    const bonuses = {
      online: 1, // 100% base
      bonds: {
        count: bondsCount,
        ratePerBond: 0.01, // 1% per bond online
        total: Math.min(bondsCount * 0.01, 1.0) // Cap at 100% for 100 bonds
      },
      streak: {
        days: streakDays,
        ratePerDay: 0.01, // 1% per day streak
        total: Math.min(streakDays * 0.01, 1.0), // Cap at 100% for 100 days
        maxBonus: 1.0
      }
    };

    // Calculate total mining rate: Base × Boosters × Bonuses
    const baseTotal = base.online + base.walking.total + base.clicking.total;
    const boosterMultiplier = boosters.online + boosters.circleOfTrust.total + boosters.connect.total;
    const bonusMultiplier = bonuses.online + bonuses.bonds.total + bonuses.streak.total;
    const totalRate = baseTotal * boosterMultiplier * bonusMultiplier;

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

    // Only log in development or when there's significant activity
    if (process.env.NODE_ENV !== 'production' || totalRate > 0) {
      console.log(`Mining rate calculated for user ${userId}: ${totalRate} CO/w`);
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
        message: 'Mining rate calculated successfully'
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
