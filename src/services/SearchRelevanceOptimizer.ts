/**
 * SearchRelevanceOptimizer - Optimizes search results for maximum relevance
 * Uses AI-powered query analysis and provider matching
 */

export interface SearchQuery {
  query: string;
  timestamp: number;
  sessionId: string;
  userLocation?: string;
  timeOfDay?: number;
}

export interface RelevanceScore {
  provider: string;
  score: number;
  reasons: string[];
  category: string;
  priority: number;
}

export interface OptimizedSearchResult {
  providers: RelevanceScore[];
  totalProviders: number;
  estimatedProducts: number;
  searchStrategy: string;
  confidence: number;
}

class SearchRelevanceOptimizer {
  private static instance: SearchRelevanceOptimizer;
  
  // Keyword to category mapping
  private readonly keywordCategories: { [keyword: string]: string[] } = {
    // Electronics & Tech
    'laptop': ['electronics', 'computers'],
    'computer': ['electronics', 'computers'],
    'phone': ['electronics', 'smartphones'],
    'smartphone': ['electronics', 'smartphones'],
    'headphones': ['electronics', 'audio'],
    'speaker': ['electronics', 'audio'],
    'camera': ['electronics', 'photography'],
    'gaming': ['gaming', 'electronics'],
    'console': ['gaming', 'electronics'],
    'xbox': ['gaming', 'electronics'],
    'playstation': ['gaming', 'electronics'],
    'nintendo': ['gaming', 'electronics'],
    'steam': ['gaming', 'software'],
    'software': ['gaming', 'software'],
    'game': ['gaming', 'entertainment'],
    
    // Fashion & Beauty
    'dress': ['fashion', 'clothing'],
    'shirt': ['fashion', 'clothing'],
    'pants': ['fashion', 'clothing'],
    'jeans': ['fashion', 'clothing'],
    'shoes': ['fashion', 'footwear'],
    'boots': ['fashion', 'footwear'],
    'sneakers': ['fashion', 'footwear'],
    'makeup': ['beauty', 'cosmetics'],
    'lipstick': ['beauty', 'cosmetics'],
    'foundation': ['beauty', 'cosmetics'],
    'perfume': ['beauty', 'fragrance'],
    'cologne': ['beauty', 'fragrance'],
    'skincare': ['beauty', 'skincare'],
    'jewelry': ['fashion', 'jewelry'],
    'watch': ['fashion', 'jewelry'],
    
    // Home & Furniture
    'furniture': ['furniture', 'home'],
    'sofa': ['furniture', 'home'],
    'chair': ['furniture', 'home'],
    'table': ['furniture', 'home'],
    'bed': ['furniture', 'home'],
    'decor': ['home', 'furniture'],
    'decoration': ['home', 'furniture'],
    'kitchen': ['home', 'kitchen'],
    'bedroom': ['home', 'furniture'],
    'living room': ['home', 'furniture'],
    'dining room': ['home', 'furniture'],
    'bathroom': ['home', 'bathroom'],
    'lighting': ['home', 'furniture'],
    'rug': ['home', 'furniture'],
    'curtain': ['home', 'furniture'],
    
    // Sports & Outdoor
    'sport': ['sports', 'fitness'],
    'fitness': ['sports', 'fitness'],
    'gym': ['sports', 'fitness'],
    'running': ['sports', 'fitness'],
    'bike': ['sports', 'fitness'],
    'bicycle': ['sports', 'fitness'],
    'camping': ['outdoor', 'sports'],
    'hiking': ['outdoor', 'sports'],
    'fishing': ['outdoor', 'sports'],
    'swimming': ['sports', 'fitness'],
    'tennis': ['sports', 'fitness'],
    'golf': ['sports', 'fitness'],
    'soccer': ['sports', 'fitness'],
    'basketball': ['sports', 'fitness'],
    'football': ['sports', 'fitness'],
    
    // Tools & Hardware
    'tool': ['tools', 'hardware'],
    'drill': ['tools', 'hardware'],
    'screwdriver': ['tools', 'hardware'],
    'hammer': ['tools', 'hardware'],
    'wrench': ['tools', 'hardware'],
    'saw': ['tools', 'hardware'],
    'hardware': ['tools', 'hardware'],
    'auto': ['auto', 'tools'],
    'car': ['auto', 'tools'],
    'automotive': ['auto', 'tools'],
    'tire': ['auto', 'tools'],
    'battery': ['auto', 'tools'],
    
    // Office & Business
    'office': ['office', 'business'],
    'desk': ['office', 'furniture'],
    'chair': ['office', 'furniture'],
    'printer': ['office', 'electronics'],
    'paper': ['office', 'supplies'],
    'pen': ['office', 'supplies'],
    'notebook': ['office', 'supplies'],
    'business': ['office', 'business'],
    
    // Pets & Baby
    'pet': ['pets', 'animals'],
    'dog': ['pets', 'animals'],
    'cat': ['pets', 'animals'],
    'baby': ['baby', 'kids'],
    'toy': ['toys', 'kids'],
    'kids': ['kids', 'toys'],
    'children': ['kids', 'toys'],
    
    // Food & Grocery
    'food': ['food', 'grocery'],
    'grocery': ['food', 'grocery'],
    'organic': ['food', 'grocery'],
    'healthy': ['food', 'grocery'],
    'snack': ['food', 'grocery'],
    'drink': ['food', 'grocery'],
    'beverage': ['food', 'grocery']
  };
  
