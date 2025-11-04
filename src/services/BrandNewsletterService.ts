/**
 * BrandNewsletterService - Newsletter subscriptions for all integrated brands
 * Handles email subscriptions and content from partners
 */

export interface BrandNewsletter {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  description: string;
  category: 'product' | 'security' | 'finance' | 'energy' | 'automotive' | 'tech' | 'news' | 'health' | 'travel' | 'entertainment';
  frequency: 'daily' | 'weekly' | 'monthly' | 'as-needed';
  subscribeUrl: string;
  unsubscribeUrl?: string;
  requiresOAuth: boolean;
  oauthProvider?: string;
  topics: string[];
  logo?: string;
}

export default class BrandNewsletterService {
  private static instance: BrandNewsletterService;
  private newsletters: Map<string, BrandNewsletter> = new Map();
  private subscriptions: Map<string, boolean> = new Map();

  static getInstance(): BrandNewsletterService {
    if (!BrandNewsletterService.instance) {
      BrandNewsletterService.instance = new BrandNewsletterService();
      BrandNewsletterService.instance.initializeNewsletters();
    }
    return BrandNewsletterService.instance;
  }

  private initializeNewsletters(): void {
    // Energy Providers
    const energyProviders = [
      { id: 'british_gas', name: 'British Gas', url: 'https://www.britishgas.co.uk' },
      { id: 'hive_heating', name: 'Hive Heating', url: 'https://www.hivehome.com' },
      { id: 'edf', name: 'EDF Energy', url: 'https://www.edfenergy.com' },
      { id: 'eon', name: 'E.ON', url: 'https://www.eonenergy.com' },
      { id: 'octopus_energy', name: 'Octopus Energy', url: 'https://octopus.energy' },
      { id: 'sse', name: 'SSE', url: 'https://www.sse.co.uk' },
    ];

    energyProviders.forEach(provider => {
      this.addNewsletter({
        id: `${provider.id}_newsletter`,
        brandId: provider.id,
        brandName: provider.name,
        name: `${provider.name} Energy Updates`,
        description: `Get energy-saving tips and updates from ${provider.name}`,
        category: 'energy',
        frequency: 'weekly',
        subscribeUrl: `${provider.url}/newsletter`,
        topics: ['energy', 'savings', 'sustainability'],
        requiresOAuth: false
      });
    });

    // Car Manufacturers
    const carBrands = [
      'Acura', 'Alfa Romeo', 'Alpine', 'Aston Martin', 'Audi', 'BMW', 'Buick', 'Cadillac',
      'Chevrolet', 'Chrysler', 'Cupra', 'Dodge', 'Fiat', 'Fisker', 'Ford', 'Genesis',
      'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus',
      'Lincoln', 'Lotus', 'Lucid', 'Maserati', 'Mazda', 'Mercedes-Benz', 'Porsche',
      'Ram', 'Rivian', 'Rolls-Royce', 'Scout', 'Subaru', 'Tesla', 'Toyota', 'VinFast',
      'Volkswagen', 'Volvo'
    ];

    carBrands.forEach(brand => {
      const brandId = brand.toLowerCase().replace(/\s+/g, '_');
      this.addNewsletter({
        id: `${brandId}_newsletter`,
        brandId: brandId,
        brandName: brand,
        name: `${brand} News & Updates`,
        description: `Latest news, product updates, and insights from ${brand}`,
        category: 'automotive',
        frequency: 'monthly',
        subscribeUrl: `https://www.${brand.toLowerCase().replace(/\s+/g, '')}.com/newsletter`,
        topics: ['automotive', 'electric-vehicles', 'technology', 'sustainability'],
        requiresOAuth: false
      });
    });

    // Security Providers
    this.addNewsletter({
      id: 'ring_newsletter',
      brandId: 'ring',
      brandName: 'Ring',
      name: 'Security & Home Tips',
      description: 'Security tips, product updates, and home safety insights',
      category: 'security',
      frequency: 'weekly',
      subscribeUrl: 'https://ring.com/newsletter',
      topics: ['security', 'home-automation', 'safety'],
      requiresOAuth: false
    });

    this.addNewsletter({
      id: 'tapo_newsletter',
      brandId: 'tapo',
      brandName: 'TP-Link Tapo',
      name: 'Smart Home & Security',
      description: 'Smart home tips and security updates',
      category: 'security',
      frequency: 'monthly',
      subscribeUrl: 'https://www.tp-link.com/tapo/newsletter',
      topics: ['security', 'smart-home'],
      requiresOAuth: false
    });

    // Appliance Brands
    const applianceBrands = [
      { id: 'google_home', name: 'Google Home' },
      { id: 'philips_hue', name: 'Philips Hue' },
      { id: 'sonos', name: 'Sonos' },
      { id: 'nest', name: 'Google Nest' },
      { id: 'lifx', name: 'LIFX' },
      { id: 'nanoleaf', name: 'Nanoleaf' },
      { id: 'eufy', name: 'Eufy' },
      { id: 'ecobee', name: 'Ecobee' },
    ];

    applianceBrands.forEach(brand => {
      this.addNewsletter({
        id: `${brand.id}_newsletter`,
        brandId: brand.id,
        brandName: brand.name,
        name: `${brand.name} Updates`,
        description: `Product updates and smart home tips from ${brand.name}`,
        category: 'tech',
        frequency: 'monthly',
        subscribeUrl: `https://www.${brand.id.replace(/_/g, '')}.com/newsletter`,
        topics: ['smart-home', 'technology'],
        requiresOAuth: false
      });
    });

    // Tech Companies
    const techBrands = [
      { id: 'tesla', name: 'Tesla', category: 'automotive' as const },
      { id: 'google', name: 'Google', category: 'tech' as const },
      { id: 'microsoft', name: 'Microsoft', category: 'tech' as const },
      { id: 'apple', name: 'Apple', category: 'tech' as const },
      { id: 'amazon', name: 'Amazon', category: 'tech' as const },
    ];

    techBrands.forEach(brand => {
      this.addNewsletter({
        id: `${brand.id}_newsletter`,
        brandId: brand.id,
        brandName: brand.name,
        name: `${brand.name} News`,
        description: `Latest updates from ${brand.name}`,
        category: brand.category,
        frequency: 'weekly',
        subscribeUrl: `https://www.${brand.id}.com/newsletter`,
        topics: ['technology', 'innovation'],
        requiresOAuth: false
      });
    });
  }

