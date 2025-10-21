export interface AnalyticsData {
  playersConnected: number;
  playersActive: number;
  widgetUsage: number;
  apiCalls: number;
  timeframe: '1d' | '7d' | '1m' | 'all';
  lastUpdated: string;
}

export interface APICost {
  endpoint: string;
  calls: number;
  cost: number;
  rate: number;
}

export interface CostBreakdown {
  totalCost: number;
  apiCalls: APICost[];
  dataStorage: number;
  realTimeUpdates: number;
  breakdown: {
    apiCalls: number;
    storage: number;
    updates: number;
  };
}

class DiscordAnalyticsService {
  private static instance: DiscordAnalyticsService;
  
  // In-memory storage - replace with persistent database
  private analyticsData: Map<string, AnalyticsData> = new Map();
  private costData: Map<string, CostBreakdown> = new Map();

  static getInstance(): DiscordAnalyticsService {
    if (!DiscordAnalyticsService.instance) {
      DiscordAnalyticsService.instance = new DiscordAnalyticsService();
      DiscordAnalyticsService.instance.initializeData();
    }
    return DiscordAnalyticsService.instance;
  }

  private initializeData(): void {
    // Initialize with sample data
    this.analyticsData.set('1d', {
      playersConnected: 1247,
      playersActive: 892,
      widgetUsage: 3421,
      apiCalls: 15678,
      timeframe: '1d',
      lastUpdated: new Date().toISOString()
    });

    this.analyticsData.set('7d', {
      playersConnected: 8934,
      playersActive: 6234,
      widgetUsage: 23456,
      apiCalls: 98765,
      timeframe: '7d',
      lastUpdated: new Date().toISOString()
    });

    this.analyticsData.set('1m', {
      playersConnected: 45678,
      playersActive: 32145,
      widgetUsage: 123456,
      apiCalls: 456789,
      timeframe: '1m',
      lastUpdated: new Date().toISOString()
    });

    this.analyticsData.set('all', {
      playersConnected: 234567,
      playersActive: 187654,
      widgetUsage: 567890,
      apiCalls: 1234567,
      timeframe: 'all',
      lastUpdated: new Date().toISOString()
    });
  }

  /**
   * Get bot statistics
   */
  getBotStats(): {
    totalBots: number;
    activeBots: number;
    totalCommands: number;
  } {
    // Placeholder implementation - would fetch from database
    return {
      totalBots: 75,
      activeBots: 68,
      totalCommands: 25000
    };
  }

  /**
   * Get analytics data for timeframe
   */
  getAnalyticsData(timeframe: '1d' | '7d' | '1m' | 'all'): AnalyticsData | null {
    return this.analyticsData.get(timeframe) || null;
  }

  /**
   * Get cost breakdown for user - DISCORD BOTS COMPLETELY FREE
   */
  getCostBreakdown(userId: string, timeframe: '1d' | '7d' | '1m' | 'all'): CostBreakdown {
    const analytics = this.getAnalyticsData(timeframe);
    if (!analytics) {
      return this.getEmptyCostBreakdown();
    }

    // DISCORD BOTS ARE COMPLETELY FREE - NO VERIFICATION REQUIRED
    return {
      totalCost: 0,
      apiCalls: [
        {
          endpoint: '/api/analytics/players',
          calls: Math.floor(analytics.apiCalls * 0.4),
          cost: 0, // COMPLETELY FREE
          rate: 0
        },
        {
          endpoint: '/api/analytics/activity',
          calls: Math.floor(analytics.apiCalls * 0.3),
          cost: 0, // COMPLETELY FREE
          rate: 0
        },
        {
          endpoint: '/api/analytics/widgets',
          calls: Math.floor(analytics.apiCalls * 0.3),
          cost: 0, // COMPLETELY FREE
          rate: 0
        }
      ],
      dataStorage: 0, // COMPLETELY FREE
      realTimeUpdates: 0, // COMPLETELY FREE
      breakdown: {
        apiCalls: 0,
        storage: 0,
        updates: 0
      }
    };
  }

