// Optional embed service; implement when available
// import DiscordEmbedService, { DiscordEmbed } from './DiscordEmbedService';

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
   * Secure webhook handler stub for on-chain tx confirmations.
   * Expects headers: x-signature, x-timestamp, x-nonce; body contains { userId, txHash, confirmations }
   */
  async handleOnChainWebhook(request: { headers: Record<string, string>, body: any }): Promise<{ ok: boolean; status: number; message: string }> {
    try {
      const signature = request.headers['x-signature'];
      const timestamp = request.headers['x-timestamp'];
      const nonce = request.headers['x-nonce'];
      if (!signature || !timestamp || !nonce) {
        return { ok: false, status: 400, message: 'Missing auth headers' };
      }

      // TODO: verify HMAC(signature) with shared secret and canonicalized body + timestamp + nonce
      // TODO: enforce timestamp freshness and single-use nonce

      const { userId, txHash, confirmations } = request.body || {};
      if (!userId || !txHash) {
        return { ok: false, status: 400, message: 'Missing userId or txHash' };
      }

      const RewardsLedgerService = (await import('./RewardsLedgerService')).default as any;
      const TxVerificationService = (await import('./TxVerificationService')).default as any;

      if (RewardsLedgerService.hasAward(userId, 'active')) {
        return { ok: true, status: 200, message: 'Already completed' };
      }
      if (RewardsLedgerService.hasTxBeenUsed(txHash)) {
        return { ok: false, status: 409, message: 'Duplicate txHash' };
      }

      const result = await TxVerificationService.verifyActiveTx(userId, txHash, 5);
      if (!result.ok) {
        return { ok: false, status: 202, message: `Pending/Failed: ${result.reason || 'unknown'}` };
      }

      const recorded = RewardsLedgerService.recordAward({ userId, step: 'active', awardedPy: 10, txHash, createdAt: new Date().toISOString() });
      if (!recorded) {
        return { ok: false, status: 409, message: 'Duplicate award' };
      }

      // Optionally post a Discord message via webhook acknowledging success
      return { ok: true, status: 200, message: 'Recorded Active and awarded +10 Py' };
    } catch (error) {
      console.error('On-chain webhook error:', error);
      return { ok: false, status: 500, message: 'Internal error' };
    }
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

      const embedService: any = undefined as any; // placeholder
      const embed = {
        title: `🎁 Airdrop: ${notification.tokenName}`,
        description: `Claim ${notification.amount} ${notification.tokenSymbol} (₳${notification.valueADA.toFixed(2)})`,
        url: notification.claimUrl,
        timestamp: new Date().toISOString(),
        tokenName: notification.tokenName,
        tokenSymbol: notification.tokenSymbol,
        amount: notification.amount,
        valueADA: notification.valueADA,
        claimUrl: notification.claimUrl,
        expiresAt: notification.expiresAt,
      };

      const payload = {
        content: `🎁 **New Airdrop Alert!** ${notification.tokenName} is now available for claiming!`,
        embeds: [embed],
      };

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

      const embedService: any = undefined as any; // placeholder
      const embed = {
        coinName: announcement.coinName,
        symbol: announcement.symbol,
        price: announcement.price,
        priceChange24h: announcement.priceChange24h,
        marketCap: announcement.marketCap,
        volume24h: announcement.volume24h,
        imageUrl: announcement.imageUrl,
        description: announcement.description,
        isNew: announcement.isNew,
        isAirdrop: announcement.isAirdrop,
        title: `${announcement.symbol} ${announcement.isNew ? 'New Listing' : 'Update'}`,
        timestamp: new Date().toISOString(),
      };

      const content = announcement.isNew 
        ? `🆕 **New Coin Added!** ${announcement.coinName} is now available for trading!`
        : `💰 **Price Update** for ${announcement.coinName}`;

      const payload = { content, embeds: [embed] };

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

      const embedService: any = undefined as any; // placeholder
      const embed = { title: 'Trending Coins', fields: coins.map(c => ({ name: `${c.name} (${c.symbol})`, value: `₳${c.price} • ${c.change24h}% • Vol ${c.volume24h}` })) };

      const payload = { content: '🔥 **Hourly Trending Update** - Top performing coins right now!', embeds: [embed] };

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

      const embedService: any = undefined as any; // placeholder
      const embed = { title: `Price Alert: ${alertData.coinName}`, fields: [{ name: 'Target', value: `${alertData.alertType}` }, { name: 'Current', value: `${alertData.currentPrice}` }, { name: 'Change', value: `${alertData.changePercent}%` }] };

      const payload = { content: `🚨 **Price Alert!** ${alertData.coinName} ${alertData.alertType === 'above' ? 'rose above' : 'dropped below'} your target!`, embeds: [embed] };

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

      const payload = {
        content: '📺 **Sponsored Content** • This helps support the bot!',
        embeds: [adEmbed],
      };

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
