/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const onCreateActivityStats = /* GraphQL */ `
  subscription OnCreateActivityStats(
    $filter: ModelSubscriptionActivityStatsFilterInput
    $owner: String
  ) {
    onCreateActivityStats(filter: $filter, owner: $owner) {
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
export const onCreateAirdropClaim = /* GraphQL */ `
  subscription OnCreateAirdropClaim(
    $filter: ModelSubscriptionAirdropClaimFilterInput
    $owner: String
  ) {
    onCreateAirdropClaim(filter: $filter, owner: $owner) {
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
export const onCreateAirdropPool = /* GraphQL */ `
  subscription OnCreateAirdropPool(
    $filter: ModelSubscriptionAirdropPoolFilterInput
    $owner: String
  ) {
    onCreateAirdropPool(filter: $filter, owner: $owner) {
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
export const onCreateBond = /* GraphQL */ `
  subscription OnCreateBond(
    $filter: ModelSubscriptionBondFilterInput
    $owner: String
  ) {
    onCreateBond(filter: $filter, owner: $owner) {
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
export const onCreateCircleOfTrustMember = /* GraphQL */ `
  subscription OnCreateCircleOfTrustMember(
    $filter: ModelSubscriptionCircleOfTrustMemberFilterInput
    $owner: String
  ) {
    onCreateCircleOfTrustMember(filter: $filter, owner: $owner) {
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
export const onCreateClickBatch = /* GraphQL */ `
  subscription OnCreateClickBatch(
    $filter: ModelSubscriptionClickBatchFilterInput
    $owner: String
  ) {
    onCreateClickBatch(filter: $filter, owner: $owner) {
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
export const onCreateClickData = /* GraphQL */ `
  subscription OnCreateClickData(
    $filter: ModelSubscriptionClickDataFilterInput
    $owner: String
  ) {
    onCreateClickData(filter: $filter, owner: $owner) {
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
export const onCreateCryptoData = /* GraphQL */ `
  subscription OnCreateCryptoData(
    $filter: ModelSubscriptionCryptoDataFilterInput
  ) {
    onCreateCryptoData(filter: $filter) {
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
export const onCreateDailySettlement = /* GraphQL */ `
  subscription OnCreateDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onCreateDailySettlement(filter: $filter) {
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
export const onCreateDailyStreak = /* GraphQL */ `
  subscription OnCreateDailyStreak(
    $filter: ModelSubscriptionDailyStreakFilterInput
    $owner: String
  ) {
    onCreateDailyStreak(filter: $filter, owner: $owner) {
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
export const onCreateGlobalStats = /* GraphQL */ `
  subscription OnCreateGlobalStats(
    $filter: ModelSubscriptionGlobalStatsFilterInput
  ) {
    onCreateGlobalStats(filter: $filter) {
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
export const onCreateMiningRate = /* GraphQL */ `
  subscription OnCreateMiningRate(
    $filter: ModelSubscriptionMiningRateFilterInput
    $owner: String
  ) {
    onCreateMiningRate(filter: $filter, owner: $owner) {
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
export const onCreateMiningReward = /* GraphQL */ `
  subscription OnCreateMiningReward(
    $filter: ModelSubscriptionMiningRewardFilterInput
    $owner: String
  ) {
    onCreateMiningReward(filter: $filter, owner: $owner) {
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
export const onCreateMiningSession = /* GraphQL */ `
  subscription OnCreateMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onCreateMiningSession(filter: $filter, owner: $owner) {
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
export const onCreateMiningVerification = /* GraphQL */ `
  subscription OnCreateMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onCreateMiningVerification(filter: $filter, owner: $owner) {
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
export const onCreateReferralReward = /* GraphQL */ `
  subscription OnCreateReferralReward(
    $filter: ModelSubscriptionReferralRewardFilterInput
    $owner: String
  ) {
    onCreateReferralReward(filter: $filter, owner: $owner) {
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
export const onCreateSettlementWindow = /* GraphQL */ `
  subscription OnCreateSettlementWindow(
    $filter: ModelSubscriptionSettlementWindowFilterInput
    $owner: String
  ) {
    onCreateSettlementWindow(filter: $filter, owner: $owner) {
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
export const onCreateUser = /* GraphQL */ `
  subscription OnCreateUser(
    $filter: ModelSubscriptionUserFilterInput
    $owner: String
  ) {
    onCreateUser(filter: $filter, owner: $owner) {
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
export const onCreateUserSubscription = /* GraphQL */ `
  subscription OnCreateUserSubscription(
    $filter: ModelSubscriptionUserSubscriptionFilterInput
    $owner: String
  ) {
    onCreateUserSubscription(filter: $filter, owner: $owner) {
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
export const onCreateWalletConnection = /* GraphQL */ `
  subscription OnCreateWalletConnection(
    $filter: ModelSubscriptionWalletConnectionFilterInput
    $owner: String
  ) {
    onCreateWalletConnection(filter: $filter, owner: $owner) {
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
export const onDeleteActivityStats = /* GraphQL */ `
  subscription OnDeleteActivityStats(
    $filter: ModelSubscriptionActivityStatsFilterInput
    $owner: String
  ) {
    onDeleteActivityStats(filter: $filter, owner: $owner) {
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
export const onDeleteAirdropClaim = /* GraphQL */ `
  subscription OnDeleteAirdropClaim(
    $filter: ModelSubscriptionAirdropClaimFilterInput
    $owner: String
  ) {
    onDeleteAirdropClaim(filter: $filter, owner: $owner) {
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
export const onDeleteAirdropPool = /* GraphQL */ `
  subscription OnDeleteAirdropPool(
    $filter: ModelSubscriptionAirdropPoolFilterInput
    $owner: String
  ) {
    onDeleteAirdropPool(filter: $filter, owner: $owner) {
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
export const onDeleteBond = /* GraphQL */ `
  subscription OnDeleteBond(
    $filter: ModelSubscriptionBondFilterInput
    $owner: String
  ) {
    onDeleteBond(filter: $filter, owner: $owner) {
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
export const onDeleteCircleOfTrustMember = /* GraphQL */ `
  subscription OnDeleteCircleOfTrustMember(
    $filter: ModelSubscriptionCircleOfTrustMemberFilterInput
    $owner: String
  ) {
    onDeleteCircleOfTrustMember(filter: $filter, owner: $owner) {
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
export const onDeleteClickBatch = /* GraphQL */ `
  subscription OnDeleteClickBatch(
    $filter: ModelSubscriptionClickBatchFilterInput
    $owner: String
  ) {
    onDeleteClickBatch(filter: $filter, owner: $owner) {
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
export const onDeleteClickData = /* GraphQL */ `
  subscription OnDeleteClickData(
    $filter: ModelSubscriptionClickDataFilterInput
    $owner: String
  ) {
    onDeleteClickData(filter: $filter, owner: $owner) {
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
export const onDeleteCryptoData = /* GraphQL */ `
  subscription OnDeleteCryptoData(
    $filter: ModelSubscriptionCryptoDataFilterInput
  ) {
    onDeleteCryptoData(filter: $filter) {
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
export const onDeleteDailySettlement = /* GraphQL */ `
  subscription OnDeleteDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onDeleteDailySettlement(filter: $filter) {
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
export const onDeleteDailyStreak = /* GraphQL */ `
  subscription OnDeleteDailyStreak(
    $filter: ModelSubscriptionDailyStreakFilterInput
    $owner: String
  ) {
    onDeleteDailyStreak(filter: $filter, owner: $owner) {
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
export const onDeleteGlobalStats = /* GraphQL */ `
  subscription OnDeleteGlobalStats(
    $filter: ModelSubscriptionGlobalStatsFilterInput
  ) {
    onDeleteGlobalStats(filter: $filter) {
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
export const onDeleteMiningRate = /* GraphQL */ `
  subscription OnDeleteMiningRate(
    $filter: ModelSubscriptionMiningRateFilterInput
    $owner: String
  ) {
    onDeleteMiningRate(filter: $filter, owner: $owner) {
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
export const onDeleteMiningReward = /* GraphQL */ `
  subscription OnDeleteMiningReward(
    $filter: ModelSubscriptionMiningRewardFilterInput
    $owner: String
  ) {
    onDeleteMiningReward(filter: $filter, owner: $owner) {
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
export const onDeleteMiningSession = /* GraphQL */ `
  subscription OnDeleteMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onDeleteMiningSession(filter: $filter, owner: $owner) {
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
export const onDeleteMiningVerification = /* GraphQL */ `
  subscription OnDeleteMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onDeleteMiningVerification(filter: $filter, owner: $owner) {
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
export const onDeleteReferralReward = /* GraphQL */ `
  subscription OnDeleteReferralReward(
    $filter: ModelSubscriptionReferralRewardFilterInput
    $owner: String
  ) {
    onDeleteReferralReward(filter: $filter, owner: $owner) {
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
export const onDeleteSettlementWindow = /* GraphQL */ `
  subscription OnDeleteSettlementWindow(
    $filter: ModelSubscriptionSettlementWindowFilterInput
    $owner: String
  ) {
    onDeleteSettlementWindow(filter: $filter, owner: $owner) {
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
export const onDeleteUser = /* GraphQL */ `
  subscription OnDeleteUser(
    $filter: ModelSubscriptionUserFilterInput
    $owner: String
  ) {
    onDeleteUser(filter: $filter, owner: $owner) {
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
export const onDeleteUserSubscription = /* GraphQL */ `
  subscription OnDeleteUserSubscription(
    $filter: ModelSubscriptionUserSubscriptionFilterInput
    $owner: String
  ) {
    onDeleteUserSubscription(filter: $filter, owner: $owner) {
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
export const onDeleteWalletConnection = /* GraphQL */ `
  subscription OnDeleteWalletConnection(
    $filter: ModelSubscriptionWalletConnectionFilterInput
    $owner: String
  ) {
    onDeleteWalletConnection(filter: $filter, owner: $owner) {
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
export const onUpdateActivityStats = /* GraphQL */ `
  subscription OnUpdateActivityStats(
    $filter: ModelSubscriptionActivityStatsFilterInput
    $owner: String
  ) {
    onUpdateActivityStats(filter: $filter, owner: $owner) {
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
export const onUpdateAirdropClaim = /* GraphQL */ `
  subscription OnUpdateAirdropClaim(
    $filter: ModelSubscriptionAirdropClaimFilterInput
    $owner: String
  ) {
    onUpdateAirdropClaim(filter: $filter, owner: $owner) {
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
export const onUpdateAirdropPool = /* GraphQL */ `
  subscription OnUpdateAirdropPool(
    $filter: ModelSubscriptionAirdropPoolFilterInput
    $owner: String
  ) {
    onUpdateAirdropPool(filter: $filter, owner: $owner) {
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
export const onUpdateBond = /* GraphQL */ `
  subscription OnUpdateBond(
    $filter: ModelSubscriptionBondFilterInput
    $owner: String
  ) {
    onUpdateBond(filter: $filter, owner: $owner) {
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
export const onUpdateCircleOfTrustMember = /* GraphQL */ `
  subscription OnUpdateCircleOfTrustMember(
    $filter: ModelSubscriptionCircleOfTrustMemberFilterInput
    $owner: String
  ) {
    onUpdateCircleOfTrustMember(filter: $filter, owner: $owner) {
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
export const onUpdateClickBatch = /* GraphQL */ `
  subscription OnUpdateClickBatch(
    $filter: ModelSubscriptionClickBatchFilterInput
    $owner: String
  ) {
    onUpdateClickBatch(filter: $filter, owner: $owner) {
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
export const onUpdateClickData = /* GraphQL */ `
  subscription OnUpdateClickData(
    $filter: ModelSubscriptionClickDataFilterInput
    $owner: String
  ) {
    onUpdateClickData(filter: $filter, owner: $owner) {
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
export const onUpdateCryptoData = /* GraphQL */ `
  subscription OnUpdateCryptoData(
    $filter: ModelSubscriptionCryptoDataFilterInput
  ) {
    onUpdateCryptoData(filter: $filter) {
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
export const onUpdateDailySettlement = /* GraphQL */ `
  subscription OnUpdateDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onUpdateDailySettlement(filter: $filter) {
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
export const onUpdateDailyStreak = /* GraphQL */ `
  subscription OnUpdateDailyStreak(
    $filter: ModelSubscriptionDailyStreakFilterInput
    $owner: String
  ) {
    onUpdateDailyStreak(filter: $filter, owner: $owner) {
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
export const onUpdateGlobalStats = /* GraphQL */ `
  subscription OnUpdateGlobalStats(
    $filter: ModelSubscriptionGlobalStatsFilterInput
  ) {
    onUpdateGlobalStats(filter: $filter) {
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
export const onUpdateMiningRate = /* GraphQL */ `
  subscription OnUpdateMiningRate(
    $filter: ModelSubscriptionMiningRateFilterInput
    $owner: String
  ) {
    onUpdateMiningRate(filter: $filter, owner: $owner) {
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
export const onUpdateMiningReward = /* GraphQL */ `
  subscription OnUpdateMiningReward(
    $filter: ModelSubscriptionMiningRewardFilterInput
    $owner: String
  ) {
    onUpdateMiningReward(filter: $filter, owner: $owner) {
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
export const onUpdateMiningSession = /* GraphQL */ `
  subscription OnUpdateMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onUpdateMiningSession(filter: $filter, owner: $owner) {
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
export const onUpdateMiningVerification = /* GraphQL */ `
  subscription OnUpdateMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onUpdateMiningVerification(filter: $filter, owner: $owner) {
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
export const onUpdateReferralReward = /* GraphQL */ `
  subscription OnUpdateReferralReward(
    $filter: ModelSubscriptionReferralRewardFilterInput
    $owner: String
  ) {
    onUpdateReferralReward(filter: $filter, owner: $owner) {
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
export const onUpdateSettlementWindow = /* GraphQL */ `
  subscription OnUpdateSettlementWindow(
    $filter: ModelSubscriptionSettlementWindowFilterInput
    $owner: String
  ) {
    onUpdateSettlementWindow(filter: $filter, owner: $owner) {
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
export const onUpdateUser = /* GraphQL */ `
  subscription OnUpdateUser(
    $filter: ModelSubscriptionUserFilterInput
    $owner: String
  ) {
    onUpdateUser(filter: $filter, owner: $owner) {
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
export const onUpdateUserSubscription = /* GraphQL */ `
  subscription OnUpdateUserSubscription(
    $filter: ModelSubscriptionUserSubscriptionFilterInput
    $owner: String
  ) {
    onUpdateUserSubscription(filter: $filter, owner: $owner) {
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
export const onUpdateWalletConnection = /* GraphQL */ `
  subscription OnUpdateWalletConnection(
    $filter: ModelSubscriptionWalletConnectionFilterInput
    $owner: String
  ) {
    onUpdateWalletConnection(filter: $filter, owner: $owner) {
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
