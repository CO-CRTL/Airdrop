/**
 * WeightedFeedAlgorithm - Optimizes feed based on API rate limits and user preferences
 * Implements Option 2: Weighted Algorithm for maximum efficiency
 */

export interface ProviderWeight {
  id: string;
  name: string;
  baseWeight: number;
  dailyLimit: number;
  hourlyLimit: number;
  category: string;
  priority: number;
}

export interface FeedConfiguration {
  totalProducts: number;
  categoryWeights: { [category: string]: number };
  timeBasedWeights: { [hour: number]: { [category: string]: number } };
  userPreferences: { [category: string]: number };
}

export interface FeedResult {
  products: Array<{
    provider: string;
    count: number;
    category: string;
    weight: number;
  }>;
  totalProducts: number;
  estimatedApiCalls: number;
  efficiency: number;
}

class WeightedFeedAlgorithm {
  private static instance: WeightedFeedAlgorithm;
  
  // Provider weights based on daily limits and optimization
  private readonly providerWeights: ProviderWeight[] = [
    // High-volume APIs (per-second)
    { id: 'steam', name: 'Steam', baseWeight: 0.15, dailyLimit: 57600, hourlyLimit: 2400, category: 'gaming', priority: 1 },
    { id: 'shopify', name: 'Shopify', baseWeight: 0.12, dailyLimit: 17280, hourlyLimit: 720, category: 'general', priority: 1 },
    { id: 'amazon', name: 'Amazon', baseWeight: 0.10, dailyLimit: 8640, hourlyLimit: 360, category: 'general', priority: 1 },
    
    // High-volume APIs (daily)
    { id: 'etsy', name: 'Etsy', baseWeight: 0.08, dailyLimit: 10000, hourlyLimit: 417, category: 'handmade', priority: 2 },
    { id: 'ebay', name: 'eBay', baseWeight: 0.08, dailyLimit: 5000, hourlyLimit: 208, category: 'used', priority: 2 },
    { id: 'walmart', name: 'Walmart', baseWeight: 0.08, dailyLimit: 5000, hourlyLimit: 208, category: 'general', priority: 2 },
    
    // Category specialists
    { id: 'bestbuy', name: 'Best Buy', baseWeight: 0.06, dailyLimit: 1000, hourlyLimit: 42, category: 'electronics', priority: 3 },
    { id: 'homedepot', name: 'Home Depot', baseWeight: 0.06, dailyLimit: 1000, hourlyLimit: 42, category: 'tools', priority: 3 },
    { id: 'lowes', name: 'Lowe\'s', baseWeight: 0.06, dailyLimit: 1000, hourlyLimit: 42, category: 'tools', priority: 3 },
    { id: 'newegg', name: 'Newegg', baseWeight: 0.05, dailyLimit: 1000, hourlyLimit: 42, category: 'computers', priority: 3 },
    { id: 'overstock', name: 'Overstock', baseWeight: 0.05, dailyLimit: 1000, hourlyLimit: 42, category: 'furniture', priority: 3 },
    { id: 'wayfair', name: 'Wayfair', baseWeight: 0.05, dailyLimit: 1000, hourlyLimit: 42, category: 'furniture', priority: 3 },
    
    // Gaming & Entertainment
    { id: 'gamestop', name: 'GameStop', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'gaming', priority: 4 },
    { id: 'epicgames', name: 'Epic Games', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'gaming', priority: 4 },
    { id: 'gog', name: 'GOG', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'gaming', priority: 4 },
    { id: 'humblebundle', name: 'Humble Bundle', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'gaming', priority: 4 },
    
    // Fashion & Beauty
    { id: 'nordstrom', name: 'Nordstrom', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'fashion', priority: 4 },
    { id: 'macys', name: 'Macy\'s', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'fashion', priority: 4 },
    { id: 'sephora', name: 'Sephora', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'beauty', priority: 4 },
    { id: 'ulta', name: 'Ulta Beauty', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'beauty', priority: 4 },
    
    // Sports & Outdoor
    { id: 'dickssportinggoods', name: 'Dick\'s Sporting Goods', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'sports', priority: 4 },
    { id: 'rei', name: 'REI', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'outdoor', priority: 4 },
    { id: 'academy', name: 'Academy Sports', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'sports', priority: 4 },
    
    // Pet & Baby
    { id: 'petco', name: 'Petco', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'pets', priority: 5 },
    { id: 'petsmart', name: 'PetSmart', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'pets', priority: 5 },
    { id: 'buybuybaby', name: 'Buy Buy Baby', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'baby', priority: 5 },
    
    // Office & Auto
    { id: 'officedepot', name: 'Office Depot', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'office', priority: 5 },
    { id: 'staples', name: 'Staples', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'office', priority: 5 },
    { id: 'autozone', name: 'AutoZone', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'auto', priority: 5 },
    { id: 'oreilly', name: 'O\'Reilly Auto', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'auto', priority: 5 },
    { id: 'harborfreight', name: 'Harbor Freight', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'tools', priority: 5 },
    
    // General
    { id: 'target', name: 'Target', baseWeight: 0.04, dailyLimit: 1000, hourlyLimit: 42, category: 'general', priority: 3 },
    { id: 'microcenter', name: 'Micro Center', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'computers', priority: 4 },
    { id: 'bedbathbeyond', name: 'Bed Bath & Beyond', baseWeight: 0.03, dailyLimit: 1000, hourlyLimit: 42, category: 'home', priority: 5 }
  ];

