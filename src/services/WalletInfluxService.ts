/**
 * Wallet Influx Service
 * 
 * Tracks all wallet influx types:
 * - Donations (received)
 * - Raiding (raid rewards)
 * - Loading (queue rewards, 1 Py every 24 hours)
 * - Airdrops (airdrop claims)
 * - Receives (general receives/transfers)
 */

import PortfolioService from './PortfolioService';
import DonationService from './DonationService';
import AirdropService from './AirdropService';
import QueueTimerService from './QueueTimerService';
import PyBalanceService from './PyBalanceService';

export type InfluxType = 'donation' | 'raiding' | 'loading' | 'airdrop' | 'receive' | 'mining' | 'queue';

export interface WalletInfluxItem {
  id: string;
  type: InfluxType;
  date: string; // YYYY-MM-DD
  amount: number; // Py amount
  adaValue: number;
  description: string;
  source?: string; // Who sent it (for donations/receives)
  timestamp: string; // ISO timestamp
}

export interface WalletInfluxSummary {
  totalPy: number;
  totalAda: number;
  byType: {
    donations: number;
    raiding: number;
    loading: number; // Queue rewards (1 Py every 24h)
    airdrops: number;
    receives: number;
    mining: number;
  };
  items: WalletInfluxItem[];
}

class WalletInfluxService {
  private static instance: WalletInfluxService;

  private constructor() {}

  public static getInstance(): WalletInfluxService {
    if (!WalletInfluxService.instance) {
      WalletInfluxService.instance = new WalletInfluxService();
    }
    return WalletInfluxService.instance;
  }

  /**
   * Get all wallet influx for a user within a date range
   */
  public async getWalletInflux(
    userId: string,
    walletAddress: string,
    startDate: string,
    endDate: string
  ): Promise<WalletInfluxSummary> {
    try {
      const items: WalletInfluxItem[] = [];

      // Get daily breakdown from PortfolioService
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      // Filter to date range
      const filteredDays = dailyBreakdown.filter(
        day => day.dateUtc >= startDate && day.dateUtc <= endDate
      );

      // Process each day's items
      for (const day of filteredDays) {
        for (const item of day.items) {
          const influxType = this.categorizeInfluxType(item.label);
          
          items.push({
            id: item.id,
            type: influxType,
            date: day.dateUtc,
            amount: item.adaAmount, // 1:1 Py to ADA
            adaValue: item.adaAmount,
            description: item.label,
            source: item.by,
            timestamp: item.at
          });
        }
      }

      // Get donations received
      try {
        const donationService = DonationService.getInstance();
        const donations = await donationService.getDonationsReceived(userId);
        
        for (const donation of donations) {
          const donationDate = new Date(donation.createdAt).toISOString().split('T')[0];
          if (donationDate >= startDate && donationDate <= endDate) {
            items.push({
              id: `donation_${donation.id}`,
              type: 'donation',
              date: donationDate,
              amount: donation.amount, // Assuming amount is in Py/ADA equivalent
              adaValue: donation.amount,
              description: `Donation from ${donation.fromUserId || 'Unknown'}`,
              source: donation.fromUserId,
              timestamp: donation.createdAt
            });
          }
        }
      } catch (error) {
        console.error('Error loading donations:', error);
      }

      // Get airdrop claims
      try {
        const airdropService = AirdropService.getInstance();
        const claims = await airdropService.getUserAirdropClaims(userId);
        
        for (const claim of claims) {
          const claimDate = new Date(claim.claimedAt).toISOString().split('T')[0];
          if (claimDate >= startDate && claimDate <= endDate) {
            items.push({
              id: `airdrop_${claim.id}`,
              type: 'airdrop',
              date: claimDate,
              amount: claim.amount,
              adaValue: claim.amount,
              description: `Airdrop: ${claim.tokenName || 'Token'}`,
              timestamp: claim.claimedAt
            });
          }
        }
      } catch (error) {
        console.error('Error loading airdrops:', error);
      }

      // Check for queue expiration reward (1 Py every 24 hours)
      // This is the "Loading" type - when queue timer expires
      try {
        const queueTimerService = QueueTimerService.getInstance();
        const mainQueueStatus = await queueTimerService.getMainQueueTimerStatus(walletAddress);
        
        // If queue just became ready, add the 1 Py reward
        if (mainQueueStatus.isReady) {
          const today = new Date().toISOString().split('T')[0];
          if (today >= startDate && today <= endDate) {
            // Check if we already have a loading reward for today
            const hasLoadingToday = items.some(
              item => item.type === 'loading' && item.date === today
            );
            
            if (!hasLoadingToday) {
              items.push({
                id: `queue_${today}_${Date.now()}`,
                type: 'loading',
                date: today,
                amount: 1, // 1 Py from queue expiration
                adaValue: 1,
                description: 'Queue Reward (24h timer expired)',
                timestamp: new Date().toISOString()
              });
            }
          }
        }
      } catch (error) {
        console.error('Error checking queue status:', error);
      }

      // Calculate totals
      const totalPy = items.reduce((sum, item) => sum + item.amount, 0);
      const totalAda = items.reduce((sum, item) => sum + item.adaValue, 0);

      // Calculate by type
      const byType = {
        donations: items.filter(i => i.type === 'donation').reduce((sum, i) => sum + i.amount, 0),
        raiding: items.filter(i => i.type === 'raiding').reduce((sum, i) => sum + i.amount, 0),
        loading: items.filter(i => i.type === 'loading').reduce((sum, i) => sum + i.amount, 0),
        airdrops: items.filter(i => i.type === 'airdrop').reduce((sum, i) => sum + i.amount, 0),
        receives: items.filter(i => i.type === 'receive').reduce((sum, i) => sum + i.amount, 0),
        mining: items.filter(i => i.type === 'mining').reduce((sum, i) => sum + i.amount, 0),
      };

      // Sort by timestamp (newest first)
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      return {
        totalPy,
        totalAda,
        byType,
        items
      };
    } catch (error) {
      console.error('Error getting wallet influx:', error);
      return {
        totalPy: 0,
        totalAda: 0,
        byType: {
          donations: 0,
          raiding: 0,
          loading: 0,
          airdrops: 0,
          receives: 0,
          mining: 0
        },
        items: []
      };
    }
  }

