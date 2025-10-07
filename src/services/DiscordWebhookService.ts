import DiscordEmbedService, { DiscordEmbed } from './DiscordEmbedService';

export interface WebhookConfig {
  url: string;
  name: string;
  enabled: boolean;
  events: string[];
}

export interface AirdropNotification {
  tokenName: string;
  tokenSymbol: string;
  amount: number;
  valueADA: number;
  claimUrl?: string;
  expiresAt?: string;
  serverId: string;
  channelId: string;
}

export interface CoinAnnouncement {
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
  serverId: string;
  channelId: string;
}

class DiscordWebhookService {
  private static instance: DiscordWebhookService;
  private webhookConfigs: Map<string, WebhookConfig> = new Map();

  static getInstance(): DiscordWebhookService {
    if (!DiscordWebhookService.instance) {
      DiscordWebhookService.instance = new DiscordWebhookService();
    }
    return DiscordWebhookService.instance;
  }

  /**
   * Register a webhook configuration
   */
  registerWebhook(config: WebhookConfig): void {
    this.webhookConfigs.set(config.name, config);
  }

  /**
   * Send airdrop notification to Discord
   */
  async sendAirdropNotification(notification: AirdropNotification): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(notification.serverId, notification.channelId);
      if (!webhookUrl) {
        console.error('No webhook URL found for server:', notification.serverId);
        return false;
      }

      const embedService = DiscordEmbedService.getInstance();
      const embed = embedService.createAirdropNotificationEmbed({
        tokenName: notification.tokenName,
        tokenSymbol: notification.tokenSymbol,
        amount: notification.amount,
        valueADA: notification.valueADA,
        claimUrl: notification.claimUrl,
        expiresAt: notification.expiresAt
      });

      const payload = embedService.createWebhookPayload([embed], 
        `🎁 **New Airdrop Alert!** ${notification.tokenName} is now available for claiming!`
      );

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        console.log('Airdrop notification sent successfully');
        return true;
      } else {
        console.error('Failed to send airdrop notification:', response.statusText);
        return false;
      }
    } catch (error) {
      console.error('Error sending airdrop notification:', error);
      return false;
    }
  }

  /**
   * Send coin announcement to Discord
   */
  async sendCoinAnnouncement(announcement: CoinAnnouncement): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(announcement.serverId, announcement.channelId);
      if (!webhookUrl) {
        console.error('No webhook URL found for server:', announcement.serverId);
        return false;
      }

      const embedService = DiscordEmbedService.getInstance();
      const embed = embedService.createCoinAnnouncementEmbed({
        coinName: announcement.coinName,
        symbol: announcement.symbol,
        price: announcement.price,
        priceChange24h: announcement.priceChange24h,
        marketCap: announcement.marketCap,
        volume24h: announcement.volume24h,
        imageUrl: announcement.imageUrl,
        description: announcement.description,
        isNew: announcement.isNew,
        isAirdrop: announcement.isAirdrop
      });

      const content = announcement.isNew 
        ? `🆕 **New Coin Added!** ${announcement.coinName} is now available for trading!`
        : `💰 **Price Update** for ${announcement.coinName}`;

      const payload = embedService.createWebhookPayload([embed], content);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        console.log('Coin announcement sent successfully');
        return true;
      } else {
        console.error('Failed to send coin announcement:', response.statusText);
        return false;
      }
    } catch (error) {
      console.error('Error sending coin announcement:', error);
      return false;
    }
  }

  /**
   * Send trending coins update
   */
  async sendTrendingUpdate(serverId: string, channelId: string, coins: Array<{
    name: string;
    symbol: string;
    price: number;
    change24h: number;
    volume24h: number;
  }>): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(serverId, channelId);
      if (!webhookUrl) {
        console.error('No webhook URL found for server:', serverId);
        return false;
      }

      const embedService = DiscordEmbedService.getInstance();
      const embed = embedService.createTrendingCoinsEmbed(coins);

      const payload = embedService.createWebhookPayload([embed], 
        '🔥 **Hourly Trending Update** - Top performing coins right now!'
      );

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending trending update:', error);
      return false;
    }
  }

  /**
   * Send price alert notification
   */
  async sendPriceAlert(serverId: string, channelId: string, alertData: {
    coinName: string;
    symbol: string;
    currentPrice: number;
    targetPrice: number;
    changePercent: number;
    alertType: 'above' | 'below';
  }): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(serverId, channelId);
      if (!webhookUrl) {
        console.error('No webhook URL found for server:', serverId);
        return false;
      }

      const embedService = DiscordEmbedService.getInstance();
      const embed = embedService.createPriceAlertEmbed(alertData);

      const payload = embedService.createWebhookPayload([embed], 
        `🚨 **Price Alert!** ${alertData.coinName} ${alertData.alertType === 'above' ? 'rose above' : 'dropped below'} your target!`
      );

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending price alert:', error);
      return false;
    }
  }

  /**
   * Send ad to Discord channel
   */
  async sendAdToChannel(serverId: string, channelId: string, adEmbed: any): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(serverId, channelId);
      if (!webhookUrl) {
        console.error('No webhook URL found for server:', serverId);
        return false;
      }

      const embedService = DiscordEmbedService.getInstance();
      const payload = embedService.createWebhookPayload([adEmbed], 
        '📺 **Sponsored Content** • This helps support the bot!'
      );

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        console.log('Ad sent successfully to Discord channel');
        return true;
      } else {
        console.error('Failed to send ad to Discord channel:', response.statusText);
        return false;
      }
    } catch (error) {
      console.error('Error sending ad to Discord channel:', error);
      return false;
    }
  }

  /**
   * Get webhook URL for a specific server and channel
   * TODO: Implement proper webhook URL management
   */
  private getWebhookUrl(serverId: string, channelId: string): string | null {
    // For now, return a placeholder - in production, this would fetch from database
    // based on serverId and channelId
    const webhookUrls: { [key: string]: string } = {
      'snek-official': 'https://discord.com/api/webhooks/YOUR_WEBHOOK_URL_HERE',
      'cardano-traders': 'https://discord.com/api/webhooks/YOUR_WEBHOOK_URL_HERE',
      'defi-cardano': 'https://discord.com/api/webhooks/YOUR_WEBHOOK_URL_HERE'
    };

    return webhookUrls[serverId] || null;
  }

  /**
   * Test webhook connection
   */
  async testWebhook(serverId: string, channelId: string): Promise<boolean> {
    try {
      const webhookUrl = this.getWebhookUrl(serverId, channelId);
      if (!webhookUrl) return false;

      const testPayload = {
        content: '🧪 **Test Message** - Webhook is working correctly!',
        username: 'Coins Online Bot'
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testPayload)
      });

      return response.ok;
    } catch (error) {
      console.error('Error testing webhook:', error);
      return false;
    }
  }
}

export default DiscordWebhookService.getInstance();
