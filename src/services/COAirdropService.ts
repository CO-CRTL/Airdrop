/**
 * CO Airdrop Service
 * Handles CO token minting through airdrops with 2k ADA value requirement
 * 
 * Rules:
 * - 1 CO minted per airdrop transaction
 * - CO only minted when airdrop value >= 2k ADA
 * - Multiple coins to multiple wallets OR 1 coin to 1000+ wallets
 * - CO value = 2,000 ADA (prevents gaming)
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface COAirdropRequest {
  donatorAddress: string;
  tokens: Array<{
    policyId: string;
    assetName: string;
    quantity: number;
    adaValue: number; // ADA value of this token
  }>;
  recipientCount: number;
  totalAdaValue: number; // Total ADA value of the airdrop
}

export interface COAirdropResult {
  success: boolean;
  coMinted: boolean;
  coAmount: number;
  transactionHash?: string;
  error?: string;
}

class COAirdropService {
  private static instance: COAirdropService;
  private readonly CO_ADA_VALUE = 2000; // 1 CO = 2,000 ADA
  private readonly PARTY_THRESHOLD = 7; // 7+ CO minted in an hour triggers party

  private constructor() {}

  public static getInstance(): COAirdropService {
    if (!COAirdropService.instance) {
      COAirdropService.instance = new COAirdropService();
    }
    return COAirdropService.instance;
  }

  /**
   * Process airdrop and mint CO if requirements are met
   */
  public async processAirdrop(request: COAirdropRequest): Promise<COAirdropResult> {
    try {
      // Check if airdrop meets CO minting requirements
      const meetsCORequirements = this.checkCORequirements(request);
      
      if (!meetsCORequirements) {
        // Process airdrop without CO minting
        const transactionHash = await this.processRegularAirdrop(request);
        
        return {
          success: true,
          coMinted: false,
          coAmount: 0,
          transactionHash
        };
      }

      // Process airdrop with CO minting
      const result = await this.processCOAirdrop(request);
      
      // Check for party trigger (7+ CO minted in last hour)
      await this.checkPartyTrigger();
      
      return result;
    } catch (error) {
      console.error('Error processing CO airdrop:', error);
      return {
        success: false,
        coMinted: false,
        coAmount: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Check if airdrop meets CO minting requirements
   */
  private checkCORequirements(request: COAirdropRequest): boolean {
    // Must have 2k+ ADA value
    if (request.totalAdaValue < this.CO_ADA_VALUE) {
      return false;
    }

    // Must be either:
    // 1. Multiple coins to multiple wallets
    // 2. 1 coin to 1000+ wallets
    const hasMultipleCoins = request.tokens.length > 1;
    const hasManyRecipients = request.recipientCount >= 1000;
    
    return hasMultipleCoins || hasManyRecipients;
  }

  /**
   * Process airdrop with CO minting
   */
  private async processCOAirdrop(request: COAirdropRequest): Promise<COAirdropResult> {
    try {
      // Calculate CO amount to mint (1 CO per transaction)
      const coAmount = 1;
      
      // Create airdrop transaction
      const airdropTransaction = await client.models.AirdropClaim.create({
        userId: 'system', // System-generated airdrop
        amount: coAmount,
        status: 'pending',
        burnMode: 'ASSETS_ONLY', // CO is minted, not burned
        coBurnAmount: 0,
        totalFeeAda: request.totalAdaValue,
        windowIds: [`co_airdrop_${Date.now()}`]
      });

      if (!airdropTransaction.data) {
        throw new Error('Failed to create airdrop transaction');
      }

      // Process the actual airdrop transaction
      const transactionHash = await this.submitAirdropTransaction(request);
      
      // Update airdrop claim with transaction hash
      await client.models.AirdropClaim.update({
        id: airdropTransaction.data.id,
        status: 'completed',
        transactionHash
      });

      // Record CO minting event
      await this.recordCOMinting(coAmount, transactionHash);

      return {
        success: true,
        coMinted: true,
        coAmount,
        transactionHash
      };
    } catch (error) {
      console.error('Error processing CO airdrop:', error);
      throw error;
    }
  }

  /**
   * Process regular airdrop without CO minting
   */
  private async processRegularAirdrop(request: COAirdropRequest): Promise<string> {
    // Process the airdrop transaction without CO minting
    return await this.submitAirdropTransaction(request);
  }

  /**
   * Submit airdrop transaction to Cardano
   */
  private async submitAirdropTransaction(request: COAirdropRequest): Promise<string> {
    // Mock implementation - replace with actual Cardano transaction
    const transactionHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // In production, this would:
    // 1. Build the Cardano transaction
    // 2. Submit to Cardano network
    // 3. Return the actual transaction hash
    
    console.log(`Airdrop transaction submitted: ${transactionHash}`);
    return transactionHash;
  }

  /**
   * Record CO minting event for party tracking
   */
  private async recordCOMinting(amount: number, transactionHash: string): Promise<void> {
    try {
      // Record CO minting event for party system tracking
      await client.models.MiningReward.create({
        userId: 'system',
        date: new Date().toISOString().split('T')[0],
        baseReward: amount,
        boosterMultiplier: 1.0,
        bonusMultiplier: 1.0,
        finalReward: amount,
        circleOfTrustMembers: 0,
        bondsCount: 0,
        streakDays: 0,
        walletConnected: false,
        calculatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error recording CO minting:', error);
    }
  }

  /**
   * Check if party should be triggered (7+ CO minted in last hour)
   */
  private async checkPartyTrigger(): Promise<void> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      // Get CO minted in last hour
      const coMinted = await client.models.MiningReward.list({
        filter: {
          calculatedAt: { ge: oneHourAgo.toISOString() },
          finalReward: { gt: 0 }
        }
      });

      const totalCOMinted = coMinted.data?.reduce((sum, reward) => sum + (reward.finalReward || 0), 0) || 0;

      if (totalCOMinted >= this.PARTY_THRESHOLD) {
        // Trigger party notification
        await this.triggerPartyNotification();
      }
    } catch (error) {
      console.error('Error checking party trigger:', error);
    }
  }

  /**
   * Trigger party notification to wallets receiving airdrops
   */
  private async triggerPartyNotification(): Promise<void> {
    try {
      // Get wallets that received airdrops in the last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      const recentAirdrops = await client.models.AirdropClaim.list({
        filter: {
          createdAt: { ge: oneHourAgo.toISOString() },
          status: { eq: 'completed' }
        }
      });

      // Send party notification to all recipients
      for (const airdrop of recentAirdrops.data || []) {
        // In production, this would send actual notifications
        console.log(`Party notification sent to airdrop recipient: ${airdrop.userId}`);
      }
    } catch (error) {
      console.error('Error triggering party notification:', error);
    }
  }

  /**
   * Get CO minting statistics
   */
  public async getCOMintingStats(): Promise<{
    totalCOMinted: number;
    coMintedLastHour: number;
    coMintedToday: number;
  }> {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      // Get all CO minting records
      const allCO = await client.models.MiningReward.list({
        filter: {
          finalReward: { gt: 0 }
        }
      });

      const lastHourCO = await client.models.MiningReward.list({
        filter: {
          calculatedAt: { ge: oneHourAgo.toISOString() },
          finalReward: { gt: 0 }
        }
      });

      const todayCO = await client.models.MiningReward.list({
        filter: {
          calculatedAt: { ge: todayStart.toISOString() },
          finalReward: { gt: 0 }
        }
      });

      return {
        totalCOMinted: allCO.data?.reduce((sum, reward) => sum + (reward.finalReward || 0), 0) || 0,
        coMintedLastHour: lastHourCO.data?.reduce((sum, reward) => sum + (reward.finalReward || 0), 0) || 0,
        coMintedToday: todayCO.data?.reduce((sum, reward) => sum + (reward.finalReward || 0), 0) || 0
      };
    } catch (error) {
      console.error('Error getting CO minting stats:', error);
      return {
        totalCOMinted: 0,
        coMintedLastHour: 0,
        coMintedToday: 0
      };
    }
  }
}

export default COAirdropService;
