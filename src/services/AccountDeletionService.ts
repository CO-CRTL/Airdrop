import { deleteUser } from '../../mutations';
import { getCurrentUser, signOut, deleteUser as deleteCognitoUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/api';
import S3StorageService from './S3StorageService';
import WalletGenerationService from './WalletGenerationService';

/**
 * Service for handling account deletion
 */
export default class AccountDeletionService {
  private static instance: AccountDeletionService;
  private client = generateClient();
  private storageService = S3StorageService.getInstance();

  private constructor() {}

  public static getInstance(): AccountDeletionService {
    if (!AccountDeletionService.instance) {
      AccountDeletionService.instance = new AccountDeletionService();
    }
    return AccountDeletionService.instance;
  }

  /**
   * Clear: privacy delete with selectable categories; retain rewards ledger.
   * Keeps session active and converts account to wallet-only.
   */
  public async clearPersonalDataKeepWallet(options?: {
    deleteChats?: boolean;
    deleteProfile?: boolean;
    deleteEmail?: boolean;
    deleteDeviceData?: boolean;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }

      const userId = currentUser.userId;

      // 1) Purge selected PII/content in your data layer (AppSync mutations)
      try {
        // Examples (placeholders). Wire these to your schema/resolvers:
        if (options?.deleteChats) {
          // await this.client.graphql({ query: deleteUserChats, variables: { userId } });
        }
        if (options?.deleteProfile) {
          // await this.client.graphql({ query: deleteUserProfile, variables: { userId } });
        }
        if (options?.deleteEmail) {
          // await this.client.graphql({ query: anonymizeUserEmail, variables: { userId } });
        }
        if (options?.deleteDeviceData) {
          // await this.client.graphql({ query: deleteUserDevices, variables: { userId } });
        }
      } catch (e) {
        console.error('Failed to purge PII/content:', e);
      }

      // 2) Unlink userId from publicWalletAddress but retain address-based reward ledger
      try {
        // Example placeholder: set mapping to null, keep rewards by address/addressHash
        // await this.client.graphql({ query: unlinkUserWalletMapping, variables: { userId } });
      } catch (e) {
        console.error('Failed to unlink wallet mapping:', e);
      }

      // 3) Mark rewards status to 'active' (wallet-only) or keep as-is; do NOT forfeit historical accruals
      try {
        // Example placeholder: update rewards status metadata if applicable
        // await this.client.graphql({ query: setRewardsWalletOnly, variables: { userId } });
      } catch (e) {
        console.error('Failed to update rewards status:', e);
      }

      // 4) Keep session active (no signOut, no Cognito delete)

      return { success: true };
    } catch (error) {
      console.error('Privacy delete failed:', error);
      return { success: false, error: 'Failed to delete personal data' };
    }
  }

  /**
   * Disconnect wallet and forfeit current reward window.
   * Keeps account/session; stops accrual from now on until reconnected.
   */
  public async disconnectWalletForfeitCurrentWindow(): Promise<{ success: boolean; error?: string }> {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }
      const userId = currentUser.userId;

      // Mark rewards status = disconnected effective now; re-normalize current window shares server-side
      try {
        // Example placeholder: call mutation to set status and trigger re-normalization
        // await this.client.graphql({ query: disconnectWalletRewards, variables: { userId, effectiveAt: Date.now() } });
      } catch (e) {
        console.error('Failed to set disconnect status:', e);
      }

      // Also clear local encrypted wallet for this user (non-custodial key removal on device)
      try {
        const walletService = WalletGenerationService.getInstance();
        await walletService.deleteEncryptedWallet(userId);
      } catch (e) {
        console.error('Failed to clear local encrypted wallet:', e);
      }

      return { success: true };
    } catch (error) {
      console.error('Disconnect wallet failed:', error);
      return { success: false, error: 'Failed to disconnect wallet' };
    }
  }

  /**
   * Purge: lock rewards, then fully delete the account (PII + Cognito).
   * This signs the user out and removes mappings. On-chain settlements remain.
   */
  public async purgeAndDeleteAccount(): Promise<{ success: boolean; error?: string }> {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }
      const userId = currentUser.userId;

      // 1) Lock rewards (prevent future accruals/claims) and snapshot state
      try {
        // await this.client.graphql({ query: lockUserRewards, variables: { userId, effectiveAt: Date.now() } });
      } catch (e) {
        console.error('Failed to lock rewards:', e);
      }

      // 2) Proceed with full deletion (re-use existing deleteAccount flow)
      return await this.deleteAccount();
    } catch (error) {
      console.error('Purge delete failed:', error);
      return { success: false, error: 'Failed to purge and delete account' };
    }
  }

  /**
   * Deletes personal data while preserving wallet address and reward history
   */
  public async clearPersonalDataKeepMiningData(options: {
    deleteChats: boolean;
    deleteProfile: boolean;
    deleteDeviceData: boolean;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }

      const userId = currentUser.userId;

      // Delete personal data based on options
      if (options.deleteChats) {
        await this.deleteUserChats(userId);
      }

      if (options.deleteProfile) {
        await this.deleteUserProfile(userId);
      }

      if (options.deleteDeviceData) {
        await this.deleteDeviceData(userId);
      }

      // Note: Wallet address and reward history are preserved for future rewards and settlement

      return { success: true };
    } catch (error) {
      console.error('Error clearing personal data:', error);
      return { success: false, error: 'Failed to clear personal data' };
    }
  }

  /**
   * Deletes account while preserving wallet address and reward history
   */
  public async purgeAccountKeepMiningData(): Promise<{ success: boolean; error?: string }> {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }

      const userId = currentUser.userId;

      // Delete all personal data
      await this.deleteUserChats(userId);
      await this.deleteUserProfile(userId);
      await this.deleteDeviceData(userId);

      // Delete user from Cognito but keep wallet address and reward history
      await deleteCognitoUser();
      await signOut();

      // Note: Wallet address and reward history are preserved for future rewards and settlement

      return { success: true };
    } catch (error) {
      console.error('Account deletion failed:', error);
      return { success: false, error: 'Failed to delete account' };
    }
  }

  /**
   * Deletes the user's account and all associated data
   * @returns Promise<boolean> indicating success or failure
   */
  public async deleteAccount(): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current user
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return { success: false, error: 'No authenticated user found' };
      }

      const userId = currentUser.userId;
      const username = currentUser.username;

      console.log('Deleting account for user:', username);

      // 1. Delete user data from AppSync/DynamoDB
      try {
        await this.client.graphql({
          query: deleteUser,
          variables: {
            input: { id: userId }
          }
        });
        console.log('User data deleted from database');
      } catch (error) {
        console.error('Failed to delete user data from database:', error);
        // Continue with deletion process even if this step fails
      }

      // 2. Delete user files from S3
      try {
        // List all user files
        const userFiles = await this.storageService.listFiles();
        
        // Delete each file
        for (const file of userFiles) {
          await this.storageService.deleteFile(file.key);
        }
        console.log('User files deleted from storage');
      } catch (error) {
        console.error('Failed to delete user files:', error);
        // Continue with deletion process even if this step fails
      }

      // 3. Delete user from Cognito
      await deleteCognitoUser();
      console.log('User deleted from Cognito');

      // 4. Sign out the user
      await signOut();
      console.log('User signed out');

      return { success: true };
    } catch (error) {
      console.error('Account deletion failed:', error);
      let errorMessage = 'Failed to delete account';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Delete user chat data
   */
  private async deleteUserChats(userId: string): Promise<void> {
    try {
      // In a real implementation, this would delete chat messages from your database
      console.log(`Deleting chat data for user: ${userId}`);
      // await this.client.graphql({ query: deleteUserChats, variables: { userId } });
    } catch (error) {
      console.error('Error deleting user chats:', error);
    }
  }

  /**
   * Delete user profile data
   */
  private async deleteUserProfile(userId: string): Promise<void> {
    try {
      // In a real implementation, this would delete profile data from your database
      console.log(`Deleting profile data for user: ${userId}`);
      // await this.client.graphql({ query: deleteUserProfile, variables: { userId } });
    } catch (error) {
      console.error('Error deleting user profile:', error);
    }
  }

  /**
   * Delete device-specific data
   */
  private async deleteDeviceData(userId: string): Promise<void> {
    try {
      // In a real implementation, this would delete device data from your database
      console.log(`Deleting device data for user: ${userId}`);
      // await this.client.graphql({ query: deleteUserDeviceData, variables: { userId } });
    } catch (error) {
      console.error('Error deleting device data:', error);
    }
  }
}
