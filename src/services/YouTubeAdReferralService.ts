/**
 * YouTube Ad Referral Service
 * - Content creators can post ads on Analytics with OAuth connected
 * - Viewers get referrals when clicking ads
 * - Content creators can apply referrals to their own content
 * - Adverts can be applied on their own content
 * - Posted from ADs on analytics itself at content creation
 * - Viewers get the referrals
 * - Some give credit and/or payouts
 * - Determined by existing friend favorite system with points displayed on connected OAuth via Wallet Display
 * - Or block ADs for HP (Health Points)
 */

export interface YouTubeAd {
  id: string;
  creatorUserId: string;
  title: string;
  description?: string;
  videoUrl?: string;
  adUrl: string;
  referralCode?: string;
  oauthProvider?: string;
  createdAt: string;
  isActive: boolean;
  views: number;
  clicks: number;
  referrals: number;
  earnings: number;
  friendPoints: number; // Points from friend favorite system
  givesCredit: boolean;
  givesPayout: boolean;
}

export interface AdClick {
  id: string;
  adId: string;
  viewerUserId?: string;
  clickedAt: string;
  referralActivated: boolean;
  friendPointsAwarded: number;
}

class YouTubeAdReferralService {
  private static instance: YouTubeAdReferralService;
  private ads: Map<string, YouTubeAd> = new Map();
  private clicks: Map<string, AdClick> = new Map();

  private constructor() {
    // Initialize with mock data
  }

  public static getInstance(): YouTubeAdReferralService {
    if (!YouTubeAdReferralService.instance) {
      YouTubeAdReferralService.instance = new YouTubeAdReferralService();
    }
    return YouTubeAdReferralService.instance;
  }

  /**
   * Create an ad (content creators with OAuth connected)
   */
  async createAd(
    creatorUserId: string,
    title: string,
    adUrl: string,
    options?: {
      description?: string;
      videoUrl?: string;
      referralCode?: string;
      oauthProvider?: string;
      givesCredit?: boolean;
      givesPayout?: boolean;
    }
  ): Promise<YouTubeAd> {
    const ad: YouTubeAd = {
      id: `ad_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      creatorUserId,
      title,
      description: options?.description,
      videoUrl: options?.videoUrl,
      adUrl,
      referralCode: options?.referralCode,
      oauthProvider: options?.oauthProvider,
      createdAt: new Date().toISOString(),
      isActive: true,
      views: 0,
      clicks: 0,
      referrals: 0,
      earnings: 0,
      friendPoints: 0,
      givesCredit: options?.givesCredit || false,
      givesPayout: options?.givesPayout || false,
    };

    this.ads.set(ad.id, ad);
    return ad;
  }

  /**
   * Record ad view
   */
  async recordView(adId: string, viewerUserId?: string): Promise<void> {
    const ad = this.ads.get(adId);
    if (ad) {
      ad.views += 1;
      this.ads.set(adId, ad);
    }
  }

  /**
   * Record ad click and activate referral
   * Viewers get referrals when clicking ads
   */
  async recordClick(
    adId: string,
    viewerUserId?: string,
    friendUserId?: string
  ): Promise<{ success: boolean; referralActivated: boolean; friendPointsAwarded: number }> {
    const ad = this.ads.get(adId);
    if (!ad || !ad.isActive) {
      return { success: false, referralActivated: false, friendPointsAwarded: 0 };
    }

    // Record click
    ad.clicks += 1;
    this.ads.set(adId, ad);

    const click: AdClick = {
      id: `click_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      adId,
      viewerUserId,
      clickedAt: new Date().toISOString(),
      referralActivated: false,
      friendPointsAwarded: 0,
    };

    // Activate referral if friend system connection exists
    let referralActivated = false;
    let friendPointsAwarded = 0;

    if (friendUserId && viewerUserId) {
      // Check friend favorite system
      const FriendsService = require('./FriendsService').default;
      const friendsService = FriendsService.getInstance();
      
      const isFriend = await friendsService.areFriends(viewerUserId, friendUserId);
      if (isFriend) {
        referralActivated = true;
        ad.referrals += 1;
        
        // Award friend points (determined by friend favorite system)
        friendPointsAwarded = 10; // Base points
        ad.friendPoints += friendPointsAwarded;
        click.friendPointsAwarded = friendPointsAwarded;
        
        // Calculate earnings based on friend points
        if (ad.givesPayout) {
          ad.earnings += friendPointsAwarded * 0.1; // $0.10 per friend point
        }
      }
    }

    click.referralActivated = referralActivated;
    this.clicks.set(click.id, click);
    this.ads.set(adId, ad);

    return {
      success: true,
      referralActivated,
      friendPointsAwarded,
    };
  }

  /**
   * Apply referral to content creator's own content
   */
  async applyReferralToContent(
    creatorUserId: string,
    contentId: string,
    referralCode: string
  ): Promise<{ success: boolean }> {
    // Link referral code to content
    // This allows viewers to get referrals when engaging with creator's content
    return { success: true };
  }

  /**
   * Get ads for a creator
   */
  async getCreatorAds(creatorUserId: string): Promise<YouTubeAd[]> {
    return Array.from(this.ads.values()).filter(ad => ad.creatorUserId === creatorUserId);
  }

  /**
   * Get all active ads
   */
  async getActiveAds(): Promise<YouTubeAd[]> {
    return Array.from(this.ads.values()).filter(ad => ad.isActive);
  }

  /**
   * Block ads for HP (Health Points)
   */
  async blockAdsForHP(userId: string): Promise<{ success: boolean; hpAwarded: number }> {
    // Award Health Points for blocking ads
    const hpAwarded = 5; // 5 HP per ad block
    return { success: true, hpAwarded };
  }
}

export default YouTubeAdReferralService;


