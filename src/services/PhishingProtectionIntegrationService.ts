import ExternalRedirectService from './ExternalRedirectService';
import PhishingProtectionService from './PhishingProtectionService';
import EmailPhishingProtectionService from './EmailPhishingProtectionService';
import { useExternalLinkValidation } from '../hooks/useExternalLinkValidation';

class PhishingProtectionIntegrationService {
  private static instance: PhishingProtectionIntegrationService;
  private externalRedirectService: ExternalRedirectService;
  private phishingService: PhishingProtectionService;
  private emailPhishingService: EmailPhishingProtectionService;

  private constructor() {
    this.externalRedirectService = ExternalRedirectService.getInstance();
    this.phishingService = PhishingProtectionService.getInstance();
    this.emailPhishingService = EmailPhishingProtectionService.getInstance();
  }

  public static getInstance(): PhishingProtectionIntegrationService {
    if (!PhishingProtectionIntegrationService.instance) {
      PhishingProtectionIntegrationService.instance = new PhishingProtectionIntegrationService();
    }
    return PhishingProtectionIntegrationService.instance;
  }

  /**
   * Initialize phishing protection for all users
   * This should be called when a user first signs up or logs in
   */
  public async initializePhishingProtection(userId: string): Promise<{
    success: boolean;
    phishingCode?: string;
    error?: string;
  }> {
    try {
      // Generate phishing code for the user
      const result = await this.phishingService.generatePhishingCode(userId);
      
      if (result.success) {
        console.log(`Phishing protection initialized for user ${userId}`);
        return result;
      } else {
        return {
          success: false,
          error: result.error || 'Failed to initialize phishing protection'
        };
      }
    } catch (error) {
      console.error('Error initializing phishing protection:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize phishing protection'
      };
    }
  }

  /**
   * Set up external link validation
   * This should be called in your main app component
   */
  public setupExternalLinkValidation(validationCallback: (url: string, domain: string, isSecure: boolean) => Promise<boolean>): void {
    this.externalRedirectService.setValidationCallback({
      onValidate: validationCallback
    });
  }

  /**
   * Handle external link click with validation
   */
  public async handleExternalLink(options: {
    productId: string;
    provider: string;
    externalUrl: string;
    checkoutUrl?: string;
    productTitle: string;
    price: number;
    currency: string;
  }): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      return await this.externalRedirectService.handleProductClick(options);
    } catch (error) {
      console.error('Error handling external link:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to handle external link'
      };
    }
  }

  /**
   * Get user's phishing code for display
   */
  public async getUserPhishingCode(userId: string): Promise<string | null> {
    try {
      return await this.phishingService.getUserPhishingCode(userId);
    } catch (error) {
      console.error('Error getting user phishing code:', error);
      return null;
    }
  }

  /**
   * Refresh user's phishing code
   */
  public async refreshUserPhishingCode(userId: string): Promise<{
    success: boolean;
    code?: string;
    error?: string;
    cooldownRemaining?: number;
  }> {
    try {
      return await this.phishingService.refreshPhishingCode(userId);
    } catch (error) {
      console.error('Error refreshing user phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to refresh phishing code'
      };
    }
  }

  /**
   * Check if user can refresh their phishing code (always true)
   */
  public async canUserRefreshCode(userId: string): Promise<{
    canRefresh: boolean;
  }> {
    try {
      return await this.phishingService.canRefreshCode(userId);
    } catch (error) {
      console.error('Error checking refresh eligibility:', error);
      return { canRefresh: false };
    }
  }

  /**
   * Validate email phishing code
   */
  public async validateEmailPhishingCode(userId: string, code: string): Promise<{
    isValid: boolean;
    error?: string;
  }> {
    try {
      return await this.emailPhishingService.validateEmailPhishingCode(userId, code);
    } catch (error) {
      console.error('Error validating email phishing code:', error);
      return {
        isValid: false,
        error: error instanceof Error ? error.message : 'Failed to validate email phishing code'
      };
    }
  }

  /**
   * Generate email with phishing code
   */
  public async generateEmailWithPhishingCode(userId: string, emailType: 'welcome' | 'notification' | 'security'): Promise<{
    success: boolean;
    email?: { subject: string; body: string };
    error?: string;
  }> {
    try {
      const codeResult = await this.phishingService.getPhishingCodeForEmail(userId);
      
      if (!codeResult) {
        return {
          success: false,
          error: 'No phishing code available for user'
        };
      }

      const email = this.emailPhishingService.generateEmailTemplate(userId, codeResult, emailType);
      
      return {
        success: true,
        email
      };
    } catch (error) {
      console.error('Error generating email with phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate email with phishing code'
      };
    }
  }

  /**
   * Check if email is from trusted source
   */
  public async isEmailFromTrustedSource(userId: string, emailContent: string): Promise<{
    isTrusted: boolean;
    phishingCode?: string;
    error?: string;
  }> {
    try {
      return await this.emailPhishingService.isEmailFromTrustedSource(userId, emailContent);
    } catch (error) {
      console.error('Error checking email trust status:', error);
      return {
        isTrusted: false,
        error: error instanceof Error ? error.message : 'Failed to check email trust status'
      };
    }
  }

  /**
   * Get phishing protection status for user
   */
  public async getPhishingProtectionStatus(userId: string): Promise<{
    isEnabled: boolean;
    hasCode: boolean;
    canRefresh: boolean;
  }> {
    try {
      const code = await this.phishingService.getUserPhishingCode(userId);
      const refreshStatus = await this.phishingService.canRefreshCode(userId);
      
      return {
        isEnabled: true, // Always enabled by default
        hasCode: !!code,
        canRefresh: refreshStatus.canRefresh
      };
    } catch (error) {
      console.error('Error getting phishing protection status:', error);
      return {
        isEnabled: false,
        hasCode: false,
        canRefresh: false
      };
    }
  }

  /**
   * Format cooldown time for display
   */
  public formatCooldownTime(minutes: number): string {
    return this.phishingService.formatCooldownTime(minutes);
  }
}

export default PhishingProtectionIntegrationService;
