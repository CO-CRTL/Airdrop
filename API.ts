/* tslint:disable */
/* eslint-disable */
//  This file was automatically generated and should not be edited.

export type ActivityStats = {
  __typename: "ActivityStats",
  createdAt: string,
  dailyCOEarned?: number | null,
  dailyClicks?: number | null,
  dailySteps?: number | null,
  date: string,
  id: string,
  onlineTime?: number | null,
  owner?: string | null,
  updatedAt: string,
  userId: string,
};

export type AirdropClaim = {
  __typename: "AirdropClaim",
  amount: number,
  claimedAt?: string | null,
  createdAt: string,
  id: string,
  owner?: string | null,
  status?: AirdropClaimStatus | null,
  transactionHash?: string | null,
  updatedAt: string,
  userId: string,
};

export enum AirdropClaimStatus {
  completed = "completed",
  failed = "failed",
  pending = "pending",
}


export type ClickData = {
  __typename: "ClickData",
  createdAt: string,
  id: string,
  metadata?: string | null,
  owner?: string | null,
  timestamp: string,
  type?: ClickDataType | null,
  updatedAt: string,
  userId: string,
};

export enum ClickDataType {
  ad = "ad",
  claim = "claim",
  mining = "mining",
}


export type CryptoData = {
  __typename: "CryptoData",
  coinId: string,
  createdAt: string,
  currentPrice: number,
  id: string,
  lastUpdated?: string | null,
  marketCap?: number | null,
  name: string,
  priceChange24h?: number | null,
  symbol: string,
  updatedAt: string,
};

export type DailySettlement = {
  __typename: "DailySettlement",
  createdAt: string,
  date: string,
  id: string,
  processedAt?: string | null,
  s3Bucket?: string | null,
  s3Key?: string | null,
  settlementStatus?: DailySettlementSettlementStatus | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  totalUsers?: number | null,
  transactionHash?: string | null,
  updatedAt: string,
};

export enum DailySettlementSettlementStatus {
  completed = "completed",
  failed = "failed",
  pending = "pending",
  processing = "processing",
}


export type GlobalStats = {
  __typename: "GlobalStats",
  coDispensed: number,
  createdAt: string,
  dailyPlatformClicks: number,
  id: string,
  lastUpdated: string,
  snekBurned: number,
  totalNewUsers: number,
  totalPlatformCO: number,
  updatedAt: string,
};

export type MiningSession = {
  __typename: "MiningSession",
  clicks?: number | null,
  coEarned?: number | null,
  createdAt: string,
  endTime?: string | null,
  id: string,
  isActive?: boolean | null,
  owner?: string | null,
  startTime: string,
  steps?: number | null,
  updatedAt: string,
  userId: string,
};

export type MiningVerification = {
  __typename: "MiningVerification",
  adWatched: boolean,
  clicksCount?: number | null,
  coEarned?: number | null,
  createdAt: string,
  date: string,
  id: string,
  isVerified: boolean,
  owner?: string | null,
  s3Key?: string | null,
  settlementStatus?: MiningVerificationSettlementStatus | null,
  stepsCount?: number | null,
  transactionHash?: string | null,
  updatedAt: string,
  userId: string,
  verificationTime?: string | null,
};

export enum MiningVerificationSettlementStatus {
  failed = "failed",
  pending = "pending",
  settled = "settled",
  uploaded = "uploaded",
}


export type ReferralReward = {
  __typename: "ReferralReward",
  createdAt: string,
  id: string,
  owner?: string | null,
  referredId: string,
  referrerId: string,
  rewardAmount: number,
  status?: ReferralRewardStatus | null,
  updatedAt: string,
};

export enum ReferralRewardStatus {
  completed = "completed",
  failed = "failed",
  pending = "pending",
}


export type User = {
  __typename: "User",
  createdAt: string,
  email: string,
  id: string,
  onlineTime?: number | null,
  owner?: string | null,
  profilePicture?: string | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  updatedAt: string,
  username?: string | null,
};

