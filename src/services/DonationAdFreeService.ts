import { client } from '../aws-config';

export interface AdFreeDonation {
  id: string;
  donorId: string;
  donorName: string;
  serverId: string;
  serverName: string;
  amount: number;
  currency: string;
  donationType: 'bulk_10_creators' | 'individual_creator' | 'server_donation';
  contentCreatorIds: string[];
  expiresAt: string;
  createdAt: string;
  status: 'active' | 'expired' | 'cancelled';
}

export interface ContentCreatorAdFreeStatus {
  creatorId: string;
  creatorName: string;
  isAdFree: boolean;
  adFreeUntil?: string;
  donorCount: number;
  totalDonations: number;
}

export interface ServerDonationStatus {
  serverId: string;
  serverName: string;
  isAdFree: boolean;
  adFreeUntil?: string;
  totalDonations: number;
  donorCount: number;
}

class DonationAdFreeService {
  private static instance: DonationAdFreeService;
  private adFreeStatus: Map<string, boolean> = new Map(); // userId -> isAdFree
  private creatorAdFreeStatus: Map<string, ContentCreatorAdFreeStatus> = new Map();
  private serverAdFreeStatus: Map<string, ServerDonationStatus> = new Map();

  private constructor() {}

  public static getInstance(): DonationAdFreeService {
    if (!DonationAdFreeService.instance) {
      DonationAdFreeService.instance = new DonationAdFreeService();
    }
    return DonationAdFreeService.instance;
  }

