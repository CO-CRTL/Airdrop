import { ClaudeAIService } from './ClaudeAIService';

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  type: 'interactive' | 'demonstration' | 'quiz' | 'ai_guidance';
  component: string; // Component to render
  data?: any; // Additional data for the step
  isCompleted: boolean;
  isOptional: boolean;
  nextStepId?: string;
  previousStepId?: string;
}

export interface TutorialSession {
  id: string;
  userId: string;
  currentStepId: string;
  completedSteps: string[];
  startedAt: string;
  lastActivityAt: string;
  isCompleted: boolean;
  progress: number; // 0-100
}

export interface TutorialPath {
  id: string;
  name: string;
  description: string;
  steps: TutorialStep[];
  estimatedDuration: number; // in minutes
  isRequired: boolean;
}

class TutorialSystemService {
  private static instance: TutorialSystemService;
  private claudeService = ClaudeAIService.getInstance();
  
  // Tutorial paths
  private readonly TUTORIAL_PATHS: TutorialPath[] = [
    {
      id: 'onboarding',
      name: 'Welcome to the Platform',
      description: 'Complete guide for new users',
      estimatedDuration: 15,
      isRequired: true,
      steps: [
        {
          id: 'welcome',
          title: 'Welcome!',
          description: 'Let\'s get you started with our platform',
          type: 'ai_guidance',
          component: 'WelcomeStep',
          isCompleted: false,
          isOptional: false,
          nextStepId: 'ai_introduction'
        },
        {
          id: 'ai_introduction',
          title: 'Meet Claude - Your AI Assistant',
          description: 'Learn about our AI-powered search and assistance',
          type: 'demonstration',
          component: 'AIIntroductionStep',
          data: {
            showQuestionMark: true,
            showFullCircle: true,
            message: 'Claude can answer all your questions!'
          },
          isCompleted: false,
          isOptional: false,
          nextStepId: 'play_process'
        },
        {
          id: 'play_process',
          title: 'The Play Process',
          description: 'Learn how to mine and earn rewards',
          type: 'interactive',
          component: 'PlayProcessStep',
          data: {
            showMiningFlow: true,
            showRewards: true
          },
          isCompleted: false,
          isOptional: false,
          nextStepId: 'page_tour'
        },
        {
          id: 'page_tour',
          title: 'Platform Tour',
          description: 'Explore all the main pages and features',
          type: 'interactive',
          component: 'PageTourStep',
          data: {
            pages: ['Home', 'Mining', 'Wallet', 'Community', 'Chat', 'Profile']
          },
          isCompleted: false,
          isOptional: false,
          nextStepId: 'claude_plus_intro'
        },
        {
          id: 'claude_plus_intro',
          title: 'Claude+ Premium Search',
          description: 'Learn about our premium AI search features',
          type: 'demonstration',
          component: 'ClaudePlusIntroStep',
          data: {
            showCredits: true,
            showPackages: true,
            message: 'Get 2 free searches daily with Active + Connect status!'
          },
          isCompleted: false,
          isOptional: false,
          nextStepId: 'pricing_explanation'
        },
        {
          id: 'pricing_explanation',
          title: 'Dynamic Pricing System',
          description: 'Understand our fair pricing model',
          type: 'demonstration',
          component: 'PricingExplanationStep',
          data: {
            baseRate: 3.65,
            scalingExplanation: 'Rates scale based on treasury and player base',
            showThreshold: true
          },
          isCompleted: false,
          isOptional: false,
          nextStepId: 'completion'
        },
        {
          id: 'completion',
          title: 'Tutorial Complete!',
          description: 'You\'re all set to start using the platform',
          type: 'ai_guidance',
          component: 'CompletionStep',
          data: {
            showCelebration: true,
            nextSteps: ['Start Mining', 'Explore Community', 'Try Claude+ Search']
          },
          isCompleted: false,
          isOptional: false
        }
      ]
    }
  ];

  private constructor() {}

  public static getInstance(): TutorialSystemService {
    if (!TutorialSystemService.instance) {
      TutorialSystemService.instance = new TutorialSystemService();
    }
    return TutorialSystemService.instance;
  }

