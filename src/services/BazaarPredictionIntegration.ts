/**
 * BazaarPredictionIntegration - Integrate TM predictions with Bazaar
 * Predictions can be listed like NFTs (floor, auction, barter)
 */

import { client } from '../amplify/data';
import TMPredictionService from './TMPredictionService';
import OnChainNFTShopService from './OnChainNFTShopService';
import BazaarAuctionService from './BazaarAuctionService';

export interface ListedPrediction {
  predictionId: string;
  listingType: 'floor' | 'auction' | 'barter';
  price?: number;
  currency?: string;
  auctionId?: string;
  barterId?: string;
}

class BazaarPredictionIntegration {
  private static instance: BazaarPredictionIntegration;

  private constructor() {}

  public static getInstance(): BazaarPredictionIntegration {
    if (!BazaarPredictionIntegration.instance) {
      BazaarPredictionIntegration.instance = new BazaarPredictionIntegration();
    }
    return BazaarPredictionIntegration.instance;
  }

  /**
   * List a prediction in Bazaar (like an NFT)
   */
  async listPredictionInBazaar(
    predictionId: string,
    listingType: 'floor' | 'auction' | 'barter',
    price?: number,
    currency?: string
  ): Promise<{ success: boolean; listingId?: string; error?: string }> {
    try {
      // Get prediction
      const prediction = await this.getPrediction(predictionId);
      if (!prediction) {
        return { success: false, error: 'Prediction not found' };
      }

      // Update prediction listing status
      await client.models.TMPrediction.update({
        id: predictionId,
        listingType,
        listingPrice: price,
        listingCurrency: currency,
        isListed: true,
      });

      let listingId: string | undefined;

      switch (listingType) {
        case 'floor':
          // List as floor price (like NFT listing)
          listingId = await this.createFloorListing(prediction, price!, currency!);
          break;
        case 'auction':
          // List as auction
          listingId = await this.createAuctionListing(prediction, price!, currency!);
          break;
        case 'barter':
          // List as barter
          listingId = await this.createBarterListing(prediction);
          break;
      }

      return {
        success: true,
        listingId,
      };
    } catch (error) {
      console.error('Error listing prediction in Bazaar:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list prediction',
      };
    }
  }

  /**
   * Get predictions listed in Bazaar
   */
  async getListedPredictions(filters?: {
    listingType?: 'floor' | 'auction' | 'barter';
    limit?: number;
  }): Promise<any[]> {
    try {
      const filter: any = { isListed: { eq: true } };
      
      if (filters?.listingType) {
        filter.listingType = { eq: filters.listingType };
      }

      const result = await client.models.TMPrediction.list({ filter });
      return (result.data || []).slice(0, filters?.limit || 50);
    } catch (error) {
      console.error('Error getting listed predictions:', error);
      return [];
    }
  }

  /**
   * Purchase a listed prediction (floor price)
   */
  async purchaseListedPrediction(
    predictionId: string,
    buyerId: string,
    buyerAddress: string,
    paymentAmount: number,
    paymentCurrency: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const prediction = await this.getPrediction(predictionId);
      if (!prediction || !prediction.isListed) {
        return { success: false, error: 'Prediction not listed' };
      }

      if (prediction.listingType !== 'floor') {
        return { success: false, error: 'Prediction is not a floor listing' };
      }

      if (prediction.listingPrice !== paymentAmount || prediction.listingCurrency !== paymentCurrency) {
        return { success: false, error: 'Payment amount or currency mismatch' };
      }

      // Transfer prediction ownership (or create match)
      // For now, create a match with the buyer
      const matchResult = await TMPredictionService.matchPrediction({
        predictionId,
        matcherId: buyerId,
        matcherAddress: buyerAddress,
        side: 'for', // Buyer takes the prediction
        stakeAmount: paymentAmount,
        stakeCurrency: paymentCurrency,
      });

      if (!matchResult.success) {
        return matchResult;
      }

      // Mark as purchased
      await client.models.TMPrediction.update({
        id: predictionId,
        isListed: false,
        listingType: 'none',
      });

      return {
        success: true,
        txHash: `purchase_${Date.now()}`,
      };
    } catch (error) {
      console.error('Error purchasing prediction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to purchase prediction',
      };
    }
  }

  /**
   * Create floor listing (like NFT)
   */
  private async createFloorListing(
    prediction: any,
    price: number,
    currency: string
  ): Promise<string> {
    // Create listing similar to NFT listing
    // This would integrate with OnChainNFTShopService
    const listingId = `pred_floor_${prediction.id}`;
    return listingId;
  }

  /**
   * Create auction listing
   */
  private async createAuctionListing(
    prediction: any,
    startingBid: number,
    currency: string
  ): Promise<string> {
    // Create auction for the prediction
    const auctionResult = await BazaarAuctionService.createAuction({
      auctionType: 'single',
      chain: 'cardano', // Default, could be determined from prediction
      sellerAddress: prediction.creatorAddress,
      startingBid,
      currency,
      // Prediction is the "asset" being auctioned
      assetId: prediction.id,
      policyId: 'prediction', // Special policy for predictions
    });

    if (auctionResult.success && auctionResult.auctionId) {
      return auctionResult.auctionId;
    }

    throw new Error('Failed to create auction');
  }

  /**
   * Create barter listing
   */
  private async createBarterListing(prediction: any): Promise<string> {
    // Create barter listing
    // This would integrate with BarterService
    const barterId = `pred_barter_${prediction.id}`;
    return barterId;
  }

  /**
   * Get prediction by ID
   */
  private async getPrediction(predictionId: string): Promise<any> {
    try {
      const result = await client.models.TMPrediction.get({ id: predictionId });
      return result.data;
    } catch (error) {
      console.error('Error getting prediction:', error);
      return null;
    }
  }
}

export default BazaarPredictionIntegration.getInstance();