  /**
   * Get API endpoints documentation
   */
  getAPIEndpoints(): Array<{
    method: string;
    endpoint: string;
    description: string;
    rate: number;
    example: string;
  }> {
    return [
      {
        method: 'GET',
        endpoint: '/api/analytics/players',
        description: 'Get player connection data',
        rate: 0.001,
        example: 'GET /api/analytics/players?timeframe=7d&limit=100'
      },
      {
        method: 'GET',
        endpoint: '/api/analytics/activity',
        description: 'Get activity metrics and engagement data',
        rate: 0.001,
        example: 'GET /api/analytics/activity?timeframe=1d&metrics=active,engaged'
      },
      {
        method: 'GET',
        endpoint: '/api/analytics/widgets',
        description: 'Get widget usage statistics',
        rate: 0.001,
        example: 'GET /api/analytics/widgets?timeframe=1m&type=portfolio'
      },
      {
        method: 'GET',
        endpoint: '/api/analytics/revenue',
        description: 'Get revenue and transaction data',
        rate: 0.001,
        example: 'GET /api/analytics/revenue?timeframe=all&currency=USD'
      },
      {
        method: 'POST',
        endpoint: '/api/analytics/webhook',
        description: 'Set up real-time webhook notifications',
        rate: 0.005,
        example: 'POST /api/analytics/webhook -d {"url": "https://your-app.com/webhook"}'
      }
    ];
  }

  /**
   * Generate API key for user
   */
  generateAPIKey(userId: string): string {
    const prefix = 'sk_live_';
    const randomPart = Math.random().toString(36).substring(2, 15);
    const timestamp = Date.now().toString(36);
    return `${prefix}${randomPart}${timestamp}`;
  }

  /**
   * Validate API key
   */
  validateAPIKey(apiKey: string): { valid: boolean; userId?: string; error?: string } {
    if (!apiKey.startsWith('sk_live_')) {
      return { valid: false, error: 'Invalid API key format' };
    }
    
    // In real implementation, check against database
    return { valid: true, userId: 'mock_user_id' };
  }

  /**
   * Get rate limits for API key
   */
  getRateLimits(apiKey: string): {
    requestsPerMinute: number;
    requestsPerHour: number;
    requestsPerDay: number;
    currentUsage: {
      minute: number;
      hour: number;
      day: number;
    };
  } {
    return {
      requestsPerMinute: 100,
      requestsPerHour: 1000,
      requestsPerDay: 10000,
      currentUsage: {
        minute: 12,
        hour: 156,
        day: 2341
      }
    };
  }

  /**
   * Get empty cost breakdown
   */
  private getEmptyCostBreakdown(): CostBreakdown {
    return {
      totalCost: 0,
      apiCalls: [],
      dataStorage: 0,
      realTimeUpdates: 0,
      breakdown: {
        apiCalls: 0,
        storage: 0,
        updates: 0
      }
    };
  }

  /**
   * Update analytics data (called by system)
   */
  updateAnalyticsData(timeframe: '1d' | '7d' | '1m' | 'all', data: Partial<AnalyticsData>): void {
    const existing = this.analyticsData.get(timeframe) || {} as AnalyticsData;
    this.analyticsData.set(timeframe, {
      ...existing,
      ...data,
      lastUpdated: new Date().toISOString()
    });
  }

  /**
   * Get cost transparency information - COMPLETELY FREE
   */
  getCostTransparency(): {
    apiCalls: { rate: number; description: string };
    dataStorage: { rate: number; description: string };
    realTimeUpdates: { rate: number; description: string };
    freeTier: { limits: any; description: string };
  } {
    return {
      apiCalls: {
        rate: 0,
        description: '100% FREE - No charges ever'
      },
      dataStorage: {
        rate: 0,
        description: '100% FREE - No storage costs'
      },
      realTimeUpdates: {
        rate: 0,
        description: '100% FREE - No update charges'
      },
      freeTier: {
        limits: {
          apiCalls: 100000,
          storage: 10,
          updates: 10000
        },
        description: 'Generous free tier: 100K API calls, 10GB storage, and 10K updates per month'
      }
    };
  }
}

export default DiscordAnalyticsService.getInstance();
