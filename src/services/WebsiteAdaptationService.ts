/**
 * Website Adaptation Service
 * 
 * Features:
 * - Websites adapt on both sides
 * - Wallet view adaptation
 * - Viewer side adaptation (if they choose)
 * - Customize website appearance based on user preferences
 */

export interface WebsiteAdaptation {
  id: string;
  websiteUrl: string;
  userId?: string;
  walletAddress?: string;
  adaptationType: 'wallet_view' | 'viewer_side' | 'both';
  preferences: WebsitePreferences;
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
}

export interface WebsitePreferences {
  theme?: 'light' | 'dark' | 'auto';
  fontSize?: 'small' | 'medium' | 'large';
  colorScheme?: {
    primary?: string;
    secondary?: string;
    background?: string;
    text?: string;
  };
  layout?: 'compact' | 'comfortable' | 'spacious';
  hideAds?: boolean;
  hideTracking?: boolean;
  enableAccessibility?: boolean;
  customCSS?: string;
  customJS?: string;
}

export interface AdaptationRule {
  id: string;
  websitePattern: string; // URL pattern or domain
  condition: 'always' | 'wallet_connected' | 'specific_wallet';
  walletAddress?: string;
  preferences: WebsitePreferences;
  priority: number; // Higher priority rules override lower ones
}

class WebsiteAdaptationService {
  private static instance: WebsiteAdaptationService;
  private adaptations: Map<string, WebsiteAdaptation> = new Map();
  private rules: Map<string, AdaptationRule> = new Map();
  private globalPreferences: WebsitePreferences = {};

  private constructor() {}

  public static getInstance(): WebsiteAdaptationService {
    if (!WebsiteAdaptationService.instance) {
      WebsiteAdaptationService.instance = new WebsiteAdaptationService();
    }
    return WebsiteAdaptationService.instance;
  }

  /**
   * Set global website preferences
   */
  setGlobalPreferences(preferences: WebsitePreferences): void {
    this.globalPreferences = { ...this.globalPreferences, ...preferences };
  }

  /**
   * Get global preferences
   */
  getGlobalPreferences(): WebsitePreferences {
    return { ...this.globalPreferences };
  }

  /**
   * Create website adaptation
   */
  async createAdaptation(params: {
    websiteUrl: string;
    userId?: string;
    walletAddress?: string;
    adaptationType: WebsiteAdaptation['adaptationType'];
    preferences: WebsitePreferences;
  }): Promise<{ success: boolean; adaptationId?: string; error?: string }> {
    try {
      const adaptationId = `adapt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const adaptation: WebsiteAdaptation = {
        id: adaptationId,
        websiteUrl: params.websiteUrl,
        userId: params.userId,
        walletAddress: params.walletAddress,
        adaptationType: params.adaptationType,
        preferences: params.preferences,
        isActive: true,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      };

      this.adaptations.set(adaptationId, adaptation);

      return { success: true, adaptationId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create adaptation',
      };
    }
  }

  /**
   * Get adaptation for a website
   */
  getAdaptation(
    websiteUrl: string,
    userId?: string,
    walletAddress?: string
  ): WebsitePreferences | null {
    // Check for specific adaptation
    const specificAdaptation = Array.from(this.adaptations.values()).find(
      a =>
        a.websiteUrl === websiteUrl &&
        a.isActive &&
        (a.userId === userId || a.walletAddress === walletAddress)
    );

    if (specificAdaptation) {
      return this.mergePreferences(
        this.globalPreferences,
        specificAdaptation.preferences
      );
    }

    // Check for matching rules
    const matchingRules = this.getMatchingRules(websiteUrl, walletAddress);
    if (matchingRules.length > 0) {
      // Sort by priority (highest first)
      matchingRules.sort((a, b) => b.priority - a.priority);
      const topRule = matchingRules[0];
      return this.mergePreferences(this.globalPreferences, topRule.preferences);
    }

    // Return global preferences if no specific adaptation
    return this.globalPreferences;
  }

  /**
   * Get matching rules for a website
   */
  private getMatchingRules(
    websiteUrl: string,
    walletAddress?: string
  ): AdaptationRule[] {
    const matching: AdaptationRule[] = [];

    for (const rule of this.rules.values()) {
      // Check URL pattern match
      const urlPattern = new RegExp(rule.websitePattern);
      if (!urlPattern.test(websiteUrl)) {
        continue;
      }

      // Check condition
      if (rule.condition === 'always') {
        matching.push(rule);
      } else if (rule.condition === 'wallet_connected' && walletAddress) {
        matching.push(rule);
      } else if (
        rule.condition === 'specific_wallet' &&
        rule.walletAddress === walletAddress
      ) {
        matching.push(rule);
      }
    }

    return matching;
  }

  /**
   * Create adaptation rule
   */
  async createRule(params: {
    websitePattern: string;
    condition: AdaptationRule['condition'];
    walletAddress?: string;
    preferences: WebsitePreferences;
    priority?: number;
  }): Promise<{ success: boolean; ruleId?: string; error?: string }> {
    try {
      const ruleId = `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const rule: AdaptationRule = {
        id: ruleId,
        websitePattern: params.websitePattern,
        condition: params.condition,
        walletAddress: params.walletAddress,
        preferences: params.preferences,
        priority: params.priority || 0,
      };

      this.rules.set(ruleId, rule);

      return { success: true, ruleId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create rule',
      };
    }
  }

