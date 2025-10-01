import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import MiningSystemService from './MiningSystemService';
import OnlineStatusService from './OnlineStatusService';
import MiningDataCacheService from './MiningDataCacheService';

export interface CircleOfTrustMember {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
  trustLevel: number;
}

export interface Bond {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
  bondStrength: number;
}

export interface WalletConnection {
  address: string;
  isConnected: boolean;
  connectedAt: Date | null;
  boostRemaining: number;
}

class MiningComponentsService {
  private static instance: MiningComponentsService;
  private miningSystem: typeof MiningSystemService;
  private cacheService: MiningDataCacheService;

  private constructor() {
    this.miningSystem = MiningSystemService;
    this.cacheService = MiningDataCacheService.getInstance();
  }

  public static getInstance(): MiningComponentsService {
    if (!MiningComponentsService.instance) {
      MiningComponentsService.instance = new MiningComponentsService();
    }
    return MiningComponentsService.instance;
  }

  // Circle of Trust Management
  public async getCircleOfTrustMembers(): Promise<CircleOfTrustMember[]> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current mining rates to extract circle of trust data
      const miningRates = this.miningSystem.getMiningRates();
      const circleData = miningRates.boosters.circleOfTrust;
      
      // Convert mining system data to component format
      const members: CircleOfTrustMember[] = [];
      for (let i = 0; i < circleData.members; i++) {
        members.push({
          id: `member_${i + 1}`,
          name: `Trust Member ${i + 1}`,
          avatar: `https://i.pravatar.cc/150?img=${i + 1}`,
          isActive: true,
          trustLevel: Math.floor(Math.random() * 3) + 1 // 1-3 trust level
        });
      }

