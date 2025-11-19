/**
 * Creative AI Service
 * Multi-model AI task routing, sharing via Custom Widget Screens, and collaboration
 * Supports mixing models (Claude + Gemini) for free users, OAuth required for more
 * Claude is default for flows and most optimum, but users decide fairly
 */

import AIModelManagementService, { AIModel } from './AIModelManagementService';
import CustomWidgetScreenService from './CustomWidgetScreenService';
import ModelAnalyticsService from './ModelAnalyticsService';
import OAuthService from './OAuthService';

export interface AITask {
  id: string;
  userId: string;
  taskType: 'image_generation' | 'analytics_check' | 'operator_check' | 'code_creation' | 'content_post' | 'route_optimization' | 'emissions_calculation' | 'cost_analysis' | 'worker_scanning' | 'custom';
  models: AIModel[]; // Multiple models for different aspects
  input: any;
  status: 'pending' | 'running' | 'completed' | 'failed';
  results: Record<string, any>; // Results from each model
  sharedVia?: {
    screenId?: string;
    visibility: 'internal' | 'public' | 'collaborative';
  };
  createdAt: Date;
  completedAt?: Date;
}

export interface Flow {
  id: string;
  userId: string;
  name: string;
  description?: string;
  models: AIModel[]; // First model defaults to Claude
  tasks: AITask[];
  isShared: boolean;
  sharedScreenId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ModelPopularity {
  modelId: string;
  modelName: string;
  manualSwitches: number; // From 1-day window (not counting automated)
  popularityScore: number;
  lastUpdated: Date;
}

class CreativeAIService {
  private static instance: CreativeAIService;
  private tasks: Map<string, AITask> = new Map();
  private flows: Map<string, Flow> = new Map();
  private modelPopularity: Map<string, ModelPopularity> = new Map();
  private readonly ONE_DAY_MS = 24 * 60 * 60 * 1000;

  private constructor() {
    this.initializeDefaultModels();
  }

  public static getInstance(): CreativeAIService {
    if (!CreativeAIService.instance) {
      CreativeAIService.instance = new CreativeAIService();
    }
    return CreativeAIService.instance;
  }

  /**
   * Initialize default models (Claude and Gemini available before login)
   */
  private initializeDefaultModels(): void {
    this.modelPopularity.set('claude', {
      modelId: 'claude',
      modelName: 'Claude',
      manualSwitches: 0,
      popularityScore: 1.0, // Most optimum
      lastUpdated: new Date(),
    });

    this.modelPopularity.set('gemini', {
      modelId: 'gemini',
      modelName: 'Gemini',
      manualSwitches: 0,
      popularityScore: 0.8,
      lastUpdated: new Date(),
    });
  }