export type ModelActivityStatsFilterInput = {
  and?: Array< ModelActivityStatsFilterInput | null > | null,
  createdAt?: ModelStringInput | null,
  dailyCOEarned?: ModelFloatInput | null,
  dailyClicks?: ModelIntInput | null,
  dailySteps?: ModelIntInput | null,
  date?: ModelStringInput | null,
  id?: ModelIDInput | null,
  not?: ModelActivityStatsFilterInput | null,
  onlineTime?: ModelIntInput | null,
  or?: Array< ModelActivityStatsFilterInput | null > | null,
  owner?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type ModelStringInput = {
  attributeExists?: boolean | null,
  attributeType?: ModelAttributeTypes | null,
  beginsWith?: string | null,
  between?: Array< string | null > | null,
  contains?: string | null,
  eq?: string | null,
  ge?: string | null,
  gt?: string | null,
  le?: string | null,
  lt?: string | null,
  ne?: string | null,
  notContains?: string | null,
  size?: ModelSizeInput | null,
};

export enum ModelAttributeTypes {
  _null = "_null",
  binary = "binary",
  binarySet = "binarySet",
  bool = "bool",
  list = "list",
  map = "map",
  number = "number",
  numberSet = "numberSet",
  string = "string",
  stringSet = "stringSet",
}


export type ModelSizeInput = {
  between?: Array< number | null > | null,
  eq?: number | null,
  ge?: number | null,
  gt?: number | null,
  le?: number | null,
  lt?: number | null,
  ne?: number | null,
};

export type ModelFloatInput = {
  attributeExists?: boolean | null,
  attributeType?: ModelAttributeTypes | null,
  between?: Array< number | null > | null,
  eq?: number | null,
  ge?: number | null,
  gt?: number | null,
  le?: number | null,
  lt?: number | null,
  ne?: number | null,
};

export type ModelIntInput = {
  attributeExists?: boolean | null,
  attributeType?: ModelAttributeTypes | null,
  between?: Array< number | null > | null,
  eq?: number | null,
  ge?: number | null,
  gt?: number | null,
  le?: number | null,
  lt?: number | null,
  ne?: number | null,
};

export type ModelIDInput = {
  attributeExists?: boolean | null,
  attributeType?: ModelAttributeTypes | null,
  beginsWith?: string | null,
  between?: Array< string | null > | null,
  contains?: string | null,
  eq?: string | null,
  ge?: string | null,
  gt?: string | null,
  le?: string | null,
  lt?: string | null,
  ne?: string | null,
  notContains?: string | null,
  size?: ModelSizeInput | null,
};

export type ModelActivityStatsConnection = {
  __typename: "ModelActivityStatsConnection",
  items:  Array<ActivityStats | null >,
  nextToken?: string | null,
};

export type ModelAirdropClaimFilterInput = {
  amount?: ModelFloatInput | null,
  and?: Array< ModelAirdropClaimFilterInput | null > | null,
  claimedAt?: ModelStringInput | null,
  createdAt?: ModelStringInput | null,
  id?: ModelIDInput | null,
  not?: ModelAirdropClaimFilterInput | null,
  or?: Array< ModelAirdropClaimFilterInput | null > | null,
  owner?: ModelStringInput | null,
  status?: ModelAirdropClaimStatusInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type ModelAirdropClaimStatusInput = {
  eq?: AirdropClaimStatus | null,
  ne?: AirdropClaimStatus | null,
};

export type ModelAirdropClaimConnection = {
  __typename: "ModelAirdropClaimConnection",
  items:  Array<AirdropClaim | null >,
  nextToken?: string | null,
};

export type ModelClickDataFilterInput = {
  and?: Array< ModelClickDataFilterInput | null > | null,
  createdAt?: ModelStringInput | null,
  id?: ModelIDInput | null,
  metadata?: ModelStringInput | null,
  not?: ModelClickDataFilterInput | null,
  or?: Array< ModelClickDataFilterInput | null > | null,
  owner?: ModelStringInput | null,
  timestamp?: ModelStringInput | null,
  type?: ModelClickDataTypeInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type ModelClickDataTypeInput = {
  eq?: ClickDataType | null,
  ne?: ClickDataType | null,
};

export type ModelClickDataConnection = {
  __typename: "ModelClickDataConnection",
  items:  Array<ClickData | null >,
  nextToken?: string | null,
};

export type ModelCryptoDataFilterInput = {
  and?: Array< ModelCryptoDataFilterInput | null > | null,
  coinId?: ModelStringInput | null,
  createdAt?: ModelStringInput | null,
  currentPrice?: ModelFloatInput | null,
  id?: ModelIDInput | null,
  lastUpdated?: ModelStringInput | null,
  marketCap?: ModelFloatInput | null,
  name?: ModelStringInput | null,
  not?: ModelCryptoDataFilterInput | null,
  or?: Array< ModelCryptoDataFilterInput | null > | null,
  priceChange24h?: ModelFloatInput | null,
  symbol?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
};

export type ModelCryptoDataConnection = {
  __typename: "ModelCryptoDataConnection",
  items:  Array<CryptoData | null >,
  nextToken?: string | null,
};

export type ModelDailySettlementFilterInput = {
  and?: Array< ModelDailySettlementFilterInput | null > | null,
  createdAt?: ModelStringInput | null,
  date?: ModelStringInput | null,
  id?: ModelIDInput | null,
  not?: ModelDailySettlementFilterInput | null,
  or?: Array< ModelDailySettlementFilterInput | null > | null,
  processedAt?: ModelStringInput | null,
  s3Bucket?: ModelStringInput | null,
  s3Key?: ModelStringInput | null,
  settlementStatus?: ModelDailySettlementSettlementStatusInput | null,
  totalCOEarned?: ModelFloatInput | null,
  totalClicks?: ModelIntInput | null,
  totalSteps?: ModelIntInput | null,
  totalUsers?: ModelIntInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
};

export type ModelDailySettlementSettlementStatusInput = {
  eq?: DailySettlementSettlementStatus | null,
  ne?: DailySettlementSettlementStatus | null,
};

export type ModelDailySettlementConnection = {
  __typename: "ModelDailySettlementConnection",
  items:  Array<DailySettlement | null >,
  nextToken?: string | null,
};

export type ModelGlobalStatsFilterInput = {
  and?: Array< ModelGlobalStatsFilterInput | null > | null,
  coDispensed?: ModelIntInput | null,
  createdAt?: ModelStringInput | null,
  dailyPlatformClicks?: ModelIntInput | null,
  id?: ModelStringInput | null,
  lastUpdated?: ModelStringInput | null,
  not?: ModelGlobalStatsFilterInput | null,
  or?: Array< ModelGlobalStatsFilterInput | null > | null,
  snekBurned?: ModelIntInput | null,
  totalNewUsers?: ModelIntInput | null,
  totalPlatformCO?: ModelFloatInput | null,
  updatedAt?: ModelStringInput | null,
};

export enum ModelSortDirection {
  ASC = "ASC",
  DESC = "DESC",
}


export type ModelGlobalStatsConnection = {
  __typename: "ModelGlobalStatsConnection",
  items:  Array<GlobalStats | null >,
  nextToken?: string | null,
};

export type ModelMiningSessionFilterInput = {
  and?: Array< ModelMiningSessionFilterInput | null > | null,
  clicks?: ModelIntInput | null,
  coEarned?: ModelFloatInput | null,
  createdAt?: ModelStringInput | null,
  endTime?: ModelStringInput | null,
  id?: ModelIDInput | null,
  isActive?: ModelBooleanInput | null,
  not?: ModelMiningSessionFilterInput | null,
  or?: Array< ModelMiningSessionFilterInput | null > | null,
  owner?: ModelStringInput | null,
  startTime?: ModelStringInput | null,
  steps?: ModelIntInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type ModelBooleanInput = {
  attributeExists?: boolean | null,
  attributeType?: ModelAttributeTypes | null,
  eq?: boolean | null,
  ne?: boolean | null,
};

export type ModelMiningSessionConnection = {
  __typename: "ModelMiningSessionConnection",
  items:  Array<MiningSession | null >,
  nextToken?: string | null,
};

export type ModelMiningVerificationFilterInput = {
  adWatched?: ModelBooleanInput | null,
  and?: Array< ModelMiningVerificationFilterInput | null > | null,
  clicksCount?: ModelIntInput | null,
  coEarned?: ModelFloatInput | null,
  createdAt?: ModelStringInput | null,
  date?: ModelStringInput | null,
  id?: ModelIDInput | null,
  isVerified?: ModelBooleanInput | null,
  not?: ModelMiningVerificationFilterInput | null,
  or?: Array< ModelMiningVerificationFilterInput | null > | null,
  owner?: ModelStringInput | null,
  s3Key?: ModelStringInput | null,
  settlementStatus?: ModelMiningVerificationSettlementStatusInput | null,
  stepsCount?: ModelIntInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
  verificationTime?: ModelStringInput | null,
};

export type ModelMiningVerificationSettlementStatusInput = {
  eq?: MiningVerificationSettlementStatus | null,
  ne?: MiningVerificationSettlementStatus | null,
};

export type ModelMiningVerificationConnection = {
  __typename: "ModelMiningVerificationConnection",
  items:  Array<MiningVerification | null >,
  nextToken?: string | null,
};

export type ModelReferralRewardFilterInput = {
  and?: Array< ModelReferralRewardFilterInput | null > | null,
  createdAt?: ModelStringInput | null,
  id?: ModelIDInput | null,
  not?: ModelReferralRewardFilterInput | null,
  or?: Array< ModelReferralRewardFilterInput | null > | null,
  owner?: ModelStringInput | null,
  referredId?: ModelStringInput | null,
  referrerId?: ModelStringInput | null,
  rewardAmount?: ModelFloatInput | null,
  status?: ModelReferralRewardStatusInput | null,
  updatedAt?: ModelStringInput | null,
};

export type ModelReferralRewardStatusInput = {
  eq?: ReferralRewardStatus | null,
  ne?: ReferralRewardStatus | null,
};

export type ModelReferralRewardConnection = {
  __typename: "ModelReferralRewardConnection",
  items:  Array<ReferralReward | null >,
  nextToken?: string | null,
};

export type ModelUserFilterInput = {
  and?: Array< ModelUserFilterInput | null > | null,
  createdAt?: ModelStringInput | null,
  email?: ModelStringInput | null,
  id?: ModelIDInput | null,
  not?: ModelUserFilterInput | null,
  onlineTime?: ModelIntInput | null,
  or?: Array< ModelUserFilterInput | null > | null,
  owner?: ModelStringInput | null,
  profilePicture?: ModelStringInput | null,
  totalCOEarned?: ModelFloatInput | null,
  totalClicks?: ModelIntInput | null,
  totalSteps?: ModelIntInput | null,
  updatedAt?: ModelStringInput | null,
  username?: ModelStringInput | null,
};

export type ModelUserConnection = {
  __typename: "ModelUserConnection",
  items:  Array<User | null >,
  nextToken?: string | null,
};

export type ModelActivityStatsConditionInput = {
  and?: Array< ModelActivityStatsConditionInput | null > | null,
  createdAt?: ModelStringInput | null,
  dailyCOEarned?: ModelFloatInput | null,
  dailyClicks?: ModelIntInput | null,
  dailySteps?: ModelIntInput | null,
  date?: ModelStringInput | null,
  not?: ModelActivityStatsConditionInput | null,
  onlineTime?: ModelIntInput | null,
  or?: Array< ModelActivityStatsConditionInput | null > | null,
  owner?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type CreateActivityStatsInput = {
  dailyCOEarned?: number | null,
  dailyClicks?: number | null,
  dailySteps?: number | null,
  date: string,
  id?: string | null,
  onlineTime?: number | null,
  userId: string,
};

export type ModelAirdropClaimConditionInput = {
  amount?: ModelFloatInput | null,
  and?: Array< ModelAirdropClaimConditionInput | null > | null,
  claimedAt?: ModelStringInput | null,
  createdAt?: ModelStringInput | null,
  not?: ModelAirdropClaimConditionInput | null,
  or?: Array< ModelAirdropClaimConditionInput | null > | null,
  owner?: ModelStringInput | null,
  status?: ModelAirdropClaimStatusInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type CreateAirdropClaimInput = {
  amount: number,
  claimedAt?: string | null,
  id?: string | null,
  status?: AirdropClaimStatus | null,
  transactionHash?: string | null,
  userId: string,
};

export type ModelClickDataConditionInput = {
  and?: Array< ModelClickDataConditionInput | null > | null,
  createdAt?: ModelStringInput | null,
  metadata?: ModelStringInput | null,
  not?: ModelClickDataConditionInput | null,
  or?: Array< ModelClickDataConditionInput | null > | null,
  owner?: ModelStringInput | null,
  timestamp?: ModelStringInput | null,
  type?: ModelClickDataTypeInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type CreateClickDataInput = {
  id?: string | null,
  metadata?: string | null,
  timestamp: string,
  type?: ClickDataType | null,
  userId: string,
};

export type ModelCryptoDataConditionInput = {
  and?: Array< ModelCryptoDataConditionInput | null > | null,
  coinId?: ModelStringInput | null,
  createdAt?: ModelStringInput | null,
  currentPrice?: ModelFloatInput | null,
  lastUpdated?: ModelStringInput | null,
  marketCap?: ModelFloatInput | null,
  name?: ModelStringInput | null,
  not?: ModelCryptoDataConditionInput | null,
  or?: Array< ModelCryptoDataConditionInput | null > | null,
  priceChange24h?: ModelFloatInput | null,
  symbol?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
};

export type CreateCryptoDataInput = {
  coinId: string,
  currentPrice: number,
  id?: string | null,
  lastUpdated?: string | null,
  marketCap?: number | null,
  name: string,
  priceChange24h?: number | null,
  symbol: string,
};

export type ModelDailySettlementConditionInput = {
  and?: Array< ModelDailySettlementConditionInput | null > | null,
  createdAt?: ModelStringInput | null,
  date?: ModelStringInput | null,
  not?: ModelDailySettlementConditionInput | null,
  or?: Array< ModelDailySettlementConditionInput | null > | null,
  processedAt?: ModelStringInput | null,
  s3Bucket?: ModelStringInput | null,
  s3Key?: ModelStringInput | null,
  settlementStatus?: ModelDailySettlementSettlementStatusInput | null,
  totalCOEarned?: ModelFloatInput | null,
  totalClicks?: ModelIntInput | null,
  totalSteps?: ModelIntInput | null,
  totalUsers?: ModelIntInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
};

export type CreateDailySettlementInput = {
  date: string,
  id?: string | null,
  processedAt?: string | null,
  s3Bucket?: string | null,
  s3Key?: string | null,
  settlementStatus?: DailySettlementSettlementStatus | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  totalUsers?: number | null,
  transactionHash?: string | null,
};

export type ModelGlobalStatsConditionInput = {
  and?: Array< ModelGlobalStatsConditionInput | null > | null,
  coDispensed?: ModelIntInput | null,
  createdAt?: ModelStringInput | null,
  dailyPlatformClicks?: ModelIntInput | null,
  lastUpdated?: ModelStringInput | null,
  not?: ModelGlobalStatsConditionInput | null,
  or?: Array< ModelGlobalStatsConditionInput | null > | null,
  snekBurned?: ModelIntInput | null,
  totalNewUsers?: ModelIntInput | null,
  totalPlatformCO?: ModelFloatInput | null,
  updatedAt?: ModelStringInput | null,
};

export type CreateGlobalStatsInput = {
  coDispensed: number,
  dailyPlatformClicks: number,
  id?: string | null,
  lastUpdated: string,
  snekBurned: number,
  totalNewUsers: number,
  totalPlatformCO: number,
};

export type ModelMiningSessionConditionInput = {
  and?: Array< ModelMiningSessionConditionInput | null > | null,
  clicks?: ModelIntInput | null,
  coEarned?: ModelFloatInput | null,
  createdAt?: ModelStringInput | null,
  endTime?: ModelStringInput | null,
  isActive?: ModelBooleanInput | null,
  not?: ModelMiningSessionConditionInput | null,
  or?: Array< ModelMiningSessionConditionInput | null > | null,
  owner?: ModelStringInput | null,
  startTime?: ModelStringInput | null,
  steps?: ModelIntInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
};

export type CreateMiningSessionInput = {
  clicks?: number | null,
  coEarned?: number | null,
  endTime?: string | null,
  id?: string | null,
  isActive?: boolean | null,
  startTime: string,
  steps?: number | null,
  userId: string,
};

export type ModelMiningVerificationConditionInput = {
  adWatched?: ModelBooleanInput | null,
  and?: Array< ModelMiningVerificationConditionInput | null > | null,
  clicksCount?: ModelIntInput | null,
  coEarned?: ModelFloatInput | null,
  createdAt?: ModelStringInput | null,
  date?: ModelStringInput | null,
  isVerified?: ModelBooleanInput | null,
  not?: ModelMiningVerificationConditionInput | null,
  or?: Array< ModelMiningVerificationConditionInput | null > | null,
  owner?: ModelStringInput | null,
  s3Key?: ModelStringInput | null,
  settlementStatus?: ModelMiningVerificationSettlementStatusInput | null,
  stepsCount?: ModelIntInput | null,
  transactionHash?: ModelStringInput | null,
  updatedAt?: ModelStringInput | null,
  userId?: ModelStringInput | null,
  verificationTime?: ModelStringInput | null,
};

export type CreateMiningVerificationInput = {
  adWatched: boolean,
  clicksCount?: number | null,
  coEarned?: number | null,
  date: string,
  id?: string | null,
  isVerified: boolean,
  s3Key?: string | null,
  settlementStatus?: MiningVerificationSettlementStatus | null,
  stepsCount?: number | null,
  transactionHash?: string | null,
  userId: string,
  verificationTime?: string | null,
};

export type ModelReferralRewardConditionInput = {
  and?: Array< ModelReferralRewardConditionInput | null > | null,
  createdAt?: ModelStringInput | null,
  not?: ModelReferralRewardConditionInput | null,
  or?: Array< ModelReferralRewardConditionInput | null > | null,
  owner?: ModelStringInput | null,
  referredId?: ModelStringInput | null,
  referrerId?: ModelStringInput | null,
  rewardAmount?: ModelFloatInput | null,
  status?: ModelReferralRewardStatusInput | null,
  updatedAt?: ModelStringInput | null,
};

export type CreateReferralRewardInput = {
  createdAt?: string | null,
  id?: string | null,
  referredId: string,
  referrerId: string,
  rewardAmount: number,
  status?: ReferralRewardStatus | null,
};

export type ModelUserConditionInput = {
  and?: Array< ModelUserConditionInput | null > | null,
  createdAt?: ModelStringInput | null,
  email?: ModelStringInput | null,
  not?: ModelUserConditionInput | null,
  onlineTime?: ModelIntInput | null,
  or?: Array< ModelUserConditionInput | null > | null,
  owner?: ModelStringInput | null,
  profilePicture?: ModelStringInput | null,
  totalCOEarned?: ModelFloatInput | null,
  totalClicks?: ModelIntInput | null,
  totalSteps?: ModelIntInput | null,
  updatedAt?: ModelStringInput | null,
  username?: ModelStringInput | null,
};

export type CreateUserInput = {
  email: string,
  id?: string | null,
  onlineTime?: number | null,
  profilePicture?: string | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  username?: string | null,
};

export type DeleteActivityStatsInput = {
  id: string,
};

export type DeleteAirdropClaimInput = {
  id: string,
};

export type DeleteClickDataInput = {
  id: string,
};

export type DeleteCryptoDataInput = {
  id: string,
};

export type DeleteDailySettlementInput = {
  id: string,
};

export type DeleteGlobalStatsInput = {
  id: string,
};

export type DeleteMiningSessionInput = {
  id: string,
};

export type DeleteMiningVerificationInput = {
  id: string,
};

export type DeleteReferralRewardInput = {
  id: string,
};

export type DeleteUserInput = {
  id: string,
};

export type UpdateActivityStatsInput = {
  dailyCOEarned?: number | null,
  dailyClicks?: number | null,
  dailySteps?: number | null,
  date?: string | null,
  id: string,
  onlineTime?: number | null,
  userId?: string | null,
};

export type UpdateAirdropClaimInput = {
  amount?: number | null,
  claimedAt?: string | null,
  id: string,
  status?: AirdropClaimStatus | null,
  transactionHash?: string | null,
  userId?: string | null,
};

export type UpdateClickDataInput = {
  id: string,
  metadata?: string | null,
  timestamp?: string | null,
  type?: ClickDataType | null,
  userId?: string | null,
};

export type UpdateCryptoDataInput = {
  coinId?: string | null,
  currentPrice?: number | null,
  id: string,
  lastUpdated?: string | null,
  marketCap?: number | null,
  name?: string | null,
  priceChange24h?: number | null,
  symbol?: string | null,
};

export type UpdateDailySettlementInput = {
  date?: string | null,
  id: string,
  processedAt?: string | null,
  s3Bucket?: string | null,
  s3Key?: string | null,
  settlementStatus?: DailySettlementSettlementStatus | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  totalUsers?: number | null,
  transactionHash?: string | null,
};

export type UpdateGlobalStatsInput = {
  coDispensed?: number | null,
  dailyPlatformClicks?: number | null,
  id: string,
  lastUpdated?: string | null,
  snekBurned?: number | null,
  totalNewUsers?: number | null,
  totalPlatformCO?: number | null,
};

export type UpdateMiningSessionInput = {
  clicks?: number | null,
  coEarned?: number | null,
  endTime?: string | null,
  id: string,
  isActive?: boolean | null,
  startTime?: string | null,
  steps?: number | null,
  userId?: string | null,
};

export type UpdateMiningVerificationInput = {
  adWatched?: boolean | null,
  clicksCount?: number | null,
  coEarned?: number | null,
  date?: string | null,
  id: string,
  isVerified?: boolean | null,
  s3Key?: string | null,
  settlementStatus?: MiningVerificationSettlementStatus | null,
  stepsCount?: number | null,
  transactionHash?: string | null,
  userId?: string | null,
  verificationTime?: string | null,
};

export type UpdateReferralRewardInput = {
  createdAt?: string | null,
  id: string,
  referredId?: string | null,
  referrerId?: string | null,
  rewardAmount?: number | null,
  status?: ReferralRewardStatus | null,
};

export type UpdateUserInput = {
  email?: string | null,
  id: string,
  onlineTime?: number | null,
  profilePicture?: string | null,
  totalCOEarned?: number | null,
  totalClicks?: number | null,
  totalSteps?: number | null,
  username?: string | null,
};

export type ModelSubscriptionActivityStatsFilterInput = {
  and?: Array< ModelSubscriptionActivityStatsFilterInput | null > | null,
  createdAt?: ModelSubscriptionStringInput | null,
  dailyCOEarned?: ModelSubscriptionFloatInput | null,
  dailyClicks?: ModelSubscriptionIntInput | null,
  dailySteps?: ModelSubscriptionIntInput | null,
  date?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  onlineTime?: ModelSubscriptionIntInput | null,
  or?: Array< ModelSubscriptionActivityStatsFilterInput | null > | null,
  owner?: ModelStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  userId?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionStringInput = {
  beginsWith?: string | null,
  between?: Array< string | null > | null,
  contains?: string | null,
  eq?: string | null,
  ge?: string | null,
  gt?: string | null,
  in?: Array< string | null > | null,
  le?: string | null,
  lt?: string | null,
  ne?: string | null,
  notContains?: string | null,
  notIn?: Array< string | null > | null,
};

export type ModelSubscriptionFloatInput = {
  between?: Array< number | null > | null,
  eq?: number | null,
  ge?: number | null,
  gt?: number | null,
  in?: Array< number | null > | null,
  le?: number | null,
  lt?: number | null,
  ne?: number | null,
  notIn?: Array< number | null > | null,
};

export type ModelSubscriptionIntInput = {
  between?: Array< number | null > | null,
  eq?: number | null,
  ge?: number | null,
  gt?: number | null,
  in?: Array< number | null > | null,
  le?: number | null,
  lt?: number | null,
  ne?: number | null,
  notIn?: Array< number | null > | null,
};

export type ModelSubscriptionIDInput = {
  beginsWith?: string | null,
  between?: Array< string | null > | null,
  contains?: string | null,
  eq?: string | null,
  ge?: string | null,
  gt?: string | null,
  in?: Array< string | null > | null,
  le?: string | null,
  lt?: string | null,
  ne?: string | null,
  notContains?: string | null,
  notIn?: Array< string | null > | null,
};

export type ModelSubscriptionAirdropClaimFilterInput = {
  amount?: ModelSubscriptionFloatInput | null,
  and?: Array< ModelSubscriptionAirdropClaimFilterInput | null > | null,
  claimedAt?: ModelSubscriptionStringInput | null,
  createdAt?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  or?: Array< ModelSubscriptionAirdropClaimFilterInput | null > | null,
  owner?: ModelStringInput | null,
  status?: ModelSubscriptionStringInput | null,
  transactionHash?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  userId?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionClickDataFilterInput = {
  and?: Array< ModelSubscriptionClickDataFilterInput | null > | null,
  createdAt?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  metadata?: ModelSubscriptionStringInput | null,
  or?: Array< ModelSubscriptionClickDataFilterInput | null > | null,
  owner?: ModelStringInput | null,
  timestamp?: ModelSubscriptionStringInput | null,
  type?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  userId?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionCryptoDataFilterInput = {
  and?: Array< ModelSubscriptionCryptoDataFilterInput | null > | null,
  coinId?: ModelSubscriptionStringInput | null,
  createdAt?: ModelSubscriptionStringInput | null,
  currentPrice?: ModelSubscriptionFloatInput | null,
  id?: ModelSubscriptionIDInput | null,
  lastUpdated?: ModelSubscriptionStringInput | null,
  marketCap?: ModelSubscriptionFloatInput | null,
  name?: ModelSubscriptionStringInput | null,
  or?: Array< ModelSubscriptionCryptoDataFilterInput | null > | null,
  priceChange24h?: ModelSubscriptionFloatInput | null,
  symbol?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionDailySettlementFilterInput = {
  and?: Array< ModelSubscriptionDailySettlementFilterInput | null > | null,
  createdAt?: ModelSubscriptionStringInput | null,
  date?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  or?: Array< ModelSubscriptionDailySettlementFilterInput | null > | null,
  processedAt?: ModelSubscriptionStringInput | null,
  s3Bucket?: ModelSubscriptionStringInput | null,
  s3Key?: ModelSubscriptionStringInput | null,
  settlementStatus?: ModelSubscriptionStringInput | null,
  totalCOEarned?: ModelSubscriptionFloatInput | null,
  totalClicks?: ModelSubscriptionIntInput | null,
  totalSteps?: ModelSubscriptionIntInput | null,
  totalUsers?: ModelSubscriptionIntInput | null,
  transactionHash?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionGlobalStatsFilterInput = {
  and?: Array< ModelSubscriptionGlobalStatsFilterInput | null > | null,
  coDispensed?: ModelSubscriptionIntInput | null,
  createdAt?: ModelSubscriptionStringInput | null,
  dailyPlatformClicks?: ModelSubscriptionIntInput | null,
  id?: ModelSubscriptionStringInput | null,
  lastUpdated?: ModelSubscriptionStringInput | null,
  or?: Array< ModelSubscriptionGlobalStatsFilterInput | null > | null,
  snekBurned?: ModelSubscriptionIntInput | null,
  totalNewUsers?: ModelSubscriptionIntInput | null,
  totalPlatformCO?: ModelSubscriptionFloatInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionMiningSessionFilterInput = {
  and?: Array< ModelSubscriptionMiningSessionFilterInput | null > | null,
  clicks?: ModelSubscriptionIntInput | null,
  coEarned?: ModelSubscriptionFloatInput | null,
  createdAt?: ModelSubscriptionStringInput | null,
  endTime?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  isActive?: ModelSubscriptionBooleanInput | null,
  or?: Array< ModelSubscriptionMiningSessionFilterInput | null > | null,
  owner?: ModelStringInput | null,
  startTime?: ModelSubscriptionStringInput | null,
  steps?: ModelSubscriptionIntInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  userId?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionBooleanInput = {
  eq?: boolean | null,
  ne?: boolean | null,
};

export type ModelSubscriptionMiningVerificationFilterInput = {
  adWatched?: ModelSubscriptionBooleanInput | null,
  and?: Array< ModelSubscriptionMiningVerificationFilterInput | null > | null,
  clicksCount?: ModelSubscriptionIntInput | null,
  coEarned?: ModelSubscriptionFloatInput | null,
  createdAt?: ModelSubscriptionStringInput | null,
  date?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  isVerified?: ModelSubscriptionBooleanInput | null,
  or?: Array< ModelSubscriptionMiningVerificationFilterInput | null > | null,
  owner?: ModelStringInput | null,
  s3Key?: ModelSubscriptionStringInput | null,
  settlementStatus?: ModelSubscriptionStringInput | null,
  stepsCount?: ModelSubscriptionIntInput | null,
  transactionHash?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  userId?: ModelSubscriptionStringInput | null,
  verificationTime?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionReferralRewardFilterInput = {
  and?: Array< ModelSubscriptionReferralRewardFilterInput | null > | null,
  createdAt?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  or?: Array< ModelSubscriptionReferralRewardFilterInput | null > | null,
  owner?: ModelStringInput | null,
  referredId?: ModelSubscriptionStringInput | null,
  referrerId?: ModelSubscriptionStringInput | null,
  rewardAmount?: ModelSubscriptionFloatInput | null,
  status?: ModelSubscriptionStringInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
};

export type ModelSubscriptionUserFilterInput = {
  and?: Array< ModelSubscriptionUserFilterInput | null > | null,
  createdAt?: ModelSubscriptionStringInput | null,
  email?: ModelSubscriptionStringInput | null,
  id?: ModelSubscriptionIDInput | null,
  onlineTime?: ModelSubscriptionIntInput | null,
  or?: Array< ModelSubscriptionUserFilterInput | null > | null,
  owner?: ModelStringInput | null,
  profilePicture?: ModelSubscriptionStringInput | null,
  totalCOEarned?: ModelSubscriptionFloatInput | null,
  totalClicks?: ModelSubscriptionIntInput | null,
  totalSteps?: ModelSubscriptionIntInput | null,
  updatedAt?: ModelSubscriptionStringInput | null,
  username?: ModelSubscriptionStringInput | null,
};

export type GetActivityStatsQueryVariables = {
  id: string,
};

export type GetActivityStatsQuery = {
  getActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type GetAirdropClaimQueryVariables = {
  id: string,
};

export type GetAirdropClaimQuery = {
  getAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type GetClickDataQueryVariables = {
  id: string,
};

export type GetClickDataQuery = {
  getClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type GetCryptoDataQueryVariables = {
  id: string,
};

export type GetCryptoDataQuery = {
  getCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type GetDailySettlementQueryVariables = {
  id: string,
};

export type GetDailySettlementQuery = {
  getDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type GetGlobalStatsQueryVariables = {
  id: string,
};

export type GetGlobalStatsQuery = {
  getGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type GetMiningSessionQueryVariables = {
  id: string,
};

export type GetMiningSessionQuery = {
  getMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type GetMiningVerificationQueryVariables = {
  id: string,
};

export type GetMiningVerificationQuery = {
  getMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type GetReferralRewardQueryVariables = {
  id: string,
};

export type GetReferralRewardQuery = {
  getReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type GetUserQueryVariables = {
  id: string,
};

export type GetUserQuery = {
  getUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type ListActivityStatsQueryVariables = {
  filter?: ModelActivityStatsFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListActivityStatsQuery = {
  listActivityStats?:  {
    __typename: "ModelActivityStatsConnection",
    items:  Array< {
      __typename: "ActivityStats",
      createdAt: string,
      dailyCOEarned?: number | null,
      dailyClicks?: number | null,
      dailySteps?: number | null,
      date: string,
      id: string,
      onlineTime?: number | null,
      owner?: string | null,
      updatedAt: string,
      userId: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListAirdropClaimsQueryVariables = {
  filter?: ModelAirdropClaimFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListAirdropClaimsQuery = {
  listAirdropClaims?:  {
    __typename: "ModelAirdropClaimConnection",
    items:  Array< {
      __typename: "AirdropClaim",
      amount: number,
      claimedAt?: string | null,
      createdAt: string,
      id: string,
      owner?: string | null,
      status?: AirdropClaimStatus | null,
      transactionHash?: string | null,
      updatedAt: string,
      userId: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListClickDataQueryVariables = {
  filter?: ModelClickDataFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListClickDataQuery = {
  listClickData?:  {
    __typename: "ModelClickDataConnection",
    items:  Array< {
      __typename: "ClickData",
      createdAt: string,
      id: string,
      metadata?: string | null,
      owner?: string | null,
      timestamp: string,
      type?: ClickDataType | null,
      updatedAt: string,
      userId: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListCryptoDataQueryVariables = {
  filter?: ModelCryptoDataFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListCryptoDataQuery = {
  listCryptoData?:  {
    __typename: "ModelCryptoDataConnection",
    items:  Array< {
      __typename: "CryptoData",
      coinId: string,
      createdAt: string,
      currentPrice: number,
      id: string,
      lastUpdated?: string | null,
      marketCap?: number | null,
      name: string,
      priceChange24h?: number | null,
      symbol: string,
      updatedAt: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListDailySettlementsQueryVariables = {
  filter?: ModelDailySettlementFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListDailySettlementsQuery = {
  listDailySettlements?:  {
    __typename: "ModelDailySettlementConnection",
    items:  Array< {
      __typename: "DailySettlement",
      createdAt: string,
      date: string,
      id: string,
      processedAt?: string | null,
      s3Bucket?: string | null,
      s3Key?: string | null,
      settlementStatus?: DailySettlementSettlementStatus | null,
      totalCOEarned?: number | null,
      totalClicks?: number | null,
      totalSteps?: number | null,
      totalUsers?: number | null,
      transactionHash?: string | null,
      updatedAt: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListGlobalStatsQueryVariables = {
  filter?: ModelGlobalStatsFilterInput | null,
  id?: string | null,
  limit?: number | null,
  nextToken?: string | null,
  sortDirection?: ModelSortDirection | null,
};

export type ListGlobalStatsQuery = {
  listGlobalStats?:  {
    __typename: "ModelGlobalStatsConnection",
    items:  Array< {
      __typename: "GlobalStats",
      coDispensed: number,
      createdAt: string,
      dailyPlatformClicks: number,
      id: string,
      lastUpdated: string,
      snekBurned: number,
      totalNewUsers: number,
      totalPlatformCO: number,
      updatedAt: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListMiningSessionsQueryVariables = {
  filter?: ModelMiningSessionFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListMiningSessionsQuery = {
  listMiningSessions?:  {
    __typename: "ModelMiningSessionConnection",
    items:  Array< {
      __typename: "MiningSession",
      clicks?: number | null,
      coEarned?: number | null,
      createdAt: string,
      endTime?: string | null,
      id: string,
      isActive?: boolean | null,
      owner?: string | null,
      startTime: string,
      steps?: number | null,
      updatedAt: string,
      userId: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListMiningVerificationsQueryVariables = {
  filter?: ModelMiningVerificationFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListMiningVerificationsQuery = {
  listMiningVerifications?:  {
    __typename: "ModelMiningVerificationConnection",
    items:  Array< {
      __typename: "MiningVerification",
      adWatched: boolean,
      clicksCount?: number | null,
      coEarned?: number | null,
      createdAt: string,
      date: string,
      id: string,
      isVerified: boolean,
      owner?: string | null,
      s3Key?: string | null,
      settlementStatus?: MiningVerificationSettlementStatus | null,
      stepsCount?: number | null,
      transactionHash?: string | null,
      updatedAt: string,
      userId: string,
      verificationTime?: string | null,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListReferralRewardsQueryVariables = {
  filter?: ModelReferralRewardFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListReferralRewardsQuery = {
  listReferralRewards?:  {
    __typename: "ModelReferralRewardConnection",
    items:  Array< {
      __typename: "ReferralReward",
      createdAt: string,
      id: string,
      owner?: string | null,
      referredId: string,
      referrerId: string,
      rewardAmount: number,
      status?: ReferralRewardStatus | null,
      updatedAt: string,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type ListUsersQueryVariables = {
  filter?: ModelUserFilterInput | null,
  limit?: number | null,
  nextToken?: string | null,
};

export type ListUsersQuery = {
  listUsers?:  {
    __typename: "ModelUserConnection",
    items:  Array< {
      __typename: "User",
      createdAt: string,
      email: string,
      id: string,
      onlineTime?: number | null,
      owner?: string | null,
      profilePicture?: string | null,
      totalCOEarned?: number | null,
      totalClicks?: number | null,
      totalSteps?: number | null,
      updatedAt: string,
      username?: string | null,
    } | null >,
    nextToken?: string | null,
  } | null,
};

export type CreateActivityStatsMutationVariables = {
  condition?: ModelActivityStatsConditionInput | null,
  input: CreateActivityStatsInput,
};

export type CreateActivityStatsMutation = {
  createActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type CreateAirdropClaimMutationVariables = {
  condition?: ModelAirdropClaimConditionInput | null,
  input: CreateAirdropClaimInput,
};

export type CreateAirdropClaimMutation = {
  createAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type CreateClickDataMutationVariables = {
  condition?: ModelClickDataConditionInput | null,
  input: CreateClickDataInput,
};

export type CreateClickDataMutation = {
  createClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type CreateCryptoDataMutationVariables = {
  condition?: ModelCryptoDataConditionInput | null,
  input: CreateCryptoDataInput,
};

export type CreateCryptoDataMutation = {
  createCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type CreateDailySettlementMutationVariables = {
  condition?: ModelDailySettlementConditionInput | null,
  input: CreateDailySettlementInput,
};

export type CreateDailySettlementMutation = {
  createDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type CreateGlobalStatsMutationVariables = {
  condition?: ModelGlobalStatsConditionInput | null,
  input: CreateGlobalStatsInput,
};

export type CreateGlobalStatsMutation = {
  createGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type CreateMiningSessionMutationVariables = {
  condition?: ModelMiningSessionConditionInput | null,
  input: CreateMiningSessionInput,
};

export type CreateMiningSessionMutation = {
  createMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type CreateMiningVerificationMutationVariables = {
  condition?: ModelMiningVerificationConditionInput | null,
  input: CreateMiningVerificationInput,
};

export type CreateMiningVerificationMutation = {
  createMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type CreateReferralRewardMutationVariables = {
  condition?: ModelReferralRewardConditionInput | null,
  input: CreateReferralRewardInput,
};

export type CreateReferralRewardMutation = {
  createReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type CreateUserMutationVariables = {
  condition?: ModelUserConditionInput | null,
  input: CreateUserInput,
};

export type CreateUserMutation = {
  createUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type DeleteActivityStatsMutationVariables = {
  condition?: ModelActivityStatsConditionInput | null,
  input: DeleteActivityStatsInput,
};

export type DeleteActivityStatsMutation = {
  deleteActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type DeleteAirdropClaimMutationVariables = {
  condition?: ModelAirdropClaimConditionInput | null,
  input: DeleteAirdropClaimInput,
};

export type DeleteAirdropClaimMutation = {
  deleteAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type DeleteClickDataMutationVariables = {
  condition?: ModelClickDataConditionInput | null,
  input: DeleteClickDataInput,
};

export type DeleteClickDataMutation = {
  deleteClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type DeleteCryptoDataMutationVariables = {
  condition?: ModelCryptoDataConditionInput | null,
  input: DeleteCryptoDataInput,
};

export type DeleteCryptoDataMutation = {
  deleteCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type DeleteDailySettlementMutationVariables = {
  condition?: ModelDailySettlementConditionInput | null,
  input: DeleteDailySettlementInput,
};

export type DeleteDailySettlementMutation = {
  deleteDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type DeleteGlobalStatsMutationVariables = {
  condition?: ModelGlobalStatsConditionInput | null,
  input: DeleteGlobalStatsInput,
};

export type DeleteGlobalStatsMutation = {
  deleteGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type DeleteMiningSessionMutationVariables = {
  condition?: ModelMiningSessionConditionInput | null,
  input: DeleteMiningSessionInput,
};

export type DeleteMiningSessionMutation = {
  deleteMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type DeleteMiningVerificationMutationVariables = {
  condition?: ModelMiningVerificationConditionInput | null,
  input: DeleteMiningVerificationInput,
};

export type DeleteMiningVerificationMutation = {
  deleteMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type DeleteReferralRewardMutationVariables = {
  condition?: ModelReferralRewardConditionInput | null,
  input: DeleteReferralRewardInput,
};

export type DeleteReferralRewardMutation = {
  deleteReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type DeleteUserMutationVariables = {
  condition?: ModelUserConditionInput | null,
  input: DeleteUserInput,
};

export type DeleteUserMutation = {
  deleteUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type UpdateActivityStatsMutationVariables = {
  condition?: ModelActivityStatsConditionInput | null,
  input: UpdateActivityStatsInput,
};

export type UpdateActivityStatsMutation = {
  updateActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type UpdateAirdropClaimMutationVariables = {
  condition?: ModelAirdropClaimConditionInput | null,
  input: UpdateAirdropClaimInput,
};

export type UpdateAirdropClaimMutation = {
  updateAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type UpdateClickDataMutationVariables = {
  condition?: ModelClickDataConditionInput | null,
  input: UpdateClickDataInput,
};

export type UpdateClickDataMutation = {
  updateClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type UpdateCryptoDataMutationVariables = {
  condition?: ModelCryptoDataConditionInput | null,
  input: UpdateCryptoDataInput,
};

export type UpdateCryptoDataMutation = {
  updateCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type UpdateDailySettlementMutationVariables = {
  condition?: ModelDailySettlementConditionInput | null,
  input: UpdateDailySettlementInput,
};

export type UpdateDailySettlementMutation = {
  updateDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type UpdateGlobalStatsMutationVariables = {
  condition?: ModelGlobalStatsConditionInput | null,
  input: UpdateGlobalStatsInput,
};

export type UpdateGlobalStatsMutation = {
  updateGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type UpdateMiningSessionMutationVariables = {
  condition?: ModelMiningSessionConditionInput | null,
  input: UpdateMiningSessionInput,
};

export type UpdateMiningSessionMutation = {
  updateMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type UpdateMiningVerificationMutationVariables = {
  condition?: ModelMiningVerificationConditionInput | null,
  input: UpdateMiningVerificationInput,
};

export type UpdateMiningVerificationMutation = {
  updateMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type UpdateReferralRewardMutationVariables = {
  condition?: ModelReferralRewardConditionInput | null,
  input: UpdateReferralRewardInput,
};

export type UpdateReferralRewardMutation = {
  updateReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type UpdateUserMutationVariables = {
  condition?: ModelUserConditionInput | null,
  input: UpdateUserInput,
};

export type UpdateUserMutation = {
  updateUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type OnCreateActivityStatsSubscriptionVariables = {
  filter?: ModelSubscriptionActivityStatsFilterInput | null,
  owner?: string | null,
};

export type OnCreateActivityStatsSubscription = {
  onCreateActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnCreateAirdropClaimSubscriptionVariables = {
  filter?: ModelSubscriptionAirdropClaimFilterInput | null,
  owner?: string | null,
};

export type OnCreateAirdropClaimSubscription = {
  onCreateAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnCreateClickDataSubscriptionVariables = {
  filter?: ModelSubscriptionClickDataFilterInput | null,
  owner?: string | null,
};

export type OnCreateClickDataSubscription = {
  onCreateClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnCreateCryptoDataSubscriptionVariables = {
  filter?: ModelSubscriptionCryptoDataFilterInput | null,
};

export type OnCreateCryptoDataSubscription = {
  onCreateCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type OnCreateDailySettlementSubscriptionVariables = {
  filter?: ModelSubscriptionDailySettlementFilterInput | null,
};

export type OnCreateDailySettlementSubscription = {
  onCreateDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type OnCreateGlobalStatsSubscriptionVariables = {
  filter?: ModelSubscriptionGlobalStatsFilterInput | null,
};

export type OnCreateGlobalStatsSubscription = {
  onCreateGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type OnCreateMiningSessionSubscriptionVariables = {
  filter?: ModelSubscriptionMiningSessionFilterInput | null,
  owner?: string | null,
};

export type OnCreateMiningSessionSubscription = {
  onCreateMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnCreateMiningVerificationSubscriptionVariables = {
  filter?: ModelSubscriptionMiningVerificationFilterInput | null,
  owner?: string | null,
};

export type OnCreateMiningVerificationSubscription = {
  onCreateMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type OnCreateReferralRewardSubscriptionVariables = {
  filter?: ModelSubscriptionReferralRewardFilterInput | null,
  owner?: string | null,
};

export type OnCreateReferralRewardSubscription = {
  onCreateReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type OnCreateUserSubscriptionVariables = {
  filter?: ModelSubscriptionUserFilterInput | null,
  owner?: string | null,
};

export type OnCreateUserSubscription = {
  onCreateUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type OnDeleteActivityStatsSubscriptionVariables = {
  filter?: ModelSubscriptionActivityStatsFilterInput | null,
  owner?: string | null,
};

export type OnDeleteActivityStatsSubscription = {
  onDeleteActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnDeleteAirdropClaimSubscriptionVariables = {
  filter?: ModelSubscriptionAirdropClaimFilterInput | null,
  owner?: string | null,
};

export type OnDeleteAirdropClaimSubscription = {
  onDeleteAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnDeleteClickDataSubscriptionVariables = {
  filter?: ModelSubscriptionClickDataFilterInput | null,
  owner?: string | null,
};

export type OnDeleteClickDataSubscription = {
  onDeleteClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnDeleteCryptoDataSubscriptionVariables = {
  filter?: ModelSubscriptionCryptoDataFilterInput | null,
};

export type OnDeleteCryptoDataSubscription = {
  onDeleteCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type OnDeleteDailySettlementSubscriptionVariables = {
  filter?: ModelSubscriptionDailySettlementFilterInput | null,
};

export type OnDeleteDailySettlementSubscription = {
  onDeleteDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type OnDeleteGlobalStatsSubscriptionVariables = {
  filter?: ModelSubscriptionGlobalStatsFilterInput | null,
};

export type OnDeleteGlobalStatsSubscription = {
  onDeleteGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type OnDeleteMiningSessionSubscriptionVariables = {
  filter?: ModelSubscriptionMiningSessionFilterInput | null,
  owner?: string | null,
};

export type OnDeleteMiningSessionSubscription = {
  onDeleteMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnDeleteMiningVerificationSubscriptionVariables = {
  filter?: ModelSubscriptionMiningVerificationFilterInput | null,
  owner?: string | null,
};

export type OnDeleteMiningVerificationSubscription = {
  onDeleteMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type OnDeleteReferralRewardSubscriptionVariables = {
  filter?: ModelSubscriptionReferralRewardFilterInput | null,
  owner?: string | null,
};

export type OnDeleteReferralRewardSubscription = {
  onDeleteReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type OnDeleteUserSubscriptionVariables = {
  filter?: ModelSubscriptionUserFilterInput | null,
  owner?: string | null,
};

export type OnDeleteUserSubscription = {
  onDeleteUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};

export type OnUpdateActivityStatsSubscriptionVariables = {
  filter?: ModelSubscriptionActivityStatsFilterInput | null,
  owner?: string | null,
};

export type OnUpdateActivityStatsSubscription = {
  onUpdateActivityStats?:  {
    __typename: "ActivityStats",
    createdAt: string,
    dailyCOEarned?: number | null,
    dailyClicks?: number | null,
    dailySteps?: number | null,
    date: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnUpdateAirdropClaimSubscriptionVariables = {
  filter?: ModelSubscriptionAirdropClaimFilterInput | null,
  owner?: string | null,
};

export type OnUpdateAirdropClaimSubscription = {
  onUpdateAirdropClaim?:  {
    __typename: "AirdropClaim",
    amount: number,
    claimedAt?: string | null,
    createdAt: string,
    id: string,
    owner?: string | null,
    status?: AirdropClaimStatus | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnUpdateClickDataSubscriptionVariables = {
  filter?: ModelSubscriptionClickDataFilterInput | null,
  owner?: string | null,
};

export type OnUpdateClickDataSubscription = {
  onUpdateClickData?:  {
    __typename: "ClickData",
    createdAt: string,
    id: string,
    metadata?: string | null,
    owner?: string | null,
    timestamp: string,
    type?: ClickDataType | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnUpdateCryptoDataSubscriptionVariables = {
  filter?: ModelSubscriptionCryptoDataFilterInput | null,
};

export type OnUpdateCryptoDataSubscription = {
  onUpdateCryptoData?:  {
    __typename: "CryptoData",
    coinId: string,
    createdAt: string,
    currentPrice: number,
    id: string,
    lastUpdated?: string | null,
    marketCap?: number | null,
    name: string,
    priceChange24h?: number | null,
    symbol: string,
    updatedAt: string,
  } | null,
};

export type OnUpdateDailySettlementSubscriptionVariables = {
  filter?: ModelSubscriptionDailySettlementFilterInput | null,
};

export type OnUpdateDailySettlementSubscription = {
  onUpdateDailySettlement?:  {
    __typename: "DailySettlement",
    createdAt: string,
    date: string,
    id: string,
    processedAt?: string | null,
    s3Bucket?: string | null,
    s3Key?: string | null,
    settlementStatus?: DailySettlementSettlementStatus | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    totalUsers?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
  } | null,
};

export type OnUpdateGlobalStatsSubscriptionVariables = {
  filter?: ModelSubscriptionGlobalStatsFilterInput | null,
};

export type OnUpdateGlobalStatsSubscription = {
  onUpdateGlobalStats?:  {
    __typename: "GlobalStats",
    coDispensed: number,
    createdAt: string,
    dailyPlatformClicks: number,
    id: string,
    lastUpdated: string,
    snekBurned: number,
    totalNewUsers: number,
    totalPlatformCO: number,
    updatedAt: string,
  } | null,
};

export type OnUpdateMiningSessionSubscriptionVariables = {
  filter?: ModelSubscriptionMiningSessionFilterInput | null,
  owner?: string | null,
};

export type OnUpdateMiningSessionSubscription = {
  onUpdateMiningSession?:  {
    __typename: "MiningSession",
    clicks?: number | null,
    coEarned?: number | null,
    createdAt: string,
    endTime?: string | null,
    id: string,
    isActive?: boolean | null,
    owner?: string | null,
    startTime: string,
    steps?: number | null,
    updatedAt: string,
    userId: string,
  } | null,
};

export type OnUpdateMiningVerificationSubscriptionVariables = {
  filter?: ModelSubscriptionMiningVerificationFilterInput | null,
  owner?: string | null,
};

export type OnUpdateMiningVerificationSubscription = {
  onUpdateMiningVerification?:  {
    __typename: "MiningVerification",
    adWatched: boolean,
    clicksCount?: number | null,
    coEarned?: number | null,
    createdAt: string,
    date: string,
    id: string,
    isVerified: boolean,
    owner?: string | null,
    s3Key?: string | null,
    settlementStatus?: MiningVerificationSettlementStatus | null,
    stepsCount?: number | null,
    transactionHash?: string | null,
    updatedAt: string,
    userId: string,
    verificationTime?: string | null,
  } | null,
};

export type OnUpdateReferralRewardSubscriptionVariables = {
  filter?: ModelSubscriptionReferralRewardFilterInput | null,
  owner?: string | null,
};

export type OnUpdateReferralRewardSubscription = {
  onUpdateReferralReward?:  {
    __typename: "ReferralReward",
    createdAt: string,
    id: string,
    owner?: string | null,
    referredId: string,
    referrerId: string,
    rewardAmount: number,
    status?: ReferralRewardStatus | null,
    updatedAt: string,
  } | null,
};

export type OnUpdateUserSubscriptionVariables = {
  filter?: ModelSubscriptionUserFilterInput | null,
  owner?: string | null,
};

export type OnUpdateUserSubscription = {
  onUpdateUser?:  {
    __typename: "User",
    createdAt: string,
    email: string,
    id: string,
    onlineTime?: number | null,
    owner?: string | null,
    profilePicture?: string | null,
    totalCOEarned?: number | null,
    totalClicks?: number | null,
    totalSteps?: number | null,
    updatedAt: string,
    username?: string | null,
  } | null,
};
