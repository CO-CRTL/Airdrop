/**
 * TMPredictionService - Trade Market Prediction System
 * 
 * Features:
 * - Create predictions on any platform data (Bazaar, Raids, Analytics)
 * - List predictions like NFTs (floor, auction, barter)
 * - Match predictions (anyone can take the other side)
 * - Trade predictions based on terms
 * - Resolve predictions automatically from analytics
 */

import { client } from '../amplify/data';

export interface TMPrediction {
  id: string;
  creatorId: string;
  creatorAddress: string;
  title: string;
  description: string;
  category: 'bazaar' | 'raids' | 'platform_stats' | 'analytics' | 'custom';
  subcategory?: string;
  predictionType: 'numeric' | 'boolean' | 'range' | 'categorical';
  targetMetric: string;
  targetValue: any;
  targetDate: string;
  stakeAmount: number;
  stakeCurrency: string;
  odds: any;
  terms: string;
  listingType: 'none' | 'floor' | 'auction' | 'barter';
  listingPrice?: number;
  listingCurrency?: string;
  isListed: boolean;
  status: 'pending' | 'matched' | 'active' | 'resolved' | 'cancelled';
  matchedAt?: string;
  matchedWith?: string;
  resolvedAt?: string;
  resolutionValue?: any;
  creatorWon?: boolean;
  payoutTxHash?: string;
  createdAt: string;
}

export interface PredictionMatch {
  id: string;
  predictionId: string;
  matchedPredictionId?: string;
  matcherId: string;
  matcherAddress: string;
  stakeAmount: number;
  stakeCurrency: string;
  side: 'for' | 'against';
  status: 'pending' | 'active' | 'resolved' | 'cancelled';
  matchedAt: string;
  resolvedAt?: string;
  winnerId?: string;
  payoutAmount?: number;
  payoutTxHash?: string;
}

export interface CreatePredictionParams {
  creatorId: string;
  creatorAddress: string;
  title: string;
  description: string;
  category: 'bazaar' | 'raids' | 'platform_stats' | 'analytics' | 'custom';
  subcategory?: string;
  predictionType: 'numeric' | 'boolean' | 'range' | 'categorical';
  targetMetric: string;
  targetValue: any;
  targetDate: string;
  stakeAmount: number;
  stakeCurrency: string;
  odds?: any;
  terms?: string;
  listingType?: 'none' | 'floor' | 'auction' | 'barter';
  listingPrice?: number;
  listingCurrency?: string;
}

export interface MatchPredictionParams {
  predictionId: string;
  matcherId: string;
  matcherAddress: string;
  side: 'for' | 'against';
  stakeAmount: number;
  stakeCurrency: string;
}

class TMPredictionService {
  private static instance: TMPredictionService;

  private constructor() {}

  public static getInstance(): TMPredictionService {
    if (!TMPredictionService.instance) {
      TMPredictionService.instance = new TMPredictionService();
    }
    return TMPredictionService.instance;
  }

