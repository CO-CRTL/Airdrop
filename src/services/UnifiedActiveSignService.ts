/**
 * UnifiedActiveSignService - Coordinates Active Sign across Cardano and ERGO
 * 
 * Provides unified interface for:
 * - Active Sign on Cardano (ADA PY) or ERGO (ERG PY)
 * - Airdrop creation with CO token minting
 * - Queue status across both chains
 * - User choice between chains
 * - ADA+IAG and ERG+IAG support for airdrops (default)
 */

import CardanoActiveSignService from './CardanoActiveSignService';
import ErgoDispenserService from './ErgoDispenserService';
import IAGSettlementService from './IAGSettlementService';

export interface UnifiedActiveSignResult {
  success: boolean;
  tokensMinted: {
    ada: { py: number };
    erg: { py: number };
  };
  transactionHashes: {
    ada?: string;
    erg?: string;
  };
  queuePositions: {
    ada: number;
    erg: number;
  };
  chain: 'ada' | 'erg' | 'both';
  error?: string;
}

export interface UnifiedAirdropResult {
  success: boolean;
  tokensMinted: {
    ada: { co: number };
    erg: { co: number };
  };
  recipients: number;
  totalValue: number;
  chain: 'ada' | 'erg' | 'ada+iag' | 'erg+iag' | 'both';
  transactionHashes: {
    ada?: string;
    erg?: string;
    iag?: string; // IAG transaction hash
    settlement?: string; // Settlement hash on Layer 1
  };
  routedThroughIAG?: boolean;
  error?: string;
}

export interface UnifiedQueueStatus {
  ada: {
    queueLength: number;
    yourPosition: number;
    isIn24HourWindow: boolean;
    pyBalance: number;
    coBalance: number;
  };
  erg: {
    queueLength: number;
    yourPosition: number;
    isIn24HourWindow: boolean;
    pyBalance: number;
    coBalance: number;
  };
}

class UnifiedActiveSignService {
  private static instance: UnifiedActiveSignService;
  private cardanoService: typeof CardanoActiveSignService;
  private ergoService: typeof ErgoDispenserService;
  private iagSettlementService: typeof IAGSettlementService;
  
  private constructor() {
    this.cardanoService = CardanoActiveSignService.getInstance();
    this.ergoService = ErgoDispenserService.getInstance();
    this.iagSettlementService = IAGSettlementService.getInstance();
  }
  
  public static getInstance(): UnifiedActiveSignService {
    if (!UnifiedActiveSignService.instance) {
      UnifiedActiveSignService.instance = new UnifiedActiveSignService();
    }
    return UnifiedActiveSignService.instance;
  }
  
