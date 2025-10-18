import Anthropic from '@anthropic-ai/sdk';

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  sellerId: string;
  sellerName: string;
  imageUrl?: string;
  isAvailable: boolean;
  rating?: number;
  reviewCount?: number;
}

export interface ClaudePurchaseRequest {
  userId: string;
  itemId: string;
  quantity: number;
  paymentMethod: 'wallet' | 'donation';
  notes?: string;
}

export interface ClaudePurchaseResult {
  success: boolean;
  transactionId?: string;
  error?: string;
  item?: MarketplaceItem;
}

class ClaudeMarketplaceService {
  private static instance: ClaudeMarketplaceService;
  private anthropic: Anthropic;

  private constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  public static getInstance(): ClaudeMarketplaceService {
    if (!ClaudeMarketplaceService.instance) {
      ClaudeMarketplaceService.instance = new ClaudeMarketplaceService();
    }
    return ClaudeMarketplaceService.instance;
  }

  /**
   * Claude scans the marketplace for items
   */
  public async scanMarketplace(query: string, userId: string): Promise<MarketplaceItem[]> {
    try {
      const prompt = `Scan the COHW marketplace for items matching: "${query}". 
      Return a JSON array of items with id, name, description, price, currency, category, sellerId, sellerName, imageUrl, isAvailable, rating, reviewCount.`;

      const response = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      // Parse Claude's response and convert to marketplace items
      const content = response.content[0];
      if (content.type === 'text') {
        const items = JSON.parse(content.text);
        return items.map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price: item.price,
          currency: item.currency,
          category: item.category,
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          imageUrl: item.imageUrl,
          isAvailable: item.isAvailable,
          rating: item.rating,
          reviewCount: item.reviewCount
        }));
      }

      return [];
    } catch (error) {
      console.error('Error scanning marketplace with Claude:', error);
      return [];
    }
  }

  /**
   * Claude makes a purchase on behalf of the user
   */
  public async makePurchase(request: ClaudePurchaseRequest): Promise<ClaudePurchaseResult> {
    try {
      // First, get item details
      const item = await this.getItemById(request.itemId);
      if (!item) {
        return {
          success: false,
          error: 'Item not found'
        };
      }

      if (!item.isAvailable) {
        return {
          success: false,
          error: 'Item is not available'
        };
      }

      // Claude analyzes the purchase
      const analysisPrompt = `Analyze this purchase request:
      - User: ${request.userId}
      - Item: ${item.name} (${item.price} ${item.currency})
      - Quantity: ${request.quantity}
      - Payment Method: ${request.paymentMethod}
      - Notes: ${request.notes || 'None'}
      
      Should this purchase be approved? Consider:
      1. Item availability and legitimacy
      2. Price reasonableness
      3. Seller reputation
      4. User's purchase history
      
      Respond with JSON: {"approved": true/false, "reason": "explanation", "suggestions": []}`;

      const analysis = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: analysisPrompt
        }]
      });

      const analysisContent = analysis.content[0];
      if (analysisContent.type === 'text') {
        const analysisResult = JSON.parse(analysisContent.text);
        
        if (!analysisResult.approved) {
          return {
            success: false,
            error: analysisResult.reason
          };
        }
      }

      // Process the purchase
      const transactionId = await this.processPurchase({
        userId: request.userId,
        itemId: request.itemId,
        quantity: request.quantity,
        totalAmount: item.price * request.quantity,
        currency: item.currency,
        paymentMethod: request.paymentMethod
      });

      return {
        success: true,
        transactionId,
        item
      };
    } catch (error) {
      console.error('Error making purchase with Claude:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Purchase failed'
      };
    }
  }

  /**
   * Claude provides shopping recommendations
   */
  public async getRecommendations(userId: string, preferences?: string): Promise<MarketplaceItem[]> {
    try {
      const prompt = `Based on user ${userId}'s preferences: "${preferences || 'general shopping'}", 
      recommend marketplace items. Consider:
      - User's purchase history
      - Popular items
      - Price range
      - Categories of interest
      
      Return a JSON array of recommended items.`;

      const response = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1500,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        const items = JSON.parse(content.text);
        return items.map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price: item.price,
          currency: item.currency,
          category: item.category,
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          imageUrl: item.imageUrl,
          isAvailable: item.isAvailable,
          rating: item.rating,
          reviewCount: item.reviewCount
        }));
      }

      return [];
    } catch (error) {
      console.error('Error getting recommendations with Claude:', error);
      return [];
    }
  }

  /**
   * Claude compares items
   */
  public async compareItems(itemIds: string[]): Promise<{
    comparison: any[];
    recommendation: string;
    reasoning: string;
  }> {
    try {
      const items = await Promise.all(itemIds.map(id => this.getItemById(id)));
      const availableItems = items.filter(item => item !== null);

      const prompt = `Compare these marketplace items:
      ${availableItems.map(item => 
        `- ${item!.name}: ${item!.price} ${item!.currency} (${item!.description})`
      ).join('\n')}
      
      Provide a detailed comparison including:
      1. Price analysis
      2. Value for money
      3. Quality indicators
      4. Best overall choice
      
      Return JSON: {"comparison": [...], "recommendation": "item_id", "reasoning": "explanation"}`;

      const response = await this.anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        return JSON.parse(content.text);
      }

      return {
        comparison: [],
        recommendation: '',
        reasoning: 'Unable to compare items'
      };
    } catch (error) {
      console.error('Error comparing items with Claude:', error);
      return {
        comparison: [],
        recommendation: '',
        reasoning: 'Comparison failed'
      };
    }
  }

  /**
   * Get item by ID (placeholder - would integrate with your marketplace)
   */
  private async getItemById(itemId: string): Promise<MarketplaceItem | null> {
    try {
      // This would integrate with your marketplace API
      // For now, returning mock data
      return {
        id: itemId,
        name: 'Sample Item',
        description: 'A sample marketplace item',
        price: 10.00,
        currency: 'ADA',
        category: 'Digital',
        sellerId: 'seller123',
        sellerName: 'Sample Seller',
        isAvailable: true,
        rating: 4.5,
        reviewCount: 10
      };
    } catch (error) {
      console.error('Error getting item by ID:', error);
      return null;
    }
  }

  /**
   * Process purchase (placeholder - would integrate with payment system)
   */
  private async processPurchase(params: {
    userId: string;
    itemId: string;
    quantity: number;
    totalAmount: number;
    currency: string;
    paymentMethod: string;
  }): Promise<string> {
    try {
      // This would integrate with your payment processing system
      const transactionId = `claude_purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Process payment based on method
      if (params.paymentMethod === 'wallet') {
        // Process wallet payment
      } else if (params.paymentMethod === 'donation') {
        // Process donation-based payment
      }

      return transactionId;
    } catch (error) {
      console.error('Error processing purchase:', error);
      throw error;
    }
  }
}

export default ClaudeMarketplaceService;
