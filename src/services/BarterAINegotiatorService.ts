/**
 * Barter AI Negotiator Service
 * - AI as an unbiased negotiator and explainer
 * - Help with trades and languages
 * - Multi-language support for bartering
 */

import ClaudeAIService from './ClaudeAIService';
import BarterService, { BarterItem, BarterTradeWindow } from './BarterService';

export interface AINegotiationProposal {
  proposalId: string;
  barterId: string;
  fromParty: 'creator' | 'participant';
  proposedItems: BarterItem['items'];
  explanation: string; // AI explanation of the proposal
  fairnessScore: number; // 0-100, AI's assessment of fairness
  language: string; // Language of the explanation
  reasoning: string[]; // AI's reasoning points
}

export interface AITradeAnalysis {
  barterId: string;
  creatorValue: number;
  participantValue: number;
  valueDifference: number;
  fairnessAssessment: 'very_fair' | 'fair' | 'unfair' | 'very_unfair';
  recommendations: string[];
  language: string;
  explanation: string;
}

export default class BarterAINegotiatorService {
  private static instance: BarterAINegotiatorService;
  private claudeService: ClaudeAIService;

  private constructor() {
    this.claudeService = ClaudeAIService.getInstance();
  }

  public static getInstance(): BarterAINegotiatorService {
    if (!BarterAINegotiatorService.instance) {
      BarterAINegotiatorService.instance = new BarterAINegotiatorService();
    }
    return BarterAINegotiatorService.instance;
  }