  /**
   * Merge preferences (later preferences override earlier ones)
   */
  private mergePreferences(
    base: WebsitePreferences,
    override: WebsitePreferences
  ): WebsitePreferences {
    return {
      ...base,
      ...override,
      colorScheme: {
        ...base.colorScheme,
        ...override.colorScheme,
      },
    };
  }

  /**
   * Generate CSS for website adaptation
   */
  generateAdaptationCSS(preferences: WebsitePreferences): string {
    let css = '';

    if (preferences.theme) {
      if (preferences.theme === 'dark') {
        css += `
          body {
            background-color: ${preferences.colorScheme?.background || '#1a1a1a'};
            color: ${preferences.colorScheme?.text || '#ffffff'};
          }
        `;
      } else if (preferences.theme === 'light') {
        css += `
          body {
            background-color: ${preferences.colorScheme?.background || '#ffffff'};
            color: ${preferences.colorScheme?.text || '#000000'};
          }
        `;
      }
    }

    if (preferences.fontSize) {
      const fontSizeMap = {
        small: '12px',
        medium: '16px',
        large: '20px',
      };
      css += `
        body {
          font-size: ${fontSizeMap[preferences.fontSize]};
        }
      `;
    }

    if (preferences.layout) {
      const paddingMap = {
        compact: '8px',
        comfortable: '16px',
        spacious: '24px',
      };
      css += `
        body {
          padding: ${paddingMap[preferences.layout]};
        }
      `;
    }

    if (preferences.hideAds) {
      css += `
        [class*="ad"], [id*="ad"], .advertisement, .ads {
          display: none !important;
        }
      `;
    }

    if (preferences.customCSS) {
      css += preferences.customCSS;
    }

    return css;
  }

  /**
   * Get adaptation by ID
   */
  getAdaptationById(adaptationId: string): WebsiteAdaptation | undefined {
    return this.adaptations.get(adaptationId);
  }

  /**
   * Get adaptations for a user
   */
  getUserAdaptations(userId: string): WebsiteAdaptation[] {
    return Array.from(this.adaptations.values()).filter(a => a.userId === userId);
  }

  /**
   * Get adaptations for a wallet
   */
  getWalletAdaptations(walletAddress: string): WebsiteAdaptation[] {
    return Array.from(this.adaptations.values()).filter(
      a => a.walletAddress === walletAddress
    );
  }

  /**
   * Update adaptation
   */
  async updateAdaptation(
    adaptationId: string,
    preferences: Partial<WebsitePreferences>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const adaptation = this.adaptations.get(adaptationId);
      if (!adaptation) {
        return { success: false, error: 'Adaptation not found' };
      }

      adaptation.preferences = { ...adaptation.preferences, ...preferences };
      adaptation.lastUpdated = new Date().toISOString();
      this.adaptations.set(adaptationId, adaptation);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update adaptation',
      };
    }
  }

  /**
   * Enable/disable adaptation
   */
  setAdaptationActive(adaptationId: string, isActive: boolean): void {
    const adaptation = this.adaptations.get(adaptationId);
    if (adaptation) {
      adaptation.isActive = isActive;
      adaptation.lastUpdated = new Date().toISOString();
      this.adaptations.set(adaptationId, adaptation);
    }
  }
}

export default WebsiteAdaptationService.getInstance();

