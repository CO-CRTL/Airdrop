import AsyncStorage from '@react-native-async-storage/async-storage';
import CoinGeckoService from './CoinGeckoService';
import TapToolsService from './TapToolsService';

interface SocialLink {
  platform: 'discord' | 'telegram' | 'twitter' | 'reddit' | 'youtube';
  url: string;
  verified: boolean;
  memberCount?: number;
  lastUpdated: string;
}

interface CoinSocialData {
  symbol: string;
  name: string;
  socialLinks: SocialLink[];
  communityScore: number;
  lastUpdated: string;
}

class SocialLinksService {
  private static instance: SocialLinksService;
  private cache = new Map<string, CoinSocialData>();
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  static getInstance(): SocialLinksService {
    if (!SocialLinksService.instance) {
      SocialLinksService.instance = new SocialLinksService();
    }
    return SocialLinksService.instance;
  }

  private constructor() {}

  async getSocialLinks(symbol: string): Promise<SocialLink[]> {
    const cacheKey = `social_${symbol.toLowerCase()}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && this.isDataFresh(cached.lastUpdated)) {
      return cached.socialLinks;
    }

    try {
      const socialData = await this.fetchSocialData(symbol);
      this.cache.set(cacheKey, socialData);
      
      // Persist to storage
      await AsyncStorage.setItem(cacheKey, JSON.stringify(socialData));
      
      return socialData.socialLinks;
    } catch (error) {
      console.error(`Error fetching social links for ${symbol}:`, error);
      
      // Return cached data if available
      if (cached) {
        return cached.socialLinks;
      }
      
      // Return default links
      return this.getDefaultSocialLinks(symbol);
    }
  }

  private async fetchSocialData(symbol: string): Promise<CoinSocialData> {
    const socialLinks: SocialLink[] = [];
    
    try {
      // Fetch from CoinGecko API for official social links
      const coinGeckoData = await this.fetchFromCoinGecko(symbol);
      if (coinGeckoData) {
        socialLinks.push(...coinGeckoData);
      }
      
      // Fetch from TapTools for community data
      const tapToolsData = await this.fetchFromTapTools(symbol);
      if (tapToolsData) {
        socialLinks.push(...tapToolsData);
      }
      
      // Calculate community score
      const communityScore = this.calculateCommunityScore(socialLinks);
      
      return {
        symbol: symbol.toUpperCase(),
        name: symbol,
        socialLinks: this.deduplicateLinks(socialLinks),
        communityScore,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Error fetching social data for ${symbol}:`, error);
      throw error;
    }
  }

  private async fetchFromCoinGecko(symbol: string): Promise<SocialLink[]> {
    try {
      const coinGeckoService = CoinGeckoService.getInstance();
      const coinData = await coinGeckoService.getCoinData(symbol);
      
      if (!coinData) return [];
      
      const links: SocialLink[] = [];
      
      // Discord
      if (coinData.links?.chat_url?.[0]?.includes('discord')) {
        links.push({
          platform: 'discord',
          url: coinData.links.chat_url[0],
          verified: true,
          lastUpdated: new Date().toISOString()
        });
      }
      
      // Telegram
      if (coinData.links?.telegram_channel_identifier) {
        links.push({
          platform: 'telegram',
          url: `https://t.me/${coinData.links.telegram_channel_identifier}`,
          verified: true,
          lastUpdated: new Date().toISOString()
        });
      }
      
      // Twitter
      if (coinData.links?.twitter_screen_name) {
        links.push({
          platform: 'twitter',
          url: `https://twitter.com/${coinData.links.twitter_screen_name}`,
          verified: true,
          lastUpdated: new Date().toISOString()
        });
      }
      
      // Reddit
      if (coinData.links?.subreddit_url) {
        links.push({
          platform: 'reddit',
          url: coinData.links.subreddit_url,
          verified: true,
          lastUpdated: new Date().toISOString()
        });
      }
      
      return links;
    } catch (error) {
      console.error(`Error fetching CoinGecko data for ${symbol}:`, error);
      return [];
    }
  }

  private async fetchFromTapTools(symbol: string): Promise<SocialLink[]> {
    try {
      const tapToolsService = TapToolsService.getInstance();
      const assetData = await tapToolsService.getAssetData(symbol);
      
      if (!assetData) return [];
      
      const links: SocialLink[] = [];
      
      // Check for community data in asset metadata
      if (assetData.metadata?.social) {
        const social = assetData.metadata.social;
        
        if (social.discord) {
          links.push({
            platform: 'discord',
            url: social.discord,
            verified: false,
            memberCount: social.discordMembers,
            lastUpdated: new Date().toISOString()
          });
        }
        
        if (social.telegram) {
          links.push({
            platform: 'telegram',
            url: social.telegram,
            verified: false,
            memberCount: social.telegramMembers,
            lastUpdated: new Date().toISOString()
          });
        }
        
        if (social.twitter) {
          links.push({
            platform: 'twitter',
            url: social.twitter,
            verified: false,
            lastUpdated: new Date().toISOString()
          });
        }
      }
      
      return links;
    } catch (error) {
      console.error(`Error fetching TapTools data for ${symbol}:`, error);
      return [];
    }
  }

  private getDefaultSocialLinks(symbol: string): SocialLink[] {
    // Default fallback links based on symbol
    const defaultLinks: { [key: string]: SocialLink[] } = {
      'ADA': [
        {
          platform: 'discord',
          url: 'https://discord.gg/cardano',
          verified: true,
          lastUpdated: new Date().toISOString()
        },
        {
          platform: 'telegram',
          url: 'https://t.me/cardano',
          verified: true,
          lastUpdated: new Date().toISOString()
        },
        {
          platform: 'twitter',
          url: 'https://twitter.com/cardano',
          verified: true,
          lastUpdated: new Date().toISOString()
        }
      ],
      'CO': [
        {
          platform: 'discord',
          url: 'https://discord.gg/coins-online',
          verified: true,
          lastUpdated: new Date().toISOString()
        }
      ],
      'PY': [
        {
          platform: 'discord',
          url: 'https://discord.gg/play-earn',
          verified: true,
          lastUpdated: new Date().toISOString()
        }
      ]
    };
    
    return defaultLinks[symbol.toUpperCase()] || [];
  }

  private calculateCommunityScore(links: SocialLink[]): number {
    let score = 0;
    
    links.forEach(link => {
      if (link.verified) score += 10;
      if (link.memberCount) {
        if (link.memberCount > 10000) score += 20;
        else if (link.memberCount > 1000) score += 10;
        else if (link.memberCount > 100) score += 5;
      }
    });
    
    return Math.min(score, 100); // Cap at 100
  }

  private deduplicateLinks(links: SocialLink[]): SocialLink[] {
    const seen = new Set<string>();
    return links.filter(link => {
      const key = `${link.platform}-${link.url}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private isDataFresh(lastUpdated: string): boolean {
    const now = Date.now();
    const dataTime = new Date(lastUpdated).getTime();
    return (now - dataTime) < this.CACHE_TTL;
  }

  async loadCachedData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const socialKeys = keys.filter(key => key.startsWith('social_'));
      
      for (const key of socialKeys) {
        const cached = await AsyncStorage.getItem(key);
        if (cached) {
          const data: CoinSocialData = JSON.parse(cached);
          this.cache.set(key, data);
        }
      }
      
      console.log(`📱 Loaded ${socialKeys.length} cached social link datasets`);
    } catch (error) {
      console.error('Error loading cached social data:', error);
    }
  }

  getStats(): { cacheSize: number; cachedSymbols: string[] } {
    return {
      cacheSize: this.cache.size,
      cachedSymbols: Array.from(this.cache.keys()).map(key => key.replace('social_', '').toUpperCase())
    };
  }
}

export default SocialLinksService;
