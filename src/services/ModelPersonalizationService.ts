import AsyncStorage from '@react-native-async-storage/async-storage';
import UnifiedTokenService, { ModelLevel } from './UnifiedTokenService';
import CreativeBoardService, { CreativeBoard } from './CreativeBoardService';

export interface ModelCosmetic {
  id: string;
  name: string;
  type: 'outfit' | 'badge' | 'frame' | 'avatar' | 'outerRing'; // Badge and outer ring are separate
  onChain: boolean;
  offChain: boolean;
  levelRequired?: number;
  modelId?: string; // If specific to a model
  imageUri?: string;
  metadata?: Record<string, any>;
}

export interface ModelPersonalization {
  modelId: string;
  userId: string;
  walletAddress: string;
  level: number;
  xp: number;
  hp: number;
  equippedCosmetics: string[]; // Array of cosmetic IDs
  equippedBadge?: string; // Badge ID (separate from outer ring)
  equippedOuterRing?: string; // Outer ring ID (separate from badge)
  creativeBoardId?: string; // Creative board ID (displayed next to model level in wallet)
  customFeatures?: Record<string, any>;
  shared: boolean; // Can be shared across models
}

class ModelPersonalizationService {
  private static instance: ModelPersonalizationService;
  private readonly STORAGE_KEY = 'model_personalization';
  private readonly COSMETICS_KEY = 'model_cosmetics';
  private tokenService: UnifiedTokenService;

  public static getInstance(): ModelPersonalizationService {
    if (!ModelPersonalizationService.instance) {
      ModelPersonalizationService.instance = new ModelPersonalizationService();
    }
    return ModelPersonalizationService.instance;
  }

  private creativeBoardService: CreativeBoardService;

  private constructor() {
    this.tokenService = UnifiedTokenService.getInstance();
    this.creativeBoardService = CreativeBoardService.getInstance();
  }

  /**
   * Get model level from unified token service
   */
  async getModelLevel(userId: string, modelId: string): Promise<ModelLevel> {
    return await this.tokenService.getModelLevel(userId, modelId);
  }

  /**
   * Record token usage and update level
   */
  async recordTokenUsage(
    userId: string,
    modelId: string,
    inputTokens: number,
    outputTokens: number,
    characterCount: number
  ): Promise<{ xpEarned: number; hpEarned: number; newLevel: number }> {
    return await this.tokenService.recordTokenUsage(
      userId,
      modelId,
      inputTokens,
      outputTokens,
      characterCount
    );
  }

  /**
   * Get model personalization (includes level from token service)
   */
  async getModelPersonalization(userId: string, modelId: string): Promise<ModelPersonalization | null> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      let personalization: ModelPersonalization | null = null;
      
      if (data) {
        const personalizations: ModelPersonalization[] = JSON.parse(data);
        personalization = personalizations.find(p => p.modelId === modelId) || null;
      }
      
      // Get level from unified token service
      const modelLevel = await this.tokenService.getModelLevel(userId, modelId);
      
      if (!personalization) {
        // Create new personalization
        personalization = {
          modelId,
          userId,
          walletAddress: '', // Will be set when updating
          level: modelLevel.level,
          xp: modelLevel.xp,
          hp: modelLevel.hp,
          equippedCosmetics: [],
          shared: false,
        };
      } else {
        // Update with latest level data
        personalization.level = modelLevel.level;
        personalization.xp = modelLevel.xp;
        personalization.hp = modelLevel.hp;
      }
      
