import { Platform, Linking, Alert } from 'react-native';

interface RedirectOptions {
  feature: string;
  webUrl: string;
  fallbackUrl?: string;
}

class MobileRedirectService {
  private static instance: MobileRedirectService;
  private readonly WEB_BASE_URL = 'https://co-app.com'; // Replace with your actual web URL

  private constructor() {}

  public static getInstance(): MobileRedirectService {
    if (!MobileRedirectService.instance) {
      MobileRedirectService.instance = new MobileRedirectService();
    }
    return MobileRedirectService.instance;
  }

  /**
   * Check if current platform should redirect to web
   */
  public shouldRedirectToWeb(feature: string): boolean {
    return Platform.OS !== 'web' && this.isWebOnlyFeature(feature);
  }

  /**
   * Check if feature is web-only
   */
  private isWebOnlyFeature(feature: string): boolean {
    const webOnlyFeatures = [
      'zap',
      'dispense',
      'airdrop',
      'donation',
      'swap',
      'trading',
      'advanced-wallet'
    ];
    return webOnlyFeatures.includes(feature.toLowerCase());
  }

  /**
   * Get web URL for a specific feature
   */
  public getWebUrl(feature: string, params?: Record<string, string>): string {
    const baseUrls: Record<string, string> = {
      'zap': `${this.WEB_BASE_URL}/wallet?tab=zap`,
      'dispense': `${this.WEB_BASE_URL}/wallet?tab=dispense`,
      'airdrop': `${this.WEB_BASE_URL}/wallet?tab=dispense`,
      'donation': `${this.WEB_BASE_URL}/wallet?tab=dispense`,
      'swap': `${this.WEB_BASE_URL}/swap`,
      'trading': `${this.WEB_BASE_URL}/wallet?tab=portfolio`,
      'advanced-wallet': `${this.WEB_BASE_URL}/wallet`,
      'web': `${this.WEB_BASE_URL}/web`,
      'api-docs': `${this.WEB_BASE_URL}/api-docs`
    };

    let url = baseUrls[feature.toLowerCase()] || `${this.WEB_BASE_URL}/wallet`;
    
    // Add query parameters if provided
    if (params && Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(params).toString();
      url += (url.includes('?') ? '&' : '?') + queryString;
    }

    return url;
  }

  /**
   * Show redirect dialog and handle navigation
   */
  public async handleWebOnlyFeature(
    feature: string, 
    params?: Record<string, string>,
    customMessage?: string
  ): Promise<void> {
    if (Platform.OS === 'web') {
      return; // Already on web, no redirect needed
    }

    const webUrl = this.getWebUrl(feature, params);
    const featureName = this.getFeatureDisplayName(feature);
    
    const message = customMessage || 
      `${featureName} is only available on web platform for compliance and security reasons. Would you like to open the web version?`;

    Alert.alert(
      'Web Only Feature',
      message,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Open Web Version',
          onPress: () => this.openWebVersion(webUrl)
        }
      ]
    );
  }

  /**
   * Open web version in browser
   */
  private async openWebVersion(url: string): Promise<void> {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          'Unable to Open',
          'Cannot open the web version. Please visit the website manually.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error opening web version:', error);
      Alert.alert(
        'Error',
        'Failed to open web version. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Get user-friendly feature name
   */
  private getFeatureDisplayName(feature: string): string {
    const displayNames: Record<string, string> = {
      'zap': 'ZAP System',
      'dispense': 'Dispenser',
      'airdrop': 'Airdrop',
      'donation': 'Donation',
      'swap': 'Token Swap',
      'trading': 'Trading',
      'advanced-wallet': 'Advanced Wallet',
      'web': 'Web Interface',
      'api-docs': 'API Documentation'
    };

    return displayNames[feature.toLowerCase()] || 'This Feature';
  }

  /**
   * Handle wallet tab redirects
   */
  public async handleWalletTabRedirect(tab: string, walletAddress?: string): Promise<void> {
    const params = walletAddress ? { address: walletAddress } : undefined;
    await this.handleWebOnlyFeature(tab, params);
  }

  /**
   * Handle donation redirect with specific parameters
   */
  public async handleDonationRedirect(
    recipientAddress?: string,
    recipientName?: string,
    amount?: number,
    token?: string
  ): Promise<void> {
    const params: Record<string, string> = {};
    
    if (recipientAddress) params.recipient = recipientAddress;
    if (recipientName) params.name = recipientName;
    if (amount) params.amount = amount.toString();
    if (token) params.token = token;

    await this.handleWebOnlyFeature('donation', params);
  }

  /**
   * Handle ZAP redirect with specific parameters
   */
  public async handleZapRedirect(
    token?: string,
    amount?: number,
    action?: 'zap-in' | 'zap-out' | 'enchant'
  ): Promise<void> {
    const params: Record<string, string> = {};
    
    if (token) params.token = token;
    if (amount) params.amount = amount.toString();
    if (action) params.action = action;

    await this.handleWebOnlyFeature('zap', params);
  }
}

export default MobileRedirectService.getInstance();