  /**
   * Generate AI negotiation proposal (unbiased negotiator)
   */
  async generateNegotiationProposal(params: {
    barterId: string;
    barter: BarterItem;
    tradeWindow: BarterTradeWindow;
    fromParty: 'creator' | 'participant';
    language?: string;
    userId: string;
  }): Promise<AINegotiationProposal> {
    const language = params.language || 'en';
    
    const context = `You are an unbiased AI negotiator helping with a barter trade.

Barter Details:
- Creator: ${params.barter.creatorName} (${params.barter.creatorWallet})
- Participant: ${params.tradeWindow.participantName} (${params.tradeWindow.participantWallet})

Items Offered by Creator:
${params.barter.items.map(item => `- ${item.name}: ${item.description} (Value: ${item.value})`).join('\n')}

Items Wanted by Creator:
${params.barter.wants.map(want => `- ${want.name}: ${want.description}${want.value ? ` (Value: ${want.value})` : ''}`).join('\n')}

Current Negotiation:
${params.tradeWindow.negotiation.proposedItems.map(p => 
  `From ${p.from}: ${p.items.map(i => `${i.name} (${i.value})`).join(', ')}`
).join('\n')}

Your role: Generate an unbiased proposal that considers:
1. Fair value exchange
2. Asset value mixing (allowing assets that don't sell due to demand to have movement)
3. Transparent pricing
4. Both parties' interests

Language: ${language}`;

    const prompt = `Analyze this barter trade and generate a fair negotiation proposal from the ${params.fromParty}'s perspective. 
Provide:
1. A proposed set of items to exchange
2. An explanation of why this is fair
3. A fairness score (0-100)
4. Reasoning points
5. All in ${language}`;

    try {
      const aiResult = await this.claudeService.processQuery({
        userId: params.userId,
        message: prompt,
        context,
      });

      // Parse AI response (in production, would have structured output)
      const explanation = aiResult?.content || 'AI-generated negotiation proposal';
      const fairnessScore = this.extractFairnessScore(explanation);
      const reasoning = this.extractReasoning(explanation);

      const proposal: AINegotiationProposal = {
        proposalId: `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        barterId: params.barterId,
        fromParty: params.fromParty,
        proposedItems: params.tradeWindow.negotiation.proposedItems.find(p => p.from === params.fromParty)?.items || [],
        explanation,
        fairnessScore,
        language,
        reasoning,
      };

      return proposal;
    } catch (error) {
      console.error('Error generating AI negotiation proposal:', error);
      throw new Error('Failed to generate AI negotiation proposal');
    }
  }

  /**
   * Analyze trade fairness (unbiased explainer)
   */
  async analyzeTradeFairness(params: {
    barterId: string;
    barter: BarterItem;
    tradeWindow: BarterTradeWindow;
    language?: string;
    userId: string;
  }): Promise<AITradeAnalysis> {
    const language = params.language || 'en';

    const context = `You are an unbiased AI trade analyzer explaining barter trade fairness.

Barter Details:
- Creator: ${params.barter.creatorName}
- Participant: ${params.tradeWindow.participantName}

Items Offered by Creator:
${params.barter.items.map(item => `- ${item.name}: ${item.value}`).join('\n')}

Items Wanted by Creator:
${params.barter.wants.map(want => `- ${want.name}${want.value ? `: ${want.value}` : ''}`).join('\n')}

Proposed Trade:
${params.tradeWindow.negotiation.proposedItems.map(p => 
  `From ${p.from}: ${p.items.map(i => `${i.name} (${i.value})`).join(', ')}`
).join('\n')}

Asset Value Mix: ${params.tradeWindow.negotiation.assetValueMix}

Your role: Analyze the fairness of this trade objectively and explain it clearly in ${language}.`;

    const prompt = `Analyze this barter trade for fairness. Calculate:
1. Creator's total value
2. Participant's total value
3. Value difference
4. Fairness assessment (very_fair, fair, unfair, very_unfair)
5. Recommendations for improvement
6. Clear explanation in ${language}`;

    try {
      const aiResult = await this.claudeService.processQuery({
        userId: params.userId,
        message: prompt,
        context,
      });

      const explanation = aiResult?.content || 'AI trade analysis';
      
      // Calculate values
      const creatorValue = params.tradeWindow.negotiation.proposedItems
        .filter(p => p.from === 'creator')
        .reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.value, 0), 0);
      
      const participantValue = params.tradeWindow.negotiation.proposedItems
        .filter(p => p.from === 'participant')
        .reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.value, 0), 0);

      const valueDifference = Math.abs(creatorValue - participantValue);
      const avgValue = (creatorValue + participantValue) / 2;
      const fairnessRatio = avgValue > 0 ? valueDifference / avgValue : 1;

      let fairnessAssessment: AITradeAnalysis['fairnessAssessment'];
      if (fairnessRatio <= 0.05) {
        fairnessAssessment = 'very_fair';
      } else if (fairnessRatio <= 0.1) {
        fairnessAssessment = 'fair';
      } else if (fairnessRatio <= 0.2) {
        fairnessAssessment = 'unfair';
      } else {
        fairnessAssessment = 'very_unfair';
      }

      const recommendations = this.extractRecommendations(explanation);

      return {
        barterId: params.barterId,
        creatorValue,
        participantValue,
        valueDifference,
        fairnessAssessment,
        recommendations,
        language,
        explanation,
      };
    } catch (error) {
      console.error('Error analyzing trade fairness:', error);
      throw new Error('Failed to analyze trade fairness');
    }
  }

  /**
   * Translate barter content to different language
   */
  async translateBarterContent(params: {
    content: string;
    fromLanguage: string;
    toLanguage: string;
    userId: string;
  }): Promise<string> {
    const context = `Translate barter trade content from ${params.fromLanguage} to ${params.toLanguage}.
Maintain the meaning and context of bartering/trading terminology.`;

    try {
      const aiResult = await this.claudeService.processQuery({
        userId: params.userId,
        message: `Translate this barter content: "${params.content}"`,
        context,
      });

      return aiResult?.content || params.content;
    } catch (error) {
      console.error('Error translating barter content:', error);
      return params.content; // Return original on error
    }
  }

  /**
   * Explain barter terms in simple language
   */
  async explainBarterTerms(params: {
    terms: string[];
    language?: string;
    userId: string;
  }): Promise<Record<string, string>> {
    const language = params.language || 'en';

    const context = `Explain barter trade terms in simple, easy-to-understand language in ${language}.
Make it accessible to people who may not be familiar with trading terminology.`;

    const explanations: Record<string, string> = {};

    for (const term of params.terms) {
      try {
        const aiResult = await this.claudeService.processQuery({
          userId: params.userId,
          message: `Explain this barter term in simple ${language}: "${term}"`,
          context,
        });

        explanations[term] = aiResult?.content || term;
      } catch (error) {
        explanations[term] = term; // Fallback to term itself
      }
    }

    return explanations;
  }

  // Helper methods to extract structured data from AI responses
  private extractFairnessScore(text: string): number {
    const scoreMatch = text.match(/fairness[:\s]+(\d+)/i) || text.match(/(\d+)[\s]*%[\s]*fair/i);
    if (scoreMatch) {
      return parseInt(scoreMatch[1], 10);
    }
    // Default to 50 if not found
    return 50;
  }

  private extractReasoning(text: string): string[] {
    const lines = text.split('\n').filter(line => 
      line.trim().startsWith('-') || 
      line.trim().startsWith('•') || 
      line.trim().match(/^\d+\./)
    );
    return lines.map(line => line.replace(/^[-•\d.\s]+/, '').trim()).filter(Boolean);
  }

  private extractRecommendations(text: string): string[] {
    const recommendationSection = text.match(/recommendations?:?\s*(.+)/is);
    if (recommendationSection) {
      return this.extractReasoning(recommendationSection[1]);
    }
    return [];
  }
}












