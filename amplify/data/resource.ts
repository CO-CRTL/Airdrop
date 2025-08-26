import { defineData } from '@aws-amplify/backend';
import { type ClientSchema, a } from '@aws-amplify/amplify-api-next-alpha';

const schema = a.schema({
  User: a.model({
    username: a.string(),
    email: a.string(),
    walletAddress: a.string(),
    balance: a.float(),
    miningRate: a.float(),
    circleOfTrust: a.list(a.string()),
    createdAt: a.datetime(),
    updatedAt: a.datetime(),
  }),
  
  Transaction: a.model({
    userId: a.string(),
    type: a.string(), // 'mining', 'airdrop', 'transfer', etc.
    amount: a.float(),
    description: a.string(),
    timestamp: a.datetime(),
  }),
  
  MiningSession: a.model({
    userId: a.string(),
    startTime: a.datetime(),
    endTime: a.datetime(),
    duration: a.integer(), // in seconds
    reward: a.float(),
  }),
  
  Airdrop: a.model({
    userId: a.string(),
    amount: a.float(),
    status: a.string(), // 'pending', 'confirmed', 'rejected'
    timestamp: a.datetime(),
  }),
});

export type DataSchema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'lambda',
    lambdaAuthorizationMode: {
      lambdaFunctionName: 'wallet-authorizer',
    },
  },
});
