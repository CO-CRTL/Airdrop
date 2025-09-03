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
` as GeneratedMutation<
  APITypes.CreateAirdropClaimMutationVariables,
  APITypes.CreateAirdropClaimMutation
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
export const createUser = /* GraphQL */ `mutation CreateUser(
  $condition: ModelUserConditionInput
  $input: CreateUserInput!
) {
  createUser(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.DeleteAirdropClaimMutationVariables,
  APITypes.DeleteAirdropClaimMutation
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
export const deleteUser = /* GraphQL */ `mutation DeleteUser(
  $condition: ModelUserConditionInput
  $input: DeleteUserInput!
) {
  deleteUser(condition: $condition, input: $input) {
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
` as GeneratedMutation<
  APITypes.UpdateAirdropClaimMutationVariables,
  APITypes.UpdateAirdropClaimMutation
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
export const updateUser = /* GraphQL */ `mutation UpdateUser(
  $condition: ModelUserConditionInput
  $input: UpdateUserInput!
) {
  updateUser(condition: $condition, input: $input) {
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
