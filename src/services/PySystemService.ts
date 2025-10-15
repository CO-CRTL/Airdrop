import AsyncStorage from '@react-native-async-storage/async-storage';
import { PyToken, PyBalance, PyTransaction, StakingOption, StakingPosition } from '../types/pySystem';

class PySystemService {
  private static instance: PySystemService;
  private readonly PY_BALANCE_KEY = 'py_balance';
  private readonly PY_TRANSACTIONS_KEY = 'py_transactions';
  private readonly STAKING_POSITIONS_KEY = 'staking_positions';

  public static getInstance(): PySystemService {
    if (!PySystemService.instance) {
      PySystemService.instance = new PySystemService();
    }
    return PySystemService.instance;
  }

  /**
   * Get user's Py balance
   */
  public async getPyBalance(userId: string): Promise<PyBalance> {
    try {
      const data = await AsyncStorage.getItem(`${this.PY_BALANCE_KEY}_${userId}`);
      if (!data) {
        return {
          userId,
          unclaimedPy: 0,
          claimedPy: 0,
          totalPy: 0,
          lastUpdated: new Date(),
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting Py balance:', error);
      return {
        userId,
        unclaimedPy: 0,
        claimedPy: 0,
        totalPy: 0,
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Add unclaimed Py tokens
   */
  public async addUnclaimedPy(
    userId: string,
    amount: number,
    source: PyToken['source'],
    sourceId?: string
  ): Promise<void> {
    try {
      const balance = await this.getPyBalance(userId);
      const newBalance: PyBalance = {
        ...balance,
        unclaimedPy: balance.unclaimedPy + amount,
        totalPy: balance.totalPy + amount,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.PY_BALANCE_KEY}_${userId}`,
        JSON.stringify(newBalance)
      );

      // Record transaction
      await this.recordTransaction(userId, 'earn', amount, source, 'completed');
    } catch (error) {
      console.error('Error adding unclaimed Py:', error);
    }
  }

  /**
   * Claim Py tokens (convert unclaimed to claimed)
   */
  public async claimPy(userId: string, amount?: number): Promise<{ success: boolean; claimedAmount: number }> {
    try {
      const balance = await this.getPyBalance(userId);
      const claimAmount = amount || balance.unclaimedPy;

      if (claimAmount > balance.unclaimedPy) {
        return { success: false, claimedAmount: 0 };
      }

      const newBalance: PyBalance = {
        ...balance,
        unclaimedPy: balance.unclaimedPy - claimAmount,
        claimedPy: balance.claimedPy + claimAmount,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.PY_BALANCE_KEY}_${userId}`,
        JSON.stringify(newBalance)
      );

      // Record transaction
      await this.recordTransaction(userId, 'claim', claimAmount, 'claim', 'completed');

      return { success: true, claimedAmount };
    } catch (error) {
      console.error('Error claiming Py:', error);
      return { success: false, claimedAmount: 0 };
    }
  }

  /**
   * Get available staking options
   */
  public async getStakingOptions(): Promise<StakingOption[]> {
    return [
      {
        id: 'ada_staking',
        type: 'ada',
        name: 'ADA Staking',
        description: 'Stake ADA to earn rewards and increase Py balance',
        apy: 5.5,
        minAmount: 10,
        lockPeriod: 30,
        isActive: true,
      },
      {
        id: 'py_staking',
        type: 'py',
        name: 'PY Staking',
        description: 'Stake PY tokens to earn additional Py rewards',
        apy: 8.0,
        minAmount: 5,
        lockPeriod: 15,
        isActive: true,
      },
    ];
  }

  /**
   * Create a staking position
   */
  public async createStakingPosition(
    userId: string,
    optionId: string,
    amount: number
  ): Promise<{ success: boolean; positionId?: string; error?: string }> {
    try {
      const options = await this.getStakingOptions();
      const option = options.find(opt => opt.id === optionId);

      if (!option) {
        return { success: false, error: 'Invalid staking option' };
      }

      if (amount < option.minAmount) {
        return { success: false, error: `Minimum amount is ${option.minAmount}` };
      }

      const positionId = `staking_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + option.lockPeriod);

      const position: StakingPosition = {
        id: positionId,
        userId,
        optionId,
        amount,
        startDate: new Date(),
        endDate,
        rewards: 0,
        status: 'active',
      };

      // Save position
      const existingPositions = await this.getStakingPositions(userId);
      const updatedPositions = [...existingPositions, position];
      await AsyncStorage.setItem(
        `${this.STAKING_POSITIONS_KEY}_${userId}`,
        JSON.stringify(updatedPositions)
      );

      // Deduct from balance if staking PY
      if (option.type === 'py') {
        const balance = await this.getPyBalance(userId);
        if (balance.claimedPy < amount) {
          return { success: false, error: 'Insufficient PY balance' };
        }

        const newBalance: PyBalance = {
          ...balance,
          claimedPy: balance.claimedPy - amount,
          lastUpdated: new Date(),
        };

        await AsyncStorage.setItem(
          `${this.PY_BALANCE_KEY}_${userId}`,
          JSON.stringify(newBalance)
        );
      }

      // Record transaction
      await this.recordTransaction(userId, 'stake', amount, `staking_${option.type}`, 'completed');

      return { success: true, positionId };
    } catch (error) {
      console.error('Error creating staking position:', error);
      return { success: false, error: 'Failed to create staking position' };
    }
  }

  /**
   * Get user's staking positions
   */
  public async getStakingPositions(userId: string): Promise<StakingPosition[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STAKING_POSITIONS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting staking positions:', error);
      return [];
    }
  }

  /**
   * Calculate staking rewards
   */
  public async calculateStakingRewards(userId: string): Promise<number> {
    try {
      const positions = await this.getStakingPositions(userId);
      const options = await this.getStakingOptions();
      let totalRewards = 0;

      for (const position of positions) {
        if (position.status === 'active') {
          const option = options.find(opt => opt.id === position.optionId);
          if (option) {
            const daysStaked = Math.floor(
              (Date.now() - position.startDate.getTime()) / (1000 * 60 * 60 * 24)
            );
            const dailyReward = (position.amount * option.apy) / 100 / 365;
            totalRewards += dailyReward * daysStaked;
          }
        }
      }

      return totalRewards;
    } catch (error) {
      console.error('Error calculating staking rewards:', error);
      return 0;
    }
  }

  /**
   * Claim staking rewards
   */
  public async claimStakingRewards(userId: string): Promise<{ success: boolean; rewards: number }> {
    try {
      const rewards = await this.calculateStakingRewards(userId);
      if (rewards <= 0) {
        return { success: false, rewards: 0 };
      }

      // Add rewards as unclaimed Py
      await this.addUnclaimedPy(userId, rewards, 'staking');

      // Reset rewards in positions
      const positions = await this.getStakingPositions(userId);
      const updatedPositions = positions.map(position => ({
        ...position,
        rewards: 0,
      }));

      await AsyncStorage.setItem(
        `${this.STAKING_POSITIONS_KEY}_${userId}`,
        JSON.stringify(updatedPositions)
      );

      return { success: true, rewards };
    } catch (error) {
      console.error('Error claiming staking rewards:', error);
      return { success: false, rewards: 0 };
    }
  }

  /**
   * Record a Py transaction
   */
  private async recordTransaction(
    userId: string,
    type: PyTransaction['type'],
    amount: number,
    source: string,
    status: PyTransaction['status']
  ): Promise<void> {
    try {
      const transaction: PyTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type,
        amount,
        source,
        timestamp: new Date(),
        status,
      };

      const existingTransactions = await this.getPyTransactions(userId);
      const updatedTransactions = [transaction, ...existingTransactions].slice(0, 100); // Keep last 100

      await AsyncStorage.setItem(
        `${this.PY_TRANSACTIONS_KEY}_${userId}`,
        JSON.stringify(updatedTransactions)
      );
    } catch (error) {
      console.error('Error recording Py transaction:', error);
    }
  }

  /**
   * Get Py transactions
   */
  public async getPyTransactions(userId: string): Promise<PyTransaction[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.PY_TRANSACTIONS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting Py transactions:', error);
      return [];
    }
  }

  /**
   * Get Py balance summary for display
   */
  public async getPyBalanceSummary(userId: string): Promise<{
    unclaimedPy: number;
    claimedPy: number;
    totalPy: number;
    stakingRewards: number;
    totalStaked: number;
  }> {
    try {
      const balance = await this.getPyBalance(userId);
      const stakingRewards = await this.calculateStakingRewards(userId);
      const positions = await this.getStakingPositions(userId);
      const totalStaked = positions
        .filter(pos => pos.status === 'active')
        .reduce((sum, pos) => sum + pos.amount, 0);

      return {
        unclaimedPy: balance.unclaimedPy,
        claimedPy: balance.claimedPy,
        totalPy: balance.totalPy,
        stakingRewards,
        totalStaked,
      };
    } catch (error) {
      console.error('Error getting Py balance summary:', error);
      return {
        unclaimedPy: 0,
        claimedPy: 0,
        totalPy: 0,
        stakingRewards: 0,
        totalStaked: 0,
      };
    }
  }
}

export default PySystemService;
