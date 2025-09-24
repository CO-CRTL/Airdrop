import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface MiningRateCalculationRequest {
  userId: string;
  stepsCount: number;
  clicksCount: number;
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
      stepsCount,
      clicksCount,
      circleOfTrustMembers,
      bondsCount,
      streakDays,
      walletConnected
    } = request;

    // Apply CPS (Clicks Per Second) limit to prevent abuse
    const maxClicksAllowed = Math.min(clicksCount, 1 * 86400); // 1 CPS * 24 hours
    const effectiveClicks = maxClicksAllowed;

    // Calculate base according to new specification
    const walkingTotal = Math.min(Math.floor(stepsCount / 1000) * 0.1, 10); // MAX 10 CO
    const clickingTotal = Math.min(Math.floor(effectiveClicks / 1000) * 0.1, 10); // MAX 10 CO
    
    const base = {
      online: 10, // Fixed rate at 10 CO for being online and verified
      walking: {
        stepsRequired: Math.floor(stepsCount / 1000),
        ratePerStep: 0.1,
        total: walkingTotal // 0.1 CO per 1000 steps, MAX 10 CO
      },
      clicking: {
        ratePerClick: 0.1,
        clicks: Math.floor(effectiveClicks / 1000),
        total: clickingTotal, // 0.1 CO per 1000 clicks, MAX 10 CO
        clicksRequired: 1000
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
      stepsCount,
      clicksCount,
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
