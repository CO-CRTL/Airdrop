/**
 * Play Button Unlock Service
 * 
 * Airdrop once to unlock being able to edit names of the Play button
 */

export interface PlayButtonUnlock {
  userId: string;
  hasAirdropped: boolean;
  unlockedAt?: Date;
  canEditName: boolean;
  customName?: string;
  customSlogan?: string; // e.g., "Every little helps"
  isLocked: boolean; // Lock for their Queue
}

export default class PlayButtonUnlockService {
  private static instance: PlayButtonUnlockService;
  private unlocks: Map<string, PlayButtonUnlock> = new Map();

  private constructor() {}

  public static getInstance(): PlayButtonUnlockService {
    if (!PlayButtonUnlockService.instance) {
      PlayButtonUnlockService.instance = new PlayButtonUnlockService();
    }
    return PlayButtonUnlockService.instance;
  }

  /**
   * Check if user has unlocked Play button editing (requires airdrop)
   */
  async checkUnlockStatus(userId: string): Promise<PlayButtonUnlock> {
    let unlock = this.unlocks.get(userId);
    
    if (!unlock) {
      // Check if user has airdropped
      const hasAirdropped = await this.checkAirdropStatus(userId);
      
      unlock = {
        userId,
        hasAirdropped,
        canEditName: hasAirdropped,
        isLocked: false,
      };
      
      if (hasAirdropped) {
        unlock.unlockedAt = new Date();
      }
      
      this.unlocks.set(userId, unlock);
    }
    
    return unlock;
  }

  /**
   * Check if user has completed an airdrop
   */
  private async checkAirdropStatus(userId: string): Promise<boolean> {
    try {
      // Check if user has received at least one airdrop
      // In production, this would check on-chain or database
      // For now, check if user has any airdrop records
      
      // This is a simplified check - in production would query actual airdrop data
      return false; // Default to false, will be set when airdrop occurs
    } catch (error) {
      console.error('Error checking airdrop status:', error);
      return false;
    }
  }

  /**
   * Unlock Play button editing after airdrop
   */
  async unlockAfterAirdrop(userId: string): Promise<PlayButtonUnlock> {
    const unlock = await this.checkUnlockStatus(userId);
    
    if (!unlock.hasAirdropped) {
      unlock.hasAirdropped = true;
      unlock.canEditName = true;
      unlock.unlockedAt = new Date();
      
      this.unlocks.set(userId, unlock);
    }
    
    return unlock;
  }

  /**
   * Update Play button name (requires unlock)
   */
  async updatePlayButtonName(userId: string, customName: string, customSlogan?: string): Promise<{ success: boolean; error?: string }> {
    const unlock = await this.checkUnlockStatus(userId);
    
    if (!unlock.canEditName) {
      return {
        success: false,
        error: 'Play button name editing is locked. Complete an airdrop to unlock.',
      };
    }
    
    unlock.customName = customName;
    if (customSlogan) {
      unlock.customSlogan = customSlogan;
    }
    
    this.unlocks.set(userId, unlock);
    
    return { success: true };
  }

  /**
   * Lock Play button for Queue
   */
  async lockPlayButton(userId: string, isLocked: boolean, customSlogan?: string): Promise<{ success: boolean }> {
    const unlock = await this.checkUnlockStatus(userId);
    
    unlock.isLocked = isLocked;
    if (customSlogan) {
      unlock.customSlogan = customSlogan;
    }
    
    this.unlocks.set(userId, unlock);
    
    return { success: true };
  }

  /**
   * Get Play button configuration
   */
  async getPlayButtonConfig(userId: string): Promise<PlayButtonUnlock> {
    return await this.checkUnlockStatus(userId);
  }
}