  /**
   * Start tutorial for new user
   */
  public async startTutorial(userId: string, pathId: string = 'onboarding'): Promise<{
    success: boolean;
    sessionId?: string;
    error?: string;
  }> {
    try {
      const path = this.TUTORIAL_PATHS.find(p => p.id === pathId);
      if (!path) {
        return {
          success: false,
          error: 'Tutorial path not found'
        };
      }

      const sessionId = `tutorial_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const firstStep = path.steps[0];

      const session: TutorialSession = {
        id: sessionId,
        userId,
        currentStepId: firstStep.id,
        completedSteps: [],
        startedAt: new Date().toISOString(),
        lastActivityAt: new Date().toISOString(),
        isCompleted: false,
        progress: 0
      };

      // Save session
      await this.saveTutorialSession(session);

      return {
        success: true,
        sessionId
      };
    } catch (error) {
      console.error('Error starting tutorial:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start tutorial'
      };
    }
  }

  /**
   * Get current tutorial session
   */
  public async getCurrentSession(userId: string): Promise<TutorialSession | null> {
    try {
      // This would query the database for user's active tutorial session
      // For now, return null as placeholder
      return null;
    } catch (error) {
      console.error('Error getting current session:', error);
      return null;
    }
  }

  /**
   * Complete current step and move to next
   */
  public async completeStep(
    userId: string,
    stepId: string,
    completionData?: any
  ): Promise<{
    success: boolean;
    nextStep?: TutorialStep;
    isCompleted?: boolean;
    error?: string;
  }> {
    try {
      const session = await this.getCurrentSession(userId);
      if (!session) {
        return {
          success: false,
          error: 'No active tutorial session found'
        };
      }

      // Mark step as completed
      if (!session.completedSteps.includes(stepId)) {
        session.completedSteps.push(stepId);
      }

      // Update progress
      const path = this.TUTORIAL_PATHS.find(p => p.id === 'onboarding');
      if (path) {
        session.progress = (session.completedSteps.length / path.steps.length) * 100;
      }

      // Get next step
      const currentStep = path?.steps.find(s => s.id === stepId);
      const nextStep = currentStep?.nextStepId 
        ? path?.steps.find(s => s.id === currentStep.nextStepId)
        : undefined;

      if (nextStep) {
        session.currentStepId = nextStep.id;
      } else {
        // Tutorial completed
        session.isCompleted = true;
        session.progress = 100;
      }

      session.lastActivityAt = new Date().toISOString();

      // Save updated session
      await this.saveTutorialSession(session);

      return {
        success: true,
        nextStep,
        isCompleted: session.isCompleted
      };
    } catch (error) {
      console.error('Error completing step:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete step'
      };
    }
  }

  /**
   * Get AI guidance for current step
   */
  public async getAIGuidance(
    userId: string,
    stepId: string,
    userQuestion?: string
  ): Promise<{
    success: boolean;
    guidance?: string;
    error?: string;
  }> {
    try {
      const path = this.TUTORIAL_PATHS.find(p => p.id === 'onboarding');
      const step = path?.steps.find(s => s.id === stepId);
      
      if (!step) {
        return {
          success: false,
          error: 'Step not found'
        };
      }

      let prompt = `You are Claude, the AI assistant helping a new user through our platform tutorial. 
      
Current step: ${step.title}
Description: ${step.description}

${userQuestion ? `User question: ${userQuestion}` : ''}

Please provide helpful, encouraging guidance to help the user complete this step. Be friendly and informative.`;

      const response = await this.claudeService.processQuery({
        message: prompt,
        userId,
        serverId: 'tutorial_guidance',
        commandType: 'tutorial'
      });

      return {
        success: true,
        guidance: response?.content || 'I\'m here to help you through this step!'
      };
    } catch (error) {
      console.error('Error getting AI guidance:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get AI guidance'
      };
    }
  }

  /**
   * Skip step (if optional)
   */
  public async skipStep(
    userId: string,
    stepId: string
  ): Promise<{
    success: boolean;
    nextStep?: TutorialStep;
    error?: string;
  }> {
    try {
      const path = this.TUTORIAL_PATHS.find(p => p.id === 'onboarding');
      const step = path?.steps.find(s => s.id === stepId);
      
      if (!step) {
        return {
          success: false,
          error: 'Step not found'
        };
      }

      if (!step.isOptional) {
        return {
          success: false,
          error: 'This step is required and cannot be skipped'
        };
      }

      // Complete the step
      const result = await this.completeStep(userId, stepId);
      return result;
    } catch (error) {
      console.error('Error skipping step:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to skip step'
      };
    }
  }

  /**
   * Get tutorial progress
   */
  public async getTutorialProgress(userId: string): Promise<{
    progress: number;
    currentStep: TutorialStep | null;
    completedSteps: number;
    totalSteps: number;
    isCompleted: boolean;
  }> {
    try {
      const session = await this.getCurrentSession(userId);
      if (!session) {
        return {
          progress: 0,
          currentStep: null,
          completedSteps: 0,
          totalSteps: 0,
          isCompleted: false
        };
      }

      const path = this.TUTORIAL_PATHS.find(p => p.id === 'onboarding');
      const currentStep = path?.steps.find(s => s.id === session.currentStepId) || null;

      return {
        progress: session.progress,
        currentStep,
        completedSteps: session.completedSteps.length,
        totalSteps: path?.steps.length || 0,
        isCompleted: session.isCompleted
      };
    } catch (error) {
      console.error('Error getting tutorial progress:', error);
      return {
        progress: 0,
        currentStep: null,
        completedSteps: 0,
        totalSteps: 0,
        isCompleted: false
      };
    }
  }

  /**
   * Check if user needs to see tutorial
   */
  public async shouldShowTutorial(userId: string): Promise<boolean> {
    try {
      // Check if user is new (created account in last 24 hours)
      const isNewUser = await this.isNewUser(userId);
      if (!isNewUser) return false;

      // Check if user has completed tutorial
      const session = await this.getCurrentSession(userId);
      return !session || !session.isCompleted;
    } catch (error) {
      console.error('Error checking if tutorial should be shown:', error);
      return false;
    }
  }

  /**
   * Check if user is new (created in last 24 hours)
   */
  private async isNewUser(userId: string): Promise<boolean> {
    try {
      // This would check user creation date
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Error checking if user is new:', error);
      return false;
    }
  }

  /**
   * Save tutorial session
   */
  private async saveTutorialSession(session: TutorialSession): Promise<void> {
    try {
      // This would save to the database
      console.log('Saving tutorial session:', session);
    } catch (error) {
      console.error('Error saving tutorial session:', error);
    }
  }

  /**
   * Get available tutorial paths
   */
  public getTutorialPaths(): TutorialPath[] {
    return this.TUTORIAL_PATHS;
  }

  /**
   * Reset tutorial for user
   */
  public async resetTutorial(userId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // This would reset the user's tutorial progress
      console.log(`Resetting tutorial for user ${userId}`);
      return { success: true };
    } catch (error) {
      console.error('Error resetting tutorial:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reset tutorial'
      };
    }
  }
}

export default TutorialSystemService;


