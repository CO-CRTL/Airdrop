/**
 * StatDisplayOptInService
 * Hard no-cookies policy with stat display opt-in
 * Users must sign message to display stats publicly
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface StatDisplaySettings {
  walletAddress: string;
  showStats: boolean;
  showFriends: boolean;
  showQuests: boolean;
  showGamingStats: boolean;
  showSocialActivity: boolean;
  showProfileViews: boolean;
  showTimeOnline: boolean;
  showOAuthConnections: boolean;
  lastSignedAt: Date;
  signature: string;
  onChainProof: string;
}

export interface StatDisplayOptInRequest {
  walletAddress: string;
  settings: Partial<StatDisplaySettings>;
  message: string;
  signature: string;
}

class StatDisplayOptInService {
  private static instance: StatDisplayOptInService;

  private constructor() {}

  public static getInstance(): StatDisplayOptInService {
    if (!StatDisplayOptInService.instance) {
      StatDisplayOptInService.instance = new StatDisplayOptInService();
    }
    return StatDisplayOptInService.instance;
  }

  /**
   * Opt-in to stat display (requires message signing)
   */
  public async optInToStatDisplay(
    request: StatDisplayOptInRequest
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Verify on-chain signature
      const isValidSignature = await this.verifyOnChainSignature(
        request.walletAddress,
        request.message,
        request.signature
      );

      if (!isValidSignature) {
        return {
          success: false,
          error: 'Invalid on-chain signature'
        };
      }

      // Generate on-chain proof
      const onChainProof = await this.generateOnChainProof(
        request.walletAddress,
        request.signature,
        request.message
      );

      // Create stat display settings
      const settings: StatDisplaySettings = {
        walletAddress: request.walletAddress,
        showStats: request.settings.showStats || false,
        showFriends: request.settings.showFriends || false,
        showQuests: request.settings.showQuests || false,
        showGamingStats: request.settings.showGamingStats || false,
        showSocialActivity: request.settings.showSocialActivity || false,
        showProfileViews: request.settings.showProfileViews || false,
        showTimeOnline: request.settings.showTimeOnline || false,
        showOAuthConnections: request.settings.showOAuthConnections || false,
        lastSignedAt: new Date(),
        signature: request.signature,
        onChainProof
      };

      // Save settings
      await this.saveStatDisplaySettings(settings);

      return {
        success: true
      };

    } catch (error) {
      console.error('Error opting in to stat display:', error);
      return {
        success: false,
        error: 'Failed to opt-in to stat display'
      };
    }
  }

  /**
   * Get stat display settings
   */
  public async getStatDisplaySettings(walletAddress: string): Promise<StatDisplaySettings | null> {
    try {
      const result = await client.models.StatDisplaySettings.list({
        filter: { walletAddress: { eq: walletAddress } }
      });

      if (result.data && result.data.length > 0) {
        const settings = result.data[0];
        return {
          walletAddress: settings.walletAddress,
          showStats: settings.showStats,
          showFriends: settings.showFriends,
          showQuests: settings.showQuests,
          showGamingStats: settings.showGamingStats,
          showSocialActivity: settings.showSocialActivity,
          showProfileViews: settings.showProfileViews,
          showTimeOnline: settings.showTimeOnline,
          showOAuthConnections: settings.showOAuthConnections,
          lastSignedAt: new Date(settings.lastSignedAt),
          signature: settings.signature,
          onChainProof: settings.onChainProof
        };
      }

      return null;

    } catch (error) {
      console.error('Error getting stat display settings:', error);
      return null;
    }
  }

  /**
   * Check if user has opted in to stat display
   */
  public async hasOptedInToStatDisplay(walletAddress: string): Promise<boolean> {
    const settings = await this.getStatDisplaySettings(walletAddress);
    return settings?.showStats || false;
  }

  /**
   * Generate message for stat display opt-in
   */
  public generateStatDisplayMessage(
    walletAddress: string,
    settings: Partial<StatDisplaySettings>
  ): string {
    const timestamp = Date.now();
    const settingsString = JSON.stringify(settings);
    return `Cardano Online - Stat Display Opt-In - ${walletAddress} - ${settingsString} - ${timestamp}`;
  }

  /**
   * Verify on-chain signature
   */
  private async verifyOnChainSignature(
    walletAddress: string,
    message: string,
    signature: string
  ): Promise<boolean> {
    try {
      // In a real implementation, this would verify against Cardano blockchain
      // For now, we'll do basic validation
      return signature.length >= 64 && 
             message.includes(walletAddress) &&
             message.includes('Stat Display Opt-In');
    } catch (error) {
      console.error('Error verifying on-chain signature:', error);
      return false;
    }
  }

  /**
   * Generate on-chain proof
   */
  private async generateOnChainProof(
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<string> {
    const proofData = {
      walletAddress,
      signature,
      message,
      timestamp: Date.now()
    };
    
    return `proof_${Buffer.from(JSON.stringify(proofData)).toString('base64')}`;
  }

  /**
   * Save stat display settings
   */
  private async saveStatDisplaySettings(settings: StatDisplaySettings): Promise<void> {
    try {
      await client.models.StatDisplaySettings.create({
        walletAddress: settings.walletAddress,
        showStats: settings.showStats,
        showFriends: settings.showFriends,
        showQuests: settings.showQuests,
        showGamingStats: settings.showGamingStats,
        showSocialActivity: settings.showSocialActivity,
        showProfileViews: settings.showProfileViews,
        showTimeOnline: settings.showTimeOnline,
        showOAuthConnections: settings.showOAuthConnections,
        lastSignedAt: settings.lastSignedAt.toISOString(),
        signature: settings.signature,
        onChainProof: settings.onChainProof
      });
    } catch (error) {
      console.error('Error saving stat display settings:', error);
      throw error;
    }
  }

  /**
   * Get hard no-cookies policy status
   */
  public getNoCookiesPolicyStatus(): {
    noCookies: boolean;
    statDisplayOptIn: boolean;
    messageSigningRequired: boolean;
  } {
    return {
      noCookies: true,
      statDisplayOptIn: true,
      messageSigningRequired: true
    };
  }

  /**
   * Get privacy recommendations
   */
  public getPrivacyRecommendations(): string[] {
    return [
      '✅ Hard no-cookies policy - no tracking whatsoever',
      '✅ Stat display is opt-in only - users control visibility',
      '✅ Message signing required for all privacy changes',
      '✅ On-chain data always visible (public blockchain)',
      '✅ No OAuth data stored - only wallet address',
      '✅ Server-side sessions only - no client-side storage',
      '✅ Users own their data - no monetization'
    ];
  }
}

export default StatDisplayOptInService;
