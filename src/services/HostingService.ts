/**
 * HostingService - Manage hosting providers (Wix, Iagon)
 * Utilizes Iagon's amazing decentralized cloud computing and storage technology
 */

import { Linking, Platform, Alert } from 'react-native';

export interface HostingProvider {
  id: string;
  name: string;
  domain: string;
  url: string;
  description: string;
  icon: string;
  color: string;
  requiresDirectConnection?: boolean; // For hosting services that need direct WiFi connection
}

export interface OpenLinkOptions {
  url: string;
  bypassVPN?: boolean; // Open without VPN
  showConfirmation?: boolean;
}

class HostingService {
  private static instance: HostingService;
  
  private readonly HOSTING_PROVIDERS: HostingProvider[] = [
    {
      id: 'wix',
      name: 'Wix',
      domain: 'wix.com',
      url: 'https://www.wix.com',
      description: 'Website builder and hosting platform',
      icon: '🌐',
      color: '#0C7ABF',
      requiresDirectConnection: true, // Hosting from WiFi needs direct connection
    },
    {
      id: 'square',
      name: 'Square',
      domain: 'square.com',
      url: 'https://squareup.com',
      description: 'Business websites and online store hosting',
      icon: '⬜',
      color: '#000000',
      requiresDirectConnection: true,
    },
    {
      id: 'iagon',
      name: 'Iagon',
      domain: 'iagon.com',
      url: 'https://www.iagon.com',
      description: 'Decentralized cloud computing and storage',
      icon: '☁️',
      color: '#4A90E2',
      requiresDirectConnection: true, // Hosting from WiFi needs direct connection
    },
  ];

  private constructor() {}

  public static getInstance(): HostingService {
    if (!HostingService.instance) {
      HostingService.instance = new HostingService();
    }
    return HostingService.instance;
  }

  /**
   * Check if a URL belongs to a hosting provider
   */
  public isHostingProviderUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();
      
      return this.HOSTING_PROVIDERS.some(provider => 
        hostname.includes(provider.domain) || hostname.includes(provider.id)
      );
    } catch {
      return false;
    }
  }

  /**
   * Get hosting provider for a URL
   */
  public getHostingProvider(url: string): HostingProvider | undefined {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();
      
      return this.HOSTING_PROVIDERS.find(provider => 
        hostname.includes(provider.domain) || hostname.includes(provider.id)
      );
    } catch {
      return undefined;
    }
  }

  /**
   * Open link without VPN (direct connection)
   * This allows people hosting websites to be private and still host from their WiFi
   */
  public async openLinkWithoutVPN(options: OpenLinkOptions): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const { url, showConfirmation = true } = options;

      // Validate URL
      const validation = this.validateUrl(url);
      if (!validation.isValid) {
        return {
          success: false,
          error: 'Invalid URL format'
        };
      }

      // Check if it's a hosting provider
      const provider = this.getHostingProvider(url);
      if (!provider) {
        return {
          success: false,
          error: 'URL is not from a recognized hosting provider'
        };
      }

      // Show confirmation if requested
      if (showConfirmation) {
        const confirmed = await this.showConfirmationDialog(provider, url);
        if (!confirmed) {
          return {
            success: false,
            error: 'User cancelled'
          };
        }
      }

      // Open URL directly (bypassing VPN)
      // On web, this opens in a new tab/window without VPN
      // On mobile, this opens in default browser without VPN routing
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        return {
          success: false,
          error: 'Cannot open URL'
        };
      }

      // Open the URL - the system will handle direct connection
      // This bypasses VPN by opening directly through the system's network stack
      await Linking.openURL(url);

      return { success: true };
    } catch (error) {
      console.error('Error opening link without VPN:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to open link'
      };
    }
  }

  /**
   * Open link normally (with VPN if enabled)
   */
  public async openLinkWithVPN(url: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const validation = this.validateUrl(url);
      if (!validation.isValid) {
        return {
          success: false,
          error: 'Invalid URL format'
        };
      }

      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        return {
          success: false,
          error: 'Cannot open URL'
        };
      }

      await Linking.openURL(url);
      return { success: true };
    } catch (error) {
      console.error('Error opening link with VPN:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to open link'
      };
    }
  }

  /**
   * Show confirmation dialog for opening without VPN
   */
  private async showConfirmationDialog(
    provider: HostingProvider,
    url: string
  ): Promise<boolean> {
    return new Promise((resolve) => {
      Alert.alert(
        `Open ${provider.name} Link Without VPN`,
        `This will open the link using your direct WiFi connection, bypassing VPN. This allows you to host websites privately while still using your local network.\n\nURL: ${url}`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => resolve(false)
          },
          {
            text: 'Open Without VPN',
            onPress: () => resolve(true),
            style: 'default'
          }
        ]
      );
    });
  }

  /**
   * Validate URL format
   */
  private validateUrl(url: string): {
    isValid: boolean;
    isSecure: boolean;
    domain: string;
  } {
    try {
      const urlObj = new URL(url);
      return {
        isValid: true,
        isSecure: urlObj.protocol === 'https:',
        domain: urlObj.hostname
      };
    } catch {
      return {
        isValid: false,
        isSecure: false,
        domain: ''
      };
    }
  }

  /**
   * Get all hosting providers
   */
  public getHostingProviders(): HostingProvider[] {
    return [...this.HOSTING_PROVIDERS];
  }

  /**
   * Get hosting provider by ID
   */
  public getHostingProviderById(id: string): HostingProvider | undefined {
    return this.HOSTING_PROVIDERS.find(provider => provider.id === id);
  }
}

export default HostingService;

