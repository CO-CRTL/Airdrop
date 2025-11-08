/**
 * Analytics Two Mode Service
 * - Having two modes for analytics again doubles the data sets
 * - For 5 people: toggle what data sets they want included
 * - Ask AI which can tell you and change layout for next time
 */

export interface AnalyticsMode {
  mode: 'standard' | 'prediction';
  dataSets: string[];
  layout: any;
}

export interface AIDataSetRecommendation {
  recommended: string[];
  layout: any;
  canChangeLayout: boolean;
  reasoning: string;
}

class AnalyticsTwoModeService {
  private static instance: AnalyticsTwoModeService;
  private userSettings: Map<string, AnalyticsMode> = new Map();

  private constructor() {}

  public static getInstance(): AnalyticsTwoModeService {
    if (!AnalyticsTwoModeService.instance) {
      AnalyticsTwoModeService.instance = new AnalyticsTwoModeService();
    }
    return AnalyticsTwoModeService.instance;
  }

  /**
   * Get analytics with two modes
   */
  async getAnalyticsWithModes(
    walletAddress: string,
    mode: 'standard' | 'prediction'
  ): Promise<{
    analytics: any[];
    dataSets: string[];
    mode: 'standard' | 'prediction';
  }> {
    // Having two modes for analytics again doubles the data sets

    const userSettings = await this.getAnalyticsSettings(walletAddress);
    const dataSets = mode === 'prediction'
      ? userSettings.predictionDataSets
      : userSettings.standardDataSets;

    const analytics = await this.getAnalytics(dataSets);

    return {
      analytics,
      dataSets,
      mode,
    };
  }

  /**
   * Toggle data sets (for 5 people)
   */
  async toggleDataSets(
    walletAddress: string,
    dataSets: string[]
  ): Promise<{ success: boolean }> {
    // For 5 people: toggle what data sets they want included

    const settings = this.userSettings.get(walletAddress) || {
      mode: 'standard',
      dataSets: [],
      layout: {},
    };

    settings.dataSets = dataSets;
    this.userSettings.set(walletAddress, settings);

    await this.saveAnalyticsSettings(walletAddress, settings);

    return { success: true };
  }

  /**
   * Ask AI for data set recommendations
   */
  async askAIForDataSets(
    walletAddress: string,
    query: string
  ): Promise<AIDataSetRecommendation> {
    // Or ask the AI which can not only tell you
    // Can change the layout for next time
    // Or whatever your needs

    const aiRecommendation = await this.aiRecommendDataSets(query);
    const layout = await this.aiSuggestLayout(aiRecommendation);

    // AI can change layout for next time
    await this.saveAILayout(walletAddress, layout);

    return {
      recommended: aiRecommendation.dataSets,
      layout,
      canChangeLayout: true,
      reasoning: aiRecommendation.reasoning,
    };
  }

  /**
   * Get analytics settings
   */
  async getAnalyticsSettings(walletAddress: string): Promise<{
    standardDataSets: string[];
    predictionDataSets: string[];
    layout: any;
  }> {
    const settings = this.userSettings.get(walletAddress);
    return {
      standardDataSets: settings?.dataSets || ['price', 'volume', 'market_cap'],
      predictionDataSets: settings?.dataSets || ['price_prediction', 'volume_prediction'],
      layout: settings?.layout || {},
    };
  }

  // Private helper methods
  private async getAnalytics(dataSets: string[]): Promise<any[]> {
    // Get analytics for data sets
    return dataSets.map(ds => ({
      id: ds,
      name: ds,
      data: [],
    }));
  }

  private async aiRecommendDataSets(query: string): Promise<{
    dataSets: string[];
    reasoning: string;
  }> {
    // AI recommends data sets based on query
    // This would integrate with your AI service
    return {
      dataSets: ['price', 'volume', 'market_cap'],
      reasoning: 'Recommended based on your query',
    };
  }

  private async aiSuggestLayout(recommendation: any): Promise<any> {
    // AI suggests layout
    return {
      columns: 2,
      rows: 3,
      widgets: recommendation.dataSets,
    };
  }

  private async saveAILayout(walletAddress: string, layout: any): Promise<void> {
    // Save AI-suggested layout for next time
    const settings = this.userSettings.get(walletAddress) || {
      mode: 'standard',
      dataSets: [],
      layout: {},
    };
    settings.layout = layout;
    this.userSettings.set(walletAddress, settings);
  }

  private async saveAnalyticsSettings(walletAddress: string, settings: AnalyticsMode): Promise<void> {
    // Save analytics settings
    this.userSettings.set(walletAddress, settings);
  }
}

export default AnalyticsTwoModeService.getInstance();

