/**
 * Gold Purchase Service
 * Manages gold (XAUT) purchases through trusted custodians
 * Supports both digital and physical gold delivery
 * Bartering symbol: §
 */

// Bartering symbol constant
export const BARTERING_SYMBOL = '§';

export interface GoldCustodian {
  id: string;
  name: string;
  verified: boolean;
  xautPrice: number; // Current XAUT price
  minPurchase: number; // Minimum purchase amount
  fees: number; // Percentage fees
  apiEndpoint: string;
  website: string;
  description: string;
  regulatoryStatus: 'regulated' | 'unregulated';
  insurance?: {
    covered: boolean;
    amount?: number;
  };
}

export interface GoldPurchaseQuote {
  custodian: string;
  amount: number; // Amount of XAUT to purchase
  price: number; // Price per XAUT
  fees: number;
  totalCost: number;
  estimatedDelivery: string; // ISO date
}

export interface GoldPurchaseResult {
  success: boolean;
  transactionId?: string;
  custodian?: string;
  amount?: number;
  error?: string;
}

export interface PhysicalGoldProduct {
  id: string;
  type: 'bar' | 'coin' | 'round' | 'medal';
  weight: number; // in troy ounces
  purity: number; // e.g., 0.9999 for 99.99% pure
  brand?: string;
  name: string;
  description: string;
  image?: string;
  price: number;
  inStock: boolean;
  dealer: string;
  barteringPrice?: number; // Price in bartering units (§)
}

export interface ShippingAddress {
  fullName: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone?: string;
}

export interface PhysicalGoldQuote {
  product: PhysicalGoldProduct;
  quantity: number;
  pricePerUnit: number;
  subtotal: number;
  shipping: {
    cost: number;
    method: string;
    estimatedDays: number;
    insurance: number;
  };
  taxes?: number;
  totalCost: number;
  barteringTotal?: number; // Total in bartering units (§)
  estimatedDelivery: string; // ISO date
}

export interface PhysicalGoldOrder {
  id: string;
  userId: string;
  product: PhysicalGoldProduct;
  quantity: number;
  shippingAddress: ShippingAddress;
  quote: PhysicalGoldQuote;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  trackingNumber?: string;
  transactionHash?: string;
  createdAt: string;
  shippedAt?: string;
  deliveredAt?: string;
}

export interface PhysicalGoldDealer {
  id: string;
  name: string;
  verified: boolean;
  type: 'mint' | 'dealer' | 'marketplace';
  country: string;
  apiEndpoint?: string;
  website: string;
  description: string;
  minOrder: number; // Minimum order in USD
  shippingOptions: Array<{
    method: string;
    cost: number;
    estimatedDays: number;
    insurance: boolean;
  }>;
  supportedCountries: string[];
  insurance: {
    covered: boolean;
    amount?: number;
  };
  // Map location
  location?: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    country: string;
  };
  // Bartering support
  supportsBartering: boolean; // Can accept § (bartering symbol)
}

class GoldPurchaseService {
  private static instance: GoldPurchaseService;
  private custodians: Map<string, GoldCustodian> = new Map();
  private physicalDealers: Map<string, PhysicalGoldDealer> = new Map();
  private physicalOrders: Map<string, PhysicalGoldOrder> = new Map();
  private priceCache: { price: number; timestamp: number } | null = null;
  private readonly PRICE_CACHE_TTL = 60 * 1000; // 1 minute

  private constructor() {
    this.initializeCustodians();
    this.initializePhysicalDealers();
  }

  public static getInstance(): GoldPurchaseService {
    if (!GoldPurchaseService.instance) {
      GoldPurchaseService.instance = new GoldPurchaseService();
    }
    return GoldPurchaseService.instance;
  }

  private initializeCustodians(): void {
    // Paxos - PAX Gold (PAXG)
    this.custodians.set('paxos', {
      id: 'paxos',
      name: 'Paxos',
      verified: true,
      xautPrice: 0, // Fetched from API
      minPurchase: 0.01, // 0.01 XAUT
      fees: 0.5, // 0.5%
      apiEndpoint: 'https://api.paxos.com',
      website: 'https://www.paxos.com/pax-gold/',
      description: 'PAX Gold (PAXG) - Each token represents 1 fine troy ounce of gold',
      regulatoryStatus: 'regulated',
      insurance: {
        covered: true,
        amount: 100000000 // $100M insurance
      }
    });

    // Tether - Tether Gold (XAUT)
    this.custodians.set('tether', {
      id: 'tether',
      name: 'Tether Gold',
      verified: true,
      xautPrice: 0,
      minPurchase: 0.01,
      fees: 0.3, // 0.3%
      apiEndpoint: 'https://api.tether.to',
      website: 'https://tether.to/en/tether-gold/',
      description: 'Tether Gold (XAUT) - Each token represents 1 fine troy ounce of gold',
      regulatoryStatus: 'regulated',
      insurance: {
        covered: true
      }
    });

    // Additional custodians can be added here
  }

