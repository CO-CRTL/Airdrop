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
    burnMode
    claimedAt
    coBurnAmount
    createdAt
    id
    owner
    status
    totalFeeAda
    transactionHash
    updatedAt
    userId
    windowIds
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetAirdropClaimQueryVariables,
  APITypes.GetAirdropClaimQuery
>;
export const getAirdropPool = /* GraphQL */ `query GetAirdropPool($id: ID!) {
  getAirdropPool(id: $id) {
    amountAda
    createdAt
    id
    owner
    tokenName
    tokenPolicyId
    updatedAt
    windowId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetAirdropPoolQueryVariables,
  APITypes.GetAirdropPoolQuery
>;
export const getBond = /* GraphQL */ `query GetBond($id: ID!) {
  getBond(id: $id) {
    bondedUserId
    bondedUserName
    createdAt
    id
    isOnline
    owner
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<APITypes.GetBondQueryVariables, APITypes.GetBondQuery>;
export const getCircleOfTrustMember = /* GraphQL */ `query GetCircleOfTrustMember($id: ID!) {
  getCircleOfTrustMember(id: $id) {
    addedAt
    createdAt
    id
    isOnline
    memberId
    memberName
    owner
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetCircleOfTrustMemberQueryVariables,
  APITypes.GetCircleOfTrustMemberQuery
>;
export const getClickBatch = /* GraphQL */ `query GetClickBatch($id: ID!) {
  getClickBatch(id: $id) {
    batchId
    clickCount
    coEarned
    createdAt
    endTime
    id
    isVerified
    owner
    startTime
    updatedAt
    userId
    verificationTime
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetClickBatchQueryVariables,
  APITypes.GetClickBatchQuery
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
export const getDailyStreak = /* GraphQL */ `query GetDailyStreak($id: ID!) {
  getDailyStreak(id: $id) {
    createdAt
    currentStreak
    id
    lastActiveDate
    longestStreak
    owner
    streakStartDate
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetDailyStreakQueryVariables,
  APITypes.GetDailyStreakQuery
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
export const getMiningRate = /* GraphQL */ `query GetMiningRate($id: ID!) {
  getMiningRate(id: $id) {
    baseRates
    bonuses
    boosters
    createdAt
    id
    lastCalculated
    owner
    totalRate
    updatedAt
    userId
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetMiningRateQueryVariables,
  APITypes.GetMiningRateQuery
>;
export const getMiningReward = /* GraphQL */ `query GetMiningReward($id: ID!) {
  getMiningReward(id: $id) {
    baseReward
    bondsCount
    bonusMultiplier
    boosterMultiplier
    calculatedAt
    circleOfTrustMembers
    clicksCount
    createdAt
    date
    finalReward
    id
    owner
    stepsCount
    streakDays
    updatedAt
    userId
    walletConnected
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetMiningRewardQueryVariables,
  APITypes.GetMiningRewardQuery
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
export const getSettlementWindow = /* GraphQL */ `query GetSettlementWindow($id: String!) {
  getSettlementWindow(id: $id) {
    createdAt
    eligibleUserIds
    id
    isSettled
    owner
    settledAt
    totalPoolAda
    updatedAt
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetSettlementWindowQueryVariables,
  APITypes.GetSettlementWindowQuery
>;
export const getUser = /* GraphQL */ `query GetUser($id: ID!) {
  getUser(id: $id) {
    cotOnlineCount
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
export const getWalletConnection = /* GraphQL */ `query GetWalletConnection($id: ID!) {
  getWalletConnection(id: $id) {
    connectedAt
    createdAt
    expiresAt
    id
    isConnected
    lastTransactionHash
    owner
    updatedAt
    userId
    walletAddress
    __typename
  }
}
` as GeneratedQuery<
  APITypes.GetWalletConnectionQueryVariables,
  APITypes.GetWalletConnectionQuery
>;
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
export const listAirdropClaimByUserId = /* GraphQL */ `query ListAirdropClaimByUserId(
  $filter: ModelAirdropClaimFilterInput
  $limit: Int
  $nextToken: String
  $sortDirection: ModelSortDirection
  $userId: String!
) {
  listAirdropClaimByUserId(
    filter: $filter
    limit: $limit
    nextToken: $nextToken
    sortDirection: $sortDirection
    userId: $userId
  ) {
    items {
      amount
      burnMode
      claimedAt
      coBurnAmount
      createdAt
      id
      owner
      status
      totalFeeAda
      transactionHash
      updatedAt
      userId
      windowIds
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListAirdropClaimByUserIdQueryVariables,
  APITypes.ListAirdropClaimByUserIdQuery
>;
export const listAirdropClaims = /* GraphQL */ `query ListAirdropClaims(
  $filter: ModelAirdropClaimFilterInput
  $limit: Int
  $nextToken: String
) {
  listAirdropClaims(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      amount
      burnMode
      claimedAt
      coBurnAmount
      createdAt
      id
      owner
      status
      totalFeeAda
      transactionHash
      updatedAt
      userId
      windowIds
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
export const listAirdropPoolByWindowId = /* GraphQL */ `query ListAirdropPoolByWindowId(
  $filter: ModelAirdropPoolFilterInput
  $limit: Int
  $nextToken: String
  $sortDirection: ModelSortDirection
  $windowId: String!
) {
  listAirdropPoolByWindowId(
    filter: $filter
    limit: $limit
    nextToken: $nextToken
    sortDirection: $sortDirection
    windowId: $windowId
  ) {
    items {
      amountAda
      createdAt
      id
      owner
      tokenName
      tokenPolicyId
      updatedAt
      windowId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListAirdropPoolByWindowIdQueryVariables,
  APITypes.ListAirdropPoolByWindowIdQuery
>;
export const listAirdropPools = /* GraphQL */ `query ListAirdropPools(
  $filter: ModelAirdropPoolFilterInput
  $limit: Int
  $nextToken: String
) {
  listAirdropPools(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      amountAda
      createdAt
      id
      owner
      tokenName
      tokenPolicyId
      updatedAt
      windowId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListAirdropPoolsQueryVariables,
  APITypes.ListAirdropPoolsQuery
>;
export const listBonds = /* GraphQL */ `query ListBonds(
  $filter: ModelBondFilterInput
  $limit: Int
  $nextToken: String
) {
  listBonds(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      bondedUserId
      bondedUserName
      createdAt
      id
      isOnline
      owner
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<APITypes.ListBondsQueryVariables, APITypes.ListBondsQuery>;
export const listCircleOfTrustMembers = /* GraphQL */ `query ListCircleOfTrustMembers(
  $filter: ModelCircleOfTrustMemberFilterInput
  $limit: Int
  $nextToken: String
) {
  listCircleOfTrustMembers(
    filter: $filter
    limit: $limit
    nextToken: $nextToken
  ) {
    items {
      addedAt
      createdAt
      id
      isOnline
      memberId
      memberName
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
  APITypes.ListCircleOfTrustMembersQueryVariables,
  APITypes.ListCircleOfTrustMembersQuery
>;
export const listClickBatches = /* GraphQL */ `query ListClickBatches(
  $filter: ModelClickBatchFilterInput
  $limit: Int
  $nextToken: String
) {
  listClickBatches(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      batchId
      clickCount
      coEarned
      createdAt
      endTime
      id
      isVerified
      owner
      startTime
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
  APITypes.ListClickBatchesQueryVariables,
  APITypes.ListClickBatchesQuery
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
export const listDailyStreaks = /* GraphQL */ `query ListDailyStreaks(
  $filter: ModelDailyStreakFilterInput
  $limit: Int
  $nextToken: String
) {
  listDailyStreaks(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      createdAt
      currentStreak
      id
      lastActiveDate
      longestStreak
      owner
      streakStartDate
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListDailyStreaksQueryVariables,
  APITypes.ListDailyStreaksQuery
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
export const listMiningRates = /* GraphQL */ `query ListMiningRates(
  $filter: ModelMiningRateFilterInput
  $limit: Int
  $nextToken: String
) {
  listMiningRates(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      baseRates
      bonuses
      boosters
      createdAt
      id
      lastCalculated
      owner
      totalRate
      updatedAt
      userId
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListMiningRatesQueryVariables,
  APITypes.ListMiningRatesQuery
>;
export const listMiningRewards = /* GraphQL */ `query ListMiningRewards(
  $filter: ModelMiningRewardFilterInput
  $limit: Int
  $nextToken: String
) {
  listMiningRewards(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      baseReward
      bondsCount
      bonusMultiplier
      boosterMultiplier
      calculatedAt
      circleOfTrustMembers
      clicksCount
      createdAt
      date
      finalReward
      id
      owner
      stepsCount
      streakDays
      updatedAt
      userId
      walletConnected
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListMiningRewardsQueryVariables,
  APITypes.ListMiningRewardsQuery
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
export const listSettlementWindows = /* GraphQL */ `query ListSettlementWindows(
  $filter: ModelSettlementWindowFilterInput
  $id: String
  $limit: Int
  $nextToken: String
  $sortDirection: ModelSortDirection
) {
  listSettlementWindows(
    filter: $filter
    id: $id
    limit: $limit
    nextToken: $nextToken
    sortDirection: $sortDirection
  ) {
    items {
      createdAt
      eligibleUserIds
      id
      isSettled
      owner
      settledAt
      totalPoolAda
      updatedAt
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListSettlementWindowsQueryVariables,
  APITypes.ListSettlementWindowsQuery
>;
export const listUsers = /* GraphQL */ `query ListUsers(
  $filter: ModelUserFilterInput
  $limit: Int
  $nextToken: String
) {
  listUsers(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      cotOnlineCount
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
export const listWalletConnections = /* GraphQL */ `query ListWalletConnections(
  $filter: ModelWalletConnectionFilterInput
  $limit: Int
  $nextToken: String
) {
  listWalletConnections(filter: $filter, limit: $limit, nextToken: $nextToken) {
    items {
      connectedAt
      createdAt
      expiresAt
      id
      isConnected
      lastTransactionHash
      owner
      updatedAt
      userId
      walletAddress
      __typename
    }
    nextToken
    __typename
  }
}
` as GeneratedQuery<
  APITypes.ListWalletConnectionsQueryVariables,
  APITypes.ListWalletConnectionsQuery
>;
