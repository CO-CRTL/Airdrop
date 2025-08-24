import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  User: a
    .model({
      id: a.id().required(),
      username: a.string().required(),
      email: a.email().required(),
      walletAddress: a.string(),
      
      // Core balance tracking
      coBalance: a.float().default(0),
      totalMined: a.float().default(0),
      lastMined: a.datetime(),
      
      // Timestamps
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner()]),

  Settlement: a
    .model({
      id: a.id().required(),
      userId: a.id().required(),
      date: a.date().required(),
      coAmount: a.float().required(),
      cardanoTxHash: a.string(),
      status: a.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
      
      // Timestamps
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
      
      // Relationships
      user: a.belongsTo('User', 'userId'),
    })
    .authorization((allow) => [allow.owner()]),

  MiningActivity: a
    .model({
      id: a.id().required(),
      userId: a.id().required(),
      type: a.enum(['CLICK', 'WALK', 'ONLINE']),
      amount: a.float().required(),
      date: a.datetime().required(),
      status: a.enum(['PENDING', 'DISTRIBUTED', 'FAILED']),
      
      // Timestamps
      createdAt: a.datetime(),
      updatedAt: a.datetime(),
      
      // Relationships
      user: a.belongsTo('User', 'userId'),
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
