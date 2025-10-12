import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface ClaudeResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  model: string;
  timestamp: string;
}

export interface ClaudeRequest {
  message: string;
  context?: string;
  userId: string;
  serverId?: string;
  commandType?: 'discord' | 'slack' | 'whatsapp';
}

export interface AIContext {
  userHistory: string[];
  serverSettings: any;
  availableCommands: string[];
  userPermissions: string[];
}

class ClaudeAIService {
  private static instance: ClaudeAIService;
  private readonly apiKey: string;
  private readonly baseUrl: string = 'https://api.anthropic.com/v1/messages';
  private cache: Map<string, ClaudeResponse> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
  private readonly MAX_CACHE_SIZE = 100;

  private constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Claude API key not found. AI features will be disabled.');
    }
  }

  public static getInstance(): ClaudeAIService {
    if (!ClaudeAIService.instance) {
      ClaudeAIService.instance = new ClaudeAIService();
    }
    return ClaudeAIService.instance;
  }

  /**
   * Process natural language query and return appropriate response
   */
  public async processQuery(request: ClaudeRequest): Promise<ClaudeResponse | null> {
    if (!this.apiKey) {
      return this.getFallbackResponse(request.message);
    }

    const cacheKey = this.generateCacheKey(request);
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const context = await this.buildContext(request);
      const response = await this.callClaudeAPI(request.message, context);
      
      // Cache the response
      this.cache.set(cacheKey, response);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);
      
      // Clean up cache if it gets too large
      this.cleanupCache();

      return response;
    } catch (error) {
      console.error('Error processing Claude query:', error);
      return this.getFallbackResponse(request.message);
    }
  }

  /**
   * Call Claude API with the message and context
   */
  private async callClaudeAPI(message: string, context: AIContext): Promise<ClaudeResponse> {
    const systemPrompt = this.buildSystemPrompt(context);
    
    const requestBody = {
      model: 'claude-3-sonnet-20240229',
      max_tokens: 1000,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: message
        }
      ]
    };

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    return {
      content: data.content[0].text,
      usage: {
        inputTokens: data.usage.input_tokens,
        outputTokens: data.usage.output_tokens,
        totalTokens: data.usage.input_tokens + data.usage.output_tokens
      },
      model: data.model,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Build system prompt based on context
   */
  private buildSystemPrompt(context: AIContext): string {
    return `You are Cardano Online Bot, a helpful assistant for the Cardano blockchain ecosystem.

Your capabilities include:
- Providing Cardano price information
- Portfolio analysis and tracking
- Staking pool information
- Epoch and blockchain data
- DeFi protocol information
- NFT collection data
- Community features and statistics

Available commands: ${context.availableCommands.join(', ')}

User permissions: ${context.userPermissions.join(', ')}

Guidelines:
- Be helpful, accurate, and concise
- Use emojis appropriately for Discord/Slack/WhatsApp
- Provide actionable information
- If you don't know something, say so
- Always be respectful and professional
- Use markdown formatting when appropriate
- Keep responses under 500 words for chat platforms

Current context:
- Server settings: ${JSON.stringify(context.serverSettings)}
- Recent user history: ${context.userHistory.slice(-3).join('; ')}

Respond naturally to user queries while staying within your capabilities.`;
  }

  /**
   * Build context for the AI request
   */
  private async buildContext(request: ClaudeRequest): Promise<AIContext> {
    try {
      // Get user history
      const userHistory = await this.getUserHistory(request.userId);
      
      // Get server settings
      const serverSettings = request.serverId ? await this.getServerSettings(request.serverId) : {};
      
      // Get available commands
      const availableCommands = this.getAvailableCommands(request.commandType);
      
      // Get user permissions
      const userPermissions = await this.getUserPermissions(request.userId, request.serverId);

      return {
        userHistory,
        serverSettings,
        availableCommands,
        userPermissions
      };
    } catch (error) {
      console.error('Error building context:', error);
      return {
        userHistory: [],
        serverSettings: {},
        availableCommands: this.getAvailableCommands(request.commandType),
        userPermissions: ['basic']
      };
    }
  }

  /**
   * Get user's recent message history
   */
  private async getUserHistory(userId: string): Promise<string[]> {
    try {
      const { data: messages } = await client.models.AIMessageHistory.list({
        filter: { userId: { eq: userId } },
        limit: 10,
        sortDirection: 'DESC'
      });

      return messages?.map(m => m.message).slice(0, 5) || [];
    } catch (error) {
      console.error('Error getting user history:', error);
      return [];
    }
  }

  /**
   * Get server settings
   */
  private async getServerSettings(serverId: string): Promise<any> {
    try {
      const { data: settings } = await client.models.BotServerSettings.list({
        filter: { serverId: { eq: serverId } }
      });

      return settings?.[0] || {};
    } catch (error) {
      console.error('Error getting server settings:', error);
      return {};
    }
  }

  /**
   * Get available commands based on platform
   */
  private getAvailableCommands(platform?: string): string[] {
    const baseCommands = [
      '/help', '/ping', '/price', '/portfolio', '/staking', '/epoch',
      '/leaderboard', '/stats', '/invite', '/support'
    ];

    switch (platform) {
      case 'discord':
        return [...baseCommands, '/slash', '/embed', '/reaction'];
      case 'slack':
        return [...baseCommands, '/workflow', '/channel'];
      case 'whatsapp':
        return [...baseCommands, '/media', '/location'];
      default:
        return baseCommands;
    }
  }

  /**
   * Get user permissions
   */
  private async getUserPermissions(userId: string, serverId?: string): Promise<string[]> {
    try {
      const permissions = ['basic'];
      
      if (serverId) {
        const { data: userRoles } = await client.models.BotUserRole.list({
          filter: { 
            userId: { eq: userId },
            serverId: { eq: serverId }
          }
        });

        if (userRoles && userRoles.length > 0) {
          permissions.push(...userRoles.map(r => r.role));
        }
      }

      return permissions;
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return ['basic'];
    }
  }

  /**
   * Get fallback response when AI is unavailable
   */
  private getFallbackResponse(message: string): ClaudeResponse {
    const fallbackResponses = [
      "I'm currently unable to process that request. Please try a specific command like `/help` or `/price ada`.",
      "Sorry, I'm having trouble understanding that. You can use `/help` to see available commands.",
      "I'm not sure how to help with that. Try `/price` for token prices or `/portfolio` for wallet info.",
      "That's beyond my current capabilities. Use `/help` to see what I can do for you."
    ];

    const randomResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];

    return {
      content: randomResponse,
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0
      },
      model: 'fallback',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: ClaudeRequest): string {
    return `${request.userId}_${request.message.slice(0, 50)}_${request.commandType || 'default'}`;
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }

  /**
   * Clean up cache if it gets too large
   */
  private cleanupCache(): void {
    if (this.cache.size > this.MAX_CACHE_SIZE) {
      const entries = Array.from(this.cache.entries());
      const toDelete = entries.slice(0, this.MAX_CACHE_SIZE / 2);
      
      toDelete.forEach(([key]) => {
        this.cache.delete(key);
        this.cacheExpiry.delete(key);
      });
    }
  }

  /**
   * Save message to history
   */
  public async saveMessageHistory(userId: string, message: string, response: string): Promise<void> {
    try {
      await client.models.AIMessageHistory.create({
        userId,
        message,
        response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving message history:', error);
    }
  }

  /**
   * Get AI usage statistics
   */
  public async getUsageStats(): Promise<{
    totalQueries: number;
    totalTokens: number;
    averageTokensPerQuery: number;
    cacheHitRate: number;
  }> {
    try {
      const { data: messages } = await client.models.AIMessageHistory.list();
      
      if (!messages) {
        return {
          totalQueries: 0,
          totalTokens: 0,
          averageTokensPerQuery: 0,
          cacheHitRate: 0
        };
      }

      const totalQueries = messages.length;
      const totalTokens = messages.reduce((sum, m) => sum + (m.tokenCount || 0), 0);
      const averageTokensPerQuery = totalQueries > 0 ? totalTokens / totalQueries : 0;
      
      // Calculate cache hit rate (simplified)
      const cacheHitRate = this.cache.size / Math.max(totalQueries, 1);

      return {
        totalQueries,
        totalTokens,
        averageTokensPerQuery,
        cacheHitRate
      };
    } catch (error) {
      console.error('Error getting usage stats:', error);
      return {
        totalQueries: 0,
        totalTokens: 0,
        averageTokensPerQuery: 0,
        cacheHitRate: 0
      };
    }
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }
}

export default ClaudeAIService;
