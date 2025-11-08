/**
 * CardAirlinePointsService - Track card purchases and accumulate airline points
 * When users make purchases with cards in wallet, points accumulate to connected airlines
 */

import LoyaltyPointsService from './LoyaltyPointsService';

export interface CardProvider {
  id: string;
  name: string;
  pointsRate: number; // Points per dollar
  airlinePartners?: string[]; // Preferred airline partners
}

export interface CardPurchase {
  userId: string;
  cardProvider: string;
  amount: number;
  currency: string;
  merchant: string;
  merchantCategory?: string;
  airlineProvider?: string; // Optional: specific airline to credit
  timestamp: Date;
  pointsEarned: number;
}

export default class CardAirlinePointsService {
  private static instance: CardAirlinePointsService;
  private purchases: Map<string, CardPurchase[]> = new Map();
  
  // Card provider configurations
  private cardProviders: Map<string, CardProvider> = new Map([
    ['chase', { id: 'chase', name: 'Chase', pointsRate: 1.5, airlinePartners: ['united-airlines', 'southwest'] }],
    ['amex', { id: 'amex', name: 'American Express', pointsRate: 2.0, airlinePartners: ['delta', 'british-airways'] }],
    ['capital-one', { id: 'capital-one', name: 'Capital One', pointsRate: 1.25, airlinePartners: ['united-airlines', 'emirates'] }],
    ['citi', { id: 'citi', name: 'Citi', pointsRate: 1.0, airlinePartners: ['american-airlines'] }],
    ['bank-of-america', { id: 'bank-of-america', name: 'Bank of America', pointsRate: 1.0 }],
    ['wells-fargo', { id: 'wells-fargo', name: 'Wells Fargo', pointsRate: 1.0 }],
  ]);
  
  private constructor() {}
  
  public static getInstance(): CardAirlinePointsService {
    if (!CardAirlinePointsService.instance) {
      CardAirlinePointsService.instance = new CardAirlinePointsService();
    }
    return CardAirlinePointsService.instance;
  }

  /**
   * Track card purchase and accumulate airline points
   */
  async trackCardPurchase(
    userId: string,
    cardProvider: string,
    amount: number,
    merchant: string,
    merchantCategory?: string,
    airlineProvider?: string
  ): Promise<{ success: boolean; pointsEarned: number; airlineCredited?: string }> {
    try {
      const card = this.cardProviders.get(cardProvider.toLowerCase());
      if (!card) {
        return { success: false, pointsEarned: 0 };
      }
      
      // Calculate points earned
      const pointsEarned = this.calculatePoints(card, amount, merchantCategory);
      
      // Determine which airline to credit
      const airlineToCredit = airlineProvider || this.determineAirline(userId, card);
      
      // Credit points to airline
      if (airlineToCredit) {
        const loyaltyService = LoyaltyPointsService.getInstance();
        await loyaltyService.trackLoyaltyPoints(
          userId,
          airlineToCredit,
          pointsEarned,
          'miles',
          'oauth' // If connected via OAuth
        );
      }
      
      // Record purchase
      const purchase: CardPurchase = {
        userId,
        cardProvider: card.id,
        amount,
        currency: 'USD', // Default, can be enhanced
        merchant,
        merchantCategory,
        airlineProvider: airlineToCredit,
        timestamp: new Date(),
        pointsEarned,
      };
      
      const userPurchases = this.purchases.get(userId) || [];
      userPurchases.push(purchase);
      this.purchases.set(userId, userPurchases);
      
      return {
        success: true,
        pointsEarned,
        airlineCredited: airlineToCredit,
      };
    } catch (error) {
      console.error('Error tracking card purchase:', error);
      return { success: false, pointsEarned: 0 };
    }
  }

  /**
   * Calculate points based on card provider and purchase
   */
  private calculatePoints(card: CardProvider, amount: number, merchantCategory?: string): number {
    let baseRate = card.pointsRate;
    
    // Bonus multipliers for specific categories
    if (merchantCategory === 'travel' || merchantCategory === 'airline') {
      baseRate *= 2; // Double points for travel purchases
    } else if (merchantCategory === 'dining') {
      baseRate *= 1.5; // 1.5x for dining
    }
    
    return Math.floor(amount * baseRate);
  }

  /**
   * Determine which airline to credit based on user's connected airlines and card partners
   */
  private determineAirline(userId: string, card: CardProvider): string | undefined {
    // Check user's connected airlines (from OAuth)
    // For now, use card's preferred partners
    if (card.airlinePartners && card.airlinePartners.length > 0) {
      // In production, check which airlines user has connected
      // For now, return first partner
      return card.airlinePartners[0];
    }
    
    return undefined;
  }

  /**
   * Get user's card purchase history
   */
  getUserPurchases(userId: string): CardPurchase[] {
    return this.purchases.get(userId) || [];
  }

  /**
   * Get total points earned from card purchases
   */
  getTotalPointsEarned(userId: string, airlineProvider?: string): number {
    const purchases = this.getUserPurchases(userId);
    const relevantPurchases = airlineProvider
      ? purchases.filter(p => p.airlineProvider === airlineProvider)
      : purchases;
    
    return relevantPurchases.reduce((total, purchase) => total + purchase.pointsEarned, 0);
  }

  /**
   * Register card provider
   */
  registerCardProvider(provider: CardProvider): void {
    this.cardProviders.set(provider.id.toLowerCase(), provider);
  }

  /**
   * Get card provider info
   */
  getCardProvider(cardProviderId: string): CardProvider | undefined {
    return this.cardProviders.get(cardProviderId.toLowerCase());
  }
}