  // Provider to category mapping
  private readonly providerCategories: { [provider: string]: string[] } = {
    // High-volume general
    'amazon': ['electronics', 'books', 'general', 'home', 'fashion', 'sports'],
    'shopify': ['general', 'fashion', 'home', 'electronics', 'beauty'],
    'walmart': ['general', 'grocery', 'home', 'electronics', 'fashion'],
    'target': ['fashion', 'home', 'electronics', 'beauty', 'sports'],
    'ebay': ['used', 'collectibles', 'electronics', 'fashion', 'sports'],
    'etsy': ['handmade', 'vintage', 'fashion', 'jewelry', 'home'],
    
    // Electronics specialists
    'bestbuy': ['electronics', 'gaming', 'computers', 'audio'],
    'newegg': ['computers', 'electronics', 'gaming'],
    'microcenter': ['computers', 'electronics'],
    'apple': ['electronics', 'computers', 'smartphones'],
    'samsung': ['electronics', 'smartphones', 'computers'],
    'sony': ['electronics', 'gaming', 'audio', 'photography'],
    'bose': ['audio', 'electronics'],
    
    // Gaming specialists
    'steam': ['gaming', 'software'],
    'gamestop': ['gaming', 'electronics'],
    'epicgames': ['gaming', 'software'],
    'gog': ['gaming', 'software'],
    'humblebundle': ['gaming', 'software'],
    'xbox': ['gaming', 'electronics'],
    'playstation': ['gaming', 'electronics'],
    'nintendo': ['gaming', 'electronics'],
    
    // Fashion specialists
    'nordstrom': ['fashion', 'beauty', 'jewelry'],
    'macys': ['fashion', 'beauty', 'home'],
    'zara': ['fashion', 'clothing'],
    'uniqlo': ['fashion', 'clothing'],
    'hollister': ['fashion', 'clothing'],
    'abercrombie': ['fashion', 'clothing'],
    'sephora': ['beauty', 'cosmetics'],
    'ulta': ['beauty', 'cosmetics'],
    
    // Home specialists
    'wayfair': ['furniture', 'home'],
    'overstock': ['furniture', 'home', 'jewelry'],
    'ikea': ['furniture', 'home'],
    'crateandbarrel': ['furniture', 'home'],
    'westelm': ['furniture', 'home'],
    'bedbathbeyond': ['home', 'bathroom'],
    'homedepot': ['tools', 'hardware', 'home'],
    'lowes': ['tools', 'hardware', 'home'],
    'harborfreight': ['tools', 'hardware'],
    
    // Sports specialists
    'dickssportinggoods': ['sports', 'fitness'],
    'rei': ['outdoor', 'sports'],
    'academy': ['sports', 'outdoor'],
    'nike': ['sports', 'fashion'],
    'adidas': ['sports', 'fashion'],
    'underarmour': ['sports', 'fashion'],
    'patagonia': ['outdoor', 'sports'],
    
    // Office specialists
    'officedepot': ['office', 'supplies'],
    'staples': ['office', 'supplies'],
    
    // Auto specialists
    'autozone': ['auto', 'tools'],
    'oreilly': ['auto', 'tools'],
    
    // Pet & Baby specialists
    'petco': ['pets', 'animals'],
    'petsmart': ['pets', 'animals'],
    'buybuybaby': ['baby', 'kids'],
    
    // Food specialists
    'wholefoods': ['food', 'grocery', 'organic'],
    'traderjoes': ['food', 'grocery', 'organic'],
    'sprouts': ['food', 'grocery', 'organic']
  };
  
