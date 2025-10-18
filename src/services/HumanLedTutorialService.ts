export interface HumanLedTutorialSession {
  id: string;
  guideUserId: string; // Person showing the platform
  learnerUserId: string; // Person being shown
  isActive: boolean;
  startedAt: string;
  lastActivityAt: string;
  currentStep: number;
  totalSteps: number;
  guideControls: boolean; // Guide can control learner's screen
  screenSharing: boolean; // Guide can see learner's screen
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  screen: string; // Which screen to navigate to
  action: string; // What action to perform
  isCompleted: boolean;
  completedAt?: string;
}

export interface HumanLedTutorialInvite {
  id: string;
  guideUserId: string;
  learnerUserId: string;
  message: string;
  expiresAt: string;
  isAccepted: boolean;
  acceptedAt?: string;
}

class HumanLedTutorialService {
  private static instance: HumanLedTutorialService;
  
  private constructor() {}

  public static getInstance(): HumanLedTutorialService {
    if (!HumanLedTutorialService.instance) {
      HumanLedTutorialService.instance = new HumanLedTutorialService();
    }
    return HumanLedTutorialService.instance;
  }

  /**
   * Send tutorial invite
   */
  public async sendTutorialInvite(
    guideUserId: string,
    learnerUserId: string,
    message: string = "I'd like to show you how to use this platform!"
  ): Promise<{
    success: boolean;
    invite?: HumanLedTutorialInvite;
    error?: string;
  }> {
    try {
      const inviteId = `invite_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour expiry
      
      const invite: HumanLedTutorialInvite = {
        id: inviteId,
        guideUserId,
        learnerUserId,
        message,
        expiresAt: expiresAt.toISOString(),
        isAccepted: false
      };

      // Store invite
      await this.storeInvite(invite);

      // Send notification to learner
      await this.sendInviteNotification(learnerUserId, invite);

      return {
        success: true,
        invite
      };
    } catch (error) {
      console.error('Error sending tutorial invite:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send invite'
      };
    }
  }

  /**
   * Accept tutorial invite
   */
  public async acceptTutorialInvite(
    inviteId: string,
    learnerUserId: string
  ): Promise<{
    success: boolean;
    session?: HumanLedTutorialSession;
    error?: string;
  }> {
    try {
      const invite = await this.getInvite(inviteId);
      if (!invite) {
        return {
          success: false,
          error: 'Invite not found'
        };
      }

      if (invite.learnerUserId !== learnerUserId) {
        return {
          success: false,
          error: 'Unauthorized to accept this invite'
        };
      }

      if (new Date() > new Date(invite.expiresAt)) {
        return {
          success: false,
          error: 'Invite has expired'
        };
      }

      // Create tutorial session
      const session = await this.createTutorialSession(invite.guideUserId, learnerUserId);

      // Mark invite as accepted
      await this.updateInvite(inviteId, {
        isAccepted: true,
        acceptedAt: new Date().toISOString()
      });

      return {
        success: true,
        session
      };
    } catch (error) {
      console.error('Error accepting tutorial invite:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to accept invite'
      };
    }
  }

  /**
   * Start human-led tutorial session
   */
  public async createTutorialSession(
    guideUserId: string,
    learnerUserId: string
  ): Promise<HumanLedTutorialSession> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session: HumanLedTutorialSession = {
      id: sessionId,
      guideUserId,
      learnerUserId,
      isActive: true,
      startedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      currentStep: 0,
      totalSteps: 7, // 7 steps in the tutorial
      guideControls: true,
      screenSharing: true
    };

    // Store session
    await this.storeSession(session);

    // Send notifications
    await this.notifySessionStart(guideUserId, learnerUserId, session);

    return session;
  }

  /**
   * Get tutorial steps
   */
  public getTutorialSteps(): TutorialStep[] {
    return [
      {
        id: 'welcome',
        title: 'Welcome to the Platform',
        description: 'Let me show you around this amazing AI platform!',
        screen: 'HomeScreen',
        action: 'navigate',
        isCompleted: false
      },
      {
        id: 'ai_modes',
        title: 'AI Specialization Modes',
        description: 'Here are all the different AI modes you can use',
        screen: 'RevolutionaryAIScreen',
        action: 'show_ai_modes',
        isCompleted: false
      },
      {
        id: 'search_demo',
        title: 'Claude+ Search',
        description: 'Let me show you how to use the search with different AI modes',
        screen: 'RevolutionaryAIScreen',
        action: 'demo_search',
        isCompleted: false
      },
      {
        id: 'signing_flow',
        title: 'Signing and Earning',
        description: 'This is how you earn $0.01 per sign',
        screen: 'MiningScreen',
        action: 'demo_signing',
        isCompleted: false
      },
      {
        id: 'notifications',
        title: 'Notifications and Updates',
        description: 'Check the bell icon for updates and receipts',
        screen: 'RevolutionaryAIScreen',
        action: 'show_notifications',
        isCompleted: false
      },
      {
        id: 'o_commerce',
        title: 'O-Commerce Marketplace',
        description: 'Buy and sell products with crypto payments',
        screen: 'OCommerceScreen',
        action: 'show_marketplace',
        isCompleted: false
      },
      {
        id: 'livestreaming',
        title: 'Livestreaming',
        description: 'Go live and connect with the community',
        screen: 'LivestreamScreen',
        action: 'demo_livestream',
        isCompleted: false
      }
    ];
  }

  /**
   * Complete tutorial step
   */
  public async completeTutorialStep(
    sessionId: string,
    stepId: string
  ): Promise<{
    success: boolean;
    isCompleted?: boolean;
    error?: string;
  }> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        return {
          success: false,
          error: 'Session not found'
        };
      }

      // Update step as completed
      await this.updateTutorialStep(sessionId, stepId, {
        isCompleted: true,
        completedAt: new Date().toISOString()
      });

      // Update session progress
      const newStep = session.currentStep + 1;
      const isCompleted = newStep >= session.totalSteps;

      await this.updateSession(sessionId, {
        currentStep: newStep,
        lastActivityAt: new Date().toISOString(),
        isActive: !isCompleted
      });

      return {
        success: true,
        isCompleted
      };
    } catch (error) {
      console.error('Error completing tutorial step:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete step'
      };
    }
  }

  /**
   * End tutorial session
   */
  public async endTutorialSession(sessionId: string): Promise<void> {
    try {
      await this.updateSession(sessionId, {
        isActive: false,
        lastActivityAt: new Date().toISOString()
      });

      // Send completion notifications
      const session = await this.getSession(sessionId);
      if (session) {
        await this.notifySessionEnd(session.guideUserId, session.learnerUserId);
      }
    } catch (error) {
      console.error('Error ending tutorial session:', error);
    }
  }

  /**
   * Get active tutorial sessions for user
   */
  public async getUserTutorialSessions(userId: string): Promise<HumanLedTutorialSession[]> {
    try {
      // This would query the database for user's sessions
      return [];
    } catch (error) {
      console.error('Error getting user tutorial sessions:', error);
      return [];
    }
  }

  /**
   * Get pending invites for user
   */
  public async getUserPendingInvites(userId: string): Promise<HumanLedTutorialInvite[]> {
    try {
      // This would query the database for user's pending invites
      return [];
    } catch (error) {
      console.error('Error getting user pending invites:', error);
      return [];
    }
  }

  // Helper methods (placeholders)
  private async storeInvite(invite: HumanLedTutorialInvite): Promise<void> {
    console.log('Storing invite:', invite);
  }

  private async getInvite(inviteId: string): Promise<HumanLedTutorialInvite | null> {
    console.log('Getting invite:', inviteId);
    return null;
  }

  private async updateInvite(inviteId: string, updates: Partial<HumanLedTutorialInvite>): Promise<void> {
    console.log('Updating invite:', inviteId, updates);
  }

  private async storeSession(session: HumanLedTutorialSession): Promise<void> {
    console.log('Storing session:', session);
  }

  private async getSession(sessionId: string): Promise<HumanLedTutorialSession | null> {
    console.log('Getting session:', sessionId);
    return null;
  }

  private async updateSession(sessionId: string, updates: Partial<HumanLedTutorialSession>): Promise<void> {
    console.log('Updating session:', sessionId, updates);
  }

  private async updateTutorialStep(sessionId: string, stepId: string, updates: Partial<TutorialStep>): Promise<void> {
    console.log('Updating tutorial step:', sessionId, stepId, updates);
  }

  private async sendInviteNotification(userId: string, invite: HumanLedTutorialInvite): Promise<void> {
    console.log('Sending invite notification to user:', userId, invite);
  }

  private async notifySessionStart(guideUserId: string, learnerUserId: string, session: HumanLedTutorialSession): Promise<void> {
    console.log('Notifying session start:', guideUserId, learnerUserId, session);
  }

  private async notifySessionEnd(guideUserId: string, learnerUserId: string): Promise<void> {
    console.log('Notifying session end:', guideUserId, learnerUserId);
  }
}

export default HumanLedTutorialService;
