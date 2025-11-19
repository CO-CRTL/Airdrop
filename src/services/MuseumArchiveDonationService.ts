import { client } from '../aws-config';
import { MuseumWallet } from '../types/customWidgetScreens';

export interface MuseumDonation {
  id: string;
  donorId: string;
  donorName: string;
  museumWalletId?: string;
  archiveId?: string; // For donations to specific archive minters
  minterId?: string; // User who minted the archive/information
  amount: number;
  currency: string;
  message?: string;
  timestamp: Date;
  transactionHash?: string;
  status: 'pending' | 'completed' | 'failed';
}

export interface ArchiveMinter {
  id: string;
  userId: string;
  userName: string;
  archiveIds: string[]; // Archives they've minted
  totalDonations: number;
  donationAddress?: string; // Wallet address for donations
}

class MuseumArchiveDonationService {
  private static instance: MuseumArchiveDonationService;
  private donations: Map<string, MuseumDonation> = new Map();
  private minters: Map<string, ArchiveMinter> = new Map();

  private constructor() {}

  public static getInstance(): MuseumArchiveDonationService {
    if (!MuseumArchiveDonationService.instance) {
      MuseumArchiveDonationService.instance = new MuseumArchiveDonationService();
    }
    return MuseumArchiveDonationService.instance;
  }

  /**
   * Register a museum wallet for donations
   */
  public async registerMuseumWallet(museumWallet: MuseumWallet): Promise<void> {
    // Museum wallets can receive donations
    // This is handled through the museum wallet's wallet address
  }

  /**
   * Register an archive minter (user who mints archives)
   */
  public async registerArchiveMinter(params: {
    userId: string;
    userName: string;
    donationAddress?: string;
  }): Promise<ArchiveMinter> {
    const minter: ArchiveMinter = {
      id: `minter_${params.userId}`,
      userId: params.userId,
      userName: params.userName,
      archiveIds: [],
      totalDonations: 0,
      donationAddress: params.donationAddress,
    };

    this.minters.set(minter.id, minter);
    await this.saveMinter(minter);
    return minter;
  }

  /**
   * Get archive minter by user ID
   */
  public async getArchiveMinter(userId: string): Promise<ArchiveMinter | null> {
    const minterId = `minter_${userId}`;
    if (this.minters.has(minterId)) {
      return this.minters.get(minterId)!;
    }
    
    // Try to load from storage
    try {
      const minter = await this.loadMinter(minterId);
      if (minter) {
        this.minters.set(minterId, minter);
        return minter;
      }
    } catch (error) {
      console.error('Error loading minter:', error);
    }
    
    return null;
  }

  /**
   * Process donation to museum wallet or archive minter
   */
  public async processDonation(params: {
    donorId: string;
    donorName: string;
    museumWalletId?: string;
    archiveId?: string;
    minterId?: string;
    amount: number;
    currency: string;
    message?: string;
    transactionHash?: string;
  }): Promise<{ success: boolean; donationId?: string; error?: string }> {
    try {
      const donationId = `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const donation: MuseumDonation = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        museumWalletId: params.museumWalletId,
        archiveId: params.archiveId,
        minterId: params.minterId,
        amount: params.amount,
        currency: params.currency,
        message: params.message,
        timestamp: new Date(),
        transactionHash: params.transactionHash,
        status: params.transactionHash ? 'completed' : 'pending',
      };

      this.donations.set(donationId, donation);
      await this.saveDonation(donation);

      // Update minter stats if applicable
      if (params.minterId) {
        const minter = await this.getArchiveMinter(params.minterId);
        if (minter) {
          minter.totalDonations += params.amount;
          await this.saveMinter(minter);
        }
      }

      return { success: true, donationId };
    } catch (error) {
      console.error('Error processing donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Donation processing failed',
      };
    }
  }

  /**
   * Get donations for a museum wallet
   */
  public async getMuseumDonations(museumWalletId: string): Promise<MuseumDonation[]> {
    const allDonations = Array.from(this.donations.values());
    return allDonations.filter(d => d.museumWalletId === museumWalletId);
  }

  /**
   * Get donations for an archive minter
   */
  public async getMinterDonations(minterId: string): Promise<MuseumDonation[]> {
    const allDonations = Array.from(this.donations.values());
    return allDonations.filter(d => d.minterId === minterId);
  }

  /**
   * Get donations for a specific archive
   */
  public async getArchiveDonations(archiveId: string): Promise<MuseumDonation[]> {
    const allDonations = Array.from(this.donations.values());
    return allDonations.filter(d => d.archiveId === archiveId);
  }

  /**
   * Save donation to storage
   */
  private async saveDonation(donation: MuseumDonation): Promise<void> {
    try {
      if (client?.models?.MuseumDonation) {
        await client.models.MuseumDonation.create({
          id: donation.id,
          donorId: donation.donorId,
          donorName: donation.donorName,
          museumWalletId: donation.museumWalletId,
          archiveId: donation.archiveId,
          minterId: donation.minterId,
          amount: donation.amount,
          currency: donation.currency,
          message: donation.message,
          timestamp: donation.timestamp.toISOString(),
          transactionHash: donation.transactionHash,
          status: donation.status,
        });
      }
    } catch (error) {
      console.warn('AWS save failed, using local storage:', error);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `museum_donation_${donation.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(donation));
    }
  }

  /**
   * Save minter to storage
   */
  private async saveMinter(minter: ArchiveMinter): Promise<void> {
    try {
      if (client?.models?.ArchiveMinter) {
        await client.models.ArchiveMinter.create({
          id: minter.id,
          userId: minter.userId,
          userName: minter.userName,
          archiveIds: JSON.stringify(minter.archiveIds),
          totalDonations: minter.totalDonations,
          donationAddress: minter.donationAddress,
        });
      }
    } catch (error) {
      console.warn('AWS save failed, using local storage:', error);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `archive_minter_${minter.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(minter));
    }
  }

  /**
   * Load minter from storage
   */
  private async loadMinter(minterId: string): Promise<ArchiveMinter | null> {
    try {
      if (client?.models?.ArchiveMinter) {
        const result = await client.models.ArchiveMinter.get({ id: minterId });
        if (result.data) {
          const data = result.data;
          return {
            ...data,
            archiveIds: JSON.parse(data.archiveIds || '[]'),
          } as ArchiveMinter;
        }
      }
    } catch (error) {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `archive_minter_${minterId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
    }
    return null;
  }
}

export default MuseumArchiveDonationService.getInstance();

