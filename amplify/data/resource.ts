import { defineData } from '@aws-amplify/backend';

const schema = /* GraphQL */ `
  type User @model @auth(rules: [{ allow: owner }]) {
    id: ID!
    username: String!
    email: String!
    coBalance: Int @default(value: 0)
    totalMined: Int @default(value: 0)
    lastMined: String
    createdAt: AWSDateTime!
    updatedAt: AWSDateTime!
  }

  type Airdrop @model @auth(rules: [{ allow: owner }]) {
    id: ID!
    userId: String!
    amount: Int!
    type: String!
    description: String
    status: String!
    transactionId: String
    createdAt: AWSDateTime!
    updatedAt: AWSDateTime!
  }

  type Settlement @model @auth(rules: [{ allow: owner }]) {
    id: ID!
    userId: String!
    amount: Int!
    type: String!
    timestamp: String!
    status: String!
    details: String
    createdAt: AWSDateTime!
    updatedAt: AWSDateTime!
  }

  type DailyData @model @auth(rules: [{ allow: owner }]) {
    id: ID!
    userId: String!
    date: String!
    steps: Int!
    clicks: Int!
    miningVerified: Boolean!
    rewardAmount: Int @default(value: 0)
    status: String!
    createdAt: AWSDateTime!
    updatedAt: AWSDateTime!
  }
`;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
