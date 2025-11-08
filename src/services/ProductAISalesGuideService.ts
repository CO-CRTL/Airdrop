/**
 * ProductAISalesGuideService - AI-powered sales guide for products
 * Provides insights on alternatives, sales, reviews, price analysis, and seller trust
 */

import ContextAwareClaudeService from './ContextAwareClaudeService';
import type { ViewOnlyProduct } from './ViewOnlyMarketplaceService';

export interface ProductInsight {
  alternatives: Array<{
    provider: string;
    title: string;
    price: number;
    url: string;
    savings: number;
  }>;
  salesCount?: number;
  reviewOverview: {
    averageRating: number;
    totalReviews: number;
    positivePercentage: number;
    commonComplaints?: string[];
    commonPraises?: string[];
  };
  priceAnalysis: {
    isWary: boolean; // Suspiciously low price
    marketAverage: number;
    priceDifference: number;
    priceDifferencePercent: number;
    recommendation: 'good_deal' | 'fair' | 'overpriced' | 'suspicious';
    reasoning: string;
  };
  sellerAnalysis: {
    sellerRating: number;
    verified: boolean;
    location?: string;
    trustScore: number; // 0-10
    reasoning: string;
  };
  aiRecommendation: {
    shouldBuy: boolean;
    confidence: number; // 0-100
    reasoning: string;
    tips: string[];
  };
}

export default class ProductAISalesGuideService {
  private static instance: ProductAISalesGuideService;
  
  private constructor() {}
  
  public static getInstance(): ProductAISalesGuideService {
    if (!ProductAISalesGuideService.instance) {
      ProductAISalesGuideService.instance = new ProductAISalesGuideService();
    }
    return ProductAISalesGuideService.instance;
  }

  /**
   * Get comprehensive product insights using AI
   */
  async getProductInsights(
    product: ViewOnlyProduct,
    allProducts: ViewOnlyProduct[]
  ): Promise<ProductInsight> {
    try {
      // Find alternatives (same category, different providers)
      const alternatives = this.findAlternatives(product, allProducts);
      
      // Analyze price
      const priceAnalysis = this.analyzePrice(product, allProducts);
      
      // Analyze seller
      const sellerAnalysis = this.analyzeSeller(product);
      
      // Get AI-powered insights
      const aiInsights = await this.getAIInsights(product, alternatives, priceAnalysis, sellerAnalysis);
      
      return {
        alternatives,
        salesCount: product.metadata?.popularity ? Math.floor(product.metadata.popularity * 100) : undefined,
        reviewOverview: {
          averageRating: product.rating || 0,
          totalReviews: product.reviews || 0,
          positivePercentage: product.rating && product.rating >= 4 ? 85 : product.rating && product.rating >= 3 ? 65 : 40,
          commonComplaints: aiInsights.commonComplaints,
          commonPraises: aiInsights.commonPraises,
        },
        priceAnalysis,
        sellerAnalysis,
        aiRecommendation: aiInsights.recommendation,
      };
    } catch (error) {
      console.error('Error getting product insights:', error);
      // Return default insights
      return this.getDefaultInsights(product, allProducts);
    }
  }

  /**
   * Find alternative products from other providers
   */
  private findAlternatives(
    product: ViewOnlyProduct,
    allProducts: ViewOnlyProduct[]
  ): Array<{ provider: string; title: string; price: number; url: string; savings: number }> {
    const alternatives: Array<{ provider: string; title: string; price: number; url: string; savings: number }> = [];
    
    // Find products with similar title/category from different providers
    const similarProducts = allProducts.filter(p => 
      p.id !== product.id &&
      p.provider !== product.provider &&
      (p.category === product.category || 
       p.title.toLowerCase().includes(product.title.toLowerCase().split(' ')[0]) ||
       product.title.toLowerCase().includes(p.title.toLowerCase().split(' ')[0]))
    );
    
    // Sort by price and take top 5
    similarProducts
      .sort((a, b) => a.price - b.price)
      .slice(0, 5)
      .forEach(p => {
        const savings = product.price - p.price;
        alternatives.push({
          provider: p.provider,
          title: p.title,
          price: p.price,
          url: p.externalUrl,
          savings: savings > 0 ? savings : 0,
        });
      });
    
    return alternatives;
  }

