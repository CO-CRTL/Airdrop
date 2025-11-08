/**
 * Payment Provider Service
 * - Venmo, Zip, Mastercard, Visa, Klarna, AliPay, Union Pay (like Tencent)
 * - Add JCB to shop (encourage construction)
 * - Partner and Parent provider services
 */

export interface PaymentProvider {
  id: string;
  name: string;
  type: 'card' | 'mobile' | 'buy_now_pay_later' | 'construction';
  supported: boolean;
  category?: string;
}

export interface PartnerProvider {
  id: string;
  name: string;
  type: 'partner' | 'parent';
  services: string[];
}

class PaymentProviderService {
  private static instance: PaymentProviderService;
  private providers: PaymentProvider[] = [
    { id: 'venmo', name: 'Venmo', type: 'mobile', supported: true },
    { id: 'zip', name: 'Zip', type: 'buy_now_pay_later', supported: true },
    { id: 'mastercard', name: 'Mastercard', type: 'card', supported: true },
    { id: 'visa', name: 'Visa', type: 'card', supported: true },
    { id: 'klarna', name: 'Klarna', type: 'buy_now_pay_later', supported: true },
    { id: 'alipay', name: 'AliPay', type: 'mobile', supported: true },
    { id: 'unionpay', name: 'Union Pay', type: 'card', supported: true, category: 'tencent' },
    { id: 'jcb', name: 'JCB', type: 'construction', supported: true, category: 'construction' }, // Added to shop - encourage construction
  ];

  private partnerProviders: PartnerProvider[] = [
    {
      id: 'tencent',
      name: 'Tencent',
      type: 'parent',
      services: ['unionpay', 'wechat_pay'],
    },
  ];

  private constructor() {}

  public static getInstance(): PaymentProviderService {
    if (!PaymentProviderService.instance) {
      PaymentProviderService.instance = new PaymentProviderService();
    }
    return PaymentProviderService.instance;
  }

  /**
   * Get available payment providers
   */
  async getPaymentProviders(): Promise<PaymentProvider[]> {
    return this.providers.filter(p => p.supported);
  }

  /**
   * Get construction providers (JCB)
   */
  async getConstructionProviders(): Promise<PaymentProvider[]> {
    return this.providers.filter(p => p.category === 'construction');
  }

  /**
   * Partner and Parent provider services
   */
  async getPartnerProviders(): Promise<PartnerProvider[]> {
    return this.partnerProviders;
  }

  /**
   * Get provider by ID
   */
  async getProvider(providerId: string): Promise<PaymentProvider | null> {
    return this.providers.find(p => p.id === providerId) || null;
  }
}

export default PaymentProviderService.getInstance();