  addNewsletter(newsletter: BrandNewsletter): void {
    this.newsletters.set(newsletter.id, newsletter);
  }

  getNewslettersByBrand(brandId: string): BrandNewsletter[] {
    return Array.from(this.newsletters.values()).filter(n => n.brandId === brandId);
  }

  getNewslettersByCategory(category: string): BrandNewsletter[] {
    return Array.from(this.newsletters.values()).filter(n => n.category === category);
  }

  async subscribe(newsletterId: string, email: string): Promise<{ success: boolean; error?: string }> {
    const newsletter = this.newsletters.get(newsletterId);
    if (!newsletter) {
      return { success: false, error: 'Newsletter not found' };
    }

    // In production, would call brand's subscription API
    // For now, mark as subscribed locally
    this.subscriptions.set(newsletterId, true);
    
    // Store subscription in AsyncStorage or backend
    try {
      // await AsyncStorage.setItem(`newsletter_${newsletterId}`, JSON.stringify({ email, subscribed: true }));
    } catch (error) {
      console.error('Error saving subscription:', error);
    }

    return { success: true };
  }

  async unsubscribe(newsletterId: string): Promise<{ success: boolean; error?: string }> {
    const newsletter = this.newsletters.get(newsletterId);
    if (!newsletter) {
      return { success: false, error: 'Newsletter not found' };
    }

    this.subscriptions.set(newsletterId, false);
    return { success: true };
  }

  isSubscribed(newsletterId: string): boolean {
    return this.subscriptions.get(newsletterId) || false;
  }

  getAllNewsletters(): BrandNewsletter[] {
    return Array.from(this.newsletters.values());
  }

  getNewsletter(id: string): BrandNewsletter | undefined {
    return this.newsletters.get(id);
  }
}

