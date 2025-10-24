import PhishingProtectionService from './PhishingProtectionService';
import { client } from '../aws-config';

export interface EmailPhishingData {
  userId: string;
  email: string;
  phishingCode: string;
  timestamp: string;
  isValid: boolean;
}

class EmailPhishingProtectionService {
  private static instance: EmailPhishingProtectionService;
  private phishingService: PhishingProtectionService;

  private constructor() {
    this.phishingService = PhishingProtectionService.getInstance();
  }

  public static getInstance(): EmailPhishingProtectionService {
    if (!EmailPhishingProtectionService.instance) {
      EmailPhishingProtectionService.instance = new EmailPhishingProtectionService();
    }
    return EmailPhishingProtectionService.instance;
  }

  /**
   * Generate phishing code for email validation
   */
  public async generateEmailPhishingCode(userId: string): Promise<{
    success: boolean;
    code?: string;
    error?: string;
  }> {
    try {
      const result = await this.phishingService.generatePhishingCode(userId);
      return result;
    } catch (error) {
      console.error('Error generating email phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate email phishing code'
      };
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
      const validation = await this.phishingService.validatePhishingCode(userId, code);
      
      if (validation.isValid) {
        // Log successful validation
        await this.logEmailPhishingValidation({
          userId,
          email: '', // Will be filled by caller
          phishingCode: code,
          timestamp: new Date().toISOString(),
          isValid: true
        });
      }

      return {
        isValid: validation.isValid,
        error: validation.error
      };
    } catch (error) {
      console.error('Error validating email phishing code:', error);
      return {
        isValid: false,
        error: error instanceof Error ? error.message : 'Failed to validate email phishing code'
      };
    }
  }

  /**
   * Get current phishing code for user
   */
  public async getCurrentPhishingCode(userId: string): Promise<string | null> {
    try {
      return await this.phishingService.getPhishingCodeForEmail(userId);
    } catch (error) {
      console.error('Error getting current phishing code:', error);
      return null;
    }
  }

  /**
   * Check if email is from trusted source using phishing code
   */
  public async isEmailFromTrustedSource(userId: string, emailContent: string): Promise<{
    isTrusted: boolean;
    phishingCode?: string;
    error?: string;
  }> {
    try {
      // Extract phishing code from email content
      const phishingCode = this.extractPhishingCodeFromEmail(emailContent);
      
      if (!phishingCode) {
        return {
          isTrusted: false,
          error: 'No phishing code found in email'
        };
      }

      // Validate the code
      const validation = await this.validateEmailPhishingCode(userId, phishingCode);
      
      return {
        isTrusted: validation.isValid,
        phishingCode,
        error: validation.error
      };
    } catch (error) {
      console.error('Error checking email trust status:', error);
      return {
        isTrusted: false,
        error: error instanceof Error ? error.message : 'Failed to check email trust status'
      };
    }
  }

  /**
   * Extract phishing code from email content
   */
  private extractPhishingCodeFromEmail(emailContent: string): string | null {
    // Look for phishing code pattern in email
    // Format: "Your security code: ABC12345" or "Phishing Code: ABC12345"
    const patterns = [
      /(?:security code|phishing code|verification code)[:\s]+([A-Z0-9]{8})/i,
      /code[:\s]+([A-Z0-9]{8})/i,
      /([A-Z0-9]{8})/g
    ];

    for (const pattern of patterns) {
      const match = emailContent.match(pattern);
      if (match) {
        return match[1] || match[0];
      }
    }

    return null;
  }

  /**
   * Log email phishing validation attempt
   */
  private async logEmailPhishingValidation(data: EmailPhishingData): Promise<void> {
    try {
      // In a real implementation, you'd store this in your database
      console.log('Email phishing validation logged:', data);
    } catch (error) {
      console.error('Error logging email phishing validation:', error);
    }
  }

  /**
   * Generate email template with phishing code
   */
  public generateEmailTemplate(userId: string, phishingCode: string, emailType: 'welcome' | 'notification' | 'security'): {
    subject: string;
    body: string;
  } {
    const baseUrl = 'https://circleoftrust.app'; // Replace with your actual domain
    
    switch (emailType) {
      case 'welcome':
        return {
          subject: 'Welcome to Circle of Trust - Security Code',
          body: `
Welcome to Circle of Trust!

Your account has been created successfully. For your security, we've generated a unique phishing protection code.

Security Code: ${phishingCode}

This code helps verify that emails are genuinely from Circle of Trust. Always look for this code in our communications.

Important Security Tips:
- Never share this code with anyone
- We will never ask for your password via email
- If you receive an email without this code, it may be fraudulent

Visit ${baseUrl} to get started.

Best regards,
Circle of Trust Team
          `.trim()
        };

      case 'notification':
        return {
          subject: 'Circle of Trust Notification - Security Code',
          body: `
Circle of Trust Notification

Security Code: ${phishingCode}

You have a new notification in your Circle of Trust account.

Visit ${baseUrl} to view your notification.

This email was sent with phishing protection enabled.

Best regards,
Circle of Trust Team
          `.trim()
        };

      case 'security':
        return {
          subject: 'Circle of Trust Security Alert - Verification Code',
          body: `
Circle of Trust Security Alert

Security Code: ${phishingCode}

We've detected unusual activity on your account. Please verify your identity using the code above.

If you didn't initiate this action, please contact our support team immediately.

Visit ${baseUrl} to secure your account.

Best regards,
Circle of Trust Security Team
          `.trim()
        };

      default:
        return {
          subject: 'Circle of Trust - Security Code',
          body: `
Circle of Trust

Security Code: ${phishingCode}

This email contains your phishing protection code for verification.

Visit ${baseUrl} for more information.

Best regards,
Circle of Trust Team
          `.trim()
        };
    }
  }

  /**
   * Refresh phishing code for email validation
   */
  public async refreshEmailPhishingCode(userId: string): Promise<{
    success: boolean;
    code?: string;
    error?: string;
  }> {
    try {
      const result = await this.phishingService.refreshPhishingCode(userId);
      return result;
    } catch (error) {
      console.error('Error refreshing email phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to refresh email phishing code'
      };
    }
  }
}

export default EmailPhishingProtectionService;
