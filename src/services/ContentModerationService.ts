export interface ModerationResult {
  isApproved: boolean;
  confidence: number;
  reasons: string[];
  suggestions?: string[];
  requiresReview: boolean;
}

export interface ContentFilter {
  type: 'text' | 'image' | 'video';
  content: string;
  userId: string;
  userAge?: number;
}

export interface ModerationSettings {
  enableAI: boolean;
  enableKeywordFilter: boolean;
  enableImageModeration: boolean;
  strictMode: boolean;
  parentalControls: boolean;
}

class ContentModerationService {
  private static instance: ContentModerationService;
  private readonly BANNED_KEYWORDS = [
    // Financial advice keywords
    'investment advice', 'financial advice', 'trading signals', 'pump and dump',
    'guaranteed returns', 'risk-free investment', 'get rich quick',
    
    // Inappropriate content
    'explicit', 'adult content', 'nsfw', 'inappropriate',
    
    // Scam-related
    'scam', 'fraud', 'ponzi', 'pyramid scheme', 'fake',
    
    // Age-inappropriate
    'gambling', 'casino', 'betting', 'alcohol', 'drugs',
  ];

  private readonly EDUCATIONAL_KEYWORDS = [
    'learn', 'tutorial', 'education', 'how to', 'guide', 'explain',
    'blockchain', 'cryptocurrency', 'decentralized', 'technology',
    'programming', 'development', 'coding', 'web3', 'defi',
  ];

  private readonly PARENTAL_CONTROL_KEYWORDS = [
    'parent', 'guardian', 'family', 'safe', 'protected',
    'supervised', 'monitored', 'age-appropriate',
  ];

  private constructor() {}

  public static getInstance(): ContentModerationService {
    if (!ContentModerationService.instance) {
      ContentModerationService.instance = new ContentModerationService();
    }
    return ContentModerationService.instance;
  }

  /**
   * Moderate content based on age and content type
   */
  public async moderateContent(
    filter: ContentFilter,
    settings: ModerationSettings
  ): Promise<ModerationResult> {
    const results: ModerationResult[] = [];

    // Text moderation
    if (filter.type === 'text') {
      results.push(await this.moderateText(filter.content, settings));
    }

    // Image moderation (placeholder for future implementation)
    if (filter.type === 'image' && settings.enableImageModeration) {
      results.push(await this.moderateImage(filter.content, settings));
    }

    // Age-specific moderation
    if (filter.userAge && filter.userAge < 18) {
      results.push(await this.moderateForMinors(filter.content, settings));
    }

    // Combine results
    return this.combineResults(results);
  }

  /**
   * Moderate text content
   */
  private async moderateText(content: string, settings: ModerationSettings): Promise<ModerationResult> {
    const lowerContent = content.toLowerCase();
    const reasons: string[] = [];
    let confidence = 1.0;

    // Check for banned keywords
    if (settings.enableKeywordFilter) {
      for (const keyword of this.BANNED_KEYWORDS) {
        if (lowerContent.includes(keyword.toLowerCase())) {
          reasons.push(`Contains banned keyword: ${keyword}`);
          confidence -= 0.3;
        }
      }
    }

    // Check for educational content (positive)
    let educationalScore = 0;
    for (const keyword of this.EDUCATIONAL_KEYWORDS) {
      if (lowerContent.includes(keyword.toLowerCase())) {
        educationalScore += 0.1;
      }
    }

    if (educationalScore > 0.3) {
      confidence += 0.2;
      reasons.push('Educational content detected');
    }

    // Check for excessive caps (spam indicator)
    const capsRatio = (content.match(/[A-Z]/g) || []).length / content.length;
    if (capsRatio > 0.7 && content.length > 10) {
      reasons.push('Excessive capitalization detected');
      confidence -= 0.2;
    }

    // Check for repeated characters (spam indicator)
    const repeatedChars = content.match(/(.)\1{4,}/g);
    if (repeatedChars) {
      reasons.push('Repeated characters detected');
      confidence -= 0.3;
    }

    // Check for links (potential spam)
    const linkRegex = /https?:\/\/[^\s]+/g;
    const links = content.match(linkRegex);
    if (links && links.length > 2) {
      reasons.push('Multiple links detected');
      confidence -= 0.2;
    }

    const isApproved = confidence > 0.5 && reasons.length === 0;
    const requiresReview = confidence > 0.3 && confidence <= 0.7;

    return {
      isApproved,
      confidence: Math.max(0, Math.min(1, confidence)),
      reasons,
      requiresReview,
      suggestions: this.generateSuggestions(content, reasons)
    };
  }