  // Category weights for different times of day
  private readonly timeBasedWeights = {
    0: { gaming: 0.3, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.1 }, // Midnight
    6: { office: 0.3, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.1 }, // Morning
    12: { fashion: 0.3, beauty: 0.2, general: 0.2, electronics: 0.1, home: 0.1, sports: 0.1 }, // Afternoon
    18: { gaming: 0.3, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.1 }, // Evening
    21: { gaming: 0.4, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.0 }  // Night
  };

  private constructor() {}

  public static getInstance(): WeightedFeedAlgorithm {
    if (!WeightedFeedAlgorithm.instance) {
      WeightedFeedAlgorithm.instance = new WeightedFeedAlgorithm();
    }
    return WeightedFeedAlgorithm.instance;
  }

  /**
   * Calculate optimal feed distribution
   */
  public calculateFeed(
    totalProducts: number = 20,
    searchQuery?: string,
    userPreferences?: { [category: string]: number },
    timeOfDay?: number
  ): FeedResult {
    // 1. Detect category from search query
    const detectedCategory = this.detectCategoryFromQuery(searchQuery);
    
    // 2. Get time-based weights
    const currentHour = timeOfDay || new Date().getHours();
    const timeWeights = this.getTimeBasedWeights(currentHour);
    
    // 3. Calculate adjusted weights
    const adjustedWeights = this.calculateAdjustedWeights(
      detectedCategory,
      timeWeights,
      userPreferences
    );
    
    // 4. Distribute products across providers
    const distribution = this.distributeProducts(adjustedWeights, totalProducts);
    
    // 5. Calculate efficiency metrics
    const efficiency = this.calculateEfficiency(distribution);
    
    return {
      products: distribution,
      totalProducts,
      estimatedApiCalls: this.calculateEstimatedApiCalls(distribution),
      efficiency
    };
  }

  /**
   * Detect category from search query
   */
  private detectCategoryFromQuery(query?: string): string {
    if (!query) return 'general';
    
    const queryLower = query.toLowerCase();
    
    // Gaming keywords
    if (queryLower.includes('game') || queryLower.includes('steam') || queryLower.includes('gaming')) {
      return 'gaming';
    }
    
    // Electronics keywords
    if (queryLower.includes('phone') || queryLower.includes('laptop') || queryLower.includes('computer') || 
        queryLower.includes('electronics') || queryLower.includes('tech')) {
      return 'electronics';
    }
    
    // Fashion keywords
    if (queryLower.includes('clothes') || queryLower.includes('fashion') || queryLower.includes('dress') || 
        queryLower.includes('shirt') || queryLower.includes('shoes')) {
      return 'fashion';
    }
    
    // Home keywords
    if (queryLower.includes('furniture') || queryLower.includes('home') || queryLower.includes('decor') || 
        queryLower.includes('kitchen') || queryLower.includes('bedroom')) {
      return 'home';
    }
    
    // Tools keywords
    if (queryLower.includes('tool') || queryLower.includes('hardware') || queryLower.includes('drill') || 
        queryLower.includes('screwdriver') || queryLower.includes('wrench')) {
      return 'tools';
    }
    
    // Beauty keywords
    if (queryLower.includes('makeup') || queryLower.includes('beauty') || queryLower.includes('cosmetic') || 
        queryLower.includes('skincare') || queryLower.includes('perfume')) {
      return 'beauty';
    }
    
    // Sports keywords
    if (queryLower.includes('sport') || queryLower.includes('fitness') || queryLower.includes('gym') || 
        queryLower.includes('running') || queryLower.includes('bike')) {
      return 'sports';
    }
    
    return 'general';
  }

