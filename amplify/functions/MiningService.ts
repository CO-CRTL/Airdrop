import { Auth, API, graphqlOperation } from 'aws-amplify';
import AdService from './AdService';

interface UserBalance {
  userId: string;
  coBalance: number;
  lastMined: string;
  totalMined: number;
}

interface MiningResult {
  success: boolean;
  coEarned: number;
  newBalance: number;
  error?: string;
}

class MiningService {
  private static instance: MiningService;
  private readonly MINING_REWARD = 1.0; // CO per successful ad watch

  private constructor() {}

  public static getInstance(): MiningService {
    if (!MiningService.instance) {
      MiningService.instance = new MiningService();
    }
    return MiningService.instance;
  }

  /**
   * Core mining flow: Watch ad → Verify → Earn CO
   */
  public async mine(): Promise<MiningResult> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (!user) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Not authenticated' };
      }

      // Check if user already mined today
      const canMine = await this.canMineToday(user.username);
      if (!canMine) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Already mined today' };
      }

      // Show ad for verification
      const adService = AdService.getInstance();
      const adWatched = await adService.showRewardedAd();
      
      if (!adWatched) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Ad verification failed' };
      }

      // Award CO tokens
      const result = await this.awardCoins(user.username, this.MINING_REWARD);
      
      if (result.success) {
        console.log(`Mining successful: +${this.MINING_REWARD} CO`);
        return {
          success: true,
          coEarned: this.MINING_REWARD,
          newBalance: result.newBalance,
        };
      } else {
        return { success: false, coEarned: 0, newBalance: 0, error: result.error };
      }
    } catch (error) {
      console.error('Mining failed:', error);
      return { success: false, coEarned: 0, newBalance: 0, error: 'Mining failed' };
    }
  }

  /**
   * Get user's current CO balance
   */
  public async getBalance(): Promise<number> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (!user) return 0;

      const result = await API.graphql(graphqlOperation(`
        query GetUserBalance($userId: String!) {
          getUser(id: $userId) {
            id
            coBalance
          }
        }
      `, { userId: user.username }));

      return result.data?.getUser?.coBalance || 0;
    } catch (error) {
      console.error('Failed to get balance:', error);
      return 0;
    }
  }

  /**
   * Check if user can mine today (once per day limit)
   */
  private async canMineToday(userId: string): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const result = await API.graphql(graphqlOperation(`
        query CheckLastMined($userId: String!) {
          getUser(id: $userId) {
            id
            lastMined
          }
        }
      `, { userId }));

      const lastMined = result.data?.getUser?.lastMined;
      if (!lastMined) return true;

      const lastMinedDate = new Date(lastMined).toISOString().split('T')[0];
      return lastMinedDate !== today;
    } catch (error) {
      console.error('Failed to check mining status:', error);
      return false;
    }
  }

  /**
   * Award CO coins to user and update balance
   */
  private async awardCoins(userId: string, amount: number): Promise<{success: boolean, newBalance: number, error?: string}> {
    try {
      const now = new Date().toISOString();
      
      const result = await API.graphql(graphqlOperation(`
        mutation UpdateUserBalance($input: UpdateUserInput!) {
          updateUser(input: $input) {
            id
            coBalance
            totalMined
          }
        }
      `, { 
        input: {
          id: userId,
          coBalance: { add: amount }, // Increment balance
          totalMined: { add: amount }, // Increment total
          lastMined: now
        }
      }));

      const newBalance = result.data?.updateUser?.coBalance || 0;
      
      return { success: true, newBalance };
    } catch (error) {
      console.error('Failed to award coins:', error);
      return { success: false, newBalance: 0, error: 'Database update failed' };
    }
  }

  /**
   * Get user's mining stats
   */
  public async getStats(): Promise<{balance: number, totalMined: number, lastMined: string | null}> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (!user) return { balance: 0, totalMined: 0, lastMined: null };

      const result = await API.graphql(graphqlOperation(`
        query GetUserStats($userId: String!) {
          getUser(id: $userId) {
            id
            coBalance
            totalMined
            lastMined
          }
        }
      `, { userId: user.username }));

      const userData = result.data?.getUser;
      return {
        balance: userData?.coBalance || 0,
        totalMined: userData?.totalMined || 0,
        lastMined: userData?.lastMined || null
      };
    } catch (error) {
      console.error('Failed to get stats:', error);
      return { balance: 0, totalMined: 0, lastMined: null };
    }
  }
}

export default MiningService; 