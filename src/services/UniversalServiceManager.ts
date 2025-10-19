/**
 * Universal Service Manager
 * Manages all platform services with CALLERS credit integration
 */

import CALLERSCreditService from './CALLERSCreditService';

export interface ServiceRequest {
  userId: string;
  service: 'oauth' | 'api' | 'claude' | 'bots';
  action: string;
  parameters: any;
  calls?: number;
}

export interface ServiceResponse {
  success: boolean;
  data?: any;
  error?: string;
  creditsUsed: number;
  freeTierUsed: boolean;
}

class UniversalServiceManager {
  private static instance: UniversalServiceManager;
  private creditService: CALLERSCreditService;

  private constructor() {
    this.creditService = CALLERSCreditService.getInstance();
  }

  public static getInstance(): UniversalServiceManager {
    if (!UniversalServiceManager.instance) {
      UniversalServiceManager.instance = new UniversalServiceManager();
    }
    return UniversalServiceManager.instance;
  }

  /**
   * Make a service request with automatic credit handling
   */
  public async makeRequest(request: ServiceRequest): Promise<ServiceResponse> {
    try {
      // Check if request is allowed (free tier or credits)
      const canMake = await this.creditService.canMakeRequest(request.userId, request.service);
      
      if (!canMake.allowed) {
        return {
          success: false,
          error: canMake.reason || 'Request not allowed',
          creditsUsed: 0,
          freeTierUsed: false
        };
      }

      // Use credits if needed
      const creditResult = await this.creditService.useCredits(
        request.userId,
        request.service,
        request.calls || 1
      );

      if (!creditResult.success) {
        return {
          success: false,
          error: creditResult.error || 'Failed to use credits',
          creditsUsed: 0,
          freeTierUsed: false
        };
      }

      // Execute the actual service request
      const serviceResult = await this.executeServiceRequest(request);

      return {
        success: serviceResult.success,
        data: serviceResult.data,
        error: serviceResult.error,
        creditsUsed: creditResult.creditsUsed,
        freeTierUsed: creditResult.creditsUsed === 0
      };

    } catch (error) {
      console.error('Service request error:', error);
      return {
        success: false,
        error: 'Internal service error',
        creditsUsed: 0,
        freeTierUsed: false
      };
    }
  }

  /**
   * Execute OAuth request
   */
  public async makeOAuthRequest(
    userId: string,
    platform: string,
    action: 'connect' | 'disconnect' | 'refresh' | 'getUserData',
    parameters: any = {}
  ): Promise<ServiceResponse> {
    return this.makeRequest({
      userId,
      service: 'oauth',
      action,
      parameters: { platform, ...parameters },
      calls: 1
    });
  }

  /**
   * Execute API request
   */
  public async makeAPIRequest(
    userId: string,
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    data?: any
  ): Promise<ServiceResponse> {
    return this.makeRequest({
      userId,
      service: 'api',
      action: 'api_call',
      parameters: { endpoint, method, data },
      calls: 1
    });
  }

  /**
   * Execute Claude AI request
   */
  public async makeClaudeRequest(
    userId: string,
    prompt: string,
    options?: {
      model?: string;
      maxTokens?: number;
      temperature?: number;
    }
  ): Promise<ServiceResponse> {
    return this.makeRequest({
      userId,
      service: 'claude',
      action: 'generate',
      parameters: { prompt, ...options },
      calls: 1
    });
  }

  /**
   * Execute Bot request
   */
  public async makeBotRequest(
    userId: string,
    botPlatform: string,
    action: 'send_message' | 'create_post' | 'update_status' | 'get_data',
    parameters: any = {}
  ): Promise<ServiceResponse> {
    return this.makeRequest({
      userId,
      service: 'bots',
      action,
      parameters: { botPlatform, ...parameters },
      calls: 1
    });
  }

