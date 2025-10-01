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
`;
export const getAirdropPool = /* GraphQL */ `
  query GetAirdropPool($id: ID!) {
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
`;
export const getBond = /* GraphQL */ `
  query GetBond($id: ID!) {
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
`;
export const getCircleOfTrustMember = /* GraphQL */ `
  query GetCircleOfTrustMember($id: ID!) {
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
`;
export const getClickBatch = /* GraphQL */ `
  query GetClickBatch($id: ID!) {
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
export const getDailyStreak = /* GraphQL */ `
  query GetDailyStreak($id: ID!) {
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
export const getMiningRate = /* GraphQL */ `
  query GetMiningRate($id: ID!) {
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
`;
export const getMiningReward = /* GraphQL */ `
  query GetMiningReward($id: ID!) {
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
export const getSettlementWindow = /* GraphQL */ `
  query GetSettlementWindow($id: String!) {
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
`;
export const getUser = /* GraphQL */ `
  query GetUser($id: ID!) {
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
`;
export const getUserSubscription = /* GraphQL */ `
  query GetUserSubscription($id: ID!) {
    getUserSubscription(id: $id) {
      createdAt
      endDate
      id
      owner
      paymentMethod
      price
      startDate
      status
      transactionId
      type
      updatedAt
      userId
      __typename
    }
  }
`;
export const getWalletConnection = /* GraphQL */ `
  query GetWalletConnection($id: ID!) {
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
export const listAirdropClaimByUserId = /* GraphQL */ `
  query ListAirdropClaimByUserId(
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
`;
export const listAirdropPoolByWindowId = /* GraphQL */ `
  query ListAirdropPoolByWindowId(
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
`;
export const listAirdropPools = /* GraphQL */ `
  query ListAirdropPools(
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
`;
export const listBonds = /* GraphQL */ `
  query ListBonds(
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
`;
export const listCircleOfTrustMembers = /* GraphQL */ `
  query ListCircleOfTrustMembers(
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
`;
export const listClickBatches = /* GraphQL */ `
  query ListClickBatches(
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
export const listDailyStreaks = /* GraphQL */ `
  query ListDailyStreaks(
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
export const listMiningRates = /* GraphQL */ `
  query ListMiningRates(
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
`;
export const listMiningRewards = /* GraphQL */ `
  query ListMiningRewards(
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
export const listSettlementWindows = /* GraphQL */ `
  query ListSettlementWindows(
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
`;
export const listUserSubscriptions = /* GraphQL */ `
  query ListUserSubscriptions(
    $filter: ModelUserSubscriptionFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listUserSubscriptions(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        createdAt
        endDate
        id
        owner
        paymentMethod
        price
        startDate
        status
        transactionId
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
export const listUsers = /* GraphQL */ `
  query ListUsers(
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
`;
export const listWalletConnections = /* GraphQL */ `
  query ListWalletConnections(
    $filter: ModelWalletConnectionFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listWalletConnections(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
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
`;
