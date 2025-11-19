/**
 * Free AI Service
 * Manages multiple free AI models for non-logged-in and logged-in users
 * Claude is default, users can switch to Gemini (great for images/video) or other free models
 * Once OAuth is connected, those models are added to the stack
 */

import ClaudeAIService, { ClaudeRequest, ClaudeResponse } from './ClaudeAIService';
import GeminiFlashService, { GeminiFlashRequest, GeminiFlashResponse } from './GeminiFlashService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type FreeAIModel = 'claude' | 'gemini';

export interface FreeAIModelConfig {
  id: FreeAIModel;
  name: string;
  description: string;
  bestFor: string[];
  isAvailable: () => boolean;
  isDefault: boolean;
}

export interface FreeAIResponse {
  success: boolean;
  content: string;
  model: FreeAIModel;
  error?: string;
}

class FreeAIService {
  private static instance: FreeAIService;
  private readonly STORAGE_KEY = 'free_ai_model_preference';
  private claudeService: ClaudeAIService;
  private geminiService: GeminiFlashService;

  // Available free models
  private readonly FREE_MODELS: FreeAIModelConfig[] = [
    {
      id: 'claude',
      name: 'Claude',
      description: 'Default free AI - Great for text, analysis, and reasoning',
      bestFor: ['text', 'analysis', 'reasoning', 'search queries', 'insights'],
      isAvailable: () => this.claudeService && true, // Claude is always available (has fallback)
      isDefault: true,
    },
    {
      id: 'gemini',
      name: 'Gemini Flash',
      description: 'Free AI - Excellent for images, video, and multimodal tasks',
      bestFor: ['images', 'video', 'multimodal', 'visual content'],
      isAvailable: () => this.geminiService?.isAvailable() || false,
      isDefault: false,
    },
  ];

  private constructor() {
    this.claudeService = ClaudeAIService.getInstance();
    this.geminiService = GeminiFlashService.getInstance();
  }

  public static getInstance(): FreeAIService {
    if (!FreeAIService.instance) {
      FreeAIService.instance = new FreeAIService();
    }
    return FreeAIService.instance;
  }

  /**
   * Get all available free models
   */
  public getAvailableFreeModels(): FreeAIModelConfig[] {
    return this.FREE_MODELS.filter(model => model.isAvailable());
  }

  /**
   * Get user's preferred model (defaults to Claude)
   */
  public async getUserPreferredModel(userId?: string): Promise<FreeAIModel> {
    try {
      if (userId && !userId.startsWith('guest')) {
        // Logged-in user - check their preference
        const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
        if (stored) {
          const model = stored as FreeAIModel;
          // Verify model is still available
          const available = this.getAvailableFreeModels().find(m => m.id === model);
          if (available) {
            return model;
          }
        }
      } else {
        // Guest user - check general preference
        const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
        if (stored) {
          const model = stored as FreeAIModel;
          const available = this.getAvailableFreeModels().find(m => m.id === model);
          if (available) {
            return model;
          }
        }
      }
    } catch (error) {
      console.error('Error getting user preferred model:', error);
    }

    // Default to Claude
    return 'claude';
  }

  /**
   * Set user's preferred model
   */
  public async setUserPreferredModel(userId: string | undefined, model: FreeAIModel): Promise<void> {
    try {
      if (userId && !userId.startsWith('guest')) {
        await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, model);
      } else {
        await AsyncStorage.setItem(this.STORAGE_KEY, model);
      }
    } catch (error) {
      console.error('Error setting user preferred model:', error);
    }
  }

  /**
   * Generate response using user's preferred model or specified model
   */
  public async generateResponse(
    prompt: string,
    userId?: string,
    options?: {
      model?: FreeAIModel;
      context?: string;
      serverId?: string;
      imageUri?: string; // For Gemini image support
    }
  ): Promise<FreeAIResponse> {
    // Determine which model to use
    let model: FreeAIModel = options?.model || await this.getUserPreferredModel(userId);

    // If image provided and Gemini available, prefer Gemini
    if (options?.imageUri && this.geminiService.isAvailable()) {
      model = 'gemini';
    }

    try {
      if (model === 'gemini' && this.geminiService.isAvailable()) {
        const geminiRequest: GeminiFlashRequest = {
          message: prompt,
          imageUri: options?.imageUri,
          context: options?.context,
          type: 'reveal',
        };

        const response = await this.geminiService.generateResponse(geminiRequest);
        
        if (response.success) {
          return {
            success: true,
            content: response.content,
            model: 'gemini',
          };
        } else {
          // Fallback to Claude if Gemini fails
          return await this.generateWithClaude(prompt, userId, options);
        }
      } else {
        // Use Claude (default)
        return await this.generateWithClaude(prompt, userId, options);
      }
    } catch (error) {
      console.error('Error generating AI response:', error);
      return {
        success: false,
        content: '',
        model: 'claude',
        error: error instanceof Error ? error.message : 'AI generation failed',
      };
    }
  }

  /**
   * Generate response with Claude
   */
  private async generateWithClaude(
    prompt: string,
    userId?: string,
    options?: {
      context?: string;
      serverId?: string;
    }
  ): Promise<FreeAIResponse> {
    const claudeRequest: ClaudeRequest = {
      message: prompt,
      context: options?.context,
      userId: userId || 'guest',
      serverId: options?.serverId,
    };

    const response = await this.claudeService.processQuery(claudeRequest);

    if (response) {
      return {
        success: true,
        content: response.content,
        model: 'claude',
      };
    }

    return {
      success: false,
      content: '',
      model: 'claude',
      error: 'Claude API unavailable',
    };
  }

  /**
   * Get OAuth-unlocked models (when user connects OAuth providers)
   * These get added to the available models stack
   */
  public async getOAuthUnlockedModels(userId: string): Promise<FreeAIModelConfig[]> {
    const oauthModels: FreeAIModelConfig[] = [];

    try {
      // Check OAuth connections
      const OAuthService = (await import('./OAuthService')).default;
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(userId);

      // Add models based on OAuth connections
      // For example, Google OAuth might unlock additional Gemini features
      if (connectedProviders.includes('google')) {
        // Google OAuth might provide enhanced Gemini access
        oauthModels.push({
          id: 'gemini',
          name: 'Gemini (Enhanced)',
          description: 'Enhanced Gemini with Google OAuth - Better rate limits and features',
          bestFor: ['images', 'video', 'multimodal', 'google-integrated'],
          isAvailable: () => this.geminiService?.isAvailable() || false,
          isDefault: false,
        });
      }

      // Add more OAuth-unlocked models as needed
    } catch (error) {
      console.error('Error getting OAuth unlocked models:', error);
    }

    return oauthModels;
  }

  /**
   * Get all available models for a user (free + OAuth-unlocked)
   */
  public async getAllAvailableModels(userId?: string): Promise<FreeAIModelConfig[]> {
    const freeModels = this.getAvailableFreeModels();
    
    if (userId && !userId.startsWith('guest')) {
      const oauthModels = await this.getOAuthUnlockedModels(userId);
      // Merge and deduplicate
      const allModels = [...freeModels];
      for (const oauthModel of oauthModels) {
        if (!allModels.find(m => m.id === oauthModel.id)) {
          allModels.push(oauthModel);
        }
      }
      return allModels;
    }

    return freeModels;
  }
}

export default FreeAIService;

