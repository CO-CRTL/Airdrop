import AsyncStorage from '@react-native-async-storage/async-storage';

interface CookieConsentState {
  hasAccepted: boolean;
  acceptedAt: Date;
}

class CookieConsentService {
  private static instance: CookieConsentService;
  private readonly STORAGE_KEY = 'cookie_consent_state';

  private constructor() {}

  public static getInstance(): CookieConsentService {
    if (!CookieConsentService.instance) {
      CookieConsentService.instance = new CookieConsentService();
    }
    return CookieConsentService.instance;
  }

  /**
   * Check if user has already accepted cookies
   */
  public async hasAcceptedCookies(): Promise<boolean> {
    try {
      const consentData = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!consentData) {
        return false;
      }

      const consent: CookieConsentState = JSON.parse(consentData);
      return consent.hasAccepted;
    } catch (error) {
      console.error('Error checking cookie consent:', error);
      return false;
    }
  }

  /**
   * Accept cookies and store the consent
   */
  public async acceptCookies(): Promise<void> {
    try {
      const consent: CookieConsentState = {
        hasAccepted: true,
        acceptedAt: new Date(),
      };

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(consent));
      console.log('Cookie consent accepted and stored');
    } catch (error) {
      console.error('Error accepting cookies:', error);
      throw new Error('Failed to accept cookies');
    }
  }

  /**
   * Get consent details
   */
  public async getConsentDetails(): Promise<CookieConsentState | null> {
    try {
      const consentData = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!consentData) {
        return null;
      }

      const consent: CookieConsentState = JSON.parse(consentData);
      return {
        ...consent,
        acceptedAt: new Date(consent.acceptedAt),
      };
    } catch (error) {
      console.error('Error getting consent details:', error);
      return null;
    }
  }

  /**
   * Reset consent (for testing or if user wants to re-accept)
   */
  public async resetConsent(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      console.log('Cookie consent reset');
    } catch (error) {
      console.error('Error resetting cookie consent:', error);
      throw new Error('Failed to reset cookie consent');
    }
  }
}

export default CookieConsentService;
