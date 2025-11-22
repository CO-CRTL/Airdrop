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
  | 'productivity'
  | 'extensions'
  | 'physical';

export type AppPlatform = 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'web' | 'playstation' | 'xbox' | 'nintendo' | 'steam';

export type AppPricing = 'free' | 'paid' | 'freemium';

export type AppType = 'mobile' | 'desktop' | 'web';

export interface AppDownloadLink {
  platform: AppPlatform;
  url: string;
  store?: 'app-store' | 'google-play' | 'microsoft-store' | 'steam' | 'epic' | 'playstation-store' | 'xbox-store' | 'nintendo-eshop' | 'direct';
}

export interface AppDownloadStats {
  platform: AppPlatform;
  store: string;
  downloads: {
    date: string;
    count: number;
  }[];
  totalDownloads: number;
  installRate: number; // downloads per day
  views?: number; // For web apps
  clicks?: number; // Total clicks (expanding)
  activeUsers?: number; // Active users connected to account
  liveFrom?: string; // "Live from" indicator (e.g., "Live from web", "Live from iOS")
  activeUsersTimeFrame?: {
    '24h'?: number;
    '7d'?: number;
    '30d'?: number;
  }; // Active users within time frames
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
  // New stats fields
  totalDownloads?: number; // Total across all platforms
  totalClicks?: number; // Total clicks (expanding)
  activeUsers?: number; // Active users connected to account (current)
  activeUsersTimeFrame?: {
    '24h'?: number;
    '7d'?: number;
    '30d'?: number;
  }; // Active users within time frames
  liveFrom?: string; // "Live from" indicator
  downloadStats?: AppDownloadStats[]; // Per-platform stats
  // Web component integration
  isWebComponent?: boolean; // Can be used as web component in custom widgets
  componentName?: string; // Component name for widget screens
  loadoutCompatible?: boolean; // Compatible with loadouts
  hasVariables?: boolean; // Has configurable variables
  // Multi-platform counting
  platformSpecificId?: string; // Unique ID per platform (for separate counting)
  // Wallet display
  showOnWallet?: boolean; // Display on wallet (off-chain option)
  // Minting
  isMinted?: boolean;
  mintTxHash?: string;
  mintedData?: any; // Minted analytics/creation data
  // Web app features
  isWebApp?: boolean;
  hostedSiteUrl?: string;
  codeRepository?: string;
  isLive?: boolean; // Published and live
  reviewStatus?: 'pending' | 'approved' | 'rejected' | 'soon';
  estimatedLaunchDate?: Date;
  // Cloud integration
  cloudProvider?: string;
  autoUpdateEnabled?: boolean;
  lastPushUpdate?: Date;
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
    const oauthApps: App[] = OAUTH_PROVIDERS.map(provider => {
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
        type: 'web',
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
      },
      {
        id: 'xbox',
        name: 'Xbox',
        description: 'Xbox Store and gaming platform',
        category: 'gaming',
        icon: 'game-controller',
        color: '#107C10',
        pricing: 'free',
        type: 'web',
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
        type: 'web',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
        type: 'mobile',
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
    
    // Default to mobile if has mobile apps, otherwise web
    const hasMobile = ['discord', 'github', 'notion', 'spotify', 'twitch', 'youtube', 'google', 'microsoft'].includes(providerId);
    return hasMobile ? 'mobile' : 'web';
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
      'extensions',
      'physical',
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

    return filtered;
  }

  /**
   * Create platform-specific app entries for multi-platform counting
   * Allows apps to be counted separately per platform (so someone can dominate top slots across platforms)
   */
  public createPlatformSpecificApps(baseApp: App): App[] {
    const platformApps: App[] = [];
    
    baseApp.platforms.forEach(platform => {
      const platformApp: App = {
        ...baseApp,
        id: `${baseApp.id}_${platform}`,
        platformSpecificId: `${baseApp.id}_${platform}`,
        platforms: [platform], // Single platform per entry
        downloadLinks: baseApp.downloadLinks.filter(link => link.platform === platform),
      };
      platformApps.push(platformApp);
    });
    
    return platformApps;
  }

  /**
   * Get apps with platform-specific counting
   */
  public getAppsWithPlatformCounting(enableMultiPlatform: boolean = true): App[] {
    if (!enableMultiPlatform) {
      return this.apps;
    }
    
    // Create platform-specific entries for apps on multiple platforms
    const platformSpecificApps: App[] = [];
    
    this.apps.forEach(app => {
      if (app.platforms.length > 1) {
        const platformApps = this.createPlatformSpecificApps(app);
        platformSpecificApps.push(...platformApps);
      } else {
        platformSpecificApps.push(app);
      }
    });
    
    return platformSpecificApps;
  }

  /**
   * Get user's apps (My Apps)
   */
  public getUserApps(userId: string): App[] {
    // Filter apps that user has created or downloaded
    return this.apps.filter(app => {
      // This would check user's app list
      // For now, return empty - would be populated from user data
      return false;
    });
  }

  /**
   * Get live/published web apps
   */
  public getLiveApps(): App[] {
    return this.apps.filter(app => app.isLive === true && app.isWebApp === true);
  }

  /**
   * Create a new app (user-generated)
   */
  public async createApp(appData: Partial<App>, userId: string, mintData?: boolean): Promise<{ success: boolean; app?: App; error?: string }> {
    try {
      const newApp: App = {
        id: `user_${userId}_${Date.now()}`,
        name: appData.name || 'Untitled App',
        description: appData.description || '',
        category: appData.category || 'productivity',
        icon: appData.icon || 'apps',
        color: appData.color || '#3154A5',
        pricing: appData.pricing || 'free',
        type: appData.type || 'web',
        platforms: appData.platforms || ['web'],
        downloadLinks: appData.downloadLinks || [],
        oauthProviderId: appData.oauthProviderId,
        isOAuthProvider: false,
        tickerId: `app_user_${userId}_${Date.now()}`,
        tickerVotes: 0,
        isInPlatform: true,
        isOutPlatform: appData.isOutPlatform ?? true,
        featured: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        isWebApp: appData.isWebApp ?? true,
        hostedSiteUrl: appData.hostedSiteUrl,
        codeRepository: appData.codeRepository,
        isLive: false,
        reviewStatus: 'pending',
        autoUpdateEnabled: appData.autoUpdateEnabled ?? false,
      };

      // If minting is requested, mint the app data
      if (mintData) {
        // This would integrate with minting service
        // newApp.isMinted = true;
        // newApp.mintTxHash = await mintAppData(newApp);
      }

      this.apps.push(newApp);
      return { success: true, app: newApp };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to create app' };
    }
  }

  /**
   * Mint analytics data for existing app
   */
  public async mintAppAnalytics(appId: string, analyticsData: any): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const app = this.getAppById(appId);
      if (!app) {
        return { success: false, error: 'App not found' };
      }

      // This would integrate with minting service
      // const txHash = await mintAnalyticsData(appId, analyticsData);
      // app.mintedData = analyticsData;
      // app.isMinted = true;
      // app.mintTxHash = txHash;

      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to mint analytics' };
    }
  }

  /**
   * Update app on push (auto-update)
   */
  public async updateAppOnPush(appId: string, pushData: any): Promise<{ success: boolean; error?: string }> {
    try {
      const app = this.getAppById(appId);
      if (!app) {
        return { success: false, error: 'App not found' };
      }

      if (!app.autoUpdateEnabled) {
        return { success: false, error: 'Auto-update not enabled for this app' };
      }

      // Update app data
      app.updatedAt = new Date();
      app.lastPushUpdate = new Date();
      
      // This would trigger site update
      // await updateHostedSite(app.hostedSiteUrl, pushData);

      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to update app' };
    }
  }

  /**
   * Get apps sorted by stats (downloads, clicks, active users)
   */
  public getAppsSortedByStats(sortBy: 'downloads' | 'clicks' | 'active' | 'votes' = 'votes'): App[] {
    const sorted = [...this.apps].sort((a, b) => {
      switch (sortBy) {
        case 'downloads':
          return (b.totalDownloads || 0) - (a.totalDownloads || 0);
        case 'clicks':
          return (b.totalClicks || 0) - (a.totalClicks || 0);
        case 'active':
          return (b.activeUsers || 0) - (a.activeUsers || 0);
        case 'votes':
        default:
          return b.tickerVotes - a.tickerVotes;
      }
    });
    return sorted;
  }
}

export default AppsService;

