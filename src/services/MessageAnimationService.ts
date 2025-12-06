import AsyncStorage from '@react-native-async-storage/async-storage';

export type MessageAnimationType = 'echo' | 'slam' | 'sound' | 'reveal' | 'feather' | 'custom';

export interface MessageAnimation {
  id: string;
  name: string;
  type: MessageAnimationType;
  animationConfig: {
    duration?: number;
    scale?: number;
    opacity?: number;
    translateY?: number;
    translateX?: number;
    rotation?: number;
    // Custom animation properties
    confetti?: boolean;
    particles?: number;
    colors?: string[];
  };
  soundUri?: string;
  soundName?: string;
  isCustom: boolean;
  userId: string;
  shared: boolean;
  createdAt: string;
}

class MessageAnimationService {
  private static instance: MessageAnimationService;
  private readonly STORAGE_KEY = 'message_animations';
  private readonly SHARED_STORAGE_KEY = 'shared_message_animations';

  public static getInstance(): MessageAnimationService {
    if (!MessageAnimationService.instance) {
      MessageAnimationService.instance = new MessageAnimationService();
    }
    return MessageAnimationService.instance;
  }

  /**
   * Get all animations for a user
   */
  async getUserAnimations(userId: string): Promise<MessageAnimation[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (data) {
        return JSON.parse(data);
      }
      return this.getDefaultAnimations();
    } catch (error) {
      console.error('Error loading user animations:', error);
      return this.getDefaultAnimations();
    }
  }

  /**
   * Get shared animations from Creative page
   */
  async getSharedAnimations(): Promise<MessageAnimation[]> {
    try {
      const data = await AsyncStorage.getItem(this.SHARED_STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error loading shared animations:', error);
      return [];
    }
  }

  /**
   * Save a custom animation
   */
  async saveAnimation(userId: string, animation: Omit<MessageAnimation, 'id' | 'createdAt'>): Promise<MessageAnimation> {
    try {
      const newAnimation: MessageAnimation = {
        ...animation,
        id: `anim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
      };

      const animations = await this.getUserAnimations(userId);
      animations.push(newAnimation);
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(animations));

      // If shared, also save to shared storage
      if (newAnimation.shared) {
        const sharedAnimations = await this.getSharedAnimations();
        sharedAnimations.push(newAnimation);
        await AsyncStorage.setItem(this.SHARED_STORAGE_KEY, JSON.stringify(sharedAnimations));
      }

      return newAnimation;
    } catch (error) {
      console.error('Error saving animation:', error);
      throw error;
    }
  }

  /**
   * Update an animation
   */
  async updateAnimation(userId: string, animationId: string, updates: Partial<MessageAnimation>): Promise<void> {
    try {
      const animations = await this.getUserAnimations(userId);
      const index = animations.findIndex(a => a.id === animationId);
      
      if (index !== -1) {
        animations[index] = { ...animations[index], ...updates };
        await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(animations));

        // Update shared storage if needed
        if (animations[index].shared) {
          const sharedAnimations = await this.getSharedAnimations();
          const sharedIndex = sharedAnimations.findIndex(a => a.id === animationId);
          if (sharedIndex !== -1) {
            sharedAnimations[sharedIndex] = animations[index];
            await AsyncStorage.setItem(this.SHARED_STORAGE_KEY, JSON.stringify(sharedAnimations));
          }
        }
      }
    } catch (error) {
      console.error('Error updating animation:', error);
      throw error;
    }
  }

  /**
   * Delete an animation
   */
  async deleteAnimation(userId: string, animationId: string): Promise<void> {
    try {
      const animations = await this.getUserAnimations(userId);
      const filtered = animations.filter(a => a.id !== animationId);
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(filtered));

      // Remove from shared storage if exists
      const sharedAnimations = await this.getSharedAnimations();
      const filteredShared = sharedAnimations.filter(a => a.id !== animationId);
      await AsyncStorage.setItem(this.SHARED_STORAGE_KEY, JSON.stringify(filteredShared));
    } catch (error) {
      console.error('Error deleting animation:', error);
      throw error;
    }
  }

  /**
   * Get default animations
   */
  private getDefaultAnimations(): MessageAnimation[] {
    return [
      {
        id: 'echo',
        name: 'ECHO',
        type: 'echo',
        animationConfig: {
          confetti: true,
          particles: 50,
          colors: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1'],
        },
        isCustom: false,
        userId: 'system',
        shared: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'slam',
        name: 'Slam',
        type: 'slam',
        animationConfig: {
          duration: 300,
          scale: 1.2,
        },
        isCustom: false,
        userId: 'system',
        shared: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'reveal',
        name: 'Reveal',
        type: 'reveal',
        animationConfig: {
          opacity: 0,
        },
        isCustom: false,
        userId: 'system',
        shared: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'feather',
        name: 'Feather',
        type: 'feather',
        animationConfig: {
          duration: 800,
          translateY: -50,
        },
        isCustom: false,
        userId: 'system',
        shared: true,
        createdAt: new Date().toISOString(),
      },
    ];
  }
}

export default MessageAnimationService;

