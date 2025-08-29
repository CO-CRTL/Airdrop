import { defineData } from '@aws-amplify/backend';

export const data = defineData({
  schema: {
    User: {
      fields: {
        username: { type: 'string' },
        email: { type: 'string' },
        walletAddress: { type: 'string' },
        balance: { type: 'float' },
        miningRate: { type: 'float' },
        circleOfTrust: { type: 'list', of: { type: 'string' } },
        createdAt: { type: 'datetime' },
        updatedAt: { type: 'datetime' },
      },
    },
    
    Transaction: {
      fields: {
        userId: { type: 'string' },
        type: { type: 'string' }, // 'mining', 'airdrop', 'transfer', etc.
        amount: { type: 'float' },
        description: { type: 'string' },
        timestamp: { type: 'datetime' },
      },
    },
    
    MiningSession: {
      fields: {
        userId: { type: 'string' },
        startTime: { type: 'datetime' },
        endTime: { type: 'datetime' },
        duration: { type: 'int' }, // in seconds
        reward: { type: 'float' },
      },
    },
    
    Airdrop: {
      fields: {
        userId: { type: 'string' },
        amount: { type: 'float' },
        status: { type: 'string' }, // 'pending', 'confirmed', 'rejected'
        timestamp: { type: 'datetime' },
      },
    },
  },
  authorizationModes: {
    defaultAuthorizationMode: 'lambda',
    lambdaAuthorizationMode: {
      lambdaFunction: 'walletAuthorizer',
    },
  },
});
