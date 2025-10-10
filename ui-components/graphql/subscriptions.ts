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
export const onCreateDailyActivity = /* GraphQL */ `
  subscription OnCreateDailyActivity(
    $filter: ModelSubscriptionDailyActivityFilterInput
    $owner: String
  ) {
    onCreateDailyActivity(filter: $filter, owner: $owner) {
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
export const onCreateDailyFanRecord = /* GraphQL */ `
  subscription OnCreateDailyFanRecord(
    $filter: ModelSubscriptionDailyFanRecordFilterInput
    $owner: String
  ) {
    onCreateDailyFanRecord(filter: $filter, owner: $owner) {
      coinType
      createdAt
      date
      fans
      id
      owner
      updatedAt
      userId
      __typename
    }
  }
`;
export const onCreateDailySettlement = /* GraphQL */ `
  subscription OnCreateDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onCreateDailySettlement(filter: $filter) {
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
export const onCreateDeveloperProfile = /* GraphQL */ `
  subscription OnCreateDeveloperProfile(
    $filter: ModelSubscriptionDeveloperProfileFilterInput
    $owner: String
  ) {
    onCreateDeveloperProfile(filter: $filter, owner: $owner) {
      createdAt
      customWalletAddress
      developerWallet
      hasCustomWallet
      id
      isActive
      lastPayout
      lastPayoutTxHash
      owner
      totalEarnings
      updatedAt
      userId
      __typename
    }
  }
`;
export const onCreateDiscordBotProfitShare = /* GraphQL */ `
  subscription OnCreateDiscordBotProfitShare(
    $filter: ModelSubscriptionDiscordBotProfitShareFilterInput
    $owner: String
  ) {
    onCreateDiscordBotProfitShare(filter: $filter, owner: $owner) {
      botId
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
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
export const onCreateMiningSession = /* GraphQL */ `
  subscription OnCreateMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onCreateMiningSession(filter: $filter, owner: $owner) {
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
export const onCreateMiningVerification = /* GraphQL */ `
  subscription OnCreateMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onCreateMiningVerification(filter: $filter, owner: $owner) {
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
export const onCreateMonthlyPayoutRecord = /* GraphQL */ `
  subscription OnCreateMonthlyPayoutRecord(
    $filter: ModelSubscriptionMonthlyPayoutRecordFilterInput
  ) {
    onCreateMonthlyPayoutRecord(filter: $filter) {
      createdAt
      developerAmount
      id
      month
      payoutDate
      platformAmount
      snekAmount
      status
      totalProfits
      transactionHashes
      updatedAt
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
  ) {
    onCreateSettlementWindow(filter: $filter) {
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
export const onCreateTokenAsset = /* GraphQL */ `
  subscription OnCreateTokenAsset(
    $filter: ModelSubscriptionTokenAssetFilterInput
  ) {
    onCreateTokenAsset(filter: $filter) {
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
export const onCreateTreasuryAirdrop = /* GraphQL */ `
  subscription OnCreateTreasuryAirdrop(
    $filter: ModelSubscriptionTreasuryAirdropFilterInput
    $owner: String
  ) {
    onCreateTreasuryAirdrop(filter: $filter, owner: $owner) {
      amount
      createdAt
      id
      month
      owner
      playerId
      transactionHash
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
export const onCreateWidgetProfitShare = /* GraphQL */ `
  subscription OnCreateWidgetProfitShare(
    $filter: ModelSubscriptionWidgetProfitShareFilterInput
    $owner: String
  ) {
    onCreateWidgetProfitShare(filter: $filter, owner: $owner) {
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
      widgetId
      __typename
    }
  }
`;
export const onCreateWidgetUsage = /* GraphQL */ `
  subscription OnCreateWidgetUsage(
    $filter: ModelSubscriptionWidgetUsageFilterInput
    $owner: String
  ) {
    onCreateWidgetUsage(filter: $filter, owner: $owner) {
      createdAt
      id
      isActive
      month
      owner
      subscribeFees
      updatedAt
      usageCount
      userId
      widgetId
      widgetType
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
export const onDeleteDailyActivity = /* GraphQL */ `
  subscription OnDeleteDailyActivity(
    $filter: ModelSubscriptionDailyActivityFilterInput
    $owner: String
  ) {
    onDeleteDailyActivity(filter: $filter, owner: $owner) {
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
export const onDeleteDailyFanRecord = /* GraphQL */ `
  subscription OnDeleteDailyFanRecord(
    $filter: ModelSubscriptionDailyFanRecordFilterInput
    $owner: String
  ) {
    onDeleteDailyFanRecord(filter: $filter, owner: $owner) {
      coinType
      createdAt
      date
      fans
      id
      owner
      updatedAt
      userId
      __typename
    }
  }
`;
export const onDeleteDailySettlement = /* GraphQL */ `
  subscription OnDeleteDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onDeleteDailySettlement(filter: $filter) {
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
export const onDeleteDeveloperProfile = /* GraphQL */ `
  subscription OnDeleteDeveloperProfile(
    $filter: ModelSubscriptionDeveloperProfileFilterInput
    $owner: String
  ) {
    onDeleteDeveloperProfile(filter: $filter, owner: $owner) {
      createdAt
      customWalletAddress
      developerWallet
      hasCustomWallet
      id
      isActive
      lastPayout
      lastPayoutTxHash
      owner
      totalEarnings
      updatedAt
      userId
      __typename
    }
  }
`;
export const onDeleteDiscordBotProfitShare = /* GraphQL */ `
  subscription OnDeleteDiscordBotProfitShare(
    $filter: ModelSubscriptionDiscordBotProfitShareFilterInput
    $owner: String
  ) {
    onDeleteDiscordBotProfitShare(filter: $filter, owner: $owner) {
      botId
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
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
export const onDeleteMiningSession = /* GraphQL */ `
  subscription OnDeleteMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onDeleteMiningSession(filter: $filter, owner: $owner) {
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
export const onDeleteMiningVerification = /* GraphQL */ `
  subscription OnDeleteMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onDeleteMiningVerification(filter: $filter, owner: $owner) {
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
export const onDeleteMonthlyPayoutRecord = /* GraphQL */ `
  subscription OnDeleteMonthlyPayoutRecord(
    $filter: ModelSubscriptionMonthlyPayoutRecordFilterInput
  ) {
    onDeleteMonthlyPayoutRecord(filter: $filter) {
      createdAt
      developerAmount
      id
      month
      payoutDate
      platformAmount
      snekAmount
      status
      totalProfits
      transactionHashes
      updatedAt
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
  ) {
    onDeleteSettlementWindow(filter: $filter) {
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
export const onDeleteTokenAsset = /* GraphQL */ `
  subscription OnDeleteTokenAsset(
    $filter: ModelSubscriptionTokenAssetFilterInput
  ) {
    onDeleteTokenAsset(filter: $filter) {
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
export const onDeleteTreasuryAirdrop = /* GraphQL */ `
  subscription OnDeleteTreasuryAirdrop(
    $filter: ModelSubscriptionTreasuryAirdropFilterInput
    $owner: String
  ) {
    onDeleteTreasuryAirdrop(filter: $filter, owner: $owner) {
      amount
      createdAt
      id
      month
      owner
      playerId
      transactionHash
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
export const onDeleteWidgetProfitShare = /* GraphQL */ `
  subscription OnDeleteWidgetProfitShare(
    $filter: ModelSubscriptionWidgetProfitShareFilterInput
    $owner: String
  ) {
    onDeleteWidgetProfitShare(filter: $filter, owner: $owner) {
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
      widgetId
      __typename
    }
  }
`;
export const onDeleteWidgetUsage = /* GraphQL */ `
  subscription OnDeleteWidgetUsage(
    $filter: ModelSubscriptionWidgetUsageFilterInput
    $owner: String
  ) {
    onDeleteWidgetUsage(filter: $filter, owner: $owner) {
      createdAt
      id
      isActive
      month
      owner
      subscribeFees
      updatedAt
      usageCount
      userId
      widgetId
      widgetType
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
export const onUpdateDailyActivity = /* GraphQL */ `
  subscription OnUpdateDailyActivity(
    $filter: ModelSubscriptionDailyActivityFilterInput
    $owner: String
  ) {
    onUpdateDailyActivity(filter: $filter, owner: $owner) {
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
export const onUpdateDailyFanRecord = /* GraphQL */ `
  subscription OnUpdateDailyFanRecord(
    $filter: ModelSubscriptionDailyFanRecordFilterInput
    $owner: String
  ) {
    onUpdateDailyFanRecord(filter: $filter, owner: $owner) {
      coinType
      createdAt
      date
      fans
      id
      owner
      updatedAt
      userId
      __typename
    }
  }
`;
export const onUpdateDailySettlement = /* GraphQL */ `
  subscription OnUpdateDailySettlement(
    $filter: ModelSubscriptionDailySettlementFilterInput
  ) {
    onUpdateDailySettlement(filter: $filter) {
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
export const onUpdateDeveloperProfile = /* GraphQL */ `
  subscription OnUpdateDeveloperProfile(
    $filter: ModelSubscriptionDeveloperProfileFilterInput
    $owner: String
  ) {
    onUpdateDeveloperProfile(filter: $filter, owner: $owner) {
      createdAt
      customWalletAddress
      developerWallet
      hasCustomWallet
      id
      isActive
      lastPayout
      lastPayoutTxHash
      owner
      totalEarnings
      updatedAt
      userId
      __typename
    }
  }
`;
export const onUpdateDiscordBotProfitShare = /* GraphQL */ `
  subscription OnUpdateDiscordBotProfitShare(
    $filter: ModelSubscriptionDiscordBotProfitShareFilterInput
    $owner: String
  ) {
    onUpdateDiscordBotProfitShare(filter: $filter, owner: $owner) {
      botId
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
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
export const onUpdateMiningSession = /* GraphQL */ `
  subscription OnUpdateMiningSession(
    $filter: ModelSubscriptionMiningSessionFilterInput
    $owner: String
  ) {
    onUpdateMiningSession(filter: $filter, owner: $owner) {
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
export const onUpdateMiningVerification = /* GraphQL */ `
  subscription OnUpdateMiningVerification(
    $filter: ModelSubscriptionMiningVerificationFilterInput
    $owner: String
  ) {
    onUpdateMiningVerification(filter: $filter, owner: $owner) {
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
export const onUpdateMonthlyPayoutRecord = /* GraphQL */ `
  subscription OnUpdateMonthlyPayoutRecord(
    $filter: ModelSubscriptionMonthlyPayoutRecordFilterInput
  ) {
    onUpdateMonthlyPayoutRecord(filter: $filter) {
      createdAt
      developerAmount
      id
      month
      payoutDate
      platformAmount
      snekAmount
      status
      totalProfits
      transactionHashes
      updatedAt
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
  ) {
    onUpdateSettlementWindow(filter: $filter) {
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
export const onUpdateTokenAsset = /* GraphQL */ `
  subscription OnUpdateTokenAsset(
    $filter: ModelSubscriptionTokenAssetFilterInput
  ) {
    onUpdateTokenAsset(filter: $filter) {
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
export const onUpdateTreasuryAirdrop = /* GraphQL */ `
  subscription OnUpdateTreasuryAirdrop(
    $filter: ModelSubscriptionTreasuryAirdropFilterInput
    $owner: String
  ) {
    onUpdateTreasuryAirdrop(filter: $filter, owner: $owner) {
      amount
      createdAt
      id
      month
      owner
      playerId
      transactionHash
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
export const onUpdateWidgetProfitShare = /* GraphQL */ `
  subscription OnUpdateWidgetProfitShare(
    $filter: ModelSubscriptionWidgetProfitShareFilterInput
    $owner: String
  ) {
    onUpdateWidgetProfitShare(filter: $filter, owner: $owner) {
      createdAt
      developerId
      developerShare
      developerWallet
      id
      month
      owner
      payoutDate
      payoutStatus
      platformShare
      snekShare
      totalFees
      transactionHash
      updatedAt
      widgetId
      __typename
    }
  }
`;
export const onUpdateWidgetUsage = /* GraphQL */ `
  subscription OnUpdateWidgetUsage(
    $filter: ModelSubscriptionWidgetUsageFilterInput
    $owner: String
  ) {
    onUpdateWidgetUsage(filter: $filter, owner: $owner) {
      createdAt
      id
      isActive
      month
      owner
      subscribeFees
      updatedAt
      usageCount
      userId
      widgetId
      widgetType
      __typename
    }
  }
`;
