import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface BotSubscription {
  id: string;
  serverId: string;
  serverName: string;
  ownerId: string;
  subscriptionType: 'free' | 'monthly' | 'yearly';
  status: 'active' | 'inactive' | 'expired' | 'cancelled';
  startDate: string;
  endDate: string;
  paymentAmount: number; // ADA amount
  paymentHash?: string;
  features: BotFeatures;
  createdAt: string;
  updatedAt: string;
}

export interface BotFeatures {
  rateLimit: number; // commands per hour
  donationSplit: {
    botOwner: number; // percentage
    dispenser: number; // percentage
  };
  aiSupport: boolean;
  customCommands: boolean;
  analytics: boolean;
  prioritySupport: boolean;
  customBranding: boolean;
}

export interface PricingTier {
  id: string;
  name: string;
  type: 'free' | 'monthly' | 'yearly';
  price: number; // USD amount
  features: BotFeatures;
  description: string;
  popular?: boolean;
}

export interface DonationSplit {
  botOwner: number;
  dispenser: number;
  snekBurn: number;
  platform: number;
}

class BotPricingService {
  private static instance: BotPricingService;
  private cache: Map<string, BotSubscription> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private adaPriceService = require('./AdaPriceService').default.getInstance();

  // Pricing tiers (treated as donations) - USD pricing
  private readonly PRICING_TIERS: PricingTier[] = [
    {
      id: 'free',
      name: 'Free Tier',
      type: 'free',
      price: 0,
      features: {
        rateLimit: 10, // 10 commands per hour
        donationSplit: { botOwner: 0, dispenser: 100 }, // 100% dispenser/airdrop
        aiSupport: false,
        customCommands: false,
        analytics: false,
        prioritySupport: false,
        customBranding: false
      },
      description: 'Perfect for Xbox/PlayStation players and casual users'
    },
    {
      id: 'monthly',
      name: 'Monthly Donation',
      type: 'monthly',
      price: 10, // $10 USD donation per month
      features: {
        rateLimit: 1000, // 1000 commands per hour
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: false
      },
      description: 'Monthly donation for active communities'
    },
    {
      id: 'yearly',
      name: 'Yearly Donation',
      type: 'yearly',
      price: 100, // $100 USD donation per year
      features: {
        rateLimit: 1000, // 1000 commands per hour
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'Best value yearly donation',
      popular: true
    },
    {
      id: 'monthly_plus',
      name: 'Monthly Bot+',
      type: 'monthly',
      price: 20, // $20 USD donation per month (double price for 10x commands)
      features: {
        rateLimit: 10000, // 10,000 commands per hour (10x)
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: false
      },
      description: 'Monthly Bot+ with 10x command capacity',
      popular: true
    },
    {
      id: 'yearly_plus',
      name: 'Yearly Bot+',
      type: 'yearly',
      price: 200, // $200 USD donation per year (double price for 10x commands)
      features: {
        rateLimit: 10000, // 10,000 commands per hour (10x)
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'Yearly Bot+ with 10x command capacity',
      popular: true
    },
    {
      id: 'all_in_one',
      name: 'All Platforms Bundle',
      type: 'yearly',
      price: 200, // $200 USD donation per year (price of 2 bots for all platforms)
      features: {
        rateLimit: 1000, // 1000 commands per hour
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'Discord + Meta + Slack bundle (cost-effective & kind)',
      popular: true
    },
    {
      id: 'all_in_one_plus',
      name: 'All Platforms Bot+ Bundle',
      type: 'yearly',
      price: 400, // $400 USD donation per year (double price for 10x commands)
      features: {
        rateLimit: 10000, // 10,000 commands per hour (10x)
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'All Platforms Bot+ with 10x command capacity',
      popular: true
    },
    {
      id: 'all_for_2',
      name: 'ALL-FOR-2 Bundle',
      type: 'yearly',
      price: 200, // $200 USD donation per year (price of 2 bots for all platforms)
      features: {
        rateLimit: 1000, // 1000 commands per hour per platform
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'Discord + Meta + Slack bundle (33% savings vs individual)',
      popular: true
    },
    {
      id: 'all_for_2_plus',
      name: 'ALL-FOR-2+ Bundle',
      type: 'yearly',
      price: 400, // $400 USD donation per year (price of 2 Bot+ bots for all platforms)
      features: {
        rateLimit: 10000, // 10,000 commands per hour per platform (10x)
        donationSplit: { botOwner: 50, dispenser: 50 }, // 50/50 SNEK:DISPENSER
        aiSupport: true,
        customCommands: true,
        analytics: true,
        prioritySupport: true,
        customBranding: true
      },
      description: 'ALL-FOR-2+ with 10x command capacity (33% savings vs individual Bot+)',
      popular: true
    }
  ];

  public static getInstance(): BotPricingService {
    if (!BotPricingService.instance) {
      BotPricingService.instance = new BotPricingService();
    }
    return BotPricingService.instance;
  }

  /**
   * Get all available pricing tiers
   */
  public getPricingTiers(): PricingTier[] {
    return this.PRICING_TIERS;
  }

  /**
   * Get pricing tiers with ADA equivalent prices
   */
  public async getPricingTiersWithAda(): Promise<Array<PricingTier & { adaPrice: number }>> {
    const adaToUsdRate = await this.adaPriceService.getAdaToUsdRate();
    
    return this.PRICING_TIERS.map(tier => ({
      ...tier,
      adaPrice: tier.price / adaToUsdRate
    }));
  }

  /**
   * Get subscription for a server
   */
  public async getServerSubscription(serverId: string): Promise<BotSubscription | null> {
    const cacheKey = `subscription_${serverId}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const { data: subscription } = await client.models.BotSubscription.list({
        filter: { serverId: { eq: serverId } }
      });

      if (!subscription || subscription.length === 0) {
        // Return free tier as default
        return this.createFreeSubscription(serverId);
      }

      const sub = subscription[0];
      const botSubscription: BotSubscription = {
        id: sub.id,
        serverId: sub.serverId,
        serverName: sub.serverName || 'Unknown Server',
        ownerId: sub.ownerId,
        subscriptionType: sub.subscriptionType as any,
        status: sub.status as any,
        startDate: sub.startDate,
        endDate: sub.endDate,
        paymentAmount: sub.paymentAmount || 0,
        paymentHash: sub.paymentHash || undefined,
        features: this.getFeaturesForTier(sub.subscriptionType as any),
        createdAt: sub.createdAt,
        updatedAt: sub.updatedAt
      };

      // Cache the result
      this.cache.set(cacheKey, botSubscription);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return botSubscription;
    } catch (error) {
      console.error(`Error fetching subscription for ${serverId}:`, error);
      return this.createFreeSubscription(serverId);
    }
  }

  /**
   * Create or update subscription with flexible pricing
   */
  public async createSubscription(params: {
    serverId: string;
    serverName: string;
    ownerId: string;
    subscriptionType: 'monthly' | 'yearly';
    paymentHash: string;
    donationAmount: number; // Flexible ADA amount
  }): Promise<BotSubscription | null> {
    try {
      const tier = this.PRICING_TIERS.find(t => t.type === params.subscriptionType);
      if (!tier) {
        throw new Error('Invalid subscription type');
      }

      // Convert USD price to ADA for validation
      const adaPrice = await this.adaPriceService.calculateAdaAmountFromUsd(tier.price);
      
      // Validate minimum donation amount
      if (params.donationAmount < adaPrice) {
        throw new Error(`Minimum donation amount is ${adaPrice.toFixed(2)} ADA ($${tier.price} USD) for ${params.subscriptionType} tier`);
      }

      const startDate = new Date().toISOString();
      const endDate = new Date();
      
      // Calculate flexible duration based on donation amount (using ADA equivalent)
      const baseDuration = params.subscriptionType === 'monthly' ? 30 : 365;
      const multiplier = params.donationAmount / adaPrice;
      const actualDuration = Math.floor(baseDuration * multiplier);
      
      endDate.setDate(endDate.getDate() + actualDuration);

      const { data: subscription } = await client.models.BotSubscription.create({
        serverId: params.serverId,
        serverName: params.serverName,
        ownerId: params.ownerId,
        subscriptionType: params.subscriptionType,
        status: 'active',
        startDate,
        endDate: endDate.toISOString(),
        paymentAmount: params.donationAmount,
        paymentHash: params.paymentHash,
        features: tier.features
      });

      if (!subscription) {
        throw new Error('Failed to create subscription');
      }

      const botSubscription: BotSubscription = {
        id: subscription.id,
        serverId: subscription.serverId,
        serverName: subscription.serverName || 'Unknown Server',
        ownerId: subscription.ownerId,
        subscriptionType: subscription.subscriptionType as any,
        status: subscription.status as any,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        paymentAmount: subscription.paymentAmount || 0,
        paymentHash: subscription.paymentHash || undefined,
        features: tier.features,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt
      };

      // Clear cache
      this.clearCache();

      return botSubscription;
    } catch (error) {
      console.error('Error creating subscription:', error);
      return null;
    }
  }

  /**
   * Process donation with appropriate split
   */
  public async processDonation(params: {
    serverId: string;
    userId: string;
    amount: number; // ADA amount
        donationType: 'command' | 'subscription' | 'widget' | 'donation';
  }): Promise<DonationSplit> {
    try {
      const subscription = await this.getServerSubscription(params.serverId);
      if (!subscription) {
        throw new Error('Server subscription not found');
      }

      let split: DonationSplit;

      if (params.donationType === 'command') {
        // Bot command donations: 80:20 ServerOwner:Dispenser (server/channel gets the money!)
        split = {
          botOwner: 80, // Server/Channel owner (Discord server, Slack workspace, GitHub repo, WhatsApp channel)
          dispenser: 20,
          snekBurn: 0,
          platform: 0
        };
      } else if (params.donationType === 'widget') {
        // Widget donations: 80:20 Developer:Dispenser
        split = {
          botOwner: 80,
          dispenser: 20,
          snekBurn: 0,
          platform: 0
        };
      } else if (params.donationType === 'donation') {
        // Community donations: 50:50 SNEK burn:DISPENSER (no platform profit)
        split = {
          botOwner: 0,
          dispenser: 50,
          snekBurn: 50,
          platform: 0
        };
      } else {
        // Subscription payments: 50:50 SNEK burn:DISPENSER (community benefit)
        split = {
          botOwner: 0,
          dispenser: 50,
          snekBurn: 50,
          platform: 0
        };
      }

      // Record the donation
      await client.models.BotDonation.create({
        serverId: params.serverId,
        userId: params.userId,
        amount: params.amount,
        donationType: params.donationType,
        botOwnerSplit: split.botOwner,
        dispenserSplit: split.dispenser,
        snekBurnSplit: split.snekBurn,
        platformSplit: split.platform,
        status: 'completed'
      });

      return split;
    } catch (error) {
      console.error('Error processing donation:', error);
      throw error;
    }
  }

  /**
   * Check if server has active subscription
   */
  public async hasActiveSubscription(serverId: string): Promise<boolean> {
    const subscription = await this.getServerSubscription(serverId);
    if (!subscription) return false;

    if (subscription.subscriptionType === 'free') return true;
    
    const now = new Date();
    const endDate = new Date(subscription.endDate);
    return subscription.status === 'active' && now < endDate;
  }

  /**
   * Check if subscription is expired and send notification
   */
  public async checkExpirationAndNotify(serverId: string, userId: string, platform: 'discord' | 'slack' | 'whatsapp'): Promise<{
    isExpired: boolean;
    notificationSent: boolean;
    message?: string;
  }> {
    try {
      const subscription = await this.getServerSubscription(serverId);
      if (!subscription || subscription.subscriptionType === 'free') {
        return { isExpired: false, notificationSent: false };
      }

      const now = new Date();
      const endDate = new Date(subscription.endDate);
      const isExpired = now >= endDate;

      if (isExpired) {
        const daysSinceExpiry = Math.floor((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24));
        const gracePeriodDays = 1; // 24 hours grace period
        const isInGracePeriod = daysSinceExpiry <= gracePeriodDays;

        let message: string;
        if (isInGracePeriod) {
          const remainingHours = 24 - (now.getTime() - endDate.getTime()) / (1000 * 60 * 60);
          message = `⚠️ **Donation Period Expired**\n\n` +
                   `Your bot access has expired. You're in a ${gracePeriodDays}-day grace period.\n` +
                   `Grace period ends in: ${Math.ceil(remainingHours)} hours\n\n` +
                   `To continue using premium features:\n` +
                   `- Make a new donation to extend your access\n` +
                   `- Or use the free tier (10 commands/hour)\n\n` +
                   `Last donation expired: ${endDate.toLocaleDateString()}`;
        } else {
          message = `❌ **Donation Period Expired**\n\n` +
                   `Your bot access has expired. Premium features are now disabled.\n\n` +
                   `To regain access:\n` +
                   `- Make a new donation to reactivate premium features\n` +
                   `- Or use the free tier (10 commands/hour)\n\n` +
                   `Last donation expired: ${endDate.toLocaleDateString()}`;
        }

        // Send notification to the platform
        await this.sendExpirationNotification(serverId, userId, platform, message);

        return {
          isExpired: true,
          notificationSent: true,
          message
        };
      }

      return { isExpired: false, notificationSent: false };
    } catch (error) {
      console.error('Error checking expiration:', error);
      return { isExpired: false, notificationSent: false };
    }
  }

  /**
   * Send expiration notification to platform
   */
  private async sendExpirationNotification(
    serverId: string, 
    userId: string, 
    platform: 'discord' | 'slack' | 'whatsapp', 
    message: string
  ): Promise<void> {
    try {
      // This would integrate with the platform-specific messaging service
      console.log(`Sending expiration notification to ${platform} server ${serverId}:`, message);
      
      // Record notification in database
      await client.models.BotNotification.create({
        serverId,
        userId,
        platform,
        type: 'expiration',
        message,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error sending expiration notification:', error);
    }
  }

  /**
   * Get features for a subscription tier
   */
  private getFeaturesForTier(tier: string): BotFeatures {
    const pricingTier = this.PRICING_TIERS.find(t => t.id === tier);
    return pricingTier?.features || this.PRICING_TIERS[0].features;
  }

  /**
   * Create free subscription
   */
  private createFreeSubscription(serverId: string): BotSubscription {
    const freeTier = this.PRICING_TIERS[0];
    return {
      id: `free_${serverId}`,
      serverId,
      serverName: 'Unknown Server',
      ownerId: 'unknown',
      subscriptionType: 'free',
      status: 'active',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
      paymentAmount: 0,
      features: freeTier.features,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Check rate limit for server
   */
  public async checkRateLimit(serverId: string, userId: string): Promise<{
    allowed: boolean;
    remaining: number;
    resetTime: number;
  }> {
    const subscription = await this.getServerSubscription(serverId);
    if (!subscription) {
      return { allowed: false, remaining: 0, resetTime: 0 };
    }

    // This would integrate with a rate limiting service
    // For now, returning basic info
    return {
      allowed: true,
      remaining: subscription.features.rateLimit,
      resetTime: Date.now() + 60 * 60 * 1000 // 1 hour
    };
  }

  /**
   * Get subscription analytics
   */
  public async getSubscriptionAnalytics(): Promise<{
    totalServers: number;
    freeServers: number;
    paidServers: number;
    monthlyRevenue: number;
    yearlyRevenue: number;
  }> {
    try {
      const { data: subscriptions } = await client.models.BotSubscription.list();
      
      if (!subscriptions) {
        return {
          totalServers: 0,
          freeServers: 0,
          paidServers: 0,
          monthlyRevenue: 0,
          yearlyRevenue: 0
        };
      }

      const totalServers = subscriptions.length;
      const freeServers = subscriptions.filter(s => s.subscriptionType === 'free').length;
      const paidServers = totalServers - freeServers;
      
      const monthlyRevenue = subscriptions
        .filter(s => s.subscriptionType === 'monthly' && s.status === 'active')
        .reduce((sum, s) => sum + (s.paymentAmount || 0), 0);
      
      const yearlyRevenue = subscriptions
        .filter(s => s.subscriptionType === 'yearly' && s.status === 'active')
        .reduce((sum, s) => sum + (s.paymentAmount || 0), 0);

      return {
        totalServers,
        freeServers,
        paidServers,
        monthlyRevenue,
        yearlyRevenue
      };
    } catch (error) {
      console.error('Error getting subscription analytics:', error);
      return {
        totalServers: 0,
        freeServers: 0,
        paidServers: 0,
        monthlyRevenue: 0,
        yearlyRevenue: 0
      };
    }
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }
}

export default BotPricingService;


      };



      // Clear cache

      this.clearCache();



      return botSubscription;

    } catch (error) {

      console.error('Error creating subscription:', error);

      return null;

    }

  }



  /**

   * Process donation with appropriate split

   */

  public async processDonation(params: {

    serverId: string;

    userId: string;

    amount: number; // ADA amount

    donationType: 'command' | 'subscription';

  }): Promise<DonationSplit> {

    try {

      const subscription = await this.getServerSubscription(params.serverId);

      if (!subscription) {

        throw new Error('Server subscription not found');

      }



      let split: DonationSplit;



      if (params.donationType === 'command') {

        // Discord command donations: 80:20 BotOwner:Dispenser

        split = {

          botOwner: 80,

          dispenser: 20,

          snekBurn: 0,

          platform: 0

        };

      } else if (params.donationType === 'widget') {
        // Widget donations: 80:20 Developer:Dispenser
        split = {
          botOwner: 80,
          dispenser: 20,
          snekBurn: 0,
          platform: 0
        };
      } else {

        // Subscription payments: 50:50 SNEK:DISPENSER

        split = {

          botOwner: 0,

          dispenser: 50,

          snekBurn: 50,

          platform: 0

        };

      }



      // Record the donation

      await client.models.BotDonation.create({

        serverId: params.serverId,

        userId: params.userId,

        amount: params.amount,

        donationType: params.donationType,

        botOwnerSplit: split.botOwner,

        dispenserSplit: split.dispenser,

        snekBurnSplit: split.snekBurn,

        platformSplit: split.platform,

        status: 'completed'

      });



      return split;

    } catch (error) {

      console.error('Error processing donation:', error);

      throw error;

    }

  }



  /**

   * Check if server has active subscription

   */

  public async hasActiveSubscription(serverId: string): Promise<boolean> {

    const subscription = await this.getServerSubscription(serverId);

    if (!subscription) return false;



    if (subscription.subscriptionType === 'free') return true;

    

    const now = new Date();

    const endDate = new Date(subscription.endDate);

    return subscription.status === 'active' && now < endDate;

  }



  /**

   * Check if subscription is expired and send notification

   */

  public async checkExpirationAndNotify(serverId: string, userId: string, platform: 'discord' | 'slack' | 'whatsapp'): Promise<{

    isExpired: boolean;

    notificationSent: boolean;

    message?: string;

  }> {

    try {

      const subscription = await this.getServerSubscription(serverId);

      if (!subscription || subscription.subscriptionType === 'free') {

        return { isExpired: false, notificationSent: false };

      }



      const now = new Date();

      const endDate = new Date(subscription.endDate);

      const isExpired = now >= endDate;



      if (isExpired) {

        const daysSinceExpiry = Math.floor((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24));

        const gracePeriodDays = 1; // 24 hours grace period

        const isInGracePeriod = daysSinceExpiry <= gracePeriodDays;



        let message: string;

        if (isInGracePeriod) {

          const remainingHours = 24 - (now.getTime() - endDate.getTime()) / (1000 * 60 * 60);

          message = `⚠️ **Donation Period Expired**\n\n` +

                   `Your bot access has expired. You're in a ${gracePeriodDays}-day grace period.\n` +

                   `Grace period ends in: ${Math.ceil(remainingHours)} hours\n\n` +

                   `To continue using premium features:\n` +

                   `- Make a new donation to extend your access\n` +

                   `- Or use the free tier (10 commands/hour)\n\n` +

                   `Last donation expired: ${endDate.toLocaleDateString()}`;

        } else {

          message = `❌ **Donation Period Expired**\n\n` +

                   `Your bot access has expired. Premium features are now disabled.\n\n` +

                   `To regain access:\n` +

                   `- Make a new donation to reactivate premium features\n` +

                   `- Or use the free tier (10 commands/hour)\n\n` +

                   `Last donation expired: ${endDate.toLocaleDateString()}`;

        }



        // Send notification to the platform

        await this.sendExpirationNotification(serverId, userId, platform, message);



        return {

          isExpired: true,

          notificationSent: true,

          message

        };

      }



      return { isExpired: false, notificationSent: false };

    } catch (error) {

      console.error('Error checking expiration:', error);

      return { isExpired: false, notificationSent: false };

    }

  }



  /**

   * Send expiration notification to platform

   */

  private async sendExpirationNotification(

    serverId: string, 

    userId: string, 

    platform: 'discord' | 'slack' | 'whatsapp', 

    message: string

  ): Promise<void> {

    try {

      // This would integrate with the platform-specific messaging service

      console.log(`Sending expiration notification to ${platform} server ${serverId}:`, message);

      

      // Record notification in database

      await client.models.BotNotification.create({

        serverId,

        userId,

        platform,

        type: 'expiration',

        message,

        timestamp: new Date().toISOString()

      });

    } catch (error) {

      console.error('Error sending expiration notification:', error);

    }

  }



  /**

   * Get features for a subscription tier

   */

  private getFeaturesForTier(tier: string): BotFeatures {

    const pricingTier = this.PRICING_TIERS.find(t => t.id === tier);

    return pricingTier?.features || this.PRICING_TIERS[0].features;

  }



  /**

   * Create free subscription

   */

  private createFreeSubscription(serverId: string): BotSubscription {

    const freeTier = this.PRICING_TIERS[0];

    return {

      id: `free_${serverId}`,

      serverId,

      serverName: 'Unknown Server',

      ownerId: 'unknown',

      subscriptionType: 'free',

      status: 'active',

      startDate: new Date().toISOString(),

      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now

      paymentAmount: 0,

      features: freeTier.features,

      createdAt: new Date().toISOString(),

      updatedAt: new Date().toISOString()

    };

  }



  /**

   * Check rate limit for server

   */

  public async checkRateLimit(serverId: string, userId: string): Promise<{

    allowed: boolean;

    remaining: number;

    resetTime: number;

  }> {

    const subscription = await this.getServerSubscription(serverId);

    if (!subscription) {

      return { allowed: false, remaining: 0, resetTime: 0 };

    }



    // This would integrate with a rate limiting service

    // For now, returning basic info

    return {

      allowed: true,

      remaining: subscription.features.rateLimit,

      resetTime: Date.now() + 60 * 60 * 1000 // 1 hour

    };

  }



  /**

   * Get subscription analytics

   */

  public async getSubscriptionAnalytics(): Promise<{

    totalServers: number;

    freeServers: number;

    paidServers: number;

    monthlyRevenue: number;

    yearlyRevenue: number;

  }> {

    try {

      const { data: subscriptions } = await client.models.BotSubscription.list();

      

      if (!subscriptions) {

        return {

          totalServers: 0,

          freeServers: 0,

          paidServers: 0,

          monthlyRevenue: 0,

          yearlyRevenue: 0

        };

      }



      const totalServers = subscriptions.length;

      const freeServers = subscriptions.filter(s => s.subscriptionType === 'free').length;

      const paidServers = totalServers - freeServers;

      

      const monthlyRevenue = subscriptions

        .filter(s => s.subscriptionType === 'monthly' && s.status === 'active')

        .reduce((sum, s) => sum + (s.paymentAmount || 0), 0);

      

      const yearlyRevenue = subscriptions

        .filter(s => s.subscriptionType === 'yearly' && s.status === 'active')

        .reduce((sum, s) => sum + (s.paymentAmount || 0), 0);



      return {

        totalServers,

        freeServers,

        paidServers,

        monthlyRevenue,

        yearlyRevenue

      };

    } catch (error) {

      console.error('Error getting subscription analytics:', error);

      return {

        totalServers: 0,

        freeServers: 0,

        paidServers: 0,

        monthlyRevenue: 0,

        yearlyRevenue: 0

      };

    }

  }



  /**

   * Check if cache is still valid

   */

  private isCacheValid(key: string): boolean {

    const expiry = this.cacheExpiry.get(key);

    if (!expiry) return false;

    return Date.now() < expiry;

  }



  /**

   * Clear cache

   */

  public clearCache(): void {

    this.cache.clear();

    this.cacheExpiry.clear();

  }

}



export default BotPricingService;


