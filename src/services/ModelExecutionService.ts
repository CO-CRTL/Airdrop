/**
 * Model Execution Service
 * Execute on-chain AI models with transaction interaction
 * Fully on-chain AI that can read and modify blockchain transactions
 */

import ModelBuilderService, { ModelExecutionRequest, ModelExecutionResult } from './ModelBuilderService';
import ModelMarketplaceService from './ModelMarketplaceService';

export interface TransactionContext {
  txHash: string;
  chain: 'cardano' | 'ergo';
  blockHeight?: number;
  inputs?: Array<{
    address: string;
    amount: number;
    tokens?: Array<{ id: string; amount: number }>;
  }>;
  outputs?: Array<{
    address: string;
    amount: number;
    tokens?: Array<{ id: string; amount: number }>;
  }>;
  metadata?: Record<string, any>;
}

export interface ModelTransactionInteraction {
  modelId: string;
  txHash: string;
  action: 'validate' | 'optimize' | 'reject' | 'modify' | 'analyze';
  result: {
    success: boolean;
    modifiedTx?: any;
    recommendation?: string;
    confidence?: number;
  };
  executedAt: Date;
}

class ModelExecutionService {
  private static instance: ModelExecutionService;
  private interactions: Map<string, ModelTransactionInteraction> = new Map();

  private constructor() {}

  public static getInstance(): ModelExecutionService {
    if (!ModelExecutionService.instance) {
      ModelExecutionService.instance = new ModelExecutionService();
    }
    return ModelExecutionService.instance;
  }

  /**
   * Execute model with transaction context
   */
  async executeWithTransaction(
    modelId: string,
    inputs: Record<string, any>,
    transactionContext: TransactionContext,
    apiKey?: string
  ): Promise<ModelExecutionResult & { interaction?: ModelTransactionInteraction }> {
    try {
      const modelBuilder = ModelBuilderService;
      const marketplace = ModelMarketplaceService;

      // Validate API key if provided
      if (apiKey) {
        const validation = await marketplace.validateApiKey(apiKey);
        if (!validation.valid) {
          return {
            success: false,
            error: validation.error || 'Invalid API key'
          };
        }

        // Record usage
        await marketplace.recordUsage(apiKey);
      }

      // Execute model
      const executionRequest: ModelExecutionRequest = {
        modelId,
        inputs,
        transactionContext: {
          txHash: transactionContext.txHash,
          chain: transactionContext.chain,
          blockHeight: transactionContext.blockHeight
        }
      };

      const result = await modelBuilder.executeModel(executionRequest, apiKey);

      if (!result.success) {
        return result;
      }

      // Determine interaction action based on model type
      const action = this.determineAction(modelId, result.outputs || {});

      // Create interaction record
      const interaction: ModelTransactionInteraction = {
        modelId,
        txHash: transactionContext.txHash,
        action,
        result: {
          success: result.success,
          recommendation: this.generateRecommendation(action, result.outputs || {}),
          confidence: result.confidence
        },
        executedAt: new Date()
      };

      this.interactions.set(`${modelId}_${transactionContext.txHash}`, interaction);

      return {
        ...result,
        interaction
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Execution failed'
      };
    }
  }

