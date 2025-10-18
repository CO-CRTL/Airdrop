import DiscordEmbedService from './DiscordEmbedService';
import DiscordWebhookService from './DiscordWebhookService';

export interface DiscordAd {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  clickUrl: string;
  advertiser: string;
  duration: number; // in seconds
  targetAudience: string[];
  isActive: boolean;
  createdAt: Date;
  category: 'crypto' | 'defi' | 'nft' | 'gaming' | 'general';
  budget: number;
  impressions: number;
  clicks: number;
}

export interface AdCampaign {
  id: string;
  name: string;
  advertiser: string;
  budget: number;
  spent: number;
  startDate: Date;
  endDate: Date;
  targetServers: string[];
  targetChannels: string[];
  ads: DiscordAd[];
  isActive: boolean;
}

class DiscordAdService {
  private static instance: DiscordAdService;
  private activeAds: Map<string, DiscordAd> = new Map();
  private adScheduler: Map<string, NodeJS.Timeout> = new Map();
  private embedService: DiscordEmbedService;
  private webhookService: DiscordWebhookService;

  private constructor() {
    this.embedService = DiscordEmbedService.getInstance();
    this.webhookService = DiscordWebhookService.getInstance();
    this.initializeDefaultAds();
  }

  static getInstance(): DiscordAdService {
    if (!DiscordAdService.instance) {
      DiscordAdService.instance = new DiscordAdService();
    }
    return DiscordAdService.instance;
  }

  /**
   * Initialize default ads for demonstration
   */
  private initializeDefaultAds(): void {
    const defaultAds: DiscordAd[] = [
      {
        id: 'ad-1',
        title: '🚀 New DeFi Protocol Launch',
        description: 'Earn 50% APY on your ADA with our revolutionary yield farming protocol. Early adopters get bonus rewards!',
        imageUrl: 'https://example.com/defi-ad.jpg',
        clickUrl: 'https://defi-protocol.com/airdrop',
        advertiser: 'DeFi Protocol',
        duration: 30,
        targetAudience: ['crypto', 'defi'],
        isActive: true,
        createdAt: new Date(),
        category: 'defi',
        budget: 1000,
        impressions: 0,
        clicks: 0
      },
      {
        id: 'ad-2',
        title: '🎮 Play-to-Earn Game',
        description: 'Battle monsters, earn tokens! Join 100k+ players in the most popular P2E game on Cardano.',
        imageUrl: 'https://example.com/gaming-ad.jpg',
        clickUrl: 'https://playtoearn.game/join',
        advertiser: 'GameFi Studio',
        duration: 25,
        targetAudience: ['gaming', 'crypto'],
        isActive: true,
        createdAt: new Date(),
        category: 'gaming',
        budget: 500,
        impressions: 0,
        clicks: 0
      },
      {
        id: 'ad-3',
        title: '💎 NFT Marketplace',
        description: 'Trade rare Cardano NFTs with zero fees! Limited time offer - first 1000 users get free minting.',
        imageUrl: 'https://example.com/nft-ad.jpg',
        clickUrl: 'https://nftmarketplace.io/airdrop',
        advertiser: 'NFT Marketplace',
        duration: 35,
        targetAudience: ['nft', 'crypto'],
        isActive: true,
        createdAt: new Date(),
        category: 'nft',
        budget: 750,
        impressions: 0,
        clicks: 0
      }
    ];

    defaultAds.forEach(ad => {
      this.activeAds.set(ad.id, ad);
    });
  }

  /**
   * Start showing ads in Discord channels
   */
  async startAdRotation(serverId: string, channelId: string, intervalMinutes: number = 30): Promise<boolean> {
    try {
      const rotationKey = `${serverId}-${channelId}`;
      
      // Clear existing rotation if any
      if (this.adScheduler.has(rotationKey)) {
        clearInterval(this.adScheduler.get(rotationKey)!);
      }

      // Start new rotation
      const interval = setInterval(async () => {
        await this.showRandomAd(serverId, channelId);
      }, intervalMinutes * 60 * 1000);

      this.adScheduler.set(rotationKey, interval);
      
      console.log(`Started ad rotation for server ${serverId}, channel ${channelId} (every ${intervalMinutes} minutes)`);
      return true;
    } catch (error) {
      console.error('Error starting ad rotation:', error);
      return false;
    }
  }

  /**
   * Stop ad rotation for a specific channel
   */
  stopAdRotation(serverId: string, channelId: string): void {
    const rotationKey = `${serverId}-${channelId}`;
    const interval = this.adScheduler.get(rotationKey);
    
    if (interval) {
      clearInterval(interval);
      this.adScheduler.delete(rotationKey);
      console.log(`Stopped ad rotation for server ${serverId}, channel ${channelId}`);
    }
  }

