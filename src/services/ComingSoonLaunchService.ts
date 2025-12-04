/**
 * ComingSoonLaunchService - Manages project launches
 * 
 * Features:
 * - Stealth launch (Planned, not announced, click to launch or timer)
 * - Coming Soon launch (Publicly displayed with timer)
 * - Organize Trophies, Content schedule, Predictions, Chats, Raiding tasks
 * - App launch, Custom widget screens, Operators going live
 * - Co-signing to activate
 * - Nicely bundled for Proposal
 */

export interface LaunchType {
  type: 'stealth' | 'coming_soon';
  launchAt?: Date; // For timer-based launches
  clickToLaunch?: boolean; // For click-to-launch
}

export interface LaunchContent {
  launchId: string;
  userId: string;
  title: string;
  description: string;
  type: LaunchType;
  content: {
    trophies?: any[];
    contentSchedule?: {
      livestreams?: any[];
      preRecorded?: any[];
    };
    predictions?: any[];
    chats?: any[];
    raidingTasks?: any[];
    appLaunch?: any;
    customWidgetScreens?: any[];
    operators?: any[];
  };
  coSigners?: string[]; // User IDs who need to co-sign
  coSignedBy?: string[]; // User IDs who have co-signed
  status: 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  launchAt?: Date;
}

class ComingSoonLaunchService {
  private static instance: ComingSoonLaunchService;
  private launches: Map<string, LaunchContent> = new Map();
  private userLaunches: Map<string, string[]> = new Map(); // userId -> launchIds

  private constructor() {}

  public static getInstance(): ComingSoonLaunchService {
    if (!ComingSoonLaunchService.instance) {
      ComingSoonLaunchService.instance = new ComingSoonLaunchService();
    }
    return ComingSoonLaunchService.instance;
  }

  /**
   * Create a launch
   */
  async createLaunch(params: {
    userId: string;
    title: string;
    description: string;
    type: LaunchType;
    content: LaunchContent['content'];
    coSigners?: string[];
    launchAt?: Date;
  }): Promise<{
    success: boolean;
    launchId?: string;
    error?: string;
  }> {
    try {
      const launchId = `launch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const launch: LaunchContent = {
        launchId,
        userId: params.userId,
        title: params.title,
        description: params.description,
        type: params.type,
        content: params.content,
        coSigners: params.coSigners || [],
        coSignedBy: [],
        status: params.type.type === 'stealth' ? 'draft' : 'scheduled',
        createdAt: new Date(),
        launchAt: params.launchAt,
      };

      this.launches.set(launchId, launch);

      // Add to user's launches
      const userLaunches = this.userLaunches.get(params.userId) || [];
      userLaunches.push(launchId);
      this.userLaunches.set(params.userId, userLaunches);

      return { success: true, launchId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create launch',
      };
    }
  }

  /**
   * Get launch by ID
   */
  async getLaunch(launchId: string): Promise<LaunchContent | null> {
    return this.launches.get(launchId) || null;
  }

  /**
   * Get user's launches
   */
  async getUserLaunches(userId: string): Promise<LaunchContent[]> {
    const launchIds = this.userLaunches.get(userId) || [];
    return launchIds
      .map((id) => this.launches.get(id))
      .filter((launch) => launch !== undefined) as LaunchContent[];
  }

  /**
   * Get public Coming Soon launches
   */
  async getComingSoonLaunches(): Promise<LaunchContent[]> {
    return Array.from(this.launches.values()).filter(
      (launch) =>
        launch.type.type === 'coming_soon' &&
        (launch.status === 'scheduled' || launch.status === 'active')
    );
  }

  /**
   * Co-sign a launch
   */
  async coSignLaunch(
    launchId: string,
    userId: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const launch = await this.getLaunch(launchId);
      if (!launch) {
        return { success: false, error: 'Launch not found' };
      }

      if (!launch.coSigners?.includes(userId)) {
        return { success: false, error: 'User is not a required co-signer' };
      }

      if (launch.coSignedBy?.includes(userId)) {
        return { success: false, error: 'User has already co-signed' };
      }

      launch.coSignedBy = launch.coSignedBy || [];
      launch.coSignedBy.push(userId);

      // Check if all co-signers have signed
      if (
        launch.coSigners.length > 0 &&
        launch.coSignedBy.length >= launch.coSigners.length
      ) {
        launch.status = 'scheduled';
      }

      this.launches.set(launchId, launch);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to co-sign launch',
      };
    }
  }

  /**
   * Launch (for click-to-launch or timer-based)
   */
  async launch(launchId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const launch = await this.getLaunch(launchId);
      if (!launch) {
        return { success: false, error: 'Launch not found' };
      }

      // Check if all co-signers have signed (if required)
      if (
        launch.coSigners &&
        launch.coSigners.length > 0 &&
        (!launch.coSignedBy || launch.coSignedBy.length < launch.coSigners.length)
      ) {
        return { success: false, error: 'All co-signers must sign before launch' };
      }

      launch.status = 'active';
      launch.launchAt = new Date();
      this.launches.set(launchId, launch);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to launch',
      };
    }
  }

  /**
   * Check and process timer-based launches
   */
  async processTimerLaunches(): Promise<void> {
    const now = new Date();
    const launches = Array.from(this.launches.values());

    for (const launch of launches) {
      if (
        launch.type.type === 'stealth' &&
        launch.type.launchAt &&
        launch.status === 'draft' &&
        launch.launchAt &&
        launch.launchAt <= now
      ) {
        // Auto-launch timer-based stealth launch
        await this.launch(launch.launchId);
      }

      if (
        launch.type.type === 'coming_soon' &&
        launch.launchAt &&
        launch.status === 'scheduled' &&
        launch.launchAt <= now
      ) {
        // Auto-launch timer-based coming soon launch
        await this.launch(launch.launchId);
      }
    }
  }

  /**
   * Update launch
   */
  async updateLaunch(
    launchId: string,
    updates: Partial<LaunchContent>
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const launch = await this.getLaunch(launchId);
      if (!launch) {
        return { success: false, error: 'Launch not found' };
      }

      const updated = { ...launch, ...updates };
      this.launches.set(launchId, updated);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update launch',
      };
    }
  }

  /**
   * Cancel launch
   */
  async cancelLaunch(launchId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const launch = await this.getLaunch(launchId);
      if (!launch) {
        return { success: false, error: 'Launch not found' };
      }

      launch.status = 'cancelled';
      this.launches.set(launchId, launch);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel launch',
      };
    }
  }
}

export default ComingSoonLaunchService.getInstance();





