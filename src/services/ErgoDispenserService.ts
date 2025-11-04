/**
 * ErgoDispenserService - ERGO-specific dispenser for airdrops and Active Sign
 * 
 * Handles:
 * - ERG PY token minting (Active Sign)
 * - ERG CO token minting (high-value airdrops)
 * - Front-to-back queue processing (24h active first)
 * - ErgoScript contract interactions
 */

import ErgoBlockchainService from './ErgoBlockchainService';

export interface ErgoActiveSignResult {
  success: boolean;
  ergPyTokens: number;
  transactionHash?: string;
  queuePosition: number;
  error?: string;
}

export interface ErgoAirdropResult {
  success: boolean;
  ergCoTokens: number;
  recipients: number;
  transactionHash?: string;
  totalValue: number;
  error?: string;
}

export interface ErgoQueueStatus {
  queueLength: number;
  yourPosition: number;
  isIn24HourWindow: boolean;
  ergPyBalance: number;
  ergCoBalance: number;
}

export interface TrophyMintParams {
  userId: string;
  trophyId: string;
  walletAddress: string;
  qpUsed: number;
  coBurned: number;
  trophyName: string;
  trophyDescription: string;
  trophyIcon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface TrophyMintResult {
  success: boolean;
  txHash?: string;
  error?: string;
}

class ErgoDispenserService {
  private static instance: ErgoDispenserService;
  private readonly ERG_PY_MINT_AMOUNT = 1;
  private readonly ERG_CO_MINT_THRESHOLD = 2000; // 2k ADA value in ERG
  private readonly WINDOW_DURATION_HOURS = 24;
  
  private constructor() {}
  
  public static getInstance(): ErgoDispenserService {
    if (!ErgoDispenserService.instance) {
      ErgoDispenserService.instance = new ErgoDispenserService();
    }
    return ErgoDispenserService.instance;
  }
  
