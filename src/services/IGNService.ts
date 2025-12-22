/**
 * IGN Service
 * 
 * Manages In-Game Names (IGNs) with:
 * - Unlimited IGNs per wallet
 * - 1 free mint per epoch per wallet
 * - Display stack: $adahandle, @ign, <wallet>
 * - On-chain minting support
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import CloudSaveService from './CloudSaveService';
import RealTimeEpochService from './RealTimeEpochService';
import ADAHandleService from './ADAHandleService';
import CredentialMintingService from './CredentialMintingService';

export interface IGN {
  id: string;
  walletAddress: string;
  ign: string; // The IGN text
  displayType: '$' | '@' | 'wallet'; // Display format
  isActive: boolean; // Which one is currently displayed
  mintedAt: Date;
  epochMinted: number; // Track which epoch it was minted
  transactionHash?: string; // On-chain mint transaction
  adaHandle?: string; // If this is an adaHandle
}

export interface IGNDisplayStack {
  walletAddress: string;
  userId?: string;
  adaHandle?: string; // Top of stack if present
  igns: IGN[];
  activeDisplay: '$' | '@' | 'wallet'; // Which format to show
  displayOrder: Array<{ type: '$' | '@' | 'wallet'; id?: string }>; // Custom order
  lastUpdated: Date;
}

class IGNService {
  private static instance: IGNService;
  private readonly STORAGE_KEY_PREFIX = 'ign_';
  private readonly STACK_KEY_PREFIX = 'ign_stack_';
  private readonly MINT_HISTORY_KEY_PREFIX = 'ign_mint_history_';

  private constructor() {}

  public static getInstance(): IGNService {
    if (!IGNService.instance) {
      IGNService.instance = new IGNService();
    }
    return IGNService.instance;
  }

  /**
   * Get current Cardano epoch number
   */
  private getCurrentEpoch(): number {
    const epochService = RealTimeEpochService.getInstance();
    return epochService.getCurrentEpoch();
  }

  /**
   * Get last epoch a wallet minted an IGN
   */
  private async getLastMintEpoch(walletAddress: string): Promise<number | null> {
    try {
      const key = `${this.MINT_HISTORY_KEY_PREFIX}${walletAddress}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;
      
      const history = JSON.parse(data);
      return history.lastEpochMinted || null;
    } catch {
      return null;
    }
  }

  /**
   * Check if wallet can mint IGN this epoch
   */
  public async canMintThisEpoch(walletAddress: string): Promise<{
    canMint: boolean;
    lastEpochMinted?: number;
    currentEpoch: number;
    error?: string;
  }> {
    const currentEpoch = this.getCurrentEpoch();
    const lastEpoch = await this.getLastMintEpoch(walletAddress);

    if (lastEpoch === null) {
      return { canMint: true, currentEpoch };
    }

    if (lastEpoch === currentEpoch) {
      return {
        canMint: false,
        lastEpochMinted: lastEpoch,
        currentEpoch,
        error: 'Already minted this epoch. Wait for next epoch.',
      };
    }

    return { canMint: true, lastEpochMinted: lastEpoch, currentEpoch };
  }

  /**
   * Mint new IGN (1 free per epoch per wallet)
   */
  public async mintIGN(
    walletAddress: string,
    ign: string,
    userId?: string
  ): Promise<{ success: boolean; ign?: IGN; error?: string; transactionHash?: string }> {
    try {
      // Validate IGN
      if (!ign || ign.trim().length === 0) {
        return { success: false, error: 'IGN cannot be empty' };
      }

      if (ign.length > 50) {
        return { success: false, error: 'IGN must be 50 characters or less' };
      }

      // Check if can mint this epoch
      const canMint = await this.canMintThisEpoch(walletAddress);
      if (!canMint.canMint) {
        return { success: false, error: canMint.error };
      }

      // Mint on-chain (free for first per epoch)
      const currentEpoch = this.getCurrentEpoch();
      const mintResult = await this.mintOnChain(walletAddress, ign, currentEpoch);

      if (!mintResult.success) {
        return { success: false, error: mintResult.error };
      }

      // Create IGN record
      const ignRecord: IGN = {
        id: `ign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        walletAddress,
        ign: ign.trim(),
        displayType: '@',
        isActive: false, // Don't auto-activate, let user choose
        mintedAt: new Date(),
        epochMinted: currentEpoch,
        transactionHash: mintResult.transactionHash,
      };

      // Save IGN
      await this.saveIGN(ignRecord);

      // Update mint history
      await this.updateMintHistory(walletAddress, currentEpoch);

      // Update display stack
      const stack = await this.getDisplayStack(walletAddress);
      stack.igns.push(ignRecord);
      await this.saveDisplayStack(stack, userId);

      return {
        success: true,
        ign: ignRecord,
        transactionHash: mintResult.transactionHash,
      };
    } catch (error) {
      console.error('Error minting IGN:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint IGN',
      };
    }
  }

  /**
   * Mint on-chain (placeholder - integrate with actual blockchain service)
   */
  private async mintOnChain(
    walletAddress: string,
    ign: string,
    epoch: number
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const credentialService = CredentialMintingService.getInstance();
      const credentialData = {
        certificateNumber: `ign-${epoch}-${ign}`,
        recipientName: `@${ign}`,
        recipientWallet: walletAddress,
        issueDate: new Date().toISOString(),
        credentialType: 'authenticity' as const,
        issuer: 'IGN Registry',
        includeImage: false,
        metadata: {
          ign,
          epoch,
          mintedAt: new Date().toISOString(),
        },
      };

      const result = await credentialService.mintCredential({
        policyId: `ign_epoch_${epoch}`,
        recipientWallet: walletAddress,
        credentialData,
        mintedAs: 'nft',
      });

      if (!result.success || !(result.cardanoTxHash || result.ergoBackupTxHash)) {
        return {
          success: false,
          error: result.error || 'Failed to mint on-chain',
        };
      }

      return {
        success: true,
        transactionHash: result.cardanoTxHash || result.ergoBackupTxHash,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint on-chain',
      };
    }
  }

  /**
   * Save IGN to storage
   */
  private async saveIGN(ign: IGN): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${ign.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(ign));
    } catch (error) {
      console.error('Error saving IGN:', error);
    }
  }

  /**
   * Update mint history
   */
  private async updateMintHistory(walletAddress: string, epoch: number): Promise<void> {
    try {
      const key = `${this.MINT_HISTORY_KEY_PREFIX}${walletAddress}`;
      const history = {
        walletAddress,
        lastEpochMinted: epoch,
        lastUpdated: new Date().toISOString(),
      };
      await AsyncStorage.setItem(key, JSON.stringify(history));
    } catch (error) {
      console.error('Error updating mint history:', error);
    }
  }

  /**
   * Get display stack for wallet
   */
  public async getDisplayStack(walletAddress: string): Promise<IGNDisplayStack> {
    try {
      const key = `${this.STACK_KEY_PREFIX}${walletAddress}`;
      const data = await AsyncStorage.getItem(key);

      if (data) {
        const stack: IGNDisplayStack = JSON.parse(data);
        // Convert dates
        stack.igns = stack.igns.map(ign => ({
          ...ign,
          mintedAt: new Date(ign.mintedAt),
        }));
        stack.lastUpdated = new Date(stack.lastUpdated);
        return stack;
      }

      // Create default stack
      const adaHandleService = ADAHandleService.getInstance();
      const adaHandle = await adaHandleService.getFirstHandleForAddress(walletAddress);

      const defaultStack: IGNDisplayStack = {
        walletAddress,
        adaHandle: adaHandle || undefined,
        igns: [],
        activeDisplay: adaHandle ? '$' : 'wallet',
        displayOrder: adaHandle
          ? [{ type: '$' }, { type: '@' }, { type: 'wallet' }]
          : [{ type: '@' }, { type: 'wallet' }],
        lastUpdated: new Date(),
      };

      return defaultStack;
    } catch (error) {
      console.error('Error getting display stack:', error);
      // Return minimal default
      return {
        walletAddress,
        igns: [],
        activeDisplay: 'wallet',
        displayOrder: [{ type: 'wallet' }],
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Save display stack
   */
  public async saveDisplayStack(
    stack: IGNDisplayStack,
    userId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Always save locally (mobile/desktop)
      const key = `${this.STACK_KEY_PREFIX}${stack.walletAddress}`;
      await AsyncStorage.setItem(key, JSON.stringify(stack));

      // Only save to cloud if connected (web requires this)
      if (userId) {
        const cloudSaveService = CloudSaveService.getInstance();
        const isCloudEnabled = await cloudSaveService.isCloudSaveEnabled(userId);

        if (isCloudEnabled || Platform.OS !== 'web') {
          // Save to cloud (GCP, AWS, etc.)
          await this.saveToCloud(stack, userId);
        }
        // If web without OAuth, local save is sufficient (user will be warned if needed)
      }

      return { success: true };
    } catch (error) {
      console.error('Error saving display stack:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save display stack',
      };
    }
  }

  /**
   * Save to cloud storage
   */
  private async saveToCloud(stack: IGNDisplayStack, userId: string): Promise<void> {
    try {
      // TODO: Integrate with actual cloud storage service
      // This would save to GCP, AWS, etc. based on user's connected providers
      console.log('Saving IGN stack to cloud for user:', userId);
    } catch (error) {
      console.error('Error saving to cloud:', error);
      // Don't throw - local save is sufficient
    }
  }

  /**
   * Set active display type
   */
  public async setActiveDisplay(
    walletAddress: string,
    displayType: '$' | '@' | 'wallet',
    ignId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const stack = await this.getDisplayStack(walletAddress);

      // Validate display type
      if (displayType === '$' && !stack.adaHandle) {
        return { success: false, error: 'No adaHandle available' };
      }

      if (displayType === '@' && !ignId) {
        return { success: false, error: 'IGN ID required for @ display' };
      }

      // Update active display
      stack.activeDisplay = displayType;

      // Update IGN active status
      stack.igns.forEach(ign => {
        ign.isActive = ign.id === ignId;
      });

      await this.saveDisplayStack(stack);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set active display',
      };
    }
  }

  /**
   * Reorder display stack
   */
  public async reorderDisplayStack(
    walletAddress: string,
    newOrder: Array<{ type: '$' | '@' | 'wallet'; id?: string }>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const stack = await this.getDisplayStack(walletAddress);
      stack.displayOrder = newOrder;
      stack.lastUpdated = new Date();

      await this.saveDisplayStack(stack);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reorder display stack',
      };
    }
  }

  /**
   * Get display name based on active display stack
   */
  public async getDisplayName(walletAddress: string): Promise<string> {
    try {
      const stack = await this.getDisplayStack(walletAddress);

      // Check custom order first
      for (const item of stack.displayOrder) {
        if (item.type === '$' && stack.adaHandle) {
          return `$${stack.adaHandle}`;
        }
        if (item.type === '@') {
          const ign = stack.igns.find(i => i.id === item.id && i.isActive);
          if (ign) return `@${ign.ign}`;
        }
        if (item.type === 'wallet') {
          return this.formatWalletAddress(stack.walletAddress);
        }
      }

      // Default priority
      if (stack.adaHandle) return `$${stack.adaHandle}`;
      const activeIGN = stack.igns.find(i => i.isActive);
      if (activeIGN) return `@${activeIGN.ign}`;
      return this.formatWalletAddress(stack.walletAddress);
    } catch (error) {
      console.error('Error getting display name:', error);
      return this.formatWalletAddress(walletAddress);
    }
  }

  /**
   * Format wallet address for display
   */
  private formatWalletAddress(address: string): string {
    if (address.length <= 20) return address;
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  }

  /**
   * Get all IGNs for a wallet
   */
  public async getIGNs(walletAddress: string): Promise<IGN[]> {
    const stack = await this.getDisplayStack(walletAddress);
    return stack.igns;
  }

  /**
   * Mint adaHandle (integrate with adaHandle minting service)
   */
  public async mintAdaHandle(
    walletAddress: string,
    handle: string
  ): Promise<{ success: boolean; error?: string; transactionHash?: string }> {
    try {
      // TODO: Integrate with actual adaHandle minting service
      // This would call the adaHandle minting API/service
      
      // For now, return mock
      return {
        success: true,
        transactionHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint adaHandle',
      };
    }
  }
}

export default IGNService;