  // Time-based category preferences
  private readonly timeBasedPreferences = {
    0: { gaming: 0.4, electronics: 0.3, general: 0.2, fashion: 0.1 }, // Midnight
    6: { office: 0.3, electronics: 0.3, general: 0.2, fashion: 0.1, home: 0.1 }, // Morning
    12: { fashion: 0.3, beauty: 0.2, general: 0.2, electronics: 0.1, home: 0.1, sports: 0.1 }, // Afternoon
    18: { gaming: 0.3, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.1 }, // Evening
    21: { gaming: 0.4, electronics: 0.2, general: 0.2, fashion: 0.1, home: 0.1, sports: 0.0 }  // Night
  };

  private constructor() {}

  public static getInstance(): SearchRelevanceOptimizer {
    if (!SearchRelevanceOptimizer.instance) {
      SearchRelevanceOptimizer.instance = new SearchRelevanceOptimizer();
    }
    return SearchRelevanceOptimizer.instance;
  }

  /**
   * Optimize search for maximum relevance
   */
  public optimizeSearch(searchQuery: SearchQuery): OptimizedSearchResult {
    // 1. Analyze query and detect categories
    const detectedCategories = this.detectCategories(searchQuery.query);
    
    // 2. Get time-based preferences
    const timePreferences = this.getTimeBasedPreferences(searchQuery.timeOfDay);
    
    // 3. Calculate provider relevance scores
    const relevanceScores = this.calculateRelevanceScores(
      detectedCategories,
      timePreferences,
      searchQuery
    );
    
    // 4. Sort by relevance and priority
    const sortedScores = this.sortByRelevance(relevanceScores);
    
    // 5. Calculate confidence and strategy
    const confidence = this.calculateConfidence(detectedCategories, sortedScores);
    const strategy = this.determineSearchStrategy(detectedCategories, sortedScores);
    
    return {
      providers: sortedScores,
      totalProviders: sortedScores.length,
      estimatedProducts: this.estimateProducts(sortedScores),
      searchStrategy: strategy,
      confidence
    };
  }

  /**
   * Detect categories from search query
   */
  private detectCategories(query: string): string[] {
    const queryLower = query.toLowerCase();
    const categories = new Set<string>();
    
    // Check for exact keyword matches
    Object.entries(this.keywordCategories).forEach(([keyword, cats]) => {
      if (queryLower.includes(keyword)) {
        cats.forEach(cat => categories.add(cat));
      }
    });
    
    // Check for partial matches
    const words = queryLower.split(' ');
    words.forEach(word => {
      Object.entries(this.keywordCategories).forEach(([keyword, cats]) => {
        if (keyword.includes(word) || word.includes(keyword)) {
          cats.forEach(cat => categories.add(cat));
        }
      });
    });
    
    // If no categories detected, use general
    if (categories.size === 0) {
      categories.add('general');
    }
    
    return Array.from(categories);
  }

  /**
   * Get time-based preferences
   */
  private getTimeBasedPreferences(timeOfDay?: number): { [category: string]: number } {
    if (!timeOfDay) {
      timeOfDay = new Date().getHours();
    }
    
    // Find closest time slot
    const timeSlots = Object.keys(this.timeBasedPreferences).map(Number).sort((a, b) => a - b);
    let closestSlot = timeSlots[0];
    
    for (const slot of timeSlots) {
      if (timeOfDay >= slot) {
        closestSlot = slot;
      } else {
        break;
      }
    }
    
    return this.timeBasedPreferences[closestSlot] || this.timeBasedPreferences[12];
  }