  /**
   * Analyze price compared to market
   */
  private analyzePrice(
    product: ViewOnlyProduct,
    allProducts: ViewOnlyProduct[]
  ): ProductInsight['priceAnalysis'] {
    // Calculate market average for similar products
    const similarProducts = allProducts.filter(p => 
      p.id !== product.id &&
      p.category === product.category
    );
    
    const marketAverage = similarProducts.length > 0
      ? similarProducts.reduce((sum, p) => sum + p.price, 0) / similarProducts.length
      : product.price;
    
    const priceDifference = product.price - marketAverage;
    const priceDifferencePercent = marketAverage > 0
      ? (priceDifference / marketAverage) * 100
      : 0;
    
    // Determine if price is suspiciously low
    const isWary = priceDifferencePercent < -30; // More than 30% below market average
    
    // Determine recommendation
    let recommendation: 'good_deal' | 'fair' | 'overpriced' | 'suspicious';
    if (isWary) {
      recommendation = 'suspicious';
    } else if (priceDifferencePercent < -10) {
      recommendation = 'good_deal';
    } else if (priceDifferencePercent > 20) {
      recommendation = 'overpriced';
    } else {
      recommendation = 'fair';
    }
    
    return {
      isWary,
      marketAverage,
      priceDifference,
      priceDifferencePercent,
      recommendation,
      reasoning: this.getPriceReasoning(recommendation, priceDifferencePercent, isWary),
    };
  }

  /**
   * Get price reasoning text
   */
  private getPriceReasoning(
    recommendation: string,
    priceDifferencePercent: number,
    isWary: boolean
  ): string {
    if (isWary) {
      return `Price is ${Math.abs(priceDifferencePercent).toFixed(1)}% below market average. This may indicate a scam, counterfeit, or damaged item. Exercise caution.`;
    } else if (recommendation === 'good_deal') {
      return `Price is ${Math.abs(priceDifferencePercent).toFixed(1)}% below market average. This appears to be a good deal.`;
    } else if (recommendation === 'overpriced') {
      return `Price is ${priceDifferencePercent.toFixed(1)}% above market average. Consider alternatives.`;
    } else {
      return `Price is fair and aligns with market average.`;
    }
  }

  /**
   * Analyze seller trustworthiness
   */
  private analyzeSeller(product: ViewOnlyProduct): ProductInsight['sellerAnalysis'] {
    const seller = product.seller;
    
    if (!seller) {
      return {
        sellerRating: 0,
        verified: false,
        trustScore: 5,
        reasoning: 'No seller information available.',
      };
    }
    
    // Calculate trust score (0-10)
    let trustScore = 5; // Base score
    
    if (seller.verified) trustScore += 2;
    if (seller.rating >= 4.5) trustScore += 2;
    else if (seller.rating >= 4.0) trustScore += 1;
    else if (seller.rating < 3.0) trustScore -= 2;
    
    trustScore = Math.max(0, Math.min(10, trustScore));
    
    let reasoning = '';
    if (trustScore >= 8) {
      reasoning = 'Seller has excellent ratings and is verified. High trust score.';
    } else if (trustScore >= 6) {
      reasoning = 'Seller has good ratings. Generally trustworthy.';
    } else if (trustScore >= 4) {
      reasoning = 'Seller has average ratings. Proceed with caution.';
    } else {
      reasoning = 'Seller has low ratings. Exercise caution.';
    }
    
    return {
      sellerRating: seller.rating,
      verified: seller.verified,
      location: seller.location,
      trustScore,
      reasoning,
    };
  }

