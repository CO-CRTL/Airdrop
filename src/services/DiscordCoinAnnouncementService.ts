export interface CoinData {
  symbol: string;
  name: string;
  price: number;
  priceChange24h: number;
  marketCap: number;
  volume24h: number;
  rank?: number;
  imageUrl?: string;
  description?: string;
}

export interface AnnouncementEmbed {
  title: string;
  description: string;
  color: number;
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
  fields: Array<{
    name: string;
    value: string;
    inline: boolean;
  }>;
  footer: {
    text: string;
    icon_url?: string;
  };
  timestamp: string;
  url?: string;
}

export interface AnnouncementPriority {
  level: 'low' | 'medium' | 'high' | 'critical';
  channels: string[];
  mentions?: string[];
}

class DiscordCoinAnnouncementService {
  private static instance: DiscordCoinAnnouncementService;
  
  // In-memory storage - replace with persistent database
  private announcementHistory: Map<string, any> = new Map();
  private coinData: Map<string, CoinData> = new Map();

  static getInstance(): DiscordCoinAnnouncementService {
    if (!DiscordCoinAnnouncementService.instance) {
      DiscordCoinAnnouncementService.instance = new DiscordCoinAnnouncementService();
      DiscordCoinAnnouncementService.instance.initializeCoinData();
    }
    return DiscordCoinAnnouncementService.instance;
  }

  private initializeCoinData(): void {
    // Initialize with SNEK as priority coin
    this.coinData.set('SNEK', {
      symbol: 'SNEK',
      name: 'Snek Token',
      price: 0.00085,
      priceChange24h: -3.4,
      marketCap: 120000000,
      volume24h: 3200000,
      rank: 1,
      imageUrl: 'https://coins-online.app/assets/snek-logo.png',
      description: 'The premier meme token on Cardano with utility and community focus'
    });

    this.coinData.set('ADA', {
      symbol: 'ADA',
      name: 'Cardano',
      price: 0.45,
      priceChange24h: 1.25,
      marketCap: 16000000000,
      volume24h: 450000000,
      rank: 2,
      imageUrl: 'https://coins-online.app/assets/ada-logo.png',
      description: 'The native token of the Cardano blockchain'
    });

    this.coinData.set('CO', {
      symbol: 'CO',
      name: 'Coins Online',
      price: 0.02,
      priceChange24h: 0.8,
      marketCap: 5000000,
      volume24h: 120000,
      rank: 3,
      imageUrl: 'https://coins-online.app/assets/co-logo.png',
      description: 'The utility token for the Coins Online ecosystem'
    });
  }

  /**
   * Create rich embed for coin announcement
   */
  createCoinAnnouncementEmbed(
    coinSymbol: string, 
    announcementType: 'price_update' | 'listing' | 'milestone' | 'partnership' | 'airdrop',
    priority: AnnouncementPriority = { level: 'medium', channels: [] }
  ): AnnouncementEmbed {
    const coin = this.coinData.get(coinSymbol.toUpperCase());
    if (!coin) {
      throw new Error(`Coin ${coinSymbol} not found`);
    }

    const isSNEK = coinSymbol.toUpperCase() === 'SNEK';
    const isHighPriority = priority.level === 'high' || priority.level === 'critical' || isSNEK;

    // SNEK gets special treatment
    const title = isSNEK 
      ? `🐍 **${coin.name} (${coin.symbol})** - ${this.getAnnouncementTitle(announcementType)}`
      : `💰 **${coin.name} (${coin.symbol})** - ${this.getAnnouncementTitle(announcementType)}`;

    const color = this.getAnnouncementColor(announcementType, isHighPriority);
    
    const fields = this.buildAnnouncementFields(coin, announcementType, priority);

    return {
      title,
      description: this.getAnnouncementDescription(coin, announcementType),
      color,
      thumbnail: coin.imageUrl ? { url: coin.imageUrl } : undefined,
      fields,
      footer: {
        text: isSNEK ? '🐍 SNEK - The Cardano Meme King' : 'Coins Online - Discord Bot',
        icon_url: coin.imageUrl
      },
      timestamp: new Date().toISOString(),
      url: `https://coins-online.app/coin/${coinSymbol.toLowerCase()}`
    };
  }

  /**
   * Get announcement title based on type
   */
  private getAnnouncementTitle(type: string): string {
    const titles = {
      'price_update': 'Price Update',
      'listing': 'New Listing',
      'milestone': 'Milestone Reached',
      'partnership': 'Partnership Announcement',
      'airdrop': 'Airdrop Event'
    };
    return titles[type as keyof typeof titles] || 'Announcement';
  }

  /**
   * Get announcement color based on type and priority
   */
  private getAnnouncementColor(type: string, isHighPriority: boolean): number {
    if (isHighPriority) return 0xFF6B35; // Orange for SNEK/high priority
    
    const colors = {
      'price_update': 0x00FF00, // Green
      'listing': 0x0099FF, // Blue
      'milestone': 0xFFD700, // Gold
      'partnership': 0x9B59B6, // Purple
      'airdrop': 0xFF1493 // Pink
    };
    return colors[type as keyof typeof colors] || 0x7289DA; // Default Discord blue
  }

