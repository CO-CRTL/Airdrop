import AsyncStorage from '@react-native-async-storage/async-storage';
import FileReferencingService from './FileReferencingService';

export interface ScreenContext {
  screenName: string;
  tabName?: string;
  userId: string;
  timestamp: number;
  previousActions: string[];
  currentFiles: string[];
  oauthProviders: string[];
}

export interface ProductivityTip {
  id: string;
  title: string;
  description: string;
  action: string;
  priority: 'low' | 'medium' | 'high';
  screenSpecific: boolean;
  requiresCredits: boolean;
  creditsRequired?: number;
}

export interface FileAction {
  id: string;
  name: string;
  description: string;
  action: string;
  fileId?: string;
  requiresCredits: boolean;
  creditsRequired?: number;
}

export interface ProductivitySuggestion {
  id: string;
  type: 'task' | 'file' | 'search' | 'collaboration';
  title: string;
  description: string;
  action: string;
  priority: number;
  estimatedTime: string;
  requiresCredits: boolean;
  creditsRequired?: number;
}

class ScreenAwareProductivityService {
  private static instance: ScreenAwareProductivityService;
  private fileReferencingService = FileReferencingService.getInstance();
  private screenContexts = new Map<string, ScreenContext>();
  
  public static getInstance(): ScreenAwareProductivityService {
    if (!ScreenAwareProductivityService.instance) {
      ScreenAwareProductivityService.instance = new ScreenAwareProductivityService();
    }
    return ScreenAwareProductivityService.instance;
  }

  /**
   * Register screen context for productivity features
   */
  public async registerScreenContext(
    userId: string,
    screenName: string,
    tabName?: string
  ): Promise<void> {
    try {
      const oauthProviders = await this.getUserOAuthProviders(userId);
      const previousActions = await this.getUserActionHistory(userId);
      const currentFiles = await this.getUserCurrentFiles(userId);
      
      const context: ScreenContext = {
        screenName,
        tabName,
        userId,
        timestamp: Date.now(),
        previousActions: previousActions.slice(-5), // Last 5 actions
        currentFiles,
        oauthProviders
      };
      
      this.screenContexts.set(userId, context);
      
      // Store in AsyncStorage for persistence
      await AsyncStorage.setItem(
        `screen_context_${userId}`,
        JSON.stringify(context)
      );
    } catch (error) {
      console.error('Error registering screen context:', error);
    }
  }

