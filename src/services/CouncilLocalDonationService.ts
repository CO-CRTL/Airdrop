import { client } from '../aws-config';
import OAuthService from './OAuthService';

export interface CouncilLocalEntity {
  id: string;
  name: string;
  type: 'council' | 'local' | 'trust' | 'organization';
  description?: string;
  oauthProvider?: 'google' | 'discord' | 'unity';
  oauthAccountId?: string; // OAuth account identifier
  walletAddress?: string; // Wallet address from OAuth account (only shown when OAuth is present)
  donationAddress?: string; // Direct donation address
  location?: {
    city?: string;
    region?: string;
    country?: string;
  };
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CouncilLocalDonation {
  id: string;
  donorId: string;
  donorName: string;
  entityId: string;
  amount: number;
  currency: string;
  message?: string;
  timestamp: Date;
  transactionHash?: string;
  status: 'pending' | 'completed' | 'failed';
}

class CouncilLocalDonationService {
  private static instance: CouncilLocalDonationService;
  private entities: Map<string, CouncilLocalEntity> = new Map();
  private donations: Map<string, CouncilLocalDonation> = new Map();

  private constructor() {}

  public static getInstance(): CouncilLocalDonationService {
    if (!CouncilLocalDonationService.instance) {
      CouncilLocalDonationService.instance = new CouncilLocalDonationService();
    }
    return CouncilLocalDonationService.instance;
  }

  /**
   * Register a council/local entity (e.g., National Trust)
   * Only appears when OAuth is present and shows wallet address from Google account
   */
  public async registerEntity(params: {
    name: string;
    type: 'council' | 'local' | 'trust' | 'organization';
    description?: string;
    oauthProvider: 'google' | 'discord' | 'unity';
    oauthAccountId: string;
    location?: {
      city?: string;
      region?: string;
      country?: string;
    };
  }): Promise<CouncilLocalEntity> {
    const entityId = `entity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Get wallet address from OAuth account
    const oauthService = OAuthService.getInstance();
    const oauthUser = await (oauthService as any).getOAuthUser?.(params.oauthAccountId, params.oauthProvider);
    const walletAddress = oauthUser?.walletAddress;

    const entity: CouncilLocalEntity = {
      id: entityId,
      name: params.name,
      type: params.type,
      description: params.description,
      oauthProvider: params.oauthProvider,
      oauthAccountId: params.oauthAccountId,
      walletAddress, // Only set if OAuth is present
      donationAddress: walletAddress, // Use wallet address for donations
      location: params.location,
      verified: false, // Requires verification
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.entities.set(entityId, entity);
    await this.saveEntity(entity);
    return entity;
  }

  /**
   * Get entities that are visible (only when OAuth is present)
   */
  public async getVisibleEntities(userId?: string): Promise<CouncilLocalEntity[]> {
    const oauthService = OAuthService.getInstance();
    
    // Only return entities if user has OAuth connections
    if (userId) {
      const connectedProviders = await oauthService.getConnectedProviders(userId);
      if (connectedProviders.length === 0) {
        return []; // No OAuth = no visible entities
      }
    }

    // Return all entities (they only show wallet address when OAuth is present)
    return Array.from(this.entities.values());
  }

  /**
   * Get entity by ID
   */
  public async getEntity(entityId: string): Promise<CouncilLocalEntity | null> {
    if (this.entities.has(entityId)) {
      return this.entities.get(entityId)!;
    }
    
    try {
      const entity = await this.loadEntity(entityId);
      if (entity) {
        this.entities.set(entityId, entity);
        return entity;
      }
    } catch (error) {
      console.error('Error loading entity:', error);
    }
    
    return null;
  }

  /**
   * Process donation to council/local entity
   */
  public async processDonation(params: {
    donorId: string;
    donorName: string;
    entityId: string;
    amount: number;
    currency: string;
    message?: string;
    transactionHash?: string;
  }): Promise<{ success: boolean; donationId?: string; error?: string }> {
    try {
      const entity = await this.getEntity(params.entityId);
      if (!entity) {
        return { success: false, error: 'Entity not found' };
      }

      // Only allow donations if OAuth is present (entity has wallet address)
      if (!entity.walletAddress) {
        return { success: false, error: 'Entity wallet address not available. OAuth connection required.' };
      }

      const donationId = `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const donation: CouncilLocalDonation = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        entityId: params.entityId,
        amount: params.amount,
        currency: params.currency,
        message: params.message,
        timestamp: new Date(),
        transactionHash: params.transactionHash,
        status: params.transactionHash ? 'completed' : 'pending',
      };

      this.donations.set(donationId, donation);
      await this.saveDonation(donation);

      return { success: true, donationId };
    } catch (error) {
      console.error('Error processing donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process donation',
      };
    }
  }

  /**
   * Get donations for an entity
   */
  public async getEntityDonations(entityId: string): Promise<CouncilLocalDonation[]> {
    return Array.from(this.donations.values()).filter(d => d.entityId === entityId);
  }

  /**
   * Save entity to storage
   */
  private async saveEntity(entity: CouncilLocalEntity): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(
        `council_local_entity_${entity.id}`,
        JSON.stringify(entity)
      );
    } catch (error) {
      console.error('Error saving entity:', error);
    }
  }

  /**
   * Load entity from storage
   */
  private async loadEntity(entityId: string): Promise<CouncilLocalEntity | null> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem(`council_local_entity_${entityId}`);
      if (data) {
        const entity = JSON.parse(data);
        entity.createdAt = new Date(entity.createdAt);
        entity.updatedAt = new Date(entity.updatedAt);
        return entity;
      }
    } catch (error) {
      console.error('Error loading entity:', error);
    }
    return null;
  }

  /**
   * Save donation to storage
   */
  private async saveDonation(donation: CouncilLocalDonation): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(
        `council_local_donation_${donation.id}`,
        JSON.stringify(donation)
      );
    } catch (error) {
      console.error('Error saving donation:', error);
    }
  }
}

export default CouncilLocalDonationService;

