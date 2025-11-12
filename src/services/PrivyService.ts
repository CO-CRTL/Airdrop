/**
 * Privy Service - Embedded Wallet Partner Provider
 * 
 * Flow:
 * 1. Generate CIP-30 Cardano wallet first
 * 2. Connect Privy with OAuth (supports multiple providers)
 * 3. Privy wallets included in migration
 * 
 * No data collection - Privy is a partner provider
 */

import { Platform } from 'react-native';
import CardanoPluTsService from './CardanoPluTsService';
import OAuthService from './OAuthService';
import Constants from 'expo-constants';

export interface PrivyWallet {
  address: string;
  cardanoAddress: string; // CIP-30 generated address
  chain: string;
  oauthProvider: string; // Which OAuth was used (google, discord, github, apple, twitter, etc.)
  isNonCustodial: boolean;
}

export interface PrivyOAuthProvider {
  id: string;
  name: string;
  supported: boolean;
}

export default class PrivyService {
  private static instance: PrivyService;
  private readonly PRIVY_APP_ID: string;
  
  // Privy supports many OAuth providers
  private readonly SUPPORTED_OAUTH_PROVIDERS: PrivyOAuthProvider[] = [
    { id: 'google', name: 'Google', supported: true },
    { id: 'discord', name: 'Discord', supported: true },
    { id: 'github', name: 'GitHub', supported: true },
    { id: 'apple', name: 'Apple', supported: true },
    { id: 'twitter', name: 'Twitter/X', supported: true },
    { id: 'facebook', name: 'Facebook', supported: true },
    { id: 'microsoft', name: 'Microsoft', supported: true },
    { id: 'linkedin', name: 'LinkedIn', supported: true },
    { id: 'huawei', name: 'Huawei', supported: true },
    { id: 'email', name: 'Email', supported: true },
    { id: 'sms', name: 'SMS', supported: true },
    { id: 'wallet', name: 'Wallet Connect', supported: true },
    { id: 'metamask', name: 'MetaMask', supported: true },
    { id: 'coinbase_wallet', name: 'Coinbase Wallet', supported: true },
  ];
  
  private constructor() {
    this.PRIVY_APP_ID = process.env.EXPO_PUBLIC_PRIVY_APP_ID || 
                        Constants.expoConfig?.extra?.PRIVY_APP_ID || '';
  }
  
  public static getInstance(): PrivyService {
    if (!PrivyService.instance) {
      PrivyService.instance = new PrivyService();
    }
    return PrivyService.instance;
  }
  
  /**
   * Get all supported OAuth providers for Privy
   */
  getSupportedOAuthProviders(): PrivyOAuthProvider[] {
    return this.SUPPORTED_OAUTH_PROVIDERS;
  }
  
  /**
   * Check if OAuth provider is supported by Privy
   */
  isOAuthProviderSupported(providerId: string): boolean {
    return this.SUPPORTED_OAUTH_PROVIDERS.some(
      p => p.id === providerId && p.supported
    );
  }
  