  /**
   * Show a random ad in a Discord channel
   */
  async showRandomAd(serverId: string, channelId: string): Promise<boolean> {
    try {
      // Check if server has ad-free status
      const DonationAdFreeService = (await import('./DonationAdFreeService')).default as any;
      const donationService = DonationAdFreeService.getInstance();
      
      const serverStatus = await donationService.isServerAdFree(serverId);
      if (serverStatus.isAdFree) {
        console.log(`Server ${serverId} has ad-free status, skipping ad`);
        return false;
      }

      // By default, don't show Discord ads - encourage donations instead
      console.log('Discord ads disabled by default. Encourage users to donate to support content creators.');
      return false;

      // The following code is kept for reference but disabled by default
      /*
      const ad = this.getRandomActiveAd();
      if (!ad) {
        console.log('No active ads available');
        return false;
      }

      const embed = this.createAdEmbed(ad);
      const success = await this.webhookService.sendAdToChannel(serverId, channelId, embed);
      
      if (success) {
        // Track impression
        ad.impressions++;
        console.log(`Ad ${ad.id} shown in server ${serverId}, channel ${channelId}`);
      }

      return success;
      */
    } catch (error) {
      console.error('Error showing random ad:', error);
      return false;
    }
  }

  /**
   * Get a random active ad
   */
  private getRandomActiveAd(): DiscordAd | null {
    const activeAds = Array.from(this.activeAds.values()).filter(ad => ad.isActive);
    if (activeAds.length === 0) return null;

    const randomIndex = Math.floor(Math.random() * activeAds.length);
    return activeAds[randomIndex];
  }

  /**
   * Create Discord embed for ads
   */
  private createAdEmbed(ad: DiscordAd): any {
    const categoryEmojis = {
      crypto: '₿',
      defi: '🏦',
      nft: '🎨',
      gaming: '🎮',
      general: '📢'
    };

    return {
      title: `${categoryEmojis[ad.category]} ${ad.title}`,
      description: ad.description,
      color: this.getCategoryColor(ad.category),
      fields: [
        {
          name: '🎯 Advertiser',
          value: ad.advertiser,
          inline: true
        },
        {
          name: '⏱️ Duration',
          value: `${ad.duration}s`,
          inline: true
        },
        {
          name: '📊 Stats',
          value: `${ad.impressions} views • ${ad.clicks} clicks`,
          inline: true
        },
        {
          name: '🔗 Learn More',
          value: `[Click here to visit](${ad.clickUrl})`,
          inline: false
        }
      ],
      image: {
        url: ad.imageUrl
      },
      footer: {
        text: 'Sponsored Content • Coins Online • This helps support the bot!',
        icon_url: 'https://example.com/coins-online-icon.png'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get color for ad category
   */
  private getCategoryColor(category: string): number {
    const colors = {
      crypto: 0xF7931A, // Bitcoin orange
      defi: 0x00D4AA,   // Teal
      nft: 0x8B5CF6,    // Purple
      gaming: 0x10B981, // Green
      general: 0x6B7280 // Gray
    };
    return colors[category as keyof typeof colors] || 0x6B7280;
  }

  /**
   * Add a new ad
   */
  async addAd(ad: Omit<DiscordAd, 'id' | 'createdAt' | 'impressions' | 'clicks'>): Promise<string> {
    const newAd: DiscordAd = {
      ...ad,
      id: `ad-${Date.now()}`,
      createdAt: new Date(),
      impressions: 0,
      clicks: 0
    };

    this.activeAds.set(newAd.id, newAd);
    console.log(`Added new ad: ${newAd.title}`);
    return newAd.id;
  }

  /**
   * Update ad status
   */
  updateAdStatus(adId: string, isActive: boolean): boolean {
    const ad = this.activeAds.get(adId);
    if (!ad) return false;

    ad.isActive = isActive;
    this.activeAds.set(adId, ad);
    console.log(`Updated ad ${adId} status to ${isActive ? 'active' : 'inactive'}`);
    return true;
  }

  /**
   * Track ad click
   */
  trackAdClick(adId: string): boolean {
    const ad = this.activeAds.get(adId);
    if (!ad) return false;

    ad.clicks++;
    this.activeAds.set(adId, ad);
    console.log(`Tracked click for ad ${adId}`);
    return true;
  }

  /**
   * Get ad statistics
   */
  getAdStats(): {
    totalAds: number;
    activeAds: number;
    totalImpressions: number;
    totalClicks: number;
    clickThroughRate: number;
  } {
    const ads = Array.from(this.activeAds.values());
    const activeAds = ads.filter(ad => ad.isActive);
    const totalImpressions = ads.reduce((sum, ad) => sum + ad.impressions, 0);
    const totalClicks = ads.reduce((sum, ad) => sum + ad.clicks, 0);
    const clickThroughRate = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

    return {
      totalAds: ads.length,
      activeAds: activeAds.length,
      totalImpressions,
      totalClicks,
      clickThroughRate: Math.round(clickThroughRate * 100) / 100
    };
  }

  /**
   * Get all active ads
   */
  getActiveAds(): DiscordAd[] {
    return Array.from(this.activeAds.values()).filter(ad => ad.isActive);
  }

  /**
   * Create ad campaign
   */
  async createCampaign(campaign: Omit<AdCampaign, 'id' | 'spent' | 'ads'>): Promise<string> {
    const newCampaign: AdCampaign = {
      ...campaign,
      id: `campaign-${Date.now()}`,
      spent: 0,
      ads: []
    };

    // TODO: Store in database
    console.log(`Created campaign: ${newCampaign.name}`);
    return newCampaign.id;
  }
}

export default DiscordAdService.getInstance();
