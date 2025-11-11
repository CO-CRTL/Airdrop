/**
 * Queue Favorite Service
 * 
 * Manage favorite queues
 * Deselect favorites due to funds or supporting issues
 * Keep favorite for later
 */

export interface FavoriteQueue {
  queueId: string;
  queueName: string;
  isFavorite: boolean;
  isDeselected: boolean; // Deselected due to funds or issues
  deselectedReason?: string; // "funds" | "supporting_issues" | "other"
  deselectedAt?: Date;
  favoriteAt: Date;
}

export default class QueueFavoriteService {
  private static instance: QueueFavoriteService;
  private favorites: Map<string, FavoriteQueue[]> = new Map(); // userId -> FavoriteQueue[]

  private constructor() {}

  public static getInstance(): QueueFavoriteService {
    if (!QueueFavoriteService.instance) {
      QueueFavoriteService.instance = new QueueFavoriteService();
    }
    return QueueFavoriteService.instance;
  }

  /**
   * Get favorite queues for user
   */
  async getFavoriteQueues(userId: string): Promise<FavoriteQueue[]> {
    return this.favorites.get(userId) || [];
  }

  /**
   * Add queue to favorites
   */
  async addFavorite(userId: string, queueId: string, queueName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const favorites = await this.getFavoriteQueues(userId);
      
      // Check if already favorited
      if (favorites.find(f => f.queueId === queueId)) {
        return {
          success: false,
          error: 'Queue already favorited',
        };
      }

      favorites.push({
        queueId,
        queueName,
        isFavorite: true,
        isDeselected: false,
        favoriteAt: new Date(),
      });

      this.favorites.set(userId, favorites);
      return { success: true };
    } catch (error) {
      console.error('Error adding favorite queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add favorite',
      };
    }
  }

  /**
   * Deselect favorite queue (keep for later)
   */
  async deselectFavorite(
    userId: string,
    queueId: string,
    reason: 'funds' | 'supporting_issues' | 'other'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const favorites = await this.getFavoriteQueues(userId);
      const favorite = favorites.find(f => f.queueId === queueId);
      
      if (!favorite) {
        return {
          success: false,
          error: 'Queue not found in favorites',
        };
      }

      favorite.isDeselected = true;
      favorite.deselectedReason = reason;
      favorite.deselectedAt = new Date();
      // Keep as favorite for later

      this.favorites.set(userId, favorites);
      return { success: true };
    } catch (error) {
      console.error('Error deselecting favorite queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to deselect favorite',
      };
    }
  }

  /**
   * Re-select deselected favorite
   */
  async reselectFavorite(userId: string, queueId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const favorites = await this.getFavoriteQueues(userId);
      const favorite = favorites.find(f => f.queueId === queueId);
      
      if (!favorite) {
        return {
          success: false,
          error: 'Queue not found in favorites',
        };
      }

      favorite.isDeselected = false;
      favorite.deselectedReason = undefined;
      favorite.deselectedAt = undefined;

      this.favorites.set(userId, favorites);
      return { success: true };
    } catch (error) {
      console.error('Error reselecting favorite queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reselect favorite',
      };
    }
  }

  /**
   * Remove favorite (permanently)
   */
  async removeFavorite(userId: string, queueId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const favorites = await this.getFavoriteQueues(userId);
      const filtered = favorites.filter(f => f.queueId !== queueId);
      
      this.favorites.set(userId, filtered);
      return { success: true };
    } catch (error) {
      console.error('Error removing favorite queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove favorite',
      };
    }
  }

  /**
   * Get active favorites (not deselected)
   */
  async getActiveFavorites(userId: string): Promise<FavoriteQueue[]> {
    const favorites = await this.getFavoriteQueues(userId);
    return favorites.filter(f => f.isFavorite && !f.isDeselected);
  }

  /**
   * Get deselected favorites (kept for later)
   */
  async getDeselectedFavorites(userId: string): Promise<FavoriteQueue[]> {
    const favorites = await this.getFavoriteQueues(userId);
    return favorites.filter(f => f.isFavorite && f.isDeselected);
  }
}

