import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

// Realms store items 7+ times across nodes
const MIN_STORAGE_NODES = 7;
const CLOUD_REALM_ID = 'coin_realm';

export interface Realm {
  id: string;
  name: string;
  ownerId: string;
  ownerWallet: string;
  nftPolicyId?: string; // NFT minted to prove ownership
  nftAssetId?: string;
  isSoulBound: boolean; // Cannot be transferred, only burnt
  isPublic: boolean;
  storageNodes: string[]; // 7+ nodes for storage
  cloudHosted: boolean; // Cloud hosts Coin Realm
  rentedCompute?: string; // Rented compute can also host
  createdAt: string;
  despawnTime?: number; // Set by owner
  renderDistance?: number; // Player render distance affects despawn
  requiresScanning: boolean; // Private realms don't need scanning
  comboRestrictions?: RealmCombo;
  creativeEnabled: boolean;
  landingEnabled: boolean;
  allowedCollections?: string[]; // NFT collection policy IDs allowed
  theme?: string; // AI theme prompt for consistency
}

export interface RealmCombo {
  id: string;
  realmId: string;
  allowAI: boolean;
  allowCreativeTools: boolean;
  allowPVP: boolean;
  maxPlayers?: number;
  requiredLevel?: number;
  requiredNFT?: string;
  requiredOAuth?: string[];
  spendingCap?: number;
  coinTypes?: string[];
}

export interface GraphicModel {
  id: string;
  realmId: string;
  ownerId: string;
  type: 'entity' | 'base' | 'player' | 'gadget' | 'wearable' | 'familiar';
  name: string;
  modelUrl: string;
  policyId?: string;
  assetId?: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  zone: string; // 25m chunk
  despawnTime?: number; // 7m default for uninteracted
  attributes?: Record<string, any>;
  animations?: string[];
  aiScanned: boolean; // Must be scanned for public placement
  createdAt: string;
}

export interface RealmPresence {
  realmId: string;
  userId: string;
  walletAddress: string;
  mode: 'physical' | 'digital';
  position: { x: number; y: number; z: number };
  deviceType: 'mobile' | 'computer' | 'console' | 'tv' | 'vr' | 'ar';
  nameTag: string;
  isRecording: boolean; // On Air indicator
  status: 'online' | 'hidden' | 'incognito' | 'dnd';
  lastSeen: string;
}

class RealmService {
  private static instance: RealmService;
  private readonly REALMS_KEY = 'realms';
  private readonly MODELS_KEY = 'graphic_models';
  private readonly PRESENCE_KEY = 'realm_presence';

  public static getInstance(): RealmService {
    if (!RealmService.instance) {
      RealmService.instance = new RealmService();
    }
    return RealmService.instance;
  }

  /**
   * Get the main Coin Realm (cloud hosted, all devices, creative enabled)
   */
  async getCoinRealm(): Promise<Realm> {
    const realms = await this.getAllRealms();
    let coinRealm = realms.find(r => r.id === CLOUD_REALM_ID);
    
    if (!coinRealm) {
      // Create default Coin Realm
      coinRealm = {
        id: CLOUD_REALM_ID,
        name: 'Coin Realm',
        ownerId: 'platform',
        ownerWallet: 'platform',
        isSoulBound: true,
        isPublic: true,
        storageNodes: Array(MIN_STORAGE_NODES).fill('cloud'),
        cloudHosted: true,
        createdAt: new Date().toISOString(),
        requiresScanning: true,
        creativeEnabled: true,
        landingEnabled: true,
      };
      await this.saveRealm(coinRealm);
    }

    return coinRealm;
  }