      return members;
    } catch (error) {
      console.error('Error getting circle of trust members:', error);
      return [];
    }
  }

  public async addCircleOfTrustMember(memberId: string, memberName: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // This would create a new CircleOfTrust record
      // await client.models.CircleOfTrust.create({
      //   userId: user.userId,
      //   memberId,
      //   memberName,
      //   isOnline: true,
      //   joinedAt: new Date().toISOString()
      // });

      // Refresh circle of trust data
      await this.getCircleOfTrustMembers();
      return true;
    } catch (error) {
      console.error('Error adding circle of trust member:', error);
      return false;
    }
  }

  public async removeCircleOfTrustMember(memberId: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // This would delete the CircleOfTrust record
      // await client.models.CircleOfTrust.delete({ id: memberId });

      // Refresh circle of trust data
      await this.getCircleOfTrustMembers();
      return true;
    } catch (error) {
      console.error('Error removing circle of trust member:', error);
      return false;
    }
  }

  // Bonds Management
  public async getBonds(): Promise<Bond[]> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current mining rates to extract bonds data
      const miningRates = this.miningSystem.getMiningRates();
      const bondsData = miningRates.bonuses.bonds;
      
      // Convert mining system data to component format
      const bonds: Bond[] = [];
      for (let i = 0; i < bondsData.count; i++) {
        bonds.push({
          id: `bond_${i + 1}`,
          name: `Bonded User ${i + 1}`,
          avatar: `https://i.pravatar.cc/150?img=${i + 10}`,
          isActive: true,
          bondStrength: Math.floor(Math.random() * 3) + 1 // 1-3 bond strength
        });
      }

      return bonds;
    } catch (error) {
      console.error('Error getting bonds:', error);
      return [];
    }
  }

  public async addBond(bondedUserId: string, bondedUserName: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // This would create a new Bond record
      // await client.models.Bond.create({
      //   userId: user.userId,
      //   bondedUserId,
      //   bondedUserName,
      //   isOnline: true,
      //   createdAt: new Date().toISOString()
      // });

      // Refresh bonds data
      await this.getBonds();
      return true;
    } catch (error) {
      console.error('Error adding bond:', error);
      return false;
    }
  }

  public async removeBond(bondId: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // This would delete the Bond record
      // await client.models.Bond.delete({ id: bondId });

      // Refresh bonds data
      await this.getBonds();
      return true;
    } catch (error) {
      console.error('Error removing bond:', error);
      return false;
    }
  }

  // Wallet Connection Management (optimized for one-time permanent boost)
  public async getWalletConnection(): Promise<WalletConnection | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current mining rates to extract wallet connection data
      const miningRates = this.miningSystem.getMiningRates();
      const connectData = miningRates.boosters.connect;
      
      // Convert mining system data to component format
      const connection: WalletConnection = {
        address: 'addr1q9...xyz', // This would come from actual wallet connection
        isConnected: connectData.connected,
        connectedAt: connectData.lastConnectedAt ? new Date(connectData.lastConnectedAt) : null,
        boostRemaining: connectData.expiresAt ? 
          Math.max(0, (new Date(connectData.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)) : 0 // hours
      };

      // Update mining system with connection status and check expiration
      const timeRemaining = this.miningSystem.getConnectBoostTimeRemaining();
      const isActive = timeRemaining.isActive;
      
      // If boost expired, update the state
      if (connectData.connected && !isActive) {
        await this.miningSystem.updateWalletConnection(false);
      }

      return connection;
    } catch (error) {
      console.error('Error getting wallet connection:', error);
      return null;
    }
  }

  public async connectWallet(walletAddress: string, transactionHash: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current Cardano epoch (from cache)
      const EpochCacheService = require('./EpochCacheService').default;
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();

      // Check if user can activate boost this epoch
      if (!this.miningSystem.canActivateBoostThisEpoch(currentEpoch)) {
        console.log('Boost already activated this epoch - cannot activate again');
        return false;
      }

      // Check if already connected and boost is still active
      if (this.miningSystem.getMiningRates().boosters.connect.connected && 
          this.miningSystem.getConnectBoostTimeRemaining().isActive) {
        console.log('Wallet already connected - boost still active');
        return true;
      }

      // This would create/update a WalletConnection record with 5-day expiration
      // await client.models.WalletConnection.create({
      //   userId: user.userId,
      //   walletAddress,
      //   isConnected: true,
      //   connectedAt: new Date().toISOString(),
      //   lastTransactionHash: transactionHash,
      //   activatedEpoch: currentEpoch,
      //   expiresAt: new Date(Date.now() + (5 * 24 * 60 * 60 * 1000)).toISOString() // 5 days
      // });

      // Update mining system with 5-day expiration
      await this.miningSystem.updateWalletConnection(true, transactionHash, currentEpoch);
      console.log(`Wallet connected - 100% boost activated for 5 days (Epoch ${currentEpoch})`);
      return true;
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return false;
    }
  }

  public async disconnectWallet(): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Note: For permanent connections, disconnecting might not be allowed
      // or might require special handling since it's a one-time boost
      console.warn('Disconnecting permanent wallet connection - this may affect mining boost');

      // This would update the WalletConnection record
      // await client.models.WalletConnection.update({
      //   id: connectionId,
      //   isConnected: false,
      //   isPermanent: false
      // });

      // Update mining system
      await this.miningSystem.updateWalletConnection(false);
      return true;
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      return false;
    }
  }

  // Daily Streak Management
  public async getDailyStreak(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current mining rates to extract streak data
      const miningRates = this.miningSystem.getMiningRates();
      return miningRates.bonuses.streak.days;
    } catch (error) {
      console.error('Error getting daily streak:', error);
      return 0;
    }
  }

  public async updateDailyStreak(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // TODO: Implement streak tracking in database
      // For now, return current streak from mining rates
      return await this.getDailyStreak();
    } catch (error) {
      console.error('Error updating daily streak:', error);
      return 0;
    }
  }

  // Initialize all mining components (using batch cache for max performance)
  public async initializeMiningComponents(): Promise<void> {
    try {
      // Use batch loading from cache service - ONE call instead of 5!
      const miningData = await this.cacheService.batchLoadMiningData();

      // Check if user can access mining rates
      if (!miningData.onlineStatus.canAccessMiningRates) {
        console.log('User not online/verified - cannot initialize mining components');
        return;
      }

      // Load user mining data (doesn't require await as it's mostly in-memory)
      await this.miningSystem.loadUserMiningData();

      console.log('[MiningComponents] All data loaded from cache');
    } catch (error) {
      console.error('Error initializing mining components:', error);
    }
  }


  // Get mining summary
  public async getMiningSummary() {
    const miningRates = this.miningSystem.getMiningRates();
    const totalRate = this.miningSystem.calculateTotalMiningRate();
    const breakdown = this.miningSystem.getCalculationBreakdown();

    return {
      miningRates,
      totalRate,
      breakdown,
      currentSession: this.miningSystem.getCurrentSession()
    };
  }
}

export default MiningComponentsService.getInstance();
