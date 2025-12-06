import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CheckpointData {
  id: string;
  userId: string;
  type: 'chat' | 'content' | 'minted_data' | 'all';
  data: {
    chats?: any[];
    content?: any[];
    mintedData?: any[];
  };
  timestamp: string;
  onChain: boolean;
  txHash?: string;
  epoch?: number;
  paymentMethod?: 'QP' | string;
}

class CheckpointService {
  private static instance: CheckpointService;
  private readonly STORAGE_KEY = 'checkpoints';

  public static getInstance(): CheckpointService {
    if (!CheckpointService.instance) {
      CheckpointService.instance = new CheckpointService();
    }
    return CheckpointService.instance;
  }

  /**
   * Create a checkpoint with premade context
   */
  async createCheckpoint(
    userId: string,
    type: CheckpointData['type'],
    data: CheckpointData['data'],
    options?: {
      onChain?: boolean;
      epoch?: number;
      paymentMethod?: 'QP' | string;
    }
  ): Promise<CheckpointData> {
    try {
      const checkpoint: CheckpointData = {
        id: `checkpoint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type,
        data,
        timestamp: new Date().toISOString(),
        onChain: options?.onChain || false,
        epoch: options?.epoch,
        paymentMethod: options?.paymentMethod,
      };

      // Save locally
      await this.saveCheckpoint(checkpoint);

      // If onChain, mint or store on-chain
      if (checkpoint.onChain) {
        const txHash = await this.saveOnChain(checkpoint);
        checkpoint.txHash = txHash;
        await this.saveCheckpoint(checkpoint); // Update with txHash
      }

      return checkpoint;
    } catch (error) {
      console.error('Error creating checkpoint:', error);
      throw error;
    }
  }

  /**
   * Create checkpoint from idea button context
   */
  async createCheckpointFromIdea(
    userId: string,
    ideaContext: {
      chats?: any[];
      content?: any[];
      mintedData?: any[];
    },
    options?: {
      onChain?: boolean;
      paymentMethod?: 'QP' | string;
    }
  ): Promise<CheckpointData> {
    return this.createCheckpoint(userId, 'all', ideaContext, options);
  }

  /**
   * Save checkpoint locally
   */
  private async saveCheckpoint(checkpoint: CheckpointData): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${checkpoint.userId}`;
      const data = await AsyncStorage.getItem(key);
      const checkpoints: CheckpointData[] = data ? JSON.parse(data) : [];
      checkpoints.push(checkpoint);
      await AsyncStorage.setItem(key, JSON.stringify(checkpoints));
    } catch (error) {
      console.error('Error saving checkpoint:', error);
      throw error;
    }
  }

  /**
   * Save checkpoint on-chain
   */
  private async saveOnChain(checkpoint: CheckpointData): Promise<string | undefined> {
    try {
      // TODO: Implement on-chain storage
      // This would mint an NFT or store data on-chain based on epoch
      // For now, return undefined
      console.log('Saving checkpoint on-chain:', checkpoint.id);
      return undefined;
    } catch (error) {
      console.error('Error saving checkpoint on-chain:', error);
      return undefined;
    }
  }

  /**
   * Load a checkpoint
   */
  async loadCheckpoint(userId: string, checkpointId: string): Promise<CheckpointData | null> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const checkpoints: CheckpointData[] = JSON.parse(data);
        return checkpoints.find(c => c.id === checkpointId) || null;
      }
      return null;
    } catch (error) {
      console.error('Error loading checkpoint:', error);
      return null;
    }
  }

  /**
   * Get all checkpoints for a user
   */
  async getUserCheckpoints(userId: string): Promise<CheckpointData[]> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting user checkpoints:', error);
      return [];
    }
  }

  /**
   * Delete a checkpoint
   */
  async deleteCheckpoint(userId: string, checkpointId: string): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const checkpoints: CheckpointData[] = JSON.parse(data);
        const filtered = checkpoints.filter(c => c.id !== checkpointId);
        await AsyncStorage.setItem(key, JSON.stringify(filtered));
      }
    } catch (error) {
      console.error('Error deleting checkpoint:', error);
      throw error;
    }
  }
}

export default CheckpointService;