  /**
   * Sign Active on selected chain(s)
   */
  async signActive(
    playerAddress: string,
    secretSignature: string,
    chain: 'ada' | 'erg' | 'both'
  ): Promise<UnifiedActiveSignResult> {
    try {
      const results: any = {
        tokensMinted: { ada: { py: 0 }, erg: { py: 0 } },
        transactionHashes: {},
        queuePositions: { ada: -1, erg: -1 },
        chain
      };
      
      if (chain === 'ada' || chain === 'both') {
        // Sign Active on Cardano
        const adaResult = await this.cardanoService.signActive(playerAddress, secretSignature);
        
        if (adaResult.success) {
          results.tokensMinted.ada.py = adaResult.adaPyTokens;
          results.transactionHashes.ada = adaResult.transactionHash;
          results.queuePositions.ada = adaResult.queuePosition;
        } else {
          results.error = `Cardano sign failed: ${adaResult.error}`;
          results.success = false;
        }
      }
      
      if (chain === 'erg' || chain === 'both') {
        // Sign Active on ERGO
        const ergResult = await this.ergoService.signActive(playerAddress, secretSignature);
        
        if (ergResult.success) {
          results.tokensMinted.erg.py = ergResult.ergPyTokens;
          results.transactionHashes.erg = ergResult.transactionHash;
          results.queuePositions.erg = ergResult.queuePosition;
        } else {
          results.error = `ERGO sign failed: ${ergResult.error}`;
          results.success = false;
        }
      }
      
      // Determine overall success
      if (chain === 'both') {
        results.success = results.transactionHashes.ada && results.transactionHashes.erg;
      } else {
        results.success = chain === 'ada' ? !!results.transactionHashes.ada : !!results.transactionHashes.erg;
      }
      
      return results;
    } catch (error) {
      console.error('Error in unified Active Sign:', error);
      return {
        success: false,
        tokensMinted: { ada: { py: 0 }, erg: { py: 0 } },
        transactionHashes: {},
        queuePositions: { ada: -1, erg: -1 },
        chain,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Create airdrop on selected chain
   * Supports ADA+IAG and ERG+IAG (default for airdrops)
   */
  async createAirdrop(
    creatorAddress: string,
    recipients: Array<{ address: string; amount: number }>,
    totalValue: number,
    chain: 'ada' | 'erg' | 'ada+iag' | 'erg+iag' | 'both',
    userId?: string
  ): Promise<UnifiedAirdropResult> {
    try {
      const results: any = {
        tokensMinted: { ada: { co: 0 }, erg: { co: 0 } },
        recipients: recipients.length,
        totalValue,
        chain,
        transactionHashes: {},
        routedThroughIAG: false
      };

      // Handle ADA+IAG or ERG+IAG (default for airdrops)
      if (chain === 'ada+iag' || chain === 'erg+iag') {
        // Initialize IAG settlement if userId provided
        if (userId) {
          const settlementChain = chain === 'ada+iag' ? 'ada' : 'erg';
          await this.iagSettlementService.initializeIAGSettlement(
            userId,
            settlementChain,
            true // Use IAG
          );
        }

        // Process airdrop through IAG settlement
        const iagResult = await this.iagSettlementService.processTransactionWithIAG(
          userId || creatorAddress,
          'airdrop',
          {
            chain,
            recipients,
            totalValue,
            creatorAddress,
          }
        );

        if (iagResult.success) {
          results.transactionHashes.iag = iagResult.iagTransactionHash;
          results.transactionHashes.settlement = iagResult.settlementHash;
          results.transactionHashes[chain === 'ada+iag' ? 'ada' : 'erg'] = iagResult.settlementHash;
          results.routedThroughIAG = true;
          
          // Update token minted counts (simulated - in production would come from actual chain)
          if (chain === 'ada+iag') {
            results.tokensMinted.ada.co = totalValue;
          } else {
            results.tokensMinted.erg.co = totalValue;
          }
        } else {
          results.error = `IAG airdrop failed: ${iagResult.error}`;
          results.success = false;
        }

        results.success = iagResult.success;
        return results;
      }
      
      // Handle direct chain airdrops (ADA, ERG, or both)
      if (chain === 'ada' || chain === 'both') {
        // Create airdrop on Cardano
        const adaResult = await this.cardanoService.createAirdrop(creatorAddress, recipients, totalValue);
        
        if (adaResult.success) {
          results.tokensMinted.ada.co = adaResult.adaCoTokens;
          results.transactionHashes.ada = adaResult.transactionHash;
        } else {
          results.error = `Cardano airdrop failed: ${adaResult.error}`;
          results.success = false;
        }
      }
      
      if (chain === 'erg' || chain === 'both') {
        // Create airdrop on ERGO
        const ergResult = await this.ergoService.createAirdrop(creatorAddress, recipients, totalValue);
        
        if (ergResult.success) {
          results.tokensMinted.erg.co = ergResult.ergCoTokens;
          results.transactionHashes.erg = ergResult.transactionHash;
        } else {
          results.error = `ERGO airdrop failed: ${ergResult.error}`;
          results.success = false;
        }
      }
      
      // Determine overall success
      if (chain === 'both') {
        results.success = results.transactionHashes.ada && results.transactionHashes.erg;
      } else {
        results.success = chain === 'ada' ? !!results.transactionHashes.ada : !!results.transactionHashes.erg;
      }
      
      return results;
    } catch (error) {
      console.error('Error in unified airdrop:', error);
      return {
        success: false,
        tokensMinted: { ada: { co: 0 }, erg: { co: 0 } },
        recipients: recipients.length,
        totalValue,
        chain,
        transactionHashes: {},
        routedThroughIAG: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Get unified queue status across both chains
   */
  async getUnifiedQueueStatus(playerAddress: string): Promise<UnifiedQueueStatus> {
    try {
      const [adaStatus, ergStatus] = await Promise.all([
        this.cardanoService.getQueueStatus(playerAddress),
        this.ergoService.getQueueStatus(playerAddress)
      ]);
      
      return {
        ada: {
          queueLength: adaStatus.queueLength,
          yourPosition: adaStatus.yourPosition,
          isIn24HourWindow: adaStatus.isIn24HourWindow,
          pyBalance: adaStatus.adaPyBalance,
          coBalance: adaStatus.adaCoBalance
        },
        erg: {
          queueLength: ergStatus.queueLength,
          yourPosition: ergStatus.yourPosition,
          isIn24HourWindow: ergStatus.isIn24HourWindow,
          pyBalance: ergStatus.ergPyBalance,
          coBalance: ergStatus.ergCoBalance
        }
      };
    } catch (error) {
      console.error('Error getting unified queue status:', error);
      return {
        ada: {
          queueLength: 0,
          yourPosition: -1,
          isIn24HourWindow: false,
          pyBalance: 0,
          coBalance: 0
        },
        erg: {
          queueLength: 0,
          yourPosition: -1,
          isIn24HourWindow: false,
          pyBalance: 0,
          coBalance: 0
        }
      };
    }
  }
  
  /**
   * Get recommended chain based on user profile
   */
  getRecommendedChain(userProfile: {
    isNewcomer: boolean;
    isIn24HourWindow: boolean;
    adaPyBalance: number;
    ergPyBalance: number;
  }): 'ada' | 'erg' {
    if (userProfile.isNewcomer) {
      // Newcomers should use Cardano (back-to-front queue)
      return 'ada';
    }
    
    if (userProfile.isIn24HourWindow) {
      // 24h active should use ERGO (front-to-back queue)
      return 'erg';
    }
    
    // Default to cheapest (ERGO is 800x cheaper)
    return 'erg';
  }
}

export default UnifiedActiveSignService.getInstance();
