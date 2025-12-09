/**
 * AppsService - Manages all apps (OAuth providers, desktop apps, mobile apps)
 * Supports both in-platform and out-of-platform apps
 * Categories: Gaming, AI, Coding, Sports, Dating, Health, Passwords, VPN, Streaming, Shopping, Learning, Productivity
 */

import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import TickerVotingService from './TickerVotingService';

export type AppCategory = 
  | 'gaming' 
  | 'ai' 
  | 'coding' 
  | 'sports' 
  | 'dating' 
  | 'health' 
  | 'passwords' 
  | 'vpn' 
  | 'streaming' 
  | 'shopping' 
  | 'learning' 
  | 'productivity';

export type AppPlatform = 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'web' | 'playstation' | 'xbox' | 'nintendo' | 'steam';

export type AppPricing = 'free' | 'paid' | 'freemium';

export type AppType = 'mobile' | 'desktop' | 'both' | 'web';

export interface AppDownloadLink {
  platform: AppPlatform;
  url: string;
  store?: 'app-store' | 'google-play' | 'microsoft-store' | 'steam' | 'epic' | 'playstation-store' | 'xbox-store' | 'nintendo-eshop' | 'direct';
}

export interface App {
  id: string;
  name: string;
  description: string;
  category: AppCategory;
  icon: string;
  color: string;
  pricing: AppPricing;
  type: AppType;
  platforms: AppPlatform[];
  downloadLinks: AppDownloadLink[];
  oauthProviderId?: string; // If this app has OAuth integration
  isOAuthProvider: boolean; // If this is an OAuth provider
  tickerId: string; // For voting system
  tickerVotes: number;
  isInPlatform: boolean; // If available within our platform
  isOutPlatform: boolean; // If available outside our platform
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
  // New properties for enhanced filtering
  isWebApp?: boolean; // Web apps are on-chain, everything else is API
  isStandalone?: boolean; // Standalone downloadable app
  crossPlatform?: boolean; // Cross-platform support
  devices?: AppPlatform[]; // Specific device compatibility
  price?: number; // Price in USD (0 for free, null for freemium)
  supportsCrypto?: boolean; // Play-to-earn / crypto support
  requiresOnline?: boolean; // Online/Offline requirement
  gameMode?: 'singleplayer' | 'multiplayer' | 'both' | null; // For gaming apps
  totalDownloads?: number;
  totalClicks?: number;
  activeUsers?: number;
  activeUsersTimeFrame?: { [key in PopularityTimeFrame]?: number };
  liveFrom?: string; // Live streaming source
}

export type PopularityTimeFrame = 'all' | '24h' | '7d' | '30d' | '90d' | '1y';

class AppsService {
  private static instance: AppsService;
  private apps: App[] = [];
  private tickerService: TickerVotingService;

  private constructor() {
    this.tickerService = TickerVotingService.getInstance();
    this.initializeApps();
  }

  public static getInstance(): AppsService {
    if (!AppsService.instance) {
      AppsService.instance = new AppsService();
    }
    return AppsService.instance;
  }

