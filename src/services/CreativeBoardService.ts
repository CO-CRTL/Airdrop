import AsyncStorage from '@react-native-async-storage/async-storage';

export type CreativeBoardType = 'display' | 'temp' | 'custom' | 'web' | 'collab' | 'creative';

export interface CreativeBoard {
  id: string;
  userId: string;
  walletAddress: string;
  modelId: string;
  type: CreativeBoardType;
  name: string;
  description?: string;
  content: any; // Board content/structure
  isPublic: boolean; // Visible when set to public
  createdAt: string;
  updatedAt: string;
}

class CreativeBoardService {
  private static instance: CreativeBoardService;
  private readonly STORAGE_KEY = 'creative_boards';

  public static getInstance(): CreativeBoardService {
    if (!CreativeBoardService.instance) {
      CreativeBoardService.instance = new CreativeBoardService();
    }
    return CreativeBoardService.instance;
  }

  /**
   * Create or update a creative board for a model
   */
  async setModelCreativeBoard(
    userId: string,
    walletAddress: string,
    modelId: string,
    board: Omit<CreativeBoard, 'id' | 'userId' | 'walletAddress' | 'modelId' | 'createdAt' | 'updatedAt'>
  ): Promise<CreativeBoard> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      let boards: CreativeBoard[] = data ? JSON.parse(data) : [];

      // Check if board already exists for this model
      const existingIndex = boards.findIndex(
        b => b.modelId === modelId && b.walletAddress === walletAddress
      );

      const now = new Date().toISOString();
      const newBoard: CreativeBoard = {
        ...board,
        id: existingIndex !== -1 ? boards[existingIndex].id : `board_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        walletAddress,
        modelId,
        createdAt: existingIndex !== -1 ? boards[existingIndex].createdAt : now,
        updatedAt: now,
      };

      if (existingIndex !== -1) {
        boards[existingIndex] = newBoard;
      } else {
        boards.push(newBoard);
      }

      await AsyncStorage.setItem(key, JSON.stringify(boards));
      return newBoard;
    } catch (error) {
      console.error('Error setting model creative board:', error);
      throw error;
    }
  }

  /**
   * Get creative board for a model
   */
  async getModelCreativeBoard(
    userId: string,
    modelId: string
  ): Promise<CreativeBoard | null> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const boards: CreativeBoard[] = JSON.parse(data);
        return boards.find(b => b.modelId === modelId) || null;
      }
      return null;
    } catch (error) {
      console.error('Error getting model creative board:', error);
      return null;
    }
  }

  /**
   * Get public creative boards for display
   */
  async getPublicCreativeBoards(
    walletAddress?: string,
    modelId?: string
  ): Promise<CreativeBoard[]> {
    try {
      // In production, this would query from a centralized database
      // For now, we'll need to aggregate from all user storage
      // This is a placeholder - would need proper database implementation
      
      const publicBoards: CreativeBoard[] = [];
      
      // TODO: Implement proper public board aggregation
      // Would need to:
      // 1. Query all users' creative boards
      // 2. Filter by isPublic = true
      // 3. Optionally filter by walletAddress or modelId
      // 4. Return results
      
      return publicBoards;
    } catch (error) {
      console.error('Error getting public creative boards:', error);
      return [];
    }
  }

  /**
   * Remove creative board from a model
   */
  async removeModelCreativeBoard(
    userId: string,
    modelId: string
  ): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const boards: CreativeBoard[] = JSON.parse(data);
        const filtered = boards.filter(b => b.modelId !== modelId);
        await AsyncStorage.setItem(key, JSON.stringify(filtered));
      }
    } catch (error) {
      console.error('Error removing model creative board:', error);
      throw error;
    }
  }

  /**
   * Get all creative boards for a user
   */
  async getUserCreativeBoards(userId: string): Promise<CreativeBoard[]> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting user creative boards:', error);
      return [];
    }
  }
}

export default CreativeBoardService;