  /**
   * Get time-based weights for current hour
   */
  private getTimeBasedWeights(hour: number): { [category: string]: number } {
    // Find closest time slot
    const timeSlots = Object.keys(this.timeBasedWeights).map(Number).sort((a, b) => a - b);
    let closestSlot = timeSlots[0];
    
    for (const slot of timeSlots) {
      if (hour >= slot) {
        closestSlot = slot;
      } else {
        break;
      }
    }
    
    return this.timeBasedWeights[closestSlot] || this.timeBasedWeights[12];
  }

  /**
   * Calculate adjusted weights based on category, time, and user preferences
   */
  private calculateAdjustedWeights(
    detectedCategory: string,
    timeWeights: { [category: string]: number },
    userPreferences?: { [category: string]: number }
  ): { [id: string]: number } {
    const adjustedWeights: { [id: string]: number } = {};
    
    this.providers.forEach(provider => {
      let weight = provider.baseWeight;
      
      // Boost weight for detected category
      if (provider.category === detectedCategory) {
        weight *= 2.0;
      }
      
      // Apply time-based weights
      const timeWeight = timeWeights[provider.category] || 0.1;
      weight *= (1 + timeWeight);
      
      // Apply user preferences
      if (userPreferences && userPreferences[provider.category]) {
        weight *= (1 + userPreferences[provider.category]);
      }
      
      // Apply priority multiplier
      const priorityMultiplier = 1.0 - (provider.priority - 1) * 0.1;
      weight *= priorityMultiplier;
      
      adjustedWeights[provider.id] = Math.max(0.01, weight); // Minimum weight
    });
    
    // Normalize weights
    const totalWeight = Object.values(adjustedWeights).reduce((sum, w) => sum + w, 0);
    Object.keys(adjustedWeights).forEach(id => {
      adjustedWeights[id] = adjustedWeights[id] / totalWeight;
    });
    
    return adjustedWeights;
  }

  /**
   * Distribute products across providers based on weights
   */
  private distributeProducts(
    weights: { [id: string]: number },
    totalProducts: number
  ): Array<{ provider: string; count: number; category: string; weight: number }> {
    const distribution: Array<{ provider: string; count: number; category: string; weight: number }> = [];
    
    // Calculate products per provider
    Object.entries(weights).forEach(([id, weight]) => {
      const provider = this.providers.find(p => p.id === id);
      if (provider) {
        const count = Math.max(0, Math.round(weight * totalProducts));
        if (count > 0) {
          distribution.push({
            provider: provider.name,
            count,
            category: provider.category,
            weight
          });
        }
      }
    });
    
    // Sort by count (descending)
    distribution.sort((a, b) => b.count - a.count);
    
    return distribution;
  }

  /**
   * Calculate efficiency metrics
   */
  private calculateEfficiency(distribution: Array<{ provider: string; count: number; category: string; weight: number }>): number {
    // Efficiency based on:
    // 1. Provider diversity (more providers = better)
    // 2. Weight distribution (balanced = better)
    // 3. Category coverage (more categories = better)
    
    const providerCount = distribution.length;
    const categoryCount = new Set(distribution.map(d => d.category)).size;
    const weightVariance = this.calculateVariance(distribution.map(d => d.weight));
    
    // Normalize metrics
    const diversityScore = Math.min(1, providerCount / 20); // Max 20 providers
    const categoryScore = Math.min(1, categoryCount / 10); // Max 10 categories
    const balanceScore = Math.max(0, 1 - weightVariance); // Lower variance = better balance
    
    return (diversityScore + categoryScore + balanceScore) / 3;
  }

  /**
   * Calculate variance of weights
   */
  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return variance;
  }

  /**
   * Calculate estimated API calls
   */
  private calculateEstimatedApiCalls(distribution: Array<{ provider: string; count: number; category: string; weight: number }>): number {
    return distribution.reduce((total, item) => {
      const provider = this.providers.find(p => p.name === item.provider);
      return total + (provider ? Math.ceil(item.count / 20) : 0); // Assuming 20 products per API call
    }, 0);
  }

  /**
   * Get provider information
   */
  public getProviderInfo(id: string): ProviderWeight | undefined {
    return this.providers.find(p => p.id === id);
  }

  /**
   * Get all providers
   */
  public getAllProviders(): ProviderWeight[] {
    return [...this.providers];
  }

  /**
   * Get category statistics
   */
  public getCategoryStats(): { [category: string]: { count: number; totalWeight: number } } {
    const stats: { [category: string]: { count: number; totalWeight: number } } = {};
    
    this.providers.forEach(provider => {
      if (!stats[provider.category]) {
        stats[provider.category] = { count: 0, totalWeight: 0 };
      }
      stats[provider.category].count++;
      stats[provider.category].totalWeight += provider.baseWeight;
    });
    
    return stats;
  }
}

export default WeightedFeedAlgorithm;
