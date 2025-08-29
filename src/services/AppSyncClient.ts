import { GraphQLClient } from 'graphql-request';

export interface AppSyncConfig {
  endpoint: string;
  apiKey?: string;
}

class AppSyncClient {
  private static instance: AppSyncClient;
  private client: GraphQLClient | null = null;
  private config: AppSyncConfig | null = null;

  public static getInstance(): AppSyncClient {
    if (!AppSyncClient.instance) {
      AppSyncClient.instance = new AppSyncClient();
    }
    return AppSyncClient.instance;
  }

  public configure(config: AppSyncConfig): void {
    this.config = config;
    
    if (config.apiKey) {
      // Use API Key authentication (temporary)
      this.client = new GraphQLClient(config.endpoint, {
        headers: {
          'x-api-key': config.apiKey,
        },
      });
    } else {
      // Use Lambda authorizer (wallet authentication)
      this.client = new GraphQLClient(config.endpoint);
    }
    
    console.log('🔧 AppSync client configured:', {
      endpoint: config.endpoint,
      authType: config.apiKey ? 'API Key' : 'Lambda Authorizer'
    });
  }

  public async request<T = any>(
    query: string,
    variables?: any,
    walletToken?: string
  ): Promise<T> {
    if (!this.client) {
      throw new Error('AppSync client not configured');
    }

    const headers: Record<string, string> = {};
    
    if (walletToken) {
      // Add wallet authentication token
      headers['authorization'] = `Bearer ${walletToken}`;
    }

    try {
      const response = await this.client.request<T>(query, variables, headers);
      return response;
    } catch (error) {
      console.error('AppSync request failed:', error);
      throw error;
    }
  }

  public getClient(): GraphQLClient | null {
    return this.client;
  }

  public isConfigured(): boolean {
    return this.client !== null;
  }
}

export default AppSyncClient;
