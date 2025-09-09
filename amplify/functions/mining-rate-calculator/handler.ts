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
  baseRates: {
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
    console.log('Mining rate calculation triggered:', event);
    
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

    // Calculate base rates
    const baseRates = {
      online: 10, // Fixed rate at 10 CO
      walking: {
        stepsRequired: Math.floor(stepsCount / 1000),
        ratePerStep: 0.1,
        total: Math.floor(stepsCount / 1000) * 0.1
      },
      clicking: {
        ratePerClick: 0.01,
        clicks: Math.floor(clicksCount / 1000),
        total: Math.floor(clicksCount / 1000) * 0.01,
        clicksRequired: 1000
      }
    };

    // Calculate boosters
    const boosters = {
      online: 1, // 100%
      circleOfTrust: {
        members: circleOfTrustMembers,
        ratePerMember: 0.142857142857, // 14.2857142857%
        total: Math.min(circleOfTrustMembers * 0.142857142857, 1) // Cap at 100%
      },
      connect: {
        connected: walletConnected,
        ratePerConnection: 1.0, // 100% boost
        total: walletConnected ? 1.0 : 0
      }
    };

    // Calculate bonuses
    const bonuses = {
      online: 1, // 100%
      bonds: {
        count: bondsCount,
        ratePerBond: 0.01, // 1% per bond
        total: Math.min(bondsCount * 0.01, 1) // Cap at 100%
      },
      streak: {
        days: streakDays,
        ratePerDay: 0.05, // 5% per day
        total: Math.min(streakDays * 0.05, 1), // Cap at 100%
        maxBonus: 1.0
      }
    };

    // Calculate total mining rate: Base × Boosters × Bonuses
    const baseTotal = baseRates.online + baseRates.walking.total + baseRates.clicking.total;
    const boosterMultiplier = boosters.online + boosters.circleOfTrust.total + boosters.connect.total;
    const bonusMultiplier = bonuses.online + bonuses.bonds.total + bonuses.streak.total;
    const totalRate = baseTotal * boosterMultiplier * bonusMultiplier;

    const calculation: MiningRateCalculationResponse = {
      baseRates,
      boosters,
      bonuses,
      totalRate
    };

    // Save mining rate calculation to database
    await client.models.MiningRate.create({
      userId,
      baseRates: JSON.stringify(baseRates),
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

    console.log(`Mining rate calculated for user ${userId}: ${totalRate} CO/w`);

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
