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

  ActivityStats: a
    .model({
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
    .authorization((allow) => [allow.guest()]),

  AirdropClaim: a
    .model({
      userId: a.string().required(),
      amount: a.float().required(),
      claimedAt: a.datetime(),
      status: a.enum(['pending', 'completed', 'failed']),
      transactionHash: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  ReferralReward: a
    .model({
      referrerId: a.string().required(),
      referredId: a.string().required(),
      rewardAmount: a.float().required(),
      status: a.enum(['pending', 'completed', 'failed']),
      createdAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  ClickData: a
    .model({
      userId: a.string().required(),
      type: a.enum(['ad', 'mining', 'claim']),
      timestamp: a.datetime().required(),
      metadata: a.json(),
    })
    .authorization((allow) => [allow.owner()]),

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
    .authorization((allow) => [allow.guest()]),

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
    .authorization((allow) => [allow.guest()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});

/*== STEP 2 ===============================================================
Go to your frontend source code. From your client-side code, generate a
Data client to make CRUDL requests to your table. (THIS SNIPPET WILL ONLY
WORK IN THE FRONTEND CODE FILE.)

Using JavaScript or Next.js React Server Components, Middleware, Server 
Actions or Pages Router? Review how to generate Data clients for those use
cases: https://docs.amplify.aws/gen2/build-a-backend/data/connect-to-API/
=========================================================================*/

/*
"use client"
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

const client = generateClient<Schema>() // use this Data client for CRUDL requests
*/

/*== STEP 3 ===============================================================
Fetch records from the database and use them in your frontend component.
(THIS SNIPPET WILL ONLY WORK IN THE FRONTEND CODE FILE.)
=========================================================================*/

/* For example, in a React component, you can use this snippet in your
  function's RETURN statement */
// const { data: todos } = await client.models.Todo.list()

// return <ul>{todos.map(todo => <li key={todo.id}>{todo.content}</li>)}</ul>
