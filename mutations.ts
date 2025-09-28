/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

import * as APITypes from "./API";
type GeneratedMutation<InputType, OutputType> = string & {
  __generatedMutationInput: InputType;
  __generatedMutationOutput: OutputType;
};

export const createActivityStats = /* GraphQL */ `mutation CreateActivityStats(
  $condition: ModelActivityStatsConditionInput
  $input: CreateActivityStatsInput!
) {
  createActivityStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateActivityStatsMutationVariables,
  APITypes.CreateActivityStatsMutation
>;
export const createAirdropClaim = /* GraphQL */ `mutation CreateAirdropClaim(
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
` as GeneratedMutation<
  APITypes.CreateAirdropClaimMutationVariables,
  APITypes.CreateAirdropClaimMutation
>;
export const createAirdropPool = /* GraphQL */ `mutation CreateAirdropPool(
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
` as GeneratedMutation<
  APITypes.CreateAirdropPoolMutationVariables,
  APITypes.CreateAirdropPoolMutation
>;
export const createBond = /* GraphQL */ `mutation CreateBond(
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
` as GeneratedMutation<
  APITypes.CreateBondMutationVariables,
  APITypes.CreateBondMutation
>;
export const createCircleOfTrustMember = /* GraphQL */ `mutation CreateCircleOfTrustMember(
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
` as GeneratedMutation<
  APITypes.CreateCircleOfTrustMemberMutationVariables,
  APITypes.CreateCircleOfTrustMemberMutation
>;
export const createClickBatch = /* GraphQL */ `mutation CreateClickBatch(
  $condition: ModelClickBatchConditionInput
  $input: CreateClickBatchInput!
) {
  createClickBatch(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateClickBatchMutationVariables,
  APITypes.CreateClickBatchMutation
>;
export const createClickData = /* GraphQL */ `mutation CreateClickData(
  $condition: ModelClickDataConditionInput
  $input: CreateClickDataInput!
) {
  createClickData(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateClickDataMutationVariables,
  APITypes.CreateClickDataMutation
>;
export const createCryptoData = /* GraphQL */ `mutation CreateCryptoData(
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
` as GeneratedMutation<
  APITypes.CreateCryptoDataMutationVariables,
  APITypes.CreateCryptoDataMutation
>;
export const createDailySettlement = /* GraphQL */ `mutation CreateDailySettlement(
  $condition: ModelDailySettlementConditionInput
  $input: CreateDailySettlementInput!
) {
  createDailySettlement(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateDailySettlementMutationVariables,
  APITypes.CreateDailySettlementMutation
>;
export const createDailyStreak = /* GraphQL */ `mutation CreateDailyStreak(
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
` as GeneratedMutation<
  APITypes.CreateDailyStreakMutationVariables,
  APITypes.CreateDailyStreakMutation
>;
export const createGlobalStats = /* GraphQL */ `mutation CreateGlobalStats(
  $condition: ModelGlobalStatsConditionInput
  $input: CreateGlobalStatsInput!
) {
  createGlobalStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateGlobalStatsMutationVariables,
  APITypes.CreateGlobalStatsMutation
>;
export const createMiningRate = /* GraphQL */ `mutation CreateMiningRate(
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
` as GeneratedMutation<
  APITypes.CreateMiningRateMutationVariables,
  APITypes.CreateMiningRateMutation
>;
export const createMiningReward = /* GraphQL */ `mutation CreateMiningReward(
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
` as GeneratedMutation<
  APITypes.CreateMiningRewardMutationVariables,
  APITypes.CreateMiningRewardMutation
>;
export const createMiningSession = /* GraphQL */ `mutation CreateMiningSession(
  $condition: ModelMiningSessionConditionInput
  $input: CreateMiningSessionInput!
) {
  createMiningSession(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateMiningSessionMutationVariables,
  APITypes.CreateMiningSessionMutation
>;
export const createMiningVerification = /* GraphQL */ `mutation CreateMiningVerification(
  $condition: ModelMiningVerificationConditionInput
  $input: CreateMiningVerificationInput!
) {
  createMiningVerification(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateMiningVerificationMutationVariables,
  APITypes.CreateMiningVerificationMutation
>;
export const createReferralReward = /* GraphQL */ `mutation CreateReferralReward(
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
` as GeneratedMutation<
  APITypes.CreateReferralRewardMutationVariables,
  APITypes.CreateReferralRewardMutation
>;
export const createSettlementWindow = /* GraphQL */ `mutation CreateSettlementWindow(
  $condition: ModelSettlementWindowConditionInput
  $input: CreateSettlementWindowInput!
) {
  createSettlementWindow(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateSettlementWindowMutationVariables,
  APITypes.CreateSettlementWindowMutation
>;
export const createUser = /* GraphQL */ `mutation CreateUser(
  $condition: ModelUserConditionInput
  $input: CreateUserInput!
) {
  createUser(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.CreateUserMutationVariables,
  APITypes.CreateUserMutation
>;
export const createWalletConnection = /* GraphQL */ `mutation CreateWalletConnection(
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
` as GeneratedMutation<
  APITypes.CreateWalletConnectionMutationVariables,
  APITypes.CreateWalletConnectionMutation
>;
export const deleteActivityStats = /* GraphQL */ `mutation DeleteActivityStats(
  $condition: ModelActivityStatsConditionInput
  $input: DeleteActivityStatsInput!
) {
  deleteActivityStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteActivityStatsMutationVariables,
  APITypes.DeleteActivityStatsMutation
>;
export const deleteAirdropClaim = /* GraphQL */ `mutation DeleteAirdropClaim(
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
` as GeneratedMutation<
  APITypes.DeleteAirdropClaimMutationVariables,
  APITypes.DeleteAirdropClaimMutation
>;
export const deleteAirdropPool = /* GraphQL */ `mutation DeleteAirdropPool(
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
` as GeneratedMutation<
  APITypes.DeleteAirdropPoolMutationVariables,
  APITypes.DeleteAirdropPoolMutation
>;
export const deleteBond = /* GraphQL */ `mutation DeleteBond(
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
` as GeneratedMutation<
  APITypes.DeleteBondMutationVariables,
  APITypes.DeleteBondMutation
>;
export const deleteCircleOfTrustMember = /* GraphQL */ `mutation DeleteCircleOfTrustMember(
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
` as GeneratedMutation<
  APITypes.DeleteCircleOfTrustMemberMutationVariables,
  APITypes.DeleteCircleOfTrustMemberMutation
>;
export const deleteClickBatch = /* GraphQL */ `mutation DeleteClickBatch(
  $condition: ModelClickBatchConditionInput
  $input: DeleteClickBatchInput!
) {
  deleteClickBatch(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteClickBatchMutationVariables,
  APITypes.DeleteClickBatchMutation
>;
export const deleteClickData = /* GraphQL */ `mutation DeleteClickData(
  $condition: ModelClickDataConditionInput
  $input: DeleteClickDataInput!
) {
  deleteClickData(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteClickDataMutationVariables,
  APITypes.DeleteClickDataMutation
>;
export const deleteCryptoData = /* GraphQL */ `mutation DeleteCryptoData(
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
` as GeneratedMutation<
  APITypes.DeleteCryptoDataMutationVariables,
  APITypes.DeleteCryptoDataMutation
>;
export const deleteDailySettlement = /* GraphQL */ `mutation DeleteDailySettlement(
  $condition: ModelDailySettlementConditionInput
  $input: DeleteDailySettlementInput!
) {
  deleteDailySettlement(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteDailySettlementMutationVariables,
  APITypes.DeleteDailySettlementMutation
>;
export const deleteDailyStreak = /* GraphQL */ `mutation DeleteDailyStreak(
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
` as GeneratedMutation<
  APITypes.DeleteDailyStreakMutationVariables,
  APITypes.DeleteDailyStreakMutation
>;
export const deleteGlobalStats = /* GraphQL */ `mutation DeleteGlobalStats(
  $condition: ModelGlobalStatsConditionInput
  $input: DeleteGlobalStatsInput!
) {
  deleteGlobalStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteGlobalStatsMutationVariables,
  APITypes.DeleteGlobalStatsMutation
>;
export const deleteMiningRate = /* GraphQL */ `mutation DeleteMiningRate(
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
` as GeneratedMutation<
  APITypes.DeleteMiningRateMutationVariables,
  APITypes.DeleteMiningRateMutation
>;
export const deleteMiningReward = /* GraphQL */ `mutation DeleteMiningReward(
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
` as GeneratedMutation<
  APITypes.DeleteMiningRewardMutationVariables,
  APITypes.DeleteMiningRewardMutation
>;
export const deleteMiningSession = /* GraphQL */ `mutation DeleteMiningSession(
  $condition: ModelMiningSessionConditionInput
  $input: DeleteMiningSessionInput!
) {
  deleteMiningSession(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteMiningSessionMutationVariables,
  APITypes.DeleteMiningSessionMutation
>;
export const deleteMiningVerification = /* GraphQL */ `mutation DeleteMiningVerification(
  $condition: ModelMiningVerificationConditionInput
  $input: DeleteMiningVerificationInput!
) {
  deleteMiningVerification(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteMiningVerificationMutationVariables,
  APITypes.DeleteMiningVerificationMutation
>;
export const deleteReferralReward = /* GraphQL */ `mutation DeleteReferralReward(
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
` as GeneratedMutation<
  APITypes.DeleteReferralRewardMutationVariables,
  APITypes.DeleteReferralRewardMutation
>;
export const deleteSettlementWindow = /* GraphQL */ `mutation DeleteSettlementWindow(
  $condition: ModelSettlementWindowConditionInput
  $input: DeleteSettlementWindowInput!
) {
  deleteSettlementWindow(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteSettlementWindowMutationVariables,
  APITypes.DeleteSettlementWindowMutation
>;
export const deleteUser = /* GraphQL */ `mutation DeleteUser(
  $condition: ModelUserConditionInput
  $input: DeleteUserInput!
) {
  deleteUser(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteUserMutationVariables,
  APITypes.DeleteUserMutation
>;
export const deleteWalletConnection = /* GraphQL */ `mutation DeleteWalletConnection(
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
` as GeneratedMutation<
  APITypes.DeleteWalletConnectionMutationVariables,
  APITypes.DeleteWalletConnectionMutation
>;
export const updateActivityStats = /* GraphQL */ `mutation UpdateActivityStats(
  $condition: ModelActivityStatsConditionInput
  $input: UpdateActivityStatsInput!
) {
  updateActivityStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateActivityStatsMutationVariables,
  APITypes.UpdateActivityStatsMutation
>;
export const updateAirdropClaim = /* GraphQL */ `mutation UpdateAirdropClaim(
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
` as GeneratedMutation<
  APITypes.UpdateAirdropClaimMutationVariables,
  APITypes.UpdateAirdropClaimMutation
>;
export const updateAirdropPool = /* GraphQL */ `mutation UpdateAirdropPool(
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
` as GeneratedMutation<
  APITypes.UpdateAirdropPoolMutationVariables,
  APITypes.UpdateAirdropPoolMutation
>;
export const updateBond = /* GraphQL */ `mutation UpdateBond(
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
` as GeneratedMutation<
  APITypes.UpdateBondMutationVariables,
  APITypes.UpdateBondMutation
>;
export const updateCircleOfTrustMember = /* GraphQL */ `mutation UpdateCircleOfTrustMember(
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
` as GeneratedMutation<
  APITypes.UpdateCircleOfTrustMemberMutationVariables,
  APITypes.UpdateCircleOfTrustMemberMutation
>;
export const updateClickBatch = /* GraphQL */ `mutation UpdateClickBatch(
  $condition: ModelClickBatchConditionInput
  $input: UpdateClickBatchInput!
) {
  updateClickBatch(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateClickBatchMutationVariables,
  APITypes.UpdateClickBatchMutation
>;
export const updateClickData = /* GraphQL */ `mutation UpdateClickData(
  $condition: ModelClickDataConditionInput
  $input: UpdateClickDataInput!
) {
  updateClickData(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateClickDataMutationVariables,
  APITypes.UpdateClickDataMutation
>;
export const updateCryptoData = /* GraphQL */ `mutation UpdateCryptoData(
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
` as GeneratedMutation<
  APITypes.UpdateCryptoDataMutationVariables,
  APITypes.UpdateCryptoDataMutation
>;
export const updateDailySettlement = /* GraphQL */ `mutation UpdateDailySettlement(
  $condition: ModelDailySettlementConditionInput
  $input: UpdateDailySettlementInput!
) {
  updateDailySettlement(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateDailySettlementMutationVariables,
  APITypes.UpdateDailySettlementMutation
>;
export const updateDailyStreak = /* GraphQL */ `mutation UpdateDailyStreak(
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
` as GeneratedMutation<
  APITypes.UpdateDailyStreakMutationVariables,
  APITypes.UpdateDailyStreakMutation
>;
export const updateGlobalStats = /* GraphQL */ `mutation UpdateGlobalStats(
  $condition: ModelGlobalStatsConditionInput
  $input: UpdateGlobalStatsInput!
) {
  updateGlobalStats(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateGlobalStatsMutationVariables,
  APITypes.UpdateGlobalStatsMutation
>;
export const updateMiningRate = /* GraphQL */ `mutation UpdateMiningRate(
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
` as GeneratedMutation<
  APITypes.UpdateMiningRateMutationVariables,
  APITypes.UpdateMiningRateMutation
>;
export const updateMiningReward = /* GraphQL */ `mutation UpdateMiningReward(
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
` as GeneratedMutation<
  APITypes.UpdateMiningRewardMutationVariables,
  APITypes.UpdateMiningRewardMutation
>;
export const updateMiningSession = /* GraphQL */ `mutation UpdateMiningSession(
  $condition: ModelMiningSessionConditionInput
  $input: UpdateMiningSessionInput!
) {
  updateMiningSession(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateMiningSessionMutationVariables,
  APITypes.UpdateMiningSessionMutation
>;
export const updateMiningVerification = /* GraphQL */ `mutation UpdateMiningVerification(
  $condition: ModelMiningVerificationConditionInput
  $input: UpdateMiningVerificationInput!
) {
  updateMiningVerification(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateMiningVerificationMutationVariables,
  APITypes.UpdateMiningVerificationMutation
>;
export const updateReferralReward = /* GraphQL */ `mutation UpdateReferralReward(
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
` as GeneratedMutation<
  APITypes.UpdateReferralRewardMutationVariables,
  APITypes.UpdateReferralRewardMutation
>;
export const updateSettlementWindow = /* GraphQL */ `mutation UpdateSettlementWindow(
  $condition: ModelSettlementWindowConditionInput
  $input: UpdateSettlementWindowInput!
) {
  updateSettlementWindow(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateSettlementWindowMutationVariables,
  APITypes.UpdateSettlementWindowMutation
>;
export const updateUser = /* GraphQL */ `mutation UpdateUser(
  $condition: ModelUserConditionInput
  $input: UpdateUserInput!
) {
  updateUser(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateUserMutationVariables,
  APITypes.UpdateUserMutation
>;
export const updateWalletConnection = /* GraphQL */ `mutation UpdateWalletConnection(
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
` as GeneratedMutation<
  APITypes.UpdateWalletConnectionMutationVariables,
  APITypes.UpdateWalletConnectionMutation
>;
