export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
  author?: {
    name: string;
    icon_url?: string;
  };
}

export interface CoinAnnouncementData {
  coinName: string;
  symbol: string;
  price: number;
  priceChange24h: number;
  marketCap: number;
  volume24h: number;
  imageUrl?: string;
  description?: string;
  isNew?: boolean;
  isAirdrop?: boolean;
}

class DiscordEmbedService {
  private static instance: DiscordEmbedService;

  static getInstance(): DiscordEmbedService {
    if (!DiscordEmbedService.instance) {
      DiscordEmbedService.instance = new DiscordEmbedService();
    }
    return DiscordEmbedService.instance;
  }

  /**
   * Create a rich embed for coin announcements
   */
  createCoinAnnouncementEmbed(data: CoinAnnouncementData): DiscordEmbed {
    const isPositive = data.priceChange24h >= 0;
    const changeEmoji = isPositive ? '📈' : '📉';
    const changeColor = isPositive ? 0x10B981 : 0xEF4444; // Green or Red

    const embed: DiscordEmbed = {
      title: `${data.isNew ? '🆕' : '💰'} ${data.coinName} (${data.symbol})`,
      description: data.description || `Latest updates for ${data.coinName}`,
      color: changeColor,
      fields: [
        {
          name: '💵 Price',
          value: `$${data.price.toFixed(4)}`,
          inline: true
        },
        {
          name: '📊 24h Change',
          value: `${changeEmoji} ${isPositive ? '+' : ''}${data.priceChange24h.toFixed(2)}%`,
          inline: true
        },
        {
          name: '🏦 Market Cap',
          value: this.formatNumber(data.marketCap),
          inline: true
        },
        {
          name: '📈 Volume (24h)',
          value: this.formatNumber(data.volume24h),
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online • Real-time market data',
        icon_url: 'https://example.com/coins-online-icon.png'
      },
      timestamp: new Date().toISOString()
    };

    if (data.imageUrl) {
      embed.thumbnail = { url: data.imageUrl };
    }

    if (data.isAirdrop) {
      embed.fields?.push({
        name: '🎁 Airdrop Available',
        value: 'Claim your tokens now!',
        inline: false
      });
    }

    return embed;
  }

  /**
   * Create an embed for airdrop notifications
   */
  createAirdropNotificationEmbed(data: {
    tokenName: string;
    tokenSymbol: string;
    amount: number;
    valueADA: number;
    claimUrl?: string;
    expiresAt?: string;
  }): DiscordEmbed {
    return {
      title: '🎁 New Airdrop Available!',
      description: `**${data.tokenName} (${data.tokenSymbol})** airdrop is now live!`,
      color: 0x8B5CF6, // Purple
      fields: [
        {
          name: '💰 Amount',
          value: `${data.amount.toLocaleString()} ${data.tokenSymbol}`,
          inline: true
        },
        {
          name: '💎 ADA Value',
          value: `${data.valueADA.toFixed(4)} ADA`,
          inline: true
        },
        {
          name: '⏰ Expires',
          value: data.expiresAt ? new Date(data.expiresAt).toLocaleString() : 'No expiration',
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online Airdrops • Claim now!'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Create an embed for price alerts
   */
  createPriceAlertEmbed(data: {
    coinName: string;
    symbol: string;
    currentPrice: number;
    targetPrice: number;
    changePercent: number;
    alertType: 'above' | 'below';
  }): DiscordEmbed {
    const alertEmoji = data.alertType === 'above' ? '🚀' : '📉';
    const color = data.alertType === 'above' ? 0x10B981 : 0xEF4444;

    return {
      title: `${alertEmoji} Price Alert: ${data.coinName}`,
      description: `Price ${data.alertType === 'above' ? 'rose above' : 'dropped below'} your target!`,
      color,
      fields: [
        {
          name: 'Current Price',
          value: `$${data.currentPrice.toFixed(4)}`,
          inline: true
        },
        {
          name: 'Target Price',
          value: `$${data.targetPrice.toFixed(4)}`,
          inline: true
        },
        {
          name: 'Change',
          value: `${data.changePercent > 0 ? '+' : ''}${data.changePercent.toFixed(2)}%`,
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online Price Alerts'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Create an embed for trending coins
   */
  createTrendingCoinsEmbed(coins: Array<{
    name: string;
    symbol: string;
    price: number;
    change24h: number;
    volume24h: number;
  }>): DiscordEmbed {
    const topCoins = coins.slice(0, 5);
    const fields = topCoins.map((coin, index) => ({
      name: `${index + 1}. ${coin.name} (${coin.symbol})`,
      value: `$${coin.price.toFixed(4)} • ${coin.change24h > 0 ? '+' : ''}${coin.change24h.toFixed(2)}%`,
      inline: false
    }));

    return {
      title: '🔥 Trending Coins Today',
      description: 'Top performing coins by volume and price change',
      color: 0xF59E0B, // Orange
      fields,
      footer: {
        text: 'Coins Online • Updated every hour'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Format large numbers (e.g., 1,234,567 -> 1.23M)
   */
  private formatNumber(num: number): string {
    if (num >= 1e9) {
      return (num / 1e9).toFixed(2) + 'B';
    } else if (num >= 1e6) {
      return (num / 1e6).toFixed(2) + 'M';
    } else if (num >= 1e3) {
      return (num / 1e3).toFixed(2) + 'K';
    }
    return num.toFixed(2);
  }

  /**
   * Convert embed to Discord webhook payload
   */
  createWebhookPayload(embeds: DiscordEmbed[], content?: string) {
    return {
      content,
      embeds,
      username: 'Coins Online Bot',
      avatar_url: 'https://example.com/coins-online-avatar.png'
    };
  }
}

export default DiscordEmbedService.getInstance();
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
  author?: {
    name: string;
    icon_url?: string;
  };
}

export interface CoinAnnouncementData {
  coinName: string;
  symbol: string;
  price: number;
  priceChange24h: number;
  marketCap: number;
  volume24h: number;
  imageUrl?: string;
  description?: string;
  isNew?: boolean;
  isAirdrop?: boolean;
}

class DiscordEmbedService {
  private static instance: DiscordEmbedService;

  static getInstance(): DiscordEmbedService {
    if (!DiscordEmbedService.instance) {
      DiscordEmbedService.instance = new DiscordEmbedService();
    }
    return DiscordEmbedService.instance;
  }

  /**
   * Create a rich embed for coin announcements
   */
  createCoinAnnouncementEmbed(data: CoinAnnouncementData): DiscordEmbed {
    const isPositive = data.priceChange24h >= 0;
    const changeEmoji = isPositive ? '📈' : '📉';
    const changeColor = isPositive ? 0x10B981 : 0xEF4444; // Green or Red

    const embed: DiscordEmbed = {
      title: `${data.isNew ? '🆕' : '💰'} ${data.coinName} (${data.symbol})`,
      description: data.description || `Latest updates for ${data.coinName}`,
      color: changeColor,
      fields: [
        {
          name: '💵 Price',
          value: `$${data.price.toFixed(4)}`,
          inline: true
        },
        {
          name: '📊 24h Change',
          value: `${changeEmoji} ${isPositive ? '+' : ''}${data.priceChange24h.toFixed(2)}%`,
          inline: true
        },
        {
          name: '🏦 Market Cap',
          value: this.formatNumber(data.marketCap),
          inline: true
        },
        {
          name: '📈 Volume (24h)',
          value: this.formatNumber(data.volume24h),
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online • Real-time market data',
        icon_url: 'https://example.com/coins-online-icon.png'
      },
      timestamp: new Date().toISOString()
    };

    if (data.imageUrl) {
      embed.thumbnail = { url: data.imageUrl };
    }

    if (data.isAirdrop) {
      embed.fields?.push({
        name: '🎁 Airdrop Available',
        value: 'Claim your tokens now!',
        inline: false
      });
    }

    return embed;
  }

  /**
   * Create an embed for airdrop notifications
   */
  createAirdropNotificationEmbed(data: {
    tokenName: string;
    tokenSymbol: string;
    amount: number;
    valueADA: number;
    claimUrl?: string;
    expiresAt?: string;
  }): DiscordEmbed {
    return {
      title: '🎁 New Airdrop Available!',
      description: `**${data.tokenName} (${data.tokenSymbol})** airdrop is now live!`,
      color: 0x8B5CF6, // Purple
      fields: [
        {
          name: '💰 Amount',
          value: `${data.amount.toLocaleString()} ${data.tokenSymbol}`,
          inline: true
        },
        {
          name: '💎 ADA Value',
          value: `${data.valueADA.toFixed(4)} ADA`,
          inline: true
        },
        {
          name: '⏰ Expires',
          value: data.expiresAt ? new Date(data.expiresAt).toLocaleString() : 'No expiration',
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online Airdrops • Claim now!'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Create an embed for price alerts
   */
  createPriceAlertEmbed(data: {
    coinName: string;
    symbol: string;
    currentPrice: number;
    targetPrice: number;
    changePercent: number;
    alertType: 'above' | 'below';
  }): DiscordEmbed {
    const alertEmoji = data.alertType === 'above' ? '🚀' : '📉';
    const color = data.alertType === 'above' ? 0x10B981 : 0xEF4444;

    return {
      title: `${alertEmoji} Price Alert: ${data.coinName}`,
      description: `Price ${data.alertType === 'above' ? 'rose above' : 'dropped below'} your target!`,
      color,
      fields: [
        {
          name: 'Current Price',
          value: `$${data.currentPrice.toFixed(4)}`,
          inline: true
        },
        {
          name: 'Target Price',
          value: `$${data.targetPrice.toFixed(4)}`,
          inline: true
        },
        {
          name: 'Change',
          value: `${data.changePercent > 0 ? '+' : ''}${data.changePercent.toFixed(2)}%`,
          inline: true
        }
      ],
      footer: {
        text: 'Coins Online Price Alerts'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Create an embed for trending coins
   */
  createTrendingCoinsEmbed(coins: Array<{
    name: string;
    symbol: string;
    price: number;
    change24h: number;
    volume24h: number;
  }>): DiscordEmbed {
    const topCoins = coins.slice(0, 5);
    const fields = topCoins.map((coin, index) => ({
      name: `${index + 1}. ${coin.name} (${coin.symbol})`,
      value: `$${coin.price.toFixed(4)} • ${coin.change24h > 0 ? '+' : ''}${coin.change24h.toFixed(2)}%`,
      inline: false
    }));

    return {
      title: '🔥 Trending Coins Today',
      description: 'Top performing coins by volume and price change',
      color: 0xF59E0B, // Orange
      fields,
      footer: {
        text: 'Coins Online • Updated every hour'
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Format large numbers (e.g., 1,234,567 -> 1.23M)
   */
  private formatNumber(num: number): string {
    if (num >= 1e9) {
      return (num / 1e9).toFixed(2) + 'B';
    } else if (num >= 1e6) {
      return (num / 1e6).toFixed(2) + 'M';
    } else if (num >= 1e3) {
      return (num / 1e3).toFixed(2) + 'K';
    }
    return num.toFixed(2);
  }

  /**
   * Convert embed to Discord webhook payload
   */
  createWebhookPayload(embeds: DiscordEmbed[], content?: string) {
    return {
      content,
      embeds,
      username: 'Coins Online Bot',
      avatar_url: 'https://example.com/coins-online-avatar.png'
    };
  }
}

export default DiscordEmbedService.getInstance();
