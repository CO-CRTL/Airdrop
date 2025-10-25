import AsyncStorage from '@react-native-async-storage/async-storage';
import ClaudeAIService from './ClaudeAIService';
import ContextAwareClaudeService from './ContextAwareClaudeService';
import FileReferencingService from './FileReferencingService';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
  relevanceScore: number;
}

export interface CrossReferenceResult {
  snippet: string;
  confidence: number;
  keyInsights: string[];
  upgradePrompt: string;
  isFree: boolean;
  creditsRequired?: number;
}

export interface DetailedAnalysisResult {
  fullAnalysis: string;
  screenAwareTips: string[];
  fileActions: string[];
  productivitySuggestions: string[];
  crossReferencedSources: string[];
  confidence: number;
  creditsUsed: number;
}

export interface SearchNotification {
  message: string;
  action: string;
  onPress: () => void;
  isVisible: boolean;
}

class SmartCrossReferenceService {
  private static instance: SmartCrossReferenceService;
  private claudeService = ClaudeAIService.getInstance();
  private contextAwareClaude = ContextAwareClaudeService.getInstance();
  private fileReferencingService = FileReferencingService.getInstance();
  
  // Cache for free cross-references
  private freeCrossReferenceCache = new Map<string, CrossReferenceResult>();
  
  public static getInstance(): SmartCrossReferenceService {
    if (!SmartCrossReferenceService.instance) {
      SmartCrossReferenceService.instance = new SmartCrossReferenceService();
    }
    return SmartCrossReferenceService.instance;
  }

  /**
   * Perform traditional web search with Claude notification
   */
  public async performWebSearch(
    query: string,
    userId: string
  ): Promise<{
    webResults: WebSearchResult[];
    notification: SearchNotification;
    searchId: string;
  }> {
    try {
      // Simulate web search (in production, integrate with actual search APIs)
      const webResults = await this.simulateWebSearch(query);
      
      // Generate search ID for tracking
      const searchId = this.generateSearchId();
      
      // Create Claude notification
      const notification: SearchNotification = {
        message: "🤖 Claude can cross-reference this search for deeper insights",
        action: "Get AI Cross-Reference",
        onPress: () => this.showCrossReferenceOptions(query, webResults, searchId, userId),
        isVisible: true
      };
      
      return {
        webResults,
        notification,
        searchId
      };
    } catch (error) {
      console.error('Error performing web search:', error);
      throw error;
    }
  }

  /**
   * Get instant free cross-reference snippet
   */
  public async getInstantCrossReference(
    query: string,
    webResults: WebSearchResult[],
    userId: string
  ): Promise<CrossReferenceResult> {
    try {
      // Check cache first
      const cacheKey = this.generateCacheKey(query, webResults);
      const cached = this.freeCrossReferenceCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Generate free snippet using lightweight AI processing
      const snippet = await this.generateFreeSnippet(query, webResults);
      
      const result: CrossReferenceResult = {
        snippet,
        confidence: this.calculateConfidence(webResults),
        keyInsights: this.extractKeyInsights(webResults),
        upgradePrompt: "Get full analysis with Claude+ (1 credit)",
        isFree: true
      };

      // Cache the result
      this.freeCrossReferenceCache.set(cacheKey, result);
      
      return result;
    } catch (error) {
      console.error('Error getting instant cross-reference:', error);
      return {
        snippet: "Unable to generate cross-reference at this time.",
        confidence: 0,
        keyInsights: [],
        upgradePrompt: "Try Claude+ for detailed analysis",
        isFree: true
      };
    }
  }

  /**
   * Get detailed Claude+ analysis (uses credits)
   */
  public async getDetailedAnalysis(
    query: string,
    webResults: WebSearchResult[],
    userId: string,
    userCredits: number
  ): Promise<{
    success: boolean;
    result?: DetailedAnalysisResult;
    error?: string;
  }> {
    try {
      if (userCredits < 1) {
        return {
          success: false,
          error: 'Insufficient credits. Purchase credits to get detailed analysis.'
        };
      }

      // Get screen context
      const screenContext = await this.getScreenContext(userId);
      
      // Get file context
      const fileContext = await this.fileReferencingService.getClaudeFileContext(
        userId,
        query,
        3
      );

      // Generate detailed analysis
      const detailedAnalysis = await this.contextAwareClaude.getContextAwareResponse(
        userId,
        this.buildDetailedQuery(query, webResults, screenContext, fileContext),
        true
      );

      if (!detailedAnalysis.success || !detailedAnalysis.response) {
        return {
          success: false,
          error: 'Failed to generate detailed analysis'
        };
      }

      const result: DetailedAnalysisResult = {
        fullAnalysis: detailedAnalysis.response,
        screenAwareTips: this.generateScreenAwareTips(screenContext, query),
        fileActions: this.generateFileActions(fileContext, query),
        productivitySuggestions: this.generateProductivitySuggestions(query, screenContext),
        crossReferencedSources: webResults.map(r => r.source),
        confidence: this.calculateDetailedConfidence(webResults, detailedAnalysis.response),
        creditsUsed: 1
      };

      return {
        success: true,
        result
      };
    } catch (error) {
      console.error('Error getting detailed analysis:', error);
      return {
        success: false,
        error: 'Failed to generate detailed analysis'
      };
    }
  }

  /**
   * Show cross-reference options to user
   */
  private async showCrossReferenceOptions(
    query: string,
    webResults: WebSearchResult[],
    searchId: string,
    userId: string
  ): Promise<void> {
    try {
      // Get instant free cross-reference
      const instantResult = await this.getInstantCrossReference(query, webResults, userId);
      
      // Show options to user
      this.displayCrossReferenceOptions(instantResult, query, webResults, userId);
    } catch (error) {
      console.error('Error showing cross-reference options:', error);
    }
  }