  /**
   * Initialize physical gold dealers and mints
   * Includes all major country mints and dealers
   */
  private initializePhysicalDealers(): void {
    // ===== ROYAL MINTS =====
    
    // The Royal Mint (UK)
    this.physicalDealers.set('royal_mint_uk', {
      id: 'royal_mint_uk',
      name: 'The Royal Mint',
      verified: true,
      type: 'mint',
      country: 'UK',
      apiEndpoint: 'https://api.royalmint.com',
      website: 'https://www.royalmint.com',
      description: 'Official mint of the United Kingdom - 1,100+ years of history',
      minOrder: 100,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 7, insurance: true }, // Free over £100
        { method: 'Express', cost: 15, estimatedDays: 3, insurance: true },
        { method: 'Overnight', cost: 35, estimatedDays: 1, insurance: true }
      ],
      supportedCountries: ['UK', 'US', 'CA', 'AU', 'EU'],
      insurance: { covered: true, amount: 50000 },
      location: {
        lat: 51.5074,
        lng: -3.1278,
        address: 'The Royal Mint, Llantrisant',
        city: 'Pontyclun',
        country: 'United Kingdom'
      },
      supportsBartering: true
    });

    // The Perth Mint (Australia)
    this.physicalDealers.set('perth_mint', {
      id: 'perth_mint',
      name: 'The Perth Mint',
      verified: true,
      type: 'mint',
      country: 'Australia',
      apiEndpoint: 'https://api.perthmint.com',
      website: 'https://www.perthmint.com',
      description: 'Australia\'s official bullion mint - Since 1899',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 10, insurance: true }, // Free over A$150
        { method: 'Express', cost: 25, estimatedDays: 5, insurance: true },
        { method: 'Overnight', cost: 55, estimatedDays: 2, insurance: true }
      ],
      supportedCountries: ['AU', 'US', 'UK', 'CA', 'NZ'],
      insurance: { covered: true, amount: 100000 },
      location: {
        lat: -31.9505,
        lng: 115.8605,
        address: '310 Hay Street',
        city: 'Perth',
        country: 'Australia'
      },
      supportsBartering: true
    });

    // Royal Canadian Mint
    this.physicalDealers.set('canadian_mint', {
      id: 'canadian_mint',
      name: 'Royal Canadian Mint',
      verified: true,
      type: 'mint',
      country: 'Canada',
      apiEndpoint: 'https://api.mint.ca',
      website: 'https://www.mint.ca',
      description: 'Canada\'s official mint - Producing coins since 1908',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 7, insurance: true }, // Free over C$200
        { method: 'Express', cost: 20, estimatedDays: 3, insurance: true },
        { method: 'Overnight', cost: 45, estimatedDays: 1, insurance: true }
      ],
      supportedCountries: ['CA', 'US', 'UK', 'AU'],
      insurance: { covered: true, amount: 100000 },
      location: {
        lat: 45.4215,
        lng: -75.6972,
        address: '320 Sussex Drive',
        city: 'Ottawa',
        country: 'Canada'
      },
      supportsBartering: true
    });

    // Denmark Royal Mint
    this.physicalDealers.set('denmark_mint', {
      id: 'denmark_mint',
      name: 'Denmark Royal Mint',
      verified: true,
      type: 'mint',
      country: 'Denmark',
      apiEndpoint: 'https://api.royalmint.dk',
      website: 'https://www.royalmint.dk',
      description: 'Official mint of Denmark',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['DK', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 55.6761,
        lng: 12.5683,
        address: 'Kongens Nytorv',
        city: 'Copenhagen',
        country: 'Denmark'
      },
      supportsBartering: true
    });

    // US Mint
    this.physicalDealers.set('us_mint', {
      id: 'us_mint',
      name: 'United States Mint',
      verified: true,
      type: 'mint',
      country: 'USA',
      apiEndpoint: 'https://api.usmint.gov',
      website: 'https://www.usmint.gov',
      description: 'Official mint of the United States',
      minOrder: 100,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 5, insurance: true }, // Free over $100
        { method: 'Express', cost: 20, estimatedDays: 2, insurance: true }
      ],
      supportedCountries: ['US'],
      insurance: { covered: true },
      location: {
        lat: 38.9072,
        lng: -77.0369,
        address: '801 9th Street NW',
        city: 'Washington, DC',
        country: 'United States'
      },
      supportsBartering: true
    });

    // Austrian Mint (Münze Österreich)
    this.physicalDealers.set('austrian_mint', {
      id: 'austrian_mint',
      name: 'Austrian Mint',
      verified: true,
      type: 'mint',
      country: 'Austria',
      website: 'https://www.muenzeoesterreich.at',
      description: 'Official mint of Austria - Vienna Philharmonic coins',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 35, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['AT', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 48.2082,
        lng: 16.3738,
        address: 'Am Heumarkt 1',
        city: 'Vienna',
        country: 'Austria'
      },
      supportsBartering: true
    });

    // South African Mint
    this.physicalDealers.set('south_african_mint', {
      id: 'south_african_mint',
      name: 'South African Mint',
      verified: true,
      type: 'mint',
      country: 'South Africa',
      website: 'https://www.samint.co.za',
      description: 'Official mint of South Africa - Krugerrand coins',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['ZA', 'UK', 'US', 'AU'],
      insurance: { covered: true },
      location: {
        lat: -25.7479,
        lng: 28.2293,
        address: 'Centurion',
        city: 'Pretoria',
        country: 'South Africa'
      },
      supportsBartering: true
    });

    // Swiss Mint
    this.physicalDealers.set('swiss_mint', {
      id: 'swiss_mint',
      name: 'Swiss Mint',
      verified: true,
      type: 'mint',
      country: 'Switzerland',
      website: 'https://www.swissmint.ch',
      description: 'Official mint of Switzerland',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['CH', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 46.9481,
        lng: 7.4474,
        address: 'Bern',
        city: 'Bern',
        country: 'Switzerland'
      },
      supportsBartering: true
    });

    // Chinese Mint
    this.physicalDealers.set('chinese_mint', {
      id: 'chinese_mint',
      name: 'China Mint',
      verified: true,
      type: 'mint',
      country: 'China',
      website: 'https://www.chinamint.com',
      description: 'Official mint of China - Panda coins',
      minOrder: 300,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['CN', 'US', 'UK', 'AU'],
      insurance: { covered: true },
      location: {
        lat: 39.9042,
        lng: 116.4074,
        address: 'Beijing',
        city: 'Beijing',
        country: 'China'
      },
      supportsBartering: true
    });

    // Mexican Mint (Casa de Moneda)
    this.physicalDealers.set('mexican_mint', {
      id: 'mexican_mint',
      name: 'Mexican Mint',
      verified: true,
      type: 'mint',
      country: 'Mexico',
      website: 'https://www.cmm.gob.mx',
      description: 'Casa de Moneda de México - Libertad coins',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['MX', 'US', 'CA'],
      insurance: { covered: true },
      location: {
        lat: 19.4326,
        lng: -99.1332,
        address: 'Mexico City',
        city: 'Mexico City',
        country: 'Mexico'
      },
      supportsBartering: true
    });

    // ===== PRIVATE DEALERS =====

    // PAMP Suisse
    this.physicalDealers.set('pamp', {
      id: 'pamp',
      name: 'PAMP Suisse',
      verified: true,
      type: 'dealer',
      country: 'Switzerland',
      apiEndpoint: 'https://api.pamp.com',
      website: 'https://www.pamp.com',
      description: 'Precious Metals Products - Swiss quality gold bars',
      minOrder: 100,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 7, insurance: true }, // Free over $100
        { method: 'Express', cost: 25, estimatedDays: 3, insurance: true },
        { method: 'Overnight', cost: 55, estimatedDays: 1, insurance: true }
      ],
      supportedCountries: ['CH', 'EU', 'UK', 'US', 'CA', 'AU'],
      insurance: { covered: true, amount: 100000 },
      location: {
        lat: 46.2044,
        lng: 6.1432,
        address: 'Castel San Pietro',
        city: 'Ticino',
        country: 'Switzerland'
      },
      supportsBartering: true
    });

    // APMEX
    this.physicalDealers.set('apmex', {
      id: 'apmex',
      name: 'APMEX',
      verified: true,
      type: 'dealer',
      country: 'USA',
      apiEndpoint: 'https://api.apmex.com',
      website: 'https://www.apmex.com',
      description: 'Largest online precious metals dealer',
      minOrder: 99,
      shippingOptions: [
        { method: 'Standard', cost: 9.95, estimatedDays: 5, insurance: true },
        { method: 'Express', cost: 19.95, estimatedDays: 2, insurance: true },
        { method: 'Overnight', cost: 39.95, estimatedDays: 1, insurance: true }
      ],
      supportedCountries: ['US', 'CA'],
      insurance: { covered: true, amount: 100000 },
      location: {
        lat: 35.4676,
        lng: -97.5164,
        address: 'Oklahoma City',
        city: 'Oklahoma',
        country: 'United States'
      },
      supportsBartering: true
    });

    // JM Bullion
    this.physicalDealers.set('jmbullion', {
      id: 'jmbullion',
      name: 'JM Bullion',
      verified: true,
      type: 'dealer',
      country: 'USA',
      apiEndpoint: 'https://api.jmbullion.com',
      website: 'https://www.jmbullion.com',
      description: 'Trusted precious metals dealer',
      minOrder: 199,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 7, insurance: true }, // Free over $199
        { method: 'Express', cost: 19.95, estimatedDays: 3, insurance: true },
        { method: 'Overnight', cost: 49.95, estimatedDays: 1, insurance: true }
      ],
      supportedCountries: ['US'],
      insurance: { covered: true },
      location: {
        lat: 32.7767,
        lng: -96.7970,
        address: 'Dallas',
        city: 'Texas',
        country: 'United States'
      },
      supportsBartering: true
    });

    // GoldSilver.com
    this.physicalDealers.set('goldsilver', {
      id: 'goldsilver',
      name: 'GoldSilver.com',
      verified: true,
      type: 'dealer',
      country: 'USA',
      apiEndpoint: 'https://api.goldsilver.com',
      website: 'https://www.goldsilver.com',
      description: 'Mike Maloney\'s GoldSilver.com',
      minOrder: 500,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 5, insurance: true }, // Free over $500
        { method: 'Express', cost: 25, estimatedDays: 2, insurance: true }
      ],
      supportedCountries: ['US', 'CA', 'UK', 'AU'],
      insurance: { covered: true },
      location: {
        lat: 34.0522,
        lng: -118.2437,
        address: 'Los Angeles',
        city: 'California',
        country: 'United States'
      },
      supportsBartering: true
    });

    // SD Bullion
    this.physicalDealers.set('sdbullion', {
      id: 'sdbullion',
      name: 'SD Bullion',
      verified: true,
      type: 'dealer',
      country: 'USA',
      apiEndpoint: 'https://api.sdbullion.com',
      website: 'https://www.sdbullion.com',
      description: 'Lowest prices on gold and silver',
      minOrder: 99,
      shippingOptions: [
        { method: 'Standard', cost: 9.99, estimatedDays: 5, insurance: true },
        { method: 'Express', cost: 24.99, estimatedDays: 2, insurance: true }
      ],
      supportedCountries: ['US'],
      insurance: { covered: true },
      location: {
        lat: 32.7157,
        lng: -117.1611,
        address: 'San Diego',
        city: 'California',
        country: 'United States'
      },
      supportsBartering: true
    });

    // ===== MARKETPLACES =====

    // eBay Gold
    this.physicalDealers.set('ebay_gold', {
      id: 'ebay_gold',
      name: 'eBay Gold',
      verified: true,
      type: 'marketplace',
      country: 'USA',
      apiEndpoint: 'https://api.ebay.com',
      website: 'https://www.ebay.com',
      description: 'Gold products on eBay marketplace',
      minOrder: 50,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 7, insurance: false }, // Varies by seller
        { method: 'Express', cost: 15, estimatedDays: 3, insurance: false }
      ],
      supportedCountries: ['US', 'UK', 'CA', 'AU', 'EU'],
      insurance: { covered: false }, // Varies by seller
      supportsBartering: false // Marketplace - individual sellers
    });

    // Amazon Gold
    this.physicalDealers.set('amazon_gold', {
      id: 'amazon_gold',
      name: 'Amazon Gold',
      verified: true,
      type: 'marketplace',
      country: 'USA',
      apiEndpoint: 'https://webservices.amazon.com',
      website: 'https://www.amazon.com',
      description: 'Gold products on Amazon marketplace',
      minOrder: 50,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 5, insurance: false }, // Prime eligible
        { method: 'Express', cost: 0, estimatedDays: 2, insurance: false } // Prime
      ],
      supportedCountries: ['US', 'UK', 'CA', 'AU', 'EU'],
      insurance: { covered: false }, // Varies by seller
      supportsBartering: false // Marketplace - individual sellers
    });

    // ===== ADDITIONAL COUNTRY MINTS =====

    // French Mint (Monnaie de Paris)
    this.physicalDealers.set('french_mint', {
      id: 'french_mint',
      name: 'Monnaie de Paris',
      verified: true,
      type: 'mint',
      country: 'France',
      website: 'https://www.monnaiedeparis.fr',
      description: 'French Mint - Since 864 AD',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 35, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['FR', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 48.8566,
        lng: 2.3522,
        address: '11 Quai de Conti',
        city: 'Paris',
        country: 'France'
      },
      supportsBartering: true
    });

    // German Mint
    this.physicalDealers.set('german_mint', {
      id: 'german_mint',
      name: 'German State Mints',
      verified: true,
      type: 'mint',
      country: 'Germany',
      website: 'https://www.muenze-deutschland.de',
      description: 'Official German state mints',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['DE', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 52.5200,
        lng: 13.4050,
        address: 'Berlin',
        city: 'Berlin',
        country: 'Germany'
      },
      supportsBartering: true
    });

    // Italian Mint
    this.physicalDealers.set('italian_mint', {
      id: 'italian_mint',
      name: 'Istituto Poligrafico e Zecca dello Stato',
      verified: true,
      type: 'mint',
      country: 'Italy',
      website: 'https://www.ipzs.it',
      description: 'Italian State Mint',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 35, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['IT', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 41.9028,
        lng: 12.4964,
        address: 'Rome',
        city: 'Rome',
        country: 'Italy'
      },
      supportsBartering: true
    });

    // Spanish Mint
    this.physicalDealers.set('spanish_mint', {
      id: 'spanish_mint',
      name: 'Real Casa de la Moneda',
      verified: true,
      type: 'mint',
      country: 'Spain',
      website: 'https://www.fnmt.es',
      description: 'Spanish Royal Mint',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 35, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['ES', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 40.4168,
        lng: -3.7038,
        address: 'Madrid',
        city: 'Madrid',
        country: 'Spain'
      },
      supportsBartering: true
    });

    // Japanese Mint
    this.physicalDealers.set('japanese_mint', {
      id: 'japanese_mint',
      name: 'Japan Mint',
      verified: true,
      type: 'mint',
      country: 'Japan',
      website: 'https://www.mint.go.jp',
      description: 'Official mint of Japan',
      minOrder: 300,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['JP', 'US', 'UK', 'AU'],
      insurance: { covered: true },
      location: {
        lat: 34.6937,
        lng: 135.5023,
        address: 'Osaka',
        city: 'Osaka',
        country: 'Japan'
      },
      supportsBartering: true
    });

    // Indian Mint
    this.physicalDealers.set('indian_mint', {
      id: 'indian_mint',
      name: 'India Government Mint',
      verified: true,
      type: 'mint',
      country: 'India',
      website: 'https://www.igm.gov.in',
      description: 'Official mints of India',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['IN', 'US', 'UK', 'AU'],
      insurance: { covered: true },
      location: {
        lat: 28.6139,
        lng: 77.2090,
        address: 'New Delhi',
        city: 'New Delhi',
        country: 'India'
      },
      supportsBartering: true
    });

    // Russian Mint
    this.physicalDealers.set('russian_mint', {
      id: 'russian_mint',
      name: 'Goznak',
      verified: true,
      type: 'mint',
      country: 'Russia',
      website: 'https://www.goznak.ru',
      description: 'Russian State Mint',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 35, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 70, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['RU', 'EU', 'UK'],
      insurance: { covered: true },
      location: {
        lat: 55.7558,
        lng: 37.6173,
        address: 'Moscow',
        city: 'Moscow',
        country: 'Russia'
      },
      supportsBartering: true
    });

    // Brazilian Mint
    this.physicalDealers.set('brazilian_mint', {
      id: 'brazilian_mint',
      name: 'Casa da Moeda do Brasil',
      verified: true,
      type: 'mint',
      country: 'Brazil',
      website: 'https://www.casadamoeda.gov.br',
      description: 'Brazilian Mint',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['BR', 'US', 'CA'],
      insurance: { covered: true },
      location: {
        lat: -22.9068,
        lng: -43.1729,
        address: 'Rio de Janeiro',
        city: 'Rio de Janeiro',
        country: 'Brazil'
      },
      supportsBartering: true
    });

    // New Zealand Mint
    this.physicalDealers.set('nz_mint', {
      id: 'nz_mint',
      name: 'New Zealand Mint',
      verified: true,
      type: 'mint',
      country: 'New Zealand',
      website: 'https://www.nzmint.com',
      description: 'New Zealand Mint',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 10, insurance: true }, // Free over NZ$150
        { method: 'Express', cost: 25, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['NZ', 'AU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: -36.8485,
        lng: 174.7633,
        address: 'Auckland',
        city: 'Auckland',
        country: 'New Zealand'
      },
      supportsBartering: true
    });

    // Singapore Mint
    this.physicalDealers.set('singapore_mint', {
      id: 'singapore_mint',
      name: 'Singapore Mint',
      verified: true,
      type: 'mint',
      country: 'Singapore',
      website: 'https://www.singaporemint.com',
      description: 'Singapore Mint',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['SG', 'US', 'UK', 'AU', 'EU'],
      insurance: { covered: true },
      location: {
        lat: 1.3521,
        lng: 103.8198,
        address: 'Singapore',
        city: 'Singapore',
        country: 'Singapore'
      },
      supportsBartering: true
    });
  }

  /**
   * Get current gold price (XAUT)
   */
  async getGoldPrice(): Promise<number> {
    // Check cache
    if (this.priceCache && Date.now() - this.priceCache.timestamp < this.PRICE_CACHE_TTL) {
      return this.priceCache.price;
    }

    try {
      // Fetch from multiple sources and average
      const prices: number[] = [];
      
      // Fetch from CoinGecko or similar
      // For now, use mock price
      const price = await this.fetchGoldPriceFromAPI();
      
      this.priceCache = {
        price,
        timestamp: Date.now()
      };
      
      return price;
    } catch (error) {
      console.error('Error fetching gold price:', error);
      // Return cached price if available, otherwise default
      return this.priceCache?.price || 2000;
    }
  }

  /**
   * Fetch gold price from API (mock implementation)
   */
  private async fetchGoldPriceFromAPI(): Promise<number> {
    // Mock implementation - replace with actual API call
    // Could use CoinGecko API: https://api.coingecko.com/api/v3/simple/price?ids=tether-gold&vs_currencies=usd
    return 2000 + (Math.random() - 0.5) * 50; // Mock price around $2000
  }

  /**
   * Get all custodians
   */
  getAllCustodians(): GoldCustodian[] {
    return Array.from(this.custodians.values());
  }

  /**
   * Get custodian by ID
   */
  getCustodian(custodianId: string): GoldCustodian | null {
    return this.custodians.get(custodianId) || null;
  }

  /**
   * Get purchase quote from custodian
   */
  async getPurchaseQuote(
    custodianId: string,
    amount: number // Amount of XAUT to purchase
  ): Promise<GoldPurchaseQuote | null> {
    const custodian = this.custodians.get(custodianId);
    if (!custodian) {
      return null;
    }

    // Update price
    const price = await this.getGoldPrice();
    
    // Calculate fees
    const baseCost = amount * price;
    const fees = baseCost * (custodian.fees / 100);
    const totalCost = baseCost + fees;

    // Check minimum purchase
    if (amount < custodian.minPurchase) {
      throw new Error(`Minimum purchase is ${custodian.minPurchase} XAUT`);
    }

    // Estimate delivery (usually instant for digital gold)
    const estimatedDelivery = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes

    return {
      custodian: custodianId,
      amount,
      price,
      fees,
      totalCost,
      estimatedDelivery
    };
  }

  /**
   * Purchase gold through custodian
   */
  async purchaseGold(
    custodianId: string,
    amount: number,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank'
  ): Promise<GoldPurchaseResult> {
    try {
      const custodian = this.custodians.get(custodianId);
      if (!custodian) {
        return {
          success: false,
          error: 'Invalid custodian'
        };
      }

      // Get quote
      const quote = await this.getPurchaseQuote(custodianId, amount);
      if (!quote) {
        return {
          success: false,
          error: 'Failed to get quote'
        };
      }

      // Process payment (mock implementation)
      const transactionId = await this.processPayment(
        custodianId,
        quote.totalCost,
        userId,
        paymentMethod
      );

      // Transfer XAUT to user (mock implementation)
      await this.transferXAUT(custodianId, userId, amount, transactionId);

      return {
        success: true,
        transactionId,
        custodian: custodianId,
        amount
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Purchase failed'
      };
    }
  }

  /**
   * Process payment (mock implementation)
   */
  private async processPayment(
    custodianId: string,
    amount: number,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank'
  ): Promise<string> {
    // Mock implementation - replace with actual payment processing
    return `tx_${Date.now()}_${custodianId}`;
  }

  /**
   * Transfer XAUT to user (mock implementation)
   */
  private async transferXAUT(
    custodianId: string,
    userId: string,
    amount: number,
    transactionId: string
  ): Promise<void> {
    // Mock implementation - replace with actual XAUT transfer
    console.log(`Transferring ${amount} XAUT to user ${userId} via ${custodianId}`);
  }

  /**
   * Compare prices across all custodians
   */
  async compareCustodianPrices(amount: number): Promise<Array<{
    custodian: GoldCustodian;
    quote: GoldPurchaseQuote;
  }>> {
    const comparisons: Array<{
      custodian: GoldCustodian;
      quote: GoldPurchaseQuote;
    }> = [];

    for (const custodian of this.custodians.values()) {
      try {
        const quote = await this.getPurchaseQuote(custodian.id, amount);
        if (quote) {
          comparisons.push({ custodian, quote });
        }
      } catch (error) {
        console.error(`Error getting quote from ${custodian.name}:`, error);
      }
    }

    // Sort by total cost
    comparisons.sort((a, b) => a.quote.totalCost - b.quote.totalCost);

    return comparisons;
  }

  /**
   * Get all physical gold dealers
   */
  getAllPhysicalDealers(): PhysicalGoldDealer[] {
    return Array.from(this.physicalDealers.values());
  }

  /**
   * Get physical gold dealers with map locations
   */
  getPhysicalDealersWithLocations(): PhysicalGoldDealer[] {
    return Array.from(this.physicalDealers.values())
      .filter(dealer => dealer.location !== undefined);
  }

  /**
   * Get physical gold dealer by ID
   */
  getPhysicalDealer(dealerId: string): PhysicalGoldDealer | null {
    return this.physicalDealers.get(dealerId) || null;
  }

  /**
   * Get dealers by country
   */
  getDealersByCountry(country: string): PhysicalGoldDealer[] {
    return Array.from(this.physicalDealers.values())
      .filter(dealer => dealer.country === country || dealer.supportedCountries.includes(country));
  }

  /**
   * Get dealers by type
   */
  getDealersByType(type: 'mint' | 'dealer' | 'marketplace'): PhysicalGoldDealer[] {
    return Array.from(this.physicalDealers.values())
      .filter(dealer => dealer.type === type);
  }

  /**
   * Search physical gold products
   */
  async searchPhysicalGold(
    dealerId: string,
    filters?: {
      type?: 'bar' | 'coin' | 'round' | 'medal';
      minWeight?: number;
      maxWeight?: number;
      maxPrice?: number;
    }
  ): Promise<PhysicalGoldProduct[]> {
    const dealer = this.physicalDealers.get(dealerId);
    if (!dealer) {
      return [];
    }

    // Mock implementation - would call dealer API
    // This would integrate with APMEX, JM Bullion, etc. APIs
    const goldPrice = await this.getGoldPrice();
    const mockProducts: PhysicalGoldProduct[] = [
      {
        id: `${dealerId}_1oz_gold_bar`,
        type: 'bar',
        weight: 1,
        purity: 0.9999,
        brand: dealer.name,
        name: '1 oz Gold Bar',
        description: '1 troy ounce .9999 fine gold bar',
        price: goldPrice * 1.05, // 5% premium
        barteringPrice: (goldPrice * 1.05) / 100, // Example: 1 § = $100
        inStock: true,
        dealer: dealerId
      },
      {
        id: `${dealerId}_1oz_gold_coin`,
        type: 'coin',
        weight: 1,
        purity: 0.9999,
        brand: dealer.name,
        name: '1 oz Gold Coin',
        description: '1 troy ounce .9999 fine gold coin',
        price: goldPrice * 1.08, // 8% premium for coins
        barteringPrice: (goldPrice * 1.08) / 100,
        inStock: true,
        dealer: dealerId
      }
    ];

    return mockProducts.filter(product => {
      if (filters?.type && product.type !== filters.type) return false;
      if (filters?.minWeight && product.weight < filters.minWeight) return false;
      if (filters?.maxWeight && product.weight > filters.maxWeight) return false;
      if (filters?.maxPrice && product.price > filters.maxPrice) return false;
      return true;
    });
  }

  /**
   * Get quote for physical gold purchase
   */
  async getPhysicalGoldQuote(
    dealerId: string,
    productId: string,
    quantity: number,
    shippingMethod: string,
    shippingAddress: ShippingAddress
  ): Promise<PhysicalGoldQuote | null> {
    const dealer = this.physicalDealers.get(dealerId);
    if (!dealer) {
      return null;
    }

    // Get product (would fetch from dealer API)
    const products = await this.searchPhysicalGold(dealerId);
    const product = products.find(p => p.id === productId);
    if (!product || !product.inStock) {
      return null;
    }

    const subtotal = product.price * quantity;

    // Check minimum order
    if (subtotal < dealer.minOrder) {
      throw new Error(`Minimum order is $${dealer.minOrder}`);
    }

    // Get shipping option
    const shippingOption = dealer.shippingOptions.find(opt => opt.method === shippingMethod);
    if (!shippingOption) {
      throw new Error(`Invalid shipping method: ${shippingMethod}`);
    }

    // Calculate shipping cost (may be free over certain amount)
    let shippingCost = shippingOption.cost;
    if (subtotal >= dealer.minOrder && shippingOption.method === 'Standard') {
      shippingCost = 0; // Free shipping over minimum
    }

    // Calculate insurance (usually included)
    const insurance = shippingOption.insurance ? subtotal * 0.01 : 0; // 1% of order value

    // Calculate taxes (varies by state/country)
    const taxes = this.calculateTaxes(subtotal, shippingAddress);

    const totalCost = subtotal + shippingCost + insurance + (taxes || 0);

    // Calculate bartering total if supported
    let barteringTotal: number | undefined;
    if (dealer.supportsBartering && product.barteringPrice) {
      barteringTotal = product.barteringPrice * quantity;
    }

    // Estimate delivery date
    const estimatedDelivery = new Date(
      Date.now() + shippingOption.estimatedDays * 24 * 60 * 60 * 1000
    ).toISOString();

    return {
      product,
      quantity,
      pricePerUnit: product.price,
      subtotal,
      shipping: {
        cost: shippingCost,
        method: shippingMethod,
        estimatedDays: shippingOption.estimatedDays,
        insurance
      },
      taxes,
      totalCost,
      barteringTotal,
      estimatedDelivery
    };
  }

  /**
   * Purchase physical gold
   */
  async purchasePhysicalGold(
    dealerId: string,
    productId: string,
    quantity: number,
    shippingMethod: string,
    shippingAddress: ShippingAddress,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank' | 'bartering',
    transactionHash?: string,
    barteringAmount?: number // Amount in § if using bartering
  ): Promise<{
    success: boolean;
    order?: PhysicalGoldOrder;
    error?: string;
  }> {
    try {
      const dealer = this.physicalDealers.get(dealerId);
      if (!dealer) {
        return { success: false, error: 'Invalid dealer' };
      }

      // Check bartering support
      if (paymentMethod === 'bartering' && !dealer.supportsBartering) {
        return { success: false, error: 'This dealer does not support bartering (§)' };
      }

      // Get quote
      const quote = await this.getPhysicalGoldQuote(
        dealerId,
        productId,
        quantity,
        shippingMethod,
        shippingAddress
      );

      if (!quote) {
        return { success: false, error: 'Failed to get quote' };
      }

      // Validate bartering amount if using bartering
      if (paymentMethod === 'bartering') {
        if (!barteringAmount || !quote.barteringTotal) {
          return { success: false, error: 'Bartering amount required' };
        }
        if (barteringAmount < quote.barteringTotal) {
          return { success: false, error: `Insufficient bartering amount. Required: ${quote.barteringTotal} §` };
        }
      }

      // Process payment
      const paymentResult = await this.processPhysicalGoldPayment(
        dealerId,
        paymentMethod === 'bartering' ? (barteringAmount || 0) : quote.totalCost,
        userId,
        paymentMethod,
        transactionHash,
        barteringAmount
      );

      if (!paymentResult.success) {
        return { success: false, error: paymentResult.error };
      }

      // Create order
      const orderId = `gold_order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const order: PhysicalGoldOrder = {
        id: orderId,
        userId,
        product: quote.product,
        quantity,
        shippingAddress,
        quote,
        status: 'confirmed',
        transactionHash: paymentResult.transactionHash,
        createdAt: new Date().toISOString()
      };

      // Store order
      this.physicalOrders.set(orderId, order);

      // Place order with dealer (would call dealer API)
      await this.placeOrderWithDealer(dealerId, order);

      return {
        success: true,
        order
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Purchase failed'
      };
    }
  }

  /**
   * Calculate taxes based on shipping address
   */
  private calculateTaxes(subtotal: number, address: ShippingAddress): number | undefined {
    // Tax-exempt states for precious metals (varies by state)
    const taxExemptStates = ['DE', 'MT', 'NH', 'OR'];
    
    if (address.country !== 'US') {
      return undefined; // International taxes vary
    }

    if (taxExemptStates.includes(address.state)) {
      return 0;
    }

    // Some states charge sales tax on precious metals
    // This would need to be configured per state
    return undefined; // Would calculate based on state tax rates
  }

  /**
   * Process payment for physical gold
   */
  private async processPhysicalGoldPayment(
    dealerId: string,
    amount: number,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank' | 'bartering',
    transactionHash?: string,
    barteringAmount?: number
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    // Mock implementation - would integrate with payment processors
    if (paymentMethod === 'crypto' && transactionHash) {
      return {
        success: true,
        transactionHash
      };
    }

    if (paymentMethod === 'bartering' && barteringAmount) {
      // Process bartering payment (would integrate with bartering system)
      return {
        success: true,
        transactionHash: `barter_${Date.now()}_${dealerId}_${barteringAmount}§`
      };
    }

    // For card/bank, would process through payment gateway
    return {
      success: true,
      transactionHash: `tx_${Date.now()}_${dealerId}`
    };
  }

  /**
   * Place order with dealer
   */
  private async placeOrderWithDealer(
    dealerId: string,
    order: PhysicalGoldOrder
  ): Promise<void> {
    // Mock implementation - would call dealer API to place order
    console.log(`Placing order ${order.id} with ${dealerId}`);
    
    // In production, this would:
    // 1. Call dealer's order API
    // 2. Get order confirmation
    // 3. Update order status
    // 4. Get tracking number when shipped
  }

  /**
   * Get user's physical gold orders
   */
  getUserPhysicalGoldOrders(userId: string): PhysicalGoldOrder[] {
    return Array.from(this.physicalOrders.values())
      .filter(order => order.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get physical gold order by ID
   */
  getPhysicalGoldOrder(orderId: string): PhysicalGoldOrder | null {
    return this.physicalOrders.get(orderId) || null;
  }

  /**
   * Update order tracking
   */
  async updateOrderTracking(orderId: string, trackingNumber: string): Promise<void> {
    const order = this.physicalOrders.get(orderId);
    if (order) {
      order.trackingNumber = trackingNumber;
      order.status = 'shipped';
      order.shippedAt = new Date().toISOString();
      this.physicalOrders.set(orderId, order);
    }
  }

  /**
   * Get map locations for all dealers
   */
  getDealerMapLocations(): Array<{
    id: string;
    name: string;
    type: 'mint' | 'dealer' | 'marketplace';
    coordinates: { lat: number; lng: number };
    address: string;
    city: string;
    country: string;
  }> {
    return Array.from(this.physicalDealers.values())
      .filter(dealer => dealer.location !== undefined)
      .map(dealer => ({
        id: dealer.id,
        name: dealer.name,
        type: dealer.type,
        coordinates: { lat: dealer.location!.lat, lng: dealer.location!.lng },
        address: dealer.location!.address,
        city: dealer.location!.city,
        country: dealer.location!.country
      }));
  }
}

export default GoldPurchaseService.getInstance();


