/**
 * On-Chain Dispenser Service
 * Fully on-chain reward system with signing mechanism
 * 
 * Reward Structure:
 * - Sign Message: $0.01 (proof of wallet ownership)
 * - Sign Secret: $0.01+ (boosted rate, enables immutable transaction on Cardano)
 * - 50% PY burn on withdrawal
 * - First come first served queue system
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SigningReward {
  id: string;
  userId: string;
  walletAddress: string;
  messageSignature: string;
  secretSignature?: string;
  messageReward: number; // $0.01 in ADA
  secretReward: number; // $0.01+ in ADA (variable based on queue)
  totalReward: number;
  pyBurnAmount: number; // 50% of total
  netReward: number; // After 50% burn
  signedAt: Date;
  canWithdrawAt: Date; // 24 hour timer
  withdrawnAt?: Date;
  transactionHash?: string;
  status: 'pending' | 'ready' | 'withdrawn' | 'expired';
}

export interface DispenserQueue {
  totalAvailable: number; // Total ADA in queue
  baseRate: number; // $0.01 minimum
  currentRate: number; // Current rate based on queue ($0.01 to $0.02)
  waitingPlayers: number;
  estimatedWaitTime: number; // in minutes
}

export interface SigningSession {
  userId: string;
  walletAddress: string;
  messageAmount: number;
  secretAmount: number;
  minSecretAmount: number;
  onChainFee: number;
  totalRequired: number;
  expiresAt: Date;
}

class OnChainDispenserService {
  private static instance: OnChainDispenserService;
  private readonly REWARDS_KEY = 'onchain_rewards';
  private readonly QUEUE_KEY = 'dispenser_queue';
  private readonly SESSION_KEY = 'signing_session';
  
  // Reward constants
  private readonly BASE_MESSAGE_REWARD = 0.01; // $0.01 in ADA
  private readonly MIN_SECRET_REWARD = 0.01; // Minimum $0.01
  private readonly MAX_SECRET_REWARD = 0.02; // Maximum $0.02 (when queue is full)
  private readonly PY_BURN_PERCENTAGE = 0.50; // 50% burn
  private readonly WITHDRAWAL_DELAY_HOURS = 24; // 24 hour timer
  private readonly ON_CHAIN_FEE = 0.17; // ADA transaction fee
  private readonly MIN_DISPENSE_AMOUNT = 0.01; // $0.01 minimum

  private constructor() {}

  public static getInstance(): OnChainDispenserService {
    if (!OnChainDispenserService.instance) {
      OnChainDispenserService.instance = new OnChainDispenserService();
    }
    return OnChainDispenserService.instance;
  }

  /**
   * Get current dispenser queue status
   */
  public async getQueueStatus(): Promise<DispenserQueue> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }

      // Initialize default queue
      const queue: DispenserQueue = {
        totalAvailable: 100, // 100 ADA available
        baseRate: this.BASE_MESSAGE_REWARD,
        currentRate: this.BASE_MESSAGE_REWARD + 0.005, // $0.015 current rate
        waitingPlayers: 5,
        estimatedWaitTime: 30, // 30 minutes
      };

      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
      return queue;
    } catch (error) {
      console.error('Error getting queue status:', error);
      throw error;
    }
  }

  /**
   * Calculate secret reward based on queue availability
   */
  public async calculateSecretReward(queue: DispenserQueue): Promise<number> {
    // Linear scaling from $0.01 to $0.02 based on queue availability
    const availabilityRatio = Math.min(queue.totalAvailable / 1000, 1); // Max at 1000 ADA
    const secretReward = this.MIN_SECRET_REWARD + (this.MAX_SECRET_REWARD - this.MIN_SECRET_REWARD) * availabilityRatio;
    return Math.max(this.MIN_SECRET_REWARD, Math.min(secretReward, this.MAX_SECRET_REWARD));
  }

  /**
   * Start a new signing session
   */
  public async startSigningSession(
    userId: string,
    walletAddress: string
  ): Promise<SigningSession> {
    try {
      const queue = await this.getQueueStatus();
      const secretAmount = await this.calculateSecretReward(queue);

      const session: SigningSession = {
        userId,
        walletAddress,
        messageAmount: this.BASE_MESSAGE_REWARD,
        secretAmount,
        minSecretAmount: this.MIN_SECRET_REWARD,
        onChainFee: this.ON_CHAIN_FEE,
        totalRequired: this.BASE_MESSAGE_REWARD + this.MIN_SECRET_REWARD,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minute session
      };

      await AsyncStorage.setItem(`${this.SESSION_KEY}_${userId}`, JSON.stringify(session));
      return session;
    } catch (error) {
      console.error('Error starting signing session:', error);
      throw error;
    }
  }

  /**
   * Sign message (first signature - proof of wallet ownership)
   */
  public async signMessage(
    userId: string,
    walletAddress: string,
    signature: string
  ): Promise<{ success: boolean; reward: number; message: string }> {
    try {
      const session = await this.getSession(userId);
      if (!session) {
        return { success: false, reward: 0, message: 'No active session' };
      }

      if (new Date() > session.expiresAt) {
        return { success: false, reward: 0, message: 'Session expired' };
      }

      // Verify signature (basic validation)
      if (!signature || signature.length < 64) {
        return { success: false, reward: 0, message: 'Invalid signature' };
      }

      // Create pending reward
      const reward: SigningReward = {
        id: `reward_${Date.now()}_${userId}`,
        userId,
        walletAddress,
        messageSignature: signature,
        messageReward: this.BASE_MESSAGE_REWARD,
        secretReward: 0,
        totalReward: this.BASE_MESSAGE_REWARD,
        pyBurnAmount: 0,
        netReward: this.BASE_MESSAGE_REWARD,
        signedAt: new Date(),
        canWithdrawAt: new Date(Date.now() + this.WITHDRAWAL_DELAY_HOURS * 60 * 60 * 1000),
        status: 'pending',
      };

      await this.saveReward(reward);

      return {
        success: true,
        reward: this.BASE_MESSAGE_REWARD,
        message: 'Message signed successfully. Sign secret to activate boosted rate.',
      };
    } catch (error) {
      console.error('Error signing message:', error);
      return { success: false, reward: 0, message: 'Failed to sign message' };
    }
  }

  /**
   * Sign secret (second signature - enables immutable transaction with boosted rate)
   */
  public async signSecret(
    userId: string,
    secretSignature: string,
    secretAmount: number
  ): Promise<{ success: boolean; totalReward: number; netReward: number; message: string }> {
    try {
      const session = await this.getSession(userId);
      if (!session) {
        return { success: false, totalReward: 0, netReward: 0, message: 'No active session' };
      }

      if (secretAmount < this.MIN_DISPENSE_AMOUNT) {
        return {
          success: false,
          totalReward: 0,
          netReward: 0,
          message: `Minimum dispense amount is $${this.MIN_DISPENSE_AMOUNT}`,
        };
      }

      // Get existing reward
      const rewards = await this.getUserRewards(userId);
      const pendingReward = rewards.find(r => r.status === 'pending');
      
      if (!pendingReward) {
        return { success: false, totalReward: 0, netReward: 0, message: 'No pending reward found' };
      }

      // Update reward with secret signature and boosted amount
      const totalReward = pendingReward.messageReward + secretAmount;
      const pyBurnAmount = totalReward * this.PY_BURN_PERCENTAGE;
      const netReward = totalReward - pyBurnAmount;

      pendingReward.secretSignature = secretSignature;
      pendingReward.secretReward = secretAmount;
      pendingReward.totalReward = totalReward;
      pendingReward.pyBurnAmount = pyBurnAmount;
      pendingReward.netReward = netReward;
      pendingReward.status = 'ready';

      await this.saveReward(pendingReward);

      // Update queue
      await this.updateQueueAfterSigning(secretAmount);

      return {
        success: true,
        totalReward,
        netReward,
        message: `Secret signed! Total reward: $${totalReward.toFixed(4)} (Net after 50% burn: $${netReward.toFixed(4)}). Ready for withdrawal in 24 hours.`,
      };
    } catch (error) {
      console.error('Error signing secret:', error);
      return { success: false, totalReward: 0, netReward: 0, message: 'Failed to sign secret' };
    }
  }

  /**
   * Withdraw reward after 24 hour timer
   */
  public async withdrawReward(
    userId: string,
    rewardId: string
  ): Promise<{ success: boolean; transactionHash?: string; message: string }> {
    try {
      const rewards = await this.getUserRewards(userId);
      const reward = rewards.find(r => r.id === rewardId);

      if (!reward) {
        return { success: false, message: 'Reward not found' };
      }

      if (reward.status === 'withdrawn') {
        return { success: false, message: 'Reward already withdrawn' };
      }

      if (reward.status !== 'ready') {
        return { success: false, message: 'Reward not ready for withdrawal' };
      }

      if (new Date() < reward.canWithdrawAt) {
        const remainingHours = Math.ceil((reward.canWithdrawAt.getTime() - Date.now()) / (1000 * 60 * 60));
        return { success: false, message: `Must wait ${remainingHours} more hours` };
      }

      // Process on-chain withdrawal
      const txHash = await this.processOnChainWithdrawal(reward);

      reward.status = 'withdrawn';
      reward.withdrawnAt = new Date();
      reward.transactionHash = txHash;

      await this.saveReward(reward);

      return {
        success: true,
        transactionHash: txHash,
        message: `Successfully withdrew ${reward.netReward.toFixed(4)} ADA to ${reward.walletAddress}`,
      };
    } catch (error) {
      console.error('Error withdrawing reward:', error);
      return { success: false, message: 'Failed to withdraw reward' };
    }
  }

  /**
   * Process on-chain withdrawal to Cardano blockchain
   */
  private async processOnChainWithdrawal(reward: SigningReward): Promise<string> {
    // TODO: Integrate with Cardano blockchain
    // 1. Build transaction with PY burn (50%)
    // 2. Send net reward to user wallet
    // 3. Record on blockchain
    // 4. Return transaction hash

    // Mock transaction hash for now
    const txHash = `cardano_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('Processing on-chain withdrawal:', {
      userId: reward.userId,
      wallet: reward.walletAddress,
      totalReward: reward.totalReward,
      pyBurned: reward.pyBurnAmount,
      netPayout: reward.netReward,
      txHash,
    });

    return txHash;
  }

  /**
   * Update queue after signing
   */
  private async updateQueueAfterSigning(amount: number): Promise<void> {
    try {
      const queue = await this.getQueueStatus();
      queue.totalAvailable -= amount;
      queue.waitingPlayers += 1;
      queue.currentRate = await this.calculateSecretReward(queue);
      
      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error updating queue:', error);
    }
  }

  /**
   * Get user signing session
   */
  private async getSession(userId: string): Promise<SigningSession | null> {
    try {
      const stored = await AsyncStorage.getItem(`${this.SESSION_KEY}_${userId}`);
      if (!stored) return null;

      const session = JSON.parse(stored);
      session.expiresAt = new Date(session.expiresAt);
      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  /**
   * Get user rewards
   */
  public async getUserRewards(userId: string): Promise<SigningReward[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.REWARDS_KEY}_${userId}`);
      if (!stored) return [];

      const rewards = JSON.parse(stored);
      return rewards.map((r: any) => ({
        ...r,
        signedAt: new Date(r.signedAt),
        canWithdrawAt: new Date(r.canWithdrawAt),
        withdrawnAt: r.withdrawnAt ? new Date(r.withdrawnAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting user rewards:', error);
      return [];
    }
  }

  /**
   * Save reward
   */
  private async saveReward(reward: SigningReward): Promise<void> {
    try {
      const rewards = await this.getUserRewards(reward.userId);
      const index = rewards.findIndex(r => r.id === reward.id);
      
      if (index >= 0) {
        rewards[index] = reward;
      } else {
        rewards.push(reward);
      }

      await AsyncStorage.setItem(
        `${this.REWARDS_KEY}_${reward.userId}`,
        JSON.stringify(rewards)
      );
    } catch (error) {
      console.error('Error saving reward:', error);
      throw error;
    }
  }

  /**
   * Get user statistics
   */
  public async getUserStats(userId: string): Promise<{
    totalEarned: number;
    totalBurned: number;
    totalWithdrawn: number;
    pendingRewards: number;
    signingCount: number;
  }> {
    try {
      const rewards = await this.getUserRewards(userId);
      
      return {
        totalEarned: rewards.reduce((sum, r) => sum + r.totalReward, 0),
        totalBurned: rewards.reduce((sum, r) => sum + r.pyBurnAmount, 0),
        totalWithdrawn: rewards
          .filter(r => r.status === 'withdrawn')
          .reduce((sum, r) => sum + r.netReward, 0),
        pendingRewards: rewards
          .filter(r => r.status === 'ready' || r.status === 'pending')
          .reduce((sum, r) => sum + r.netReward, 0),
        signingCount: rewards.length,
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        totalEarned: 0,
        totalBurned: 0,
        totalWithdrawn: 0,
        pendingRewards: 0,
        signingCount: 0,
      };
    }
  }
}

export default OnChainDispenserService;