  /**
   * Get productivity tips for current screen
   */
  public async getProductivityTips(
    userId: string,
    query?: string
  ): Promise<ProductivityTip[]> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) {
        return this.getGeneralProductivityTips();
      }

      const screenTips = this.getScreenSpecificTips(context);
      const queryTips = query ? await this.getQuerySpecificTips(query, context) : [];
      const fileTips = await this.getFileBasedTips(userId, context);
      
      // Combine and prioritize tips
      const allTips = [...screenTips, ...queryTips, ...fileTips];
      return this.prioritizeTips(allTips, context);
    } catch (error) {
      console.error('Error getting productivity tips:', error);
      return this.getGeneralProductivityTips();
    }
  }

  /**
   * Get file actions for current context
   */
  public async getFileActions(
    userId: string,
    query?: string
  ): Promise<FileAction[]> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) return [];

      const userFiles = await this.fileReferencingService.getUserFiles(userId);
      const relevantFiles = await this.fileReferencingService.searchFiles(
        userId,
        query || '',
        { types: ['document', 'data'] }
      );

      const actions: FileAction[] = [];

      // File-specific actions
      relevantFiles.files.forEach(file => {
        actions.push({
          id: `open_${file.id}`,
          name: `Open ${file.name}`,
          description: `Open and edit ${file.name}`,
          action: `open_file:${file.id}`,
          fileId: file.id,
          requiresCredits: false
        });

        actions.push({
          id: `analyze_${file.id}`,
          name: `Analyze ${file.name}`,
          description: `Get AI analysis of ${file.name}`,
          action: `analyze_file:${file.id}`,
          fileId: file.id,
          requiresCredits: true,
          creditsRequired: 1
        });
      });

      // General file actions
      actions.push({
        id: 'create_new',
        name: 'Create New Document',
        description: 'Create a new document based on your search',
        action: 'create_document',
        requiresCredits: false
      });

      actions.push({
        id: 'organize_files',
        name: 'Organize Files',
        description: 'AI-powered file organization',
        action: 'organize_files',
        requiresCredits: true,
        creditsRequired: 1
      });

      return actions;
    } catch (error) {
      console.error('Error getting file actions:', error);
      return [];
    }
  }

  /**
   * Get productivity suggestions
   */
  public async getProductivitySuggestions(
    userId: string,
    query?: string
  ): Promise<ProductivitySuggestion[]> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) return [];

      const suggestions: ProductivitySuggestion[] = [];

      // Screen-specific suggestions
      switch (context.screenName) {
        case 'Wallet':
          suggestions.push({
            id: 'portfolio_analysis',
            type: 'task',
            title: 'Analyze Portfolio Performance',
            description: 'Get detailed analysis of your portfolio performance',
            action: 'analyze_portfolio',
            priority: 8,
            estimatedTime: '5 minutes',
            requiresCredits: true,
            creditsRequired: 2
          });
          break;

        case 'Gaming':
          suggestions.push({
            id: 'gaming_optimization',
            type: 'task',
            title: 'Optimize Gaming Setup',
            description: 'Get recommendations for improving your gaming experience',
            action: 'optimize_gaming',
            priority: 6,
            estimatedTime: '10 minutes',
            requiresCredits: true,
            creditsRequired: 1
          });
          break;

        case 'Calendar':
          suggestions.push({
            id: 'schedule_optimization',
            type: 'task',
            title: 'Optimize Schedule',
            description: 'AI-powered schedule optimization and time blocking',
            action: 'optimize_schedule',
            priority: 9,
            estimatedTime: '15 minutes',
            requiresCredits: true,
            creditsRequired: 1
          });
          break;

        case 'Web':
          suggestions.push({
            id: 'research_organization',
            type: 'file',
            title: 'Organize Research',
            description: 'Create organized research notes from your search',
            action: 'organize_research',
            priority: 7,
            estimatedTime: '8 minutes',
            requiresCredits: true,
            creditsRequired: 1
          });
          break;
      }

      // OAuth-specific suggestions
      if (context.oauthProviders.includes('google')) {
        suggestions.push({
          id: 'google_workspace_sync',
          type: 'collaboration',
          title: 'Sync with Google Workspace',
          description: 'Sync your work with Google Workspace for collaboration',
          action: 'sync_google_workspace',
          priority: 5,
          estimatedTime: '3 minutes',
          requiresCredits: false
        });
      }

      if (context.oauthProviders.includes('microsoft')) {
        suggestions.push({
          id: 'microsoft_365_integration',
          type: 'collaboration',
          title: 'Integrate with Microsoft 365',
          description: 'Connect with Microsoft 365 for enhanced productivity',
          action: 'integrate_microsoft_365',
          priority: 5,
          estimatedTime: '5 minutes',
          requiresCredits: false
        });
      }

      return suggestions.sort((a, b) => b.priority - a.priority);
    } catch (error) {
      console.error('Error getting productivity suggestions:', error);
      return [];
    }
  }

  /**
   * Get screen-specific tips
   */
  private getScreenSpecificTips(context: ScreenContext): ProductivityTip[] {
    const tips: ProductivityTip[] = [];

    switch (context.screenName) {
      case 'Wallet':
        tips.push({
          id: 'portfolio_check',
          title: 'Check Portfolio Performance',
          description: 'Review your portfolio performance and make adjustments',
          action: 'check_portfolio',
          priority: 'high',
          screenSpecific: true,
          requiresCredits: false
        });
        break;

      case 'Gaming':
        tips.push({
          id: 'gaming_community',
          title: 'Join Gaming Communities',
          description: 'Connect with other gamers and share experiences',
          action: 'join_communities',
          priority: 'medium',
          screenSpecific: true,
          requiresCredits: false
        });
        break;

      case 'Calendar':
        tips.push({
          id: 'time_blocking',
          title: 'Use Time Blocking',
          description: 'Block time for focused work on important tasks',
          action: 'time_blocking',
          priority: 'high',
          screenSpecific: true,
          requiresCredits: false
        });
        break;

      case 'Web':
        tips.push({
          id: 'bookmark_organization',
          title: 'Organize Bookmarks',
          description: 'Keep your bookmarks organized for easy access',
          action: 'organize_bookmarks',
          priority: 'medium',
          screenSpecific: true,
          requiresCredits: false
        });
        break;
    }

    return tips;
  }

  /**
   * Get query-specific tips
   */
  private async getQuerySpecificTips(
    query: string,
    context: ScreenContext
  ): Promise<ProductivityTip[]> {
    const tips: ProductivityTip[] = [];
    const queryLower = query.toLowerCase();

    // Search-related tips
    if (queryLower.includes('research') || queryLower.includes('study')) {
      tips.push({
        id: 'research_notes',
        title: 'Create Research Notes',
        description: 'Organize your research findings in structured notes',
        action: 'create_research_notes',
        priority: 'high',
        screenSpecific: false,
        requiresCredits: true,
        creditsRequired: 1
      });
    }

    // Task-related tips
    if (queryLower.includes('task') || queryLower.includes('todo')) {
      tips.push({
        id: 'task_breakdown',
        title: 'Break Down Tasks',
        description: 'Break complex tasks into smaller, manageable steps',
        action: 'break_down_tasks',
        priority: 'high',
        screenSpecific: false,
        requiresCredits: false
      });
    }

    return tips;
  }

  /**
   * Get file-based tips
   */
  private async getFileBasedTips(
    userId: string,
    context: ScreenContext
  ): Promise<ProductivityTip[]> {
    try {
      const userFiles = await this.fileReferencingService.getUserFiles(userId);
      const tips: ProductivityTip[] = [];

      if (userFiles.length > 0) {
        tips.push({
          id: 'file_organization',
          title: 'Organize Files',
          description: 'Keep your files organized for better productivity',
          action: 'organize_files',
          priority: 'medium',
          screenSpecific: false,
          requiresCredits: true,
          creditsRequired: 1
        });
      }

      return tips;
    } catch (error) {
      console.error('Error getting file-based tips:', error);
      return [];
    }
  }

  /**
   * Get general productivity tips
   */
  private getGeneralProductivityTips(): ProductivityTip[] {
    return [
      {
        id: 'focus_mode',
        title: 'Use Focus Mode',
        description: 'Enable focus mode to minimize distractions',
        action: 'enable_focus_mode',
        priority: 'high',
        screenSpecific: false,
        requiresCredits: false
      },
      {
        id: 'regular_breaks',
        title: 'Take Regular Breaks',
        description: 'Take breaks every 25-30 minutes for better productivity',
        action: 'schedule_breaks',
        priority: 'medium',
        screenSpecific: false,
        requiresCredits: false
      }
    ];
  }

  /**
   * Prioritize tips based on context
   */
  private prioritizeTips(tips: ProductivityTip[], context: ScreenContext): ProductivityTip[] {
    return tips.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      const aPriority = priorityOrder[a.priority];
      const bPriority = priorityOrder[b.priority];
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }
      
      // Prioritize screen-specific tips
      if (a.screenSpecific && !b.screenSpecific) return -1;
      if (!a.screenSpecific && b.screenSpecific) return 1;
      
      return 0;
    });
  }

  /**
   * Helper methods
   */
  private async getUserOAuthProviders(userId: string): Promise<string[]> {
    try {
      const stored = await AsyncStorage.getItem(`oauth_providers_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting OAuth providers:', error);
      return [];
    }
  }

  private async getUserActionHistory(userId: string): Promise<string[]> {
    try {
      const stored = await AsyncStorage.getItem(`action_history_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting action history:', error);
      return [];
    }
  }

  private async getUserCurrentFiles(userId: string): Promise<string[]> {
    try {
      const userFiles = await this.fileReferencingService.getUserFiles(userId);
      return userFiles.map(file => file.name);
    } catch (error) {
      console.error('Error getting current files:', error);
      return [];
    }
  }
}

export default ScreenAwareProductivityService;
