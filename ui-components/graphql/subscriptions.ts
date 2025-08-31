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
export const onCreateUser = /* GraphQL */ `
  subscription OnCreateUser(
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
export const onDeleteUser = /* GraphQL */ `
  subscription OnDeleteUser(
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
export const onUpdateUser = /* GraphQL */ `
  subscription OnUpdateUser(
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
`;
