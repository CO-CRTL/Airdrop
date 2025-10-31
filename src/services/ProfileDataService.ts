import { AuthUser } from './AuthenticationService';
import PortfolioService from './PortfolioService';
import AirdropService from './AirdropService';
import SubscriptionService from './SubscriptionService';
import UserPreferencesService from './UserPreferencesService';
import ADAHandleService from './ADAHandleService';
import DiscordService from './DiscordService';
import MiningSystemService from './MiningSystemService';

export interface ProfileData {
  // User data
  user: AuthUser | null;
  adaHandle: string | null;
  
  // Stats
  profileViews: number;
  timesClaimed: number;
  totalAdaReward: number;
  biggestWinAda: number;
  timeOnline: number;
  playsAda: number;
  holdingsAda: number;
  joinDateIso: string;
  
  // Chain stats
  chainDays: number;
  chainPy: number;
  
  // Preferences
  notificationsEnabled: boolean;
  darkModeEnabled: boolean;
  miningVerificationMethod: 'online' | 'onchain';
  
  // Discord
  discordUser: any | null;
  discordGuilds: any[];
  
  // Subscription
  subscription: any | null;
  
  // Daily rewards
  dailyRewards: any[];
  totalDailyPy: number;
  totalDailyAda: number;
}

class ProfileDataService {
  private static instance: ProfileDataService;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  public static getInstance(): ProfileDataService {
    if (!ProfileDataService.instance) {
      ProfileDataService.instance = new ProfileDataService();
    }
    return ProfileDataService.instance;
  }

  /**
   * Load ALL profile data in ONE optimized batch call
   * This replaces 8+ individual API calls with 1 coordinated load
   */
  public async loadProfileData(userId: string, forceRefresh: boolean = false): Promise<ProfileData> {
    const cacheKey = `profile_${userId}`;
    
    // Check cache first
    if (!forceRefresh && this.isCacheValid(cacheKey)) {
      console.log('[ProfileDataService] Returning cached profile data');
      return this.cache.get(cacheKey)!.data;
    }

    console.log('[ProfileDataService] Batch loading profile data...');
    
    try {
      // Load ALL data in parallel for maximum performance
      const [
        user,
        portfolioData,
        airdropClaims,
        subscription,
        preferences,
        adaHandle,
        discordData,
        miningRates
      ] = await Promise.all([
        this.loadUserData(),
        this.loadPortfolioData(userId),
        this.loadAirdropData(userId),
        this.loadSubscriptionData(userId),
        this.loadPreferencesData(),
        this.loadADAHandleData(),
        this.loadDiscordData(),
        this.loadMiningData()
      ]);

      // Process and calculate derived data
      const profileData: ProfileData = {
        user,
        adaHandle,
        profileViews: this.calculateProfileViews(),
        timesClaimed: airdropClaims.completedClaims,
        totalAdaReward: portfolioData.totalAda,
        biggestWinAda: airdropClaims.biggestWin,
        timeOnline: this.calculateTimeOnline(), // Placeholder
        playsAda: portfolioData.playsAda,
        holdingsAda: portfolioData.holdingsAda,
        joinDateIso: this.calculateJoinDate(user),
        chainDays: miningRates.chainDays,
        chainPy: miningRates.chainPy,
        notificationsEnabled: preferences.notifications,
        darkModeEnabled: preferences.darkMode,
        miningVerificationMethod: preferences.verificationMethod,
        discordUser: discordData.user,
        discordGuilds: discordData.guilds,
        subscription,
        dailyRewards: this.processDailyRewards(portfolioData.dailyBreakdown),
        totalDailyPy: await this.calculateTotalPy(userId),
        totalDailyAda: this.calculateTotalAda(portfolioData.dailyBreakdown)
      };

      // Cache the result
      this.cache.set(cacheKey, {
        data: profileData,
        timestamp: Date.now()
      });

      console.log('[ProfileDataService] Profile data loaded and cached');
      return profileData;

    } catch (error) {
      console.error('[ProfileDataService] Error loading profile data:', error);
      
      // Return stale cache if available
      if (this.cache.has(cacheKey)) {
        console.log('[ProfileDataService] Returning stale cache due to error');
        return this.cache.get(cacheKey)!.data;
      }
      
      throw error;
    }
  }

