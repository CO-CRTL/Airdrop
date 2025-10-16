import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface ContentRevenue {
  contentId: string;
  contentType: 'video' | 'image' | 'livestream' | 'post';
  title: string;
  creatorId: string;
  creatorName: string;
  createdAt: string;
  totalEarnings: number;
  totalEarningsADA: number;
  totalEarningsBTC: number;
  donations: DonationRevenue[];
  ecommerce: EcommerceRevenue[];
  views: number;
  likes: number;
  shares: number;
  comments: number;
  isViral: boolean;
  viralThreshold: number;
}

export interface DonationRevenue {
  id: string;
  donorId: string;
  donorName: string;
  amount: number;
  currency: string;
  message?: string;
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface EcommerceRevenue {
  id: string;
  transactionId: string;
  productId: string;
  productName: string;
  buyerId: string;
  buyerName: string;
  amount: number;
  currency: string;
  creatorEarnings: number;
  protocolEarnings: number;
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface CreatorEarningsSummary {
  creatorId: string;
  totalEarningsADA: number;
  totalEarningsBTC: number;
  totalDonations: number;
  totalEcommerce: number;
  totalViews: number;
  totalContent: number;
  viralContent: number;
  averageEarningsPerContent: number;
  topEarningContent: ContentRevenue[];
  recentEarnings: (DonationRevenue | EcommerceRevenue)[];
  earningsByMonth: { month: string; earnings: number }[];
  isUnder18: boolean;
  canReceiveRevenue: boolean;
}

export interface RevenueDistribution {
  creatorId: string;
  totalRevenue: number;
  creatorShare: number;
  protocolShare: number;
  platformShare: number; // protocol fee destination; NOT the dispenser
  timestamp: string;
  transactionHash?: string;
}

class ContentCreatorRevenueService {
  private static instance: ContentCreatorRevenueService;
  private readonly STORAGE_KEY = 'content_revenue';
  private readonly EARNINGS_KEY = 'creator_earnings';
  private readonly DISTRIBUTION_KEY = 'revenue_distribution';

  // Revenue thresholds
  private readonly VIRAL_THRESHOLD = 10000; // 10k views
  private readonly HIGH_EARNINGS_THRESHOLD = 100; // 100 ADA

  private constructor() {}

  public static getInstance(): ContentCreatorRevenueService {
    if (!ContentCreatorRevenueService.instance) {
      ContentCreatorRevenueService.instance = new ContentCreatorRevenueService();
    }
    return ContentCreatorRevenueService.instance;
  }

  /**
   * Track content creation and initialize revenue tracking
   */
  public async trackContentCreation(
    contentId: string,
    contentType: ContentRevenue['contentType'],
    title: string,
    creatorId: string,
    creatorName: string
  ): Promise<ContentRevenue> {
    try {
      const contentRevenue: ContentRevenue = {
        contentId,
        contentType,
        title,
        creatorId,
        creatorName,
        createdAt: new Date().toISOString(),
        totalEarnings: 0,
        totalEarningsADA: 0,
        totalEarningsBTC: 0,
        donations: [],
        ecommerce: [],
        views: 0,
        likes: 0,
        shares: 0,
        comments: 0,
        isViral: false,
        viralThreshold: this.VIRAL_THRESHOLD
      };

      await this.storeContentRevenue(contentRevenue);
      return contentRevenue;
    } catch (error) {
      console.error('Error tracking content creation:', error);
      throw error;
    }
  }

  /**
   * Add donation to content
   */
  public async addDonation(
    contentId: string,
    donorId: string,
    donorName: string,
    amount: number,
    currency: string,
    message?: string
  ): Promise<DonationRevenue> {
    try {
      const donation: DonationRevenue = {
        id: `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        donorId,
        donorName,
        amount,
        currency,
        message,
        timestamp: new Date().toISOString(),
        status: 'confirmed'
      };

      const contentRevenue = await this.getContentRevenue(contentId);
      if (!contentRevenue) {
        throw new Error('Content not found');
      }

      contentRevenue.donations.push(donation);
      contentRevenue.totalEarnings += amount;
      
      if (currency === 'ADA') {
        contentRevenue.totalEarningsADA += amount;
      } else if (currency === 'BTC') {
        contentRevenue.totalEarningsBTC += amount;
      }

      await this.storeContentRevenue(contentRevenue);
      await this.updateCreatorEarnings(contentRevenue.creatorId, amount, currency, 'donation');
      
      return donation;
    } catch (error) {
      console.error('Error adding donation:', error);
      throw error;
    }
  }

  /**
   * Add ecommerce revenue to content
   */
  public async addEcommerceRevenue(
    contentId: string,
    transactionId: string,
    productId: string,
    productName: string,
    buyerId: string,
    buyerName: string,
    amount: number,
    currency: string
  ): Promise<EcommerceRevenue> {
    try {
      const creatorEarnings = amount * 0.01; // 1% to creator
      const protocolEarnings = amount * 0.01; // 1% to protocol

      const ecommerceRevenue: EcommerceRevenue = {
        id: `ecommerce_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        transactionId,
        productId,
        productName,
        buyerId,
        buyerName,
        amount,
        currency,
        creatorEarnings,
        protocolEarnings,
        timestamp: new Date().toISOString(),
        status: 'confirmed'
      };

      const contentRevenue = await this.getContentRevenue(contentId);
      if (!contentRevenue) {
        throw new Error('Content not found');
      }

      contentRevenue.ecommerce.push(ecommerceRevenue);
      contentRevenue.totalEarnings += creatorEarnings;
      
      if (currency === 'ADA') {
        contentRevenue.totalEarningsADA += creatorEarnings;
      } else if (currency === 'BTC') {
        contentRevenue.totalEarningsBTC += creatorEarnings;
      }

      await this.storeContentRevenue(contentRevenue);
      await this.updateCreatorEarnings(contentRevenue.creatorId, creatorEarnings, currency, 'ecommerce');
      
      // Process on-chain settlement
      await this.processOnChainSettlement(ecommerceRevenue);
      
      return ecommerceRevenue;
    } catch (error) {
      console.error('Error adding ecommerce revenue:', error);
      throw error;
    }
  }

  /**
   * Update content engagement metrics
   */
  public async updateEngagementMetrics(
    contentId: string,
    metrics: {
      views?: number;
      likes?: number;
      shares?: number;
      comments?: number;
    }
  ): Promise<void> {
    try {
      const contentRevenue = await this.getContentRevenue(contentId);
      if (!contentRevenue) {
        throw new Error('Content not found');
      }

      if (metrics.views !== undefined) {
        contentRevenue.views += metrics.views;
        
        // Check if content went viral
        if (contentRevenue.views >= contentRevenue.viralThreshold && !contentRevenue.isViral) {
          contentRevenue.isViral = true;
          await this.notifyViralContent(contentRevenue);
        }
      }

      if (metrics.likes !== undefined) contentRevenue.likes += metrics.likes;
      if (metrics.shares !== undefined) contentRevenue.shares += metrics.shares;
      if (metrics.comments !== undefined) contentRevenue.comments += metrics.comments;

      await this.storeContentRevenue(contentRevenue);
    } catch (error) {
      console.error('Error updating engagement metrics:', error);
    }
  }

  /**
   * Get content revenue details
   */
  public async getContentRevenue(contentId: string): Promise<ContentRevenue | null> {
    try {
      const key = `${this.STORAGE_KEY}_${contentId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting content revenue:', error);
      return null;
    }
  }

  /**
   * Get creator earnings summary
   */
  public async getCreatorEarningsSummary(creatorId: string): Promise<CreatorEarningsSummary> {
    try {
      const key = `${this.EARNINGS_KEY}_${creatorId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (data) {
        return JSON.parse(data);
      }

      // Initialize new creator summary
      const summary: CreatorEarningsSummary = {
        creatorId,
        totalEarningsADA: 0,
        totalEarningsBTC: 0,
        totalDonations: 0,
        totalEcommerce: 0,
        totalViews: 0,
        totalContent: 0,
        viralContent: 0,
        averageEarningsPerContent: 0,
        topEarningContent: [],
        recentEarnings: [],
        earningsByMonth: [],
        isUnder18: false,
        canReceiveRevenue: true
      };

      await this.storeCreatorEarningsSummary(summary);
      return summary;
    } catch (error) {
      console.error('Error getting creator earnings summary:', error);
      throw error;
    }
  }

  /**
   * Get content revenue breakdown for display
   */
  public async getContentRevenueBreakdown(contentId: string): Promise<{
    donations: { total: number; count: number; breakdown: DonationRevenue[] };
    ecommerce: { total: number; count: number; breakdown: EcommerceRevenue[] };
    total: number;
    totalADA: number;
    totalBTC: number;
  }> {
    try {
      const contentRevenue = await this.getContentRevenue(contentId);
      if (!contentRevenue) {
        throw new Error('Content not found');
      }

      const donationsTotal = contentRevenue.donations.reduce((sum, d) => sum + d.amount, 0);
      const ecommerceTotal = contentRevenue.ecommerce.reduce((sum, e) => sum + e.creatorEarnings, 0);

      return {
        donations: {
          total: donationsTotal,
          count: contentRevenue.donations.length,
          breakdown: contentRevenue.donations
        },
        ecommerce: {
          total: ecommerceTotal,
          count: contentRevenue.ecommerce.length,
          breakdown: contentRevenue.ecommerce
        },
        total: contentRevenue.totalEarnings,
        totalADA: contentRevenue.totalEarningsADA,
        totalBTC: contentRevenue.totalEarningsBTC
      };
    } catch (error) {
      console.error('Error getting content revenue breakdown:', error);
      throw error;
    }
  }

  /**
   * Check if creator can receive revenue (age restrictions)
   */
  public async canCreatorReceiveRevenue(creatorId: string): Promise<boolean> {
    try {
      // This should integrate with your age verification system
      // For now, returning true - implement actual age check
      return true;
    } catch (error) {
      console.error('Error checking creator revenue eligibility:', error);
      return false;
    }
  }

  /**
   * Process on-chain settlement for ecommerce revenue
   */
  private async processOnChainSettlement(ecommerceRevenue: EcommerceRevenue): Promise<void> {
    try {
      // Mock on-chain settlement
      console.log('Processing on-chain settlement:', ecommerceRevenue);
      
      // In real implementation:
      // 1. Send creatorEarnings directly to creator wallet (peer-to-peer)
      // 2. Send protocolEarnings to platform ops wallet (NOT to dispenser)
      // 3. Cover on-chain fees from buyer's payment
      // 4. Update creator's account instantly
      
      const distribution: RevenueDistribution = {
        creatorId: ecommerceRevenue.buyerId, // TODO: replace with actual creator ID
        totalRevenue: ecommerceRevenue.amount,
        creatorShare: ecommerceRevenue.creatorEarnings,
        protocolShare: ecommerceRevenue.protocolEarnings,
        platformShare: ecommerceRevenue.protocolEarnings,
        timestamp: new Date().toISOString(),
        transactionHash: `tx_${Date.now()}`
      };

      await this.storeRevenueDistribution(distribution);
    } catch (error) {
      console.error('Error processing on-chain settlement:', error);
    }
  }

  /**
   * Update creator earnings summary
   */
  private async updateCreatorEarnings(
    creatorId: string,
    amount: number,
    currency: string,
    type: 'donation' | 'ecommerce'
  ): Promise<void> {
    try {
      const summary = await this.getCreatorEarningsSummary(creatorId);
      
      if (currency === 'ADA') {
        summary.totalEarningsADA += amount;
      } else if (currency === 'BTC') {
        summary.totalEarningsBTC += amount;
      }

      if (type === 'donation') {
        summary.totalDonations += amount;
      } else {
        summary.totalEcommerce += amount;
      }

      summary.recentEarnings.unshift({
        id: `earning_${Date.now()}`,
        amount,
        currency,
        type,
        timestamp: new Date().toISOString()
      } as any);

      // Keep only last 50 recent earnings
      if (summary.recentEarnings.length > 50) {
        summary.recentEarnings = summary.recentEarnings.slice(0, 50);
      }

      await this.storeCreatorEarningsSummary(summary);
    } catch (error) {
      console.error('Error updating creator earnings:', error);
    }
  }

  /**
   * Notify about viral content
   */
  private async notifyViralContent(contentRevenue: ContentRevenue): Promise<void> {
    try {
      // This would integrate with your notification service
      console.log('Content went viral:', contentRevenue);
    } catch (error) {
      console.error('Error notifying viral content:', error);
    }
  }

  /**
   * Store content revenue
   */
  private async storeContentRevenue(contentRevenue: ContentRevenue): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${contentRevenue.contentId}`;
      await AsyncStorage.setItem(key, JSON.stringify(contentRevenue));
    } catch (error) {
      console.error('Error storing content revenue:', error);
    }
  }

  /**
   * Store creator earnings summary
   */
  private async storeCreatorEarningsSummary(summary: CreatorEarningsSummary): Promise<void> {
    try {
      const key = `${this.EARNINGS_KEY}_${summary.creatorId}`;
      await AsyncStorage.setItem(key, JSON.stringify(summary));
    } catch (error) {
      console.error('Error storing creator earnings summary:', error);
    }
  }

  /**
   * Store revenue distribution
   */
  private async storeRevenueDistribution(distribution: RevenueDistribution): Promise<void> {
    try {
      const key = `${this.DISTRIBUTION_KEY}_${distribution.creatorId}_${Date.now()}`;
      await AsyncStorage.setItem(key, JSON.stringify(distribution));
    } catch (error) {
      console.error('Error storing revenue distribution:', error);
    }
  }
}

export default ContentCreatorRevenueService;