  /**
   * Display cross-reference options
   */
  private displayCrossReferenceOptions(
    instantResult: CrossReferenceResult,
    query: string,
    webResults: WebSearchResult[],
    userId: string
  ): void {
    // This would show a modal or notification with options
    console.log('Cross-reference options:', {
      instantSnippet: instantResult.snippet,
      confidence: instantResult.confidence,
      upgradePrompt: instantResult.upgradePrompt
    });
  }

  /**
   * Generate free snippet using lightweight processing
   */
  private async generateFreeSnippet(
    query: string,
    webResults: WebSearchResult[]
  ): Promise<string> {
    // Use simple keyword matching and summarization
    const keyTopics = this.extractKeyTopics(webResults);
    const topResults = webResults.slice(0, 3);
    
    return `Based on your search for "${query}", here are the key insights from ${topResults.length} sources: ${keyTopics.join(', ')}. The most relevant results focus on ${topResults[0]?.title || 'your query'}.`;
  }

  /**
   * Build detailed query for Claude+ analysis
   */
  private buildDetailedQuery(
    query: string,
    webResults: WebSearchResult[],
    screenContext: any,
    fileContext: any
  ): string {
    const webSummary = webResults.map(r => `${r.title}: ${r.snippet}`).join('\n');
    
    return `Analyze this web search query: "${query}"

Web Results:
${webSummary}

Screen Context: ${screenContext?.screenName || 'Unknown'}
File Context: ${fileContext?.relevantFiles?.length || 0} relevant files

Please provide:
1. Detailed analysis of the search results
2. Screen-aware productivity tips
3. File action suggestions
4. Cross-referenced insights
5. Actionable recommendations`;
  }

  /**
   * Generate screen-aware tips
   */
  private generateScreenAwareTips(screenContext: any, query: string): string[] {
    const tips = [];
    
    if (screenContext?.screenName) {
      switch (screenContext.screenName) {
        case 'Wallet':
          tips.push('Check your portfolio performance');
          tips.push('Consider diversifying holdings');
          tips.push('Review recent transactions');
          break;
        case 'Gaming':
          tips.push('Check gaming communities');
          tips.push('Update game library');
          tips.push('Review gaming performance');
          break;
        case 'Calendar':
          tips.push('Schedule related tasks');
          tips.push('Set reminders');
          tips.push('Block time for follow-up');
          break;
        case 'Web':
          tips.push('Bookmark relevant results');
          tips.push('Share insights with team');
          tips.push('Create research notes');
          break;
      }
    }
    
    return tips;
  }

  /**
   * Generate file actions
   */
  private generateFileActions(fileContext: any, query: string): string[] {
    const actions = [];
    
    if (fileContext?.relevantFiles?.length > 0) {
      actions.push('Open relevant files');
      actions.push('Update research notes');
      actions.push('Create new document');
    }
    
    return actions;
  }

  /**
   * Generate productivity suggestions
   */
  private generateProductivitySuggestions(query: string, screenContext: any): string[] {
    const suggestions = [];
    
    suggestions.push('Set up automated alerts for this topic');
    suggestions.push('Create a research folder');
    suggestions.push('Schedule follow-up research');
    
    if (screenContext?.screenName === 'Calendar') {
      suggestions.push('Block time for deep research');
    }
    
    return suggestions;
  }

  /**
   * Helper methods
   */
  private async simulateWebSearch(query: string): Promise<WebSearchResult[]> {
    // Simulate web search results
    return [
      {
        title: `Search results for "${query}"`,
        url: 'https://example.com/result1',
        snippet: `This is a sample result for your search about ${query}.`,
        source: 'Example Source',
        relevanceScore: 0.95
      },
      {
        title: `More information about ${query}`,
        url: 'https://example.com/result2',
        snippet: `Additional information and insights about ${query}.`,
        source: 'Another Source',
        relevanceScore: 0.87
      }
    ];
  }

  private extractKeyTopics(webResults: WebSearchResult[]): string[] {
    const topics = new Set<string>();
    webResults.forEach(result => {
      const words = result.title.toLowerCase().split(' ');
      words.forEach(word => {
        if (word.length > 3) {
          topics.add(word);
        }
      });
    });
    return Array.from(topics).slice(0, 5);
  }

  private extractKeyInsights(webResults: WebSearchResult[]): string[] {
    return webResults.slice(0, 3).map(result => result.snippet);
  }

  private calculateConfidence(webResults: WebSearchResult[]): number {
    if (webResults.length === 0) return 0;
    const avgRelevance = webResults.reduce((sum, r) => sum + r.relevanceScore, 0) / webResults.length;
    return Math.min(avgRelevance, 0.95); // Cap at 95% for free snippets
  }

  private calculateDetailedConfidence(webResults: WebSearchResult[], analysis: string): number {
    const baseConfidence = this.calculateConfidence(webResults);
    const analysisLength = analysis.length;
    const lengthBonus = Math.min(analysisLength / 1000, 0.1); // Up to 10% bonus for longer analysis
    return Math.min(baseConfidence + lengthBonus, 1.0);
  }

  private async getScreenContext(userId: string): Promise<any> {
    // This would get the current screen context
    return { screenName: 'Web', tabName: 'Search' };
  }

  private generateSearchId(): string {
    return 'search_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private generateCacheKey(query: string, webResults: WebSearchResult[]): string {
    const resultHashes = webResults.map(r => r.url).join('|');
    return `${query}_${resultHashes}`.substring(0, 100);
  }
}

export default SmartCrossReferenceService;
