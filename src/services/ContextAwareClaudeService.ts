import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ClaudeAIService from './ClaudeAIService';
import OAuthService from './OAuthService';
import FileReferencingService from './FileReferencingService';

export interface ScreenContext {
  screenName: string;
  tabName?: string;
  userId: string;
  timestamp: number;
  previousSearches: string[];
  currentFiles: string[];
  oauthProviders: string[];
}

export interface DualAIResearchResult {
  claudeResponse: string;
  browserAIResponse?: string;
  crossReferencedInsights: string[];
  confidence: number;
  sources: string[];
  recommendations: string[];
}

export interface ResearchContext {
  query: string;
  screenContext: ScreenContext;
  userFiles: string[];
  oauthUnlockedModels: string[];
  researchHistory: string[];
}

class ContextAwareClaudeService {
  private static instance: ContextAwareClaudeService;
  private claudeService = ClaudeAIService.getInstance();
  private oauthService = OAuthService.getInstance();
  private fileReferencingService = FileReferencingService.getInstance();
  
  // Context storage
  private screenContexts = new Map<string, ScreenContext>();
  private researchHistory = new Map<string, string[]>();
  
  public static getInstance(): ContextAwareClaudeService {
    if (!ContextAwareClaudeService.instance) {
      ContextAwareClaudeService.instance = new ContextAwareClaudeService();
    }
    return ContextAwareClaudeService.instance;
  }

  /**
   * Register current screen context for Claude
   */
  public async registerScreenContext(
    userId: string,
    screenName: string,
    tabName?: string
  ): Promise<void> {
    try {
      const oauthProviders = await this.getUserOAuthProviders(userId);
      const previousSearches = await this.getUserSearchHistory(userId);
      const currentFiles = await this.fileReferencingService.getUserFiles(userId);
      
      const context: ScreenContext = {
        screenName,
        tabName,
        userId,
        timestamp: Date.now(),
        previousSearches: previousSearches.slice(-5), // Last 5 searches
        currentFiles,
        oauthProviders
      };
      
      this.screenContexts.set(userId, context);
      
      // Store in AsyncStorage for persistence
      await AsyncStorage.setItem(
        `claude_context_${userId}`,
        JSON.stringify(context)
      );
    } catch (error) {
      console.error('Error registering screen context:', error);
    }
  }