  /**
   * Create a new prediction
   */
  async createPrediction(params: CreatePredictionParams): Promise<{ success: boolean; predictionId?: string; error?: string }> {
    try {
      const predictionId = `pred_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const predictionData = {
        id: predictionId,
        creatorId: params.creatorId,
        creatorAddress: params.creatorAddress,
        title: params.title,
        description: params.description,
        category: params.category,
        subcategory: params.subcategory,
        predictionType: params.predictionType,
        targetMetric: params.targetMetric,
        targetValue: params.targetValue,
        targetDate: params.targetDate,
        stakeAmount: params.stakeAmount,
        stakeCurrency: params.stakeCurrency,
        odds: params.odds || { for: 1.0, against: 1.0 },
        terms: params.terms || '',
        listingType: params.listingType || 'none',
        listingPrice: params.listingPrice,
        listingCurrency: params.listingCurrency,
        isListed: (params.listingType && params.listingType !== 'none') || false,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };

      const result = await client.models.TMPrediction.create(predictionData);

      if (!result.data) {
        throw new Error('Failed to create prediction');
      }

      // If listed, integrate with Bazaar
      if (predictionData.isListed) {
        await this.listPredictionInBazaar(predictionId, params);
      }

      return {
        success: true,
        predictionId,
      };
    } catch (error) {
      console.error('Error creating prediction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create prediction',
      };
    }
  }

  /**
   * Match a prediction (take the other side)
   */
  async matchPrediction(params: MatchPredictionParams): Promise<{ success: boolean; matchId?: string; error?: string }> {
    try {
      // Get prediction
      const predictionResult = await client.models.TMPrediction.get({ id: params.predictionId });
      const prediction = predictionResult.data;

      if (!prediction) {
        return { success: false, error: 'Prediction not found' };
      }

      if (prediction.status !== 'pending') {
        return { success: false, error: 'Prediction is not available for matching' };
      }

      // Validate stake amount
      if (params.stakeAmount !== prediction.stakeAmount) {
        return { success: false, error: 'Stake amount must match prediction stake' };
      }

      if (params.stakeCurrency !== prediction.stakeCurrency) {
        return { success: false, error: 'Stake currency must match prediction currency' };
      }

      // Create match
      const matchId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const matchData = {
        id: matchId,
        predictionId: params.predictionId,
        matcherId: params.matcherId,
        matcherAddress: params.matcherAddress,
        stakeAmount: params.stakeAmount,
        stakeCurrency: params.stakeCurrency,
        side: params.side,
        status: 'active' as const,
        matchedAt: new Date().toISOString(),
      };

      await client.models.TMPredictionMatch.create(matchData);

      // Update prediction status
      await client.models.TMPrediction.update({
        id: params.predictionId,
        status: 'matched',
        matchedAt: new Date().toISOString(),
        matchedWith: matchId,
      });

      // Create escrow transaction (lock both stakes)
      await this.createEscrowTransaction(prediction, matchData);

      return {
        success: true,
        matchId,
      };
    } catch (error) {
      console.error('Error matching prediction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to match prediction',
      };
    }
  }

  /**
   * Get user's predictions
   */
  async getUserPredictions(userId: string, filters?: {
    status?: string;
    category?: string;
  }): Promise<TMPrediction[]> {
    try {
      const filter: any = { creatorId: { eq: userId } };
      
      if (filters?.status) {
        filter.status = { eq: filters.status };
      }
      if (filters?.category) {
        filter.category = { eq: filters.category };
      }

      const result = await client.models.TMPrediction.list({ filter });
      return result.data || [];
    } catch (error) {
      console.error('Error getting user predictions:', error);
      return [];
    }
  }

  /**
   * Get available predictions (pending, not matched)
   */
  async getAvailablePredictions(filters?: {
    category?: string;
    limit?: number;
  }): Promise<TMPrediction[]> {
    try {
      const filter: any = { 
        status: { eq: 'pending' },
      };
      
      if (filters?.category) {
        filter.category = { eq: filters.category };
      }

      const result = await client.models.TMPrediction.list({ filter });
      return (result.data || []).slice(0, filters?.limit || 50);
    } catch (error) {
      console.error('Error getting available predictions:', error);
      return [];
    }
  }

  /**
   * Resolve prediction (check analytics and determine winner)
   */
  async resolvePrediction(predictionId: string): Promise<{ success: boolean; winnerId?: string; error?: string }> {
    try {
      const predictionResult = await client.models.TMPrediction.get({ id: predictionId });
      const prediction = predictionResult.data;

      if (!prediction) {
        return { success: false, error: 'Prediction not found' };
      }

      if (prediction.status !== 'active' && prediction.status !== 'matched') {
        return { success: false, error: 'Prediction is not active' };
      }

      // Get current metric value from analytics
      const currentValue = await this.getMetricValue(prediction.targetMetric);
      
      // Determine if creator won based on prediction type
      const creatorWon = this.evaluatePrediction(prediction, currentValue);

      // Get match
      const matchResult = await client.models.TMPredictionMatch.list({
        filter: { predictionId: { eq: predictionId } },
      });
      const match = matchResult.data?.[0];

      if (!match) {
        return { success: false, error: 'No match found for prediction' };
      }

      // Determine winner
      const winnerId = creatorWon ? prediction.creatorId : match.matcherId;
      const totalStake = prediction.stakeAmount * 2; // Both sides staked

      // Execute payout
      const payoutTxHash = await this.executePayout(prediction, match, winnerId, totalStake);

      // Update prediction
      await client.models.TMPrediction.update({
        id: predictionId,
        status: 'resolved',
        resolvedAt: new Date().toISOString(),
        resolutionValue: currentValue,
        creatorWon,
        payoutTxHash,
      });

      // Update match
      await client.models.TMPredictionMatch.update({
        id: match.id,
        status: 'resolved',
        resolvedAt: new Date().toISOString(),
        winnerId,
        payoutAmount: totalStake,
        payoutTxHash,
      });

      return {
        success: true,
        winnerId,
      };
    } catch (error) {
      console.error('Error resolving prediction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to resolve prediction',
      };
    }
  }

  /**
   * List prediction in Bazaar (like NFT)
   */
  private async listPredictionInBazaar(predictionId: string, params: CreatePredictionParams): Promise<void> {
    // Integrate with Bazaar listing system
    // Predictions can be listed as floor, auction, or barter
    // This would create a listing entry in the Bazaar
    console.log('Listing prediction in Bazaar:', predictionId);
  }

  /**
   * Create escrow transaction (lock both stakes)
   */
  private async createEscrowTransaction(prediction: TMPrediction, match: PredictionMatch): Promise<string> {
    // Create EUTXO escrow box with both stakes locked
    const txHash = `escrow_${Date.now()}`;
    // In production, this would build and submit the transaction
    return txHash;
  }

  /**
   * Get current metric value from analytics
   */
  private async getMetricValue(metricName: string): Promise<any> {
    try {
      // Query PlatformAnalytics for the metric
      const result = await client.models.PlatformAnalytics.list({
        filter: { metricName: { eq: metricName } },
      });

      const latest = result.data?.[0];
      return latest?.value || null;
    } catch (error) {
      console.error('Error getting metric value:', error);
      return null;
    }
  }

  /**
   * Evaluate prediction outcome
   */
  private evaluatePrediction(prediction: TMPrediction, currentValue: any): boolean {
    switch (prediction.predictionType) {
      case 'numeric':
        return currentValue >= prediction.targetValue;
      case 'boolean':
        return currentValue === prediction.targetValue;
      case 'range':
        const [min, max] = prediction.targetValue;
        return currentValue >= min && currentValue <= max;
      case 'categorical':
        return currentValue === prediction.targetValue;
      default:
        return false;
    }
  }

  /**
   * Execute payout to winner
   */
  private async executePayout(
    prediction: TMPrediction,
    match: PredictionMatch,
    winnerId: string,
    totalAmount: number
  ): Promise<string> {
    // Build payout transaction
    const txHash = `payout_${Date.now()}`;
    // In production, this would:
    // 1. Transfer total stake from escrow to winner
    // 2. Handle fees if any
    return txHash;
  }
}

export default TMPredictionService.getInstance();

