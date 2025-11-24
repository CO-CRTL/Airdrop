/**
 * Smart Referral Service
 * Only gives referrals when someone is reaching out and trying something new outside their circle
 * Fills referrals on all connected OAuths to their friend
 */

export interface ReferralContext {
  referrerUserId: string;
  referredUserId: string;
  provider: string;
  action: 'signup' | 'login' | 'purchase' | 'subscription';
  isOutsideCircle: boolean; // Determined by social graph analysis
  connectedOAuths: string[]; // All OAuth providers connected by referrer
}

export interface ReferralResult {
  success: boolean;
  referralCodes: Map<string, string>; // provider -> referralCode
  appliedToOAuths: string[];
  error?: string;
}

class SmartReferralService {
  private static instance: SmartReferralService;
  private userCircles: Map<string, Set<string>> = new Map(); // userId -> Set of friend/user IDs in circle

  private constructor() {}

  public static getInstance(): SmartReferralService {
    if (!SmartReferralService.instance) {
      SmartReferralService.instance = new SmartReferralService();
    }
    return SmartReferralService.instance;
  }

  /**
   * Check if user is outside referrer's circle
   */
  public async isOutsideCircle(referrerUserId: string, referredUserId: string): Promise<boolean> {
    // Get referrer's circle (friends, connections, etc.)
    const referrerCircle = this.userCircles.get(referrerUserId) || new Set();
    
    // Check if referred user is in the circle
    const isInCircle = referrerCircle.has(referredUserId);
    
    // Also check social graph (would integrate with social service)
    // For now, return true if not in immediate circle
    return !isInCircle;
  }

  /**
   * Apply referral codes to all connected OAuths
   */
  public async applyReferralToOAuths(context: ReferralContext): Promise<ReferralResult> {
    // Only apply if outside circle
    if (!context.isOutsideCircle) {
      return {
        success: false,
        referralCodes: new Map(),
        appliedToOAuths: [],
        error: 'User is within referrer\'s circle - no referral applied',
      };
    }

    const referralCodes = new Map<string, string>();
    const appliedToOAuths: string[] = [];

    try {
      // Get referrer's referral codes for all connected OAuths
      const ReferralCodeService = (await import('./ReferralCodeService')).default;
      
      for (const provider of context.connectedOAuths) {
        try {
          const referralCode = await ReferralCodeService.getReferralCode(
            context.referrerUserId,
            provider
          );

          if (referralCode) {
            referralCodes.set(provider, referralCode.referralCode);
            
            // Apply referral code to referred user's OAuth connection
            await this.applyReferralToUser(context.referredUserId, provider, referralCode.referralCode);
            appliedToOAuths.push(provider);
          }
        } catch (error) {
          console.error(`Failed to apply referral for ${provider}:`, error);
        }
      }

      return {
        success: true,
        referralCodes,
        appliedToOAuths,
      };
    } catch (error) {
      return {
        success: false,
        referralCodes: new Map(),
        appliedToOAuths: [],
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Apply referral code to user's OAuth connection
   */
  private async applyReferralToUser(
    userId: string,
    provider: string,
    referralCode: string
  ): Promise<void> {
    // Would integrate with OAuth service to apply referral code
    // This would happen when user connects to the OAuth provider
    const OAuthService = (await import('./OAuthService')).default;
    
    // Store referral code for when user connects to this provider
    // Would use a service to queue referral codes for future OAuth connections
  }

  /**
   * Process referral when user tries something new
   */
  public async processReferral(context: ReferralContext): Promise<ReferralResult> {
    // Check if outside circle
    const isOutside = await this.isOutsideCircle(context.referrerUserId, context.referredUserId);
    
    if (!isOutside) {
      return {
        success: false,
        referralCodes: new Map(),
        appliedToOAuths: [],
        error: 'User is within referrer\'s circle - no referral applied',
      };
    }

    // Get referrer's connected OAuths
    // Would integrate with OAuth service to get connected providers
    // For now, use a placeholder - in production this would query the OAuth service
    const connectedOAuths: string[] = [];
    try {
      // Would use OAuthService to get connected providers
      // const OAuthService = (await import('./OAuthService')).default;
      // connectedOAuths = await OAuthService.getConnectedProviders(context.referrerUserId) || [];
      
      // Placeholder: would get from user's OAuth connections
      connectedOAuths.push('google', 'discord', 'github'); // Example
    } catch (error) {
      console.error('Failed to get connected OAuth providers:', error);
    }

    const updatedContext: ReferralContext = {
      ...context,
      isOutsideCircle: true,
      connectedOAuths,
    };

    return this.applyReferralToOAuths(updatedContext);
  }

  /**
   * Add user to circle (for testing/management)
   */
  public addToCircle(userId: string, friendId: string): void {
    const circle = this.userCircles.get(userId) || new Set();
    circle.add(friendId);
    this.userCircles.set(userId, circle);
  }

  /**
   * Remove user from circle
   */
  public removeFromCircle(userId: string, friendId: string): void {
    const circle = this.userCircles.get(userId);
    if (circle) {
      circle.delete(friendId);
    }
  }
}

export default SmartReferralService.getInstance();

