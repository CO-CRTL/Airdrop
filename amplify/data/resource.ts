import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  User: a
    .model({
      owner: a.string(),
      email: a.string().required(),
      username: a.string(),
      profilePicture: a.string(),
      totalCOEarned: a.float(),
      totalClicks: a.integer(),
      totalSteps: a.integer(),
      onlineTime: a.integer(),
      cotOnlineCount: a.integer().default(0),
    })
    .authorization((allow) => [allow.owner()]),

  ActivityStats: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      date: a.date().required(),
      dailyClicks: a.integer(),
      dailySteps: a.integer(),
      dailyCOEarned: a.float(),
      onlineTime: a.integer(),
    })
    .authorization((allow) => [allow.owner()]),

  MiningSession: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      startTime: a.datetime().required(),
      endTime: a.datetime(),
      clicks: a.integer(),
      steps: a.integer(),
      coEarned: a.float(),
      isActive: a.boolean(),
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

  AirdropClaim: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      amount: a.float().required(),
      claimedAt: a.datetime(),
      status: a.enum(['pending', 'completed', 'failed']),
      transactionHash: a.string(),
      // New fields for complete airdrop bookkeeping
      burnMode: a.enum(['ASSETS_ONLY', 'CO_AND_ASSETS']),
      coBurnAmount: a.float(),
      totalFeeAda: a.float(),
      windowIds: a.string().array(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [allow.owner()]),

  ReferralReward: a
    .model({
      owner: a.string(),
      referrerId: a.string().required(),
      referredId: a.string().required(),
      rewardAmount: a.float().required(),
      status: a.enum(['pending', 'completed', 'failed']),
      createdAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  ClickData: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      type: a.enum(['ad', 'mining', 'claim']),
      timestamp: a.datetime().required(),
      metadata: a.json(),
    })
    .authorization((allow) => [allow.owner()]),

  ClickBatch: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      batchId: a.string().required(),
      clickCount: a.integer().required(),
      startTime: a.datetime().required(),
      endTime: a.datetime().required(),
      isVerified: a.boolean().default(false),
      verificationTime: a.datetime(),
      coEarned: a.float(),
    })
    .authorization((allow) => [allow.owner()]),

  MiningVerification: a
    .model({
      owner: a.string(),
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
    .authorization((allow) => [
      allow.publicApiKey().to(['read'])
    ]),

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
    .authorization((allow) => [
      allow.publicApiKey().to(['read'])
    ]),

  // Settlement window metadata to gate claims and enforce min pool
  SettlementWindow: a
    .model({
      id: a.string().required(), // e.g. YYYY-MM-DD
      isSettled: a.boolean().default(false),
      settledAt: a.datetime(),
      totalPoolAda: a.float(), // must be >= 50 ADA
      eligibleUserIds: a.string().array(), // users with exactly 7/7 CoT at snapshot
    })
    .authorization((allow) => [allow.owner()]),

  // Per-window airdrop pool submissions (dispenser deposits)
  AirdropPool: a
    .model({
      owner: a.string(),
      windowId: a.string().required(), // YYYY-MM-DD
      tokenPolicyId: a.string(),
      tokenName: a.string(),
      amountAda: a.float().required(), // ADA value contributed to the pool
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('windowId'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Mining System Components
  CircleOfTrustMember: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      memberId: a.string().required(),
      memberName: a.string().required(),
      isOnline: a.boolean().default(false),
      addedAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  Bond: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      bondedUserId: a.string().required(),
      bondedUserName: a.string().required(),
      isOnline: a.boolean().default(false),
      createdAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  WalletConnection: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      walletAddress: a.string().required(),
      isConnected: a.boolean().default(false),
      connectedAt: a.datetime(),
      lastTransactionHash: a.string(),
      expiresAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner()]),

  DailyStreak: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      currentStreak: a.integer().default(0),
      longestStreak: a.integer().default(0),
      lastActiveDate: a.date(),
      streakStartDate: a.date(),
    })
    .authorization((allow) => [allow.owner()]),

  MiningRate: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      baseRates: a.json().required(), // { online: number, walking: object, clicking: object }
      boosters: a.json().required(), // { online: number, circleOfTrust: object, connect: object }
      bonuses: a.json().required(), // { online: number, bonds: object, streak: object }
      totalRate: a.float().required(),
      lastCalculated: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.owner().to(['read'])
    ]),

  MiningReward: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      date: a.date().required(),
      baseReward: a.float().required(),
      boosterMultiplier: a.float().required(),
      bonusMultiplier: a.float().required(),
      finalReward: a.float().required(),
      stepsCount: a.integer(),
      clicksCount: a.integer(),
      circleOfTrustMembers: a.integer(),
      bondsCount: a.integer(),
      streakDays: a.integer(),
      walletConnected: a.boolean(),
      calculatedAt: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.owner().to(['read'])
    ]),

  UserSubscription: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      type: a.enum(['sub', 'premium']),
      status: a.enum(['active', 'cancelled', 'expired']),
      startDate: a.datetime().required(),
      endDate: a.datetime().required(),
      price: a.float().required(),
      paymentMethod: a.string(),
      transactionId: a.string(),
    })
    .authorization((allow) => [allow.owner()]),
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