import { Linking, Alert } from 'react-native';

export interface ReferralLink {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  url: string;
  referralUrl?: string; // Optional separate referral URL
  category: 'exchange' | 'cloud' | 'shopping' | 'payment' | 'education' | 'gaming' | 'travel' | 'insurance' | 'trading' | 'telecom' | 'airline' | 'vpn' | 'supermarket';
  benefits: string[];
  disclaimer?: string;
  affiliateCode?: string; // Default affiliate code (auto-filled, editable)
  // RSS/API support for Travel, Shop, Analytics
  rssUrl?: string; // RSS feed URL if available
  apiEndpoint?: string; // API endpoint if available
  apiKeyRequired?: boolean; // Whether API key is needed
  oauthSupported?: boolean; // Whether OAuth is supported
  connectionType?: 'oauth' | 'rss' | 'api' | 'referral'; // How to connect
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

    // 📈 TRADING PLATFORMS
    const tradingPlatforms: ReferralLink[] = [
      {
        id: 'etoro',
        name: 'eToro',
        description: 'Social trading and investment platform',
        icon: '📈',
        color: '#5000FF',
        url: 'https://www.etoro.com/people/YOUR_REFERRAL_CODE',
        category: 'trading',
        benefits: ['Commission-free stocks', 'Copy trading', 'Social features'],
        disclaimer: 'You\'ll be redirected to eToro\'s trading platform'
      },
      {
        id: 'plus500',
        name: 'Plus500',
        description: 'CFD trading platform',
        icon: '📊',
        color: '#00B4FF',
        url: 'https://www.plus500.com/?id=YOUR_REFERRAL_CODE',
        category: 'trading',
        benefits: ['CFD trading', 'Low spreads', 'Global markets'],
        disclaimer: 'You\'ll be redirected to Plus500\'s trading platform'
      },
      {
        id: 'ig',
        name: 'IG',
        description: 'IG Markets trading platform',
        icon: '📉',
        color: '#000000',
        url: 'https://www.ig.com/uk/spread-betting-and-cfd-trading',
        category: 'trading',
        benefits: ['CFD trading', 'Spread betting', 'Professional tools'],
        disclaimer: 'You\'ll be redirected to IG Markets'
      },
      {
        id: 'interactive-brokers',
        name: 'Interactive Brokers',
        description: 'Professional trading platform',
        icon: '💼',
        color: '#003F87',
        url: 'https://www.interactivebrokers.com/mkt/?src=YOUR_REFERRAL_CODE',
        category: 'trading',
        benefits: ['Global markets', 'Low commissions', 'Professional tools'],
        disclaimer: 'You\'ll be redirected to Interactive Brokers'
      },
      {
        id: 'td-ameritrade',
        name: 'TD Ameritrade',
        description: 'TD Ameritrade trading (now Charles Schwab)',
        icon: '📈',
        color: '#0066CC',
        url: 'https://www.tdameritrade.com',
        category: 'trading',
        benefits: ['Commission-free stocks', 'Research tools', 'Options trading'],
        disclaimer: 'You\'ll be redirected to TD Ameritrade'
      },
      {
        id: 'charles-schwab',
        name: 'Charles Schwab',
        description: 'Charles Schwab investment platform',
        icon: '💼',
        color: '#4B0082',
        url: 'https://www.schwab.com',
        category: 'trading',
        benefits: ['Commission-free trading', 'ETFs', 'Research'],
        disclaimer: 'You\'ll be redirected to Charles Schwab'
      },
      {
        id: 'fidelity',
        name: 'Fidelity',
        description: 'Fidelity Investments platform',
        icon: '📊',
        color: '#0171BB',
        url: 'https://www.fidelity.com',
        category: 'trading',
        benefits: ['Commission-free trading', 'ETFs', 'Retirement accounts'],
        disclaimer: 'You\'ll be redirected to Fidelity'
      },
      {
        id: 'etrade',
        name: 'E*TRADE',
        description: 'E*TRADE online trading platform',
        icon: '📈',
        color: '#0066CC',
        url: 'https://us.etrade.com',
        category: 'trading',
        benefits: ['Commission-free trading', 'Options', 'Research'],
        disclaimer: 'You\'ll be redirected to E*TRADE'
      },
      {
        id: 'robinhood',
        name: 'Robinhood',
        description: 'Commission-free stock and crypto trading',
        icon: '🦅',
        color: '#00C805',
        url: 'https://robinhood.com/us/en/support/articles/how-referrals-work/',
        category: 'trading',
        benefits: ['Commission-free', 'Fractional shares', 'Crypto'],
        disclaimer: 'You\'ll be redirected to Robinhood'
      },
      {
        id: 'tradingview',
        name: 'TradingView',
        description: 'Advanced charting and stock analysis',
        icon: '📊',
        color: '#2962FF',
        url: 'https://www.tradingview.com',
        category: 'trading',
        benefits: ['Advanced charts', 'Technical analysis', 'Social trading'],
        disclaimer: 'You\'ll be redirected to TradingView'
      }
    ];

