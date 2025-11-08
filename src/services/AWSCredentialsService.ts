/**
 * AWSCredentialsService
 * 
 * Securely fetches OAuth credentials from AWS via API Key Name/Value pairs.
 * Credentials are stored in AWS and channeled securely to the self-custodian.
 */

import Constants from 'expo-constants';

interface CredentialResponse {
  success: boolean;
  value?: string;
  error?: string;
}

class AWSCredentialsService {
  private static instance: AWSCredentialsService;
  private cache: Map<string, { value: string; expiresAt: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

  private constructor() {}

  public static getInstance(): AWSCredentialsService {
    if (!AWSCredentialsService.instance) {
      AWSCredentialsService.instance = new AWSCredentialsService();
    }
    return AWSCredentialsService.instance;
  }

  /**
   * Get OAuth credential from AWS via API Key Name/Value
   * @param keyName - The API key name (e.g., "FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET")
   * @param forceRefresh - Force refresh from AWS (bypass cache)
   * @returns The credential value or null if not found
   */
  async getCredential(keyName: string, forceRefresh: boolean = false): Promise<string | null> {
    try {
      // Check cache first
      if (!forceRefresh) {
        const cached = this.cache.get(keyName);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.value;
        }
      }

      // Get AWS API endpoint from config
      const awsApiEndpoint = Constants.expoConfig?.extra?.AWS_CREDENTIALS_API_ENDPOINT;
      
      if (!awsApiEndpoint) {
        console.warn(`AWS Credentials API endpoint not configured. Falling back to Constants.expoConfig.extra for ${keyName}`);
        // Fallback to Constants.expoConfig?.extra if AWS endpoint not configured
        return Constants.expoConfig?.extra?.[keyName] || null;
      }

      // Fetch credential from AWS via API
      const response = await fetch(`${awsApiEndpoint}/credentials/${keyName}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Add authentication header if needed
          // 'Authorization': `Bearer ${authToken}`
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch credential ${keyName}: ${response.status} ${response.statusText}`);
      }

      const data: CredentialResponse = await response.json();

      if (!data.success || !data.value) {
        console.warn(`Credential ${keyName} not found in AWS`);
        return null;
      }

      // Cache the value
      this.cache.set(keyName, {
        value: data.value,
        expiresAt: Date.now() + this.CACHE_TTL
      });

      return data.value;
    } catch (error) {
      console.error(`Error fetching credential ${keyName} from AWS:`, error);
      
      // Fallback to Constants.expoConfig?.extra if AWS fetch fails
      return Constants.expoConfig?.extra?.[keyName] || null;
    }
  }

  /**
   * Get multiple credentials at once
   */
  async getCredentials(keyNames: string[]): Promise<Record<string, string | null>> {
    const results: Record<string, string | null> = {};
    
    await Promise.all(
      keyNames.map(async (keyName) => {
        results[keyName] = await this.getCredential(keyName);
      })
    );

    return results;
  }

  /**
   * Clear cache for a specific key or all keys
   */
  clearCache(keyName?: string): void {
    if (keyName) {
      this.cache.delete(keyName);
    } else {
      this.cache.clear();
    }
  }
}

export default AWSCredentialsService;

