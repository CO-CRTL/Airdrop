/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

import * as APITypes from "./API";
type GeneratedQuery<InputType, OutputType> = string & {
  __generatedQueryInput: InputType;
  __generatedQueryOutput: OutputType;
};

export const getActivityStats = /* GraphQL */ `query GetActivityStats($id: ID!) {
  getActivityStats(id: $id) {
    createdAt
    dailyCOEarned
    dailyClicks
    dailySteps
    date
    id
    onlineTime
    owner
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetActivityStatsQueryVariables,
  APITypes.GetActivityStatsQuery
>;
export const getAirdropClaim = /* GraphQL */ `query GetAirdropClaim($id: ID!) {
  getAirdropClaim(id: $id) {
    amount
    claimedAt
    createdAt
    id
    owner
    status
    transactionHash
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetAirdropClaimQueryVariables,
  APITypes.GetAirdropClaimQuery
>;
export const getClickData = /* GraphQL */ `query GetClickData($id: ID!) {
  getClickData(id: $id) {
    createdAt
    id
    metadata
    owner
    timestamp
    type
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetClickDataQueryVariables,
  APITypes.GetClickDataQuery
>;
export const getCryptoData = /* GraphQL */ `query GetCryptoData($id: ID!) {
  getCryptoData(id: $id) {
    coinId
    createdAt
    currentPrice
    id
    lastUpdated
    marketCap
    name
    priceChange24h
    symbol
    updatedAt
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetCryptoDataQueryVariables,
  APITypes.GetCryptoDataQuery
>;
export const getDailySettlement = /* GraphQL */ `query GetDailySettlement($id: ID!) {
  getDailySettlement(id: $id) {
    createdAt
    date
    id
    processedAt
    s3Bucket
    s3Key
    settlementStatus
    totalCOEarned
    totalClicks
    totalSteps
    totalUsers
    transactionHash
    updatedAt
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetDailySettlementQueryVariables,
  APITypes.GetDailySettlementQuery
>;
export const getGlobalStats = /* GraphQL */ `query GetGlobalStats($id: String!) {
  getGlobalStats(id: $id) {
    coDispensed
    createdAt
    dailyPlatformClicks
    id
    lastUpdated
    snekBurned
    totalNewUsers
    totalPlatformCO
    updatedAt
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetGlobalStatsQueryVariables,
  APITypes.GetGlobalStatsQuery
>;
export const getMiningSession = /* GraphQL */ `query GetMiningSession($id: ID!) {
  getMiningSession(id: $id) {
    clicks
    coEarned
    createdAt
    endTime
    id
    isActive
    owner
    startTime
    steps
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetMiningSessionQueryVariables,
  APITypes.GetMiningSessionQuery
>;
export const getMiningVerification = /* GraphQL */ `query GetMiningVerification($id: ID!) {
  getMiningVerification(id: $id) {
    adWatched
    clicksCount
    coEarned
    createdAt
    date
    id
    isVerified
    owner
    s3Key
    settlementStatus
    stepsCount
    transactionHash
    updatedAt
    userId
    verificationTime
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetMiningVerificationQueryVariables,
  APITypes.GetMiningVerificationQuery
>;
export const getReferralReward = /* GraphQL */ `query GetReferralReward($id: ID!) {
  getReferralReward(id: $id) {
    createdAt
    id
    owner
    referredId
    referrerId
    rewardAmount
    status
    updatedAt
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetReferralRewardQueryVariables,
  APITypes.GetReferralRewardQuery
>;
export const getUser = /* GraphQL */ `query GetUser($id: ID!) {
  getUser(id: $id) {
    createdAt
    email
    id
    onlineTime
    owner
    profilePicture
    totalCOEarned
    totalClicks
    totalSteps
    updatedAt
    username
    __typename
  }
}
` as GeneratedQuery<APITypes.GetUserQueryVariables, APITypes.GetUserQuery>;
export const listActivityStats = /* GraphQL */ `query ListActivityStats(
  $filter: ModelActivityStatsFilterInput
  $limit: Int
  $nextToken: String
) {
  listActivityStats(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      dailyCOEarned
      dailyClicks
      dailySteps
      date
      id
      onlineTime
      owner
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListActivityStatsQueryVariables,
  APITypes.ListActivityStatsQuery
>;
export const listAirdropClaims = /* GraphQL */ `query ListAirdropClaims(
  $filter: ModelAirdropClaimFilterInput
  $limit: Int
  $nextToken: String
) {
  listAirdropClaims(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      amount
      claimedAt
      createdAt
      id
      owner
      status
      transactionHash
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListAirdropClaimsQueryVariables,
  APITypes.ListAirdropClaimsQuery
>;
export const listClickData = /* GraphQL */ `query ListClickData(
  $filter: ModelClickDataFilterInput
  $limit: Int
  $nextToken: String
) {
  listClickData(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      id
      metadata
      owner
      timestamp
      type
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListClickDataQueryVariables,
  APITypes.ListClickDataQuery
>;
export const listCryptoData = /* GraphQL */ `query ListCryptoData(
  $filter: ModelCryptoDataFilterInput
  $limit: Int
  $nextToken: String
) {
  listCryptoData(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      coinId
      createdAt
      currentPrice
      id
      lastUpdated
      marketCap
      name
      priceChange24h
      symbol
      updatedAt
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListCryptoDataQueryVariables,
  APITypes.ListCryptoDataQuery
>;
export const listDailySettlements = /* GraphQL */ `query ListDailySettlements(
  $filter: ModelDailySettlementFilterInput
  $limit: Int
  $nextToken: String
) {
  listDailySettlements(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      date
      id
      processedAt
      s3Bucket
      s3Key
      settlementStatus
      totalCOEarned
      totalClicks
      totalSteps
      totalUsers
      transactionHash
      updatedAt
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListDailySettlementsQueryVariables,
  APITypes.ListDailySettlementsQuery
>;
export const listGlobalStats = /* GraphQL */ `query ListGlobalStats(
  $filter: ModelGlobalStatsFilterInput
  $id: String
  $limit: Int
  $nextToken: String
  $sortDirection: ModelSortDirection
) {
  listGlobalStats(
    filter: $filter
    id: $id
    limit: $limit
    nextToken: $nextToken
    sortDirection: $sortDirection
  ) {
    items {
      coDispensed
      createdAt
      dailyPlatformClicks
      id
      lastUpdated
      snekBurned
      totalNewUsers
      totalPlatformCO
      updatedAt
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListGlobalStatsQueryVariables,
  APITypes.ListGlobalStatsQuery
>;
export const listMiningSessions = /* GraphQL */ `query ListMiningSessions(
  $filter: ModelMiningSessionFilterInput
  $limit: Int
  $nextToken: String
) {
  listMiningSessions(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      clicks
      coEarned
      createdAt
      endTime
      id
      isActive
      owner
      startTime
      steps
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListMiningSessionsQueryVariables,
  APITypes.ListMiningSessionsQuery
>;
export const listMiningVerifications = /* GraphQL */ `query ListMiningVerifications(
  $filter: ModelMiningVerificationFilterInput
  $limit: Int
  $nextToken: String
) {
  listMiningVerifications(
    filter: $filter
    limit: $limit
    nextToken: $nextToken
  ) {
    items {
      adWatched
      clicksCount
      coEarned
      createdAt
      date
      id
      isVerified
      owner
      s3Key
      settlementStatus
      stepsCount
      transactionHash
      updatedAt
      userId
      verificationTime
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListMiningVerificationsQueryVariables,
  APITypes.ListMiningVerificationsQuery
>;
export const listReferralRewards = /* GraphQL */ `query ListReferralRewards(
  $filter: ModelReferralRewardFilterInput
  $limit: Int
  $nextToken: String
) {
  listReferralRewards(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      id
      owner
      referredId
      referrerId
      rewardAmount
      status
      updatedAt
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListReferralRewardsQueryVariables,
  APITypes.ListReferralRewardsQuery
>;
export const listUsers = /* GraphQL */ `query ListUsers(
  $filter: ModelUserFilterInput
  $limit: Int
  $nextToken: String
) {
  listUsers(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      email
      id
      onlineTime
      owner
      profilePicture
      totalCOEarned
      totalClicks
      totalSteps
      updatedAt
      username
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<APITypes.ListUsersQueryVariables, APITypes.ListUsersQuery>;