  /**
   * Moderate content specifically for minors
   */
  private async moderateForMinors(content: string, settings: ModerationSettings): Promise<ModerationResult> {
    const lowerContent = content.toLowerCase();
    const reasons: string[] = [];
    let confidence = 1.0;

    // Stricter filtering for minors
    if (settings.strictMode) {
      // Check for financial advice
      const financialKeywords = [
        'invest', 'trading', 'profit', 'earn money', 'make money',
        'financial', 'investment', 'portfolio', 'yield', 'returns'
      ];

      for (const keyword of financialKeywords) {
        if (lowerContent.includes(keyword.toLowerCase())) {
          reasons.push(`Financial content not suitable for minors: ${keyword}`);
          confidence -= 0.4;
        }
      }

      // Check for complex financial terms
      const complexTerms = [
        'derivatives', 'options', 'futures', 'margin', 'leverage',
        'short selling', 'hedge fund', 'mutual fund', 'etf'
      ];

      for (const term of complexTerms) {
        if (lowerContent.includes(term.toLowerCase())) {
          reasons.push(`Complex financial term: ${term}`);
          confidence -= 0.3;
        }
      }
    }

    // Check for parental control keywords (positive)
    if (settings.parentalControls) {
      for (const keyword of this.PARENTAL_CONTROL_KEYWORDS) {
        if (lowerContent.includes(keyword.toLowerCase())) {
          confidence += 0.1;
        }
      }
    }

    const isApproved = confidence > 0.6;
    const requiresReview = confidence > 0.4 && confidence <= 0.6;

    return {
      isApproved,
      confidence: Math.max(0, Math.min(1, confidence)),
      reasons,
      requiresReview
    };
  }

  /**
   * Moderate image content (placeholder)
   */
  private async moderateImage(imageUrl: string, settings: ModerationSettings): Promise<ModerationResult> {
    // In a real implementation, this would use AI image moderation
    // For now, return a basic check
    return {
      isApproved: true,
      confidence: 0.8,
      reasons: ['Image moderation not fully implemented'],
      requiresReview: false
    };
  }

  /**
   * Combine multiple moderation results
   */
  private combineResults(results: ModerationResult[]): ModerationResult {
    if (results.length === 0) {
      return {
        isApproved: true,
        confidence: 1.0,
        reasons: [],
        requiresReview: false
      };
    }

    const combinedReasons = results.flatMap(r => r.reasons);
    const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
    const hasRejection = results.some(r => !r.isApproved);
    const hasReview = results.some(r => r.requiresReview);

    return {
      isApproved: !hasRejection && avgConfidence > 0.5,
      confidence: avgConfidence,
      reasons: combinedReasons,
      requiresReview: hasReview || (avgConfidence > 0.3 && avgConfidence <= 0.7)
    };
  }

  /**
   * Generate suggestions for improving content
   */
  private generateSuggestions(content: string, reasons: string[]): string[] {
    const suggestions: string[] = [];

    if (reasons.some(r => r.includes('banned keyword'))) {
      suggestions.push('Remove inappropriate language and try again');
    }

    if (reasons.some(r => r.includes('Excessive capitalization'))) {
      suggestions.push('Use normal capitalization for better readability');
    }

    if (reasons.some(r => r.includes('Multiple links'))) {
      suggestions.push('Limit to 1-2 relevant links per post');
    }

    if (reasons.some(r => r.includes('Financial content'))) {
      suggestions.push('Focus on educational content about blockchain technology');
    }

    if (suggestions.length === 0) {
      suggestions.push('Keep content educational and age-appropriate');
    }

    return suggestions;
  }

  /**
   * Get moderation settings for a user
   */
  public getModerationSettings(userAge?: number): ModerationSettings {
    const isMinor = userAge && userAge < 18;

    return {
      enableAI: true,
      enableKeywordFilter: true,
      enableImageModeration: true,
      strictMode: isMinor,
      parentalControls: isMinor
    };
  }

  /**
   * Get educational content recommendations
   */
  public getEducationalContent(): {
    title: string;
    description: string;
    category: 'blockchain' | 'crypto' | 'programming' | 'general';
  }[] {
    return [
      {
        title: 'Understanding Blockchain Technology',
        description: 'Learn the fundamentals of how blockchain works',
        category: 'blockchain'
      },
      {
        title: 'Cryptocurrency Basics',
        description: 'Introduction to digital currencies and their uses',
        category: 'crypto'
      },
      {
        title: 'Smart Contracts Explained',
        description: 'How smart contracts work on blockchain networks',
        category: 'blockchain'
      },
      {
        title: 'Web3 Development',
        description: 'Building decentralized applications',
        category: 'programming'
      },
      {
        title: 'Digital Security',
        description: 'Keeping your digital assets safe',
        category: 'general'
      }
    ];
  }

  /**
   * Check if content is educational
   */
  public isEducationalContent(content: string): boolean {
    const lowerContent = content.toLowerCase();
    return this.EDUCATIONAL_KEYWORDS.some(keyword => 
      lowerContent.includes(keyword.toLowerCase())
    );
  }

  /**
   * Get content safety score
   */
  public getContentSafetyScore(content: string, userAge?: number): {
    score: number;
    level: 'safe' | 'caution' | 'unsafe';
    recommendations: string[];
  } {
    const settings = this.getModerationSettings(userAge);
    const result = this.moderateText(content, settings);

    let level: 'safe' | 'caution' | 'unsafe';
    if (result.confidence > 0.7) {
      level = 'safe';
    } else if (result.confidence > 0.4) {
      level = 'caution';
    } else {
      level = 'unsafe';
    }

    return {
      score: result.confidence,
      level,
      recommendations: result.suggestions || []
    };
  }
}

export default ContentModerationService;
