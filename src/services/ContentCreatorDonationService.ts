import { client } from '../aws-config';

export interface ContentCreator {
  id: string;
  name: string;
  walletAddress: string;
  totalDonations: number;
  monthlyDonations: number;
  qualityScore: number;
  totalViewers: number;
  isVerified: boolean;
  createdAt: string;
  lastDonationDate?: string;
}

export interface DonationRecord {
  id: string;
  donorId: string;
  donorName: string;
  creatorId: string;
  creatorName: string;
  amount: number;
  currency: string;
  message?: string;
  timestamp: string;
  qualityRating?: number;
  isDnF: boolean; // Donate and Follow
  monthYear: string; // Format: "2024-01"
}

export interface DonationStats {
  totalDonated: number;
  monthlyDonated: number;
  totalDonations: number;
  monthlyDonations: number;
  averageDonation: number;
  topCreators: Array<{
    creatorId: string;
    creatorName: string;
    amount: number;
    percentage: number;
  }>;
  qualityMetrics: {
    averageQuality: number;
    totalViewers: number;
    viewerToDonationRatio: number;
  };
}

export interface MonthlyDonationLimit {
  userId: string;
  monthYear: string;
  totalDonated: number;
  maxDonations: number;
  remainingDonations: number;
  lastResetDate: string;
}

class ContentCreatorDonationService {
  private static instance: ContentCreatorDonationService;
  private readonly MONTHLY_DONATION_LIMIT = Infinity; // No limit on donations
  private readonly MIN_DONATION_AMOUNT = 0.1; // Minimum 0.1 ADA
  private readonly MAX_DONATION_AMOUNT = 1000; // Maximum 1000 ADA
  private readonly QUALITY_WEIGHT = 0.3; // 30% weight for quality in calculations

  private constructor() {}

  public static getInstance(): ContentCreatorDonationService {
    if (!ContentCreatorDonationService.instance) {
      ContentCreatorDonationService.instance = new ContentCreatorDonationService();
    }
    return ContentCreatorDonationService.instance;
  }

  /**
   * Get all content creators with their stats
   */
  public async getContentCreators(): Promise<ContentCreator[]> {
    try {
      const { data: creators } = await client.models.ContentCreator.list();
      return creators || [];
    } catch (error) {
      console.error('Error fetching content creators:', error);
      return [];
    }
  }

  /**
   * Get content creator by ID
   */
  public async getContentCreator(creatorId: string): Promise<ContentCreator | null> {
    try {
      const { data: creator } = await client.models.ContentCreator.get({ id: creatorId });
      return creator || null;
    } catch (error) {
      console.error('Error fetching content creator:', error);
      return null;
    }
  }

