import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ScreenPrompt {
  id: string;
  screenName: string;
  prompt: string;
  category: 'navigation' | 'action' | 'reference' | 'ai';
  order: number;
  isActive: boolean;
  requiresCredits: boolean;
  creditsRequired: number;
}

export interface ScreenPromptContext {
  currentScreen: string;
  availablePrompts: ScreenPrompt[];
  recentPrompts: ScreenPrompt[];
  suggestedPrompts: ScreenPrompt[];
}

class ScreenPromptOrderingService {
  private static instance: ScreenPromptOrderingService;
  private screenPrompts = new Map<string, ScreenPrompt[]>();
  
  public static getInstance(): ScreenPromptOrderingService {
    if (!ScreenPromptOrderingService.instance) {
      ScreenPromptOrderingService.instance = new ScreenPromptOrderingService();
    }
    return ScreenPromptOrderingService.instance;
  }

  /**
   * Get screen-based prompts ordered by navigation flow
   */
  public async getScreenPrompts(
    currentScreen: string,
    userId: string
  ): Promise<ScreenPromptContext> {
    try {
      const navigationFlow = this.getNavigationFlow();
      const currentIndex = navigationFlow.indexOf(currentScreen);
      const availableScreens = navigationFlow.slice(0, currentIndex + 1);
      
      const availablePrompts = await this.getPromptsForScreens(availableScreens);
      const recentPrompts = await this.getRecentPrompts(userId);
      const suggestedPrompts = await this.getSuggestedPrompts(currentScreen, userId);

      return {
        currentScreen,
        availablePrompts,
        recentPrompts,
        suggestedPrompts
      };
    } catch (error) {
      console.error('Error getting screen prompts:', error);
      return {
        currentScreen,
        availablePrompts: [],
        recentPrompts: [],
        suggestedPrompts: []
      };
    }
  }

  /**
   * Process @ reference in prompt
   */
  public async processPromptWithReferences(
    prompt: string,
    userId: string,
    currentScreen: string
  ): Promise<{
    success: boolean;
    processedPrompt?: string;
    references?: string[];
    creditsRequired?: number;
    error?: string;
  }> {
    try {
      const atMatches = prompt.match(/@(\w+)/g);
      if (!atMatches) {
        return { success: true, processedPrompt: prompt };
      }

      const references: string[] = [];
      let totalCreditsRequired = 0;
      let processedPrompt = prompt;

      for (const match of atMatches) {
        const referenceName = match.substring(1);
        const reference = await this.findReference(referenceName, currentScreen);
        
        if (reference) {
          references.push(reference.name);
          if (reference.requiresCredits) {
            totalCreditsRequired += reference.creditsRequired;
          }
          
          processedPrompt = processedPrompt.replace(
            match,
            `@${reference.name}`
          );
        }
      }

      return {
        success: true,
        processedPrompt,
        references,
        creditsRequired: totalCreditsRequired
      };
    } catch (error) {
      console.error('Error processing prompt with references:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process prompt'
      };
    }
  }

  /**
   * Get navigation flow order
   */
  private getNavigationFlow(): string[] {
    return [
      'Landing',
      'Message',
      'Calendar',
      'GamingTab',
      'DiscordGaming',
      'TwitchGaming',
      'Feed',
      'Wallet',
      'Swap',
      'OCommerce',
      'Catalyst',
      'Web',
      'Settings'
    ];
  }

  /**
   * Get prompts for specific screens
   */
  private async getPromptsForScreens(screens: string[]): Promise<ScreenPrompt[]> {
    const allPrompts: ScreenPrompt[] = [];
    
    for (const screen of screens) {
      const screenPrompts = await this.getScreenSpecificPrompts(screen);
      allPrompts.push(...screenPrompts);
    }

    // Sort by order and screen priority
    return allPrompts.sort((a, b) => {
      const screenOrder = this.getNavigationFlow();
      const aIndex = screenOrder.indexOf(a.screenName);
      const bIndex = screenOrder.indexOf(b.screenName);
      
      if (aIndex !== bIndex) {
        return aIndex - bIndex;
      }
      
      return a.order - b.order;
    });
  }