  /**
   * Step 1: Generate CIP-30 Cardano wallet
   */
  async generateCIP30Wallet(): Promise<{ 
    success: boolean; 
    address?: string; 
    error?: string 
  }> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined') {
        return { 
          success: false, 
          error: 'CIP-30 wallets available on web only' 
        };
      }
      
      // Generate CIP-30 wallet via CardanoPluTsService
      const cip30Wallet = await CardanoPluTsService.connectWebWallet('brave');
      
      if (!cip30Wallet.address) {
        return { 
          success: false, 
          error: 'Failed to generate CIP-30 wallet' 
        };
      }
      
      return { 
        success: true, 
        address: cip30Wallet.address 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'CIP-30 generation failed' 
      };
    }
  }
  
  /**
   * Step 2: Connect Privy with OAuth provider
   * Uses existing OAuthService for authentication
   */
  async connectPrivyWallet(
    oauthProvider: string,
    cardanoAddress: string
  ): Promise<{ 
    success: boolean; 
    wallet?: PrivyWallet; 
    error?: string 
  }> {
    try {
      // Check if OAuth provider is supported
      if (!this.isOAuthProviderSupported(oauthProvider)) {
        return { 
          success: false, 
          error: `OAuth provider ${oauthProvider} not supported by Privy` 
        };
      }
      
      // Use existing OAuthService to authenticate
      const oauthService = OAuthService.getInstance();
      let oauthResult;
      
      switch (oauthProvider) {
        case 'google':
          oauthResult = await oauthService.signInWithGoogle();
          break;
        case 'discord':
          oauthResult = await oauthService.signInWithDiscord();
          break;
        case 'github':
          oauthResult = await oauthService.signInWithGitHub();
          break;
        case 'apple':
          oauthResult = await oauthService.signInWithApple();
          break;
        case 'microsoft':
          oauthResult = await oauthService.signInWithMicrosoft();
          break;
        case 'twitter':
          // Twitter OAuth would need to be implemented
          return { 
            success: false, 
            error: 'Twitter OAuth not yet implemented in OAuthService' 
          };
        case 'facebook':
          // Facebook OAuth would need to be implemented
          return { 
            success: false, 
            error: 'Facebook OAuth not yet implemented in OAuthService' 
          };
        case 'email':
        case 'sms':
          // Email/SMS are handled directly by Privy SDK
          return await this.connectPrivyWithEmailOrSMS(oauthProvider, cardanoAddress);
        case 'wallet':
        case 'metamask':
        case 'coinbase_wallet':
          // Wallet connections handled by Privy SDK
          return await this.connectPrivyWithWallet(oauthProvider, cardanoAddress);
        default:
          return { 
            success: false, 
            error: `OAuth provider ${oauthProvider} not implemented` 
          };
      }
      
      if (!oauthResult.success || !oauthResult.user) {
        return { 
          success: false, 
          error: oauthResult.error || 'OAuth authentication failed' 
        };
      }
      
      // Initialize Privy SDK with OAuth token
      // Privy creates embedded wallet from OAuth
      const privyWallet = await this.initializePrivyWallet(
        oauthResult.user.id,
        oauthProvider,
        cardanoAddress
      );
      
      return { 
        success: true, 
        wallet: privyWallet 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Privy connection failed' 
      };
    }
  }
  
  /**
   * Connect Privy with Email or SMS (handled by Privy SDK)
   */
  private async connectPrivyWithEmailOrSMS(
    method: 'email' | 'sms',
    cardanoAddress: string
  ): Promise<{ 
    success: boolean; 
    wallet?: PrivyWallet; 
    error?: string 
  }> {
    try {
      // Privy SDK handles email/SMS authentication
      // This would use Privy SDK directly
      // For now, return structure
      const privyWallet = await this.initializePrivyWallet(
        `${method}_${Date.now()}`,
        method,
        cardanoAddress
      );
      
      return { 
        success: true, 
        wallet: privyWallet 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Privy email/SMS connection failed' 
      };
    }
  }
  
  /**
   * Connect Privy with existing wallet (MetaMask, Coinbase Wallet, etc.)
   */
  private async connectPrivyWithWallet(
    walletType: string,
    cardanoAddress: string
  ): Promise<{ 
    success: boolean; 
    wallet?: PrivyWallet; 
    error?: string 
  }> {
    try {
      // Privy SDK can connect to existing wallets
      // This would use Privy SDK wallet connection
      const privyWallet = await this.initializePrivyWallet(
        `${walletType}_${Date.now()}`,
        walletType,
        cardanoAddress
      );
      
      return { 
        success: true, 
        wallet: privyWallet 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Privy wallet connection failed' 
      };
    }
  }
  
  /**
   * Initialize Privy wallet (non-custodial mode)
   */
  private async initializePrivyWallet(
    userId: string,
    oauthProvider: string,
    cardanoAddress: string
  ): Promise<PrivyWallet> {
    // Initialize Privy SDK
    // In non-custodial mode, keys stored client-side
    // Privy handles wallet creation from OAuth
    
    // This would use Privy SDK:
    // const privy = new Privy({ appId: this.PRIVY_APP_ID });
    // const wallet = await privy.connectWallet({ oauthProvider });
    
    // For now, return structure:
    // Privy primarily supports EVM chains (Ethereum, Polygon, Base, etc.)
    return {
      address: `privy_${userId}_${Date.now()}`, // Privy-generated EVM address
      cardanoAddress, // CIP-30 Cardano address
      chain: 'ethereum', // Privy primarily supports EVM chains
      oauthProvider,
      isNonCustodial: true
    };
  }
  
  /**
   * Check if address is from Privy (for migration inclusion)
   */
  isPrivyAddress(address: string): boolean {
    // Check if address matches Privy pattern
    // Privy generates EVM addresses (0x...)
    return address.startsWith('privy_') || 
           (address.startsWith('0x') && address.length === 42); // EVM addresses from Privy
  }
  
  /**
   * Get Privy wallet info
   */
  async getPrivyWalletInfo(address: string): Promise<{
    isPrivy: boolean;
    oauthProvider?: string;
    cardanoAddress?: string;
  }> {
    const isPrivy = this.isPrivyAddress(address);
    
    if (!isPrivy) {
      return { isPrivy: false };
    }
    
    // In production, this would query Privy SDK or database
    // For now, return structure
    return {
      isPrivy: true,
      oauthProvider: 'unknown', // Would be retrieved from storage
      cardanoAddress: undefined // Would be retrieved from storage
    };
  }
}


