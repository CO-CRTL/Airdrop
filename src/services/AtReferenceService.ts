import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AtReference {
  id: string;
  type: 'friend' | 'oauth' | 'coin' | 'screen';
  name: string;
  displayName: string;
  description?: string;
  icon: string;
  color: string;
  requiresCredits: boolean;
  creditsRequired: number;
}

export interface AtReferenceResult {
  success: boolean;
  reference?: AtReference;
  error?: string;
}

export interface AtReferenceContext {
  userId: string;
  currentScreen: string;
  availableReferences: AtReference[];
  recentReferences: AtReference[];
}

class AtReferenceService {
  private static instance: AtReferenceService;
  private references = new Map<string, AtReference[]>();
  
  public static getInstance(): AtReferenceService {
    if (!AtReferenceService.instance) {
      AtReferenceService.instance = new AtReferenceService();
    }
    return AtReferenceService.instance;
  }

  /**
   * Get @ references for current context
   */
  public async getAtReferences(
    userId: string,
    currentScreen: string
  ): Promise<AtReferenceContext> {
    try {
      const [friends, oauth, coins, screens] = await Promise.all([
        this.getFriendReferences(userId),
        this.getOAuthReferences(userId),
        this.getCoinReferences(),
        this.getScreenReferences(currentScreen)
      ]);

      const availableReferences = [...friends, ...oauth, ...coins, ...screens];
      const recentReferences = await this.getRecentReferences(userId);

      return {
        userId,
        currentScreen,
        availableReferences,
        recentReferences
      };
    } catch (error) {
      console.error('Error getting @ references:', error);
      return {
        userId,
        currentScreen,
        availableReferences: [],
        recentReferences: []
      };
    }
  }

  /**
   * Process @ reference in message
   */
  public async processAtReference(
    message: string,
    userId: string,
    currentScreen: string
  ): Promise<{
    success: boolean;
    processedMessage?: string;
    references?: AtReference[];
    creditsRequired?: number;
    error?: string;
  }> {
    try {
      const atMatches = message.match(/@(\w+)/g);
      if (!atMatches) {
        return { success: true, processedMessage: message };
      }

      const references: AtReference[] = [];
      let totalCreditsRequired = 0;
      let processedMessage = message;

      for (const match of atMatches) {
        const referenceName = match.substring(1); // Remove @
        const reference = await this.findReference(referenceName, userId, currentScreen);
        
        if (reference) {
          references.push(reference);
          if (reference.requiresCredits) {
            totalCreditsRequired += reference.creditsRequired;
          }
          
          // Replace @reference with formatted reference
          processedMessage = processedMessage.replace(
            match,
            `@${reference.displayName}`
          );
        }
      }

      return {
        success: true,
        processedMessage,
        references,
        creditsRequired: totalCreditsRequired
      };
    } catch (error) {
      console.error('Error processing @ reference:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process @ reference'
      };
    }
  }

  /**
   * Get friend references
   */
  private async getFriendReferences(userId: string): Promise<AtReference[]> {
    try {
      const friends = await this.getUserFriends(userId);
      return friends.map(friend => ({
        id: `friend_${friend.id}`,
        type: 'friend' as const,
        name: friend.username,
        displayName: friend.displayName,
        description: `Message ${friend.displayName} on Discord`,
        icon: 'person',
        color: '#4CAF50',
        requiresCredits: true,
        creditsRequired: 1
      }));
    } catch (error) {
      console.error('Error getting friend references:', error);
      return [];
    }
  }

  /**
   * Get OAuth references
   */
  private async getOAuthReferences(userId: string): Promise<AtReference[]> {
    try {
      const oauthProviders = await this.getUserOAuthProviders(userId);
      return oauthProviders.map(provider => ({
        id: `oauth_${provider}`,
        type: 'oauth' as const,
        name: provider,
        displayName: this.getOAuthDisplayName(provider),
        description: `Access ${this.getOAuthDisplayName(provider)} features`,
        icon: this.getOAuthIcon(provider),
        color: this.getOAuthColor(provider),
        requiresCredits: true,
        creditsRequired: 1
      }));
    } catch (error) {
      console.error('Error getting OAuth references:', error);
      return [];
    }
  }

