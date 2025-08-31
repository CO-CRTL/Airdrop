/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const getActivityStats = /* GraphQL */ `
  query GetActivityStats($id: ID!) {
    getActivityStats(id: $id) {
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
export const getMiningSession = /* GraphQL */ `
  query GetMiningSession($id: ID!) {
    getMiningSession(id: $id) {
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
export const getUser = /* GraphQL */ `
  query GetUser($id: ID!) {
    getUser(id: $id) {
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
export const listMiningSessions = /* GraphQL */ `
  query ListMiningSessions(
    $filter: ModelMiningSessionFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listMiningSessions(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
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
      nextToken
      __typename
    }
  }
`;
