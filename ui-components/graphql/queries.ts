/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const getActivityStats = /* GraphQL */ `
  query GetActivityStats($id: ID!) {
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
`;
export const getAirdropClaim = /* GraphQL */ `
  query GetAirdropClaim($id: ID!) {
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
`;
export const getClickData = /* GraphQL */ `
  query GetClickData($id: ID!) {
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
`;
export const getCryptoData = /* GraphQL */ `
  query GetCryptoData($id: ID!) {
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
`;
export const getDailySettlement = /* GraphQL */ `
  query GetDailySettlement($id: ID!) {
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
`;
export const getGlobalStats = /* GraphQL */ `
  query GetGlobalStats($id: String!) {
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
`;
export const getMiningSession = /* GraphQL */ `
  query GetMiningSession($id: ID!) {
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
`;
export const getMiningVerification = /* GraphQL */ `
  query GetMiningVerification($id: ID!) {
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
`;
export const getReferralReward = /* GraphQL */ `
  query GetReferralReward($id: ID!) {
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
`;
export const getUser = /* GraphQL */ `
  query GetUser($id: ID!) {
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
`;
export const listActivityStats = /* GraphQL */ `
  query ListActivityStats(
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
`;
export const listAirdropClaims = /* GraphQL */ `
  query ListAirdropClaims(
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
`;
export const listClickData = /* GraphQL */ `
  query ListClickData(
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
`;
export const listCryptoData = /* GraphQL */ `
  query ListCryptoData(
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
`;
export const listDailySettlements = /* GraphQL */ `
  query ListDailySettlements(
    $filter: ModelDailySettlementFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listDailySettlements(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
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
`;
export const listGlobalStats = /* GraphQL */ `
  query ListGlobalStats(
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
`;
export const listMiningSessions = /* GraphQL */ `
  query ListMiningSessions(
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
`;
export const listMiningVerifications = /* GraphQL */ `
  query ListMiningVerifications(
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
`;
export const listReferralRewards = /* GraphQL */ `
  query ListReferralRewards(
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
`;
export const listUsers = /* GraphQL */ `
  query ListUsers(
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
`;
