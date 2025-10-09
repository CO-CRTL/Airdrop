/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const getActivityStats = /* GraphQL */ `
  query GetActivityStats($id: ID!) {
    getActivityStats(id: $id) {
      createdAt
      dailyCOEarned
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
export const getDailyActivity = /* GraphQL */ `
  query GetDailyActivity($id: ID!) {
    getDailyActivity(id: $id) {
      activeCompleted
      address
      connectCompleted
      createdAt
      date
      id
      owner
      timestamp
      updatedAt
      userId
      __typename
    }
  }
`;
export const getDailySettlement = /* GraphQL */ `
  query GetDailySettlement($id: ID!) {
    getDailySettlement(id: $id) {
      cardanoEpoch
      createdAt
      date
      epochValidated
      id
      processedAt
      s3Bucket
      s3Key
      settlementStatus
      totalCOEarned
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
      createdAt
      date
      finalReward
      id
      owner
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
      coEarned
      createdAt
      endTime
      id
      isActive
      owner
      startTime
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
      coEarned
      createdAt
      date
      id
      isVerified
      owner
      s3Key
      settlementStatus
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
  query GetSettlementWindow($id: ID!) {
    getSettlementWindow(id: $id) {
      cardanoEpoch
      createdAt
      eligibleUserIds
      endDate
      epochValidated
      id
      isSettled
      settledAt
      settlementTimestamp
      startDate
      totalPlayDistributed
      totalPoolAda
      totalUsers
      updatedAt
      windowId
      __typename
    }
  }
`;
export const getTokenAsset = /* GraphQL */ `
  query GetTokenAsset($id: ID!) {
    getTokenAsset(id: $id) {
      createdAt
      currentLevel
      firstDispensedAt
      id
      isActive
      lastLevelUnlockedAt
      levelHistory
      minDailyAda
      policyId
      tokenName
      totalAdaDispensed
      totalPlayers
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
      isStaking
      lastStakingCheck
      onlineTime
      owner
      profilePicture
      stakeAmount
      stakeEpochRegistered
      stakePoolId
      stakePoolName
      totalCOEarned
      updatedAt
      username
      walletAddress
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
export const listDailyActivities = /* GraphQL */ `
  query ListDailyActivities(
    $filter: ModelDailyActivityFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listDailyActivities(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        activeCompleted
        address
        connectCompleted
        createdAt
        date
        id
        owner
        timestamp
        updatedAt
        userId
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listDailyActivityByDate = /* GraphQL */ `
  query ListDailyActivityByDate(
    $date: String!
    $filter: ModelDailyActivityFilterInput
    $limit: Int
    $nextToken: String
    $sortDirection: ModelSortDirection
  ) {
    listDailyActivityByDate(
      date: $date
      filter: $filter
      limit: $limit
      nextToken: $nextToken
      sortDirection: $sortDirection
    ) {
      items {
        activeCompleted
        address
        connectCompleted
        createdAt
        date
        id
        owner
        timestamp
        updatedAt
        userId
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listDailyActivityByUserId = /* GraphQL */ `
  query ListDailyActivityByUserId(
    $filter: ModelDailyActivityFilterInput
    $limit: Int
    $nextToken: String
    $sortDirection: ModelSortDirection
    $userId: String!
  ) {
    listDailyActivityByUserId(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
      sortDirection: $sortDirection
      userId: $userId
    ) {
      items {
        activeCompleted
        address
        connectCompleted
        createdAt
        date
        id
        owner
        timestamp
        updatedAt
        userId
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
        cardanoEpoch
        createdAt
        date
        epochValidated
        id
        processedAt
        s3Bucket
        s3Key
        settlementStatus
        totalCOEarned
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
        createdAt
        date
        finalReward
        id
        owner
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
        coEarned
        createdAt
        endTime
        id
        isActive
        owner
        startTime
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
        coEarned
        createdAt
        date
        id
        isVerified
        owner
        s3Key
        settlementStatus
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
export const listSettlementWindowByWindowId = /* GraphQL */ `
  query ListSettlementWindowByWindowId(
    $filter: ModelSettlementWindowFilterInput
    $limit: Int
    $nextToken: String
    $sortDirection: ModelSortDirection
    $windowId: String!
  ) {
    listSettlementWindowByWindowId(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
      sortDirection: $sortDirection
      windowId: $windowId
    ) {
      items {
        cardanoEpoch
        createdAt
        eligibleUserIds
        endDate
        epochValidated
        id
        isSettled
        settledAt
        settlementTimestamp
        startDate
        totalPlayDistributed
        totalPoolAda
        totalUsers
        updatedAt
        windowId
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
    $limit: Int
    $nextToken: String
  ) {
    listSettlementWindows(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        cardanoEpoch
        createdAt
        eligibleUserIds
        endDate
        epochValidated
        id
        isSettled
        settledAt
        settlementTimestamp
        startDate
        totalPlayDistributed
        totalPoolAda
        totalUsers
        updatedAt
        windowId
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listTokenAssetByCurrentLevel = /* GraphQL */ `
  query ListTokenAssetByCurrentLevel(
    $currentLevel: Int!
    $filter: ModelTokenAssetFilterInput
    $limit: Int
    $nextToken: String
    $sortDirection: ModelSortDirection
  ) {
    listTokenAssetByCurrentLevel(
      currentLevel: $currentLevel
      filter: $filter
      limit: $limit
      nextToken: $nextToken
      sortDirection: $sortDirection
    ) {
      items {
        createdAt
        currentLevel
        firstDispensedAt
        id
        isActive
        lastLevelUnlockedAt
        levelHistory
        minDailyAda
        policyId
        tokenName
        totalAdaDispensed
        totalPlayers
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listTokenAssetByPolicyId = /* GraphQL */ `
  query ListTokenAssetByPolicyId(
    $filter: ModelTokenAssetFilterInput
    $limit: Int
    $nextToken: String
    $policyId: String!
    $sortDirection: ModelSortDirection
  ) {
    listTokenAssetByPolicyId(
      filter: $filter
      limit: $limit
      nextToken: $nextToken
      policyId: $policyId
      sortDirection: $sortDirection
    ) {
      items {
        createdAt
        currentLevel
        firstDispensedAt
        id
        isActive
        lastLevelUnlockedAt
        levelHistory
        minDailyAda
        policyId
        tokenName
        totalAdaDispensed
        totalPlayers
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listTokenAssets = /* GraphQL */ `
  query ListTokenAssets(
    $filter: ModelTokenAssetFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listTokenAssets(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        createdAt
        currentLevel
        firstDispensedAt
        id
        isActive
        lastLevelUnlockedAt
        levelHistory
        minDailyAda
        policyId
        tokenName
        totalAdaDispensed
        totalPlayers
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
        isStaking
        lastStakingCheck
        onlineTime
        owner
        profilePicture
        stakeAmount
        stakeEpochRegistered
        stakePoolId
        stakePoolName
        totalCOEarned
        updatedAt
        username
        walletAddress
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
