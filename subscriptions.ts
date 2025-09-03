/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

import * as APITypes from "./API";
type GeneratedSubscription<InputType, OutputType> = string & {
  __generatedSubscriptionInput: InputType;
  __generatedSubscriptionOutput: OutputType;
};

export const onCreateActivityStats = /* GraphQL */ `subscription OnCreateActivityStats(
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
` as GeneratedSubscription<
  APITypes.OnCreateActivityStatsSubscriptionVariables,
  APITypes.OnCreateActivityStatsSubscription
>;
export const onCreateAirdropClaim = /* GraphQL */ `subscription OnCreateAirdropClaim(
  $filter: ModelSubscriptionAirdropClaimFilterInput
  $owner: String
) {
  onCreateAirdropClaim(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnCreateAirdropClaimSubscriptionVariables,
  APITypes.OnCreateAirdropClaimSubscription
>;
export const onCreateClickData = /* GraphQL */ `subscription OnCreateClickData(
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
` as GeneratedSubscription<
  APITypes.OnCreateClickDataSubscriptionVariables,
  APITypes.OnCreateClickDataSubscription
>;
export const onCreateCryptoData = /* GraphQL */ `subscription OnCreateCryptoData(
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
` as GeneratedSubscription<
  APITypes.OnCreateCryptoDataSubscriptionVariables,
  APITypes.OnCreateCryptoDataSubscription
>;
export const onCreateDailySettlement = /* GraphQL */ `subscription OnCreateDailySettlement(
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
` as GeneratedSubscription<
  APITypes.OnCreateDailySettlementSubscriptionVariables,
  APITypes.OnCreateDailySettlementSubscription
>;
export const onCreateGlobalStats = /* GraphQL */ `subscription OnCreateGlobalStats(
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
` as GeneratedSubscription<
  APITypes.OnCreateGlobalStatsSubscriptionVariables,
  APITypes.OnCreateGlobalStatsSubscription
>;
export const onCreateMiningSession = /* GraphQL */ `subscription OnCreateMiningSession(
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
` as GeneratedSubscription<
  APITypes.OnCreateMiningSessionSubscriptionVariables,
  APITypes.OnCreateMiningSessionSubscription
>;
export const onCreateMiningVerification = /* GraphQL */ `subscription OnCreateMiningVerification(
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
` as GeneratedSubscription<
  APITypes.OnCreateMiningVerificationSubscriptionVariables,
  APITypes.OnCreateMiningVerificationSubscription
>;
export const onCreateReferralReward = /* GraphQL */ `subscription OnCreateReferralReward(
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
` as GeneratedSubscription<
  APITypes.OnCreateReferralRewardSubscriptionVariables,
  APITypes.OnCreateReferralRewardSubscription
>;
export const onCreateUser = /* GraphQL */ `subscription OnCreateUser(
  $filter: ModelSubscriptionUserFilterInput
  $owner: String
) {
  onCreateUser(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnCreateUserSubscriptionVariables,
  APITypes.OnCreateUserSubscription
>;
export const onDeleteActivityStats = /* GraphQL */ `subscription OnDeleteActivityStats(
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
` as GeneratedSubscription<
  APITypes.OnDeleteActivityStatsSubscriptionVariables,
  APITypes.OnDeleteActivityStatsSubscription
>;
export const onDeleteAirdropClaim = /* GraphQL */ `subscription OnDeleteAirdropClaim(
  $filter: ModelSubscriptionAirdropClaimFilterInput
  $owner: String
) {
  onDeleteAirdropClaim(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnDeleteAirdropClaimSubscriptionVariables,
  APITypes.OnDeleteAirdropClaimSubscription
>;
export const onDeleteClickData = /* GraphQL */ `subscription OnDeleteClickData(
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
` as GeneratedSubscription<
  APITypes.OnDeleteClickDataSubscriptionVariables,
  APITypes.OnDeleteClickDataSubscription
>;
export const onDeleteCryptoData = /* GraphQL */ `subscription OnDeleteCryptoData(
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
` as GeneratedSubscription<
  APITypes.OnDeleteCryptoDataSubscriptionVariables,
  APITypes.OnDeleteCryptoDataSubscription
>;
export const onDeleteDailySettlement = /* GraphQL */ `subscription OnDeleteDailySettlement(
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
` as GeneratedSubscription<
  APITypes.OnDeleteDailySettlementSubscriptionVariables,
  APITypes.OnDeleteDailySettlementSubscription
>;
export const onDeleteGlobalStats = /* GraphQL */ `subscription OnDeleteGlobalStats(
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
` as GeneratedSubscription<
  APITypes.OnDeleteGlobalStatsSubscriptionVariables,
  APITypes.OnDeleteGlobalStatsSubscription
>;
export const onDeleteMiningSession = /* GraphQL */ `subscription OnDeleteMiningSession(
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
` as GeneratedSubscription<
  APITypes.OnDeleteMiningSessionSubscriptionVariables,
  APITypes.OnDeleteMiningSessionSubscription
>;
export const onDeleteMiningVerification = /* GraphQL */ `subscription OnDeleteMiningVerification(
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
` as GeneratedSubscription<
  APITypes.OnDeleteMiningVerificationSubscriptionVariables,
  APITypes.OnDeleteMiningVerificationSubscription
>;
export const onDeleteReferralReward = /* GraphQL */ `subscription OnDeleteReferralReward(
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
` as GeneratedSubscription<
  APITypes.OnDeleteReferralRewardSubscriptionVariables,
  APITypes.OnDeleteReferralRewardSubscription
>;
export const onDeleteUser = /* GraphQL */ `subscription OnDeleteUser(
  $filter: ModelSubscriptionUserFilterInput
  $owner: String
) {
  onDeleteUser(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnDeleteUserSubscriptionVariables,
  APITypes.OnDeleteUserSubscription
>;
export const onUpdateActivityStats = /* GraphQL */ `subscription OnUpdateActivityStats(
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
` as GeneratedSubscription<
  APITypes.OnUpdateActivityStatsSubscriptionVariables,
  APITypes.OnUpdateActivityStatsSubscription
>;
export const onUpdateAirdropClaim = /* GraphQL */ `subscription OnUpdateAirdropClaim(
  $filter: ModelSubscriptionAirdropClaimFilterInput
  $owner: String
) {
  onUpdateAirdropClaim(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnUpdateAirdropClaimSubscriptionVariables,
  APITypes.OnUpdateAirdropClaimSubscription
>;
export const onUpdateClickData = /* GraphQL */ `subscription OnUpdateClickData(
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
` as GeneratedSubscription<
  APITypes.OnUpdateClickDataSubscriptionVariables,
  APITypes.OnUpdateClickDataSubscription
>;
export const onUpdateCryptoData = /* GraphQL */ `subscription OnUpdateCryptoData(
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
` as GeneratedSubscription<
  APITypes.OnUpdateCryptoDataSubscriptionVariables,
  APITypes.OnUpdateCryptoDataSubscription
>;
export const onUpdateDailySettlement = /* GraphQL */ `subscription OnUpdateDailySettlement(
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
` as GeneratedSubscription<
  APITypes.OnUpdateDailySettlementSubscriptionVariables,
  APITypes.OnUpdateDailySettlementSubscription
>;
export const onUpdateGlobalStats = /* GraphQL */ `subscription OnUpdateGlobalStats(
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
` as GeneratedSubscription<
  APITypes.OnUpdateGlobalStatsSubscriptionVariables,
  APITypes.OnUpdateGlobalStatsSubscription
>;
export const onUpdateMiningSession = /* GraphQL */ `subscription OnUpdateMiningSession(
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
` as GeneratedSubscription<
  APITypes.OnUpdateMiningSessionSubscriptionVariables,
  APITypes.OnUpdateMiningSessionSubscription
>;
export const onUpdateMiningVerification = /* GraphQL */ `subscription OnUpdateMiningVerification(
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
` as GeneratedSubscription<
  APITypes.OnUpdateMiningVerificationSubscriptionVariables,
  APITypes.OnUpdateMiningVerificationSubscription
>;
export const onUpdateReferralReward = /* GraphQL */ `subscription OnUpdateReferralReward(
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
` as GeneratedSubscription<
  APITypes.OnUpdateReferralRewardSubscriptionVariables,
  APITypes.OnUpdateReferralRewardSubscription
>;
export const onUpdateUser = /* GraphQL */ `subscription OnUpdateUser(
  $filter: ModelSubscriptionUserFilterInput
  $owner: String
) {
  onUpdateUser(filter: $filter, owner: $owner) {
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
` as GeneratedSubscription<
  APITypes.OnUpdateUserSubscriptionVariables,
  APITypes.OnUpdateUserSubscription
>;
