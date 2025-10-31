import AdvertsDirectoryService, { AdvertProvider } from './AdvertsDirectoryService';

// 27 core pages (Community is integrated elsewhere, not a standalone page)
export type PageId = 
  | 'Landing' | 'Message' | 'Feed' | 'Dispenser' | 'Wallet' | 'Watch' | 'Custom' 
  | 'Gaming' | 'Driven' | 'Listen' | 'Live' | 'Learn' | 'Web' | 'Developer' 
  | 'Calendar' | 'Write' | 'Discovery' | 'Weather' | 'Health' | 'Travel' 
  | 'News' | 'Shop' | 'Catalyst' | 'Funding' | 'Work' | 'Analytics' | 'Settings';

export interface PageReference {
  providerId: string;
  provider: AdvertProvider;
  relevance: 'high' | 'medium' | 'low';
  relationship: 'affiliate' | 'advert' | 'integration' | 'referral';
  commission?: string;
  description?: string;
}

class PageReferencesService {
  private static instance: PageReferencesService;
  private allProviders: AdvertProvider[] = [];

  static getInstance(): PageReferencesService {
    if (!PageReferencesService.instance) {
      PageReferencesService.instance = new PageReferencesService();
    }
    return PageReferencesService.instance;
  }

  constructor() {
    this.allProviders = AdvertsDirectoryService.getAllProvidersAlphabetical();
  }

  /**
   * Get relevant affiliate/advert references for a specific page
   */
  getPageReferences(pageId: PageId): PageReference[] {
    const references: PageReference[] = [];

    // Map each page to relevant providers
    const pageProviderMap: Record<PageId, string[]> = {
      'Landing': ['adsense', 'cardanoscan'],
      'Message': ['linkedin-jobs'],
      'Feed': ['adsense', 'twitter-ads', 'youtube-ads', 'coingecko'],
      'Dispenser': ['cardanoscan', 'taptools', 'ergodex'],
      'Wallet': ['ledger', 'trezor', 'metamask', 'binance', 'coinbase', 'kraken', 'rosen-bridge'],
      'Watch': ['youtube-ads', 'twitch'],
      'Custom': [],
      'Gaming': ['admob', 'twitch'],
      'Driven': [],
      'Listen': ['spotify', 'apple-music', 'soundcloud', 'amazon-music'],
      'Live': ['youtube-ads', 'twitch'],
      'Learn': ['youtube-ads'],
      'Web': ['adsense', 'google-analytics'],
      'Developer': ['google-analytics'],
      'Calendar': [],
      'Write': [],
      'Discovery': ['coingecko', 'tradingview', 'into-the-cryptoverse'],
      'Weather': [],
      'Health': ['fitbit', 'oura', 'garmin', 'polar', 'withings', 'cronometer', 'myfitnesspal', 'weight-watchers'],
      'Travel': [],
      'News': ['coingecko'],
      'Shop': ['shopify', 'amazon', 'nike', 'adidas', 'under-armour', 'gymshark', 'reebok', 'weight-world', 'garmin', 'oura', 'polar', 'withings'],
      'Catalyst': ['cardanoscan', 'taptools'],
      'Funding': [],
      'Work': ['fiverr', 'upwork', 'indeed', 'linkedin-jobs'],
      'Analytics': ['google-analytics', 'tradingview', 'into-the-cryptoverse', 'coingecko', 'taptools', 'cardanoscan'],
      'Settings': [],
    };

    const providerIds = pageProviderMap[pageId] || [];
    
    for (const providerId of providerIds) {
      const provider = this.allProviders.find(p => p.id === providerId);
      if (provider) {
        references.push({
          providerId,
          provider,
          relevance: this.getRelevance(pageId, providerId),
          relationship: this.getRelationship(pageId, providerId),
          commission: this.getCommission(pageId, providerId),
          description: this.getDescription(pageId, providerId),
        });
      }
    }

    return references.sort((a, b) => {
      const relevanceOrder = { high: 0, medium: 1, low: 2 };
      return relevanceOrder[a.relevance] - relevanceOrder[b.relevance];
    });
  }

  private getRelevance(pageId: PageId, providerId: string): 'high' | 'medium' | 'low' {
    const highRelevance: Record<PageId, string[]> = {
      'Wallet': ['ledger', 'trezor', 'metamask', 'binance', 'coinbase'],
      'Shop': ['shopify', 'amazon', 'nike', 'adidas'],
      'Work': ['fiverr', 'upwork', 'indeed'],
      'Analytics': ['google-analytics', 'tradingview', 'coingecko'],
      'Gaming': ['admob'],
      'Web': ['adsense', 'google-analytics'],
      'News': ['google-news'],
      'Health': ['garmin', 'oura', 'fitbit'],
    };

    return highRelevance[pageId]?.includes(providerId) ? 'high' : 
           providerId.includes('google') || providerId.includes('coin') ? 'medium' : 'low';
  }

  private getRelationship(pageId: PageId, providerId: string): PageReference['relationship'] {
    if (providerId.includes('exchange') || providerId.includes('dex') || 
        providerId === 'binance' || providerId === 'coinbase' || providerId === 'kraken') {
      return 'integration';
    }
    if (providerId.includes('job') || providerId.includes('work')) {
      return 'referral';
    }
    if (providerId.includes('ads') || providerId === 'adsense' || providerId === 'admob') {
      return 'advert';
    }
    return 'affiliate';
  }

  private getCommission(pageId: PageId, providerId: string): string | undefined {
    // Transparent commission rates - update with actual rates if available
    const commissions: Record<string, string> = {
      'adsense': '68% of ad revenue',
      'admob': '68% of ad revenue',
      'binance': 'Referral commission varies',
      'coinbase': 'Referral commission varies',
      'fiverr': 'Up to 20% of first purchase',
      'upwork': 'Referral commission varies',
      'shopify': 'Commission on sales',
    };

    return commissions[providerId];
  }

  private getDescription(pageId: PageId, providerId: string): string | undefined {
    const descriptions: Record<string, string> = {
      'adsense': 'Web advertising via Google AdSense',
      'admob': 'Mobile app monetization via Google AdMob',
      'google-analytics': 'Web analytics integration',
      'coingecko': 'Cryptocurrency data and listings',
      'tradingview': 'Charting and trading analytics',
      'ledger': 'Hardware wallet integration',
      'trezor': 'Hardware wallet integration',
    };

    return descriptions[providerId];
  }

  /**
   * Get all 27 core pages with their references count
   * Note: Community is integrated throughout existing pages, not a standalone screen
   */
  getAllPagesWithReferences(): Array<{ pageId: PageId; count: number }> {
    const allPages: PageId[] = [
      'Landing', 'Message', 'Feed', 'Dispenser', 'Wallet', 'Watch', 'Custom',
      'Gaming', 'Driven', 'Listen', 'Live', 'Learn', 'Web', 'Developer',
      'Calendar', 'Write', 'Discovery', 'Weather', 'Health', 'Travel',
      'News', 'Shop', 'Catalyst', 'Funding', 'Work', 'Analytics', 'Settings'
    ]; // 27 pages total

    return allPages.map(pageId => ({
      pageId,
      count: this.getPageReferences(pageId).length
    }));
  }
}

export default PageReferencesService.getInstance();