  /**
   * Load user authentication data
   */
  private async loadUserData(): Promise<AuthUser | null> {
    try {
      const authModule = await import('./AuthenticationService');
      const authService = authModule.default.getInstance();
      return await authService.getCurrentAuthUser();
    } catch (error) {
      console.error('Error loading user data:', error);
      return null;
    }
  }

  /**
   * Load portfolio data (plays ADA, holdings, daily breakdown)
   */
  private async loadPortfolioData(userId: string): Promise<any> {
    try {
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      // Calculate plays ADA from daily breakdown
      const playsAda = dailyBreakdown.reduce((sum, day) => {
        const playItems = day.items.filter(item => 
          item.label.toLowerCase().includes('mining') || 
          item.label.toLowerCase().includes('play') ||
          item.label.toLowerCase().includes('earn')
        );
        return sum + playItems.reduce((itemSum, item) => itemSum + item.adaAmount, 0);
      }, 0);

      // Calculate total ADA
      const totalAda = dailyBreakdown.reduce((sum, day) => sum + (day.totalAda || 0), 0);

      // Calculate holdings ADA (placeholder: 30% of total)
      const holdingsAda = totalAda * 0.3;

      return {
        dailyBreakdown,
        playsAda,
        totalAda,
        holdingsAda
      };
    } catch (error) {
      console.error('Error loading portfolio data:', error);
      return {
        dailyBreakdown: [],
        playsAda: 0,
        totalAda: 0,
        holdingsAda: 0
      };
    }
  }

  /**
   * Load airdrop claims data
   */
  private async loadAirdropData(userId: string): Promise<any> {
    try {
      const airdropService = AirdropService.getInstance();
      const claims = await airdropService.getUserAirdropClaims(userId);
      const completedClaims = (claims || []).filter((c: any) => c.status === 'completed');
      
      const biggestWin = completedClaims.reduce((max: number, claim: any) => 
        Math.max(max, claim.amount || 0), 0
      );

      return {
        claims,
        completedClaims: completedClaims.length,
        biggestWin
      };
    } catch (error) {
      console.error('Error loading airdrop data:', error);
      return {
        claims: [],
        completedClaims: 0,
        biggestWin: 0
      };
    }
  }

  /**
   * Load subscription data
   */
  private async loadSubscriptionData(userId: string): Promise<any> {
    try {
      const subscriptionService = SubscriptionService.getInstance();
      return await subscriptionService.getUserSubscription(userId);
    } catch (error) {
      console.error('Error loading subscription data:', error);
      return null;
    }
  }

  /**
   * Load user preferences
   */
  private async loadPreferencesData(): Promise<any> {
    try {
      const preferencesService = UserPreferencesService.getInstance();
      const [verificationMethod, notifications, darkMode] = await Promise.all([
        preferencesService.getMiningVerificationMethod(),
        preferencesService.getNotificationsEnabled(),
        preferencesService.getDarkModeEnabled(),
      ]);
      
      return {
        verificationMethod,
        notifications,
        darkMode
      };
    } catch (error) {
      console.error('Error loading preferences data:', error);
      return {
        verificationMethod: 'online',
        notifications: true,
        darkMode: false
      };
    }
  }

  /**
   * Load ADA Handle data
   */
  private async loadADAHandleData(): Promise<string | null> {
    try {
      const handleService = ADAHandleService.getInstance();
      const authModule = await import('./AuthenticationService');
      const authService = authModule.default.getInstance();
      const current = await authService.getCurrentAuthUser();
      const address = current?.walletAddress || '';
      if (!address) return null;
      // Fetch all handles and pick the primary per rule: use the first functional handle by default
      const handles = await handleService.getAllHandlesForAddress(address);
      if (Array.isArray(handles) && handles.length > 0) {
        // Only first two can be functional; register the first by default
        return handles[0] || null;
      }
      return null;
    } catch (error) {
      console.error('Error loading ADA handle data:', error);
      return null;
    }
  }

