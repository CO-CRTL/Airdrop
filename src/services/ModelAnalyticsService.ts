/**
 * Model Analytics Service
 * All-time (=knowledge) analytics for model use on the platform
 * Tracks which models are used for what tasks, when, and by whom
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ModelUsageRecord {
  id: string;
  userId: string;
  model: string;
  taskType: string;
  timestamp: Date;
  duration?: number; // ms
  success: boolean;
  error?: string;
}

export interface ModelKnowledge {
  model: string;
  totalUses: number;
  taskTypes: Record<string, number>; // Task type -> count
  successRate: number;
  averageDuration?: number;
  firstUsed: Date;
  lastUsed: Date;
  uniqueUsers: number;
}

export interface PlatformModelAnalytics {
  totalUses: number;
  models: Record<string, ModelKnowledge>;
  taskTypes: Record<string, number>;
  timeRange: {
    start: Date;
    end: Date;
  };
}

class ModelAnalyticsService {
  private static instance: ModelAnalyticsService;
  private usageRecords: Map<string, ModelUsageRecord> = new Map();
  private readonly ANALYTICS_KEY = 'model_analytics';
  private readonly USAGE_RECORDS_KEY = 'model_usage_records';

  private constructor() {
    this.loadAnalytics();
  }

  public static getInstance(): ModelAnalyticsService {
    if (!ModelAnalyticsService.instance) {
      ModelAnalyticsService.instance = new ModelAnalyticsService();
    }
    return ModelAnalyticsService.instance;
  }

  /**
   * Track model use
   */
  public async trackModelUse(
    userId: string,
    model: string,
    taskType: string,
    options?: {
      duration?: number;
      success?: boolean;
      error?: string;
    }
  ): Promise<void> {
    const record: ModelUsageRecord = {
      id: `usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      model,
      taskType,
      timestamp: new Date(),
      duration: options?.duration,
      success: options?.success !== false,
      error: options?.error,
    };

    this.usageRecords.set(record.id, record);
    await this.saveUsageRecord(record);
    await this.updateAnalytics(record);
  }

  /**
   * Get all-time knowledge analytics for a model
   */
  public async getModelKnowledge(model: string): Promise<ModelKnowledge | null> {
    const records = Array.from(this.usageRecords.values()).filter(r => r.model === model);
    
    if (records.length === 0) {
      return null;
    }

    const taskTypes: Record<string, number> = {};
    let totalDuration = 0;
    let durationCount = 0;
    let successCount = 0;
    const uniqueUsers = new Set<string>();
    let firstUsed = records[0].timestamp;
    let lastUsed = records[0].timestamp;

    for (const record of records) {
      // Task types
      taskTypes[record.taskType] = (taskTypes[record.taskType] || 0) + 1;
      
      // Duration
      if (record.duration) {
        totalDuration += record.duration;
        durationCount++;
      }
      
      // Success rate
      if (record.success) {
        successCount++;
      }
      
      // Unique users
      uniqueUsers.add(record.userId);
      
      // Time range
      if (record.timestamp < firstUsed) {
        firstUsed = record.timestamp;
      }
      if (record.timestamp > lastUsed) {
        lastUsed = record.timestamp;
      }
    }

    return {
      model,
      totalUses: records.length,
      taskTypes,
      successRate: successCount / records.length,
      averageDuration: durationCount > 0 ? totalDuration / durationCount : undefined,
      firstUsed,
      lastUsed,
      uniqueUsers: uniqueUsers.size,
    };
  }

  /**
   * Get platform-wide analytics
   */
  public async getPlatformAnalytics(): Promise<PlatformModelAnalytics> {
    const records = Array.from(this.usageRecords.values());
    
    if (records.length === 0) {
      return {
        totalUses: 0,
        models: {},
        taskTypes: {},
        timeRange: {
          start: new Date(),
          end: new Date(),
        },
      };
    }

    const models: Record<string, ModelKnowledge> = {};
    const taskTypes: Record<string, number> = {};
    const modelNames = new Set<string>();
    let firstRecord = records[0].timestamp;
    let lastRecord = records[0].timestamp;

    // Collect model names and task types
    for (const record of records) {
      modelNames.add(record.model);
      taskTypes[record.taskType] = (taskTypes[record.taskType] || 0) + 1;
      
      if (record.timestamp < firstRecord) {
        firstRecord = record.timestamp;
      }
      if (record.timestamp > lastRecord) {
        lastRecord = record.timestamp;
      }
    }

    // Get knowledge for each model
    for (const model of modelNames) {
      const knowledge = await this.getModelKnowledge(model);
      if (knowledge) {
        models[model] = knowledge;
      }
    }

    return {
      totalUses: records.length,
      models,
      taskTypes,
      timeRange: {
        start: firstRecord,
        end: lastRecord,
      },
    };
  }

  /**
   * Get user's model usage
   */
  public async getUserModelUsage(userId: string): Promise<ModelUsageRecord[]> {
    return Array.from(this.usageRecords.values()).filter(r => r.userId === userId);
  }

  /**
   * Update analytics from usage record
   */
  private async updateAnalytics(record: ModelUsageRecord): Promise<void> {
    // Analytics are computed on-demand, but we can cache them
    // This method could be used for real-time updates if needed
  }

  /**
   * Save usage record
   */
  private async saveUsageRecord(record: ModelUsageRecord): Promise<void> {
    try {
      const key = `${this.USAGE_RECORDS_KEY}_${record.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(record));
    } catch (error) {
      console.error('Error saving usage record:', error);
    }
  }

  /**
   * Load analytics from storage
   */
  private async loadAnalytics(): Promise<void> {
    try {
      // Load usage records
      const keys = await AsyncStorage.getAllKeys();
      const usageKeys = keys.filter(k => k.startsWith(this.USAGE_RECORDS_KEY));
      
      for (const key of usageKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const record = JSON.parse(data);
          record.timestamp = new Date(record.timestamp);
          this.usageRecords.set(record.id, record);
        }
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  }
}

const instance = ModelAnalyticsService.getInstance();
export default instance;