  /**
   * Create or update content creator
   */
  public async createOrUpdateCreator(creatorData: Partial<ContentCreator>): Promise<ContentCreator> {
    try {
      if (creatorData.id) {
        // Update existing creator
        const { data: updatedCreator } = await client.models.ContentCreator.update({
          id: creatorData.id,
          ...creatorData
        });
        return updatedCreator!;
      } else {
        // Create new creator
        const { data: newCreator } = await client.models.ContentCreator.create({
          id: `creator_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: creatorData.name || 'Unknown Creator',
          walletAddress: creatorData.walletAddress || '',
          totalDonations: 0,
          monthlyDonations: 0,
          qualityScore: 0,
          totalViewers: 0,
          isVerified: false,
          createdAt: new Date().toISOString(),
          ...creatorData
        });
        return newCreator!;
      }
    } catch (error) {
      console.error('Error creating/updating content creator:', error);
      throw error;
    }
  }

  /**
   * Process donation to content creator
   */
  public async processDonation(params: {
    donorId: string;
    donorName: string;
    creatorId: string;
    amount: number;
    currency: string;
    message?: string;
    isDnF: boolean;
    qualityRating?: number;
  }): Promise<{ success: boolean; error?: string; donationId?: string }> {
    try {
      // Validate donation amount
      if (params.amount < this.MIN_DONATION_AMOUNT || params.amount > this.MAX_DONATION_AMOUNT) {
        return {
          success: false,
          error: `Donation amount must be between ${this.MIN_DONATION_AMOUNT} and ${this.MAX_DONATION_AMOUNT} ${params.currency}`
        };
      }

      // Check monthly donation limit
      const canDonate = await this.checkMonthlyDonationLimit(params.donorId);
      if (!canDonate.allowed) {
        return {
          success: false,
          error: canDonate.reason || 'Monthly donation limit reached'
        };
      }

      // Get creator info
      const creator = await this.getContentCreator(params.creatorId);
      if (!creator) {
        return {
          success: false,
          error: 'Content creator not found'
        };
      }

      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
      const donationId = `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create donation record
      const donationRecord: DonationRecord = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        creatorId: params.creatorId,
        creatorName: creator.name,
        amount: params.amount,
        currency: params.currency,
        message: params.message,
        timestamp: new Date().toISOString(),
        qualityRating: params.qualityRating,
        isDnF: params.isDnF,
        monthYear: currentMonth
      };

      // Store donation record
      await client.models.DonationRecord.create(donationRecord);

      // Update creator stats
      await this.updateCreatorStats(params.creatorId, params.amount, params.qualityRating);

      // Update monthly donation limit
      await this.updateMonthlyDonationLimit(params.donorId, params.amount);

      // If DnF (Donate and Follow), handle follow logic
      if (params.isDnF) {
        await this.handleDonateAndFollow(params.donorId, params.creatorId);
      }

      return {
        success: true,
        donationId
      };
    } catch (error) {
      console.error('Error processing donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Donation processing failed'
      };
    }
  }

  /**
   * Check if user can make a donation this month
   */
  public async checkMonthlyDonationLimit(userId: string): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      // Get user's monthly donation limit
      const { data: limitRecord } = await client.models.MonthlyDonationLimit.get({
        userId,
        monthYear: currentMonth
      });

      if (!limitRecord) {
        // First donation this month - create limit record
        await client.models.MonthlyDonationLimit.create({
          userId,
          monthYear: currentMonth,
          totalDonated: 0,
          maxDonations: this.MONTHLY_DONATION_LIMIT,
          remainingDonations: this.MONTHLY_DONATION_LIMIT,
          lastResetDate: new Date().toISOString()
        });
        return { allowed: true };
      }

      if (limitRecord.remainingDonations <= 0) {
        return {
          allowed: false,
          reason: 'You have reached your monthly donation limit. You can only donate once per month.'
        };
      }

      return { allowed: true };
    } catch (error) {
      console.error('Error checking monthly donation limit:', error);
      return { allowed: false, reason: 'Error checking donation limits' };
    }
  }

  /**
   * Update monthly donation limit after successful donation
   */
  private async updateMonthlyDonationLimit(userId: string, amount: number): Promise<void> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      const { data: limitRecord } = await client.models.MonthlyDonationLimit.get({
        userId,
        monthYear: currentMonth
      });

