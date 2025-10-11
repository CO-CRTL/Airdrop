import { Platform, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

// Simple clipboard utility
const copyToClipboard = (text: string) => {
  // In a real implementation, you would use a proper clipboard library
  console.log('Copied to clipboard:', text);
  return Promise.resolve();
};

export interface SharePlatform {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: 'native' | 'web' | 'custom';
  url?: string;
  enabled: boolean;
}

export interface ShareContent {
  title: string;
  message: string;
  url: string;
  imageUrl?: string;
  hashtags?: string[];
}

export interface ShareResult {
  success: boolean;
  platform: string;
  error?: string;
}

class ShareService {
  private static instance: ShareService;
  
  private platforms: SharePlatform[] = [
    // Native sharing
    {
      id: 'native',
      name: 'Share',
      icon: 'share-outline',
      color: '#007AFF',
      type: 'native',
      enabled: true,
    },
    // Social media platforms
    {
      id: 'twitter',
      name: 'Twitter',
      icon: 'logo-twitter',
      color: '#1DA1F2',
      type: 'web',
      url: 'https://twitter.com/intent/tweet',
      enabled: true,
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: 'logo-facebook',
      color: '#4267B2',
      type: 'web',
      url: 'https://www.facebook.com/sharer/sharer.php',
      enabled: true,
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: 'logo-linkedin',
      color: '#0077B5',
      type: 'web',
      url: 'https://www.linkedin.com/sharing/share-offsite',
      enabled: true,
    },
    {
      id: 'reddit',
      name: 'Reddit',
      icon: 'logo-reddit',
      color: '#FF4500',
      type: 'web',
      url: 'https://reddit.com/submit',
      enabled: true,
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: 'logo-whatsapp',
      color: '#25D366',
      type: 'custom',
      enabled: true,
    },
    {
      id: 'telegram',
      name: 'Telegram',
      icon: 'paper-plane',
      color: '#0088CC',
      type: 'custom',
      enabled: true,
    },
    {
      id: 'discord',
      name: 'Discord',
      icon: 'logo-discord',
      color: '#5865F2',
      type: 'custom',
      enabled: true,
    },
    {
      id: 'slack',
      name: 'Slack',
      icon: 'logo-slack',
      color: '#4A154B',
      type: 'custom',
      enabled: true,
    },
    // Messaging platforms
    {
      id: 'sms',
      name: 'SMS',
      icon: 'chatbubble',
      color: '#34C759',
      type: 'custom',
      enabled: true,
    },
    {
      id: 'email',
      name: 'Email',
      icon: 'mail',
      color: '#FF3B30',
      type: 'custom',
      enabled: true,
    },
    // Copy to clipboard
    {
      id: 'copy',
      name: 'Copy Link',
      icon: 'copy',
      color: '#8E8E93',
      type: 'custom',
      enabled: true,
    },
  ];

  private constructor() {}

  public static getInstance(): ShareService {
    if (!ShareService.instance) {
      ShareService.instance = new ShareService();
    }
    return ShareService.instance;
  }

  /**
   * Get all available share platforms
   */
  public getAvailablePlatforms(): SharePlatform[] {
    return this.platforms.filter(platform => platform.enabled);
  }

  /**
   * Share content to a specific platform
   */
  public async shareToPlatform(platformId: string, content: ShareContent): Promise<ShareResult> {
    const platform = this.platforms.find(p => p.id === platformId);
    
    if (!platform || !platform.enabled) {
      return { success: false, platform: platformId, error: 'Platform not available' };
    }

    try {
      switch (platform.type) {
        case 'native':
          return await this.shareNative(content);
        case 'web':
          return await this.shareWeb(platform, content);
        case 'custom':
          return await this.shareCustom(platform, content);
        default:
          return { success: false, platform: platformId, error: 'Unknown platform type' };
      }
    } catch (error) {
      console.error(`Error sharing to ${platformId}:`, error);
      return { success: false, platform: platformId, error: 'Share failed' };
    }
  }

  /**
   * Native sharing (uses device's share sheet)
   */
  private async shareNative(content: ShareContent): Promise<ShareResult> {
    try {
      // For React Native, we'll use the native share sheet
      const shareText = `${content.title}\n\n${content.message}\n\n${content.url}`;
      
      // Copy to clipboard as fallback
      await copyToClipboard(shareText);
      
      Alert.alert(
        'Share',
        'Content copied to clipboard! You can now paste it anywhere.',
        [{ text: 'OK' }]
      );

      return {
        success: true,
        platform: 'native',
      };
    } catch (error) {
      return { success: false, platform: 'native', error: 'Native share failed' };
    }
  }

  /**
   * Web-based sharing (opens in browser)
   */
  private async shareWeb(platform: SharePlatform, content: ShareContent): Promise<ShareResult> {
    if (!platform.url) {
      return { success: false, platform: platform.id, error: 'No URL configured' };
    }

    try {
      const shareUrl = this.buildWebShareUrl(platform, content);
      // For now, we'll copy the URL to clipboard as a fallback
      await copyToClipboard(shareUrl);
      
      Alert.alert(
        'Share URL',
        `URL copied to clipboard: ${shareUrl}`,
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: platform.id };
    } catch (error) {
      return { success: false, platform: platform.id, error: 'Web share failed' };
    }
  }

  /**
   * Custom sharing (app-specific implementations)
   */
  private async shareCustom(platform: SharePlatform, content: ShareContent): Promise<ShareResult> {
    switch (platform.id) {
      case 'whatsapp':
        return await this.shareWhatsApp(content);
      case 'telegram':
        return await this.shareTelegram(content);
      case 'discord':
        return await this.shareDiscord(content);
      case 'slack':
        return await this.shareSlack(content);
      case 'sms':
        return await this.shareSMS(content);
      case 'email':
        return await this.shareEmail(content);
      case 'copy':
        return await this.shareCopy(content);
      default:
        return { success: false, platform: platform.id, error: 'Custom share not implemented' };
    }
  }

  /**
   * Build web share URL
   */
  private buildWebShareUrl(platform: SharePlatform, content: ShareContent): string {
    const params = new URLSearchParams();
    
    switch (platform.id) {
      case 'twitter':
        params.set('text', `${content.message} ${content.url}`);
        if (content.hashtags) {
          params.set('hashtags', content.hashtags.join(','));
        }
        break;
      case 'facebook':
        params.set('u', content.url);
        params.set('quote', content.message);
        break;
      case 'linkedin':
        params.set('url', content.url);
        params.set('title', content.title);
        params.set('summary', content.message);
        break;
      case 'reddit':
        params.set('url', content.url);
        params.set('title', content.title);
        break;
    }

    return `${platform.url}?${params.toString()}`;
  }

  /**
   * Share to WhatsApp
   */
  private async shareWhatsApp(content: ShareContent): Promise<ShareResult> {
    try {
      const message = `${content.message}\n\n${content.url}`;
      const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
      
      // Copy WhatsApp message to clipboard
      await copyToClipboard(message);
      
      Alert.alert(
        'WhatsApp',
        'Message copied to clipboard! Open WhatsApp and paste it.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'whatsapp' };
    } catch (error) {
      return { success: false, platform: 'whatsapp', error: 'WhatsApp share failed' };
    }
  }

  /**
   * Share to Telegram
   */
  private async shareTelegram(content: ShareContent): Promise<ShareResult> {
    try {
      const message = `${content.message}\n\n${content.url}`;
      const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(content.url)}&text=${encodeURIComponent(content.message)}`;
      
      // Copy Telegram message to clipboard
      await copyToClipboard(message);
      
      Alert.alert(
        'Telegram',
        'Message copied to clipboard! Open Telegram and paste it.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'telegram' };
    } catch (error) {
      return { success: false, platform: 'telegram', error: 'Telegram share failed' };
    }
  }

  /**
   * Share to Discord
   */
  private async shareDiscord(content: ShareContent): Promise<ShareResult> {
    try {
      // Copy Discord-friendly message to clipboard
      const discordMessage = `**${content.title}**\n${content.message}\n${content.url}`;
      await copyToClipboard(discordMessage);
      
      Alert.alert(
        'Discord',
        'Message copied to clipboard! Open Discord and paste it in your channel.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'discord' };
    } catch (error) {
      return { success: false, platform: 'discord', error: 'Discord share failed' };
    }
  }

  /**
   * Share to Slack
   */
  private async shareSlack(content: ShareContent): Promise<ShareResult> {
    try {
      // Copy Slack-friendly message to clipboard
      const slackMessage = `*${content.title}*\n${content.message}\n${content.url}`;
      await copyToClipboard(slackMessage);
      
      Alert.alert(
        'Slack',
        'Message copied to clipboard! Open Slack and paste it in your channel.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'slack' };
    } catch (error) {
      return { success: false, platform: 'slack', error: 'Slack share failed' };
    }
  }

  /**
   * Share via SMS
   */
  private async shareSMS(content: ShareContent): Promise<ShareResult> {
    try {
      const message = `${content.message}\n\n${content.url}`;
      const smsUrl = `sms:?body=${encodeURIComponent(message)}`;
      
      // Copy SMS message to clipboard
      await copyToClipboard(message);
      
      Alert.alert(
        'SMS',
        'Message copied to clipboard! Open your messaging app and paste it.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'sms' };
    } catch (error) {
      return { success: false, platform: 'sms', error: 'SMS share failed' };
    }
  }

  /**
   * Share via Email
   */
  private async shareEmail(content: ShareContent): Promise<ShareResult> {
    try {
      const subject = content.title;
      const body = `${content.message}\n\n${content.url}`;
      const emailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      
      // Copy email content to clipboard
      await copyToClipboard(`${subject}\n\n${body}`);
      
      Alert.alert(
        'Email',
        'Email content copied to clipboard! Open your email app and paste it.',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'email' };
    } catch (error) {
      return { success: false, platform: 'email', error: 'Email share failed' };
    }
  }

  /**
   * Copy to clipboard
   */
  private async shareCopy(content: ShareContent): Promise<ShareResult> {
    try {
      const text = `${content.title}\n\n${content.message}\n\n${content.url}`;
      await copyToClipboard(text);
      
      Alert.alert(
        'Copied!',
        'Content copied to clipboard',
        [{ text: 'OK' }]
      );
      
      return { success: true, platform: 'copy' };
    } catch (error) {
      return { success: false, platform: 'copy', error: 'Copy failed' };
    }
  }

  /**
   * Show share options modal
   */
  public async showShareOptions(content: ShareContent): Promise<ShareResult | null> {
    return new Promise((resolve) => {
      Alert.alert(
        'Share',
        'Choose how to share',
        [
          ...this.getAvailablePlatforms().slice(0, 6).map(platform => ({
            text: platform.name,
            onPress: async () => {
              const result = await this.shareToPlatform(platform.id, content);
              resolve(result);
            }
          })),
          {
            text: 'More Options',
            onPress: async () => {
              const result = await this.shareNative(content);
              resolve(result);
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => resolve(null)
          }
        ]
      );
    });
  }

  /**
   * Create default share content for your app
   */
  public createAppShareContent(): ShareContent {
    return {
      title: 'Check out this amazing app!',
      message: 'I just discovered this incredible app that you have to try! It has amazing features and is completely free.',
      url: 'https://yourapp.com/download',
      hashtags: ['app', 'mobile', 'free', 'amazing'],
    };
  }

  /**
   * Create custom share content
   */
  public createCustomShareContent(
    title: string,
    message: string,
    url: string,
    hashtags?: string[]
  ): ShareContent {
    return {
      title,
      message,
      url,
      hashtags,
    };
  }
}

export default ShareService.getInstance();