  /**
   * Get AI-powered insights using Claude
   */
  private async getAIInsights(
    product: ViewOnlyProduct,
    alternatives: ProductInsight['alternatives'],
    priceAnalysis: ProductInsight['priceAnalysis'],
    sellerAnalysis: ProductInsight['sellerAnalysis']
  ): Promise<{
    commonComplaints?: string[];
    commonPraises?: string[];
    recommendation: ProductInsight['aiRecommendation'];
  }> {
    try {
      const claudeService = ContextAwareClaudeService.getInstance();
      
      const prompt = `Analyze this product and provide sales guidance:

Product: ${product.title}
Price: ${product.currency} ${product.price}
Provider: ${product.provider}
Rating: ${product.rating || 'N/A'}/5 (${product.reviews || 0} reviews)
Category: ${product.category}

Price Analysis:
- Market Average: ${product.currency} ${priceAnalysis.marketAverage.toFixed(2)}
- Price Difference: ${priceAnalysis.priceDifferencePercent.toFixed(1)}%
- Recommendation: ${priceAnalysis.recommendation}
- Is Wary: ${priceAnalysis.isWary ? 'Yes (suspiciously low)' : 'No'}

Seller Analysis:
- Rating: ${sellerAnalysis.sellerRating}/5
- Verified: ${sellerAnalysis.verified ? 'Yes' : 'No'}
- Trust Score: ${sellerAnalysis.trustScore}/10

Alternatives Found: ${alternatives.length}

Provide:
1. Common complaints (if any, based on typical issues for this category)
2. Common praises (if any, based on typical benefits for this category)
3. Should buy recommendation (true/false)
4. Confidence level (0-100)
5. Reasoning (2-3 sentences)
6. Tips (3-5 actionable tips)

Respond in JSON format:
{
  "commonComplaints": ["..."],
  "commonPraises": ["..."],
  "shouldBuy": true/false,
  "confidence": 85,
  "reasoning": "...",
  "tips": ["...", "...", "..."]
}`;

      const response = await claudeService.generateResponse(prompt, 'research');
      
      // Parse JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          commonComplaints: parsed.commonComplaints || [],
          commonPraises: parsed.commonPraises || [],
          recommendation: {
            shouldBuy: parsed.shouldBuy !== false,
            confidence: parsed.confidence || 70,
            reasoning: parsed.reasoning || 'Analysis complete.',
            tips: parsed.tips || [],
          },
        };
      }
    } catch (error) {
      console.error('Error getting AI insights:', error);
    }
    
    // Fallback
    return {
      recommendation: {
        shouldBuy: priceAnalysis.recommendation !== 'suspicious' && sellerAnalysis.trustScore >= 5,
        confidence: 60,
        reasoning: 'Based on price and seller analysis.',
        tips: [
          'Compare with alternatives',
          'Check seller reviews',
          'Verify product authenticity',
        ],
      },
    };
  }

  /**
   * Get default insights (fallback)
   */
  private getDefaultInsights(
    product: ViewOnlyProduct,
    allProducts: ViewOnlyProduct[]
  ): ProductInsight {
    const alternatives = this.findAlternatives(product, allProducts);
    const priceAnalysis = this.analyzePrice(product, allProducts);
    const sellerAnalysis = this.analyzeSeller(product);
    
    return {
      alternatives,
      reviewOverview: {
        averageRating: product.rating || 0,
        totalReviews: product.reviews || 0,
        positivePercentage: product.rating && product.rating >= 4 ? 85 : 65,
      },
      priceAnalysis,
      sellerAnalysis,
      aiRecommendation: {
        shouldBuy: priceAnalysis.recommendation !== 'suspicious' && sellerAnalysis.trustScore >= 5,
        confidence: 60,
        reasoning: 'Based on price and seller analysis.',
        tips: [
          'Compare with alternatives',
          'Check seller reviews',
          'Verify product authenticity',
        ],
      },
    };
  }
}