  /**
   * Process $10 donation for 10 content creators ($1 each)
   */
  public async processBulkCreatorDonation(params: {
    donorId: string;
    donorName: string;
    serverId: string;
    serverName: string;
    contentCreatorIds: string[];
    currency?: string;
  }): Promise<{ success: boolean; donationId?: string; error?: string }> {
    try {
      if (params.contentCreatorIds.length !== 10) {
        return {
          success: false,
          error: 'Must donate to exactly 10 content creators for bulk donation'
        };
      }

      const donationId = `bulk_donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const currency = params.currency || 'USD';
      const amount = 10; // $10 total
      const individualAmount = 1; // $1 per creator

      // Create donation record
      const donation: AdFreeDonation = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        serverId: params.serverId,
        serverName: params.serverName,
        amount,
        currency,
        donationType: 'bulk_10_creators',
        contentCreatorIds: params.contentCreatorIds,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
        createdAt: new Date().toISOString(),
        status: 'active'
      };

      // Store donation
      await client.models.AdFreeDonation.create(donation);

      // Update creator ad-free status
      for (const creatorId of params.contentCreatorIds) {
        await this.updateCreatorAdFreeStatus(creatorId, individualAmount, currency, donationId);
      }

      // Update user ad-free status
      this.adFreeStatus.set(params.donorId, true);

      return {
        success: true,
        donationId
      };
    } catch (error) {
      console.error('Error processing bulk creator donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process donation'
      };
    }
  }

  /**
   * Process $1 donation to individual content creator
   */
  public async processIndividualCreatorDonation(params: {
    donorId: string;
    donorName: string;
    creatorId: string;
    creatorName: string;
    serverId?: string;
    serverName?: string;
    currency?: string;
  }): Promise<{ success: boolean; donationId?: string; error?: string }> {
    try {
      const donationId = `individual_donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const currency = params.currency || 'USD';
      const amount = 1; // $1 per creator

      // Create donation record
      const donation: AdFreeDonation = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        serverId: params.serverId || 'individual',
        serverName: params.serverName || 'Individual Donation',
        amount,
        currency,
        donationType: 'individual_creator',
        contentCreatorIds: [params.creatorId],
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
        createdAt: new Date().toISOString(),
        status: 'active'
      };

      // Store donation
      await client.models.AdFreeDonation.create(donation);

      // Update creator ad-free status
      await this.updateCreatorAdFreeStatus(params.creatorId, amount, currency, donationId);

      // Update user ad-free status
      this.adFreeStatus.set(params.donorId, true);

      return {
        success: true,
        donationId
      };
    } catch (error) {
      console.error('Error processing individual creator donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process donation'
      };
    }
  }

  /**
   * Process server donation (Discord command)
   */
  public async processServerDonation(params: {
    donorId: string;
    donorName: string;
    serverId: string;
    serverName: string;
    amount: number;
    currency?: string;
  }): Promise<{ success: boolean; donationId?: string; error?: string }> {
    try {
      const donationId = `server_donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const currency = params.currency || 'USD';

      // Create donation record
      const donation: AdFreeDonation = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        serverId: params.serverId,
        serverName: params.serverName,
        amount: params.amount,
        currency,
        donationType: 'server_donation',
        contentCreatorIds: [],
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
        createdAt: new Date().toISOString(),
        status: 'active'
      };

      // Store donation
      await client.models.AdFreeDonation.create(donation);

      // Update server ad-free status
      await this.updateServerAdFreeStatus(params.serverId, params.serverName, params.amount, currency, donationId);

      // Update user ad-free status
      this.adFreeStatus.set(params.donorId, true);

      return {
        success: true,
        donationId
      };
    } catch (error) {
      console.error('Error processing server donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process donation'
      };
    }
  }

  /**
   * Check if user has ad-free access
   */
  public async isUserAdFree(userId: string): Promise<boolean> {
    try {
      // Check cache first
      if (this.adFreeStatus.has(userId)) {
        return this.adFreeStatus.get(userId) || false;
      }

      // Check database for active donations
      const activeDonations = await client.models.AdFreeDonation.query
        .donorId({ eq: userId })
        .status({ eq: 'active' })
        .expiresAt({ gt: new Date().toISOString() })
        .exec();

      const isAdFree = activeDonations.length > 0;
      this.adFreeStatus.set(userId, isAdFree);
      return isAdFree;
    } catch (error) {
      console.error('Error checking user ad-free status:', error);
      return false;
    }
  }

  /**
   * Check if content creator has ad-free status
   */
  public async isCreatorAdFree(creatorId: string): Promise<ContentCreatorAdFreeStatus> {
    try {
      // Check cache first
      if (this.creatorAdFreeStatus.has(creatorId)) {
        return this.creatorAdFreeStatus.get(creatorId)!;
      }

      // Check database for active donations
      const activeDonations = await client.models.AdFreeDonation.query
        .contentCreatorIds({ contains: creatorId })
        .status({ eq: 'active' })
        .expiresAt({ gt: new Date().toISOString() })
        .exec();

      const isAdFree = activeDonations.length > 0;
      const totalDonations = activeDonations.reduce((sum, donation) => sum + donation.amount, 0);
      const donorCount = new Set(activeDonations.map(d => d.donorId)).size;

      const status: ContentCreatorAdFreeStatus = {
        creatorId,
        creatorName: activeDonations[0]?.donorName || 'Unknown',
        isAdFree,
        adFreeUntil: isAdFree ? activeDonations[0]?.expiresAt : undefined,
        donorCount,
        totalDonations
      };

      this.creatorAdFreeStatus.set(creatorId, status);
      return status;
    } catch (error) {
      console.error('Error checking creator ad-free status:', error);
      return {
        creatorId,
        creatorName: 'Unknown',
        isAdFree: false,
        donorCount: 0,
        totalDonations: 0
      };
    }
  }

  /**
   * Check if server has ad-free status
   */
  public async isServerAdFree(serverId: string): Promise<ServerDonationStatus> {
    try {
      // Check cache first
      if (this.serverAdFreeStatus.has(serverId)) {
        return this.serverAdFreeStatus.get(serverId)!;
      }

      // Check database for active donations
      const activeDonations = await client.models.AdFreeDonation.query
        .serverId({ eq: serverId })
        .status({ eq: 'active' })
        .expiresAt({ gt: new Date().toISOString() })
        .exec();

      const isAdFree = activeDonations.length > 0;
      const totalDonations = activeDonations.reduce((sum, donation) => sum + donation.amount, 0);
      const donorCount = new Set(activeDonations.map(d => d.donorId)).size;

      const status: ServerDonationStatus = {
        serverId,
        serverName: activeDonations[0]?.serverName || 'Unknown Server',
        isAdFree,
        adFreeUntil: isAdFree ? activeDonations[0]?.expiresAt : undefined,
        totalDonations,
        donorCount
      };

      this.serverAdFreeStatus.set(serverId, status);
      return status;
    } catch (error) {
      console.error('Error checking server ad-free status:', error);
      return {
        serverId,
        serverName: 'Unknown Server',
        isAdFree: false,
        totalDonations: 0,
        donorCount: 0
      };
    }
  }

  /**
   * Update creator ad-free status
   */
  private async updateCreatorAdFreeStatus(
    creatorId: string,
    amount: number,
    currency: string,
    donationId: string
  ): Promise<void> {
    try {
      // Get or create creator status
      let status = this.creatorAdFreeStatus.get(creatorId);
      if (!status) {
        status = {
          creatorId,
          creatorName: 'Unknown',
          isAdFree: false,
          donorCount: 0,
          totalDonations: 0
        };
      }

      // Update status
      status.isAdFree = true;
      status.totalDonations += amount;
      status.donorCount += 1;
      status.adFreeUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      this.creatorAdFreeStatus.set(creatorId, status);

      // Store in database
      await client.models.ContentCreatorAdFreeStatus.create({
        creatorId,
        isAdFree: true,
        adFreeUntil: status.adFreeUntil,
        totalDonations: status.totalDonations,
        donorCount: status.donorCount,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating creator ad-free status:', error);
    }
  }

  /**
   * Update server ad-free status
   */
  private async updateServerAdFreeStatus(
    serverId: string,
    serverName: string,
    amount: number,
    currency: string,
    donationId: string
  ): Promise<void> {
    try {
      // Get or create server status
      let status = this.serverAdFreeStatus.get(serverId);
      if (!status) {
        status = {
          serverId,
          serverName,
          isAdFree: false,
          totalDonations: 0,
          donorCount: 0
        };
      }

      // Update status
      status.isAdFree = true;
      status.totalDonations += amount;
      status.donorCount += 1;
      status.adFreeUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      this.serverAdFreeStatus.set(serverId, status);

      // Store in database
      await client.models.ServerAdFreeStatus.create({
        serverId,
        serverName,
        isAdFree: true,
        adFreeUntil: status.adFreeUntil,
        totalDonations: status.totalDonations,
        donorCount: status.donorCount,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating server ad-free status:', error);
    }
  }

  /**
   * Get available content creators for donation
   */
  public async getAvailableContentCreators(): Promise<Array<{ id: string; name: string; isAdFree: boolean }>> {
    try {
      // This would typically come from your content creator database
      // For now, return a mock list
      const creators = [
        { id: 'creator1', name: 'Creator One', isAdFree: false },
        { id: 'creator2', name: 'Creator Two', isAdFree: false },
        { id: 'creator3', name: 'Creator Three', isAdFree: false },
        { id: 'creator4', name: 'Creator Four', isAdFree: false },
        { id: 'creator5', name: 'Creator Five', isAdFree: false },
        { id: 'creator6', name: 'Creator Six', isAdFree: false },
        { id: 'creator7', name: 'Creator Seven', isAdFree: false },
        { id: 'creator8', name: 'Creator Eight', isAdFree: false },
        { id: 'creator9', name: 'Creator Nine', isAdFree: false },
        { id: 'creator10', name: 'Creator Ten', isAdFree: false }
      ];

      // Check ad-free status for each creator
      for (const creator of creators) {
        const status = await this.isCreatorAdFree(creator.id);
        creator.isAdFree = status.isAdFree;
      }

      return creators;
    } catch (error) {
      console.error('Error getting available content creators:', error);
      return [];
    }
  }

  /**
   * Clear expired ad-free statuses
   */
  public async clearExpiredStatuses(): Promise<void> {
    try {
      const now = new Date().toISOString();
      
      // Update expired donations
      await client.models.AdFreeDonation.update({
        status: 'expired'
      }).where({
        status: 'active',
        expiresAt: { lt: now }
      });

      // Clear cache
      this.adFreeStatus.clear();
      this.creatorAdFreeStatus.clear();
      this.serverAdFreeStatus.clear();

      console.log('Cleared expired ad-free statuses');
    } catch (error) {
      console.error('Error clearing expired statuses:', error);
    }
  }
}

export default DonationAdFreeService;
