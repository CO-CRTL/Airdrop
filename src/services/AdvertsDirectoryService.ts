export type AdvertsCategory = 'Adverts' | 'Work' | 'Exchanges' | 'Analytics tools' | 'Shop' | 'Health' | 'Music' | 'Streaming';

export interface AdvertProvider {
  id: string;
  name: string;
  category: AdvertsCategory;
  description?: string;
  url: string;
  referralUrl?: string;
  docsUrl?: string;
  icon?: string;
  notes?: string;
  supportedChains?: string[];
}

/**
 * Central directory of advertising, referral and analytics providers.
 * Live data (rates/slots) should be fetched client-side from official APIs where available.
 * This registry contains authoritative links and metadata only (no mock dynamic data).
 */
class AdvertsDirectoryService {
  private static instance: AdvertsDirectoryService;

  static getInstance(): AdvertsDirectoryService {
    if (!AdvertsDirectoryService.instance) {
      AdvertsDirectoryService.instance = new AdvertsDirectoryService();
    }
    return AdvertsDirectoryService.instance;
  }

  /**
   * Provider registry. Keep alphabetical by name within each category.
   */
  private readonly providers: AdvertProvider[] = [
    // Adverts (TV, Mobile, Web, Crypto-native)
    { id: 'admob', name: 'AdMob', category: 'Adverts', url: 'https://admob.google.com/', docsUrl: 'https://developers.google.com/admob', icon: 'phone-portrait', notes: 'Mobile app monetization (Android/iOS). Policy required.' },
    { id: 'adsense', name: 'AdSense', category: 'Adverts', url: 'https://adsense.google.com/', docsUrl: 'https://support.google.com/adsense', icon: 'globe', notes: 'Web monetization. Requires compliant content + site review.' },
    { id: 'cardanoscan', name: 'CardanoScan', category: 'Adverts', url: 'https://cardanoscan.io/', docsUrl: 'https://cardanoscan.io', icon: 'layers', notes: 'Blockchain explorer placements. Contact for inventory.' , supportedChains: ['Cardano'] },
    { id: 'taptools', name: 'TapTools', category: 'Adverts', url: 'https://www.taptools.io/', docsUrl: 'https://openapi.taptools.io', icon: 'analytics', notes: 'Analytics/ad inventory for Cardano/Ergo ecosystems.', supportedChains: ['Cardano','Ergo'] },
    { id: 'twitter-ads', name: 'Twitter Ads (X)', category: 'Adverts', url: 'https://ads.twitter.com/', docsUrl: 'https://business.twitter.com/en/advertising.html', icon: 'logo-twitter' },
    { id: 'youtube-ads', name: 'YouTube Ads', category: 'Adverts', url: 'https://ads.youtube.com/', docsUrl: 'https://support.google.com/youtube/answer/2375464', icon: 'logo-youtube' },

    // Work (jobs, gigs, freelancers)
    { id: 'fiverr', name: 'Fiverr', category: 'Work', url: 'https://www.fiverr.com/', icon: 'briefcase' },
    { id: 'indeed', name: 'Indeed', category: 'Work', url: 'https://www.indeed.com/', icon: 'briefcase' },
    { id: 'linkedin-jobs', name: 'LinkedIn Jobs', category: 'Work', url: 'https://www.linkedin.com/jobs/', icon: 'logo-linkedin' },
    { id: 'upwork', name: 'Upwork', category: 'Work', url: 'https://www.upwork.com/', icon: 'briefcase' },

    // Exchanges (CEX, DEX, bridges, hardware wallets)
    { id: 'binance', name: 'Binance', category: 'Exchanges', url: 'https://www.binance.com/', docsUrl: 'https://developers.binance.com/', icon: 'business' },
    { id: 'coinbase', name: 'Coinbase', category: 'Exchanges', url: 'https://www.coinbase.com/', docsUrl: 'https://docs.cloud.coinbase.com/', icon: 'business' },
    { id: 'coingecko', name: 'CoinGecko', category: 'Exchanges', url: 'https://www.coingecko.com/', docsUrl: 'https://www.coingecko.com/en/api', icon: 'trending-up' },
    { id: 'ergodex', name: 'ErgoDEX', category: 'Exchanges', url: 'https://app.ergodex.io/', icon: 'swap-horizontal', supportedChains: ['Ergo','Cardano'] },
    { id: 'jpg-store', name: 'jpg.store', category: 'Exchanges', url: 'https://www.jpg.store/', icon: 'images', supportedChains: ['Cardano'] },
    { id: 'kraken', name: 'Kraken', category: 'Exchanges', url: 'https://www.kraken.com/', docsUrl: 'https://docs.kraken.com/', icon: 'business' },
    { id: 'ledger', name: 'Ledger (Hardware Wallet)', category: 'Exchanges', url: 'https://www.ledger.com/', icon: 'hardware-chip' },
    { id: 'metamask', name: 'MetaMask', category: 'Exchanges', url: 'https://metamask.io/', icon: 'logo-ethereum' },
    { id: 'rosen-bridge', name: 'Rosen Bridge', category: 'Exchanges', url: 'https://rosen.tech/', icon: 'link', supportedChains: ['Bitcoin','Ergo','Cardano','Ethereum'] },
    { id: 'trezor', name: 'Trezor (Hardware Wallet)', category: 'Exchanges', url: 'https://trezor.io/', icon: 'hardware-chip' },

    // Analytics tools
    { id: 'google-analytics', name: 'Google Analytics', category: 'Analytics tools', url: 'https://analytics.google.com/', docsUrl: 'https://developers.google.com/analytics', icon: 'analytics' },
    { id: 'into-the-cryptoverse', name: 'Into The Cryptoverse', category: 'Analytics tools', url: 'https://www.intothecryptoverse.com/', icon: 'bar-chart' },
    { id: 'tradingview', name: 'TradingView', category: 'Analytics tools', url: 'https://www.tradingview.com/', docsUrl: 'https://www.tradingview.com/rest-api-spec/', icon: 'stats-chart' },

    // Shop (retail, fitness brands)
    { id: 'adidas', name: 'Adidas', category: 'Shop', url: 'https://www.adidas.com/', icon: 'basket' },
    { id: 'amazon', name: 'Amazon', category: 'Shop', url: 'https://www.amazon.com/', icon: 'storefront' },
    { id: 'gymshark', name: 'GymShark', category: 'Shop', url: 'https://www.gymshark.com/', icon: 'fitness' },
    { id: 'nike', name: 'Nike', category: 'Shop', url: 'https://www.nike.com/', icon: 'basket' },
    { id: 'reebok', name: 'Reebok', category: 'Shop', url: 'https://www.reebok.com/', icon: 'basket' },
    { id: 'shopify', name: 'Shopify', category: 'Shop', url: 'https://www.shopify.com/', docsUrl: 'https://shopify.dev/', icon: 'storefront' },
    { id: 'under-armour', name: 'Under Armour', category: 'Shop', url: 'https://www.underarmour.com/', icon: 'fitness' },
    { id: 'weight-world', name: 'Weight World', category: 'Shop', url: 'https://www.weightworld.co.uk/', icon: 'basket' },

    // Health & Fitness (wearables, apps)
    { id: 'cronometer', name: 'Cronometer', category: 'Health', url: 'https://cronometer.com/', icon: 'nutrition' },
    { id: 'fitbit', name: 'Fitbit', category: 'Health', url: 'https://www.fitbit.com/', icon: 'fitness' },
    { id: 'garmin', name: 'Garmin', category: 'Health', url: 'https://www.garmin.com/', icon: 'watch' },
    { id: 'myfitnesspal', name: 'MyFitnessPal', category: 'Health', url: 'https://www.myfitnesspal.com/', icon: 'nutrition' },
    { id: 'oura', name: 'Oura Ring', category: 'Health', url: 'https://ouraring.com/', icon: 'fitness' },
    { id: 'polar', name: 'Polar', category: 'Health', url: 'https://www.polar.com/', icon: 'pulse' },
    { id: 'weight-watchers', name: 'Weight Watchers', category: 'Health', url: 'https://www.weightwatchers.com/', icon: 'nutrition' },
    { id: 'withings', name: 'Withings', category: 'Health', url: 'https://www.withings.com/', icon: 'fitness' },

    // Music & Streaming
    { id: 'amazon-music', name: 'Amazon Music', category: 'Music', url: 'https://music.amazon.com/', icon: 'musical-notes' },
    { id: 'apple-music', name: 'Apple Music', category: 'Music', url: 'https://music.apple.com/', icon: 'musical-note' },
    { id: 'soundcloud', name: 'SoundCloud', category: 'Music', url: 'https://soundcloud.com/', icon: 'cloud' },
    { id: 'spotify', name: 'Spotify', category: 'Music', url: 'https://www.spotify.com/', icon: 'musical-notes' },
    { id: 'twitch', name: 'Twitch', category: 'Streaming', url: 'https://www.twitch.tv/', icon: 'logo-twitch' },
  ];

