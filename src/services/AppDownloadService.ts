/**
 * App Download Service
 * Cross-platform download links for apps
 * Appstores: iOS, Android, AWS, Windows Download: Linux, Windows, Apple
 * Play now: Open in browser
 */

export interface DownloadLink {
  platform: 'ios' | 'android' | 'aws' | 'windows' | 'linux' | 'apple' | 'browser';
  type: 'appstore' | 'download' | 'play_now';
  url: string;
  label: string;
  available: boolean;
}

export interface AppDownloadInfo {
  appId: string;
  appName: string;
  downloadLinks: DownloadLink[];
  onChainRewards?: boolean; // If browser play has on-chain rewards
  requiresPayment?: boolean;
  price?: number;
  cloudComputeCost?: number; // If creator needs to cover cloud compute
}

class AppDownloadService {
  private static instance: AppDownloadService;
  private appDownloads: Map<string, AppDownloadInfo> = new Map();

  private constructor() {}

  public static getInstance(): AppDownloadService {
    if (!AppDownloadService.instance) {
      AppDownloadService.instance = new AppDownloadService();
    }
    return AppDownloadService.instance;
  }

  /**
   * Get download links for an app
   */
  public getDownloadLinks(appId: string): AppDownloadInfo | null {
    return this.appDownloads.get(appId) || null;
  }

  /**
   * Set download links for an app
   */
  public setDownloadLinks(appId: string, info: AppDownloadInfo): void {
    this.appDownloads.set(appId, info);
  }

  /**
   * Generate default download links structure
   */
  public generateDownloadLinks(appId: string, appName: string): AppDownloadInfo {
    const links: DownloadLink[] = [
      {
        platform: 'ios',
        type: 'appstore',
        url: `https://apps.apple.com/app/${appId}`,
        label: 'Download on App Store',
        available: true,
      },
      {
        platform: 'android',
        type: 'appstore',
        url: `https://play.google.com/store/apps/details?id=${appId}`,
        label: 'Get it on Google Play',
        available: true,
      },
      {
        platform: 'windows',
        type: 'download',
        url: `https://download.example.com/${appId}/windows`,
        label: 'Download for Windows',
        available: true,
      },
      {
        platform: 'linux',
        type: 'download',
        url: `https://download.example.com/${appId}/linux`,
        label: 'Download for Linux',
        available: true,
      },
      {
        platform: 'apple',
        type: 'download',
        url: `https://download.example.com/${appId}/macos`,
        label: 'Download for macOS',
        available: true,
      },
      {
        platform: 'browser',
        type: 'play_now',
        url: `https://app.example.com/${appId}`,
        label: 'Play Now in Browser',
        available: true,
      },
    ];

    return {
      appId,
      appName,
      downloadLinks: links,
      onChainRewards: true,
      requiresPayment: false,
    };
  }

  /**
   * Open download link
   */
  public async openDownloadLink(link: DownloadLink): Promise<boolean> {
    if (!link.available) {
      return false;
    }

    try {
      const { Linking } = await import('react-native');
      const canOpen = await Linking.canOpenURL(link.url);
      if (canOpen) {
        await Linking.openURL(link.url);
        return true;
      }
    } catch (error) {
      console.error('Error opening download link:', error);
    }

    return false;
  }
}

export default AppDownloadService.getInstance();