  /**
   * Create a new realm
   * Requires 3+ nodes for storage, mints NFT for ownership
   */
  async createRealm(params: {
    name: string;
    ownerId: string;
    ownerWallet: string;
    isPublic: boolean;
    isSoulBound?: boolean;
    cloudHosted?: boolean;
    rentedCompute?: string;
    theme?: string;
    allowedCollections?: string[];
    comboRestrictions?: Partial<RealmCombo>;
  }): Promise<Realm> {
    try {
      // Validate storage nodes (minimum 3 for private, 7 for public)
      const minNodes = params.isPublic ? MIN_STORAGE_NODES : 3;
      
      const realm: Realm = {
        id: `realm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: params.name,
        ownerId: params.ownerId,
        ownerWallet: params.ownerWallet,
        isSoulBound: params.isSoulBound || false,
        isPublic: params.isPublic,
        storageNodes: Array(minNodes).fill(params.cloudHosted ? 'cloud' : 'rented'),
        cloudHosted: params.cloudHosted || false,
        rentedCompute: params.rentedCompute,
        createdAt: new Date().toISOString(),
        requiresScanning: params.isPublic, // Private realms don't need scanning
        creativeEnabled: true,
        landingEnabled: true,
        theme: params.theme,
        allowedCollections: params.allowedCollections,
      };

      // Mint NFT for ownership proof
      realm.nftPolicyId = await this.mintRealmNFT(realm);

      // Apply combo restrictions if provided
      if (params.comboRestrictions) {
        realm.comboRestrictions = {
          id: `combo_${realm.id}`,
          realmId: realm.id,
          allowAI: params.comboRestrictions.allowAI ?? true,
          allowCreativeTools: params.comboRestrictions.allowCreativeTools ?? true,
          allowPVP: params.comboRestrictions.allowPVP ?? false,
          ...params.comboRestrictions,
        };
      }

      await this.saveRealm(realm);
      return realm;
    } catch (error) {
      console.error('Error creating realm:', error);
      throw error;
    }
  }

  /**
   * Transfer realm ownership (not allowed if soul-bound)
   */
  async transferRealm(realmId: string, newOwnerWallet: string): Promise<boolean> {
    try {
      const realm = await this.getRealm(realmId);
      if (!realm) {
        throw new Error('Realm not found');
      }

      if (realm.isSoulBound) {
        throw new Error('Soul-bound realms cannot be transferred');
      }

      // Transfer NFT ownership
      await this.transferRealmNFT(realm.nftPolicyId!, realm.nftAssetId!, newOwnerWallet);

      // Update realm ownership
      realm.ownerWallet = newOwnerWallet;
      await this.updateRealm(realm);

      return true;
    } catch (error) {
      console.error('Error transferring realm:', error);
      throw error;
    }
  }

  /**
   * Set realm as soul-bound (irreversible)
   */
  async setSoulBound(realmId: string): Promise<boolean> {
    try {
      const realm = await this.getRealm(realmId);
      if (!realm) {
        throw new Error('Realm not found');
      }

      realm.isSoulBound = true;
      await this.updateRealm(realm);

      return true;
    } catch (error) {
      console.error('Error setting soul-bound:', error);
      throw error;
    }
  }

  /**
   * Place a graphic model in realm
   * AI scans for placement verification on public realms
   */
  async placeModel(params: {
    realmId: string;
    ownerId: string;
    type: GraphicModel['type'];
    name: string;
    modelUrl: string;
    position: { x: number; y: number; z: number };
    rotation?: { x: number; y: number; z: number };
    scale?: { x: number; y: number; z: number };
    attributes?: Record<string, any>;
    animations?: string[];
    policyId?: string;
  }): Promise<GraphicModel> {
    try {
      const realm = await this.getRealm(params.realmId);
      if (!realm) {
        throw new Error('Realm not found');
      }

      // Calculate zone (25m chunk)
      const zone = this.calculateZone(params.position);

      // Check if AI scanning required
      const needsScanning = realm.requiresScanning && realm.isPublic;

      const model: GraphicModel = {
        id: `model_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        realmId: params.realmId,
        ownerId: params.ownerId,
        type: params.type,
        name: params.name,
        modelUrl: params.modelUrl,
        policyId: params.policyId,
        position: params.position,
        rotation: params.rotation || { x: 0, y: 0, z: 0 },
        scale: params.scale || { x: 1, y: 1, z: 1 },
        zone,
        despawnTime: 7 * 60 * 1000, // 7 minutes default for uninteracted
        attributes: params.attributes,
        animations: params.animations,
        aiScanned: !needsScanning, // Private realms skip scanning
        createdAt: new Date().toISOString(),
      };

      // If public realm, queue for AI scanning
      if (needsScanning) {
        await this.queueForAIScan(model);
      }

      await this.saveModel(model);
      return model;
    } catch (error) {
      console.error('Error placing model:', error);
      throw error;
    }
  }