  /**
   * Get coin references
   */
  private async getCoinReferences(): Promise<AtReference[]> {
    return [
      {
        id: 'coin_ada',
        type: 'coin',
        name: 'ada',
        displayName: 'ADA',
        description: 'Cardano native token',
        icon: 'logo-bitcoin',
        color: '#0033AD',
        requiresCredits: true,
        creditsRequired: 1
      },
      {
        id: 'coin_snek',
        type: 'coin',
        name: 'snek',
        displayName: 'SNEK',
        description: 'Snek token',
        icon: 'logo-bitcoin',
        color: '#FF6B35',
        requiresCredits: true,
        creditsRequired: 1
      },
      {
        id: 'coin_co',
        type: 'coin',
        name: 'co',
        displayName: 'CO',
        description: 'CO token',
        icon: 'logo-bitcoin',
        color: '#3154A5',
        requiresCredits: true,
        creditsRequired: 1
      },
      {
        id: 'coin_py',
        type: 'coin',
        name: 'py',
        displayName: 'PY',
        description: 'PY token',
        icon: 'logo-bitcoin',
        color: '#FFD700',
        requiresCredits: true,
        creditsRequired: 1
      }
    ];
  }

  /**
   * Get screen references based on navigation flow
   */
  private async getScreenReferences(currentScreen: string): Promise<AtReference[]> {
    const screenOrder = [
      'Landing',
      'Message',
      'Calendar',
      'GamingTab',
      'DiscordGaming',
      'TwitchGaming',
      'Feed',
      'Wallet',
      'Swap',
      'OCommerce',
      'Catalyst',
      'Web',
      'Settings'
    ];

    const currentIndex = screenOrder.indexOf(currentScreen);
    const availableScreens = screenOrder.slice(0, currentIndex + 1);

    return availableScreens.map(screen => ({
      id: `screen_${screen.toLowerCase()}`,
      type: 'screen',
      name: screen.toLowerCase(),
      displayName: screen,
      description: `Navigate to ${screen} screen`,
      icon: this.getScreenIcon(screen),
      color: '#3154A5',
      requiresCredits: true,
      creditsRequired: 1
    }));
  }

  /**
   * Find reference by name
   */
  private async findReference(
    name: string,
    userId: string,
    currentScreen: string
  ): Promise<AtReference | null> {
    const context = await this.getAtReferences(userId, currentScreen);
    
    return context.availableReferences.find(ref => 
      ref.name.toLowerCase() === name.toLowerCase() ||
      ref.displayName.toLowerCase() === name.toLowerCase()
    ) || null;
  }

  /**
   * Get recent references
   */
  private async getRecentReferences(userId: string): Promise<AtReference[]> {
    try {
      const stored = await AsyncStorage.getItem(`recent_references_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting recent references:', error);
      return [];
    }
  }

  /**
   * Save reference usage
   */
  public async saveReferenceUsage(
    userId: string,
    reference: AtReference
  ): Promise<void> {
    try {
      const recent = await this.getRecentReferences(userId);
      const updated = [reference, ...recent.filter(r => r.id !== reference.id)].slice(0, 10);
      
      await AsyncStorage.setItem(
        `recent_references_${userId}`,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error saving reference usage:', error);
    }
  }

  /**
   * Helper methods
   */
  private async getUserFriends(userId: string): Promise<any[]> {
    try {
      const stored = await AsyncStorage.getItem(`user_friends_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting user friends:', error);
      return [];
    }
  }

  private async getUserOAuthProviders(userId: string): Promise<string[]> {
    try {
      const stored = await AsyncStorage.getItem(`oauth_providers_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting OAuth providers:', error);
      return [];
    }
  }

  private getOAuthDisplayName(provider: string): string {
    const names: Record<string, string> = {
      'google': 'Google',
      'microsoft': 'Microsoft',
      'apple': 'Apple',
      'discord': 'Discord',
      'github': 'GitHub',
      'linkedin': 'LinkedIn'
    };
    return names[provider] || provider;
  }

  private getOAuthIcon(provider: string): string {
    const icons: Record<string, string> = {
      'google': 'logo-google',
      'microsoft': 'logo-microsoft',
      'apple': 'logo-apple',
      'discord': 'logo-discord',
      'github': 'logo-github',
      'linkedin': 'logo-linkedin'
    };
    return icons[provider] || 'person';
  }

  private getOAuthColor(provider: string): string {
    const colors: Record<string, string> = {
      'google': '#4285F4',
      'microsoft': '#0078D4',
      'apple': '#007AFF',
      'discord': '#5865F2',
      'github': '#333333',
      'linkedin': '#0077B5'
    };
    return colors[provider] || '#3154A5';
  }

  private getScreenIcon(screen: string): string {
    const icons: Record<string, string> = {
      'Landing': 'rocket',
      'Message': 'chatbubbles',
      'Calendar': 'calendar',
      'GamingTab': 'game-controller',
      'DiscordGaming': 'logo-discord',
      'TwitchGaming': 'logo-twitch',
      'Feed': 'grid',
      'Wallet': 'wallet',
      'Swap': 'swap-horizontal',
      'OCommerce': 'storefront',
      'Catalyst': 'flame',
      'Web': 'globe',
      'Settings': 'settings'
    };
    return icons[screen] || 'home';
  }
}

export default AtReferenceService;
