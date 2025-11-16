/**
 * AIModelManagementService - Manage AI model selection and switching
 * Supports: Claude (default), Gemini (default for images), Talos, NuNet, and custom models
 * Can be swapped on ? button when user has NuNet balance
 * Available in Creative, Header, and Component references
 */

export type AIModel = 'claude' | 'gemini' | 'talos' | 'nunet' | 'custom';

export interface ModelConfig {
  id: string;
  name: string;
  type: AIModel;
  apiKey?: string; // For Talos or custom models
  requiresBalance?: boolean; // NuNet requires balance
  balance?: number; // Current balance
  defaultFor?: 'text' | 'images' | 'analysis';
  available: boolean;
}

export interface TempLayout {
  id: string;
  name: string;
  description: string;
  purpose: string; // e.g., "directed opinions", "wallet analysis", "trading insights"
  model: AIModel;
  config: any;
}

class AIModelManagementService {
  private static instance: AIModelManagementService;
  private userModels: Map<string, ModelConfig[]> = new Map();
  private tempLayouts: Map<string, TempLayout[]> = new Map();

  public static getInstance(): AIModelManagementService {
    if (!AIModelManagementService.instance) {
      AIModelManagementService.instance = new AIModelManagementService();
    }
    return AIModelManagementService.instance;
  }

  /**
   * Get available models for user
   * Default: Claude for text, Gemini for images
   */
  public async getAvailableModels(userId: string): Promise<ModelConfig[]> {
    const models: ModelConfig[] = [
      {
        id: 'claude',
        name: 'Claude',
        type: 'claude',
        defaultFor: 'text',
        available: true,
      },
      {
        id: 'gemini',
        name: 'Gemini',
        type: 'gemini',
        defaultFor: 'images',
        available: true,
      },
    ];

    // Check if user has NuNet balance
    const nunetService = (await import('./NunetService')).default;
    const nunetBalance = await nunetService.getBalance(userId);
    if (nunetBalance > 0) {
      models.push({
        id: 'nunet',
        name: 'NuNet',
        type: 'nunet',
        requiresBalance: true,
        balance: nunetBalance,
        available: true,
      });
    }

    // Check if user has Talos key
    const userModels = this.userModels.get(userId) || [];
    const talosModel = userModels.find(m => m.type === 'talos');
    if (talosModel) {
      models.push(talosModel);
    }

    // Add custom models
    const customModels = userModels.filter(m => m.type === 'custom');
    models.push(...customModels);

    return models;
  }

  /**
   * Set model for user
   */
  public async setModel(
    userId: string,
    modelId: string,
    apiKey?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const models = await this.getAvailableModels(userId);
      const model = models.find(m => m.id === modelId);

      if (!model) {
        return { success: false, error: 'Model not found' };
      }

      if (model.type === 'talos' || model.type === 'custom') {
        if (!apiKey) {
          return { success: false, error: 'API key required for this model' };
        }
        model.apiKey = apiKey;
      }

      if (!this.userModels.has(userId)) {
        this.userModels.set(userId, []);
      }
      this.userModels.get(userId)!.push(model);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set model',
      };
    }
  }

  /**
   * Get default model for purpose
   */
  public getDefaultModel(purpose: 'text' | 'images' | 'analysis'): AIModel {
    if (purpose === 'images') {
      return 'gemini';
    }
    return 'claude';
  }

  /**
   * Create temp pre-made layout for directed opinions
   */
  public async createTempLayout(
    userId: string,
    layout: Omit<TempLayout, 'id'>
  ): Promise<{ success: boolean; layoutId?: string; error?: string }> {
    try {
      const layoutId = `layout_${Date.now()}_${userId}`;
      const fullLayout: TempLayout = {
        ...layout,
        id: layoutId,
      };

      if (!this.tempLayouts.has(userId)) {
        this.tempLayouts.set(userId, []);
      }
      this.tempLayouts.get(userId)!.push(fullLayout);

      return { success: true, layoutId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create layout',
      };
    }
  }

  /**
   * Get temp layouts for user
   */
  public getTempLayouts(userId: string): TempLayout[] {
    return this.tempLayouts.get(userId) || [];
  }

  /**
   * Use temp layout for analysis
   */
  public async useTempLayout(
    userId: string,
    layoutId: string,
    data: any
  ): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      const layouts = this.getTempLayouts(userId);
      const layout = layouts.find(l => l.id === layoutId);

      if (!layout) {
        return { success: false, error: 'Layout not found' };
      }

      // Execute analysis using the layout's model
      const result = await this.executeAnalysis(layout.model, layout.config, data);

      return { success: true, result };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to use layout',
      };
    }
  }

  /**
   * Execute analysis with specified model
   */
  private async executeAnalysis(
    model: AIModel,
    config: any,
    data: any
  ): Promise<any> {
    // This would integrate with actual AI services
    // For now, return placeholder
    return { analysis: 'Analysis result', model, timestamp: new Date() };
  }

  /**
   * Check if model can be used in context
   * Available in Creative, Header, Component references
   */
  public canUseModelInContext(
    model: AIModel,
    context: 'creative' | 'header' | 'component'
  ): boolean {
    // All models can be used in all contexts
    // NuNet requires balance check
    return true;
  }
}

export default AIModelManagementService;

