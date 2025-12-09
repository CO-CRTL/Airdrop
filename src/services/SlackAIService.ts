/**
 * Slack AI Service
 * 
 * Slack is recommended through adding the AI model chosen by the end user
 * but we use the API to unlock their features
 */

export interface SlackAIModel {
  modelId: string;
  modelName: string;
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  apiKey?: string;
  features: SlackFeature[];
  isUnlocked: boolean;
}

export interface SlackFeature {
  featureId: string;
  featureName: string;
  description: string;
  requiresAPI: boolean;
  apiEndpoint?: string;
  isUnlocked: boolean;
}

class SlackAIService {
  private static instance: SlackAIService;
  private userModels: Map<string, SlackAIModel[]> = new Map(); // userId -> models
  private unlockedFeatures: Map<string, Set<string>> = new Map(); // userId -> featureIds

  private constructor() {}

  public static getInstance(): SlackAIService {
    if (!SlackAIService.instance) {
      SlackAIService.instance = new SlackAIService();
    }
    return SlackAIService.instance;
  }

  /**
   * Add AI model chosen by end user for Slack integration
   */
  async addSlackAIModel(
    userId: string,
    model: Omit<SlackAIModel, 'isUnlocked' | 'features'>
  ): Promise<{ success: boolean; modelId?: string; error?: string }> {
    try {
      const userModels = this.userModels.get(userId) || [];
      
      // Check if model already exists
      const existingModel = userModels.find(m => m.modelId === model.modelId);
      if (existingModel) {
        return {
          success: false,
          error: 'Model already added',
        };
      }

      // Get available features for this model
      const features = await this.getAvailableFeatures(model.provider);

      const slackModel: SlackAIModel = {
        ...model,
        features,
        isUnlocked: false, // Unlocked via API
      };

      userModels.push(slackModel);
      this.userModels.set(userId, userModels);

      // Unlock features via API
      await this.unlockFeaturesViaAPI(userId, slackModel.modelId);

      return {
        success: true,
        modelId: slackModel.modelId,
      };
    } catch (error) {
      console.error('Error adding Slack AI model:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add Slack AI model',
      };
    }
  }

  /**
   * Unlock features via API
   * We use the API to unlock their features
   */
  private async unlockFeaturesViaAPI(userId: string, modelId: string): Promise<void> {
    try {
      const userModels = this.userModels.get(userId) || [];
      const model = userModels.find(m => m.modelId === modelId);
      
      if (!model) return;

      // Unlock features that require API
      for (const feature of model.features) {
        if (feature.requiresAPI && feature.apiEndpoint) {
          try {
            // Call API to unlock feature
            // In production, this would make an actual API call
            const unlocked = await this.callUnlockAPI(feature.apiEndpoint, model.apiKey);
            
            if (unlocked) {
              feature.isUnlocked = true;
              
              // Track unlocked features
              const unlockedSet = this.unlockedFeatures.get(userId) || new Set();
              unlockedSet.add(feature.featureId);
              this.unlockedFeatures.set(userId, unlockedSet);
            }
          } catch (error) {
            console.error(`Error unlocking feature ${feature.featureId}:`, error);
          }
        }
      }

      // Mark model as unlocked if all features are unlocked
      const allUnlocked = model.features.every(f => f.isUnlocked || !f.requiresAPI);
      model.isUnlocked = allUnlocked;
    } catch (error) {
      console.error('Error unlocking features via API:', error);
    }
  }

  /**
   * Call unlock API endpoint
   */
  private async callUnlockAPI(endpoint: string, apiKey?: string): Promise<boolean> {
    try {
      // In production, this would make an actual API call
      // For now, simulate API call
      console.log(`Calling unlock API: ${endpoint}`);
      
      // Simulate API response
      return true;
    } catch (error) {
      console.error('Error calling unlock API:', error);
      return false;
    }
  }

  /**
   * Get available features for a provider
   */
  private async getAvailableFeatures(provider: string): Promise<SlackFeature[]> {
    // Default features available for Slack integration
    const defaultFeatures: SlackFeature[] = [
      {
        featureId: 'slack_chat',
        featureName: 'Slack Chat',
        description: 'AI-powered chat in Slack',
        requiresAPI: true,
        apiEndpoint: '/api/slack/chat',
        isUnlocked: false,
      },
      {
        featureId: 'slack_summarize',
        featureName: 'Message Summarization',
        description: 'Summarize Slack messages',
        requiresAPI: true,
        apiEndpoint: '/api/slack/summarize',
        isUnlocked: false,
      },
      {
        featureId: 'slack_respond',
        featureName: 'Auto Response',
        description: 'Automatically respond to Slack messages',
        requiresAPI: true,
        apiEndpoint: '/api/slack/respond',
        isUnlocked: false,
      },
    ];

    return defaultFeatures;
  }

  /**
   * Get user's Slack AI models
   */
  getUserSlackModels(userId: string): SlackAIModel[] {
    return this.userModels.get(userId) || [];
  }

  /**
   * Check if feature is unlocked for user
   */
  isFeatureUnlocked(userId: string, featureId: string): boolean {
    const unlockedSet = this.unlockedFeatures.get(userId);
    return unlockedSet?.has(featureId) || false;
  }
}

export default SlackAIService;

