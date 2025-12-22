import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  User: a
    .model({
      owner: a.string(),
      email: a.string().required(),
      username: a.string(),
      profilePicture: a.string(),
      totalCOEarned: a.float(),
      onlineTime: a.integer(),
      cotOnlineCount: a.integer().default(0),
      walletAddress: a.string(), // User's Cardano wallet address
      isStaking: a.boolean().default(false), // Whether user is staking
      stakePoolId: a.string(), // Pool ID they're staking to
      stakePoolName: a.string(), // Pool name for display
      stakeAmount: a.float(), // Amount staked in ADA
      stakeEpochRegistered: a.integer(), // Epoch when staking was registered
      lastStakingCheck: a.datetime(), // When we last checked their staking status
    })
    .authorization((allow) => [allow.owner()]),

  ActivityStats: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      date: a.date().required(),
      dailyCOEarned: a.float(),
      onlineTime: a.integer(),
    })
    .authorization((allow) => [allow.owner()]),

  MiningSession: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      startTime: a.datetime().required(),
      endTime: a.datetime(),
      coEarned: a.float(),
      isActive: a.boolean(),
    })
    .authorization((allow) => [allow.owner()]),

  CryptoData: a
    .model({
      coinId: a.string().required(),
      symbol: a.string().required(),
      name: a.string().required(),
      currentPrice: a.float().required(),
      priceChange24h: a.float(),
      marketCap: a.float(),
      lastUpdated: a.datetime(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  AirdropClaim: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      amount: a.float().required(),
      claimedAt: a.datetime(),
      status: a.enum(['pending', 'completed', 'failed']),
      transactionHash: a.string(),
      // New fields for complete airdrop bookkeeping
      burnMode: a.enum(['ASSETS_ONLY', 'CO_AND_ASSETS']),
      coBurnAmount: a.float(),
      totalFeeAda: a.float(),
      windowIds: a.string().array(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [allow.owner()]),



  MiningVerification: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      date: a.date().required(),
      isVerified: a.boolean().required(),
      adWatched: a.boolean().required(),
      verificationTime: a.datetime(),
      coEarned: a.float(),
      settlementStatus: a.enum(['pending', 'uploaded', 'settled', 'failed']),
      s3Key: a.string(),
      transactionHash: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  DailySettlement: a
    .model({
      date: a.date().required(),
      totalUsers: a.integer(),
      totalCOEarned: a.float(),
      settlementStatus: a.enum(['pending', 'processing', 'completed', 'failed']),
      s3Bucket: a.string(),
      s3Key: a.string(),
      transactionHash: a.string(),
      processedAt: a.datetime(),
      cardanoEpoch: a.integer(), // Track which Cardano epoch this settlement was for
      epochValidated: a.boolean().default(false), // Whether epoch was validated before settlement
    })
    .authorization((allow) => [
      allow.publicApiKey().to(['read'])
    ]),

  GlobalStats: a
    .model({
      id: a.string().required(),
      snekBurned: a.integer().required(),
      coDispensed: a.integer().required(),
      totalNewUsers: a.integer().required(),
      totalPlatformCO: a.float().required(),
      lastUpdated: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(['read'])
    ]),


  // Per-window airdrop pool submissions (dispenser deposits)
  AirdropPool: a
    .model({
      owner: a.string(),
      windowId: a.string().required(), // YYYY-MM-DD
      tokenPolicyId: a.string(),
      tokenName: a.string(),
      amountAda: a.float().required(), // ADA value contributed to the pool
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('windowId'),
    ])
    .authorization((allow) => [allow.owner()]),

  // On-chain Claude AI credits system
  OnChainClaudeCredits: a
    .model({
      walletAddress: a.string().required(),
      totalCredits: a.integer().required(),
      creditsEarned: a.integer().required(),
      lastEarnedAt: a.datetime().required(),
      onChainProof: a.string().required(),
      stackingDays: a.integer().required(),
      createdAt: a.datetime().required(),
      updatedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('walletAddress'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Claude credit transactions
  ClaudeCreditTransaction: a
    .model({
      id: a.string().required(),
      walletAddress: a.string().required(),
      type: a.enum(['earned', 'used']),
      amount: a.integer().required(),
      description: a.string().required(),
      onChainProof: a.string().required(),
      timestamp: a.datetime().required(),
      remainingCredits: a.integer().required(),
    })
    .secondaryIndexes((index) => [
      index('walletAddress'),
      index('timestamp'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Privacy-first session management
  PrivacySession: a
    .model({
      sessionId: a.string().required(),
      walletAddress: a.string().required(),
      signature: a.string().required(),
      onChainProof: a.string().required(),
      expiresAt: a.datetime().required(),
      createdAt: a.datetime().required(),
      lastActivity: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('sessionId'),
      index('walletAddress'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Stat display settings (opt-in only)
  StatDisplaySettings: a
    .model({
      walletAddress: a.string().required(),
      showStats: a.boolean().default(false),
      showFriends: a.boolean().default(false),
      showQuests: a.boolean().default(false),
      showGamingStats: a.boolean().default(false),
      showSocialActivity: a.boolean().default(false),
      showProfileViews: a.boolean().default(false),
      showTimeOnline: a.boolean().default(false),
      showOAuthConnections: a.boolean().default(false),
      lastSignedAt: a.datetime().required(),
      signature: a.string().required(),
      onChainProof: a.string().required(),
    })
    .secondaryIndexes((index) => [
      index('walletAddress'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Mining System Components
  CircleOfTrustMember: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      memberId: a.string().required(),
      memberName: a.string().required(),
      isOnline: a.boolean().default(false),
      addedAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  Bond: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      bondedUserId: a.string().required(),
      bondedUserName: a.string().required(),
      isOnline: a.boolean().default(false),
      createdAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),

  WalletConnection: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      walletAddress: a.string().required(),
      isConnected: a.boolean().default(false),
      connectedAt: a.datetime(),
      lastTransactionHash: a.string(),
      expiresAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner()]),

  // Wallet connection log for tracking all connections (24h retention stats)
  WalletConnectionLog: a
    .model({
      walletAddress: a.string().required(),
      connectedAt: a.datetime().required(),
      userId: a.string(),
      chain: a.string(), // 'cardano' | 'ethereum' | 'solana' | 'multi' | 'ergo'
      walletType: a.string(), // 'metamask' | 'phantom' | 'nautilus' | 'eternl' | 'brave' | 'ledger' | 'trezor' | etc.
    })
    .secondaryIndexes((index) => [
      index('walletAddress'),
      index('connectedAt'),
      index('walletType'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read', 'create']),
      allow.owner(),
    ]),

  // Wallet statistics cache for fast retrieval
  WalletStats: a
    .model({
      id: a.string().required(),
      allTimeWalletsCreated: a.integer().required(),
      walletsConnectedLast24h: a.integer().required(),
      lastUpdated: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
    ]),

  DailyStreak: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      currentStreak: a.integer().default(0),
      longestStreak: a.integer().default(0),
      lastActiveDate: a.date(),
      streakStartDate: a.date(),
    })
    .authorization((allow) => [allow.owner()]),

  MiningRate: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      baseRates: a.json().required(), // { online: number, walking: object, clicking: object }
      boosters: a.json().required(), // { online: number, circleOfTrust: object, connect: object }
      bonuses: a.json().required(), // { online: number, bonds: object, streak: object }
      totalRate: a.float().required(),
      lastCalculated: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.owner().to(['read'])
    ]),

  MiningReward: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      date: a.date().required(),
      baseReward: a.float().required(),
      boosterMultiplier: a.float().required(),
      bonusMultiplier: a.float().required(),
      finalReward: a.float().required(),
      circleOfTrustMembers: a.integer(),
      bondsCount: a.integer(),
      streakDays: a.integer(),
      walletConnected: a.boolean(),
      calculatedAt: a.datetime().required(),
    })
    .authorization((allow) => [
      allow.owner().to(['read'])
    ]),

  UserSubscription: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      type: a.enum(['sub', 'premium']),
      status: a.enum(['active', 'cancelled', 'expired']),
      startDate: a.datetime().required(),
      endDate: a.datetime().required(),
      price: a.float().required(),
      paymentMethod: a.string(),
      transactionId: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  DailyActivity: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      address: a.string().required(),
      date: a.string().required(), // YYYY-MM-DD format
      connectCompleted: a.boolean().required(),
      activeCompleted: a.boolean().required(),
      timestamp: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('date'),
    ])
    .authorization((allow) => [allow.owner()]),

  SettlementWindow: a
    .model({
      windowId: a.string().required(),
      startDate: a.string().required(),
      endDate: a.string().required(),
      isSettled: a.boolean().required(),
      totalPlayDistributed: a.float(),
      totalUsers: a.integer(),
      totalPoolAda: a.float(), // Total ADA in the pool for this window
      eligibleUserIds: a.string().array(), // Users eligible for rewards
      settlementTimestamp: a.datetime(),
      settledAt: a.datetime(), // When the settlement was completed
      cardanoEpoch: a.integer(), // Track which Cardano epoch this window was settled in
      epochValidated: a.boolean().default(false), // Whether epoch was validated before settlement
    })
    .secondaryIndexes((index) => [
      index('windowId'),
    ])
    .authorization((allow) => [allow.publicApiKey()]),

  // Asset Level System - Token tracking
  TokenAsset: a
    .model({
      policyId: a.string().required(), // Cardano policy ID
      tokenName: a.string().required(), // Token name
      currentLevel: a.integer().default(1), // Current asset level (1-7)
      totalAdaDispensed: a.float().default(0), // Total ADA dispensed
      totalPlayers: a.integer().default(0), // Total unique players
      firstDispensedAt: a.datetime(), // When first dispensed
      lastLevelUnlockedAt: a.datetime(), // When last level was unlocked
      isActive: a.boolean().default(true), // Whether token is still active
      minDailyAda: a.float(), // Minimum ADA required per day for current level
      levelHistory: a.json(), // Array of level unlock history
    })
    .secondaryIndexes((index) => [
      index('policyId'),
      index('currentLevel'),
    ])
    .authorization((allow) => [allow.publicApiKey()]),

  DailyFanRecord: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      coinType: a.string().required(), // e.g., 'meme', 'defi', 'nft', 'gaming'
      fans: a.integer().required(),
      date: a.string().required(), // YYYY-MM-DD format
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('coinType'),
      index('date'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Developer Profile for profit sharing
  DeveloperProfile: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      developerWallet: a.string(),
      hasCustomWallet: a.boolean().default(false),
      customWalletAddress: a.string(),
      lastPayout: a.datetime(),
      lastPayoutTxHash: a.string(),
      totalEarnings: a.float().default(0),
      isActive: a.boolean().default(true),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Monthly Payout Record for tracking profit distributions
  MonthlyPayoutRecord: a
    .model({
      id: a.string().required(),
      month: a.string().required(), // YYYY-MM format
      totalProfits: a.float().required(),
      snekAmount: a.float().required(),
      platformAmount: a.float().required(),
      developerAmount: a.float().required(),
      payoutDate: a.datetime().required(),
      status: a.enum(['pending', 'processing', 'completed', 'failed']),
      transactionHashes: a.json(), // { snek: string, platform: string, developer: string }
    })
    .secondaryIndexes((index) => [
      index('month'),
      index('status'),
    ])
    .authorization((allow) => [allow.publicApiKey()]),

  // Widget Usage tracking for profit sharing
  WidgetUsage: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      widgetId: a.string().required(),
      widgetType: a.string().required(),
      usageCount: a.integer().default(0),
      subscribeFees: a.float().default(0),
      month: a.string().required(), // YYYY-MM format
      isActive: a.boolean().default(true),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('month'),
      index('widgetId'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Widget Profit Share records
  WidgetProfitShare: a
    .model({
      owner: a.string(),
      widgetId: a.string().required(),
      developerId: a.string().required(),
      developerWallet: a.string().required(),
      month: a.string().required(), // YYYY-MM format
      totalFees: a.float().required(),
      developerShare: a.float().required(),
      platformShare: a.float().required(),
      snekShare: a.float().required(),
      payoutStatus: a.enum(['pending', 'processing', 'completed', 'failed']),
      transactionHash: a.string(),
      payoutDate: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('developerId'),
      index('month'),
      index('payoutStatus'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Discord Bot Profit Share records
  DiscordBotProfitShare: a
    .model({
      owner: a.string(),
      botId: a.string().required(),
      developerId: a.string().required(),
      developerWallet: a.string().required(),
      month: a.string().required(), // YYYY-MM format
      totalFees: a.float().required(),
      developerShare: a.float().required(),
      platformShare: a.float().required(),
      snekShare: a.float().required(),
      payoutStatus: a.enum(['pending', 'processing', 'completed', 'failed']),
      transactionHash: a.string(),
      payoutDate: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('developerId'),
      index('month'),
      index('payoutStatus'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Treasury Airdrop records
  TreasuryAirdrop: a
    .model({
      owner: a.string(),
      playerId: a.string().required(),
      amount: a.float().required(),
      transactionHash: a.string().required(),
      month: a.string().required(), // YYYY-MM format
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('playerId'),
      index('month'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Trophies system - minimal models to support TrophyService
  UserTrophy: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      trophyId: a.string().required(),
      earnedAt: a.datetime().required(),
      points: a.integer().default(0),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('trophyId'),
    ])
    .authorization((allow) => [allow.owner()]),

  PyTransaction: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      type: a.enum(['earned', 'spent']),
      amount: a.float().required(),
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('type'),
      index('createdAt'),
    ])
    .authorization((allow) => [allow.owner()]),

  ActivityLog: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      activity: a.string(),
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('createdAt'),
    ])
    .authorization((allow) => [allow.owner()]),

  OAuthConnection: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      provider: a.string().required(),
      connectedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('provider'),
    ])
    .authorization((allow) => [allow.owner()]),

  // Community Collaboration Proposals
  CollaborationProposal: a
    .model({
      owner: a.string(),
      proposalId: a.string().required(),
      title: a.string().required(),
      category: a.enum(['integration', 'partnership', 'ideas']),
      subcategory: a.string(),
      description: a.string().required(),
      website: a.string(),
      contactEmail: a.string(),
      oauthUrl: a.string(),
      redirectUri: a.string(),
      scopes: a.string().array(),
      
      // Proposer info (on-chain)
      proposedBy: a.string().required(),
      proposedByDisplay: a.string(),
      proposedByChain: a.enum(['ada', 'erg']),
      proposedByTxHash: a.string().required(),
      proposedAt: a.datetime().required(),
      
      // Cardano Epoch tracking
      proposedEpoch: a.integer().required(),
      completedEpoch: a.integer(),
      
      // Co-signers
      cosigners: a.json(),
      pendingInvites: a.integer().default(0),
      
      // Voting stats
      totalPyVotesAda: a.integer().default(0),
      totalPyVotesErg: a.integer().default(0),
      totalPyVotes: a.integer().default(0),
      
      // Daily demand tracking
      dailyVotesHistory: a.json(),
      currentDailyVotes: a.integer().default(0),
      dailyStreak: a.integer().default(0),
      streakStartDate: a.date(),
      lastHighDemandDate: a.date(),
      
      // Level/Prominence
      level: a.integer().default(1),
      prominence: a.string().default('new'),
      
      // Status
      status: a.enum(['active', 'archived', 'approved', 'integrated', 'completed']),
      
      // Completion tracking
      completedAt: a.datetime(),
      isFeatureInPlatform: a.boolean().default(false),
      featureDescription: a.string(),
      
      // Full history
      proposalHistory: a.json(),
      
      // Admin flexibility
      isAdminAdded: a.boolean().default(false),
      adminAddedBy: a.string(),
      adminAddedAt: a.datetime(),
      
      // Threshold metrics
      activeUserRatio: a.float().default(0),
      totalSupplyRatio: a.float().default(0),
      
      // Archive system
      archivedAt: a.datetime(),
      archivedReason: a.string(),
      reactivatedAt: a.datetime(),
      reactivationTxHash: a.string(),
    })
    .secondaryIndexes((index) => [
      index('status'),
      index('category'),
      index('proposedEpoch'),
      index('completedEpoch'),
      index('proposedAt'),
      index('totalPyVotes'),
      index('isFeatureInPlatform'),
    ])
    .authorization((allow) => [
      allow.authenticated().to(['read']),
      allow.owner().to(['read', 'update', 'delete']),
    ]),

  // Co-sign Invite Request
  CosignInvite: a
    .model({
      owner: a.string(),
      inviteId: a.string().required(),
      proposalId: a.string().required(),
      proposerAddress: a.string().required(),
      
      // Recipient
      recipientType: a.enum(['wallet', 'guild', 'team', 'friend']),
      recipientAddress: a.string(),
      recipientId: a.string(),
      recipientDisplay: a.string().required(),
      
      // Invite status
      status: a.enum(['pending', 'accepted', 'declined', 'expired']),
      invitedAt: a.datetime().required(),
      expiresAt: a.datetime().required(),
      acceptedAt: a.datetime(),
      acceptedTxHash: a.string(),
      
      // Message
      message: a.string(),
    })
    .secondaryIndexes((index) => [
      index('proposalId'),
      index('recipientAddress'),
      index('recipientId'),
      index('status'),
    ])
    .authorization((allow) => [
      allow.owner().to(['read', 'update']),
    ]),

  // PY Vote Record (on-chain)
  PyVoteRecord: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      proposalId: a.string().required(),
      chain: a.enum(['ada', 'erg']),
      pyAmount: a.integer().required(),
      burned: a.boolean().default(true),
      burnTxHash: a.string().required(),
      burnAddress: a.string().required(),
      pitAddress: a.string(),
      treasuryContribution: a.float(),
      treasuryTxHash: a.string(),
      votedAt: a.datetime().required(),
      votingDate: a.string().required(),
      
      // User info
      userAdaHandle: a.string(),
      userErgoAddress: a.string(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('proposalId'),
      index('chain'),
      index('votedAt'),
      index('votingDate'),
    ])
    .authorization((allow) => [
      allow.owner().to(['read']),
      allow.publicApiKey().to(['read']),
    ]),

  // Daily voting cooldown
  DailyPyVoteCooldown: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      chain: a.enum(['ada', 'erg']),
      lastVoteDate: a.string().required(),
      lastVoteTime: a.datetime().required(),
      votesToday: a.integer().default(0),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('chain'),
      index('lastVoteDate'),
    ])
    .authorization((allow) => [
      allow.owner().to(['read', 'update']),
    ]),

  // Platform metrics (for threshold calculations)
  PlatformMetrics: a
    .model({
      metricDate: a.string().required(),
      totalPySupplyAda: a.integer().required(),
      totalPySupplyErg: a.integer().required(),
      totalPyMinted24h: a.integer().required(),
      activeUsers24h: a.integer().required(),
      activeWallets24h: a.integer().required(),
      lastUpdated: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('metricDate'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
    ]),

  // Universal Cache for API responses
  UniversalCache: a
    .model({
      cacheKey: a.string().required(), // Primary key: 'blockfrost_getBalance_addr1q9...'
      service: a.string().required(), // 'blockfrost' | 'taptools' | 'ergo' | 'blockstream'
      action: a.string().required(), // 'getBalance' | 'getTx' | 'getAssetInfo' etc
      data: a.json().required(),
      timestamp: a.integer().required(), // Unix timestamp in ms
      expiresAt: a.integer().required(), // Unix timestamp when cache expires
      ttl: a.integer(), // Time to live in ms for debugging
    })
    .secondaryIndexes((index) => [
      index('service'),
      index('expiresAt'),
    ])
    .authorization((allow) => [
      allow.publicApiKey() // No auth needed - shared cache for all users!
    ]),

  // Multi-Provider Configuration
  UserProviderSetup: a
    .model({
      userId: a.string().required(),
      primaryProvider: a.string().required(),
      backupProviders: a.string().array(),
      activeProviders: a.json().required(),
      oauthConnections: a.string().array(),
      manualProviders: a.string().array(),
      lastSync: a.datetime().required(),
      syncStrategy: a.string(),
      supabasePaymentStatus: a.json(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [
      allow.owner().identityClaim('userId'),
    ]),

  // User Data (synced across providers)
  UserData: a
    .model({
      userId: a.string().required(),
      widgets: a.json(),
      settings: a.json(),
      pages: a.json(),
      oauthConnections: a.string().array(),
      version: a.integer(),
      lastUpdated: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [
      allow.owner().identityClaim('userId'),
    ]),

  // Provider Referral Tracking
  ProviderReferral: a
    .model({
      userId: a.string().required(),
      providerId: a.string().required(),
      referralCode: a.string(),
      signedUpAt: a.datetime().required(),
      subscriptionTier: a.string(),
      monthlySpend: a.float(),
      commissionEarned: a.float(),
      commissionRate: a.float(),
      lastUpdated: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('providerId'),
    ])
    .authorization((allow) => [
      allow.owner().identityClaim('userId'),
    ]),

  // Provider Usage Tracking
  ProviderUsage: a
    .model({
      userId: a.string().required(),
      providerId: a.string().required(),
      storage: a.float(), // GB
      requests: a.integer(), // per month
      bandwidth: a.float(), // GB per month
      lastUpdated: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('providerId'),
    ])
    .authorization((allow) => [
      allow.owner().identityClaim('userId'),
    ]),

  // Bazaar Auction System
  BazaarAuction: a
    .model({
      id: a.string().required(),
      auctionType: a.enum(['single', 'bulk']),
      chain: a.enum(['cardano', 'ergo']),
      sellerAddress: a.string().required(),
      
      // Single auction fields
      assetId: a.string(),
      policyId: a.string(),
      
      // Bulk auction fields
      assetIds: a.string().array(),
      itemCount: a.integer(),
      
      // Auction settings
      startingBid: a.float().required(),
      currentBid: a.float(),
      currency: a.string().required(),
      minRaise: a.float(),
      minRaiseEnabled: a.boolean().default(false),
      
      // Timer settings
      timeAfterFirstBid: a.integer(),
      isEndless: a.boolean().default(false),
      endsAt: a.datetime(),
      firstBidAt: a.datetime(),
      
      // Status
      status: a.enum(['pending', 'active', 'ended', 'cancelled']),
      endedBy: a.enum(['seller', 'timeout', 'purchase']),
      
      // EUTXO
      offerUtxoId: a.string(),
      txHash: a.string(),
      
      createdAt: a.datetime().required(),
      startedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('status'),
      index('sellerAddress'),
      index('chain'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.owner(),
    ]),

  BazaarAuctionBid: a
    .model({
      id: a.string().required(),
      auctionId: a.string().required(),
      bidderAddress: a.string().required(),
      bidAmount: a.float().required(),
      currency: a.string().required(),
      txHash: a.string().required(),
      bidUtxoId: a.string(),
      isLeading: a.boolean().default(false),
      bidAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('auctionId'),
      index('bidderAddress'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.owner(),
    ]),

  BazaarAuctionWatchlist: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      auctionId: a.string().required(),
      addedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('auctionId'),
    ])
    .authorization((allow) => [
      allow.owner(),
    ]),

  // TM (Trade Market) Prediction System
  TMPrediction: a
    .model({
      id: a.string().required(),
      creatorId: a.string().required(),
      creatorAddress: a.string().required(),
      
      // Prediction details
      title: a.string().required(),
      description: a.string().required(),
      category: a.enum(['bazaar', 'raids', 'platform_stats', 'analytics', 'custom']),
      subcategory: a.string(),
      
      // Prediction parameters
      predictionType: a.enum(['numeric', 'boolean', 'range', 'categorical']),
      targetMetric: a.string().required(), // e.g., "bazaar_volume_24h", "raid_completion_rate"
      targetValue: a.json(), // The predicted value
      targetDate: a.datetime().required(), // When prediction resolves
      
      // Terms for matching
      stakeAmount: a.float().required(),
      stakeCurrency: a.string().required(),
      odds: a.json(), // e.g., { for: 1.5, against: 2.0 } or custom terms
      terms: a.string(), // Custom terms description
      
      // Listing status (can be listed like NFT)
      listingType: a.enum(['none', 'floor', 'auction', 'barter']),
      listingPrice: a.float(),
      listingCurrency: a.string(),
      isListed: a.boolean().default(false),
      
      // Matching status
      status: a.enum(['pending', 'matched', 'active', 'resolved', 'cancelled']),
      matchedAt: a.datetime(),
      matchedWith: a.string(), // Other prediction ID or user ID
      
      // Resolution
      resolvedAt: a.datetime(),
      resolutionValue: a.json(),
      creatorWon: a.boolean(),
      payoutTxHash: a.string(),
      
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('creatorId'),
      index('status'),
      index('category'),
      index('targetDate'),
      index('isListed'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.owner(),
    ]),

  TMPredictionMatch: a
    .model({
      id: a.string().required(),
      predictionId: a.string().required(),
      matchedPredictionId: a.string(), // If matched with another prediction
      matcherId: a.string().required(),
      matcherAddress: a.string().required(),
      
      // Match terms
      stakeAmount: a.float().required(),
      stakeCurrency: a.string().required(),
      side: a.enum(['for', 'against']), // Taking for or against the prediction
      
      // Status
      status: a.enum(['pending', 'active', 'resolved', 'cancelled']),
      matchedAt: a.datetime().required(),
      
      // Resolution
      resolvedAt: a.datetime(),
      winnerId: a.string(),
      payoutAmount: a.float(),
      payoutTxHash: a.string(),
    })
    .secondaryIndexes((index) => [
      index('predictionId'),
      index('matcherId'),
      index('status'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.owner(),
    ]),

  TMPredictionWatchlist: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      predictionId: a.string().required(),
      addedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('predictionId'),
    ])
    .authorization((allow) => [
      allow.owner(),
    ]),

  // Wallet Display Layout System
  WalletDisplayLayout: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      layoutName: a.string(),
      isDefault: a.boolean().default(false),
      
      // Component layout configuration
      components: a.json().required(), // Array of component configs with position, size, data level
      
      // Layout metadata
      createdAt: a.datetime().required(),
      updatedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('isDefault'),
    ])
    .authorization((allow) => [
      allow.owner(),
    ]),

  // Platform Analytics Data (for predictions and display)
  PlatformAnalytics: a
    .model({
      id: a.string().required(),
      metricType: a.string().required(), // e.g., 'bazaar_volume', 'raid_stats', 'user_activity'
      metricName: a.string().required(),
      value: a.json().required(),
      timestamp: a.datetime().required(),
      period: a.enum(['hourly', 'daily', 'weekly', 'monthly']),
      metadata: a.json(),
    })
    .secondaryIndexes((index) => [
      index('metricType'),
      index('timestamp'),
      index('period'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
    ]),

  // Location-based airdrop system
  LocationAirdrop: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      coinId: a.string(),
      coinName: a.string(),
      coinSymbol: a.string(),
      coinImage: a.string(), // Coin image URL for AR display
      rewardType: a.enum(['crypto', 'non_crypto', 'gift']),
      rewardValue: a.float().required(), // Minimum 0.01 (1c) for crypto coins
      rewardCurrency: a.string().required(),
      totalAmount: a.float(), // Total airdrop pot
      recipientsCount: a.integer(), // Planned recipients
      locationLat: a.float().required(),
      locationLng: a.float().required(),
      locationRadius: a.float().required(), // in meters
      placementType: a.enum(['random', 'tourist_spot', 'vicinity', 'custom']),
      mode: a.enum(['physical', 'digital', 'both']).default('both'),
      scanRadius: a.float().default(100), // 100m default
      maxClaims: a.integer().default(1),
      currentClaims: a.integer().default(0),
      requiresCameraScan: a.boolean().default(true),
      linkedQueueId: a.string(),
      customWidgetScreenId: a.string(),
      advertisementContent: a.string(),
      expiresAt: a.datetime(),
      createdAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
    ])
    .authorization((allow) => [allow.owner()]),

  LocationAirdropClaim: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      airdropId: a.string().required(),
      claimedAt: a.datetime().required(),
      rewardReceived: a.boolean().default(false),
      mode: a.enum(['physical', 'digital']),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('airdropId'),
    ])
    .authorization((allow) => [allow.owner()]),

  TouristLocation: a
    .model({
      name: a.string().required(),
      address: a.string(),
      lat: a.float().required(),
      lng: a.float().required(),
      category: a.string().required(),
      apiSource: a.string(),
      apiId: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),

  // GeoGuesser game with wagering
  GeoGuesserGame: a
    .model({
      locationName: a.string().required(),
      locationAddress: a.string(),
      locationLat: a.float().required(),
      locationLng: a.float().required(),
      category: a.string().required(),
      difficulty: a.enum(['easy', 'medium', 'hard']).default('medium'),
      wagerAmount: a.float(),
      wagerCurrency: a.string(),
      wagerPool: a.float().default(0),
      wagerParticipants: a.integer().default(0),
      createdAt: a.datetime().required(),
      expiresAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),

  GeoGuesserSubmission: a
    .model({
      owner: a.string(),
      userId: a.string().required(),
      gameId: a.string().required(),
      answerIndex: a.integer().required(),
      wagerAmount: a.float(),
      wagerCurrency: a.string(),
      isCorrect: a.boolean(),
      rewardReceived: a.boolean().default(false),
      submittedAt: a.datetime().required(),
    })
    .secondaryIndexes((index) => [
      index('userId'),
      index('gameId'),
    ])
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
    apiKeyAuthorizationMode: {
      expiresInDays: 30,
    },
  },
});