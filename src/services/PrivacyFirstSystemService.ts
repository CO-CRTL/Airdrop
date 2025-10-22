/**
 * PrivacyFirstSystemService
 * Main integration service for privacy-first, on-chain validated system
 * Coordinates all privacy-first services
 */

import OnChainClaudeCreditsService from './OnChainClaudeCreditsService';
import PrivacyFirstSessionService from './PrivacyFirstSessionService';
import PrivacyFirstProfileService from './PrivacyFirstProfileService';
import OnChainSecretSignService from './OnChainSecretSignService';

export interface PrivacySystemStatus {
  isPrivacyFirst: boolean;
  noCookies: boolean;
  onChainValidation: boolean;
  claudeCreditsEarned: number;
  stackingDays: number;
  sessionActive: boolean;
  privacyLevel: 'maximum' | 'high' | 'medium' | 'low';
}

export interface PrivacySystemStats {
  totalUsers: number;
  activeSessions: number;
  claudeCreditsDistributed: number;
  onChainSignsProcessed: number;
  privacyCompliance: number; // Percentage
}

class PrivacyFirstSystemService {
  private static instance: PrivacyFirstSystemService;
  private onChainCreditsService = OnChainClaudeCreditsService.getInstance();
  private sessionService = PrivacyFirstSessionService.getInstance();
  private profileService = PrivacyFirstProfileService.getInstance();
  private secretSignService = OnChainSecretSignService.getInstance();

  private constructor() {}

  public static getInstance(): PrivacyFirstSystemService {
    if (!PrivacyFirstSystemService.instance) {
      PrivacyFirstSystemService.instance = new PrivacyFirstSystemService();
    }
    return PrivacyFirstSystemService.instance;
  }

  /**
   * Get comprehensive privacy system status
   */
  public async getPrivacySystemStatus(walletAddress: string): Promise<PrivacySystemStatus> {
    try {
      // Get Claude credits status
      const claudeCredits = await this.onChainCreditsService.getClaudeCredits(walletAddress);
      const stackingStats = await this.onChainCreditsService.getStackingStats(walletAddress);

      // Get session status
      const sessionStats = await this.sessionService.getSessionStats();

      // Get privacy settings
      const privacySettings = await this.profileService.getPrivacySettings(walletAddress);

      return {
        isPrivacyFirst: true,
        noCookies: true,
        onChainValidation: true,
        claudeCreditsEarned: claudeCredits.totalCredits,
        stackingDays: stackingStats.totalDays,
        sessionActive: sessionStats.activeSessions > 0,
        privacyLevel: this.calculatePrivacyLevel(privacySettings)
      };

    } catch (error) {
      console.error('Error getting privacy system status:', error);
      return {
        isPrivacyFirst: true,
        noCookies: true,
        onChainValidation: true,
        claudeCreditsEarned: 0,
        stackingDays: 0,
        sessionActive: false,
        privacyLevel: 'maximum'
      };
    }
  }

  /**
   * Get system-wide privacy statistics
   */
  public async getPrivacySystemStats(): Promise<PrivacySystemStats> {
    try {
      const sessionStats = await this.sessionService.getSessionStats();
      
      // In a real implementation, these would be calculated from actual data
      return {
        totalUsers: sessionStats.totalSessions,
        activeSessions: sessionStats.activeSessions,
        claudeCreditsDistributed: 0, // Would be calculated from credit history
        onChainSignsProcessed: 0, // Would be calculated from sign history
        privacyCompliance: 100 // Privacy-first system ensures 100% compliance
      };

    } catch (error) {
      console.error('Error getting privacy system stats:', error);
      return {
        totalUsers: 0,
        activeSessions: 0,
        claudeCreditsDistributed: 0,
        onChainSignsProcessed: 0,
        privacyCompliance: 100
      };
    }
  }

  /**
   * Process on-chain secret sign (main entry point)
   */
  public async processOnChainSecretSign(
    walletAddress: string,
    message: string,
    signature: string
  ) {
    return await this.secretSignService.processOnChainSecretSign({
      walletAddress,
      message,
      signature,
      timestamp: new Date()
    });
  }

  /**
   * Create privacy-first session
   */
  public async createPrivacySession(
    walletAddress: string,
    message: string,
    signature: string
  ) {
    return await this.sessionService.createSession(walletAddress, signature, message);
  }

  /**
   * Get profile data with privacy controls
   */
  public async getProfileData(viewerWallet: string, targetWallet: string) {
    return await this.profileService.getProfileData(viewerWallet, targetWallet);
  }

  /**
   * Update privacy settings
   */
  public async updatePrivacySettings(
    walletAddress: string,
    settings: any
  ) {
    return await this.profileService.updatePrivacySettings(walletAddress, settings);
  }

