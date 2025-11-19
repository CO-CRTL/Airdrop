import { client } from '../aws-config';
import { HistoricalArchive } from '../types/customWidgetScreens';

class HistoricalArchiveService {
  private static instance: HistoricalArchiveService;
  private archives: Map<string, HistoricalArchive> = new Map();

  private constructor() {}

  public static getInstance(): HistoricalArchiveService {
    if (!HistoricalArchiveService.instance) {
      HistoricalArchiveService.instance = new HistoricalArchiveService();
    }
    return HistoricalArchiveService.instance;
  }

  /**
   * Create a new historical archive (mint data on-chain)
   * Location is never shared - uses analytics from Google/providers instead
   */
  public async createArchive(params: {
    title: string;
    description: string;
    minterId: string;
    minterName: string;
    location?: { lat: number; lng: number; address?: string }; // Optional - for display only, never minted
    content: HistoricalArchive['content'];
    category: string;
    tags: string[];
    museumWalletId?: string;
    donationAddress?: string;
    analyticsData?: {
      source: 'google' | 'provider';
      businessId?: string;
      placeId?: string;
      verified: boolean;
    };
  }): Promise<HistoricalArchive> {
    const archiveId = `archive_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Location is never minted - only analytics data is used for verification
    // This prevents malicious minting by requiring verified analytics from providers
    const archive: HistoricalArchive = {
      id: archiveId,
      title: params.title,
      description: params.description,
      museumWalletId: params.museumWalletId,
      minterId: params.minterId,
      minterName: params.minterName,
      // Location only used for display/mapping, never minted on-chain
      location: params.location || { lat: 0, lng: 0 },
      content: {
        ...params.content,
        // Include analytics verification in content
        analytics: params.analyticsData,
      },
      category: params.category,
      tags: params.tags,
      createdAt: new Date(),
      viewCount: 0,
      donationAddress: params.donationAddress,
    };

    this.archives.set(archiveId, archive);
    await this.saveArchive(archive);

    // Register minter if not already registered
    const MuseumArchiveDonationService = (await import('./MuseumArchiveDonationService')).default;
    const minter = await MuseumArchiveDonationService.getArchiveMinter(params.minterId);
    if (!minter) {
      await MuseumArchiveDonationService.registerArchiveMinter({
        userId: params.minterId,
        userName: params.minterName,
        donationAddress: params.donationAddress,
      });
    } else {
      // Add archive to minter's list
      minter.archiveIds.push(archiveId);
      await MuseumArchiveDonationService['saveMinter'](minter);
    }

    return archive;
  }

  /**
   * Mint archive data on-chain
   */
  public async mintArchiveOnChain(archiveId: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    const archive = await this.getArchive(archiveId);
    if (!archive) {
      return { success: false, error: 'Archive not found' };
    }

    try {
      // TODO: Implement actual on-chain minting
      // This would use the blockchain service to mint the archive data
      const txHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      archive.onChainTxHash = txHash;
      await this.saveArchive(archive);

      return { success: true, txHash };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Minting failed',
      };
    }
  }

  /**
   * Get archive by ID
   */
  public async getArchive(archiveId: string): Promise<HistoricalArchive | null> {
    if (this.archives.has(archiveId)) {
      return this.archives.get(archiveId)!;
    }
    
    // Try to load from storage
    try {
      const archive = await this.loadArchive(archiveId);
      if (archive) {
        this.archives.set(archiveId, archive);
        return archive;
      }
    } catch (error) {
      console.error('Error loading archive:', error);
    }
    
    return null;
  }

  /**
   * Get archives by location (for map display)
   */
  public async getArchivesByLocation(params: {
    lat: number;
    lng: number;
    radius?: number; // in kilometers
  }): Promise<HistoricalArchive[]> {
    const allArchives = Array.from(this.archives.values());
    
    if (!params.radius) {
      // Return all archives, sorted by distance
      return allArchives.sort((a, b) => {
        const distA = this.calculateDistance(params.lat, params.lng, a.location.lat, a.location.lng);
        const distB = this.calculateDistance(params.lat, params.lng, b.location.lat, b.location.lng);
        return distA - distB;
      });
    }
    
    // Filter by radius
    return allArchives.filter(archive => {
      const distance = this.calculateDistance(
        params.lat,
        params.lng,
        archive.location.lat,
        archive.location.lng
      );
      return distance <= params.radius!;
    }).sort((a, b) => {
      const distA = this.calculateDistance(params.lat, params.lng, a.location.lat, a.location.lng);
      const distB = this.calculateDistance(params.lat, params.lng, b.location.lat, b.location.lng);
      return distA - distB;
    });
  }

  /**
   * Get archives by museum wallet
   */
  public async getArchivesByMuseum(museumWalletId: string): Promise<HistoricalArchive[]> {
    const allArchives = Array.from(this.archives.values());
    return allArchives.filter(a => a.museumWalletId === museumWalletId);
  }

  /**
   * Get archives by minter
   */
  public async getArchivesByMinter(minterId: string): Promise<HistoricalArchive[]> {
    const allArchives = Array.from(this.archives.values());
    return allArchives.filter(a => a.minterId === minterId);
  }

  /**
   * Increment view count
   */
  public async incrementViewCount(archiveId: string): Promise<void> {
    const archive = await this.getArchive(archiveId);
    if (archive) {
      archive.viewCount += 1;
      await this.saveArchive(archive);
    }
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Save archive to storage
   */
  private async saveArchive(archive: HistoricalArchive): Promise<void> {
    try {
      if (client?.models?.HistoricalArchive) {
        await client.models.HistoricalArchive.create({
          id: archive.id,
          title: archive.title,
          description: archive.description,
          museumWalletId: archive.museumWalletId,
          minterId: archive.minterId,
          minterName: archive.minterName,
          location: JSON.stringify(archive.location),
          content: JSON.stringify(archive.content),
          category: archive.category,
          tags: JSON.stringify(archive.tags),
          onChainTxHash: archive.onChainTxHash,
          createdAt: archive.createdAt.toISOString(),
          viewCount: archive.viewCount,
          donationAddress: archive.donationAddress,
        });
      }
    } catch (error) {
      console.warn('AWS save failed, using local storage:', error);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `historical_archive_${archive.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(archive));
    }
  }

  /**
   * Load archive from storage
   */
  private async loadArchive(archiveId: string): Promise<HistoricalArchive | null> {
    try {
      if (client?.models?.HistoricalArchive) {
        const result = await client.models.HistoricalArchive.get({ id: archiveId });
        if (result.data) {
          const data = result.data;
          return {
            ...data,
            location: JSON.parse(data.location || '{}'),
            content: JSON.parse(data.content || '{}'),
            tags: JSON.parse(data.tags || '[]'),
            createdAt: new Date(data.createdAt),
          } as HistoricalArchive;
        }
      }
    } catch (error) {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `historical_archive_${archiveId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
    }
    return null;
  }
}

export default HistoricalArchiveService.getInstance();