  /**
   * Calculate relevance scores for all providers
   */
  private calculateRelevanceScores(
    detectedCategories: string[],
    timePreferences: { [category: string]: number },
    searchQuery: SearchQuery
  ): RelevanceScore[] {
    const scores: RelevanceScore[] = [];
    
    Object.entries(this.providers).forEach(([provider, categories]) => {
      let score = 0;
      const reasons: string[] = [];
      
      // Calculate category match score
      const categoryMatches = detectedCategories.filter(cat => 
        categories.includes(cat)
      ).length;
      
      if (categoryMatches > 0) {
        score += categoryMatches / detectedCategories.length;
        reasons.push(`Matches ${categoryMatches} detected categories`);
      }
      
      // Calculate time preference score
      let timeScore = 0;
      categories.forEach(category => {
        if (timePreferences[category]) {
          timeScore += timePreferences[category];
        }
      });
      
      if (timeScore > 0) {
        score += timeScore * 0.3; // 30% weight for time preferences
        reasons.push(`Matches time-based preferences`);
      }
      
      // Apply provider-specific boosts
      if (provider === 'amazon' || provider === 'shopify') {
        score += 0.2; // Boost high-volume providers
        reasons.push('High-volume provider');
      }
      
      if (provider === 'steam' && detectedCategories.includes('gaming')) {
        score += 0.3; // Boost Steam for gaming
        reasons.push('Gaming specialist');
      }
      
      if (provider === 'bestbuy' && detectedCategories.includes('electronics')) {
        score += 0.2; // Boost Best Buy for electronics
        reasons.push('Electronics specialist');
      }
      
      if (provider === 'nordstrom' && detectedCategories.includes('fashion')) {
        score += 0.2; // Boost Nordstrom for fashion
        reasons.push('Fashion specialist');
      }
      
      // Only include providers with positive scores
      if (score > 0) {
        scores.push({
          provider,
          score,
          reasons,
          category: categories[0] || 'general',
          priority: this.getProviderPriority(provider)
        });
      }
    });
    
    return scores;
  }

  /**
   * Get provider priority
   */
  private getProviderPriority(provider: string): number {
    const priorities: { [provider: string]: number } = {
      'steam': 1, 'shopify': 1, 'amazon': 1, // High priority
      'etsy': 2, 'ebay': 2, 'walmart': 2, 'target': 2, // Medium priority
      'bestbuy': 3, 'homedepot': 3, 'lowes': 3, 'newegg': 3, // Category specialists
      'nordstrom': 4, 'macys': 4, 'sephora': 4, 'ulta': 4, // Fashion/beauty
      'dickssportinggoods': 4, 'rei': 4, 'nike': 4, 'adidas': 4, // Sports
      'officedepot': 5, 'staples': 5, 'autozone': 5, 'oreilly': 5, // Office/auto
      'petco': 5, 'petsmart': 5, 'buybuybaby': 5, // Pet/baby
      'wholefoods': 5, 'traderjoes': 5, 'sprouts': 5 // Food
    };
    
    return priorities[provider] || 6;
  }

  /**
   * Sort providers by relevance
   */
  private sortByRelevance(scores: RelevanceScore[]): RelevanceScore[] {
    return scores.sort((a, b) => {
      // First by score (descending)
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      
      // Then by priority (ascending)
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      
      // Finally by provider name
      return a.provider.localeCompare(b.provider);
    });
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(
    detectedCategories: string[],
    sortedScores: RelevanceScore[]
  ): number {
    if (sortedScores.length === 0) return 0;
    
    // Confidence based on:
    // 1. Number of detected categories
    // 2. Top provider score
    // 3. Number of relevant providers
    
    const categoryScore = Math.min(1, detectedCategories.length / 3);
    const topScore = sortedScores[0].score;
    const providerScore = Math.min(1, sortedScores.length / 10);
    
    return (categoryScore + topScore + providerScore) / 3;
  }

  /**
   * Determine search strategy
   */
  private determineSearchStrategy(
    detectedCategories: string[],
    sortedScores: RelevanceScore[]
  ): string {
    if (sortedScores.length === 0) return 'fallback';
    
    const topCategory = sortedScores[0].category;
    const topScore = sortedScores[0].score;
    
    if (topScore > 0.8) {
      return `focused-${topCategory}`;
    } else if (topScore > 0.5) {
      return `balanced-${topCategory}`;
    } else {
      return 'diverse';
    }
  }

  /**
   * Estimate number of products
   */
  private estimateProducts(sortedScores: RelevanceScore[]): number {
    // Estimate based on number of relevant providers
    // Each provider typically returns 20 products
    return Math.min(200, sortedScores.length * 20);
  }
}

export default SearchRelevanceOptimizer;
