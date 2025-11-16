/**
 * WalletCoinRecommendationService - Recommends switching coins in wallet
 * Uses free Claude and Gemini for analysis
 * Can be accessed via Creative, Header, Component references
 */

import ClaudeAIService from './ClaudeAIService';
import GeminiService from './GeminiService';

export interface WalletCoin {
  symbol: string;
  name: string;
  balance: number;
  value: number; // USD value
  chain: 'cardano' | 'ergo' | 'multi-chain';
  address?: string;
}

export interface CoinRecommendation {
  fromCoin: WalletCoin;
  toCoin: {
    symbol: string;
    name: string;
    reason: string;
  };
  confidence: number; // 0-1
  reasoning: string;
  potentialGain?: number; // USD
}

export interface RecommendationAnalysis {
  recommendations: CoinRecommendation[];
  summary: string;
  timestamp: Date;
  modelUsed: 'claude' | 'gemini';
}

class WalletCoinRecommendationService {
  private static instance: WalletCoinRecommendationService;
  private claudeService: ClaudeAIService;
  private geminiService: GeminiService;

  public static getInstance(): WalletCoinRecommendationService {
    if (!WalletCoinRecommendationService.instance) {
      WalletCoinRecommendationService.instance = new WalletCoinRecommendationService();
    }
    return WalletCoinRecommendationService.instance;
  }

  private constructor() {
    this.claudeService = ClaudeAIService.getInstance();
    this.geminiService = GeminiService.getInstance();
  }

  /**
   * Analyze wallet coins and recommend switches
   * Uses free Claude and Gemini
   */
  public async analyzeWalletCoins(
    userId: string,
    coins: WalletCoin[],
    useModel: 'claude' | 'gemini' = 'claude'
  ): Promise<RecommendationAnalysis> {
    try {
      // Build prompt for AI analysis
      const prompt = this.buildRecommendationPrompt(coins);

      let analysis: RecommendationAnalysis;

      if (useModel === 'gemini' && this.geminiService.isAvailable()) {
        // Use free Gemini
        const geminiResult = await this.geminiService.generateResponse({
          message: prompt,
          type: 'reference',
        });

        if (geminiResult.success) {
          analysis = this.parseAIResponse(geminiResult.content, coins, 'gemini');
        } else {
          // Fallback to Claude
          analysis = await this.analyzeWithClaude(userId, coins, prompt);
        }
      } else {
        // Use free Claude
        analysis = await this.analyzeWithClaude(userId, coins, prompt);
      }

      return analysis;
    } catch (error) {
      console.error('Error analyzing wallet coins:', error);
      return {
        recommendations: [],
        summary: 'Failed to analyze wallet coins',
        timestamp: new Date(),
        modelUsed: useModel,
      };
    }
  }

  /**
   * Analyze with Claude (free tier)
   */
  private async analyzeWithClaude(
    userId: string,
    coins: WalletCoin[],
    prompt: string
  ): Promise<RecommendationAnalysis> {
    const claudeResult = await this.claudeService.processQuery({
      message: prompt,
      userId,
      context: 'Wallet Coin Recommendations',
    });

    if (!claudeResult) {
      return {
        recommendations: [],
        summary: 'Claude analysis failed',
        timestamp: new Date(),
        modelUsed: 'claude',
      };
    }

    return this.parseAIResponse(claudeResult.content, coins, 'claude');
  }

  /**
   * Build prompt for AI analysis
   */
  private buildRecommendationPrompt(coins: WalletCoin[]): string {
    const coinsSummary = coins
      .map(
        coin =>
          `${coin.symbol} (${coin.name}): ${coin.balance} tokens, $${coin.value.toFixed(2)} USD, Chain: ${coin.chain}`
      )
      .join('\n');

    return `Analyze these wallet coins and recommend potential switches:

${coinsSummary}

Consider:
1. Better yield opportunities
2. More active projects
3. Better liquidity
4. Lower fees
5. Cross-chain opportunities
6. Market trends

Provide specific recommendations with reasoning. Format as JSON with:
- fromCoin: symbol to switch from
- toCoin: symbol to switch to
- reason: why switch
- confidence: 0-1
- potentialGain: estimated USD gain
- reasoning: detailed explanation`;
  }

  /**
   * Parse AI response into recommendations
   */
  private parseAIResponse(
    response: string,
    coins: WalletCoin[],
    modelUsed: 'claude' | 'gemini'
  ): RecommendationAnalysis {
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const recommendations: CoinRecommendation[] = Array.isArray(parsed.recommendations)
          ? parsed.recommendations.map((rec: any) => {
              const fromCoin = coins.find(c => c.symbol === rec.fromCoin);
              if (!fromCoin) return null;

              return {
                fromCoin,
                toCoin: {
                  symbol: rec.toCoin.symbol || rec.toCoin,
                  name: rec.toCoin.name || rec.toCoin,
                  reason: rec.reason || 'Better opportunity',
                },
                confidence: rec.confidence || 0.5,
                reasoning: rec.reasoning || rec.reason || '',
                potentialGain: rec.potentialGain,
              };
            })
          : [];

        return {
          recommendations: recommendations.filter((r): r is CoinRecommendation => r !== null),
          summary: parsed.summary || 'Analysis complete',
          timestamp: new Date(),
          modelUsed,
        };
      }

      // Fallback: parse text response
      return {
        recommendations: this.extractRecommendationsFromText(response, coins),
        summary: response.substring(0, 200),
        timestamp: new Date(),
        modelUsed,
      };
    } catch (error) {
      console.error('Error parsing AI response:', error);
      return {
        recommendations: [],
        summary: 'Failed to parse recommendations',
        timestamp: new Date(),
        modelUsed,
      };
    }
  }

  /**
   * Extract recommendations from text response
   */
  private extractRecommendationsFromText(
    text: string,
    coins: WalletCoin[]
  ): CoinRecommendation[] {
    const recommendations: CoinRecommendation[] = [];
    
    // Simple pattern matching
    const lines = text.split('\n');
    for (const line of lines) {
      const match = line.match(/switch.*?from\s+(\w+).*?to\s+(\w+)/i);
      if (match) {
        const fromSymbol = match[1].toUpperCase();
        const toSymbol = match[2].toUpperCase();
        const fromCoin = coins.find(c => c.symbol.toUpperCase() === fromSymbol);
        
        if (fromCoin) {
          recommendations.push({
            fromCoin,
            toCoin: {
              symbol: toSymbol,
              name: toSymbol,
              reason: 'AI recommendation',
            },
            confidence: 0.6,
            reasoning: line,
          });
        }
      }
    }

    return recommendations;
  }

  /**
   * Get recommendations for specific coin
   */
  public async getRecommendationsForCoin(
    userId: string,
    coin: WalletCoin,
    allCoins: WalletCoin[],
    useModel: 'claude' | 'gemini' = 'claude'
  ): Promise<CoinRecommendation[]> {
    const analysis = await this.analyzeWalletCoins(userId, allCoins, useModel);
    return analysis.recommendations.filter(rec => rec.fromCoin.symbol === coin.symbol);
  }
}

export default WalletCoinRecommendationService;