      if (limitRecord) {
        await client.models.MonthlyDonationLimit.update({
          userId,
          monthYear: currentMonth,
          totalDonated: limitRecord.totalDonated + amount,
          remainingDonations: Math.max(0, limitRecord.remainingDonations - 1),
          lastResetDate: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error updating monthly donation limit:', error);
    }
  }

  /**
   * Update creator statistics after donation
   */
  private async updateCreatorStats(creatorId: string, amount: number, qualityRating?: number): Promise<void> {
    try {
      const creator = await this.getContentCreator(creatorId);
      if (!creator) return;

      const currentMonth = new Date().toISOString().slice(0, 7);
      const isCurrentMonth = creator.lastDonationDate?.startsWith(currentMonth);

      // Update total donations
      const newTotalDonations = creator.totalDonations + amount;
      const newMonthlyDonations = isCurrentMonth ? creator.monthlyDonations + amount : amount;

      // Update quality score if rating provided
      let newQualityScore = creator.qualityScore;
      if (qualityRating && qualityRating > 0) {
        const totalRatings = creator.totalViewers || 1;
        newQualityScore = ((creator.qualityScore * totalRatings) + qualityRating) / (totalRatings + 1);
      }

      await client.models.ContentCreator.update({
        id: creatorId,
        totalDonations: newTotalDonations,
        monthlyDonations: newMonthlyDonations,
        qualityScore: newQualityScore,
        lastDonationDate: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating creator stats:', error);
    }
  }

  /**
   * Handle Donate and Follow functionality
   */
  private async handleDonateAndFollow(donorId: string, creatorId: string): Promise<void> {
    try {
      // Create follow relationship
      await client.models.CreatorFollow.create({
        id: `follow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        followerId: donorId,
        creatorId: creatorId,
        followedAt: new Date().toISOString()
      });

      // Update creator's follower count
      const creator = await this.getContentCreator(creatorId);
      if (creator) {
        await client.models.ContentCreator.update({
          id: creatorId,
          totalViewers: creator.totalViewers + 1
        });
      }
    } catch (error) {
      console.error('Error handling donate and follow:', error);
    }
  }

  /**
   * Get donation statistics for a user
   */
  public async getDonationStats(userId: string): Promise<DonationStats> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      // Get all donations by user
      const { data: donations } = await client.models.DonationRecord.list({
        filter: { donorId: { eq: userId } }
      });

      const monthlyDonations = donations?.filter(d => d.monthYear === currentMonth) || [];
      const totalDonated = donations?.reduce((sum, d) => sum + d.amount, 0) || 0;
      const monthlyDonated = monthlyDonations.reduce((sum, d) => sum + d.amount, 0);

      // Calculate top creators
      const creatorTotals = new Map<string, { name: string; amount: number }>();
      donations?.forEach(donation => {
        const existing = creatorTotals.get(donation.creatorId);
        if (existing) {
          existing.amount += donation.amount;
        } else {
          creatorTotals.set(donation.creatorId, {
            name: donation.creatorName,
            amount: donation.amount
          });
        }
      });

      const topCreators = Array.from(creatorTotals.entries())
        .map(([creatorId, data]) => ({
          creatorId,
          creatorName: data.name,
          amount: data.amount,
          percentage: totalDonated > 0 ? (data.amount / totalDonated) * 100 : 0
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      // Calculate quality metrics
      const qualityRatings = donations?.filter(d => d.qualityRating && d.qualityRating > 0) || [];
      const averageQuality = qualityRatings.length > 0 
        ? qualityRatings.reduce((sum, d) => sum + (d.qualityRating || 0), 0) / qualityRatings.length
        : 0;

      const totalViewers = donations?.length || 0;
      const viewerToDonationRatio = totalViewers > 0 ? totalDonated / totalViewers : 0;

      return {
        totalDonated,
        monthlyDonated,
        totalDonations: donations?.length || 0,
        monthlyDonations: monthlyDonations.length,
        averageDonation: donations?.length ? totalDonated / donations.length : 0,
        topCreators,
        qualityMetrics: {
          averageQuality,
          totalViewers,
          viewerToDonationRatio
        }
      };
    } catch (error) {
      console.error('Error getting donation stats:', error);
      return {
        totalDonated: 0,
        monthlyDonated: 0,
        totalDonations: 0,
        monthlyDonations: 0,
        averageDonation: 0,
        topCreators: [],
        qualityMetrics: {
          averageQuality: 0,
          totalViewers: 0,
          viewerToDonationRatio: 0
        }
      };
    }
  }

  /**
   * Get top content creators by donations
   */
  public async getTopCreators(limit: number = 10): Promise<ContentCreator[]> {
    try {
      const { data: creators } = await client.models.ContentCreator.list({
        limit,
        sort: { totalDonations: 'DESC' }
      });
      return creators || [];
    } catch (error) {
      console.error('Error getting top creators:', error);
      return [];
    }
  }

  /**
   * Reset monthly donation limits (run this monthly)
   */
  public async resetMonthlyLimits(): Promise<void> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      // Get all limit records for previous months
      const { data: oldLimits } = await client.models.MonthlyDonationLimit.list({
        filter: { monthYear: { ne: currentMonth } }
      });

      // Delete old limit records
      if (oldLimits) {
        for (const limit of oldLimits) {
          await client.models.MonthlyDonationLimit.delete({
            userId: limit.userId,
            monthYear: limit.monthYear
          });
        }
      }

      console.log('Monthly donation limits reset successfully');
    } catch (error) {
      console.error('Error resetting monthly limits:', error);
    }
  }
}

export default ContentCreatorDonationService;
