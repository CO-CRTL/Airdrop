import AsyncStorage from '@react-native-async-storage/async-storage';

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  blockDurationMs: number; // How long to block after limit exceeded
}

export interface RateLimitStatus {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

class APIRateLimitService {
  private static instance: APIRateLimitService;
  
  // Rate limiting configurations
  private readonly RATE_LIMITS: { [key: string]: RateLimitConfig } = {
    // Free tier (no subscription)
    free: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 10, // 10 requests per hour
      blockDurationMs: 60 * 60 * 1000, // Block for 1 hour
    },
    // Basic subscription
    basic: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 100, // 100 requests per hour
      blockDurationMs: 30 * 60 * 1000, // Block for 30 minutes
    },
    // Pro subscription
    pro: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 1000, // 1000 requests per hour
      blockDurationMs: 15 * 60 * 1000, // Block for 15 minutes
    },
    // Enterprise subscription
    enterprise: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 10000, // 10000 requests per hour
      blockDurationMs: 5 * 60 * 1000, // Block for 5 minutes
    },
  };

  // Abuse detection thresholds
  private readonly ABUSE_THRESHOLDS = {
    rapidRequests: 50, // More than 50 requests in 1 minute
    dailyLimit: 1000, // More than 1000 requests per day
    suspiciousPattern: 100, // More than 100 requests with same pattern
  };

  private constructor() {}

  public static getInstance(): APIRateLimitService {
    if (!APIRateLimitService.instance) {
      APIRateLimitService.instance = new APIRateLimitService();
    }
    return APIRateLimitService.instance;
  }

  /**
   * Check if request is allowed based on rate limits
   */
  async checkRateLimit(
    userId: string,
    subscriptionTier: 'free' | 'basic' | 'pro' | 'enterprise' = 'free',
    endpoint?: string
  ): Promise<RateLimitStatus> {
    try {
      const config = this.RATE_LIMITS[subscriptionTier];
      const now = Date.now();
      const windowStart = now - config.windowMs;

      // Get user's request history
      const requestHistory = await this.getUserRequestHistory(userId);
      
      // Filter requests within the current window
      const recentRequests = requestHistory.filter(
        req => req.timestamp > windowStart
      );

      // Check if user is currently blocked
      const isBlocked = await this.isUserBlocked(userId);
      if (isBlocked) {
        const blockInfo = await this.getBlockInfo(userId);
        return {
          allowed: false,
          remaining: 0,
          resetTime: blockInfo.resetTime,
          retryAfter: Math.ceil((blockInfo.resetTime - now) / 1000),
        };
      }

      // Check rate limit
      if (recentRequests.length >= config.maxRequests) {
        // Block user
        await this.blockUser(userId, config.blockDurationMs);
        
        return {
          allowed: false,
          remaining: 0,
          resetTime: now + config.blockDurationMs,
          retryAfter: Math.ceil(config.blockDurationMs / 1000),
        };
      }

      // Check for abuse patterns
      const abuseDetected = await this.detectAbuse(userId, recentRequests, endpoint);
      if (abuseDetected) {
        // Block user for longer period
        await this.blockUser(userId, config.blockDurationMs * 2);
        
        return {
          allowed: false,
          remaining: 0,
          resetTime: now + (config.blockDurationMs * 2),
          retryAfter: Math.ceil((config.blockDurationMs * 2) / 1000),
        };
      }

      // Record this request
      await this.recordRequest(userId, endpoint);

      return {
        allowed: true,
        remaining: config.maxRequests - recentRequests.length - 1,
        resetTime: windowStart + config.windowMs,
      };
    } catch (error) {
      console.error('Error checking rate limit:', error);
      // Fail open for now, but log the error
      return {
        allowed: true,
        remaining: 0,
        resetTime: Date.now() + 3600000, // 1 hour from now
      };
    }
  }

  /**
   * Get user's current rate limit status
   */
  async getRateLimitStatus(
    userId: string,
    subscriptionTier: 'free' | 'basic' | 'pro' | 'enterprise' = 'free'
  ): Promise<RateLimitStatus> {
    const config = this.RATE_LIMITS[subscriptionTier];
    const now = Date.now();
    const windowStart = now - config.windowMs;

    const requestHistory = await this.getUserRequestHistory(userId);
    const recentRequests = requestHistory.filter(
      req => req.timestamp > windowStart
    );

    const isBlocked = await this.isUserBlocked(userId);
    if (isBlocked) {
      const blockInfo = await this.getBlockInfo(userId);
      return {
        allowed: false,
        remaining: 0,
        resetTime: blockInfo.resetTime,
        retryAfter: Math.ceil((blockInfo.resetTime - now) / 1000),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, config.maxRequests - recentRequests.length),
      resetTime: windowStart + config.windowMs,
    };
  }

  /**
   * Reset rate limits for a user (admin function)
   */
  async resetUserRateLimit(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`rate_limit_${userId}`);
      await AsyncStorage.removeItem(`block_${userId}`);
      await AsyncStorage.removeItem(`requests_${userId}`);
    } catch (error) {
      console.error('Error resetting rate limit:', error);
    }
  }

  /**
   * Get abuse statistics
   */
  async getAbuseStatistics(): Promise<{
    blockedUsers: number;
    totalRequests: number;
    abuseAttempts: number;
    topEndpoints: { endpoint: string; count: number }[];
  }> {
    try {
      const allUsers = await this.getAllUsers();
      let blockedUsers = 0;
      let totalRequests = 0;
      let abuseAttempts = 0;
      const endpointCounts: { [key: string]: number } = {};

      for (const userId of allUsers) {
        const isBlocked = await this.isUserBlocked(userId);
        if (isBlocked) blockedUsers++;

        const requestHistory = await this.getUserRequestHistory(userId);
        totalRequests += requestHistory.length;

        // Count abuse attempts (simplified)
        if (requestHistory.length > this.ABUSE_THRESHOLDS.dailyLimit) {
          abuseAttempts++;
        }

        // Count endpoint usage
        requestHistory.forEach(req => {
          if (req.endpoint) {
            endpointCounts[req.endpoint] = (endpointCounts[req.endpoint] || 0) + 1;
          }
        });
      }

      const topEndpoints = Object.entries(endpointCounts)
        .map(([endpoint, count]) => ({ endpoint, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        blockedUsers,
        totalRequests,
        abuseAttempts,
        topEndpoints,
      };
    } catch (error) {
      console.error('Error getting abuse statistics:', error);
      return {
        blockedUsers: 0,
        totalRequests: 0,
        abuseAttempts: 0,
        topEndpoints: [],
      };
    }
  }

  // Private helper methods
  private async getUserRequestHistory(userId: string): Promise<Array<{ timestamp: number; endpoint?: string }>> {
    try {
      const data = await AsyncStorage.getItem(`requests_${userId}`);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting request history:', error);
      return [];
    }
  }

  private async recordRequest(userId: string, endpoint?: string): Promise<void> {
    try {
      const history = await this.getUserRequestHistory(userId);
      history.push({
        timestamp: Date.now(),
        endpoint,
      });

      // Keep only last 1000 requests to prevent storage bloat
      if (history.length > 1000) {
        history.splice(0, history.length - 1000);
      }

      await AsyncStorage.setItem(`requests_${userId}`, JSON.stringify(history));
    } catch (error) {
      console.error('Error recording request:', error);
    }
  }

  private async isUserBlocked(userId: string): Promise<boolean> {
    try {
      const blockInfo = await AsyncStorage.getItem(`block_${userId}`);
      if (!blockInfo) return false;

      const { resetTime } = JSON.parse(blockInfo);
      return Date.now() < resetTime;
    } catch (error) {
      console.error('Error checking block status:', error);
      return false;
    }
  }

  private async blockUser(userId: string, durationMs: number): Promise<void> {
    try {
      const blockInfo = {
        blockedAt: Date.now(),
        resetTime: Date.now() + durationMs,
      };
      await AsyncStorage.setItem(`block_${userId}`, JSON.stringify(blockInfo));
    } catch (error) {
      console.error('Error blocking user:', error);
    }
  }

  private async getBlockInfo(userId: string): Promise<{ blockedAt: number; resetTime: number }> {
    try {
      const data = await AsyncStorage.getItem(`block_${userId}`);
      return data ? JSON.parse(data) : { blockedAt: 0, resetTime: 0 };
    } catch (error) {
      console.error('Error getting block info:', error);
      return { blockedAt: 0, resetTime: 0 };
    }
  }

  private async detectAbuse(
    userId: string,
    recentRequests: Array<{ timestamp: number; endpoint?: string }>,
    endpoint?: string
  ): Promise<boolean> {
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 1 minute ago
    const oneDayAgo = now - 86400000; // 1 day ago

    // Check for rapid requests (more than 50 in 1 minute)
    const rapidRequests = recentRequests.filter(req => req.timestamp > oneMinuteAgo);
    if (rapidRequests.length > this.ABUSE_THRESHOLDS.rapidRequests) {
      return true;
    }

    // Check for daily limit abuse
    const dailyRequests = recentRequests.filter(req => req.timestamp > oneDayAgo);
    if (dailyRequests.length > this.ABUSE_THRESHOLDS.dailyLimit) {
      return true;
    }

    // Check for suspicious endpoint patterns
    if (endpoint) {
      const sameEndpointRequests = recentRequests.filter(req => req.endpoint === endpoint);
      if (sameEndpointRequests.length > this.ABUSE_THRESHOLDS.suspiciousPattern) {
        return true;
      }
    }

    return false;
  }

  private async getAllUsers(): Promise<string[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const userKeys = keys.filter(key => key.startsWith('requests_'));
      return userKeys.map(key => key.replace('requests_', ''));
    } catch (error) {
      console.error('Error getting all users:', error);
      return [];
    }
  }
}

export default APIRateLimitService;
