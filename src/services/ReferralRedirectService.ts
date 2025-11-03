import { Linking, Alert } from 'react-native';

export interface ReferralLink {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  url: string;
  referralUrl?: string; // Optional separate referral URL
  category: 'exchange' | 'cloud' | 'shopping' | 'payment' | 'education' | 'gaming' | 'travel';
  benefits: string[];
  disclaimer?: string;
  affiliateCode?: string; // Default affiliate code (auto-filled, editable)
}

export interface ReferralCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  links: ReferralLink[];
}

class ReferralRedirectService {
  private static instance: ReferralRedirectService;
  private referralLinks: Map<string, ReferralLink> = new Map();
  private categories: Map<string, ReferralCategory> = new Map();

  private constructor() {
    this.initializeReferralLinks();
  }

  public static getInstance(): ReferralRedirectService {
    if (!ReferralRedirectService.instance) {
      ReferralRedirectService.instance = new ReferralRedirectService();
    }
    return ReferralRedirectService.instance;
  }

  /**
   * Initialize all referral links
   */
  private initializeReferralLinks(): void {
    // 🏦 CRYPTO EXCHANGES
    const exchanges: ReferralLink[] = [
      {
        id: 'coinbase',
        name: 'Coinbase',
        description: 'Buy, sell, and store cryptocurrency',
        icon: '💰',
        color: '#0052FF',
        url: 'https://www.coinbase.com/join/YOUR_REFERRAL_CODE',
        category: 'exchange',
        benefits: ['$10 Bitcoin bonus', 'Low fees', 'Secure storage'],
        disclaimer: 'You\'ll be redirected to Coinbase\'s secure platform'
      },
      {
        id: 'binance',
        name: 'Binance',
        description: 'World\'s largest crypto exchange',
        icon: '🔄',
        color: '#F0B90B',
        url: 'https://www.binance.com/en/register?ref=YOUR_REFERRAL_CODE',
        category: 'exchange',
        benefits: ['20% trading fee discount', 'High liquidity', 'Advanced trading'],
        disclaimer: 'You\'ll be redirected to Binance\'s trading platform'
      },
      {
        id: 'kraken',
        name: 'Kraken',
        description: 'Professional crypto trading',
        icon: '🦑',
        color: '#5741D9',
        url: 'https://www.kraken.com/sign-up?ref=YOUR_REFERRAL_CODE',
        category: 'exchange',
        benefits: ['Low fees', 'High security', 'Professional tools'],
        disclaimer: 'You\'ll be redirected to Kraken\'s secure platform'
      },
      {
        id: 'gemini',
        name: 'Gemini',
        description: 'Regulated crypto exchange',
        icon: '♊',
        color: '#00DCFA',
        url: 'https://gemini.com/share/YOUR_REFERRAL_CODE',
        category: 'exchange',
        benefits: ['Regulated platform', 'Insurance coverage', 'Easy to use'],
        disclaimer: 'You\'ll be redirected to Gemini\'s regulated platform'
      }
    ];

    // ☁️ CLOUD SERVICES
    const cloudServices: ReferralLink[] = [
      {
        id: 'aws',
        name: 'Amazon Web Services',
        description: 'Cloud computing platform',
        icon: '☁️',
        color: '#FF9900',
        url: 'https://aws.amazon.com/ref=YOUR_REFERRAL_CODE',
        category: 'cloud',
        benefits: ['Free tier available', 'Scalable infrastructure', 'Global reach'],
        disclaimer: 'You\'ll be redirected to AWS\'s cloud platform'
      },
      {
        id: 'google-cloud',
        name: 'Google Cloud',
        description: 'Google\'s cloud platform',
        icon: '🌐',
        color: '#4285F4',
        url: 'https://cloud.google.com/ref=YOUR_REFERRAL_CODE',
        category: 'cloud',
        benefits: ['$300 free credits', 'AI/ML tools', 'Global network'],
        disclaimer: 'You\'ll be redirected to Google Cloud Platform'
      },
      {
        id: 'azure',
        name: 'Microsoft Azure',
        description: 'Microsoft\'s cloud platform',
        icon: '🔷',
        color: '#0078D4',
        url: 'https://azure.microsoft.com/ref=YOUR_REFERRAL_CODE',
        category: 'cloud',
        benefits: ['$200 free credits', 'Enterprise tools', 'Hybrid cloud'],
        disclaimer: 'You\'ll be redirected to Microsoft Azure'
      },
      {
        id: 'tencent',
        name: 'Tencent Cloud',
        description: 'Tencent\'s cloud computing platform (API Key)',
        icon: '☁️',
        color: '#EA4335',
        url: 'https://cloud.tencent.com/',
        category: 'cloud',
        benefits: ['Global infrastructure', 'AI services', 'Gaming solutions'],
        disclaimer: 'Tencent Cloud requires API key authentication',
        affiliateCode: 'CARDANO_ONLINE',
      }
    ];

    // 🛒 SHOPPING PLATFORMS
    const shoppingPlatforms: ReferralLink[] = [
      {
        id: 'amazon',
        name: 'Amazon',
        description: 'World\'s largest online marketplace',
        icon: '📦',
        color: '#FF9900',
        url: 'https://amazon.com/ref=YOUR_REFERRAL_CODE',
        category: 'shopping',
        benefits: ['Fast shipping', 'Prime benefits', 'Wide selection'],
        disclaimer: 'You\'ll be redirected to Amazon\'s marketplace'
      },
      {
        id: 'shopify',
        name: 'Shopify',
        description: 'E-commerce platform',
        icon: '🛍️',
        color: '#96BF48',
        url: 'https://shopify.com/ref=YOUR_REFERRAL_CODE',
        category: 'shopping',
        benefits: ['14-day free trial', 'Easy setup', 'Payment processing'],
        disclaimer: 'You\'ll be redirected to Shopify\'s platform'
      },
      {
        id: 'etsy',
        name: 'Etsy',
        description: 'Marketplace for unique goods',
        icon: '🎨',
        color: '#F16521',
        url: 'https://etsy.com/ref=YOUR_REFERRAL_CODE',
        category: 'shopping',
        benefits: ['Unique products', 'Handmade items', 'Seller support'],
        disclaimer: 'You\'ll be redirected to Etsy\'s marketplace'
      }
    ];

    // 💳 PAYMENT PROCESSORS
    const paymentProcessors: ReferralLink[] = [
      {
        id: 'stripe',
        name: 'Stripe',
        description: 'Online payment processing',
        icon: '💳',
        color: '#635BFF',
        url: 'https://stripe.com/ref=YOUR_REFERRAL_CODE',
        category: 'payment',
        benefits: ['Easy integration', 'Global payments', 'Developer tools'],
        disclaimer: 'You\'ll be redirected to Stripe\'s platform'
      },
      {
        id: 'paypal',
        name: 'PayPal',
        description: 'Digital payment platform',
        icon: '💙',
        color: '#0070BA',
        url: 'https://paypal.com/ref=YOUR_REFERRAL_CODE',
        category: 'payment',
        benefits: ['Buyer protection', 'Easy checkout', 'Global reach'],
        disclaimer: 'You\'ll be redirected to PayPal\'s secure platform'
      },
      {
        id: 'square',
        name: 'Square',
        description: 'Payment and business solutions',
        icon: '⬜',
        color: '#00C851',
        url: 'https://square.com/ref=YOUR_REFERRAL_CODE',
        category: 'payment',
        benefits: ['Point of sale', 'Online payments', 'Business tools'],
        disclaimer: 'You\'ll be redirected to Square\'s platform'
      }
    ];

    // 🚂 TRAVEL & TRANSPORTATION
    const travelServices: ReferralLink[] = [
      {
        id: 'omio',
        name: 'Omio',
        description: 'Train, bus, and flight booking across Europe',
        icon: '🚂',
        color: '#007AFF',
        url: 'https://www.omio.com/',
        referralUrl: 'https://www.omio.com/?ref=CARDANO_ONLINE',
        category: 'travel',
        benefits: ['Best prices', 'Multi-mode transport', 'Easy booking'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'trainline',
        name: 'Trainline',
        description: 'UK & European train tickets',
        icon: '🚆',
        color: '#00B4D8',
        url: 'https://www.thetrainline.com/',
        referralUrl: 'https://www.thetrainline.com/?ref=CARDANO_ONLINE',
        category: 'travel',
        benefits: ['Save up to 61%', 'Mobile tickets', 'Real-time updates'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'eurostar',
        name: 'Eurostar',
        description: 'High-speed train between UK and Europe',
        icon: '⚡',
        color: '#00559F',
        url: 'https://www.eurostar.com/',
        referralUrl: 'https://www.eurostar.com/?ref=CARDANO_ONLINE',
        category: 'travel',
        benefits: ['Fast connections', 'City center to city center', 'Flexible booking'],
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'national_rail',
        name: 'National Rail',
        description: 'UK train bookings',
        icon: '🚄',
        color: '#FF6B35',
        url: 'https://www.nationalrail.co.uk/',
        referralUrl: 'https://www.nationalrail.co.uk/?ref=CARDANO_ONLINE',
        category: 'travel',
        benefits: ['Official UK rail booking', 'All operators', 'Split tickets'],
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'lner',
        name: 'LNER',
        description: 'London North Eastern Railway',
        icon: '🚋',
        color: '#0066CC',
        url: 'https://www.lner.co.uk/',
        referralUrl: 'https://www.lner.co.uk/?ref=CARDANO_ONLINE',
        category: 'travel',
        benefits: ['East Coast routes', 'First class options', 'Advance booking discounts'],
        affiliateCode: 'CARDANO_ONLINE',
      },
    ];

    // Store all links
    [...exchanges, ...cloudServices, ...shoppingPlatforms, ...paymentProcessors, ...travelServices].forEach(link => {
      this.referralLinks.set(link.id, link);
    });

    // Create categories
    this.categories.set('exchanges', {
      id: 'exchanges',
      name: 'Crypto Exchanges',
      description: 'Buy, sell, and trade cryptocurrency',
      icon: '💰',
      links: exchanges
    });

    this.categories.set('cloud', {
      id: 'cloud',
      name: 'Cloud Services',
      description: 'Hosting and cloud computing',
      icon: '☁️',
      links: cloudServices
    });

    this.categories.set('shopping', {
      id: 'shopping',
      name: 'Shopping Platforms',
      description: 'Online marketplaces and e-commerce',
      icon: '🛒',
      links: shoppingPlatforms
    });

    this.categories.set('payments', {
      id: 'payments',
      name: 'Payment Processors',
      description: 'Online payment solutions',
      icon: '💳',
      links: paymentProcessors
    });

    this.categories.set('travel', {
      id: 'travel',
      name: 'Travel & Transportation',
      description: 'Train, bus, and flight booking services',
      icon: '🚂',
      links: travelServices
    });
  }

  /**
   * Get all referral categories
   */
  public getCategories(): ReferralCategory[] {
    return Array.from(this.categories.values());
  }

  /**
   * Get referral links by category
   */
  public getLinksByCategory(categoryId: string): ReferralLink[] {
    const category = this.categories.get(categoryId);
    return category ? category.links : [];
  }

  /**
   * Get specific referral link
   */
  public getReferralLink(linkId: string): ReferralLink | undefined {
    return this.referralLinks.get(linkId);
  }

  /**
   * Open referral link with confirmation
   */
  public async openReferralLink(linkId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const link = this.referralLinks.get(linkId);
      if (!link) {
        return {
          success: false,
          error: 'Referral link not found'
        };
      }

      // Show confirmation dialog
      const confirmed = await this.showConfirmationDialog(link);
      if (!confirmed) {
        return {
          success: false,
          error: 'User cancelled'
        };
      }

      // Open the link
      const canOpen = await Linking.canOpenURL(link.url);
      if (!canOpen) {
        return {
          success: false,
          error: 'Cannot open URL'
        };
      }

      await Linking.openURL(link.url);
      return { success: true };
    } catch (error) {
      console.error('Error opening referral link:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to open link'
      };
    }
  }

  /**
   * Show confirmation dialog for referral link
   */
  private async showConfirmationDialog(link: ReferralLink): Promise<boolean> {
    return new Promise((resolve) => {
      Alert.alert(
        `Open ${link.name}`,
        `${link.description}\n\nBenefits:\n${link.benefits.map(b => `• ${b}`).join('\n')}\n\n${link.disclaimer || 'You\'ll be redirected to their secure platform.'}`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => resolve(false)
          },
          {
            text: 'Open',
            style: 'default',
            onPress: () => resolve(true)
          }
        ]
      );
    });
  }

  /**
   * Get referral disclaimer text
   */
  public getReferralDisclaimer(): string {
    return `
External links may include referral codes that provide benefits to both you and us.
You're under no obligation to use these services - they're provided for convenience.
All transactions are handled directly by the service providers.
    `.trim();
  }

  /**
   * Search referral links
   */
  public searchReferralLinks(query: string): ReferralLink[] {
    const searchTerm = query.toLowerCase();
    return Array.from(this.referralLinks.values()).filter(link =>
      link.name.toLowerCase().includes(searchTerm) ||
      link.description.toLowerCase().includes(searchTerm) ||
      link.category.toLowerCase().includes(searchTerm)
    );
  }

  /**
   * Get all referral links
   */
  public getAllReferralLinks(): ReferralLink[] {
    return Array.from(this.referralLinks.values());
  }

  /**
   * Get referral links by category
   */
  public getReferralLinksByCategory(category: ReferralLink['category']): ReferralLink[] {
    return Array.from(this.referralLinks.values()).filter(link => link.category === category);
  }

  /**
   * Get affiliate code for a provider (auto-filled, editable)
   */
  public getAffiliateCode(providerId: string): string | undefined {
    const link = this.referralLinks.get(providerId);
    return link?.affiliateCode || 'CARDANO_ONLINE'; // Default code
  }
}

export default ReferralRedirectService;
