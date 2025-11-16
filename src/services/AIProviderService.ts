/**
 * AI Provider Service
 * Manages AI model API keys - users input their own keys
 * No referrals, no OAuth - just key storage and management
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export type AIProvider = 
  // Major AI Platforms
  | 'openai' | 'anthropic' | 'gemini' | 'perplexity' | 'groq' | 'mistral' 
  | 'cohere' | 'together' | 'anyscale' | 'replicate' | 'huggingface'
  // GPU/Compute Providers
  | 'runpod' | 'coreweave' | 'lambda' | 'paperspace' | 'modal' | 'banana' 
  | 'baseten' | 'vast' | 'unity_cloud_compute'
  // Code AI
  | 'windsurf' | 'cursor' | 'codeium' | 'tabnine' | 'github_copilot'
  // Web/Browser AI
  | 'brave_leo' | 'bing_copilot' | 'you_com' | 'phind' | 'character_ai'
  // Vector Databases
  | 'pinecone' | 'weaviate' | 'qdrant' | 'milvus'
  // Cloud AI
  | 'aws_bedrock' | 'gcp_vertex' | 'azure_openai'
  // New AI Providers
  | 'qwen' | 'lama' | 'kimi'
  // Key-based Login Providers
  | 'iagon' | 'talos_ai' | 'filecoin'
  // Cloud AI Platforms
  | 'palantir';

export interface AIProviderConfig {
  providerId: AIProvider;
  name: string;
  category: 'llm' | 'code' | 'compute' | 'vector' | 'web' | 'cloud';
  description: string;
  website: string;
  requiresApiKey: boolean;
  apiKeyName?: string; // e.g., "API Key" or "Secret Key" or "Access Token"
  apiKeyPlaceholder?: string;
  helpUrl?: string; // Where to get the key
  enabled: boolean;
  apiKey?: string; // Encrypted
  addedAt?: Date;
  lastUsed?: Date;
}

export interface UserAIProviders {
  userId: string;
  providers: AIProviderConfig[];
  defaultProvider?: AIProvider;
}

class AIProviderService {
  private static instance: AIProviderService;
  private readonly STORAGE_KEY = 'ai_providers_v1';
  private readonly SECURE_STORE_PREFIX = 'ai_key_';

  private readonly AI_PROVIDERS: Omit<AIProviderConfig, 'enabled' | 'apiKey' | 'addedAt' | 'lastUsed'>[] = [
    // Major LLMs
    {
      providerId: 'openai',
      name: 'OpenAI',
      category: 'llm',
      description: 'GPT-4, GPT-3.5, DALL-E, Whisper',
      website: 'https://platform.openai.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'sk-...',
      helpUrl: 'https://platform.openai.com/api-keys',
    },
    {
      providerId: 'anthropic',
      name: 'Anthropic Claude',
      category: 'llm',
      description: 'Claude 3, Claude Instant',
      website: 'https://console.anthropic.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'sk-ant-...',
      helpUrl: 'https://console.anthropic.com/settings/keys',
    },
    {
      providerId: 'gemini',
      name: 'Google Gemini',
      category: 'llm',
      description: 'Gemini Pro, Gemini Flash, Bard',
      website: 'https://aistudio.google.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'AIza...',
      helpUrl: 'https://aistudio.google.com/app/apikey',
    },
    {
      providerId: 'perplexity',
      name: 'Perplexity AI',
      category: 'web',
      description: 'AI-powered search and research',
      website: 'https://www.perplexity.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://www.perplexity.ai/settings/api',
    },
    {
      providerId: 'groq',
      name: 'Groq',
      category: 'llm',
      description: 'Ultra-fast LLM inference',
      website: 'https://console.groq.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://console.groq.com/keys',
    },
    {
      providerId: 'mistral',
      name: 'Mistral AI',
      category: 'llm',
      description: 'Mistral Large, Mixtral',
      website: 'https://console.mistral.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://console.mistral.ai/api-keys',
    },
    {
      providerId: 'cohere',
      name: 'Cohere',
      category: 'llm',
      description: 'Command, Embed, Rerank models',
      website: 'https://dashboard.cohere.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://dashboard.cohere.com/api-keys',
    },
    {
      providerId: 'together',
      name: 'Together AI',
      category: 'llm',
      description: 'Open models inference platform',
      website: 'https://together.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://api.together.xyz/settings/api-keys',
    },
    {
      providerId: 'anyscale',
      name: 'Anyscale',
      category: 'compute',
      description: 'Ray, LLM inference',
      website: 'https://console.anyscale.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://console.anyscale.com/api-keys',
    },
    {
      providerId: 'replicate',
      name: 'Replicate',
      category: 'llm',
      description: 'Model hosting and inference',
      website: 'https://replicate.com',
      requiresApiKey: true,
      apiKeyName: 'API Token',
      helpUrl: 'https://replicate.com/account/api-tokens',
    },
    {
      providerId: 'huggingface',
      name: 'Hugging Face',
      category: 'llm',
      description: 'Inference API, Spaces',
      website: 'https://huggingface.co',
      requiresApiKey: true,
      apiKeyName: 'Access Token',
      helpUrl: 'https://huggingface.co/settings/tokens',
    },
    // GPU/Compute
    {
      providerId: 'runpod',
      name: 'RunPod',
      category: 'compute',
      description: 'GPU cloud for AI workloads',
      website: 'https://www.runpod.io',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://www.runpod.io/console/user/settings',
    },
    {
      providerId: 'coreweave',
      name: 'CoreWeave',
      category: 'compute',
      description: 'GPU cloud infrastructure',
      website: 'https://www.coreweave.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://cloud.coreweave.com/api-keys',
    },
    {
      providerId: 'lambda',
      name: 'Lambda Labs',
      category: 'compute',
      description: 'GPU cloud computing',
      website: 'https://lambdalabs.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://lambdalabs.com/service/api-keys',
    },
    {
      providerId: 'paperspace',
      name: 'Paperspace',
      category: 'compute',
      description: 'Gradient GPU cloud',
      website: 'https://www.paperspace.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://www.paperspace.com/account/api',
    },
    {
      providerId: 'modal',
      name: 'Modal',
      category: 'compute',
      description: 'Serverless GPU compute',
      website: 'https://modal.com',
      requiresApiKey: true,
      apiKeyName: 'API Token',
      helpUrl: 'https://modal.com/settings',
    },
    {
      providerId: 'banana',
      name: 'Banana.dev',
      category: 'compute',
      description: 'Serverless GPU inference',
      website: 'https://banana.dev',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://banana.dev/settings',
    },
    {
      providerId: 'baseten',
      name: 'Baseten',
      category: 'compute',
      description: 'Model deployment platform',
      website: 'https://www.baseten.co',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://app.baseten.co/settings/api-keys',
    },
    {
      providerId: 'vast',
      name: 'Vast.ai',
      category: 'compute',
      description: 'GPU rental marketplace',
      website: 'https://vast.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://vast.ai/console',
    },
    {
      providerId: 'unity_cloud_compute',
      name: 'Unity Cloud Compute',
      category: 'compute',
      description: 'Unity cloud computing infrastructure',
      website: 'https://cloud.unity.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://cloud.unity.com/settings/api-keys',
    },
    // Code AI
    {
      providerId: 'windsurf',
      name: 'Windsurf',
      category: 'code',
      description: 'AI code editor',
      website: 'https://windsurf.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://windsurf.ai/settings',
    },
    {
      providerId: 'cursor',
      name: 'Cursor',
      category: 'code',
      description: 'AI code editor (via Google OAuth)',
      website: 'https://cursor.sh',
      requiresApiKey: false, // Uses Google OAuth (Parent OAuth)
    },
    {
      providerId: 'codeium',
      name: 'Codeium',
      category: 'code',
      description: 'AI coding assistant',
      website: 'https://codeium.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://codeium.com/settings',
    },
    {
      providerId: 'tabnine',
      name: 'Tabnine',
      category: 'code',
      description: 'AI code completion',
      website: 'https://www.tabnine.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://www.tabnine.com/settings',
    },
    {
      providerId: 'github_copilot',
      name: 'GitHub Copilot',
      category: 'code',
      description: 'AI pair programmer',
      website: 'https://github.com/features/copilot',
      requiresApiKey: true,
      apiKeyName: 'Copilot Token',
      apiKeyPlaceholder: 'ghp_...',
      helpUrl: 'https://github.com/settings/tokens?type=beta',
    },
    // Web/Browser AI
    {
      providerId: 'brave_leo',
      name: 'Brave Leo',
      category: 'web',
      description: 'AI assistant in Brave browser',
      website: 'https://brave.com/leo',
      requiresApiKey: false, // Built into browser
    },
    {
      providerId: 'bing_copilot',
      name: 'Bing Copilot',
      category: 'web',
      description: 'AI search (via Microsoft OAuth)',
      website: 'https://copilot.microsoft.com',
      requiresApiKey: false, // Uses Microsoft OAuth
    },
    {
      providerId: 'you_com',
      name: 'You.com',
      category: 'web',
      description: 'AI-powered search',
      website: 'https://you.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://api.you.com',
    },
    {
      providerId: 'phind',
      name: 'Phind',
      category: 'web',
      description: 'AI search engine',
      website: 'https://phind.com',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://phind.com/api',
    },
    {
      providerId: 'character_ai',
      name: 'Character.AI',
      category: 'web',
      description: 'Character conversations',
      website: 'https://character.ai',
      requiresApiKey: true,
      apiKeyName: 'Access Token',
      helpUrl: 'https://character.ai/api',
    },
    // Vector Databases
    {
      providerId: 'pinecone',
      name: 'Pinecone',
      category: 'vector',
      description: 'Vector database for AI',
      website: 'https://www.pinecone.io',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://app.pinecone.io',
    },
    {
      providerId: 'weaviate',
      name: 'Weaviate',
      category: 'vector',
      description: 'Vector database',
      website: 'https://weaviate.io',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://console.weaviate.io',
    },
    {
      providerId: 'qdrant',
      name: 'Qdrant',
      category: 'vector',
      description: 'Vector similarity search',
      website: 'https://qdrant.tech',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://cloud.qdrant.io',
    },
    {
      providerId: 'milvus',
      name: 'Milvus',
      category: 'vector',
      description: 'Vector database',
      website: 'https://milvus.io',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      helpUrl: 'https://zilliz.com/cloud',
    },
    // Cloud AI
    {
      providerId: 'aws_bedrock',
      name: 'AWS Bedrock',
      category: 'cloud',
      description: 'AWS AI models (Claude, Llama, Titan)',
      website: 'https://aws.amazon.com/bedrock',
      requiresApiKey: true,
      apiKeyName: 'AWS Access Key',
      apiKeyPlaceholder: 'AKIA...',
      helpUrl: 'https://console.aws.amazon.com/iam/home#/security_credentials',
    },
    {
      providerId: 'gcp_vertex',
      name: 'Google Vertex AI',
      category: 'cloud',
      description: 'GCP AI (via Google OAuth)',
      website: 'https://cloud.google.com/vertex-ai',
      requiresApiKey: false, // Uses Google OAuth
    },
    {
      providerId: 'azure_openai',
      name: 'Azure OpenAI',
      category: 'cloud',
      description: 'Azure AI (via Microsoft OAuth)',
      website: 'https://azure.microsoft.com/products/ai-services/openai-service',
      requiresApiKey: false, // Uses Microsoft OAuth
    },
    // New AI Providers
    {
      providerId: 'qwen',
      name: 'QWEN',
      category: 'llm',
      description: 'QWEN AI models',
      website: 'https://qwenlm.github.io',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'qwen-...',
      helpUrl: 'https://qwenlm.github.io/docs/api',
    },
    {
      providerId: 'lama',
      name: 'LAMA',
      category: 'llm',
      description: 'LAMA AI models',
      website: 'https://lama.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'lama-...',
      helpUrl: 'https://lama.ai/docs/api',
    },
    {
      providerId: 'kimi',
      name: 'KIMI',
      category: 'llm',
      description: 'KIMI AI models',
      website: 'https://kimi.moonshot.cn',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'kimi-...',
      helpUrl: 'https://platform.moonshot.cn/console/api-keys',
    },
    // Key-based Login Providers
    {
      providerId: 'iagon',
      name: 'Iagon',
      category: 'compute',
      description: 'Decentralized cloud storage and compute (Key-based login)',
      website: 'https://iagon.com',
      requiresApiKey: true,
      apiKeyName: 'Node API Key',
      apiKeyPlaceholder: 'Enter Iagon node key...',
      helpUrl: 'https://iagon.com/docs/api',
    },
    {
      providerId: 'talos_ai',
      name: 'Talos AI',
      category: 'llm',
      description: 'AI platform (Key-based login)',
      website: 'https://talos.ai',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'Enter Talos AI key...',
      helpUrl: 'https://talos.ai/docs/api',
    },
    {
      providerId: 'filecoin',
      name: 'Filecoin',
      category: 'compute',
      description: 'Decentralized storage network (Key-based login)',
      website: 'https://filecoin.io',
      requiresApiKey: true,
      apiKeyName: 'Node Key',
      apiKeyPlaceholder: 'Enter Filecoin node key...',
      helpUrl: 'https://filecoin.io/docs',
    },
    {
      providerId: 'palantir',
      name: 'Palantir Foundry',
      category: 'cloud',
      description: 'Data pipelines, analytics, and model training platform',
      website: 'https://www.palantir.com/foundry',
      requiresApiKey: true,
      apiKeyName: 'API Key',
      apiKeyPlaceholder: 'Enter Palantir Foundry API key...',
      helpUrl: 'https://www.palantir.com/docs/foundry/api',
    },
  ];

  private constructor() {}

  public static getInstance(): AIProviderService {
    if (!AIProviderService.instance) {
      AIProviderService.instance = new AIProviderService();
    }
    return AIProviderService.instance;
  }

  /**
   * Get all available AI providers
   */
  public getAvailableProviders(): Omit<AIProviderConfig, 'enabled' | 'apiKey' | 'addedAt' | 'lastUsed'>[] {
    return this.AI_PROVIDERS;
  }

  /**
   * Get user's AI providers
   */
  public async getUserProviders(userId: string): Promise<AIProviderConfig[]> {
    try {
      const raw = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!raw) return [];

      const data: UserAIProviders = JSON.parse(raw);
      
      // Decrypt API keys and return
      const providers = await Promise.all(
        data.providers.map(async (provider) => {
          if (provider.apiKey) {
            try {
              const decrypted = await SecureStore.getItemAsync(
                `${this.SECURE_STORE_PREFIX}${userId}_${provider.providerId}`
              );
              return {
                ...provider,
                apiKey: decrypted || undefined,
                addedAt: provider.addedAt ? new Date(provider.addedAt) : undefined,
                lastUsed: provider.lastUsed ? new Date(provider.lastUsed) : undefined,
              };
            } catch {
              return { ...provider, apiKey: undefined };
            }
          }
          return {
            ...provider,
            addedAt: provider.addedAt ? new Date(provider.addedAt) : undefined,
            lastUsed: provider.lastUsed ? new Date(provider.lastUsed) : undefined,
          };
        })
      );

      return providers;
    } catch (error) {
      console.error('Error getting user AI providers:', error);
      return [];
    }
  }

  /**
   * Add or update AI provider with API key
   */
  public async addProvider(
    userId: string,
    providerId: AIProvider,
    apiKey: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const providerTemplate = this.AI_PROVIDERS.find(p => p.providerId === providerId);
      if (!providerTemplate) {
        return { success: false, error: 'Provider not found' };
      }

      if (providerTemplate.requiresApiKey && !apiKey) {
        return { success: false, error: 'API key required' };
      }

      // Get existing providers
      const existing = await this.getUserProviders(userId);
      
      // Check if provider already exists
      const existingIndex = existing.findIndex(p => p.providerId === providerId);
      
      const providerConfig: AIProviderConfig = {
        ...providerTemplate,
        enabled: true,
        apiKey: apiKey || undefined,
        addedAt: new Date(),
      };

      // Encrypt and store API key securely
      if (apiKey && providerTemplate.requiresApiKey) {
        await SecureStore.setItemAsync(
          `${this.SECURE_STORE_PREFIX}${userId}_${providerId}`,
          apiKey
        );
      }

      // Update or add provider
      if (existingIndex >= 0) {
        existing[existingIndex] = providerConfig;
      } else {
        existing.push(providerConfig);
      }

      // Save to storage (without encrypted key)
      const toSave: UserAIProviders = {
        userId,
        providers: existing.map(p => ({
          ...p,
          apiKey: undefined, // Don't store in AsyncStorage
        })),
      };

      await AsyncStorage.setItem(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(toSave)
      );

      return { success: true };
    } catch (error) {
      console.error('Error adding AI provider:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add provider',
      };
    }
  }

  /**
   * Remove AI provider
   */
  public async removeProvider(
    userId: string,
    providerId: AIProvider
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const existing = await this.getUserProviders(userId);
      const filtered = existing.filter(p => p.providerId !== providerId);
      
      // Remove from secure storage
      await SecureStore.deleteItemAsync(
        `${this.SECURE_STORE_PREFIX}${userId}_${providerId}`
      );

      // Save updated list
      const toSave: UserAIProviders = {
        userId,
        providers: filtered.map(p => ({
          ...p,
          apiKey: undefined,
        })),
      };

      await AsyncStorage.setItem(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(toSave)
      );

      return { success: true };
    } catch (error) {
      console.error('Error removing AI provider:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove provider',
      };
    }
  }

  /**
   * Get API key for provider (decrypted)
   */
  public async getApiKey(
    userId: string,
    providerId: AIProvider
  ): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(
        `${this.SECURE_STORE_PREFIX}${userId}_${providerId}`
      );
    } catch {
      return null;
    }
  }

  /**
   * Get enabled providers for user
   */
  public async getEnabledProviders(userId: string): Promise<AIProviderConfig[]> {
    const providers = await this.getUserProviders(userId);
    return providers.filter(p => p.enabled);
  }

  /**
   * Set default provider
   */
  public async setDefaultProvider(
    userId: string,
    providerId: AIProvider
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const raw = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!raw) {
        return { success: false, error: 'No providers found' };
      }

      const data: UserAIProviders = JSON.parse(raw);
      data.defaultProvider = providerId;

      await AsyncStorage.setItem(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(data)
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set default',
      };
    }
  }
}

export default AIProviderService.getInstance();