  /**
   * Analyze transaction with model
   */
  async analyzeTransaction(
    modelId: string,
    transactionContext: TransactionContext,
    apiKey?: string
  ): Promise<{
    success: boolean;
    analysis?: {
      riskScore?: number;
      isValid?: boolean;
      recommendation?: string;
      confidence?: number;
    };
    error?: string;
  }> {
    try {
      // Extract transaction features for model input
      const inputs = this.extractTransactionFeatures(transactionContext);

      // Execute model
      const result = await this.executeWithTransaction(
        modelId,
        inputs,
        transactionContext,
        apiKey
      );

      if (!result.success) {
        return {
          success: false,
          error: result.error
        };
      }

      return {
        success: true,
        analysis: {
          riskScore: result.outputs?.riskScore as number,
          isValid: result.outputs?.isValid as boolean,
          recommendation: result.interaction?.result.recommendation,
          confidence: result.confidence
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Analysis failed'
      };
    }
  }

  /**
   * Optimize transaction with model
   */
  async optimizeTransaction(
    modelId: string,
    transactionContext: TransactionContext,
    apiKey?: string
  ): Promise<{
    success: boolean;
    optimizedTx?: any;
    savings?: number;
    error?: string;
  }> {
    try {
      const inputs = this.extractTransactionFeatures(transactionContext);
      inputs.optimization = true;

      const result = await this.executeWithTransaction(
        modelId,
        inputs,
        transactionContext,
        apiKey
      );

      if (!result.success) {
        return {
          success: false,
          error: result.error
        };
      }

      // Generate optimized transaction
      const optimizedTx = this.generateOptimizedTransaction(
        transactionContext,
        result.outputs || {}
      );

      return {
        success: true,
        optimizedTx,
        savings: result.outputs?.savings as number
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Optimization failed'
      };
    }
  }

  /**
   * Extract features from transaction for model input
   */
  private extractTransactionFeatures(tx: TransactionContext): Record<string, any> {
    const totalInput = tx.inputs?.reduce((sum, input) => sum + input.amount, 0) || 0;
    const totalOutput = tx.outputs?.reduce((sum, output) => sum + output.amount, 0) || 0;
    const inputCount = tx.inputs?.length || 0;
    const outputCount = tx.outputs?.length || 0;
    const tokenCount = tx.inputs?.reduce((sum, input) => sum + (input.tokens?.length || 0), 0) || 0;

    return {
      totalInput,
      totalOutput,
      inputCount,
      outputCount,
      tokenCount,
      chain: tx.chain,
      hasMetadata: !!tx.metadata && Object.keys(tx.metadata).length > 0
    };
  }

  /**
   * Determine interaction action based on model output
   */
  private determineAction(
    modelId: string,
    outputs: Record<string, any>
  ): ModelTransactionInteraction['action'] {
    if (outputs.riskScore !== undefined) {
      if (outputs.riskScore > 80) {
        return 'reject';
      } else if (outputs.riskScore > 50) {
        return 'validate';
      }
    }

    if (outputs.isValid === false) {
      return 'reject';
    }

    if (outputs.optimization !== undefined) {
      return 'optimize';
    }

    return 'analyze';
  }

  /**
   * Generate recommendation based on action
   */
  private generateRecommendation(
    action: ModelTransactionInteraction['action'],
    outputs: Record<string, any>
  ): string {
    switch (action) {
      case 'reject':
        return `Transaction rejected: High risk (${outputs.riskScore}%)`;
      case 'validate':
        return `Transaction validated with caution. Risk score: ${outputs.riskScore}%`;
      case 'optimize':
        return `Transaction can be optimized. Potential savings: ${outputs.savings || 0}%`;
      case 'analyze':
        return `Transaction analyzed. Confidence: ${(outputs.confidence || 0) * 100}%`;
      default:
        return 'Transaction processed';
    }
  }

  /**
   * Generate optimized transaction
   */
  private generateOptimizedTransaction(
    originalTx: TransactionContext,
    modelOutputs: Record<string, any>
  ): any {
    // In production, this would create an optimized transaction
    // based on model recommendations
    return {
      ...originalTx,
      optimized: true,
      estimatedSavings: modelOutputs.savings || 0,
      recommendations: modelOutputs.recommendations || []
    };
  }

  /**
   * Get interaction history for model
   */
  getModelInteractions(modelId: string): ModelTransactionInteraction[] {
    return Array.from(this.interactions.values())
      .filter(i => i.modelId === modelId)
      .sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
  }

  /**
   * Get interaction history for transaction
   */
  getTransactionInteractions(txHash: string): ModelTransactionInteraction[] {
    return Array.from(this.interactions.values())
      .filter(i => i.txHash === txHash)
      .sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
  }
}

export default ModelExecutionService.getInstance();