  /**
   * Get context-aware Claude response
   */
  public async getContextAwareResponse(
    userId: string,
    query: string,
    useOAuthModels: boolean = true
  ): Promise<{
    success: boolean;
    response?: string;
    context?: ScreenContext;
    error?: string;
  }> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) {
        throw new Error('No screen context found. Please register context first.');
      }

      // Get file context for enhanced responses
      const fileContext = await this.fileReferencingService.getClaudeFileContext(
        userId,
        query,
        3 // Max 3 files for context
      );
      
      // Build context-aware prompt with file references
      const contextPrompt = this.buildContextPrompt(query, context, fileContext);
      
      // Get OAuth-unlocked models if available
      const oauthModels = useOAuthModels ? await this.getOAuthUnlockedModels(userId) : [];
      
      // Process with Claude
      const result = await this.claudeService.processQuery({
        message: contextPrompt,
        userId,
        serverId: 'context_aware_claude',
        commandType: 'research'
      });

      if (result) {
        // Update research history
        await this.updateResearchHistory(userId, query);
        
        return {
          success: true,
          response: result.content,
          context
        };
      } else {
        return {
          success: false,
          error: 'Failed to get Claude response'
        };
      }
    } catch (error) {
      console.error('Error getting context-aware response:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Dual AI research with cross-referencing
   */
  public async performDualAIResearch(
    userId: string,
    query: string,
    browserAIProvider?: string
  ): Promise<{
    success: boolean;
    result?: DualAIResearchResult;
    error?: string;
  }> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) {
        throw new Error('No screen context found');
      }

      // Get Claude response with context
      const claudeResult = await this.getContextAwareResponse(userId, query);
      if (!claudeResult.success) {
        throw new Error(claudeResult.error);
      }

      // Get browser AI response if provider specified
      let browserAIResponse: string | undefined;
      if (browserAIProvider && context.oauthProviders.includes(browserAIProvider)) {
        browserAIResponse = await this.getBrowserAIResponse(query, browserAIProvider);
      }

      // Cross-reference responses
      const crossReferencedInsights = await this.crossReferenceResponses(
        claudeResult.response!,
        browserAIResponse,
        context
      );

      // Generate recommendations
      const recommendations = await this.generateRecommendations(
        query,
        claudeResult.response!,
        browserAIResponse,
        context
      );

      const result: DualAIResearchResult = {
        claudeResponse: claudeResult.response!,
        browserAIResponse,
        crossReferencedInsights,
        confidence: this.calculateConfidence(claudeResult.response!, browserAIResponse),
        sources: this.extractSources(claudeResult.response!, browserAIResponse),
        recommendations
      };

      return {
        success: true,
        result
      };
    } catch (error) {
      console.error('Error performing dual AI research:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Dual AI research failed'
      };
    }
  }

  /**
   * Build context-aware prompt for Claude
   */
  private buildContextPrompt(query: string, context: ScreenContext, fileContext?: any): string {
    const screenInfo = context.tabName 
      ? `User is currently on ${context.screenName} (${context.tabName} tab)`
      : `User is currently on ${context.screenName}`;
    
    const recentSearches = context.previousSearches.length > 0
      ? `Recent searches: ${context.previousSearches.join(', ')}`
      : '';
    
    const availableFiles = context.currentFiles.length > 0
      ? `Available files: ${context.currentFiles.join(', ')}`
      : '';
    
    const oauthInfo = context.oauthProviders.length > 0
      ? `User has OAuth access to: ${context.oauthProviders.join(', ')}`
      : 'User has basic access only';

    // Add file context if available
    let fileContextInfo = '';
    if (fileContext && fileContext.relevantFiles.length > 0) {
      const fileNames = fileContext.relevantFiles.map(f => f.name).join(', ');
      fileContextInfo = `\nRelevant files: ${fileNames}`;
      
      if (fileContext.recommendations.length > 0) {
        fileContextInfo += `\nFile recommendations: ${fileContext.recommendations.join(', ')}`;
      }
    }

    return `You are Claude, an AI research assistant. ${screenInfo}.

Context:
- ${screenInfo}
- ${recentSearches}
- ${availableFiles}
- ${oauthInfo}${fileContextInfo}

User Query: ${query}

Please provide a comprehensive response that:
1. Tailors your answer to the current screen/context
2. References relevant files if applicable
3. Suggests related searches based on context
4. Provides actionable insights specific to their current activity
5. Mentions OAuth-unlocked capabilities if relevant
6. References user files when relevant to the query

Be conversational and contextually aware.`;
  }

  /**
   * Get OAuth-unlocked AI models
   */
  private async getOAuthUnlockedModels(userId: string): Promise<string[]> {
    try {
      const context = this.screenContexts.get(userId);
      if (!context) return [];

      const unlockedModels = [];
      
      if (context.oauthProviders.includes('google')) {
        unlockedModels.push('gemini', 'bard', 'google_ai');
      }
      if (context.oauthProviders.includes('microsoft')) {
        unlockedModels.push('copilot', 'bing_ai', 'azure_openai');
      }
      if (context.oauthProviders.includes('openai')) {
        unlockedModels.push('gpt4', 'gpt3.5', 'dall_e');
      }
      if (context.oauthProviders.includes('anthropic')) {
        unlockedModels.push('claude_3', 'claude_instant');
      }
      if (context.oauthProviders.includes('apple')) {
        unlockedModels.push('apple_intelligence', 'siri_ai');
      }
      
      return unlockedModels;
    } catch (error) {
      console.error('Error getting OAuth unlocked models:', error);
      return [];
    }
  }

  /**
   * Cross-reference AI responses
   */
  private async crossReferenceResponses(
    claudeResponse: string,
    browserAIResponse?: string,
    context?: ScreenContext
  ): Promise<string[]> {
    const insights = [];
    
    if (browserAIResponse) {
      // Find common themes
      const commonThemes = this.findCommonThemes(claudeResponse, browserAIResponse);
      insights.push(`Both AI models agree on: ${commonThemes.join(', ')}`);
      
      // Find differences
      const differences = this.findDifferences(claudeResponse, browserAIResponse);
      if (differences.length > 0) {
        insights.push(`Different perspectives: ${differences.join(', ')}`);
      }
    }
    
    // Add context-specific insights
    if (context) {
      insights.push(`Based on your current screen (${context.screenName}), this information is particularly relevant`);
      
      if (context.currentFiles.length > 0) {
        insights.push(`This relates to your files: ${context.currentFiles.slice(0, 3).join(', ')}`);
      }
    }
    
    return insights;
  }

  /**
   * Generate recommendations based on research
   */
  private async generateRecommendations(
    query: string,
    claudeResponse: string,
    browserAIResponse?: string,
    context?: ScreenContext
  ): Promise<string[]> {
    const recommendations = [];
    
    // Screen-specific recommendations
    if (context) {
      switch (context.screenName) {
        case 'Wallet':
          recommendations.push('Check your portfolio performance');
          recommendations.push('Consider diversifying your holdings');
          break;
        case 'Gaming':
          recommendations.push('Explore new games in your genre');
          recommendations.push('Check gaming communities for tips');
          break;
        case 'Calendar':
          recommendations.push('Schedule related tasks');
          recommendations.push('Set reminders for follow-up');
          break;
      }
    }
    
    // OAuth-specific recommendations
    if (context?.oauthProviders.includes('google')) {
      recommendations.push('Use Google Workspace integration for collaboration');
    }
    if (context?.oauthProviders.includes('microsoft')) {
      recommendations.push('Leverage Microsoft 365 for document management');
    }
    if (context?.oauthProviders.includes('apple')) {
      recommendations.push('Sync with Apple ecosystem for seamless workflow');
    }
    
    return recommendations;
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

  private async getUserSearchHistory(userId: string): Promise<string[]> {
    try {
      const stored = await AsyncStorage.getItem(`search_history_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting search history:', error);
      return [];
    }
  }


  private async updateResearchHistory(userId: string, query: string): Promise<void> {
    try {
      const current = await this.getUserSearchHistory(userId);
      const updated = [query, ...current.slice(0, 9)]; // Keep last 10
      await AsyncStorage.setItem(`search_history_${userId}`, JSON.stringify(updated));
    } catch (error) {
      console.error('Error updating research history:', error);
    }
  }

  private async getBrowserAIResponse(query: string, provider: string): Promise<string> {
    // This would integrate with browser AI APIs
    // For now, return a placeholder
    return `Browser AI (${provider}) response for: ${query}`;
  }

  private findCommonThemes(response1: string, response2: string): string[] {
    // Simple keyword matching - in production, use more sophisticated NLP
    const words1 = response1.toLowerCase().split(' ');
    const words2 = response2.toLowerCase().split(' ');
    return words1.filter(word => words2.includes(word) && word.length > 3);
  }

  private findDifferences(response1: string, response2: string): string[] {
    // Find unique aspects of each response
    return ['Different emphasis', 'Unique insights']; // Placeholder
  }

  private calculateConfidence(claudeResponse: string, browserResponse?: string): number {
    let confidence = 0.8; // Base confidence for Claude
    
    if (browserResponse) {
      const commonThemes = this.findCommonThemes(claudeResponse, browserResponse);
      confidence += commonThemes.length * 0.05; // Increase confidence with agreement
    }
    
    return Math.min(confidence, 1.0);
  }

  private extractSources(claudeResponse: string, browserResponse?: string): string[] {
    const sources = ['Claude AI'];
    if (browserResponse) {
      sources.push('Browser AI');
    }
    return sources;
  }
}

export default ContextAwareClaudeService;