      return personalization;
    } catch (error) {
      console.error('Error getting model personalization:', error);
      return null;
    }
  }

  /**
   * Update model personalization
   */
  async updateModelPersonalization(
    userId: string,
    modelId: string,
    updates: Partial<ModelPersonalization>
  ): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      let personalizations: ModelPersonalization[] = data ? JSON.parse(data) : [];

      const existingIndex = personalizations.findIndex(p => p.modelId === modelId);
      
      if (existingIndex !== -1) {
        personalizations[existingIndex] = { ...personalizations[existingIndex], ...updates };
      } else {
        const modelLevel = await this.tokenService.getModelLevel(userId, modelId);
        personalizations.push({
          modelId,
          userId,
          walletAddress: updates.walletAddress || '',
          level: modelLevel.level,
          xp: modelLevel.xp,
          hp: modelLevel.hp,
          equippedCosmetics: [],
          shared: false,
          ...updates,
        });
      }

      await AsyncStorage.setItem(key, JSON.stringify(personalizations));
    } catch (error) {
      console.error('Error updating model personalization:', error);
      throw error;
    }
  }

  /**
   * Get equipped cosmetics for a model
   */
  async getEquippedCosmetics(userId: string, modelId: string): Promise<ModelCosmetic[]> {
    try {
      const personalization = await this.getModelPersonalization(userId, modelId);
      if (!personalization) return [];

      const allCosmetics = await this.getAllCosmetics(userId);
      return allCosmetics.filter(c => personalization.equippedCosmetics.includes(c.id));
    } catch (error) {
      console.error('Error getting equipped cosmetics:', error);
      return [];
    }
  }

  /**
   * Equip a cosmetic
   */
  async equipCosmetic(userId: string, modelId: string, cosmeticId: string): Promise<void> {
    try {
      const cosmetic = (await this.getAllCosmetics(userId)).find(c => c.id === cosmeticId);
      if (!cosmetic) {
        throw new Error('Cosmetic not found');
      }

      const personalization = await this.getModelPersonalization(userId, modelId);
      if (!personalization) {
        // Handle badge vs outer ring separately
        if (cosmetic.type === 'badge') {
          await this.updateModelPersonalization(userId, modelId, {
            equippedBadge: cosmeticId,
            equippedCosmetics: [],
          });
        } else if (cosmetic.type === 'outerRing') {
          await this.updateModelPersonalization(userId, modelId, {
            equippedOuterRing: cosmeticId,
            equippedCosmetics: [],
          });
        } else {
          await this.updateModelPersonalization(userId, modelId, {
            equippedCosmetics: [cosmeticId],
          });
        }
        return;
      }

      // Handle badge vs outer ring separately (they don't correlate)
      if (cosmetic.type === 'badge') {
        await this.updateModelPersonalization(userId, modelId, {
          equippedBadge: cosmeticId,
        });
      } else if (cosmetic.type === 'outerRing') {
        await this.updateModelPersonalization(userId, modelId, {
          equippedOuterRing: cosmeticId,
        });
      } else {
        const equipped = [...personalization.equippedCosmetics];
        if (!equipped.includes(cosmeticId)) {
          equipped.push(cosmeticId);
        }
        await this.updateModelPersonalization(userId, modelId, {
          equippedCosmetics: equipped,
        });
      }
    } catch (error) {
      console.error('Error equipping cosmetic:', error);
      throw error;
    }
  }

  /**
   * Unequip a cosmetic
   */
  async unequipCosmetic(userId: string, modelId: string, cosmeticId: string): Promise<void> {
    try {
      const personalization = await this.getModelPersonalization(userId, modelId);
      if (!personalization) return;

      const equipped = personalization.equippedCosmetics.filter(id => id !== cosmeticId);
      await this.updateModelPersonalization(userId, modelId, {
        equippedCosmetics: equipped,
      });
    } catch (error) {
      console.error('Error unequipping cosmetic:', error);
      throw error;
    }
  }

  /**
   * Get all cosmetics for a user
   */
  async getAllCosmetics(userId: string): Promise<ModelCosmetic[]> {
    try {
      const key = `${this.COSMETICS_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting cosmetics:', error);
      return [];
    }
  }

  /**
   * Add a cosmetic
   */
  async addCosmetic(userId: string, cosmetic: Omit<ModelCosmetic, 'id'>): Promise<ModelCosmetic> {
    try {
      const newCosmetic: ModelCosmetic = {
        ...cosmetic,
        id: `cosmetic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };

      const cosmetics = await this.getAllCosmetics(userId);
      cosmetics.push(newCosmetic);
      
      const key = `${this.COSMETICS_KEY}_${userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(cosmetics));

      return newCosmetic;
    } catch (error) {
      console.error('Error adding cosmetic:', error);
      throw error;
    }
  }
}

export default ModelPersonalizationService;

