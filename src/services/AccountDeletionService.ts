import { deleteUser } from '../../mutations';
import { getCurrentUser, signOut, deleteUser as deleteCognitoUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/api';
import S3StorageService from './S3StorageService';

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
}