  /** Get all providers grouped by category, Adverts pinned on top, alphabetical within each */
  getProvidersGrouped(): Array<{ category: AdvertsCategory; providers: AdvertProvider[] }> {
    const grouped: Record<AdvertsCategory, AdvertProvider[]> = {
      'Adverts': [],
      'Work': [],
      'Exchanges': [],
      'Analytics tools': [],
      'Shop': [],
      'Health': [],
      'Music': [],
      'Streaming': [],
    };
    for (const p of this.providers) {
      grouped[p.category].push(p);
    }
    const sortByName = (a: AdvertProvider, b: AdvertProvider) => a.name.localeCompare(b.name);
    const ordered: Array<{ category: AdvertsCategory; providers: AdvertProvider[] }> = [
      { category: 'Adverts', providers: grouped['Adverts'].sort(sortByName) },
      { category: 'Analytics tools', providers: grouped['Analytics tools'].sort(sortByName) },
      { category: 'Exchanges', providers: grouped['Exchanges'].sort(sortByName) },
      { category: 'Health', providers: grouped['Health'].sort(sortByName) },
      { category: 'Music', providers: grouped['Music'].sort(sortByName) },
      { category: 'Shop', providers: grouped['Shop'].sort(sortByName) },
      { category: 'Streaming', providers: grouped['Streaming'].sort(sortByName) },
      { category: 'Work', providers: grouped['Work'].sort(sortByName) },
    ];
    // Filter out empty categories
    return ordered.filter(cat => cat.providers.length > 0);
  }

  /** Flat list, alphabetical by name */
  getAllProvidersAlphabetical(): AdvertProvider[] {
    return [...this.providers].sort((a, b) => a.name.localeCompare(b.name));
  }
}

export default AdvertsDirectoryService.getInstance();


