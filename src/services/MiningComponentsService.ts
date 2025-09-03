import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import MiningSystemService from './MiningSystemService';
import OnlineStatusService from './OnlineStatusService';

export interface CircleOfTrustMember {
  id: string;
  userId: string;
  memberId: string;
  memberName: string;
  isOnline: boolean;
  joinedAt: string;
}

export interface Bond {
  id: string;
  userId: string;
  bondedUserId: string;
  bondedUserName: string;
  isOnline: boolean;
  createdAt: string;
}

export interface WalletConnection {
  id: string;
  userId: string;
  walletAddress: string;
  isConnected: boolean;
  connectedAt: string;
  lastTransactionHash?: string;
  expiresAt?: string;
}

class MiningComponentsService {
  private static instance: MiningComponentsService;
  private miningSystem: typeof MiningSystemService;

  private constructor() {
    this.miningSystem = MiningSystemService;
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

      // This would query your CircleOfTrust model
      // For now, returning mock data structure
      const mockMembers: CircleOfTrustMember[] = [
        {
          id: '1',
          userId: user.userId,
          memberId: 'member1',
          memberName: 'Member 1',
          isOnline: true,
          joinedAt: new Date().toISOString()
        },
        {
          id: '2',
          userId: user.userId,
          memberId: 'member2',
          memberName: 'Member 2',
          isOnline: true,
          joinedAt: new Date().toISOString()
        }
      ];

      // Update mining system with online members count
      const onlineMembers = mockMembers.filter(member => member.isOnline).length;
      await this.miningSystem.updateCircleOfTrustMembers(onlineMembers);

      return mockMembers;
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

      // This would query your Bonds model
      // For now, returning mock data structure
      const mockBonds: Bond[] = [
        {
          id: '1',
          userId: user.userId,
          bondedUserId: 'bond1',
          bondedUserName: 'Bonded User 1',
          isOnline: true,
          createdAt: new Date().toISOString()
        },
        {
          id: '2',
          userId: user.userId,
          bondedUserId: 'bond2',
          bondedUserName: 'Bonded User 2',
          isOnline: false,
          createdAt: new Date().toISOString()
        }
      ];

      // Update mining system with online bonds count
      const onlineBonds = mockBonds.filter(bond => bond.isOnline).length;
      await this.miningSystem.updateBondsCount(onlineBonds);

      return mockBonds;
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

      // Query database for wallet connection
      // This would query your WalletConnection model
      // For now, returning mock data structure
      const mockConnection: WalletConnection = {
        id: '1',
        userId: user.userId,
        walletAddress: 'addr1q9...xyz',
        isConnected: true,
        connectedAt: new Date().toISOString(),
        lastTransactionHash: 'tx123...abc'
      };

      // Update mining system with connection status and check expiration
      const timeRemaining = this.miningSystem.getConnectBoostTimeRemaining();
      const isActive = timeRemaining.isActive;
      
      await this.miningSystem.updateWalletConnection(isActive);

      return mockConnection;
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

      // Check if already connected and boost is still active
      if (this.miningSystem.getMiningRates().boosters.connect.connected && 
          this.miningSystem.getConnectBoostTimeRemaining().isActive) {
        console.log('Wallet already connected - boost still active');
        return true;
      }

      // This would create/update a WalletConnection record with 7-day expiration
      // await client.models.WalletConnection.create({
      //   userId: user.userId,
      //   walletAddress,
      //   isConnected: true,
      //   connectedAt: new Date().toISOString(),
      //   lastTransactionHash: transactionHash,
      //   expiresAt: new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)).toISOString() // 7 days
      // });

      // Update mining system with 7-day expiration
      await this.miningSystem.updateWalletConnection(true, transactionHash);
      console.log('Wallet connected - 100% boost activated for 7 days');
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

      // Get activity stats to calculate streak
      const { data: activityStats } = await client.models.ActivityStats.list({
        filter: { userId: { eq: user.userId } }
      });

      if (activityStats.length === 0) {
        return 0;
      }

      // Sort by date descending
      const sortedStats = activityStats.sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      let streak = 0;
      let currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0); // Start of today

      for (const stat of sortedStats) {
        const statDate = new Date(stat.date);
        statDate.setHours(0, 0, 0, 0);
        
        const daysDiff = Math.floor((currentDate.getTime() - statDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysDiff === streak) {
          streak++;
          currentDate = statDate;
        } else {
          break;
        }
      }

      // Update mining system with streak
      await this.miningSystem.updateDailyStreak(streak);
      return streak;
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

      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

      // Check if user has activity for today
      const { data: todayStats } = await client.models.ActivityStats.list({
        filter: { 
          userId: { eq: user.userId },
          date: { eq: today }
        }
      });

      if (todayStats.length === 0) {
        // Create today's activity stats
        await client.models.ActivityStats.create({
          userId: user.userId,
          date: new Date(today),
          dailyClicks: 0,
          dailySteps: 0,
          dailyCOEarned: 0,
          onlineTime: 0
        });
      }

      // Recalculate streak
      return await this.getDailyStreak();
    } catch (error) {
      console.error('Error updating daily streak:', error);
      return 0;
    }
  }

  // Initialize all mining components (optimized for wallet connections)
  public async initializeMiningComponents(): Promise<void> {
    try {
      // First check if user is online/verified
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      if (!onlineStatus.canAccessMiningRates) {
        console.log('User not online/verified - cannot initialize mining components');
        return;
      }

      // Check wallet connection
      const walletConnection = await this.getWalletConnection();

      // Load other mining component data in parallel
      await Promise.all([
        this.getCircleOfTrustMembers(),
        this.getBonds(),
        walletConnection ? Promise.resolve(walletConnection) : Promise.resolve(null),
        this.getDailyStreak()
      ]);

      // Load user mining data
      await this.miningSystem.loadUserMiningData();
    } catch (error) {
      console.error('Error initializing mining components:', error);
    }
  }

  // Get total steps from user data
  public async getTotalSteps(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return 0;
      }

      // Load real step data from database
      const { data: userData } = await client.models.User.list({
        filter: { id: { eq: user.userId } }
      });

      if (userData.length > 0) {
        const totalSteps = userData[0].totalSteps || 0;
        
        // Update mining system with real step data
        await this.miningSystem.updateWalkingSteps(totalSteps);
        
        return totalSteps;
      }
      
      return 0;
    } catch (error) {
      console.error('Error getting total steps:', error);
      return 0;
    }
  }

  // Get total clicks from user data
  public async getTotalClicks(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return 0;
      }

      // Load real click data from database
      const { data: userData } = await client.models.User.list({
        filter: { id: { eq: user.userId } }
      });

      if (userData.length > 0) {
        const totalClicks = userData[0].totalClicks || 0;
        
        // Update mining system with real click data
        await this.miningSystem.updateClickingProgress(totalClicks);
        
        return totalClicks;
      }
      
      return 0;
    } catch (error) {
      console.error('Error getting total clicks:', error);
      return 0;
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
