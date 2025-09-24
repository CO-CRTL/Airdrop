import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface ComponentAction {
  action: 'add' | 'remove' | 'update' | 'list';
  componentType: 'circleOfTrust' | 'bond' | 'walletConnection' | 'dailyStreak';
  userId: string;
  data?: any;
}

export const handler: Handler = async (event) => {
  try {
    // Only log in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Mining components manager triggered');
    }
    
    const action: ComponentAction = JSON.parse(event.body || '{}');
    const { action: actionType, componentType, userId, data } = action;

    let result: any = {};

    switch (componentType) {
      case 'circleOfTrust':
        result = await handleCircleOfTrust(actionType, userId, data);
        break;
      case 'bond':
        result = await handleBond(actionType, userId, data);
        break;
      case 'walletConnection':
        result = await handleWalletConnection(actionType, userId, data);
        break;
      case 'dailyStreak':
        result = await handleDailyStreak(actionType, userId, data);
        break;
      default:
        throw new Error(`Unknown component type: ${componentType}`);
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
        action: actionType,
        componentType,
        result
      })
    };

  } catch (error) {
    console.error('Error in mining components manager:', error);
    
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
        error: 'Failed to manage mining component',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

async function handleCircleOfTrust(action: string, userId: string, data: any) {
  switch (action) {
    case 'add':
      return await client.models.CircleOfTrustMember.create({
        userId,
        memberId: data.memberId,
        memberName: data.memberName,
        isOnline: data.isOnline || false,
        addedAt: new Date().toISOString()
      });
    
    case 'remove':
      return await client.models.CircleOfTrustMember.delete({
        id: data.id
      });
    
    case 'update':
      return await client.models.CircleOfTrustMember.update({
        id: data.id,
        isOnline: data.isOnline
      });
    
    case 'list':
      const { data: members } = await client.models.CircleOfTrustMember.list({
        filter: { userId: { eq: userId } }
      });
      return members;
    
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

async function handleBond(action: string, userId: string, data: any) {
  switch (action) {
    case 'add':
      return await client.models.Bond.create({
        userId,
        bondedUserId: data.bondedUserId,
        bondedUserName: data.bondedUserName,
        isOnline: data.isOnline || false,
        createdAt: new Date().toISOString()
      });
    
    case 'remove':
      return await client.models.Bond.delete({
        id: data.id
      });
    
    case 'update':
      return await client.models.Bond.update({
        id: data.id,
        isOnline: data.isOnline
      });
    
    case 'list':
      const { data: bonds } = await client.models.Bond.list({
        filter: { userId: { eq: userId } }
      });
      return bonds;
    
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

async function handleWalletConnection(action: string, userId: string, data: any) {
  switch (action) {
    case 'add':
    case 'update':
      const expiresAt = data.isConnected ? 
        new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)).toISOString() : // 7 days from now
        null;
      
      return await client.models.WalletConnection.create({
        userId,
        walletAddress: data.walletAddress,
        isConnected: data.isConnected,
        connectedAt: data.isConnected ? new Date().toISOString() : null,
        lastTransactionHash: data.transactionHash,
        expiresAt
      });
    
    case 'remove':
      return await client.models.WalletConnection.delete({
        id: data.id
      });
    
    case 'list':
      const { data: connections } = await client.models.WalletConnection.list({
        filter: { userId: { eq: userId } }
      });
      return connections;
    
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

async function handleDailyStreak(action: string, userId: string, data: any) {
  switch (action) {
    case 'add':
    case 'update':
      return await client.models.DailyStreak.create({
        userId,
        currentStreak: data.currentStreak || 0,
        longestStreak: data.longestStreak || 0,
        lastActiveDate: data.lastActiveDate,
        streakStartDate: data.streakStartDate
      });
    
    case 'list':
      const { data: streaks } = await client.models.DailyStreak.list({
        filter: { userId: { eq: userId } }
      });
      return streaks;
    
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