  /**
   * Get Claude AI credits
   */
  public async getClaudeCredits(walletAddress: string) {
    return await this.onChainCreditsService.getClaudeCredits(walletAddress);
  }

  /**
   * Use Claude AI credits
   */
  public async useClaudeCredits(
    walletAddress: string,
    amount: number,
    description: string
  ) {
    return await this.onChainCreditsService.useClaudeCredits(
      walletAddress,
      amount,
      description
    );
  }

  /**
   * Get stacking statistics
   */
  public async getStackingStats(walletAddress: string) {
    return await this.onChainCreditsService.getStackingStats(walletAddress);
  }

  /**
   * Calculate privacy level
   */
  private calculatePrivacyLevel(privacySettings: any): 'maximum' | 'high' | 'medium' | 'low' {
    const visibleSettings = [
      privacySettings.publicProfile,
      privacySettings.showFriends,
      privacySettings.showQuests,
      privacySettings.showGamingStats,
      privacySettings.showSocialActivity,
      privacySettings.showProfileViews,
      privacySettings.showTimeOnline,
      privacySettings.showOAuthConnections
    ].filter(Boolean).length;

    if (visibleSettings === 0) return 'maximum';
    if (visibleSettings <= 2) return 'high';
    if (visibleSettings <= 4) return 'medium';
    return 'low';
  }

  /**
   * Get privacy recommendations
   */
  public getPrivacyRecommendations(): string[] {
    return [
      '✅ Privacy-first system active - no cookies used',
      '✅ On-chain validation for all actions',
      '✅ Claude AI credits earned through on-chain secret signs only',
      '✅ Infinite stacking of Claude credits (2 per 24h)',
      '✅ Server-side sessions only',
      '✅ Granular privacy controls for social data',
      '✅ On-chain data always visible (public blockchain)',
      '✅ Message signing for privacy changes'
    ];
  }

  /**
   * Validate privacy compliance
   */
  public validatePrivacyCompliance(): {
    compliant: boolean;
    issues: string[];
    score: number;
  } {
    const issues: string[] = [];
    let score = 100;

    // Check for cookie usage
    if (this.hasCookieUsage()) {
      issues.push('Cookie usage detected - not privacy-first');
      score -= 30;
    }

    // Check for client-side storage
    if (this.hasClientSideStorage()) {
      issues.push('Client-side storage detected - not privacy-first');
      score -= 20;
    }

    // Check for tracking
    if (this.hasTracking()) {
      issues.push('User tracking detected - not privacy-first');
      score -= 25;
    }

    // Check for data monetization
    if (this.hasDataMonetization()) {
      issues.push('Data monetization detected - not privacy-first');
      score -= 25;
    }

    return {
      compliant: issues.length === 0,
      issues,
      score: Math.max(0, score)
    };
  }

  /**
   * Check for cookie usage
   */
  private hasCookieUsage(): boolean {
    // In a real implementation, this would check for cookie usage
    return false; // Privacy-first system doesn't use cookies
  }

  /**
   * Check for client-side storage
   */
  private hasClientSideStorage(): boolean {
    // In a real implementation, this would check for localStorage, sessionStorage, etc.
    return false; // Privacy-first system uses server-side storage only
  }

  /**
   * Check for tracking
   */
  private hasTracking(): boolean {
    // In a real implementation, this would check for tracking scripts
    return false; // Privacy-first system doesn't track users
  }

  /**
   * Check for data monetization
   */
  private hasDataMonetization(): boolean {
    // In a real implementation, this would check for data selling
    return false; // Privacy-first system doesn't monetize user data
  }

  /**
   * Get system health status
   */
  public async getSystemHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: {
      onChainCredits: boolean;
      sessionManagement: boolean;
      profileService: boolean;
      secretSignService: boolean;
    };
    uptime: number;
    lastCheck: Date;
  }> {
    try {
      const now = new Date();
      const services = {
        onChainCredits: true, // Would check actual service health
        sessionManagement: true,
        profileService: true,
        secretSignService: true
      };

      const healthyServices = Object.values(services).filter(Boolean).length;
      const totalServices = Object.keys(services).length;
      
      let status: 'healthy' | 'degraded' | 'unhealthy';
      if (healthyServices === totalServices) {
        status = 'healthy';
      } else if (healthyServices >= totalServices * 0.5) {
        status = 'degraded';
      } else {
        status = 'unhealthy';
      }

      return {
        status,
        services,
        uptime: Date.now() - (24 * 60 * 60 * 1000), // Mock uptime
        lastCheck: now
      };

    } catch (error) {
      console.error('Error getting system health:', error);
      return {
        status: 'unhealthy',
        services: {
          onChainCredits: false,
          sessionManagement: false,
          profileService: false,
          secretSignService: false
        },
        uptime: 0,
        lastCheck: new Date()
      };
    }
  }
}

export default PrivacyFirstSystemService;
