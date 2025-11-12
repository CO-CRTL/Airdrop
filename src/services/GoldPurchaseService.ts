/**
 * Gold Purchase Service
 * Manages gold (XAUT) purchases through trusted custodians
 * Supports both digital and physical gold delivery
 * Bartering symbol: §
 * 
 * Note: We encourage tools and integrations, but actual services are provided
 * by Partners/Parents. Tax calculations are handled by providers, not us.
 * Supports bartering with both § (bartering units) and XAUT (Tether Gold).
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
  xautBarteringPrice?: number; // Price in XAUT (Tether Gold) for bartering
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
  // Taxes handled by providers - we don't calculate
  totalCost: number;
  barteringTotal?: number; // Total in bartering units (§)
  xautBarteringTotal?: number; // Total in XAUT (Tether Gold) for bartering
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

    // Note: Chinese Mint removed - regulatory considerations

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

    // Note: Russian Mint removed - sanctions/regulatory considerations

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
      description: 'Singapore Mint - Established 1968',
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

    // ===== ADDITIONAL COUNTRY MINTS =====

    // Argentina
    this.physicalDealers.set('argentina_mint', {
      id: 'argentina_mint',
      name: 'Casa de Moneda de la Republica Argentina',
      verified: true,
      type: 'mint',
      country: 'Argentina',
      website: 'https://www.casademoneda.gob.ar',
      description: 'Argentine Mint - Established 1875',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['AR', 'US', 'CA', 'BR'],
      insurance: { covered: true },
      location: {
        lat: -34.6037,
        lng: -58.3816,
        address: 'Buenos Aires',
        city: 'Buenos Aires',
        country: 'Argentina'
      },
      supportsBartering: true
    });

    // Royal Australian Mint (in addition to Perth Mint)
    this.physicalDealers.set('royal_australian_mint', {
      id: 'royal_australian_mint',
      name: 'Royal Australian Mint',
      verified: true,
      type: 'mint',
      country: 'Australia',
      website: 'https://www.ramint.gov.au',
      description: 'Royal Australian Mint - Established 1965',
      minOrder: 150,
      shippingOptions: [
        { method: 'Standard', cost: 0, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 25, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['AU', 'US', 'UK', 'CA', 'NZ'],
      insurance: { covered: true },
      location: {
        lat: -35.2809,
        lng: 149.1300,
        address: 'Denison Street',
        city: 'Canberra',
        country: 'Australia'
      },
      supportsBartering: true
    });

    // Belgium
    this.physicalDealers.set('belgian_mint', {
      id: 'belgian_mint',
      name: 'Royal Belgian Mint',
      verified: true,
      type: 'mint',
      country: 'Belgium',
      website: 'https://www.monnaiedebruxelles.be',
      description: 'Royal Belgian Mint - Established 1291',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['BE', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 50.8503,
        lng: 4.3517,
        address: 'Brussels',
        city: 'Brussels',
        country: 'Belgium'
      },
      supportsBartering: true
    });

    // Bulgaria
    this.physicalDealers.set('bulgarian_mint', {
      id: 'bulgarian_mint',
      name: 'Bulgarian Mint',
      verified: true,
      type: 'mint',
      country: 'Bulgaria',
      website: 'https://www.bnb.bg',
      description: 'Bulgarian Mint - Established 1952',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['BG', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 42.6977,
        lng: 23.3219,
        address: 'Sofia',
        city: 'Sofia',
        country: 'Bulgaria'
      },
      supportsBartering: true
    });

    // Chile
    this.physicalDealers.set('chile_mint', {
      id: 'chile_mint',
      name: 'Casa de Moneda de Chile',
      verified: true,
      type: 'mint',
      country: 'Chile',
      website: 'https://www.casademoneda.cl',
      description: 'Chilean Mint - Established 1743',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['CL', 'US', 'CA', 'BR'],
      insurance: { covered: true },
      location: {
        lat: -33.4489,
        lng: -70.6693,
        address: 'Santiago',
        city: 'Santiago',
        country: 'Chile'
      },
      supportsBartering: true
    });

    // Colombia
    this.physicalDealers.set('colombia_mint', {
      id: 'colombia_mint',
      name: 'Fábrica de Moneda',
      verified: true,
      type: 'mint',
      country: 'Colombia',
      website: 'https://www.banrep.gov.co',
      description: 'Colombian Mint - Established 1982',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['CO', 'US', 'CA'],
      insurance: { covered: true },
      location: {
        lat: 4.7110,
        lng: -74.0721,
        address: 'Bogotá',
        city: 'Bogotá',
        country: 'Colombia'
      },
      supportsBartering: true
    });

    // Croatia
    this.physicalDealers.set('croatian_mint', {
      id: 'croatian_mint',
      name: 'Croatian Mint',
      verified: true,
      type: 'mint',
      country: 'Croatia',
      website: 'https://www.hnb.hr',
      description: 'Croatian Mint - Established 1993',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['HR', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 45.8150,
        lng: 15.9819,
        address: 'Zagreb',
        city: 'Zagreb',
        country: 'Croatia'
      },
      supportsBartering: true
    });

    // Cyprus
    this.physicalDealers.set('cyprus_mint', {
      id: 'cyprus_mint',
      name: 'Central Bank of Cyprus',
      verified: true,
      type: 'mint',
      country: 'Cyprus',
      website: 'https://www.centralbank.cy',
      description: 'Central Bank of Cyprus - Established 1963',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['CY', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 35.1856,
        lng: 33.3823,
        address: 'Nicosia',
        city: 'Nicosia',
        country: 'Cyprus'
      },
      supportsBartering: true
    });

    // Czech Republic - Czech Mint
    this.physicalDealers.set('czech_mint', {
      id: 'czech_mint',
      name: 'Czech Mint',
      verified: true,
      type: 'mint',
      country: 'Czech Republic',
      website: 'https://www.czech-mint.com',
      description: 'Czech Mint - Established 1993 (Private)',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['CZ', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 50.0755,
        lng: 14.4378,
        address: 'Prague',
        city: 'Prague',
        country: 'Czech Republic'
      },
      supportsBartering: true
    });

    // Czech Republic - Prague Mint
    this.physicalDealers.set('prague_mint', {
      id: 'prague_mint',
      name: 'Prague Mint',
      verified: true,
      type: 'mint',
      country: 'Czech Republic',
      website: 'https://www.praguemint.com',
      description: 'Prague Mint - Established 2011 (Private)',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['CZ', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 50.0755,
        lng: 14.4378,
        address: 'Prague',
        city: 'Prague',
        country: 'Czech Republic'
      },
      supportsBartering: true
    });

    // Egypt
    this.physicalDealers.set('egypt_mint', {
      id: 'egypt_mint',
      name: 'Central Bank of Egypt',
      verified: true,
      type: 'mint',
      country: 'Egypt',
      website: 'https://www.cbe.org.eg',
      description: 'Central Bank of Egypt - Established 1961',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['EG', 'UK', 'US', 'EU'],
      insurance: { covered: true },
      location: {
        lat: 30.0444,
        lng: 31.2357,
        address: 'Cairo',
        city: 'Cairo',
        country: 'Egypt'
      },
      supportsBartering: true
    });

    // Fiji
    this.physicalDealers.set('fiji_mint', {
      id: 'fiji_mint',
      name: 'Reserve Bank of Fiji',
      verified: true,
      type: 'mint',
      country: 'Fiji',
      website: 'https://www.rbf.gov.fj',
      description: 'Reserve Bank of Fiji - Established 1984',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['FJ', 'AU', 'NZ', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: -18.1416,
        lng: 178.4419,
        address: 'Suva',
        city: 'Suva',
        country: 'Fiji'
      },
      supportsBartering: true
    });

    // Finland
    this.physicalDealers.set('finnish_mint', {
      id: 'finnish_mint',
      name: 'Mint of Finland',
      verified: true,
      type: 'mint',
      country: 'Finland',
      website: 'https://www.suomenrahapaja.fi',
      description: 'Mint of Finland - Established 1860',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['FI', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 60.1699,
        lng: 24.9384,
        address: 'Helsinki',
        city: 'Helsinki',
        country: 'Finland'
      },
      supportsBartering: true
    });

    // Germany - Multiple mints
    this.physicalDealers.set('bavarian_mint', {
      id: 'bavarian_mint',
      name: 'Bavarian Central Mint',
      verified: true,
      type: 'mint',
      country: 'Germany',
      website: 'https://www.bayern.de',
      description: 'Bavarian Central Mint - Established 1158',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['DE', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 48.1351,
        lng: 11.5820,
        address: 'Munich',
        city: 'Munich',
        country: 'Germany'
      },
      supportsBartering: true
    });

    this.physicalDealers.set('berlin_mint', {
      id: 'berlin_mint',
      name: 'Staatliche Münze Berlin',
      verified: true,
      type: 'mint',
      country: 'Germany',
      website: 'https://www.muenze-berlin.de',
      description: 'Berlin State Mint',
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

    this.physicalDealers.set('hamburg_mint', {
      id: 'hamburg_mint',
      name: 'Hamburgische Münze',
      verified: true,
      type: 'mint',
      country: 'Germany',
      website: 'https://www.hamburgische-muenze.de',
      description: 'Hamburg Mint - Established 834',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['DE', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 53.5511,
        lng: 9.9937,
        address: 'Hamburg',
        city: 'Hamburg',
        country: 'Germany'
      },
      supportsBartering: true
    });

    // Greece
    this.physicalDealers.set('greek_mint', {
      id: 'greek_mint',
      name: 'Bank of Greece',
      verified: true,
      type: 'mint',
      country: 'Greece',
      website: 'https://www.bankofgreece.gr',
      description: 'Bank of Greece - Established 1927',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['GR', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 37.9838,
        lng: 23.7275,
        address: 'Athens',
        city: 'Athens',
        country: 'Greece'
      },
      supportsBartering: true
    });

    // Guatemala
    this.physicalDealers.set('guatemala_mint', {
      id: 'guatemala_mint',
      name: 'Casa de Moneda de Guatemala',
      verified: true,
      type: 'mint',
      country: 'Guatemala',
      website: 'https://www.banguat.gob.gt',
      description: 'Guatemalan Mint - Established 1733',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['GT', 'US', 'CA', 'MX'],
      insurance: { covered: true },
      location: {
        lat: 14.6349,
        lng: -90.5069,
        address: 'Guatemala City',
        city: 'Guatemala City',
        country: 'Guatemala'
      },
      supportsBartering: true
    });

    // Hungary
    this.physicalDealers.set('hungarian_mint', {
      id: 'hungarian_mint',
      name: 'Hungarian Mint',
      verified: true,
      type: 'mint',
      country: 'Hungary',
      website: 'https://www.penzvero.hu',
      description: 'Hungarian Mint - Established 1001',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['HU', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 47.4979,
        lng: 19.0402,
        address: 'Budapest',
        city: 'Budapest',
        country: 'Hungary'
      },
      supportsBartering: true
    });

    // Iceland
    this.physicalDealers.set('iceland_mint', {
      id: 'iceland_mint',
      name: 'Central Bank of Iceland',
      verified: true,
      type: 'mint',
      country: 'Iceland',
      website: 'https://www.cb.is',
      description: 'Central Bank of Iceland - Established 1961',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['IS', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 64.1470,
        lng: -21.9408,
        address: 'Reykjavik',
        city: 'Reykjavik',
        country: 'Iceland'
      },
      supportsBartering: true
    });

    // Indonesia
    this.physicalDealers.set('indonesia_mint', {
      id: 'indonesia_mint',
      name: 'Perum Peruri',
      verified: true,
      type: 'mint',
      country: 'Indonesia',
      website: 'https://www.peruri.co.id',
      description: 'Indonesian Mint - Established 1971',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['ID', 'US', 'UK', 'AU', 'SG'],
      insurance: { covered: true },
      location: {
        lat: -6.2088,
        lng: 106.8456,
        address: 'Jakarta',
        city: 'Jakarta',
        country: 'Indonesia'
      },
      supportsBartering: true
    });

    // Ireland
    this.physicalDealers.set('irish_mint', {
      id: 'irish_mint',
      name: 'Currency Centre',
      verified: true,
      type: 'mint',
      country: 'Ireland',
      website: 'https://www.centralbank.ie',
      description: 'Irish Currency Centre - Established 1978',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['IE', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 53.3498,
        lng: -6.2603,
        address: 'Dublin',
        city: 'Dublin',
        country: 'Ireland'
      },
      supportsBartering: true
    });

    // Jordan
    this.physicalDealers.set('jordan_mint', {
      id: 'jordan_mint',
      name: 'Central Bank of Jordan',
      verified: true,
      type: 'mint',
      country: 'Jordan',
      website: 'https://www.cbj.gov.jo',
      description: 'Central Bank of Jordan - Established 1964',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['JO', 'UK', 'US', 'EU'],
      insurance: { covered: true },
      location: {
        lat: 31.9539,
        lng: 35.9106,
        address: 'Amman',
        city: 'Amman',
        country: 'Jordan'
      },
      supportsBartering: true
    });

    // Lesotho
    this.physicalDealers.set('lesotho_mint', {
      id: 'lesotho_mint',
      name: 'Central Bank of Lesotho',
      verified: true,
      type: 'mint',
      country: 'Lesotho',
      website: 'https://www.centralbank.org.ls',
      description: 'Central Bank of Lesotho - Established 1978',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['LS', 'ZA', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: -29.3101,
        lng: 27.4786,
        address: 'Maseru',
        city: 'Maseru',
        country: 'Lesotho'
      },
      supportsBartering: true
    });

    // Lithuania
    this.physicalDealers.set('lithuanian_mint', {
      id: 'lithuanian_mint',
      name: 'Lithuanian Mint',
      verified: true,
      type: 'mint',
      country: 'Lithuania',
      website: 'https://www.lb.lt',
      description: 'Lithuanian Mint - Established 1990',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['LT', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 54.6872,
        lng: 25.2797,
        address: 'Vilnius',
        city: 'Vilnius',
        country: 'Lithuania'
      },
      supportsBartering: true
    });

    // Malaysia
    this.physicalDealers.set('malaysia_mint', {
      id: 'malaysia_mint',
      name: 'Royal Mint of Malaysia',
      verified: true,
      type: 'mint',
      country: 'Malaysia',
      website: 'https://www.bnm.gov.my',
      description: 'Royal Mint of Malaysia - Established 2000',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['MY', 'US', 'UK', 'AU', 'SG'],
      insurance: { covered: true },
      location: {
        lat: 3.1390,
        lng: 101.6869,
        address: 'Kuala Lumpur',
        city: 'Kuala Lumpur',
        country: 'Malaysia'
      },
      supportsBartering: true
    });

    // Netherlands
    this.physicalDealers.set('dutch_mint', {
      id: 'dutch_mint',
      name: 'Royal Dutch Mint',
      verified: true,
      type: 'mint',
      country: 'Netherlands',
      website: 'https://www.knm.nl',
      description: 'Royal Dutch Mint - Established 1567',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['NL', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 52.0907,
        lng: 5.1214,
        address: 'Utrecht',
        city: 'Utrecht',
        country: 'Netherlands'
      },
      supportsBartering: true
    });

    // Nigeria
    this.physicalDealers.set('nigerian_mint', {
      id: 'nigerian_mint',
      name: 'Nigerian Security Printing and Minting',
      verified: true,
      type: 'mint',
      country: 'Nigeria',
      website: 'https://www.nspmplc.com',
      description: 'Nigerian Mint - Established 1963',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['NG', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 6.5244,
        lng: 3.3792,
        address: 'Lagos',
        city: 'Lagos',
        country: 'Nigeria'
      },
      supportsBartering: true
    });

    // Norway
    this.physicalDealers.set('norwegian_mint', {
      id: 'norwegian_mint',
      name: 'Royal Norwegian Mint',
      verified: true,
      type: 'mint',
      country: 'Norway',
      website: 'https://www.norges-bank.no',
      description: 'Royal Norwegian Mint - Established 1686',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['NO', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 59.9139,
        lng: 10.7522,
        address: 'Oslo',
        city: 'Oslo',
        country: 'Norway'
      },
      supportsBartering: true
    });

    // Pakistan
    this.physicalDealers.set('pakistan_mint', {
      id: 'pakistan_mint',
      name: 'Pakistan Mint',
      verified: true,
      type: 'mint',
      country: 'Pakistan',
      website: 'https://www.sbp.org.pk',
      description: 'Pakistan Mint - Established 1942',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['PK', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 33.6844,
        lng: 73.0479,
        address: 'Islamabad',
        city: 'Islamabad',
        country: 'Pakistan'
      },
      supportsBartering: true
    });

    // Peru
    this.physicalDealers.set('peru_mint', {
      id: 'peru_mint',
      name: 'Casa Nacional de Moneda',
      verified: true,
      type: 'mint',
      country: 'Peru',
      website: 'https://www.bcrp.gob.pe',
      description: 'Peruvian Mint - Established 1565',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['PE', 'US', 'CA'],
      insurance: { covered: true },
      location: {
        lat: -12.0464,
        lng: -77.0428,
        address: 'Lima',
        city: 'Lima',
        country: 'Peru'
      },
      supportsBartering: true
    });

    // Poland
    this.physicalDealers.set('polish_mint', {
      id: 'polish_mint',
      name: 'Mennica Polska',
      verified: true,
      type: 'mint',
      country: 'Poland',
      website: 'https://www.mennica.com.pl',
      description: 'Polish Mint - Established 1766',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['PL', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 52.2297,
        lng: 21.0122,
        address: 'Warsaw',
        city: 'Warsaw',
        country: 'Poland'
      },
      supportsBartering: true
    });

    // Philippines
    this.physicalDealers.set('philippines_mint', {
      id: 'philippines_mint',
      name: 'Bangko Sentral ng Pilipinas',
      verified: true,
      type: 'mint',
      country: 'Philippines',
      website: 'https://www.bsp.gov.ph',
      description: 'Philippines Central Bank - Established 1993',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['PH', 'US', 'UK', 'AU', 'SG'],
      insurance: { covered: true },
      location: {
        lat: 14.5995,
        lng: 120.9842,
        address: 'Manila',
        city: 'Manila',
        country: 'Philippines'
      },
      supportsBartering: true
    });

    // Portugal
    this.physicalDealers.set('portuguese_mint', {
      id: 'portuguese_mint',
      name: 'Imprensa Nacional-Casa da Moeda',
      verified: true,
      type: 'mint',
      country: 'Portugal',
      website: 'https://www.incm.pt',
      description: 'Portuguese Mint - Established 13th century',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['PT', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 38.7223,
        lng: -9.1393,
        address: 'Lisbon',
        city: 'Lisbon',
        country: 'Portugal'
      },
      supportsBartering: true
    });

    // Romania
    this.physicalDealers.set('romanian_mint', {
      id: 'romanian_mint',
      name: 'Monetăria Statului',
      verified: true,
      type: 'mint',
      country: 'Romania',
      website: 'https://www.bnr.ro',
      description: 'Romanian Mint - Established 1870',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['RO', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 44.4268,
        lng: 26.1025,
        address: 'Bucharest',
        city: 'Bucharest',
        country: 'Romania'
      },
      supportsBartering: true
    });

    // Serbia
    this.physicalDealers.set('serbian_mint', {
      id: 'serbian_mint',
      name: 'Institute for Manufacturing Banknotes and Coins',
      verified: true,
      type: 'mint',
      country: 'Serbia',
      website: 'https://www.nbs.rs',
      description: 'Serbian Mint - Established 1929',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['RS', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 44.7866,
        lng: 20.4489,
        address: 'Belgrade',
        city: 'Belgrade',
        country: 'Serbia'
      },
      supportsBartering: true
    });

    // Sierra Leone
    this.physicalDealers.set('sierra_leone_mint', {
      id: 'sierra_leone_mint',
      name: 'Bank of Sierra Leone',
      verified: true,
      type: 'mint',
      country: 'Sierra Leone',
      website: 'https://www.bsl.gov.sl',
      description: 'Bank of Sierra Leone - Established 1963',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['SL', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 8.4840,
        lng: -13.2299,
        address: 'Freetown',
        city: 'Freetown',
        country: 'Sierra Leone'
      },
      supportsBartering: true
    });

    // Slovakia
    this.physicalDealers.set('slovak_mint', {
      id: 'slovak_mint',
      name: 'Kremnica Mint',
      verified: true,
      type: 'mint',
      country: 'Slovakia',
      website: 'https://www.mint.sk',
      description: 'Kremnica Mint - Established 1328',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 15, estimatedDays: 7, insurance: true },
        { method: 'Express', cost: 30, estimatedDays: 3, insurance: true }
      ],
      supportedCountries: ['SK', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 48.7050,
        lng: 18.9180,
        address: 'Kremnica',
        city: 'Kremnica',
        country: 'Slovakia'
      },
      supportsBartering: true
    });

    // South Korea
    this.physicalDealers.set('south_korea_mint', {
      id: 'south_korea_mint',
      name: 'Korea Minting and Security Printing',
      verified: true,
      type: 'mint',
      country: 'South Korea',
      website: 'https://www.komsco.co.kr',
      description: 'South Korean Mint - Established 1951',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['KR', 'US', 'UK', 'AU', 'JP'],
      insurance: { covered: true },
      location: {
        lat: 37.5665,
        lng: 126.9780,
        address: 'Seoul',
        city: 'Seoul',
        country: 'South Korea'
      },
      supportsBartering: true
    });

    // Taiwan
    this.physicalDealers.set('taiwan_mint', {
      id: 'taiwan_mint',
      name: 'Central Mint',
      verified: true,
      type: 'mint',
      country: 'Taiwan',
      website: 'https://www.cbc.gov.tw',
      description: 'Taiwan Central Mint - Established 1920',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['TW', 'US', 'UK', 'AU', 'JP'],
      insurance: { covered: true },
      location: {
        lat: 25.0330,
        lng: 121.5654,
        address: 'Taipei',
        city: 'Taipei',
        country: 'Taiwan'
      },
      supportsBartering: true
    });

    // Thailand
    this.physicalDealers.set('thai_mint', {
      id: 'thai_mint',
      name: 'Royal Thai Mint',
      verified: true,
      type: 'mint',
      country: 'Thailand',
      website: 'https://www.royalthaimint.net',
      description: 'Royal Thai Mint - Established 1860',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['TH', 'US', 'UK', 'AU', 'SG'],
      insurance: { covered: true },
      location: {
        lat: 13.7563,
        lng: 100.5018,
        address: 'Bangkok',
        city: 'Bangkok',
        country: 'Thailand'
      },
      supportsBartering: true
    });

    // Transnistria
    this.physicalDealers.set('transnistria_mint', {
      id: 'transnistria_mint',
      name: 'Transnistrian Republican Bank',
      verified: true,
      type: 'mint',
      country: 'Transnistria',
      website: 'https://www.cbpmr.net',
      description: 'Transnistrian Republican Bank - Established 1992',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 30, estimatedDays: 14, insurance: true },
        { method: 'Express', cost: 60, estimatedDays: 7, insurance: true }
      ],
      supportedCountries: ['MD', 'EU', 'RU'],
      insurance: { covered: true },
      location: {
        lat: 46.8409,
        lng: 29.6377,
        address: 'Tiraspol',
        city: 'Tiraspol',
        country: 'Transnistria'
      },
      supportsBartering: true
    });

    // Turkey
    this.physicalDealers.set('turkish_mint', {
      id: 'turkish_mint',
      name: 'Turkish State Mint',
      verified: true,
      type: 'mint',
      country: 'Turkey',
      website: 'https://www.darphane.gov.tr',
      description: 'Turkish State Mint - Established 1467',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 20, estimatedDays: 10, insurance: true },
        { method: 'Express', cost: 40, estimatedDays: 5, insurance: true }
      ],
      supportedCountries: ['TR', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 41.0082,
        lng: 28.9784,
        address: 'Istanbul',
        city: 'Istanbul',
        country: 'Turkey'
      },
      supportsBartering: true
    });

    // Ukraine
    this.physicalDealers.set('ukraine_mint', {
      id: 'ukraine_mint',
      name: 'National Bank of Ukraine',
      verified: true,
      type: 'mint',
      country: 'Ukraine',
      website: 'https://www.bank.gov.ua',
      description: 'National Bank of Ukraine - Established 1998',
      minOrder: 200,
      shippingOptions: [
        { method: 'Standard', cost: 25, estimatedDays: 12, insurance: true },
        { method: 'Express', cost: 50, estimatedDays: 6, insurance: true }
      ],
      supportedCountries: ['UA', 'EU', 'UK', 'US'],
      insurance: { covered: true },
      location: {
        lat: 50.4501,
        lng: 30.5234,
        address: 'Kyiv',
        city: 'Kyiv',
        country: 'Ukraine'
      },
      supportsBartering: true
    });

    // United States - Federal Mint (Official)
    // Note: US Mint already added above as 'us_mint'
    // Private mints removed - only official mints included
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
    // Note: Actual services provided by Partners/Parents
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
        xautBarteringPrice: 1.05, // 1.05 XAUT for 1 oz bar (includes premium)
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
        xautBarteringPrice: 1.08, // 1.08 XAUT for 1 oz coin (includes premium)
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
   * Note: Taxes are handled by providers/partners, not calculated here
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

    // Taxes handled by providers - we don't calculate
    const totalCost = subtotal + shippingCost + insurance;

    // Calculate bartering totals if supported
    let barteringTotal: number | undefined;
    let xautBarteringTotal: number | undefined;
    
    if (dealer.supportsBartering) {
      // Calculate § (bartering units) total
      if (product.barteringPrice) {
        barteringTotal = product.barteringPrice * quantity;
      }
      
      // Calculate XAUT (Tether Gold) bartering total
      if (product.xautBarteringPrice) {
        xautBarteringTotal = product.xautBarteringPrice * quantity;
      } else {
        // Fallback: calculate XAUT equivalent from gold price
        const goldPrice = await this.getGoldPrice();
        xautBarteringTotal = (product.price / goldPrice) * quantity;
      }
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
      totalCost,
      barteringTotal,
      xautBarteringTotal,
      estimatedDelivery
    };
  }

  /**
   * Purchase physical gold
   * Supports bartering with § (bartering units) or XAUT (Tether Gold)
   */
  async purchasePhysicalGold(
    dealerId: string,
    productId: string,
    quantity: number,
    shippingMethod: string,
    shippingAddress: ShippingAddress,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank' | 'bartering' | 'xaut_bartering',
    transactionHash?: string,
    barteringAmount?: number, // Amount in § if using bartering
    xautAmount?: number // Amount in XAUT if using XAUT bartering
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
      if ((paymentMethod === 'bartering' || paymentMethod === 'xaut_bartering') && !dealer.supportsBartering) {
        return { success: false, error: 'This dealer does not support bartering' };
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

      // Validate bartering amounts
      if (paymentMethod === 'bartering') {
        if (!barteringAmount || !quote.barteringTotal) {
          return { success: false, error: 'Bartering amount required' };
        }
        if (barteringAmount < quote.barteringTotal) {
          return { success: false, error: `Insufficient bartering amount. Required: ${quote.barteringTotal} §` };
        }
      }

      if (paymentMethod === 'xaut_bartering') {
        if (!xautAmount || !quote.xautBarteringTotal) {
          return { success: false, error: 'XAUT amount required' };
        }
        if (xautAmount < quote.xautBarteringTotal) {
          return { success: false, error: `Insufficient XAUT amount. Required: ${quote.xautBarteringTotal} XAUT` };
        }
      }

      // Process payment
      const paymentAmount = paymentMethod === 'bartering' ? (barteringAmount || 0) :
                          paymentMethod === 'xaut_bartering' ? (xautAmount || 0) :
                          quote.totalCost;

      const paymentResult = await this.processPhysicalGoldPayment(
        dealerId,
        paymentAmount,
        userId,
        paymentMethod,
        transactionHash,
        barteringAmount,
        xautAmount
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
      // Note: Actual services provided by Partners/Parents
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

  // Note: Tax calculations removed - handled by providers/partners

  /**
   * Process payment for physical gold
   * Supports bartering with § (bartering units) or XAUT (Tether Gold)
   */
  private async processPhysicalGoldPayment(
    dealerId: string,
    amount: number,
    userId: string,
    paymentMethod: 'crypto' | 'card' | 'bank' | 'bartering' | 'xaut_bartering',
    transactionHash?: string,
    barteringAmount?: number,
    xautAmount?: number
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    // Mock implementation - would integrate with payment processors
    if (paymentMethod === 'crypto' && transactionHash) {
      return {
        success: true,
        transactionHash
      };
    }

    if (paymentMethod === 'bartering' && barteringAmount) {
      // Process bartering payment with § (would integrate with bartering system)
      return {
        success: true,
        transactionHash: `barter_${Date.now()}_${dealerId}_${barteringAmount}§`
      };
    }

    if (paymentMethod === 'xaut_bartering' && xautAmount) {
      // Process bartering payment with XAUT (Tether Gold)
      return {
        success: true,
        transactionHash: `xaut_barter_${Date.now()}_${dealerId}_${xautAmount}XAUT`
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
   * Note: Actual services provided by Partners/Parents
   */
  private async placeOrderWithDealer(
    dealerId: string,
    order: PhysicalGoldOrder
  ): Promise<void> {
    // Mock implementation - would call dealer API to place order
    // Actual services provided by Partners/Parents
    console.log(`Placing order ${order.id} with ${dealerId}`);
    
    // In production, this would:
    // 1. Call dealer's order API (via Partner/Parent provider)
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


