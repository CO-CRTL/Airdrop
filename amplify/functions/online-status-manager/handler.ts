import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface OnlineStatusRequest {
  action: 'check' | 'update' | 'getGlobalStats';
  userId?: string;
  data?: any;
}

interface OnlineStatusResponse {
  isOnline: boolean;
  isVerified: boolean;
  lastMinedAt?: string | null;
  onlineCount: number;
  canAccessMiningRates: boolean;
}

export const handler: Handler = async (event) => {
  try {
    // Only log in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Online status manager triggered');
    }
    
    const request: OnlineStatusRequest = JSON.parse(event.body || '{}');
    const { action, userId, data } = request;

    let result: any = {};

    switch (action) {
      case 'check':
        if (!userId) throw new Error('UserId is required for check action');
        result = await checkOnlineStatus(userId);
        break;
      case 'update':
        if (!userId) throw new Error('UserId is required for update action');
      result = await updateOnlineStatus(userId, data);
        break;
      case 'getGlobalStats':
        result = await getGlobalStats();
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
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
        action,
        result
      })
    };

  } catch (error) {
    console.error('Error in online status manager:', error);
    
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
        error: 'Failed to manage online status',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

async function checkOnlineStatus(userId: string): Promise<OnlineStatusResponse> {
  const today = new Date().toISOString().split('T')[0];
  
  // Check if user has completed mining verification today
  const { data: miningVerifications } = await client.models.MiningVerification.list({
    filter: {
      userId: { eq: userId },
      date: { eq: today },
      isVerified: { eq: true }
    }
  });

  const isVerified = miningVerifications.length > 0;
  const lastMinedAt = miningVerifications.length > 0 ? miningVerifications[0].verificationTime : undefined;

  // Check if user has been active recently (within last 5 minutes)
  let isOnline = false;
  if (lastMinedAt) {
    const lastMinedTime = new Date(lastMinedAt).getTime();
    const timeSinceLastMined = Date.now() - lastMinedTime;
    isOnline = timeSinceLastMined < (5 * 60 * 1000); // 5 minutes
  }

  // Get online count from global stats
  const { data: globalStats } = await client.models.GlobalStats.list({
    limit: 1
  });
  const onlineCount = globalStats.length > 0 ? globalStats[0].totalNewUsers || 0 : 0;

  return {
    isOnline,
    isVerified,
    lastMinedAt,
    onlineCount,
    canAccessMiningRates: isVerified
  };
}

async function updateOnlineStatus(userId: string, data: any) {
  // Update CoT online count snapshot field for cheaper eligibility queries
  const client = generateClient<Schema>();
  const { data: members } = await client.models.CircleOfTrustMember.list({
    filter: { userId: { eq: userId }, isOnline: { eq: true } }
  });
  const count = (members?.length || 0);
  try {
    const { data: users } = await client.models.User.list({ filter: { id: { eq: userId } } });
    const u = users?.[0];
    if (u) {
      await client.models.User.update({ id: u.id, cotOnlineCount: count });
    }
  } catch (e) {
    console.error('Failed updating cotOnlineCount:', e);
  }
  return await checkOnlineStatus(userId);
}

async function getGlobalStats() {
  const { data: globalStats } = await client.models.GlobalStats.list({
    limit: 1
  });
  
  if (globalStats.length === 0) {
    // Create default global stats if none exist
    const defaultStats = await client.models.GlobalStats.create({
      id: 'global-stats',
      snekBurned: 0,
      coDispensed: 0,
      totalNewUsers: 0,
      totalPlatformCO: 0,
      dailyPlatformClicks: 0,
      lastUpdated: new Date().toISOString()
    });
    return defaultStats;
  }
  
  return globalStats[0];
}