  /**
   * Build announcement fields
   */
  private buildAnnouncementFields(
    coin: CoinData, 
    type: string, 
    priority: AnnouncementPriority
  ): Array<{ name: string; value: string; inline: boolean }> {
    const fields: Array<{ name: string; value: string; inline: boolean }> = [];

    // Price information (always included)
    fields.push({
      name: '💰 Current Price',
      value: `$${coin.price.toFixed(6)} USD`,
      inline: true
    });

    fields.push({
      name: '📈 24h Change',
      value: `${coin.priceChange24h >= 0 ? '📈' : '📉'} ${coin.priceChange24h.toFixed(2)}%`,
      inline: true
    });

    fields.push({
      name: '🏆 Market Cap',
      value: `$${(coin.marketCap / 1000000).toFixed(1)}M`,
      inline: true
    });

    // Type-specific fields
    switch (type) {
      case 'price_update':
        fields.push({
          name: '📊 Volume (24h)',
          value: `$${(coin.volume24h / 1000000).toFixed(1)}M`,
          inline: true
        });
        break;

      case 'listing':
        fields.push({
          name: '🆕 New Exchange',
          value: 'Available on major exchanges',
          inline: true
        });
        break;

      case 'milestone':
        fields.push({
          name: '🎯 Milestone',
          value: 'Community goal achieved!',
          inline: true
        });
        break;

      case 'partnership':
        fields.push({
          name: '🤝 Partnership',
          value: 'Strategic partnership announced',
          inline: true
        });
        break;

      case 'airdrop':
        fields.push({
          name: '🎁 Airdrop',
          value: 'Free tokens for holders!',
          inline: true
        });
        break;
    }

    // Priority indicator
    if (priority.level === 'critical' || coin.symbol === 'SNEK') {
      fields.push({
        name: '🚨 Priority',
        value: 'High Priority Announcement',
        inline: false
      });
    }

    // Action buttons (as text for now)
    fields.push({
      name: '🔗 Quick Actions',
      value: `[View Chart](https://coins-online.app/coin/${coin.symbol.toLowerCase()}) | [Trade](https://coins-online.app/trade/${coin.symbol.toLowerCase()}) | [Holdings](https://coins-online.app/portfolio)`,
      inline: false
    });

    return fields;
  }

  /**
   * Get announcement description
   */
  private getAnnouncementDescription(coin: CoinData, type: string): string {
    const isSNEK = coin.symbol === 'SNEK';
    
    if (isSNEK) {
      return `🐍 **${coin.description}**\n\n` +
             `The Cardano community's favorite meme token is making moves! ` +
             `Stay updated with the latest SNEK developments and join the community.`;
    }

    const descriptions = {
      'price_update': `📊 **Market Update**\n\n${coin.description}\n\nKeep an eye on the charts and consider your trading strategy.`,
      'listing': `🆕 **New Listing**\n\n${coin.description}\n\nNow available on more exchanges with increased liquidity.`,
      'milestone': `🎯 **Milestone Achieved**\n\n${coin.description}\n\nCongratulations to the community for reaching this important goal!`,
      'partnership': `🤝 **Partnership News**\n\n${coin.description}\n\nExciting developments ahead for the ecosystem.`,
      'airdrop': `🎁 **Airdrop Event**\n\n${coin.description}\n\nDon't miss out on this opportunity to earn free tokens!`
    };

    return descriptions[type as keyof typeof descriptions] || coin.description || '';
  }

  /**
   * Send announcement to Discord channels
   */
  async sendAnnouncement(
    coinSymbol: string,
    announcementType: 'price_update' | 'listing' | 'milestone' | 'partnership' | 'airdrop',
    priority: AnnouncementPriority = { level: 'medium', channels: [] }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const embed = this.createCoinAnnouncementEmbed(coinSymbol, announcementType, priority);
      
      // Store announcement for history
      const announcementId = `${coinSymbol}_${announcementType}_${Date.now()}`;
      this.announcementHistory.set(announcementId, {
        coinSymbol,
        announcementType,
        priority,
        embed,
        timestamp: new Date().toISOString()
      });

      // Send to Discord webhook
      const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
      if (!webhookUrl) {
        console.log('No Discord webhook URL configured, skipping announcement');
        return { success: true };
      }

      const payload = {
        content: priority.mentions ? priority.mentions.join(' ') : undefined,
        embeds: [embed]
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }

      console.log(`Announcement sent for ${coinSymbol} ${announcementType}`);
      return { success: true };
    } catch (error) {
      console.error('Error sending announcement:', error);
      return {
        success: false,
        error: 'Failed to send announcement'
      };
    }
  }

  /**
   * Get announcement history
   */
  getAnnouncementHistory(coinSymbol?: string): any[] {
    const history = Array.from(this.announcementHistory.values());
    return coinSymbol 
      ? history.filter(announcement => announcement.coinSymbol === coinSymbol.toUpperCase())
      : history;
  }

  /**
   * Update coin data
   */
  updateCoinData(coinSymbol: string, data: Partial<CoinData>): void {
    const existing = this.coinData.get(coinSymbol.toUpperCase()) || {} as CoinData;
    this.coinData.set(coinSymbol.toUpperCase(), { ...existing, ...data });
  }

  /**
   * Get coin data
   */
  getCoinData(coinSymbol: string): CoinData | null {
    return this.coinData.get(coinSymbol.toUpperCase()) || null;
  }
}

export default DiscordCoinAnnouncementService.getInstance();
