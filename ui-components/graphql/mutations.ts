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
export const createMiningSession = /* GraphQL */ `
  mutation CreateMiningSession(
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
`;
export const createUser = /* GraphQL */ `
  mutation CreateUser(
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
`;
export const deleteActivityStats = /* GraphQL */ `
  mutation DeleteActivityStats(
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
export const deleteMiningSession = /* GraphQL */ `
  mutation DeleteMiningSession(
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
`;
export const deleteUser = /* GraphQL */ `
  mutation DeleteUser(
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
`;
export const updateActivityStats = /* GraphQL */ `
  mutation UpdateActivityStats(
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
export const updateMiningSession = /* GraphQL */ `
  mutation UpdateMiningSession(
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
`;
export const updateUser = /* GraphQL */ `
  mutation UpdateUser(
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
`;