  /**
   * Create a new flow (defaults to Claude as first model)
   */
  public async createFlow(
    userId: string,
    name: string,
    options?: {
      description?: string;
      models?: AIModel[];
      shareToScreen?: string;
    }
  ): Promise<Flow> {
    const flowId = `flow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Default to Claude as first model
    const models = options?.models || ['claude'];
    if (models[0] !== 'claude') {
      models.unshift('claude');
    }

    const flow: Flow = {
      id: flowId,
      userId,
      name,
      description: options?.description,
      models,
      tasks: [],
      isShared: !!options?.shareToScreen,
      sharedScreenId: options?.shareToScreen,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.flows.set(flowId, flow);
    await this.saveFlow(flow);

    return flow;
  }

  /**
   * Add task to flow
   */
  public async addTaskToFlow(
    flowId: string,
    taskType: AITask['taskType'],
    input: any,
    models?: AIModel[]
  ): Promise<AITask> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    // Use flow's models if not specified
    const taskModels = models || flow.models;

    const task: AITask = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: flow.userId,
      taskType,
      models: taskModels,
      input,
      status: 'pending',
      results: {},
      createdAt: new Date(),
    };

    flow.tasks.push(task);
    flow.updatedAt = new Date();
    this.tasks.set(task.id, task);
    await this.saveFlow(flow);
    await this.saveTask(task);

    // Execute task
    this.executeTask(task);

    return task;
  }

  /**
   * Execute AI task with multiple models
   */
  private async executeTask(task: AITask): Promise<void> {
    task.status = 'running';
    await this.saveTask(task);

    try {
      const modelService = AIModelManagementService.getInstance();
      const analyticsService = ModelAnalyticsService.getInstance();

      // Execute with each model for different aspects
      const results: Record<string, any> = {};

      for (const model of task.models) {
        try {
          // Track model usage
          await analyticsService.trackModelUse(task.userId, model, task.taskType);

          // Route to appropriate service based on task type
          let result: any;
          
          switch (task.taskType) {
            case 'image_generation':
              // Use Gemini for images
              if (model === 'gemini') {
                const GeminiService = (await import('./GeminiFlashService')).default;
                const geminiService = GeminiService.getInstance();
                result = await geminiService.generateImage(task.input);
              }
              break;
            
            case 'route_optimization':
            case 'emissions_calculation':
            case 'cost_analysis':
            case 'worker_scanning':
              // Use Claude for analysis (most optimum)
              if (model === 'claude') {
                const ClaudeService = (await import('./ClaudeAIService')).default;
                const claudeService = ClaudeService.getInstance();
                result = await claudeService.generateResponse(task.input);
              }
              break;
            
            default:
              // Use Claude as default
              if (model === 'claude') {
                const ClaudeService = (await import('./ClaudeAIService')).default;
                const claudeService = ClaudeService.getInstance();
                result = await claudeService.generateResponse(task.input);
              }
          }

          results[model] = result;
        } catch (error) {
          console.error(`Error executing task with ${model}:`, error);
          results[model] = { error: error instanceof Error ? error.message : 'Unknown error' };
        }
      }

      task.results = results;
      task.status = 'completed';
      task.completedAt = new Date();
    } catch (error) {
      task.status = 'failed';
      task.results = { error: error instanceof Error ? error.message : 'Task failed' };
    }

    await this.saveTask(task);
  }

  /**
   * Share AI task via Custom Widget Screen
   */
  public async shareTaskViaScreen(
    taskId: string,
    screenId: string,
    visibility: 'internal' | 'public' | 'collaborative'
  ): Promise<{ success: boolean; error?: string }> {
    const task = this.tasks.get(taskId);
    if (!task) {
      return { success: false, error: 'Task not found' };
    }

    const screenService = CustomWidgetScreenService;
    const screen = await screenService.getScreen(screenId);
    if (!screen) {
      return { success: false, error: 'Screen not found' };
    }

    task.sharedVia = {
      screenId,
      visibility,
    };

    await this.saveTask(task);

    // Add widget to screen
    // TODO: Create widget from task results

    return { success: true };
  }

  /**
   * Get available models for user (free: Claude + Gemini, OAuth required for more)
   */
  public async getAvailableModels(userId?: string): Promise<AIModel[]> {
    const modelService = AIModelManagementService.getInstance();
    
    if (!userId) {
      // Free: Claude and Gemini only
      return ['claude', 'gemini'];
    }

    // Check OAuth connection
    const oauthService = OAuthService.getInstance();
    const connectedProviders = await oauthService.getConnectedProviders(userId);
    
    if (connectedProviders.length === 0) {
      // No OAuth: free models only
      return ['claude', 'gemini'];
    }

    // OAuth connected: get all available models
    const models = await modelService.getAvailableModels(userId);
    return models.map(m => m.type);
  }

  /**
   * Track manual model switch (for popularity calculation)
   */
  public async trackManualSwitch(userId: string, fromModel: AIModel, toModel: AIModel): Promise<void> {
    const now = new Date();
    
    // Update popularity for target model
    const popularity = this.modelPopularity.get(toModel) || {
      modelId: toModel,
      modelName: toModel,
      manualSwitches: 0,
      popularityScore: 0,
      lastUpdated: now,
    };

    // Only count switches within 1-day window
    const oneDayAgo = new Date(now.getTime() - this.ONE_DAY_MS);
    if (popularity.lastUpdated > oneDayAgo) {
      popularity.manualSwitches += 1;
    } else {
      // Reset if outside window
      popularity.manualSwitches = 1;
    }

    popularity.lastUpdated = now;
    popularity.popularityScore = this.calculatePopularityScore(popularity.manualSwitches);
    
    this.modelPopularity.set(toModel, popularity);
    await this.saveModelPopularity();
  }

  /**
   * Get most popular model (from 1-day window, manual switches only)
   */
  public getMostPopularModel(): AIModel {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - this.ONE_DAY_MS);
    
    let mostPopular: ModelPopularity | null = null;
    
    for (const popularity of this.modelPopularity.values()) {
      // Only consider models with switches in last day
      if (popularity.lastUpdated > oneDayAgo) {
        if (!mostPopular || popularity.popularityScore > mostPopular.popularityScore) {
          mostPopular = popularity;
        }
      }
    }

    // Default to Claude if no recent switches
    return (mostPopular?.modelId as AIModel) || 'claude';
  }

  /**
   * Calculate popularity score
   */
  private calculatePopularityScore(manualSwitches: number): number {
    // Simple scoring: more switches = higher score
    // Claude gets base score of 1.0 (most optimum)
    return Math.min(manualSwitches / 10, 1.0);
  }

  /**
   * Get user's flows
   */
  public async getUserFlows(userId: string): Promise<Flow[]> {
    const allFlows = Array.from(this.flows.values());
    return allFlows.filter(f => f.userId === userId);
  }

  /**
   * Get flow by ID
   */
  public async getFlow(flowId: string): Promise<Flow | null> {
    return this.flows.get(flowId) || null;
  }

  /**
   * Save flow to storage
   */
  private async saveFlow(flow: Flow): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `creative_flow_${flow.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(flow));
    } catch (error) {
      console.error('Error saving flow:', error);
    }
  }

  /**
   * Save task to storage
   */
  private async saveTask(task: AITask): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `creative_task_${task.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(task));
    } catch (error) {
      console.error('Error saving task:', error);
    }
  }

  /**
   * Save model popularity
   */
  private async saveModelPopularity(): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const popularityData = Array.from(this.modelPopularity.values());
      await AsyncStorage.setItem('model_popularity', JSON.stringify(popularityData));
    } catch (error) {
      console.error('Error saving model popularity:', error);
    }
  }
}

const instance = CreativeAIService.getInstance();
export default instance;

