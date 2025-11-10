/**
 * Prediction Page Service
 * - Dedicated page for predictions
 * - Sitting nicely between Analytics and Settings
 * - 0 fees means everyone can do it
 * - Any amount above on-chain fees (fees are dictated on-chain, not by platform)
 * - Just Yes and No (enhanced coin flip backed by real markets and data-driven results)
 * - Any data from platform can be predicted on
 * - Information icon (ⓘ) in component titles
 */

import CardanoBlockchainService from './CardanoBlockchainService';

export interface Prediction {
  predictionId: string;
  dataSource: string; // Any data from platform
  question: string;
  options: ['yes', 'no'];
  stake: number; // Any amount above on-chain fees
  timeframe: string;
  outcome?: 'yes' | 'no' | 'pending';
  createdAt: number;
  expiresAt: number;
}

export interface RelatedPredictions {
  component: any;
  predictions: Prediction[];
}

class PredictionPageService {
  private static instance: PredictionPageService;
  private predictions: Map<string, Prediction> = new Map();

  private constructor() {}

  public static getInstance(): PredictionPageService {
    if (!PredictionPageService.instance) {
      PredictionPageService.instance = new PredictionPageService();
    }
    return PredictionPageService.instance;
  }

  /**
   * Create prediction
   */
  async createPrediction(params: {
    walletAddress: string;
    dataSource: string; // Any data from platform
    question: string;
    stake: number; // Any amount above on-chain fees
    timeframe: string;
  }): Promise<{
    success: boolean;
    predictionId?: string;
    txHash?: string;
    error?: string;
  }> {
    try {
      // Prediction is just Yes and No
      // Any data from this platform has capabilities to be predicted on
      // 0 fees means everyone can do it
      // At any amount above on-chain fees

      const minFee = await this.getMinOnChainFee();
      if (params.stake < minFee) {
        return {
          success: false,
          error: `Stake must be above on-chain fees (minimum: ${minFee} ADA)`,
        };
      }

      const prediction: Prediction = {
        predictionId: `prediction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        dataSource: params.dataSource,
        question: params.question,
        options: ['yes', 'no'],
        stake: params.stake,
        timeframe: params.timeframe,
        outcome: 'pending',
        createdAt: Date.now(),
        expiresAt: Date.now() + this.parseTimeframe(params.timeframe),
      };

      // Create on-chain (0% platform fee)
      const txHash = await this.createPredictionOnChain(prediction, params.walletAddress);

      this.predictions.set(prediction.predictionId, prediction);

      return {
        success: true,
        predictionId: prediction.predictionId,
        txHash,
      };
    } catch (error) {
      console.error('Error creating prediction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get related predictions (Information icon ⓘ in component title)
   */
  async getRelatedPredictions(componentId: string): Promise<RelatedPredictions> {
    // In the title of each component we can have information icon (ⓘ)
    // Changing the component to the list of related Predictions
    // Similar to the Jobs and Raid lists

    const component = await this.getComponent(componentId);
    const predictions = await this.getPredictionsForDataSource(component.dataSource);

    return {
      component,
      predictions,
    };
  }

  /**
   * Toggle predictions in settings
   */
  async togglePredictions(walletAddress: string, enabled: boolean): Promise<{
    success: boolean;
  }> {
    // This can be disabled in settings under the new prediction page

    await this.setPredictionSetting(walletAddress, {
      enabled,
      showIcon: enabled, // Show information icon (ⓘ)
      showRelatedPredictions: enabled,
    });

    return { success: true };
  }

  /**
   * Get all predictions for a data source
   */
  async getPredictionsForDataSource(dataSource: string): Promise<Prediction[]> {
    const allPredictions = Array.from(this.predictions.values());
    return allPredictions.filter(p => p.dataSource === dataSource);
  }

  /**
   * Get prediction by ID
   */
  async getPrediction(predictionId: string): Promise<Prediction | null> {
    return this.predictions.get(predictionId) || null;
  }

  // Private helper methods
  private async getMinOnChainFee(): Promise<number> {
    // Fetch real on-chain fees from blockchain (fees are dictated on-chain, not by platform)
    try {
      const networkFees = await CardanoBlockchainService.getInstance().fetchNetworkFees();
      // Convert lovelace to ADA (1 ADA = 1,000,000 lovelace)
      const minFeeADA = networkFees.minFee / 1000000;
      return minFeeADA;
    } catch (error) {
      console.error('Error fetching on-chain fees from Cardano network:', error);
      // Return default minimum fee if network query fails
      return 0.155381; // Standard Cardano min fee in ADA
    }
  }

  private async createPredictionOnChain(
    prediction: Prediction,
    walletAddress: string
  ): Promise<string> {
    // Create prediction on-chain (0% platform fee)
    // Implementation depends on your blockchain integration
    return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async getComponent(componentId: string): Promise<any> {
    // Get component by ID
    return { id: componentId, dataSource: 'analytics' };
  }

  private async setPredictionSetting(walletAddress: string, settings: any): Promise<void> {
    // Save prediction settings
  }

  private parseTimeframe(timeframe: string): number {
    // Parse timeframe string to milliseconds
    const match = timeframe.match(/(\d+)([hdwmy])/);
    if (!match) return 24 * 60 * 60 * 1000; // Default: 24 hours

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      h: 60 * 60 * 1000, // hours
      d: 24 * 60 * 60 * 1000, // days
      w: 7 * 24 * 60 * 60 * 1000, // weeks
      m: 30 * 24 * 60 * 60 * 1000, // months
      y: 365 * 24 * 60 * 60 * 1000, // years
    };

    return value * (multipliers[unit] || multipliers['d']);
  }
}

export default PredictionPageService.getInstance();

