/**
 * Gaming API Limits and Optimization Service
 * Provides rate limiting, caching, and optimization strategies for gaming platform APIs
 */

export interface APILimit {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
  burstLimit?: number;
  resetWindow: 'minute' | 'hour' | 'day';
  costPerRequest?: number;
  priority?: 'high' | 'medium' | 'low';
}

export interface GamingAPILimits {
  [platform: string]: {
    limits: APILimit;
    endpoints: {
      [endpoint: string]: APILimit;
    };
    optimization: {
      caching: boolean;
      batchRequests: boolean;
      compression: boolean;
      retryStrategy: 'exponential' | 'linear' | 'fixed';
      maxRetries: number;
    };
  };
}

export class GamingAPILimitsService {
  private static instance: GamingAPILimitsService;
  private limits: GamingAPILimits;
  private requestCounts: Map<string, { count: number; resetTime: number }> = new Map();

  constructor() {
    this.limits = this.initializeLimits();
  }

  static getInstance(): GamingAPILimitsService {
    if (!GamingAPILimitsService.instance) {
      GamingAPILimitsService.instance = new GamingAPILimitsService();
    }
    return GamingAPILimitsService.instance;
  }

  private initializeLimits(): GamingAPILimits {
    return {
      // Xbox Live - Microsoft Graph API
      xbox: {
        limits: {
          requestsPerMinute: 1000,
          requestsPerHour: 10000,
          requestsPerDay: 100000,
          burstLimit: 2000,
          resetWindow: 'minute',
          priority: 'high'
        },
        endpoints: {
          profile: {
            requestsPerMinute: 200,
            requestsPerHour: 2000,
            requestsPerDay: 20000,
            resetWindow: 'minute',
            priority: 'high'
          },
          achievements: {
            requestsPerMinute: 100,
            requestsPerHour: 1000,
            requestsPerDay: 10000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          friends: {
            requestsPerMinute: 150,
            requestsPerHour: 1500,
            requestsPerDay: 15000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          games: {
            requestsPerMinute: 50,
            requestsPerHour: 500,
            requestsPerDay: 5000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: true,
          compression: true,
          retryStrategy: 'exponential',
          maxRetries: 3
        }
      },

      // Steam Web API
      steam: {
        limits: {
          requestsPerMinute: 200,
          requestsPerHour: 2000,
          requestsPerDay: 20000,
          burstLimit: 500,
          resetWindow: 'minute',
          priority: 'high'
        },
        endpoints: {
          player: {
            requestsPerMinute: 100,
            requestsPerHour: 1000,
            requestsPerDay: 10000,
            resetWindow: 'minute',
            priority: 'high'
          },
          games: {
            requestsPerMinute: 50,
            requestsPerHour: 500,
            requestsPerDay: 5000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          achievements: {
            requestsPerMinute: 30,
            requestsPerHour: 300,
            requestsPerDay: 3000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: false,
          compression: true,
          retryStrategy: 'linear',
          maxRetries: 5
        }
      },

      // Discord API
      discord: {
        limits: {
          requestsPerMinute: 50,
          requestsPerHour: 1000,
          requestsPerDay: 10000,
          burstLimit: 100,
          resetWindow: 'minute',
          priority: 'high'
        },
        endpoints: {
          user: {
            requestsPerMinute: 25,
            requestsPerHour: 500,
            requestsPerDay: 5000,
            resetWindow: 'minute',
            priority: 'high'
          },
          guild: {
            requestsPerMinute: 20,
            requestsPerHour: 400,
            requestsPerDay: 4000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          presence: {
            requestsPerMinute: 5,
            requestsPerHour: 100,
            requestsPerDay: 1000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: true,
          compression: true,
          retryStrategy: 'exponential',
          maxRetries: 3
        }
      },

      // Twitch API
      twitch: {
        limits: {
          requestsPerMinute: 100,
          requestsPerHour: 1000,
          requestsPerDay: 10000,
          burstLimit: 200,
          resetWindow: 'minute',
          priority: 'high'
        },
        endpoints: {
          users: {
            requestsPerMinute: 50,
            requestsPerHour: 500,
            requestsPerDay: 5000,
            resetWindow: 'minute',
            priority: 'high'
          },
          streams: {
            requestsPerMinute: 30,
            requestsPerHour: 300,
            requestsPerDay: 3000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          clips: {
            requestsPerMinute: 20,
            requestsPerHour: 200,
            requestsPerDay: 2000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: false,
          compression: true,
          retryStrategy: 'exponential',
          maxRetries: 3
        }
      },

      // Unity Cloud Services
      unity: {
        limits: {
          requestsPerMinute: 60,
          requestsPerHour: 600,
          requestsPerDay: 6000,
          burstLimit: 120,
          resetWindow: 'minute',
          priority: 'medium'
        },
        endpoints: {
          analytics: {
            requestsPerMinute: 30,
            requestsPerHour: 300,
            requestsPerDay: 3000,
            resetWindow: 'minute',
            priority: 'high'
          },
          cloudbuild: {
            requestsPerMinute: 20,
            requestsPerHour: 200,
            requestsPerDay: 2000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          collaborate: {
            requestsPerMinute: 10,
            requestsPerHour: 100,
            requestsPerDay: 1000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: true,
          compression: true,
          retryStrategy: 'linear',
          maxRetries: 2
        }
      },

      // Epic Games Online Services
      epic: {
        limits: {
          requestsPerMinute: 100,
          requestsPerHour: 1000,
          requestsPerDay: 10000,
          burstLimit: 200,
          resetWindow: 'minute',
          priority: 'high'
        },
        endpoints: {
          profile: {
            requestsPerMinute: 50,
            requestsPerHour: 500,
            requestsPerDay: 5000,
            resetWindow: 'minute',
            priority: 'high'
          },
          friends: {
            requestsPerMinute: 30,
            requestsPerHour: 300,
            requestsPerDay: 3000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          achievements: {
            requestsPerMinute: 20,
            requestsPerHour: 200,
            requestsPerDay: 2000,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: true,
          compression: true,
          retryStrategy: 'exponential',
          maxRetries: 3
        }
      },

      // Itch.io API
      itch: {
        limits: {
          requestsPerMinute: 30,
          requestsPerHour: 300,
          requestsPerDay: 3000,
          burstLimit: 60,
          resetWindow: 'minute',
          priority: 'medium'
        },
        endpoints: {
          games: {
            requestsPerMinute: 20,
            requestsPerHour: 200,
            requestsPerDay: 2000,
            resetWindow: 'minute',
            priority: 'high'
          },
          profile: {
            requestsPerMinute: 10,
            requestsPerHour: 100,
            requestsPerDay: 1000,
            resetWindow: 'minute',
            priority: 'medium'
          },
          uploads: {
            requestsPerMinute: 5,
            requestsPerHour: 50,
            requestsPerDay: 500,
            resetWindow: 'minute',
            priority: 'low'
          }
        },
        optimization: {
          caching: true,
          batchRequests: false,
          compression: true,
          retryStrategy: 'linear',
          maxRetries: 2
        }
      },

      // GOG API
      gog: {
        limits: {
          requestsPerMinute: 20,
          requestsPerHour: 200,
          requestsPerDay: 2000,
          burstLimit: 40,
          resetWindow: 'minute',
          priority: 'low'
        },
        endpoints: {
          library: {
            requestsPerMinute: 10,
            requestsPerHour: 100,
            requestsPerDay: 1000,
            resetWindow: 'minute',
            priority: 'high'
          },
          profile: {
            requestsPerMinute: 5,
            requestsPerHour: 50,
            requestsPerDay: 500,
            resetWindow: 'minute',
            priority: 'medium'
          }
        },
        optimization: {
          caching: true,
          batchRequests: false,
          compression: true,
          retryStrategy: 'fixed',
          maxRetries: 1
        }
      }
    };
  }

  /**
   * Check if a request can be made within rate limits
   */
  canMakeRequest(platform: string, endpoint?: string): boolean {
    const key = endpoint ? `${platform}:${endpoint}` : platform;
    const limit = endpoint ? this.limits[platform]?.endpoints[endpoint] : this.limits[platform]?.limits;
    
    if (!limit) return false;

    const now = Date.now();
    const current = this.requestCounts.get(key);
    
    if (!current || now > current.resetTime) {
      this.requestCounts.set(key, { count: 1, resetTime: now + this.getResetTime(limit.resetWindow) });
      return true;
    }

    const maxRequests = limit.requestsPerMinute;
    return current.count < maxRequests;
  }

  /**
   * Record a request to track rate limits
   */
  recordRequest(platform: string, endpoint?: string): void {
    const key = endpoint ? `${platform}:${endpoint}` : platform;
    const current = this.requestCounts.get(key);
    
    if (current) {
      current.count++;
    }
  }

  /**
   * Get optimization strategy for a platform
   */
  getOptimizationStrategy(platform: string): any {
    return this.limits[platform]?.optimization || null;
  }

  /**
   * Get remaining requests for a platform/endpoint
   */
  getRemainingRequests(platform: string, endpoint?: string): number {
    const key = endpoint ? `${platform}:${endpoint}` : platform;
    const limit = endpoint ? this.limits[platform]?.endpoints[endpoint] : this.limits[platform]?.limits;
    
    if (!limit) return 0;

    const current = this.requestCounts.get(key);
    if (!current) return limit.requestsPerMinute;

    return Math.max(0, limit.requestsPerMinute - current.count);
  }

  /**
   * Get reset time for a window
   */
  private getResetTime(window: string): number {
    switch (window) {
      case 'minute': return 60 * 1000;
      case 'hour': return 60 * 60 * 1000;
      case 'day': return 24 * 60 * 60 * 1000;
      default: return 60 * 1000;
    }
  }

  /**
   * Get all platform limits for optimization
   */
  getAllLimits(): GamingAPILimits {
    return this.limits;
  }

  /**
   * Get priority platforms for request optimization
   */
  getPriorityPlatforms(): string[] {
    return Object.keys(this.limits).filter(platform => 
      this.limits[platform].limits.priority === 'high'
    );
  }

  /**
   * Get caching recommendations
   */
  getCachingRecommendations(): { [platform: string]: { ttl: number; strategy: string } } {
    return {
      xbox: { ttl: 300, strategy: 'redis' }, // 5 minutes
      steam: { ttl: 600, strategy: 'memory' }, // 10 minutes
      discord: { ttl: 60, strategy: 'redis' }, // 1 minute
      twitch: { ttl: 300, strategy: 'redis' }, // 5 minutes
      unity: { ttl: 1800, strategy: 'database' }, // 30 minutes
      epic: { ttl: 300, strategy: 'redis' }, // 5 minutes
      itch: { ttl: 1800, strategy: 'database' }, // 30 minutes
      gog: { ttl: 3600, strategy: 'database' } // 1 hour
    };
  }
}

export default GamingAPILimitsService;