  /**
   * Get screen-specific prompts
   */
  private async getScreenSpecificPrompts(screenName: string): Promise<ScreenPrompt[]> {
    const prompts: Record<string, ScreenPrompt[]> = {
      'Landing': [
        {
          id: 'landing_welcome',
          screenName: 'Landing',
          prompt: 'Welcome to the platform! How can I help you get started?',
          category: 'navigation',
          order: 1,
          isActive: true,
          requiresCredits: false,
          creditsRequired: 0
        },
        {
          id: 'landing_features',
          screenName: 'Landing',
          prompt: 'Show me the main features and how to use them',
          category: 'action',
          order: 2,
          isActive: true,
          requiresCredits: false,
          creditsRequired: 0
        }
      ],
      'Message': [
        {
          id: 'message_discord',
          screenName: 'Message',
          prompt: 'Hey Claude, message @friend_name on Discord: Hello!',
          category: 'reference',
          order: 1,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        },
        {
          id: 'message_summary',
          screenName: 'Message',
          prompt: 'Summarize my recent messages and highlight important ones',
          category: 'ai',
          order: 2,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        }
      ],
      'Calendar': [
        {
          id: 'calendar_schedule',
          screenName: 'Calendar',
          prompt: 'What meetings do I have today?',
          category: 'navigation',
          order: 1,
          isActive: true,
          requiresCredits: false,
          creditsRequired: 0
        },
        {
          id: 'calendar_optimize',
          screenName: 'Calendar',
          prompt: 'Optimize my schedule for better productivity',
          category: 'ai',
          order: 2,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        }
      ],
      'GamingTab': [
        {
          id: 'gaming_connect',
          screenName: 'GamingTab',
          prompt: 'Connect me to my gaming community',
          category: 'action',
          order: 1,
          isActive: true,
          requiresCredits: false,
          creditsRequired: 0
        },
        {
          id: 'gaming_achievements',
          screenName: 'GamingTab',
          prompt: 'Show my gaming achievements and suggest new challenges',
          category: 'ai',
          order: 2,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        }
      ],
      'Wallet': [
        {
          id: 'wallet_balance',
          screenName: 'Wallet',
          prompt: 'Show my current balance and recent transactions',
          category: 'navigation',
          order: 1,
          isActive: true,
          requiresCredits: false,
          creditsRequired: 0
        },
        {
          id: 'wallet_analyze',
          screenName: 'Wallet',
          prompt: 'Analyze my portfolio and suggest optimizations',
          category: 'ai',
          order: 2,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        },
        {
          id: 'wallet_swap',
          screenName: 'Wallet',
          prompt: 'Help me swap @ada to @snek tokens',
          category: 'reference',
          order: 3,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        }
      ],
      'Web': [
        {
          id: 'web_research',
          screenName: 'Web',
          prompt: 'Research the latest trends in @crypto',
          category: 'reference',
          order: 1,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        },
        {
          id: 'web_analyze',
          screenName: 'Web',
          prompt: 'Analyze the current web page and provide insights',
          category: 'ai',
          order: 2,
          isActive: true,
          requiresCredits: true,
          creditsRequired: 1
        }
      ]
    };

    return prompts[screenName] || [];
  }

  /**
   * Get recent prompts for user
   */
  private async getRecentPrompts(userId: string): Promise<ScreenPrompt[]> {
    try {
      const stored = await AsyncStorage.getItem(`recent_prompts_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting recent prompts:', error);
      return [];
    }
  }

  /**
   * Get suggested prompts based on context
   */
  private async getSuggestedPrompts(
    currentScreen: string,
    userId: string
  ): Promise<ScreenPrompt[]> {
    // This would use AI to suggest relevant prompts based on user behavior
    // For now, return some basic suggestions
    const suggestions: ScreenPrompt[] = [
      {
        id: 'suggest_help',
        screenName: currentScreen,
        prompt: 'Help me navigate this screen more effectively',
        category: 'ai',
        order: 1,
        isActive: true,
        requiresCredits: true,
        creditsRequired: 1
      },
      {
        id: 'suggest_optimize',
        screenName: currentScreen,
        prompt: 'Optimize my workflow on this screen',
        category: 'ai',
        order: 2,
        isActive: true,
        requiresCredits: true,
        creditsRequired: 1
      }
    ];

    return suggestions;
  }

  /**
   * Find reference by name
   */
  private async findReference(
    name: string,
    currentScreen: string
  ): Promise<ScreenPrompt | null> {
    const allPrompts = await this.getPromptsForScreens([currentScreen]);
    return allPrompts.find(prompt => 
      prompt.prompt.toLowerCase().includes(`@${name.toLowerCase()}`)
    ) || null;
  }

  /**
   * Save prompt usage
   */
  public async savePromptUsage(
    userId: string,
    prompt: ScreenPrompt
  ): Promise<void> {
    try {
      const recent = await this.getRecentPrompts(userId);
      const updated = [prompt, ...recent.filter(p => p.id !== prompt.id)].slice(0, 10);
      
      await AsyncStorage.setItem(
        `recent_prompts_${userId}`,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error saving prompt usage:', error);
    }
  }
}

export default ScreenPromptOrderingService;

