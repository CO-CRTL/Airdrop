/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const createActivityStats = /* GraphQL */ `
  mutation CreateActivityStats(
    $condition: ModelActivityStatsConditionInput
    $input: CreateActivityStatsInput!
  ) {
    createActivityStats(condition: $condition, input: $input) {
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
export const createAirdropClaim = /* GraphQL */ `
  mutation CreateAirdropClaim(
    $condition: ModelAirdropClaimConditionInput
    $input: CreateAirdropClaimInput!
  ) {
    createAirdropClaim(condition: $condition, input: $input) {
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
export const createAirdropPool = /* GraphQL */ `
  mutation CreateAirdropPool(
    $condition: ModelAirdropPoolConditionInput
    $input: CreateAirdropPoolInput!
  ) {
    createAirdropPool(condition: $condition, input: $input) {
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
export const createBond = /* GraphQL */ `
  mutation CreateBond(
    $condition: ModelBondConditionInput
    $input: CreateBondInput!
  ) {
    createBond(condition: $condition, input: $input) {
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
export const createCircleOfTrustMember = /* GraphQL */ `
  mutation CreateCircleOfTrustMember(
    $condition: ModelCircleOfTrustMemberConditionInput
    $input: CreateCircleOfTrustMemberInput!
  ) {
    createCircleOfTrustMember(condition: $condition, input: $input) {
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
export const createCryptoData = /* GraphQL */ `
  mutation CreateCryptoData(
    $condition: ModelCryptoDataConditionInput
    $input: CreateCryptoDataInput!
  ) {
    createCryptoData(condition: $condition, input: $input) {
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
export const createDailyActivity = /* GraphQL */ `
  mutation CreateDailyActivity(
    $condition: ModelDailyActivityConditionInput
    $input: CreateDailyActivityInput!
  ) {
    createDailyActivity(condition: $condition, input: $input) {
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
export const createDailyFanRecord = /* GraphQL */ `
  mutation CreateDailyFanRecord(
    $condition: ModelDailyFanRecordConditionInput
    $input: CreateDailyFanRecordInput!
  ) {
    createDailyFanRecord(condition: $condition, input: $input) {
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
export const createDailySettlement = /* GraphQL */ `
  mutation CreateDailySettlement(
    $condition: ModelDailySettlementConditionInput
    $input: CreateDailySettlementInput!
  ) {
    createDailySettlement(condition: $condition, input: $input) {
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
export const createDailyStreak = /* GraphQL */ `
  mutation CreateDailyStreak(
    $condition: ModelDailyStreakConditionInput
    $input: CreateDailyStreakInput!
  ) {
    createDailyStreak(condition: $condition, input: $input) {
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
export const createDeveloperProfile = /* GraphQL */ `
  mutation CreateDeveloperProfile(
    $condition: ModelDeveloperProfileConditionInput
    $input: CreateDeveloperProfileInput!
  ) {
    createDeveloperProfile(condition: $condition, input: $input) {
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
export const createDiscordBotProfitShare = /* GraphQL */ `
  mutation CreateDiscordBotProfitShare(
    $condition: ModelDiscordBotProfitShareConditionInput
    $input: CreateDiscordBotProfitShareInput!
  ) {
    createDiscordBotProfitShare(condition: $condition, input: $input) {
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
export const createGlobalStats = /* GraphQL */ `
  mutation CreateGlobalStats(
    $condition: ModelGlobalStatsConditionInput
    $input: CreateGlobalStatsInput!
  ) {
    createGlobalStats(condition: $condition, input: $input) {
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
export const createMiningRate = /* GraphQL */ `
  mutation CreateMiningRate(
    $condition: ModelMiningRateConditionInput
    $input: CreateMiningRateInput!
  ) {
    createMiningRate(condition: $condition, input: $input) {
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
export const createMiningReward = /* GraphQL */ `
  mutation CreateMiningReward(
    $condition: ModelMiningRewardConditionInput
    $input: CreateMiningRewardInput!
  ) {
    createMiningReward(condition: $condition, input: $input) {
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
export const createMiningSession = /* GraphQL */ `
  mutation CreateMiningSession(
    $condition: ModelMiningSessionConditionInput
    $input: CreateMiningSessionInput!
  ) {
    createMiningSession(condition: $condition, input: $input) {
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
export const createMiningVerification = /* GraphQL */ `
  mutation CreateMiningVerification(
    $condition: ModelMiningVerificationConditionInput
    $input: CreateMiningVerificationInput!
  ) {
    createMiningVerification(condition: $condition, input: $input) {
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
export const createMonthlyPayoutRecord = /* GraphQL */ `
  mutation CreateMonthlyPayoutRecord(
    $condition: ModelMonthlyPayoutRecordConditionInput
    $input: CreateMonthlyPayoutRecordInput!
  ) {
    createMonthlyPayoutRecord(condition: $condition, input: $input) {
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
export const createReferralReward = /* GraphQL */ `
  mutation CreateReferralReward(
    $condition: ModelReferralRewardConditionInput
    $input: CreateReferralRewardInput!
  ) {
    createReferralReward(condition: $condition, input: $input) {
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
export const createSettlementWindow = /* GraphQL */ `
  mutation CreateSettlementWindow(
    $condition: ModelSettlementWindowConditionInput
    $input: CreateSettlementWindowInput!
  ) {
    createSettlementWindow(condition: $condition, input: $input) {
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
export const createTokenAsset = /* GraphQL */ `
  mutation CreateTokenAsset(
    $condition: ModelTokenAssetConditionInput
    $input: CreateTokenAssetInput!
  ) {
    createTokenAsset(condition: $condition, input: $input) {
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
export const createTreasuryAirdrop = /* GraphQL */ `
  mutation CreateTreasuryAirdrop(
    $condition: ModelTreasuryAirdropConditionInput
    $input: CreateTreasuryAirdropInput!
  ) {
    createTreasuryAirdrop(condition: $condition, input: $input) {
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
export const createUser = /* GraphQL */ `
  mutation CreateUser(
    $condition: ModelUserConditionInput
    $input: CreateUserInput!
  ) {
    createUser(condition: $condition, input: $input) {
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
export const createUserSubscription = /* GraphQL */ `
  mutation CreateUserSubscription(
    $condition: ModelUserSubscriptionConditionInput
    $input: CreateUserSubscriptionInput!
  ) {
    createUserSubscription(condition: $condition, input: $input) {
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
export const createWalletConnection = /* GraphQL */ `
  mutation CreateWalletConnection(
    $condition: ModelWalletConnectionConditionInput
    $input: CreateWalletConnectionInput!
  ) {
    createWalletConnection(condition: $condition, input: $input) {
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
export const createWidgetProfitShare = /* GraphQL */ `
  mutation CreateWidgetProfitShare(
    $condition: ModelWidgetProfitShareConditionInput
    $input: CreateWidgetProfitShareInput!
  ) {
    createWidgetProfitShare(condition: $condition, input: $input) {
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
export const createWidgetUsage = /* GraphQL */ `
  mutation CreateWidgetUsage(
    $condition: ModelWidgetUsageConditionInput
    $input: CreateWidgetUsageInput!
  ) {
    createWidgetUsage(condition: $condition, input: $input) {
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
export const deleteActivityStats = /* GraphQL */ `
  mutation DeleteActivityStats(
    $condition: ModelActivityStatsConditionInput
    $input: DeleteActivityStatsInput!
  ) {
    deleteActivityStats(condition: $condition, input: $input) {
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
export const deleteAirdropClaim = /* GraphQL */ `
  mutation DeleteAirdropClaim(
    $condition: ModelAirdropClaimConditionInput
    $input: DeleteAirdropClaimInput!
  ) {
    deleteAirdropClaim(condition: $condition, input: $input) {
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
export const deleteAirdropPool = /* GraphQL */ `
  mutation DeleteAirdropPool(
    $condition: ModelAirdropPoolConditionInput
    $input: DeleteAirdropPoolInput!
  ) {
    deleteAirdropPool(condition: $condition, input: $input) {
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
export const deleteBond = /* GraphQL */ `
  mutation DeleteBond(
    $condition: ModelBondConditionInput
    $input: DeleteBondInput!
  ) {
    deleteBond(condition: $condition, input: $input) {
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
export const deleteCircleOfTrustMember = /* GraphQL */ `
  mutation DeleteCircleOfTrustMember(
    $condition: ModelCircleOfTrustMemberConditionInput
    $input: DeleteCircleOfTrustMemberInput!
  ) {
    deleteCircleOfTrustMember(condition: $condition, input: $input) {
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
export const deleteCryptoData = /* GraphQL */ `
  mutation DeleteCryptoData(
    $condition: ModelCryptoDataConditionInput
    $input: DeleteCryptoDataInput!
  ) {
    deleteCryptoData(condition: $condition, input: $input) {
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
export const deleteDailyActivity = /* GraphQL */ `
  mutation DeleteDailyActivity(
    $condition: ModelDailyActivityConditionInput
    $input: DeleteDailyActivityInput!
  ) {
    deleteDailyActivity(condition: $condition, input: $input) {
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
export const deleteDailyFanRecord = /* GraphQL */ `
  mutation DeleteDailyFanRecord(
    $condition: ModelDailyFanRecordConditionInput
    $input: DeleteDailyFanRecordInput!
  ) {
    deleteDailyFanRecord(condition: $condition, input: $input) {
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
export const deleteDailySettlement = /* GraphQL */ `
  mutation DeleteDailySettlement(
    $condition: ModelDailySettlementConditionInput
    $input: DeleteDailySettlementInput!
  ) {
    deleteDailySettlement(condition: $condition, input: $input) {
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
export const deleteDailyStreak = /* GraphQL */ `
  mutation DeleteDailyStreak(
    $condition: ModelDailyStreakConditionInput
    $input: DeleteDailyStreakInput!
  ) {
    deleteDailyStreak(condition: $condition, input: $input) {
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
export const deleteDeveloperProfile = /* GraphQL */ `
  mutation DeleteDeveloperProfile(
    $condition: ModelDeveloperProfileConditionInput
    $input: DeleteDeveloperProfileInput!
  ) {
    deleteDeveloperProfile(condition: $condition, input: $input) {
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
export const deleteDiscordBotProfitShare = /* GraphQL */ `
  mutation DeleteDiscordBotProfitShare(
    $condition: ModelDiscordBotProfitShareConditionInput
    $input: DeleteDiscordBotProfitShareInput!
  ) {
    deleteDiscordBotProfitShare(condition: $condition, input: $input) {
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
export const deleteGlobalStats = /* GraphQL */ `
  mutation DeleteGlobalStats(
    $condition: ModelGlobalStatsConditionInput
    $input: DeleteGlobalStatsInput!
  ) {
    deleteGlobalStats(condition: $condition, input: $input) {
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
export const deleteMiningRate = /* GraphQL */ `
  mutation DeleteMiningRate(
    $condition: ModelMiningRateConditionInput
    $input: DeleteMiningRateInput!
  ) {
    deleteMiningRate(condition: $condition, input: $input) {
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
export const deleteMiningReward = /* GraphQL */ `
  mutation DeleteMiningReward(
    $condition: ModelMiningRewardConditionInput
    $input: DeleteMiningRewardInput!
  ) {
    deleteMiningReward(condition: $condition, input: $input) {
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
export const deleteMiningSession = /* GraphQL */ `
  mutation DeleteMiningSession(
    $condition: ModelMiningSessionConditionInput
    $input: DeleteMiningSessionInput!
  ) {
    deleteMiningSession(condition: $condition, input: $input) {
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
export const deleteMiningVerification = /* GraphQL */ `
  mutation DeleteMiningVerification(
    $condition: ModelMiningVerificationConditionInput
    $input: DeleteMiningVerificationInput!
  ) {
    deleteMiningVerification(condition: $condition, input: $input) {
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
export const deleteMonthlyPayoutRecord = /* GraphQL */ `
  mutation DeleteMonthlyPayoutRecord(
    $condition: ModelMonthlyPayoutRecordConditionInput
    $input: DeleteMonthlyPayoutRecordInput!
  ) {
    deleteMonthlyPayoutRecord(condition: $condition, input: $input) {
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
export const deleteReferralReward = /* GraphQL */ `
  mutation DeleteReferralReward(
    $condition: ModelReferralRewardConditionInput
    $input: DeleteReferralRewardInput!
  ) {
    deleteReferralReward(condition: $condition, input: $input) {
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
export const deleteSettlementWindow = /* GraphQL */ `
  mutation DeleteSettlementWindow(
    $condition: ModelSettlementWindowConditionInput
    $input: DeleteSettlementWindowInput!
  ) {
    deleteSettlementWindow(condition: $condition, input: $input) {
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
export const deleteTokenAsset = /* GraphQL */ `
  mutation DeleteTokenAsset(
    $condition: ModelTokenAssetConditionInput
    $input: DeleteTokenAssetInput!
  ) {
    deleteTokenAsset(condition: $condition, input: $input) {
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
export const deleteTreasuryAirdrop = /* GraphQL */ `
  mutation DeleteTreasuryAirdrop(
    $condition: ModelTreasuryAirdropConditionInput
    $input: DeleteTreasuryAirdropInput!
  ) {
    deleteTreasuryAirdrop(condition: $condition, input: $input) {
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
export const deleteUser = /* GraphQL */ `
  mutation DeleteUser(
    $condition: ModelUserConditionInput
    $input: DeleteUserInput!
  ) {
    deleteUser(condition: $condition, input: $input) {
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
export const deleteUserSubscription = /* GraphQL */ `
  mutation DeleteUserSubscription(
    $condition: ModelUserSubscriptionConditionInput
    $input: DeleteUserSubscriptionInput!
  ) {
    deleteUserSubscription(condition: $condition, input: $input) {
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
export const deleteWalletConnection = /* GraphQL */ `
  mutation DeleteWalletConnection(
    $condition: ModelWalletConnectionConditionInput
    $input: DeleteWalletConnectionInput!
  ) {
    deleteWalletConnection(condition: $condition, input: $input) {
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
export const deleteWidgetProfitShare = /* GraphQL */ `
  mutation DeleteWidgetProfitShare(
    $condition: ModelWidgetProfitShareConditionInput
    $input: DeleteWidgetProfitShareInput!
  ) {
    deleteWidgetProfitShare(condition: $condition, input: $input) {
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
export const deleteWidgetUsage = /* GraphQL */ `
  mutation DeleteWidgetUsage(
    $condition: ModelWidgetUsageConditionInput
    $input: DeleteWidgetUsageInput!
  ) {
    deleteWidgetUsage(condition: $condition, input: $input) {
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
export const updateActivityStats = /* GraphQL */ `
  mutation UpdateActivityStats(
    $condition: ModelActivityStatsConditionInput
    $input: UpdateActivityStatsInput!
  ) {
    updateActivityStats(condition: $condition, input: $input) {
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
export const updateAirdropClaim = /* GraphQL */ `
  mutation UpdateAirdropClaim(
    $condition: ModelAirdropClaimConditionInput
    $input: UpdateAirdropClaimInput!
  ) {
    updateAirdropClaim(condition: $condition, input: $input) {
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
export const updateAirdropPool = /* GraphQL */ `
  mutation UpdateAirdropPool(
    $condition: ModelAirdropPoolConditionInput
    $input: UpdateAirdropPoolInput!
  ) {
    updateAirdropPool(condition: $condition, input: $input) {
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
export const updateBond = /* GraphQL */ `
  mutation UpdateBond(
    $condition: ModelBondConditionInput
    $input: UpdateBondInput!
  ) {
    updateBond(condition: $condition, input: $input) {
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
export const updateCircleOfTrustMember = /* GraphQL */ `
  mutation UpdateCircleOfTrustMember(
    $condition: ModelCircleOfTrustMemberConditionInput
    $input: UpdateCircleOfTrustMemberInput!
  ) {
    updateCircleOfTrustMember(condition: $condition, input: $input) {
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
export const updateCryptoData = /* GraphQL */ `
  mutation UpdateCryptoData(
    $condition: ModelCryptoDataConditionInput
    $input: UpdateCryptoDataInput!
  ) {
    updateCryptoData(condition: $condition, input: $input) {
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
export const updateDailyActivity = /* GraphQL */ `
  mutation UpdateDailyActivity(
    $condition: ModelDailyActivityConditionInput
    $input: UpdateDailyActivityInput!
  ) {
    updateDailyActivity(condition: $condition, input: $input) {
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
export const updateDailyFanRecord = /* GraphQL */ `
  mutation UpdateDailyFanRecord(
    $condition: ModelDailyFanRecordConditionInput
    $input: UpdateDailyFanRecordInput!
  ) {
    updateDailyFanRecord(condition: $condition, input: $input) {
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
export const updateDailySettlement = /* GraphQL */ `
  mutation UpdateDailySettlement(
    $condition: ModelDailySettlementConditionInput
    $input: UpdateDailySettlementInput!
  ) {
    updateDailySettlement(condition: $condition, input: $input) {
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
export const updateDailyStreak = /* GraphQL */ `
  mutation UpdateDailyStreak(
    $condition: ModelDailyStreakConditionInput
    $input: UpdateDailyStreakInput!
  ) {
    updateDailyStreak(condition: $condition, input: $input) {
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
export const updateDeveloperProfile = /* GraphQL */ `
  mutation UpdateDeveloperProfile(
    $condition: ModelDeveloperProfileConditionInput
    $input: UpdateDeveloperProfileInput!
  ) {
    updateDeveloperProfile(condition: $condition, input: $input) {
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
export const updateDiscordBotProfitShare = /* GraphQL */ `
  mutation UpdateDiscordBotProfitShare(
    $condition: ModelDiscordBotProfitShareConditionInput
    $input: UpdateDiscordBotProfitShareInput!
  ) {
    updateDiscordBotProfitShare(condition: $condition, input: $input) {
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
export const updateGlobalStats = /* GraphQL */ `
  mutation UpdateGlobalStats(
    $condition: ModelGlobalStatsConditionInput
    $input: UpdateGlobalStatsInput!
  ) {
    updateGlobalStats(condition: $condition, input: $input) {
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
export const updateMiningRate = /* GraphQL */ `
  mutation UpdateMiningRate(
    $condition: ModelMiningRateConditionInput
    $input: UpdateMiningRateInput!
  ) {
    updateMiningRate(condition: $condition, input: $input) {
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
export const updateMiningReward = /* GraphQL */ `
  mutation UpdateMiningReward(
    $condition: ModelMiningRewardConditionInput
    $input: UpdateMiningRewardInput!
  ) {
    updateMiningReward(condition: $condition, input: $input) {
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
export const updateMiningSession = /* GraphQL */ `
  mutation UpdateMiningSession(
    $condition: ModelMiningSessionConditionInput
    $input: UpdateMiningSessionInput!
  ) {
    updateMiningSession(condition: $condition, input: $input) {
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
export const updateMiningVerification = /* GraphQL */ `
  mutation UpdateMiningVerification(
    $condition: ModelMiningVerificationConditionInput
    $input: UpdateMiningVerificationInput!
  ) {
    updateMiningVerification(condition: $condition, input: $input) {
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
export const updateMonthlyPayoutRecord = /* GraphQL */ `
  mutation UpdateMonthlyPayoutRecord(
    $condition: ModelMonthlyPayoutRecordConditionInput
    $input: UpdateMonthlyPayoutRecordInput!
  ) {
    updateMonthlyPayoutRecord(condition: $condition, input: $input) {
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
export const updateReferralReward = /* GraphQL */ `
  mutation UpdateReferralReward(
    $condition: ModelReferralRewardConditionInput
    $input: UpdateReferralRewardInput!
  ) {
    updateReferralReward(condition: $condition, input: $input) {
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
export const updateSettlementWindow = /* GraphQL */ `
  mutation UpdateSettlementWindow(
    $condition: ModelSettlementWindowConditionInput
    $input: UpdateSettlementWindowInput!
  ) {
    updateSettlementWindow(condition: $condition, input: $input) {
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
export const updateTokenAsset = /* GraphQL */ `
  mutation UpdateTokenAsset(
    $condition: ModelTokenAssetConditionInput
    $input: UpdateTokenAssetInput!
  ) {
    updateTokenAsset(condition: $condition, input: $input) {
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
export const updateTreasuryAirdrop = /* GraphQL */ `
  mutation UpdateTreasuryAirdrop(
    $condition: ModelTreasuryAirdropConditionInput
    $input: UpdateTreasuryAirdropInput!
  ) {
    updateTreasuryAirdrop(condition: $condition, input: $input) {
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
export const updateUser = /* GraphQL */ `
  mutation UpdateUser(
    $condition: ModelUserConditionInput
    $input: UpdateUserInput!
  ) {
    updateUser(condition: $condition, input: $input) {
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
export const updateUserSubscription = /* GraphQL */ `
  mutation UpdateUserSubscription(
    $condition: ModelUserSubscriptionConditionInput
    $input: UpdateUserSubscriptionInput!
  ) {
    updateUserSubscription(condition: $condition, input: $input) {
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
export const updateWalletConnection = /* GraphQL */ `
  mutation UpdateWalletConnection(
    $condition: ModelWalletConnectionConditionInput
    $input: UpdateWalletConnectionInput!
  ) {
    updateWalletConnection(condition: $condition, input: $input) {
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
export const updateWidgetProfitShare = /* GraphQL */ `
  mutation UpdateWidgetProfitShare(
    $condition: ModelWidgetProfitShareConditionInput
    $input: UpdateWidgetProfitShareInput!
  ) {
    updateWidgetProfitShare(condition: $condition, input: $input) {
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
export const updateWidgetUsage = /* GraphQL */ `
  mutation UpdateWidgetUsage(
    $condition: ModelWidgetUsageConditionInput
    $input: UpdateWidgetUsageInput!
  ) {
    updateWidgetUsage(condition: $condition, input: $input) {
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
