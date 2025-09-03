import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  User: a
    .model({
      email: a.string().required(),
      username: a.string(),
      profilePicture: a.string(),
      totalCOEarned: a.float(),
      totalClicks: a.integer(),
      totalSteps: a.integer(),
      onlineTime: a.integer(),
    })
    .authorization((allow) => [allow.owner()]),

  CryptoData: a
    .model({
      coinId: a.string().required(),
      symbol: a.string().required(),
      name: a.string().required(),
      currentPrice: a.float().required(),
      priceChange24h: a.float(),
      marketCap: a.float(),
      lastUpdated: a.datetime(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  MiningVerification: a
    .model({
      userId: a.string().required(),
      date: a.date().required(),
      isVerified: a.boolean().required(),
      adWatched: a.boolean().required(),
      verificationTime: a.datetime(),
      stepsCount: a.integer(),
      clicksCount: a.integer(),
      coEarned: a.float(),
      settlementStatus: a.enum(['pending', 'uploaded', 'settled', 'failed']),
      s3Key: a.string(),
      transactionHash: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  DailySettlement: a
    .model({
      date: a.date().required(),
      totalUsers: a.integer(),
      totalCOEarned: a.float(),
      totalSteps: a.integer(),
      totalClicks: a.integer(),
      settlementStatus: a.enum(['pending', 'processing', 'completed', 'failed']),
      s3Bucket: a.string(),
      s3Key: a.string(),
      transactionHash: a.string(),
      processedAt: a.datetime(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  GlobalStats: a
    .model({
      id: a.string().required(),
      snekBurned: a.integer().required(),
      coDispensed: a.integer().required(),
      totalNewUsers: a.integer().required(),
      totalPlatformCO: a.float().required(),
      dailyPlatformClicks: a.integer().required(),
      lastUpdated: a.datetime().required(),
    })
    .authorization((allow) => [allow.publicApiKey()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
    apiKeyAuthorizationMode: {
      expiresInDays: 30,
    },
  },
});