    // 🛡️ INSURANCE COMPANIES
    const insuranceProviders: ReferralLink[] = [
      {
        id: 'comparethemarket',
        name: 'Compare the Market',
        description: 'Compare insurance quotes for cars, homes, and holidays',
        icon: '🛡️',
        color: '#FF6B35',
        url: 'https://www.comparethemarket.com/',
        referralUrl: 'https://www.comparethemarket.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Compare quotes', 'Save money', 'Multiple providers'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'confused',
        name: 'Confused.com',
        description: 'Car, home, and travel insurance comparison',
        icon: '🚗',
        color: '#FF6B00',
        url: 'https://www.confused.com/',
        referralUrl: 'https://www.confused.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Save up to £350', 'Easy comparison', 'Quick quotes'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'gocompare',
        name: 'GoCompare',
        description: 'Compare insurance, energy, and finance',
        icon: '💰',
        color: '#FF6B00',
        url: 'https://www.gocompare.com/',
        referralUrl: 'https://www.gocompare.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Save money', 'Compare providers', 'Easy switching'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'moneysupermarket',
        name: 'MoneySuperMarket',
        description: 'Compare insurance, loans, and credit cards',
        icon: '💳',
        color: '#FF6B00',
        url: 'https://www.moneysupermarket.com/',
        referralUrl: 'https://www.moneysupermarket.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Save money', 'Compare deals', 'Financial products'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'directline',
        name: 'Direct Line',
        description: 'Car, home, and travel insurance',
        icon: '🚗',
        color: '#FF6B00',
        url: 'https://www.directline.com/',
        referralUrl: 'https://www.directline.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Quick quotes', '24/7 support', 'Multi-cover discounts'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'admiral',
        name: 'Admiral',
        description: 'Car, home, and travel insurance',
        icon: '⚓',
        color: '#FF6B00',
        url: 'https://www.admiral.com/',
        referralUrl: 'https://www.admiral.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-car discounts', 'No claims bonus', 'Flexible policies'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'aviva',
        name: 'Aviva',
        description: 'Home, car, travel, and life insurance',
        icon: '🏠',
        color: '#FF6B00',
        url: 'https://www.aviva.co.uk/',
        referralUrl: 'https://www.aviva.co.uk/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Comprehensive cover', 'Multi-policy discounts', '24/7 support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'churchill',
        name: 'Churchill',
        description: 'Car and home insurance',
        icon: '🐕',
        color: '#FF6B00',
        url: 'https://www.churchill.com/',
        referralUrl: 'https://www.churchill.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Price promise', 'Multi-cover discounts', 'Easy claims'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'esure',
        name: 'eSure',
        description: 'Car, home, and travel insurance',
        icon: '🛡️',
        color: '#FF6B00',
        url: 'https://www.esure.com/',
        referralUrl: 'https://www.esure.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Competitive prices', 'Easy online quotes', 'Flexible cover'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'hastings',
        name: 'Hastings Direct',
        description: 'Car insurance',
        icon: '🚗',
        color: '#FF6B00',
        url: 'https://www.hastingsdirect.com/',
        referralUrl: 'https://www.hastingsdirect.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Competitive prices', 'Quick quotes', 'Flexible payment'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'saga',
        name: 'Saga',
        description: 'Insurance for over 50s - car, home, travel',
        icon: '👴',
        color: '#FF6B00',
        url: 'https://www.saga.co.uk/',
        referralUrl: 'https://www.saga.co.uk/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Over 50s specialist', 'No age limits', 'Comprehensive cover'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'tesco',
        name: 'Tesco Bank',
        description: 'Car, home, and travel insurance',
        icon: '🛒',
        color: '#FF6B00',
        url: 'https://www.tescobank.com/',
        referralUrl: 'https://www.tescobank.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Clubcard points', 'Multi-cover discounts', 'Easy claims'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'morethan',
        name: 'More Than',
        description: 'Car, home, and pet insurance',
        icon: '🐾',
        color: '#FF6B00',
        url: 'https://www.morethan.com/',
        referralUrl: 'https://www.morethan.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-cover discounts', 'Pet insurance', 'Easy online quotes'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'zurich',
        name: 'Zurich',
        description: 'Home, car, and travel insurance',
        icon: '🏦',
        color: '#FF6B00',
        url: 'https://www.zurich.co.uk/',
        referralUrl: 'https://www.zurich.co.uk/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Global coverage', 'Comprehensive protection', '24/7 support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'allianz',
        name: 'Allianz',
        description: 'Travel, car, and home insurance',
        icon: '🌍',
        color: '#FF6B00',
        url: 'https://www.allianz-assistance.co.uk/',
        referralUrl: 'https://www.allianz-assistance.co.uk/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Global coverage', 'Travel insurance specialist', '24/7 support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'geico',
        name: 'GEICO',
        description: 'Auto, home, and renters insurance',
        icon: '🦎',
        color: '#FF6B00',
        url: 'https://www.geico.com/',
        referralUrl: 'https://www.geico.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['15 minutes saves 15%', 'Multi-policy discounts', '24/7 support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'progressive',
        name: 'Progressive',
        description: 'Auto, home, and renters insurance',
        icon: '🚗',
        color: '#FF6B00',
        url: 'https://www.progressive.com/',
        referralUrl: 'https://www.progressive.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Name your price', 'Snapshot discounts', 'Multi-car savings'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'state-farm',
        name: 'State Farm',
        description: 'Auto, home, and life insurance',
        icon: '🏠',
        color: '#FF6B00',
        url: 'https://www.statefarm.com/',
        referralUrl: 'https://www.statefarm.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-policy discounts', 'Drive Safe & Save', 'Local agents'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'liberty-mutual',
        name: 'Liberty Mutual',
        description: 'Auto, home, and renters insurance',
        icon: '🛡️',
        color: '#FF6B00',
        url: 'https://www.libertymutual.com/',
        referralUrl: 'https://www.libertymutual.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-policy discounts', 'RightTrack savings', '24/7 claims'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'allstate',
        name: 'Allstate',
        description: 'Auto, home, and life insurance',
        icon: '🤝',
        color: '#FF6B00',
        url: 'https://www.allstate.com/',
        referralUrl: 'https://www.allstate.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Safe Driving Bonus', 'Multi-policy discounts', 'Local agents'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'nationwide',
        name: 'Nationwide Insurance',
        description: 'Auto, home, and life insurance',
        icon: '🏛️',
        color: '#FF6B00',
        url: 'https://www.nationwide.com/',
        referralUrl: 'https://www.nationwide.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-policy discounts', 'Vanishing deductible', '24/7 support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'farmers',
        name: 'Farmers Insurance',
        description: 'Auto, home, and life insurance',
        icon: '🚜',
        color: '#FF6B00',
        url: 'https://www.farmers.com/',
        referralUrl: 'https://www.farmers.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-policy discounts', 'Signal app savings', 'Local agents'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'usaa',
        name: 'USAA',
        description: 'Auto, home, and life insurance (military)',
        icon: '🎖️',
        color: '#FF6B00',
        url: 'https://www.usaa.com/',
        referralUrl: 'https://www.usaa.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Military discounts', 'Comprehensive coverage', 'Member benefits'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'travelers',
        name: 'Travelers',
        description: 'Auto, home, and business insurance',
        icon: '🧳',
        color: '#FF6B00',
        url: 'https://www.travelers.com/',
        referralUrl: 'https://www.travelers.com/?ref=CARDANO_ONLINE',
        category: 'insurance',
        benefits: ['Multi-policy discounts', 'IntelliDrive savings', 'Business coverage'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
    ];

    // 📱 TELECOMMUNICATIONS
    const telecomProviders: ReferralLink[] = [
      {
        id: 'att',
        name: 'AT&T',
        description: 'Wireless, internet, and TV services',
        icon: '📡',
        color: '#00A8E0',
        url: 'https://www.att.com/',
        referralUrl: 'https://www.att.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Unlimited plans', 'Device deals'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'verizon',
        name: 'Verizon',
        description: 'Wireless, internet, and TV services',
        icon: '📶',
        color: '#FF0000',
        url: 'https://www.verizon.com/',
        referralUrl: 'https://www.verizon.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Unlimited plans', 'Device upgrades'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 't-mobile',
        name: 'T-Mobile',
        description: 'Wireless, internet, and TV services',
        icon: '📱',
        color: '#E20074',
        url: 'https://www.t-mobile.com/',
        referralUrl: 'https://www.t-mobile.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Unlimited plans', 'Netflix included'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'sprint',
        name: 'Sprint',
        description: 'Wireless services (now part of T-Mobile)',
        icon: '📱',
        color: '#FFD100',
        url: 'https://www.t-mobile.com/',
        referralUrl: 'https://www.t-mobile.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Unlimited plans', 'T-Mobile network'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'tesco-mobile',
        name: 'Tesco Mobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#004C9B',
        url: 'https://www.tescomobile.com/',
        referralUrl: 'https://www.tescomobile.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Clubcard points', 'Flexible plans', 'No contract'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'three',
        name: 'Three',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#000000',
        url: 'https://www.three.co.uk/',
        referralUrl: 'https://www.three.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Go Roam', 'Unlimited data'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'ee',
        name: 'EE',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://ee.co.uk/',
        referralUrl: 'https://ee.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['UK\'s fastest 5G', 'Unlimited data', 'Device deals'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'vodafone',
        name: 'Vodafone',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#E60000',
        url: 'https://www.vodafone.co.uk/',
        referralUrl: 'https://www.vodafone.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['5G network', 'Unlimited data', 'International roaming'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'o2',
        name: 'O2',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#00A9E0',
        url: 'https://www.o2.co.uk/',
        referralUrl: 'https://www.o2.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Priority rewards', 'Unlimited data', 'O2 Extras'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'giffgaff',
        name: 'Giffgaff',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.giffgaff.com/',
        referralUrl: 'https://www.giffgaff.com/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Pay-as-you-go', 'No contract', 'Community driven'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'lycamobile',
        name: 'Lycamobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.lycamobile.co.uk/',
        referralUrl: 'https://www.lycamobile.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['International calls', 'Flexible plans', 'No contract'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'lebara',
        name: 'Lebara',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.lebara.co.uk/',
        referralUrl: 'https://www.lebara.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['International calls', 'Flexible plans', 'No contract'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'virgin-mobile',
        name: 'Virgin Mobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#ED1C24',
        url: 'https://www.virginmedia.com/mobile/',
        referralUrl: 'https://www.virginmedia.com/mobile/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Unlimited data', 'Flexible plans', 'Virgin rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'sky-mobile',
        name: 'Sky Mobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#0072C6',
        url: 'https://www.sky.com/shop/mobile/',
        referralUrl: 'https://www.sky.com/shop/mobile/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Sky TV integration', 'Rolling data', 'Device deals'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'plusnet',
        name: 'Plusnet Mobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.plus.net/mobile/',
        referralUrl: 'https://www.plus.net/mobile/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Simple plans', 'No contract', 'UK support'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'talkmobile',
        name: 'Talkmobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.talkmobile.co.uk/',
        referralUrl: 'https://www.talkmobile.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Flexible plans', 'No contract', 'Pay-as-you-go'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
      {
        id: 'id-mobile',
        name: 'ID Mobile',
        description: 'UK mobile network (no text verification)',
        icon: '📱',
        color: '#FF6600',
        url: 'https://www.idmobile.co.uk/',
        referralUrl: 'https://www.idmobile.co.uk/?ref=CARDANO_ONLINE',
        category: 'telecom',
        benefits: ['Flexible plans', 'No contract', 'Data rollover'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
      },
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
        description: 'Global cloud computing platform (API Key)',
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
      },
      {
        id: 'autotrader',
        name: 'Auto Trader',
        description: 'Transport shop listings & valuations via API',
        icon: '🚗',
        color: '#FF4F00',
        url: 'https://www.autotrader.co.uk/',
        category: 'shopping',
        benefits: ['Live vehicle listings', 'Dealer + private transport data', 'VIN & valuation API'],
        disclaimer: 'Requires Auto Trader Partner API key for data sync',
        connectionType: 'api',
        apiEndpoint: 'https://api.autotrader.co.uk/marketplace/v1',
        apiKeyRequired: true,
        oauthSupported: false,
      },
      {
        id: 'webuyanycar',
        name: 'webuyanycar.com',
        description: 'Instant transport valuations via RSS feed',
        icon: '🚙',
        color: '#00A2E8',
        url: 'https://www.webuyanycar.com/',
        category: 'shopping',
        benefits: ['Quick valuations', 'Transport inventory signals', 'Feed-based import'],
        disclaimer: 'RSS feed is view-only – final quotes handled on provider site',
        connectionType: 'rss',
        rssUrl: 'https://www.webuyanycar.com/rss/latest',
        oauthSupported: false,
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

    // ✈️ AIRLINES - Referrals (Most Not OAuth, Like Cars)
    const airlines: ReferralLink[] = [
      {
        id: 'united-airlines',
        name: 'United Airlines',
        description: 'MileagePlus loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#002244',
        url: 'https://www.united.com/',
        referralUrl: 'https://www.united.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['MileagePlus miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
        rssUrl: 'https://www.united.com/rss/flight-deals', // If available
      },
      {
        id: 'american-airlines',
        name: 'American Airlines',
        description: 'AAdvantage loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#0078D2',
        url: 'https://www.aa.com/',
        referralUrl: 'https://www.aa.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['AAdvantage miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'delta',
        name: 'Delta Air Lines',
        description: 'SkyMiles loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#C41E3A',
        url: 'https://www.delta.com/',
        referralUrl: 'https://www.delta.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['SkyMiles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'southwest',
        name: 'Southwest Airlines',
        description: 'Rapid Rewards loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#304CB2',
        url: 'https://www.southwest.com/',
        referralUrl: 'https://www.southwest.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Rapid Rewards points', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'british-airways',
        name: 'British Airways',
        description: 'Executive Club loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#E20074',
        url: 'https://www.britishairways.com/',
        referralUrl: 'https://www.britishairways.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Avios points', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'lufthansa',
        name: 'Lufthansa',
        description: 'Miles & More loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#1A237E',
        url: 'https://www.lufthansa.com/',
        referralUrl: 'https://www.lufthansa.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Miles & More miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'air-france-klm',
        name: 'Air France/KLM',
        description: 'Flying Blue loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#003366',
        url: 'https://www.airfrance.com/',
        referralUrl: 'https://www.airfrance.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Flying Blue miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'emirates',
        name: 'Emirates',
        description: 'Skywards loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#D0191F',
        url: 'https://www.emirates.com/',
        referralUrl: 'https://www.emirates.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Skywards miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'singapore-airlines',
        name: 'Singapore Airlines',
        description: 'KrisFlyer loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#004B87',
        url: 'https://www.singaporeair.com/',
        referralUrl: 'https://www.singaporeair.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['KrisFlyer miles', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'qantas',
        name: 'Qantas',
        description: 'Frequent Flyer loyalty program - Energy = Currency',
        icon: '✈️',
        color: '#E4002B',
        url: 'https://www.qantas.com/',
        referralUrl: 'https://www.qantas.com/?ref=CARDANO_ONLINE',
        category: 'airline',
        benefits: ['Qantas Points', 'Flight bookings', 'Loyalty rewards'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
    ];

    // 🔒 VPN PROVIDERS - Trophy Burn System (Cloud Compute, Miners, Everyone)
    const vpnProviders: ReferralLink[] = [
      {
        id: 'nordvpn',
        name: 'NordVPN',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system',
        icon: '🔒',
        color: '#4680FF',
        url: 'https://nordvpn.com/',
        referralUrl: 'https://nordvpn.com/?ref=CARDANO_ONLINE',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'expressvpn',
        name: 'ExpressVPN',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system',
        icon: '🔒',
        color: '#FF6B00',
        url: 'https://www.expressvpn.com/',
        referralUrl: 'https://www.expressvpn.com/?ref=CARDANO_ONLINE',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'protonvpn',
        name: 'ProtonVPN',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system',
        icon: '🔒',
        color: '#6D4AFF',
        url: 'https://protonvpn.com/',
        referralUrl: 'https://protonvpn.com/?ref=CARDANO_ONLINE',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'surfshark',
        name: 'Surfshark',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system',
        icon: '🔒',
        color: '#00A8E0',
        url: 'https://surfshark.com/',
        referralUrl: 'https://surfshark.com/?ref=CARDANO_ONLINE',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'Affiliate link - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'referral',
        oauthSupported: false,
      },
      {
        id: 'mullvad',
        name: 'Mullvad',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system (API key)',
        icon: '🔒',
        color: '#C01722',
        url: 'https://mullvad.net/',
        referralUrl: 'https://mullvad.net/',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'API key required - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'api_key',
        oauthSupported: false,
      },
      {
        id: 'cyberghost',
        name: 'Cyberghost',
        description: 'VPN for cloud compute, miners, privacy - Trophy burn system (API key)',
        icon: '🔒',
        color: '#00A8E0',
        url: 'https://www.cyberghostvpn.com/',
        referralUrl: 'https://www.cyberghostvpn.com/',
        category: 'vpn',
        benefits: ['Privacy protection', 'Global servers', 'No logs policy', 'Cloud compute', 'Miners'],
        disclaimer: 'API key required - supports platform development',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'api_key',
        oauthSupported: false,
      },
    ];

    // 🛒 SUPERMARKETS - Track Points (Not Mint, Like Bank Balances)
    const supermarkets: ReferralLink[] = [
      {
        id: 'tesco',
        name: 'Tesco',
        description: 'Tesco Clubcard points tracking (not mint)',
        icon: '🛒',
        color: '#004C9B',
        url: 'https://www.tesco.com/',
        referralUrl: 'https://www.tesco.com/?ref=CARDANO_ONLINE',
        category: 'supermarket',
        benefits: ['Clubcard points', 'Track in app', 'Energy = Currency'],
        disclaimer: 'Points tracked in app (not minted) - like bank balances',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'rss', // Most supermarkets use RSS/API, not OAuth
        oauthSupported: false,
        rssUrl: 'https://www.tesco.com/rss', // If available
      },
      {
        id: 'sainsburys',
        name: 'Sainsbury\'s',
        description: 'Nectar points tracking (not mint)',
        icon: '🛒',
        color: '#FF6600',
        url: 'https://www.sainsburys.co.uk/',
        referralUrl: 'https://www.sainsburys.co.uk/?ref=CARDANO_ONLINE',
        category: 'supermarket',
        benefits: ['Nectar points', 'Track in app', 'Energy = Currency'],
        disclaimer: 'Points tracked in app (not minted) - like bank balances',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'rss',
        oauthSupported: false,
      },
      {
        id: 'asda',
        name: 'ASDA',
        description: 'ASDA Rewards points tracking (not mint)',
        icon: '🛒',
        color: '#68A51C',
        url: 'https://www.asda.com/',
        referralUrl: 'https://www.asda.com/?ref=CARDANO_ONLINE',
        category: 'supermarket',
        benefits: ['ASDA Rewards points', 'Track in app', 'Energy = Currency'],
        disclaimer: 'Points tracked in app (not minted) - like bank balances',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'rss',
        oauthSupported: false,
      },
      {
        id: 'morrisons',
        name: 'Morrisons',
        description: 'Morrisons More points tracking (not mint)',
        icon: '🛒',
        color: '#FF6600',
        url: 'https://www.morrisons.com/',
        referralUrl: 'https://www.morrisons.com/?ref=CARDANO_ONLINE',
        category: 'supermarket',
        benefits: ['Morrisons More points', 'Track in app', 'Energy = Currency'],
        disclaimer: 'Points tracked in app (not minted) - like bank balances',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'rss',
        oauthSupported: false,
      },
      {
        id: 'waitrose',
        name: 'Waitrose',
        description: 'myWaitrose points tracking (not mint)',
        icon: '🛒',
        color: '#5C8727',
        url: 'https://www.waitrose.com/',
        referralUrl: 'https://www.waitrose.com/?ref=CARDANO_ONLINE',
        category: 'supermarket',
        benefits: ['myWaitrose points', 'Track in app', 'Energy = Currency'],
        disclaimer: 'Points tracked in app (not minted) - like bank balances',
        affiliateCode: 'CARDANO_ONLINE',
        connectionType: 'rss',
        oauthSupported: false,
      },
    ];

    // Store all links
    [...exchanges, ...tradingPlatforms, ...cloudServices, ...shoppingPlatforms, ...paymentProcessors, ...travelServices, ...insuranceProviders, ...telecomProviders, ...airlines, ...vpnProviders, ...supermarkets].forEach(link => {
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