  /**
   * Sign Active - Mint ERG PY tokens
   */
  async signActive(playerAddress: string, secretSignature: string): Promise<ErgoActiveSignResult> {
    try {
      // Validate signature
      if (!secretSignature || secretSignature.length < 64) {
        return {
          success: false,
          ergPyTokens: 0,
          queuePosition: -1,
          error: 'Invalid signature'
        };
      }
      
      // Check if player is in 24-hour window
      const isInWindow = await this.isIn24HourWindow(playerAddress);
      if (!isInWindow) {
        return {
          success: false,
          ergPyTokens: 0,
          queuePosition: -1,
          error: 'Not in 24-hour window'
        };
      }
      
      // Mint ERG PY tokens using ErgoScript contract
      const txHash = await this.mintErgPy(playerAddress, this.ERG_PY_MINT_AMOUNT);
      
      if (!txHash) {
        return {
          success: false,
          ergPyTokens: 0,
          queuePosition: -1,
          error: 'Failed to mint ERG PY tokens'
        };
      }
      
      // Add to ERGO queue (front priority for 24h active)
      const queuePosition = await this.addToErgoQueue(playerAddress);
      
      return {
        success: true,
        ergPyTokens: this.ERG_PY_MINT_AMOUNT,
        transactionHash: txHash,
        queuePosition
      };
    } catch (error) {
      console.error('Error signing Active on ERGO:', error);
      return {
        success: false,
        ergPyTokens: 0,
        queuePosition: -1,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Create Airdrop - Mint ERG CO tokens for high-value airdrops
   */
  async createAirdrop(creatorAddress: string, recipients: Array<{
    address: string;
    amount: number;
  }>, totalValue: number): Promise<ErgoAirdropResult> {
    try {
      // Calculate ERG CO tokens (2k ADA value = 1 CO)
      // Convert total value to ERG equivalent
      const ergValue = await this.convertAdaValueToErg(totalValue);
      const coTokens = Math.floor(ergValue / this.ERG_CO_MINT_THRESHOLD);
      
      if (coTokens > 0) {
        // Mint ERG CO tokens using ErgoScript contract
        const txHash = await this.mintErgCo(creatorAddress, coTokens);
        
        if (!txHash) {
          return {
            success: false,
            ergCoTokens: 0,
            recipients: recipients.length,
            totalValue,
            error: 'Failed to mint ERG CO tokens'
          };
        }
        
        // Distribute airdrop
        await this.distributeAirdrop(recipients);
        
        return {
          success: true,
          ergCoTokens: coTokens,
          recipients: recipients.length,
          transactionHash: txHash,
          totalValue
        };
      }
      
      return {
        success: true,
        ergCoTokens: 0,
        recipients: recipients.length,
        totalValue,
        error: 'Airdrop value below 2k ADA threshold'
      };
    } catch (error) {
      console.error('Error creating ERGO airdrop:', error);
      return {
        success: false,
        ergCoTokens: 0,
        recipients: recipients.length,
        totalValue,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Mint ERG PY tokens using ErgoScript contract
   */
  private async mintErgPy(playerAddress: string, amount: number): Promise<string> {
    try {
      // Call ErgoScript contract via API
      const response = await fetch('https://api.ergoplatform.com/api/v1/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [{
            address: playerAddress,
            value: amount,
            assets: [{
              tokenId: 'ERG_PY_TOKEN_ID', // ERG PY token ID
              amount: amount
            }]
          }],
          fee: 1000000 // 0.001 ERG
        })
      });
      
      const result = await response.json();
      return result.txId;
    } catch (error) {
      console.error('Error minting ERG PY:', error);
      return '';
    }
  }
  
  /**
   * Mint ERG CO tokens using ErgoScript contract
   */
  private async mintErgCo(creatorAddress: string, amount: number): Promise<string> {
    try {
      // Call ErgoScript contract via API
      const response = await fetch('https://api.ergoplatform.com/api/v1/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [{
            address: creatorAddress,
            value: amount,
            assets: [{
              tokenId: 'ERG_CO_TOKEN_ID', // ERG CO token ID
              amount: amount
            }]
          }],
          fee: 1000000 // 0.001 ERG
        })
      });
      
      const result = await response.json();
      return result.txId;
    } catch (error) {
      console.error('Error minting ERG CO:', error);
      return '';
    }
  }
  
  /**
   * Add player to ERGO queue (front priority for 24h active)
   */
  private async addToErgoQueue(playerAddress: string): Promise<number> {
    try {
      // Call queue contract
      const response = await fetch('https://api.ergoplatform.com/api/v1/ergo-queue/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          address: playerAddress,
          priority: 'front' // 24h active priority
        })
      });
      
      const result = await response.json();
      return result.queuePosition || 0;
    } catch (error) {
      console.error('Error adding to ERGO queue:', error);
      return 0;
    }
  }
  
  /**
   * Distribute airdrop to recipients
   */
  private async distributeAirdrop(recipients: Array<{ address: string; amount: number }>): Promise<void> {
    try {
      // Use ErgoBlockchainService for batch distribution
      const ergoService = ErgoBlockchainService;
      await ergoService.executeBatchAirdrop(
        'creator-address', // Would be actual creator address
        recipients.map(r => ({
          address: r.address,
          amount: r.amount
        }))
      );
    } catch (error) {
      console.error('Error distributing airdrop:', error);
    }
  }
  
  /**
   * Convert ADA value to ERG equivalent
   */
  private async convertAdaValueToErg(adaValue: number): Promise<number> {
    try {
      // Get current ADA/ERG price from oracle
      const adaPrice = await this.getAdaPrice();
      const ergPrice = await this.getErgPrice();
      
      // Convert ADA value to ERG equivalent
      const adaValueUSD = adaValue * adaPrice;
      const ergEquivalent = adaValueUSD / ergPrice;
      
      return ergEquivalent;
    } catch (error) {
      console.error('Error converting ADA to ERG:', error);
      return adaValue; // Fallback
    }
  }
  
  /**
   * Get ADA price from oracle
   */
  private async getAdaPrice(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=cardano&vs_currencies=usd');
      const data = await response.json();
      return data.cardano.usd;
    } catch (error) {
      console.error('Error getting ADA price:', error);
      return 0.5; // Fallback price
    }
  }
  
  /**
   * Get ERG price from oracle
   */
  private async getErgPrice(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ergo&vs_currencies=usd');
      const data = await response.json();
      return data.ergo.usd;
    } catch (error) {
      console.error('Error getting ERG price:', error);
      return 1.5; // Fallback price
    }
  }
  
  /**
   * Check if player is in 24-hour window
   */
  private async isIn24HourWindow(playerAddress: string): Promise<boolean> {
    try {
      // Get last active time from contract
      const response = await fetch(`https://api.ergoplatform.com/api/v1/players/${playerAddress}`);
      const data = await response.json();
      
      const lastActive = new Date(data.lastActive);
      const now = new Date();
      const hoursDiff = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60);
      
      return hoursDiff <= this.WINDOW_DURATION_HOURS;
    } catch (error) {
      console.error('Error checking 24-hour window:', error);
      return false;
    }
  }
  
  /**
   * Get ERGO queue status
   */
  async getQueueStatus(playerAddress: string): Promise<ErgoQueueStatus> {
    try {
      const response = await fetch(`https://api.ergoplatform.com/api/v1/ergo-queue/status/${playerAddress}`);
      const data = await response.json();
      
      return {
        queueLength: data.queueLength || 0,
        yourPosition: data.yourPosition || -1,
        isIn24HourWindow: data.isIn24HourWindow || false,
        ergPyBalance: data.ergPyBalance || 0,
        ergCoBalance: data.ergCoBalance || 0
      };
    } catch (error) {
      console.error('Error getting ERGO queue status:', error);
      return {
        queueLength: 0,
        yourPosition: -1,
        isIn24HourWindow: false,
        ergPyBalance: 0,
        ergCoBalance: 0
      };
    }
  }

  /**
   * Mint Trophy NFT via Dispenser (Check-out)
   * Mints trophy NFT on ERGO blockchain, burns CO tokens
   */
  async mintTrophyNFT(params: TrophyMintParams): Promise<TrophyMintResult> {
    try {
      // Create NFT metadata for trophy
      const nftMetadata = {
        name: params.trophyName,
        description: params.trophyDescription,
        image: params.trophyIcon,
        attributes: {
          rarity: params.rarity,
          qpUsed: params.qpUsed,
          coBurned: params.coBurned,
          trophyId: params.trophyId,
          mintedAt: new Date().toISOString(),
        },
      };

      // Mint NFT via ErgoScript contract
      const response = await fetch('https://api.ergoplatform.com/api/v1/nfts/mint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientAddress: params.walletAddress,
          metadata: nftMetadata,
          policyId: 'TROPHY_POLICY_ID', // Trophy policy ID
          burnCoAmount: params.coBurned, // Burn CO tokens
          coTokenId: 'ERG_CO_TOKEN_ID',
        }),
      });

      if (!response.ok) {
        return {
          success: false,
          error: `Failed to mint trophy: ${response.statusText}`,
        };
      }

      const result = await response.json();

      return {
        success: true,
        txHash: result.txId,
      };
    } catch (error) {
      console.error('Error minting trophy NFT:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint trophy NFT',
      };
    }
  }
}

export default ErgoDispenserService;