  /**
   * Categorize an item label into an influx type
   */
  private categorizeInfluxType(label: string): InfluxType {
    const lowerLabel = label.toLowerCase();
    
    if (lowerLabel.includes('donation') || lowerLabel.includes('donate')) {
      return 'donation';
    }
    
    if (lowerLabel.includes('raid') || lowerLabel.includes('raiding')) {
      return 'raiding';
    }
    
    if (lowerLabel.includes('queue') || lowerLabel.includes('loading') || lowerLabel.includes('24h')) {
      return 'loading';
    }
    
    if (lowerLabel.includes('airdrop') || lowerLabel.includes('claim')) {
      return 'airdrop';
    }
    
    if (lowerLabel.includes('mining') || lowerLabel.includes('play') || lowerLabel.includes('earn')) {
      return 'mining';
    }
    
    if (lowerLabel.includes('receive') || lowerLabel.includes('transfer') || lowerLabel.includes('sent')) {
      return 'receive';
    }
    
    // Default to mining for rewards
    return 'mining';
  }

  /**
   * Get yesterday's wallet influx (for daily popup)
   */
  public async getYesterdayInflux(
    userId: string,
    walletAddress: string
  ): Promise<WalletInfluxSummary> {
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    
    return this.getWalletInflux(userId, walletAddress, yesterdayStr, yesterdayStr);
  }

  /**
   * Check if queue timer just expired (for triggering popup)
   */
  public async checkQueueExpiration(
    walletAddress: string
  ): Promise<{ expired: boolean; rewardAmount: number }> {
    try {
      const queueTimerService = QueueTimerService.getInstance();
      const mainQueueStatus = await queueTimerService.getMainQueueTimerStatus(walletAddress);
      
      // Queue is ready (expired) if isReady is true and timeRemainingMs is 0
      if (mainQueueStatus.isReady && mainQueueStatus.timeRemainingMs === 0) {
        return {
          expired: true,
          rewardAmount: 1 // 1 Py reward for queue expiration
        };
      }
      
      return {
        expired: false,
        rewardAmount: 0
      };
    } catch (error) {
      console.error('Error checking queue expiration:', error);
      return {
        expired: false,
        rewardAmount: 0
      };
    }
  }
}

export default WalletInfluxService.getInstance();