  /**
   * Execute the actual service request (mock implementation)
   */
  private async executeServiceRequest(request: ServiceRequest): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    // Mock implementation - replace with actual service calls
    return new Promise((resolve) => {
      setTimeout(() => {
        switch (request.service) {
          case 'oauth':
            resolve(this.handleOAuthRequest(request));
            break;
          case 'api':
            resolve(this.handleAPIRequest(request));
            break;
          case 'claude':
            resolve(this.handleClaudeRequest(request));
            break;
          case 'bots':
            resolve(this.handleBotRequest(request));
            break;
          default:
            resolve({
              success: false,
              error: 'Unknown service'
            });
        }
      }, 100); // Simulate network delay
    });
  }

  private handleOAuthRequest(request: ServiceRequest): { success: boolean; data?: any; error?: string } {
    const { platform, action } = request.parameters;
    
    switch (action) {
      case 'connect':
        return {
          success: true,
          data: {
            platform,
            connected: true,
            accessToken: `mock_token_${Date.now()}`,
            expiresAt: new Date(Date.now() + 3600000) // 1 hour
          }
        };
      case 'getUserData':
        return {
          success: true,
          data: {
            platform,
            userId: `user_${platform}_${Date.now()}`,
            username: `user_${platform}`,
            email: `user@${platform}.com`,
            avatar: `https://api.${platform}.com/avatar/user`
          }
        };
      default:
        return {
          success: true,
          data: { platform, action, status: 'completed' }
        };
    }
  }

  private handleAPIRequest(request: ServiceRequest): { success: boolean; data?: any; error?: string } {
    const { endpoint, method, data } = request.parameters;
    
    return {
      success: true,
      data: {
        endpoint,
        method,
        response: {
          status: 200,
          data: data || { message: 'API request successful' }
        }
      }
    };
  }

  private handleClaudeRequest(request: ServiceRequest): { success: boolean; data?: any; error?: string } {
    const { prompt, model = 'claude-3-sonnet', maxTokens = 1000 } = request.parameters;
    
    return {
      success: true,
      data: {
        model,
        response: `Mock Claude response to: "${prompt.substring(0, 50)}..."`,
        tokensUsed: Math.min(prompt.length / 4, maxTokens),
        finishReason: 'stop'
      }
    };
  }

  private handleBotRequest(request: ServiceRequest): { success: boolean; data?: any; error?: string } {
    const { botPlatform, action, ...params } = request.parameters;
    
    return {
      success: true,
      data: {
        platform: botPlatform,
        action,
        result: {
          messageId: `msg_${Date.now()}`,
          status: 'sent',
          timestamp: new Date()
        }
      }
    };
  }

  /**
   * Get service usage statistics
   */
  public async getServiceUsageStats(userId: string): Promise<{
    totalRequests: number;
    requestsByService: { [service: string]: number };
    creditsUsed: number;
    freeTierUsage: { [service: string]: number };
  }> {
    const stats = await this.creditService.getUsageStats(userId);
    
    return {
      totalRequests: Object.values(stats.creditsByService).reduce((sum, amount) => sum + Number(amount), 0),
      requestsByService: stats.creditsByService,
      creditsUsed: stats.totalCreditsUsed,
      freeTierUsage: stats.freeTierUsage
    };
  }

  /**
   * Get free tier limits for a service
   */
  public getFreeTierLimits(service: 'oauth' | 'api' | 'claude' | 'bots'): {
    limit: number;
    window: number;
    description: string;
  } {
    const limits = {
      oauth: { limit: 50, window: 1000, description: '50 requests per second' },
      api: { limit: 10, window: 1000, description: '10 requests per second' },
      claude: { limit: 2, window: 24 * 60 * 60 * 1000, description: '2 requests per day' },
      bots: { limit: 10, window: 24 * 60 * 60 * 1000, description: '10 requests per day' }
    };
    
    return limits[service];
  }

  /**
   * Check if user can make a specific request
   */
  public async canMakeRequest(
    userId: string,
    service: 'oauth' | 'api' | 'claude' | 'bots'
  ): Promise<{
    allowed: boolean;
    reason?: string;
    creditsRequired?: number;
    freeTierRemaining?: number;
  }> {
    return this.creditService.canMakeRequest(userId, service);
  }
}

export default UniversalServiceManager;
