import AsyncStorage from '@react-native-async-storage/async-storage';

class PhotoGenerationCounterService {
  private static instance: PhotoGenerationCounterService;
  private readonly STORAGE_KEY = 'photo_generation_count';
  private readonly RECOMMENDATION_SHOWN_KEY = 'creative_recommendation_shown';

  public static getInstance(): PhotoGenerationCounterService {
    if (!PhotoGenerationCounterService.instance) {
      PhotoGenerationCounterService.instance = new PhotoGenerationCounterService();
    }
    return PhotoGenerationCounterService.instance;
  }

  /**
   * Increment photo generation count
   */
  async incrementPhotoCount(userId: string): Promise<number> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const currentCount = await this.getPhotoCount(userId);
      const newCount = currentCount + 1;
      await AsyncStorage.setItem(key, newCount.toString());
      return newCount;
    } catch (error) {
      console.error('Error incrementing photo count:', error);
      return 0;
    }
  }

  /**
   * Get current photo generation count
   */
  async getPhotoCount(userId: string): Promise<number> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const countStr = await AsyncStorage.getItem(key);
      return countStr ? parseInt(countStr, 10) : 0;
    } catch (error) {
      console.error('Error getting photo count:', error);
      return 0;
    }
  }

  /**
   * Check if Creative page recommendation should be shown
   */
  async shouldShowRecommendation(userId: string): Promise<boolean> {
    try {
      const count = await this.getPhotoCount(userId);
      const shownKey = `${this.RECOMMENDATION_SHOWN_KEY}_${userId}`;
      const hasShown = await AsyncStorage.getItem(shownKey);
      
      // Show recommendation after 3 photos and only once
      return count >= 3 && !hasShown;
    } catch (error) {
      console.error('Error checking recommendation:', error);
      return false;
    }
  }

  /**
   * Mark recommendation as shown
   */
  async markRecommendationShown(userId: string): Promise<void> {
    try {
      const shownKey = `${this.RECOMMENDATION_SHOWN_KEY}_${userId}`;
      await AsyncStorage.setItem(shownKey, 'true');
    } catch (error) {
      console.error('Error marking recommendation shown:', error);
    }
  }

  /**
   * Reset count (for testing or user reset)
   */
  async resetCount(userId: string): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error resetting photo count:', error);
    }
  }
}

export default PhotoGenerationCounterService;