  private initializeApps(): void {
    // Initialize apps from OAuth providers
    // Web apps are on-chain, everything else is API
    const oauthApps: App[] = OAUTH_PROVIDERS.map(provider => {
      const isWebApp = provider.id === 'discord' || provider.id === 'github' || provider.id === 'google' || 
                       provider.id === 'microsoft' || provider.id === 'twitter' || provider.id === 'spotify' ||
                       provider.id === 'youtube' || provider.id === 'twitch'; // Common web-based OAuth apps
      
      const app: App = {
        id: `oauth_${provider.id}`,
        name: provider.displayName,
        description: provider.description,
        category: this.mapOAuthToCategory(provider.id),
        icon: provider.icon,
        color: provider.color,
        pricing: 'free' as AppPricing,
        type: this.getOAuthAppType(provider.id),
        platforms: this.getOAuthPlatforms(provider.id),
        downloadLinks: this.getOAuthDownloadLinks(provider.id),
        oauthProviderId: provider.id,
        isOAuthProvider: true,
        tickerId: `app_${provider.id}`,
        tickerVotes: 0,
        isInPlatform: true,
        isOutPlatform: true,
        featured: provider.recommended,
        createdAt: new Date(),
        updatedAt: new Date(),
        // Mark web apps (on-chain) vs API apps
        isWebApp: isWebApp,
        isStandalone: !isWebApp, // Non-web apps are standalone/API-based
        crossPlatform: this.getOAuthPlatforms(provider.id).length > 1,
        devices: this.getOAuthPlatforms(provider.id),
        requiresOnline: true, // OAuth apps require online
      };
      return app;
    });

    // Add additional apps that don't have OAuth
    const additionalApps: App[] = [
      // Gaming Platforms
      {
        id: 'playstation',
        name: 'PlayStation',
        description: 'PlayStation Store and gaming platform',
        category: 'gaming',
        icon: 'game-controller',
        color: '#003087',
        pricing: 'free',
        type: 'both',
        platforms: ['playstation', 'web'],
        downloadLinks: [
          { platform: 'playstation', url: 'https://www.playstation.com/', store: 'playstation-store' },
          { platform: 'web', url: 'https://www.playstation.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_playstation',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        isWebApp: true, // Web version available
        isStandalone: true, // Also has standalone console app
        crossPlatform: true,
        devices: ['playstation', 'web'],
        gameMode: 'both',
        requiresOnline: true,
      },
      {
        id: 'xbox',
        name: 'Xbox',
        description: 'Xbox Store and gaming platform',
        category: 'gaming',
        icon: 'game-controller',
        color: '#107C10',
        pricing: 'free',
        type: 'both',
        platforms: ['xbox', 'windows', 'web'],
        downloadLinks: [
          { platform: 'xbox', url: 'https://www.xbox.com/', store: 'xbox-store' },
          { platform: 'windows', url: 'https://www.microsoft.com/store/apps/xbox', store: 'microsoft-store' },
          { platform: 'web', url: 'https://www.xbox.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_xbox',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'nintendo',
        name: 'Nintendo',
        description: 'Nintendo eShop and gaming platform',
        category: 'gaming',
        icon: 'game-controller',
        color: '#E60012',
        pricing: 'free',
        type: 'both',
        platforms: ['nintendo', 'web'],
        downloadLinks: [
          { platform: 'nintendo', url: 'https://www.nintendo.com/', store: 'nintendo-eshop' },
          { platform: 'web', url: 'https://www.nintendo.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_nintendo',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'steam',
        name: 'Steam',
        description: 'Steam gaming platform and store',
        category: 'gaming',
        icon: 'logo-steam',
        color: '#171a21',
        pricing: 'free',
        type: 'desktop',
        platforms: ['windows', 'macos', 'linux'],
        downloadLinks: [
          { platform: 'windows', url: 'https://store.steampowered.com/about/', store: 'steam' },
          { platform: 'macos', url: 'https://store.steampowered.com/about/', store: 'steam' },
          { platform: 'linux', url: 'https://store.steampowered.com/about/', store: 'steam' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_steam',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // AI Apps
      {
        id: 'chatgpt',
        name: 'ChatGPT',
        description: 'AI assistant by OpenAI',
        category: 'ai',
        icon: 'chatbubbles',
        color: '#10A37F',
        pricing: 'freemium',
        type: 'both',
        platforms: ['ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'ios', url: 'https://apps.apple.com/app/chatgpt/id6448311069', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.openai.chatgpt', store: 'google-play' },
          { platform: 'web', url: 'https://chat.openai.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_chatgpt',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'claude',
        name: 'Claude',
        description: 'AI assistant by Anthropic',
        category: 'ai',
        icon: 'sparkles',
        color: '#D97757',
        pricing: 'freemium',
        type: 'web',
        platforms: ['web'],
        downloadLinks: [
          { platform: 'web', url: 'https://claude.ai/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_claude',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Coding Apps
      {
        id: 'vscode',
        name: 'Visual Studio Code',
        description: 'Code editor by Microsoft',
        category: 'coding',
        icon: 'code-slash',
        color: '#007ACC',
        pricing: 'free',
        type: 'desktop',
        platforms: ['windows', 'macos', 'linux'],
        downloadLinks: [
          { platform: 'windows', url: 'https://code.visualstudio.com/', store: 'direct' },
          { platform: 'macos', url: 'https://code.visualstudio.com/', store: 'direct' },
          { platform: 'linux', url: 'https://code.visualstudio.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_vscode',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'github-desktop',
        name: 'GitHub Desktop',
        description: 'GitHub desktop client',
        category: 'coding',
        icon: 'logo-github',
        color: '#181717',
        pricing: 'free',
        type: 'desktop',
        platforms: ['windows', 'macos'],
        downloadLinks: [
          { platform: 'windows', url: 'https://desktop.github.com/', store: 'direct' },
          { platform: 'macos', url: 'https://desktop.github.com/', store: 'direct' },
        ],
        oauthProviderId: 'github',
        isOAuthProvider: false,
        tickerId: 'app_github_desktop',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Password Managers
      {
        id: '1password',
        name: '1Password',
        description: 'Password manager and digital vault',
        category: 'passwords',
        icon: 'key',
        color: '#0094F5',
        pricing: 'paid',
        type: 'both',
        platforms: ['windows', 'macos', 'ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'windows', url: 'https://1password.com/downloads/', store: 'direct' },
          { platform: 'macos', url: 'https://1password.com/downloads/', store: 'direct' },
          { platform: 'ios', url: 'https://apps.apple.com/app/1password/id568903335', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.agilebits.onepassword', store: 'google-play' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_1password',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'bitwarden',
        name: 'Bitwarden',
        description: 'Open source password manager',
        category: 'passwords',
        icon: 'lock-closed',
        color: '#175DDC',
        pricing: 'freemium',
        type: 'both',
        platforms: ['windows', 'macos', 'linux', 'ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'windows', url: 'https://bitwarden.com/download/', store: 'direct' },
          { platform: 'macos', url: 'https://bitwarden.com/download/', store: 'direct' },
          { platform: 'ios', url: 'https://apps.apple.com/app/bitwarden/id1137397744', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.x8bit.bitwarden', store: 'google-play' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_bitwarden',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // VPN Apps
      {
        id: 'nordvpn-app',
        name: 'NordVPN',
        description: 'VPN service with data removal',
        category: 'vpn',
        icon: 'shield-half',
        color: '#4680FF',
        pricing: 'paid',
        type: 'both',
        platforms: ['windows', 'macos', 'linux', 'ios', 'android'],
        downloadLinks: [
          { platform: 'windows', url: 'https://nordvpn.com/download/', store: 'direct' },
          { platform: 'macos', url: 'https://nordvpn.com/download/', store: 'direct' },
          { platform: 'ios', url: 'https://apps.apple.com/app/nordvpn-vpn-fast-secure/id905953485', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.nordvpn.android', store: 'google-play' },
        ],
        oauthProviderId: 'nordvpn',
        isOAuthProvider: false,
        tickerId: 'app_nordvpn',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Streaming Apps
      {
        id: 'netflix',
        name: 'Netflix',
        description: 'Streaming service for movies and TV shows',
        category: 'streaming',
        icon: 'play-circle',
        color: '#E50914',
        pricing: 'paid',
        type: 'both',
        platforms: ['windows', 'macos', 'ios', 'android', 'web', 'playstation', 'xbox'],
        downloadLinks: [
          { platform: 'ios', url: 'https://apps.apple.com/app/netflix/id363590051', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.netflix.mediaclient', store: 'google-play' },
          { platform: 'web', url: 'https://www.netflix.com/', store: 'direct' },
        ],
        isOAuthProvider: false,
        tickerId: 'app_netflix',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'spotify-app',
        name: 'Spotify',
        description: 'Music streaming service',
        category: 'streaming',
        icon: 'musical-notes',
        color: '#1DB954',
        pricing: 'freemium',
        type: 'both',
        platforms: ['windows', 'macos', 'ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'windows', url: 'https://www.spotify.com/download/', store: 'direct' },
          { platform: 'macos', url: 'https://www.spotify.com/download/', store: 'direct' },
          { platform: 'ios', url: 'https://apps.apple.com/app/spotify-music-and-podcasts/id324684580', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.spotify.music', store: 'google-play' },
        ],
        oauthProviderId: 'spotify',
        isOAuthProvider: false,
        tickerId: 'app_spotify',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Learning Apps
      {
        id: 'duolingo-app',
        name: 'Duolingo',
        description: 'Language learning app',
        category: 'learning',
        icon: 'language',
        color: '#58CC02',
        pricing: 'freemium',
        type: 'both',
        platforms: ['ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'ios', url: 'https://apps.apple.com/app/duolingo-language-lessons/id570060128', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.duolingo', store: 'google-play' },
          { platform: 'web', url: 'https://www.duolingo.com/', store: 'direct' },
        ],
        oauthProviderId: 'duolingo',
        isOAuthProvider: false,
        tickerId: 'app_duolingo',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Productivity Apps
      {
        id: 'notion-app',
        name: 'Notion',
        description: 'All-in-one workspace',
        category: 'productivity',
        icon: 'document-text',
        color: '#000000',
        pricing: 'freemium',
        type: 'both',
        platforms: ['windows', 'macos', 'ios', 'android', 'web'],
        downloadLinks: [
          { platform: 'windows', url: 'https://www.notion.so/desktop', store: 'direct' },
          { platform: 'macos', url: 'https://www.notion.so/desktop', store: 'direct' },
          { platform: 'ios', url: 'https://apps.apple.com/app/notion-notes-projects/id1232780281', store: 'app-store' },
          { platform: 'android', url: 'https://play.google.com/store/apps/details?id=notion.id', store: 'google-play' },
        ],
        oauthProviderId: 'notion',
        isOAuthProvider: false,
        tickerId: 'app_notion',
        tickerVotes: 0,
        isInPlatform: false,
        isOutPlatform: true,
        featured: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    this.apps = [...oauthApps, ...additionalApps];
    this.loadTickerVotes();
  }

  private mapOAuthToCategory(providerId: string): AppCategory {
    const categoryMap: { [key: string]: AppCategory } = {
      // Gaming
      'discord': 'gaming',
      'twitch': 'gaming',
      'youtube': 'gaming',
      'epic': 'gaming',
      'unity': 'gaming',
      'itch': 'gaming',
      // AI
      'gemini': 'ai',
      'bing-ai': 'ai',
      'azure-openai': 'ai',
      // Coding
      'cursor': 'coding',
      'github': 'coding',
      'gitlab': 'coding',
      'copilot': 'coding',
      'expo': 'coding',
      // VPN
      'nordvpn': 'vpn',
      'protonvpn': 'vpn',
      'surfshark': 'vpn',
      'mullvad': 'vpn',
      // Streaming
      'spotify': 'streaming',
      'youtube': 'streaming',
      'twitch': 'streaming',
      'vimeo': 'streaming',
      // Learning
      'udemy': 'learning',
      'coursera': 'learning',
      'khan': 'learning',
      'skillshare': 'learning',
      'codecademy': 'learning',
      'pluralsight': 'learning',
      'duolingo': 'learning',
      // Productivity
      'notion': 'productivity',
      'google-calendar': 'productivity',
      'apple-calendar': 'productivity',
      'google-drive': 'productivity',
      'onedrive': 'productivity',
      'icloud': 'productivity',
      // Passwords
      'google': 'passwords', // Google Password Manager
      'microsoft': 'passwords', // Microsoft Password Manager
      // Health
      'apple-health': 'health',
      'fitbit': 'health',
      'google-fit': 'health',
      'strava': 'sports',
      // Shopping
      'shopify': 'shopping',
      'amazon-music': 'shopping',
    };

    return categoryMap[providerId] || 'productivity';
  }

  private getOAuthAppType(providerId: string): AppType {
    // Most OAuth providers have both mobile and desktop apps
    const webOnly = ['giphy', 'tradingview'];
    if (webOnly.includes(providerId)) return 'web';
    
    const desktopOnly = ['cursor', 'github', 'gitlab'];
    if (desktopOnly.includes(providerId)) return 'desktop';
    
    return 'both';
  }

  private getOAuthPlatforms(providerId: string): AppPlatform[] {
    // Default platforms for most OAuth providers
    const platforms: AppPlatform[] = ['web'];
    
    // Add mobile platforms for most providers
    if (!['cursor', 'github-desktop'].includes(providerId)) {
      platforms.push('ios', 'android');
    }
    
    // Add desktop platforms
    if (['cursor', 'github', 'gitlab', 'discord', 'slack', 'notion'].includes(providerId)) {
      platforms.push('windows', 'macos', 'linux');
    }
    
    return platforms;
  }

  private getOAuthDownloadLinks(providerId: string): AppDownloadLink[] {
    const links: AppDownloadLink[] = [];
    
    // Web link (always available)
    links.push({
      platform: 'web',
      url: this.getOAuthWebUrl(providerId),
      store: 'direct',
    });
    
    // Mobile app links
    if (['discord', 'github', 'notion', 'spotify', 'twitch', 'youtube', 'google', 'microsoft'].includes(providerId)) {
      links.push(
        {
          platform: 'ios',
          url: this.getOAuthAppStoreUrl(providerId, 'ios'),
          store: 'app-store',
        },
        {
          platform: 'android',
          url: this.getOAuthAppStoreUrl(providerId, 'android'),
          store: 'google-play',
        }
      );
    }
    
    // Desktop app links
    if (['cursor', 'discord', 'github', 'notion', 'slack'].includes(providerId)) {
      links.push({
        platform: 'windows',
        url: this.getOAuthDesktopUrl(providerId),
        store: 'direct',
      });
    }
    
    return links;
  }

  private getOAuthWebUrl(providerId: string): string {
    const urlMap: { [key: string]: string } = {
      'google': 'https://www.google.com/',
      'discord': 'https://discord.com/',
      'github': 'https://github.com/',
      'notion': 'https://www.notion.so/',
      'spotify': 'https://www.spotify.com/',
      'twitch': 'https://www.twitch.tv/',
      'youtube': 'https://www.youtube.com/',
      'cursor': 'https://cursor.sh/',
      'figma': 'https://www.figma.com/',
      'adobe': 'https://www.adobe.com/',
      'ledger': 'https://www.ledger.com/',
      'nordvpn': 'https://nordvpn.com/',
      'expo': 'https://expo.dev/',
      'unity': 'https://unity.com/',
    };
    
    return urlMap[providerId] || `https://${providerId}.com/`;
  }

  private getOAuthAppStoreUrl(providerId: string, platform: 'ios' | 'android'): string {
    // This would typically link to actual app store URLs
    // For now, return placeholder URLs
    if (platform === 'ios') {
      return `https://apps.apple.com/app/${providerId}`;
    } else {
      return `https://play.google.com/store/apps/details?id=com.${providerId}`;
    }
  }

  private getOAuthDesktopUrl(providerId: string): string {
    const urlMap: { [key: string]: string } = {
      'cursor': 'https://cursor.sh/download',
      'discord': 'https://discord.com/download',
      'github': 'https://desktop.github.com/',
      'notion': 'https://www.notion.so/desktop',
      'slack': 'https://slack.com/download',
    };
    
    return urlMap[providerId] || `https://${providerId}.com/download`;
  }

  private async loadTickerVotes(): Promise<void> {
    // Load ticker votes for all apps
    for (const app of this.apps) {
      try {
        // This would integrate with actual ticker voting service
        // For now, we'll use a mock value
        app.tickerVotes = Math.floor(Math.random() * 1000);
      } catch (error) {
        console.error(`Error loading votes for ${app.id}:`, error);
      }
    }
  }

  /**
   * Get all apps
   */
  public getAllApps(): App[] {
    return this.apps;
  }

  /**
   * Get apps by category
   */
  public getAppsByCategory(category: AppCategory): App[] {
    return this.apps.filter(app => app.category === category);
  }

  /**
   * Get apps by pricing
   */
  public getAppsByPricing(pricing: AppPricing): App[] {
    return this.apps.filter(app => app.pricing === pricing);
  }

  /**
   * Get apps by type
   */
  public getAppsByType(type: AppType): App[] {
    return this.apps.filter(app => app.type === type);
  }

  /**
   * Get apps by platform
   */
  public getAppsByPlatform(platform: AppPlatform): App[] {
    return this.apps.filter(app => app.platforms.includes(platform));
  }

  /**
   * Get OAuth provider apps
   */
  public getOAuthProviderApps(): App[] {
    return this.apps.filter(app => app.isOAuthProvider);
  }

  /**
   * Get app by ID
   */
  public getAppById(id: string): App | undefined {
    return this.apps.find(app => app.id === id);
  }

  /**
   * Get app by OAuth provider ID
   */
  public getAppByOAuthProviderId(providerId: string): App | undefined {
    return this.apps.find(app => app.oauthProviderId === providerId || (app.isOAuthProvider && app.id === `oauth_${providerId}`));
  }

  /**
   * Search apps
   */
  public searchApps(query: string): App[] {
    const lowerQuery = query.toLowerCase();
    return this.apps.filter(app =>
      app.name.toLowerCase().includes(lowerQuery) ||
      app.description.toLowerCase().includes(lowerQuery) ||
      app.category.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get popular apps by ticker votes
   */
  public getPopularApps(timeFrame: PopularityTimeFrame = 'all', limit: number = 50): App[] {
    const sorted = [...this.apps].sort((a, b) => b.tickerVotes - a.tickerVotes);
    return sorted.slice(0, limit);
  }

  /**
   * Get featured apps
   */
  public getFeaturedApps(): App[] {
    return this.apps.filter(app => app.featured);
  }

  /**
   * Get all categories
   */
  public getCategories(): AppCategory[] {
    return [
      'gaming',
      'ai',
      'coding',
      'sports',
      'dating',
      'health',
      'passwords',
      'vpn',
      'streaming',
      'shopping',
      'learning',
      'productivity',
    ];
  }

  /**
   * Vote for an app using ticker voting system
   */
  public async voteForApp(appId: string, userId?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const app = this.getAppById(appId);
      if (!app) {
        return { success: false, error: 'App not found' };
      }

      // Submit vote to ticker voting service
      await this.tickerService.submitVote(app.tickerId, 'all');
      
      // Update local vote count
      app.tickerVotes += 1;
      app.updatedAt = new Date();
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Vote failed' };
    }
  }

  /**
   * Get apps filtered by multiple criteria
   */
  public getFilteredApps(filters: {
    category?: AppCategory;
    pricing?: AppPricing;
    type?: AppType;
    platform?: AppPlatform;
    searchQuery?: string;
    isOAuthProvider?: boolean;
    isInPlatform?: boolean;
    isOutPlatform?: boolean;
    featured?: boolean;
    // New filter options
    isWebApp?: boolean;
    isStandalone?: boolean;
    crossPlatform?: boolean;
    maxBudget?: number; // Budget filter (0+ to $100, or null for infinite)
    supportsCrypto?: boolean;
    requiresOnline?: boolean;
    gameMode?: 'singleplayer' | 'multiplayer' | 'both';
    devices?: AppPlatform[];
  }): App[] {
    let filtered = [...this.apps];

    if (filters.category) {
      filtered = filtered.filter(app => app.category === filters.category);
    }

    if (filters.pricing) {
      filtered = filtered.filter(app => app.pricing === filters.pricing);
    }

    if (filters.type) {
      filtered = filtered.filter(app => app.type === filters.type);
    }

    if (filters.platform) {
      filtered = filtered.filter(app => app.platforms.includes(filters.platform!));
    }

    if (filters.searchQuery) {
      filtered = this.searchApps(filters.searchQuery);
    }

    if (filters.isOAuthProvider !== undefined) {
      filtered = filtered.filter(app => app.isOAuthProvider === filters.isOAuthProvider);
    }

    if (filters.isInPlatform !== undefined) {
      filtered = filtered.filter(app => app.isInPlatform === filters.isInPlatform);
    }

    if (filters.isOutPlatform !== undefined) {
      filtered = filtered.filter(app => app.isOutPlatform === filters.isOutPlatform);
    }

    if (filters.featured !== undefined) {
      filtered = filtered.filter(app => app.featured === filters.featured);
    }

    // New filters
    if (filters.isWebApp !== undefined) {
      filtered = filtered.filter(app => app.isWebApp === filters.isWebApp);
    }

    if (filters.isStandalone !== undefined) {
      filtered = filtered.filter(app => app.isStandalone === filters.isStandalone);
    }

    if (filters.crossPlatform !== undefined) {
      filtered = filtered.filter(app => app.crossPlatform === filters.crossPlatform);
    }

    if (filters.maxBudget !== undefined && filters.maxBudget !== null) {
      filtered = filtered.filter(app => {
        if (app.pricing === 'free') return true;
        if (app.price === undefined || app.price === null) return true; // Freemium or unknown
        return app.price <= filters.maxBudget!;
      });
    }

    if (filters.supportsCrypto !== undefined) {
      filtered = filtered.filter(app => app.supportsCrypto === filters.supportsCrypto);
    }

    if (filters.requiresOnline !== undefined) {
      filtered = filtered.filter(app => app.requiresOnline === filters.requiresOnline);
    }

    if (filters.gameMode) {
      filtered = filtered.filter(app => {
        if (!app.gameMode) return false;
        if (filters.gameMode === 'both') return app.gameMode === 'both';
        return app.gameMode === filters.gameMode || app.gameMode === 'both';
      });
    }

    if (filters.devices && filters.devices.length > 0) {
      filtered = filtered.filter(app => {
        if (!app.devices || app.devices.length === 0) return app.platforms.some(p => filters.devices!.includes(p));
        return app.devices.some(d => filters.devices!.includes(d));
      });
    }

    return filtered;
  }
}

export default AppsService;