  /**
   * Update player presence in realm
   */
  async updatePresence(params: {
    realmId: string;
    userId: string;
    walletAddress: string;
    mode: 'physical' | 'digital';
    position: { x: number; y: number; z: number };
    deviceType: RealmPresence['deviceType'];
    nameTag: string;
    isRecording?: boolean;
    status?: RealmPresence['status'];
  }): Promise<void> {
    try {
      const presence: RealmPresence = {
        realmId: params.realmId,
        userId: params.userId,
        walletAddress: params.walletAddress,
        mode: params.mode,
        position: params.position,
        deviceType: params.deviceType,
        nameTag: params.nameTag,
        isRecording: params.isRecording || false,
        status: params.status || 'online',
        lastSeen: new Date().toISOString(),
      };

      const key = `${this.PRESENCE_KEY}_${params.realmId}_${params.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(presence));
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  }

  /**
   * Get players in realm
   * Physical can see digital, digital needs friend unlock to see physical
   */
  async getRealmPresence(realmId: string, viewerMode: 'physical' | 'digital', friendIds?: string[]): Promise<RealmPresence[]> {
    try {
      const allPresence = await this.getAllPresence(realmId);
      
      return allPresence.filter(p => {
        // Physical can see both
        if (viewerMode === 'physical') {
          return true;
        }
        
        // Digital can only see digital by default
        if (p.mode === 'digital') {
          return true;
        }
        
        // Digital can see physical if friends (both accepted)
        if (friendIds && friendIds.includes(p.userId)) {
          return true;
        }

        return false;
      });
    } catch (error) {
      console.error('Error getting realm presence:', error);
      return [];
    }
  }

  // Helper methods
  private calculateZone(position: { x: number; y: number; z: number }): string {
    const zoneSize = 25; // 25m chunks
    const zoneX = Math.floor(position.x / zoneSize);
    const zoneY = Math.floor(position.y / zoneSize);
    const zoneZ = Math.floor(position.z / zoneSize);
    return `${zoneX}_${zoneY}_${zoneZ}`;
  }

  private async mintRealmNFT(realm: Realm): Promise<string> {
    // Implementation for minting realm ownership NFT
    return `policy_${realm.id}`;
  }

  private async transferRealmNFT(policyId: string, assetId: string, newOwner: string): Promise<void> {
    // Implementation for transferring realm NFT
  }

  private async queueForAIScan(model: GraphicModel): Promise<void> {
    // Queue model for AI verification before public display
    const queueKey = 'ai_scan_queue';
    const data = await AsyncStorage.getItem(queueKey);
    const queue: string[] = data ? JSON.parse(data) : [];
    queue.push(model.id);
    await AsyncStorage.setItem(queueKey, JSON.stringify(queue));
  }

  private async saveRealm(realm: Realm): Promise<void> {
    const realms = await this.getAllRealms();
    realms.push(realm);
    await AsyncStorage.setItem(this.REALMS_KEY, JSON.stringify(realms));
  }

  private async updateRealm(realm: Realm): Promise<void> {
    const realms = await this.getAllRealms();
    const index = realms.findIndex(r => r.id === realm.id);
    if (index >= 0) {
      realms[index] = realm;
      await AsyncStorage.setItem(this.REALMS_KEY, JSON.stringify(realms));
    }
  }

  async getRealm(id: string): Promise<Realm | null> {
    const realms = await this.getAllRealms();
    return realms.find(r => r.id === id) || null;
  }

  private async getAllRealms(): Promise<Realm[]> {
    const data = await AsyncStorage.getItem(this.REALMS_KEY);
    return data ? JSON.parse(data) : [];
  }

  private async saveModel(model: GraphicModel): Promise<void> {
    const models = await this.getAllModels();
    models.push(model);
    await AsyncStorage.setItem(this.MODELS_KEY, JSON.stringify(models));
  }

  private async getAllModels(): Promise<GraphicModel[]> {
    const data = await AsyncStorage.getItem(this.MODELS_KEY);
    return data ? JSON.parse(data) : [];
  }

  private async getAllPresence(realmId: string): Promise<RealmPresence[]> {
    // In production, this would query a real-time database
    const allKeys = await AsyncStorage.getAllKeys();
    const presenceKeys = allKeys.filter(k => k.startsWith(`${this.PRESENCE_KEY}_${realmId}_`));
    
    const presenceList: RealmPresence[] = [];
    for (const key of presenceKeys) {
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const presence: RealmPresence = JSON.parse(data);
        // Only include if seen in last 5 minutes
        const lastSeen = new Date(presence.lastSeen).getTime();
        if (Date.now() - lastSeen < 5 * 60 * 1000) {
          presenceList.push(presence);
        }
      }
    }

    return presenceList;
  }
}

export default RealmService;

