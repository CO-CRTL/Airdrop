/**
 * Tutorial Service
 * 
 * Manages tutorial state and tracks first OAuth connection for Soul-bound HP minting
 */

export interface TutorialState {
  hasCompletedTutorial: boolean;
  currentTutorialPage?: string;
  tutorialStartTime?: number;
  hasReceivedFirstOAuthReward: boolean;
}

class TutorialService {
  private static instance: TutorialService;
  private tutorialStates: Map<string, TutorialState> = new Map();
  private readonly TUTORIAL_DURATION_MS = 60 * 60 * 1000; // 60 minutes

  private constructor() {}

  public static getInstance(): TutorialService {
    if (!TutorialService.instance) {
      TutorialService.instance = new TutorialService();
    }
    return TutorialService.instance;
  }

  /**
   * Get tutorial state for a user
   */
  async getTutorialState(userId: string): Promise<TutorialState> {
    const state = this.tutorialStates.get(userId);
    if (!state) {
      const newState: TutorialState = {
        hasCompletedTutorial: false,
        hasReceivedFirstOAuthReward: false,
      };
      this.tutorialStates.set(userId, newState);
      return newState;
    }
    return state;
  }

  /**
   * Start tutorial
   */
  async startTutorial(userId: string, page?: string): Promise<void> {
    const state = await this.getTutorialState(userId);
    state.currentTutorialPage = page;
    state.tutorialStartTime = Date.now();
    this.tutorialStates.set(userId, state);
  }

  /**
   * Check if tutorial is still active (within 60 minutes, or indefinitely if cloud save is enabled)
   */
  async isTutorialActive(userId: string): Promise<boolean> {
    const state = await this.getTutorialState(userId);
    if (!state.tutorialStartTime) return false;
    
    // Check if cloud save is enabled - if so, tutorial is always active (no time limit)
    try {
      const CloudSaveService = (await import('./CloudSaveService')).default;
      const cloudSaveService = CloudSaveService.getInstance();
      const cloudSaveEnabled = await cloudSaveService.isCloudSaveEnabled(userId);
      
      if (cloudSaveEnabled) {
        return true; // Tutorial stays active when cloud save is enabled
      }
    } catch (error) {
      console.error('Error checking cloud save status:', error);
    }
    
    // If cloud save is not enabled, enforce 60-minute limit
    const elapsed = Date.now() - state.tutorialStartTime;
    return elapsed < this.TUTORIAL_DURATION_MS;
  }

  /**
   * Get remaining tutorial time in milliseconds (returns 0 if cloud save is enabled)
   */
  async getRemainingTutorialTime(userId: string): Promise<number> {
    const state = await this.getTutorialState(userId);
    if (!state.tutorialStartTime) return 0;
    
    // Check if cloud save is enabled - if so, return 0 (timer disabled)
    try {
      const CloudSaveService = (await import('./CloudSaveService')).default;
      const cloudSaveService = CloudSaveService.getInstance();
      const cloudSaveEnabled = await cloudSaveService.isCloudSaveEnabled(userId);
      
      if (cloudSaveEnabled) {
        return 0; // Timer is disabled when cloud save is enabled
      }
    } catch (error) {
      console.error('Error checking cloud save status:', error);
    }
    
    // If cloud save is not enabled, calculate remaining time
    const elapsed = Date.now() - state.tutorialStartTime;
    const remaining = this.TUTORIAL_DURATION_MS - elapsed;
    return Math.max(0, remaining);
  }

  /**
   * Complete tutorial
   */
  async completeTutorial(userId: string): Promise<void> {
    const state = await this.getTutorialState(userId);
    state.hasCompletedTutorial = true;
    state.currentTutorialPage = undefined;
    state.tutorialStartTime = undefined;
    this.tutorialStates.set(userId, state);
  }

  /**
   * Check if user has received first OAuth reward
   */
  async hasReceivedFirstOAuthReward(userId: string): Promise<boolean> {
    const state = await this.getTutorialState(userId);
    return state.hasReceivedFirstOAuthReward;
  }

  /**
   * Mark first OAuth reward as received
   */
  async markFirstOAuthRewardReceived(userId: string): Promise<void> {
    const state = await this.getTutorialState(userId);
    state.hasReceivedFirstOAuthReward = true;
    this.tutorialStates.set(userId, state);
  }

  /**
   * Handle first OAuth connection - mint Soul-bound HP
   */
  async handleFirstOAuthConnection(
    userId: string,
    walletAddress: string,
    oauthProvider: string
  ): Promise<{ success: boolean; tokenId?: string; error?: string }> {
    try {
      // Check if user already received reward
      const hasReceived = await this.hasReceivedFirstOAuthReward(userId);
      if (hasReceived) {
        return { success: false, error: 'First OAuth reward already received' };
      }

      // Mint Soul-bound HP using OAuthTokenMintingService
      const OAuthTokenMintingService = (await import('./OAuthTokenMintingService')).default;
      const mintingService = OAuthTokenMintingService.getInstance();

      const mintResult = await mintingService.mintOAuthToken({
        oauthProvider,
        issuerWallet: walletAddress,
        mintedAs: 'nft',
        permissions: {
          drive: false,
          resources: false,
          allResources: false,
        },
        soulBound: true, // Soul-bound HP
        royaltiesEnabled: false,
        allowMinting: false,
      });

      if (mintResult.success && mintResult.tokenId) {
        // Mark reward as received
        await this.markFirstOAuthRewardReceived(userId);
        return { success: true, tokenId: mintResult.tokenId };
      }

      return { success: false, error: mintResult.error || 'Failed to mint Soul-bound HP' };
    } catch (error) {
      console.error('Error handling first OAuth connection:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process first OAuth connection',
      };
    }
  }
}

export default TutorialService;