  /**
   * Load Discord data
   */
  private async loadDiscordData(): Promise<any> {
    try {
      if (DiscordService.isAuthenticated()) {
        return {
          user: DiscordService.getCurrentUser(),
          guilds: DiscordService.getUserGuilds()
        };
      }
      return { user: null, guilds: [] };
    } catch (error) {
      console.error('Error loading Discord data:', error);
      return { user: null, guilds: [] };
    }
  }

  /**
   * Load mining data
   */
  private async loadMiningData(): Promise<any> {
    try {
      const rates = MiningSystemService.getMiningRates();
      const totalPerDay = MiningSystemService.calculateTotalMiningRate();
      const days = rates.bonuses.chain.consecutiveDays || 0;
      
      return {
        chainDays: days,
        chainPy: totalPerDay * days
      };
    } catch (error) {
      console.error('Error loading mining data:', error);
      return {
        chainDays: 0,
        chainPy: 0
      };
    }
  }

  /**
   * Process daily rewards from portfolio data
   */
  private processDailyRewards(dailyBreakdown: any[]): any[] {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const rewards: any[] = [];
    let totalPy = 0;
    let totalAda = 0;

    dailyBreakdown.forEach(day => {
      if (day.dateUtc === yesterdayStr) {
        day.items.forEach((item: any) => {
          if (item.label.toLowerCase().includes('mining') || 
              item.label.toLowerCase().includes('play') || 
              item.label.toLowerCase().includes('earn')) {
            
            const isPy = item.label.toLowerCase().includes('py') || 
                        item.label.toLowerCase().includes('mining');
            const token = isPy ? 'Py' : 'CO';
            const amount = Math.abs(item.adaAmount) * (isPy ? 1 : 0.1);
            
            if (amount > 0) {
              rewards.push({
                id: `${token}_${item.label}_${Date.now()}`,
                token,
                amount,
                adaValue: Math.abs(item.adaAmount),
                type: item.label.toLowerCase().includes('bonus') ? 'bonus' : 
                      item.label.toLowerCase().includes('airdrop') ? 'airdrop' : 'mining',
                description: item.label,
              });

              if (isPy) {
                totalPy += amount;
              }
              totalAda += Math.abs(item.adaAmount);
            }
          }
        });
      }
    });

    if (rewards.length === 0) {
      rewards.push({
        id: 'no_rewards',
        token: 'Py',
        amount: 0,
        adaValue: 0,
        type: 'mining',
        description: 'No rewards yesterday',
      });
    }

    return rewards;
  }

  /**
   * Calculate total Py from daily rewards using standardized service
   */
  private async calculateTotalPy(userId: string): Promise<number> {
    try {
      const PyBalanceService = require('./PyBalanceService').default;
      const pyBalance = await PyBalanceService.getUserPyBalance(userId);
      return pyBalance.totalPy;
    } catch (error) {
      console.error('Error calculating total Py:', error);
      return 0;
    }
  }

  /**
   * Calculate total ADA from daily rewards
   */
  private calculateTotalAda(dailyBreakdown: any[]): number {
    return this.processDailyRewards(dailyBreakdown)
      .reduce((sum: number, reward: any) => sum + reward.adaValue, 0);
  }

  /**
   * Calculate profile views (placeholder)
   */
  private calculateProfileViews(): number {
    return Math.floor(Math.random() * 100) + 10; // Placeholder
  }

  /**
   * Calculate time online (placeholder)
   */
  private calculateTimeOnline(): number {
    return Math.floor(Math.random() * 120) + 30; // Placeholder
  }

  /**
   * Calculate join date (placeholder)
   */
  private calculateJoinDate(user: AuthUser | null): string {
    return new Date().toISOString(); // Placeholder - would need to get from user data
  }

  /**
   * Check if cache is valid
   */
  private isCacheValid(cacheKey: string): boolean {
    const cached = this.cache.get(cacheKey);
    if (!cached) return false;
    
    return Date.now() - cached.timestamp < this.CACHE_DURATION;
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Clear specific user cache
   */
  public clearUserCache(userId: string): void {
    this.cache.delete(`profile_${userId}`);
  }
}

export default ProfileDataService.getInstance();
