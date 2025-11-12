/**
 * OAuthPartnersService - Comprehensive OAuth 2.0 integration for all partners
 * PARTNERS (SECURE OAUTH 2.0)
 */

export interface OAuthPartner {
  id: string;
  name: string;
  category: 'ai' | 'cloud' | 'payment' | 'social' | 'productivity' | 'banking' | 'gaming' | 'entertainment' | 'ecommerce' | 'health' | 'travel' | 'database' | 'other';
  logo?: string;
  oauthUrl: string;
  tokenUrl: string;
  scopes: string[];
  requiresApiKey: boolean;
  referralSupported: boolean;
  referralUrl?: string;
  description: string;
  website?: string;
}

export default class OAuthPartnersService {
  private static instance: OAuthPartnersService;
  private partners: Map<string, OAuthPartner> = new Map();

  static getInstance(): OAuthPartnersService {
    if (!OAuthPartnersService.instance) {
      OAuthPartnersService.instance = new OAuthPartnersService();
      OAuthPartnersService.instance.initializePartners();
    }
    return OAuthPartnersService.instance;
  }

  private initializePartners(): void {
    // AI Services
    this.addPartner({
      id: 'claude',
      name: 'Claude (Anthropic)',
      category: 'ai',
      oauthUrl: 'https://api.anthropic.com/oauth/authorize',
      tokenUrl: 'https://api.anthropic.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Anthropic Claude AI',
      website: 'https://www.anthropic.com'
    });

    this.addPartner({
      id: 'openai',
      name: 'OpenAI',
      category: 'ai',
      oauthUrl: 'https://auth0.openai.com/authorize',
      tokenUrl: 'https://auth0.openai.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'OpenAI GPT models',
      website: 'https://openai.com'
    });

    this.addPartner({
      id: 'gemini',
      name: 'Google Gemini',
      category: 'ai',
      oauthUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scopes: ['https://www.googleapis.com/auth/generative-language'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Google Gemini AI',
      website: 'https://gemini.google.com'
    });

    this.addPartner({
      id: 'perplexity',
      name: 'Perplexity',
      category: 'ai',
      oauthUrl: 'https://api.perplexity.ai/oauth/authorize',
      tokenUrl: 'https://api.perplexity.ai/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.perplexity.ai/referral',
      description: 'Perplexity AI Search',
      website: 'https://www.perplexity.ai'
    });

    this.addPartner({
      id: 'groq',
      name: 'Groq',
      category: 'ai',
      oauthUrl: 'https://api.groq.com/oauth/authorize',
      tokenUrl: 'https://api.groq.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Groq AI Inference',
      website: 'https://groq.com'
    });

    this.addPartner({
      id: 'coreweave',
      name: 'CoreWeave',
      category: 'ai',
      oauthUrl: 'https://api.coreweave.com/oauth/authorize',
      tokenUrl: 'https://api.coreweave.com/oauth/token',
      scopes: ['compute', 'read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'CoreWeave GPU Cloud',
      website: 'https://www.coreweave.com'
    });

    this.addPartner({
      id: 'windsurf',
      name: 'Windsurf',
      category: 'ai',
      oauthUrl: 'https://windsurf.ai/oauth/authorize',
      tokenUrl: 'https://windsurf.ai/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Windsurf AI Code Editor',
      website: 'https://windsurf.ai'
    });

    // Cloud Services
    this.addPartner({
      id: 'aws',
      name: 'AWS',
      category: 'cloud',
      oauthUrl: 'https://signin.aws.amazon.com/oauth',
      tokenUrl: 'https://signin.aws.amazon.com/oauth/token',
      scopes: ['aws-portal'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Amazon Web Services',
      website: 'https://aws.amazon.com'
    });

    this.addPartner({
      id: 'gcp',
      name: 'Google Cloud',
      category: 'cloud',
      oauthUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Google Cloud Platform',
      website: 'https://cloud.google.com'
    });

    this.addPartner({
      id: 'azure',
      name: 'Microsoft Azure',
      category: 'cloud',
      oauthUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      scopes: ['https://management.azure.com/user_impersonation'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Microsoft Azure',
      website: 'https://azure.microsoft.com'
    });

    this.addPartner({
      id: 'huawei',
      name: 'Huawei Cloud',
      category: 'cloud',
      oauthUrl: 'https://oauth-login.cloud.huawei.com/oauth2/v3/authorize',
      tokenUrl: 'https://oauth-login.cloud.huawei.com/oauth2/v3/token',
      scopes: ['openid', 'profile', 'email', 'https://www.huaweicloud.com/auth/cloud'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Huawei Cloud - Parent Provider (Email, Watches, Wearables, Gadgets, Cloud)',
      website: 'https://www.huaweicloud.com'
    });

    // Databases
    this.addPartner({
      id: 'mongodb',
      name: 'MongoDB',
      category: 'database',
      oauthUrl: 'https://account.mongodb.com/oauth/authorize',
      tokenUrl: 'https://account.mongodb.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'MongoDB Atlas',
      website: 'https://www.mongodb.com'
    });

    this.addPartner({
      id: 'supabase',
      name: 'Supabase',
      category: 'database',
      oauthUrl: 'https://app.supabase.com/oauth/authorize',
      tokenUrl: 'https://app.supabase.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Supabase Database',
      website: 'https://supabase.com'
    });

    // Hosting/Platforms
    this.addPartner({
      id: 'netlify',
      name: 'Netlify',
      category: 'cloud',
      oauthUrl: 'https://app.netlify.com/oauth/authorize',
      tokenUrl: 'https://app.netlify.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Netlify Hosting',
      website: 'https://www.netlify.com'
    });

    // Gaming
    this.addPartner({
      id: 'steam',
      name: 'Steam',
      category: 'gaming',
      oauthUrl: 'https://steamcommunity.com/openid/login',
      tokenUrl: 'https://steamcommunity.com/openid/token',
      scopes: ['read'],
      requiresApiKey: false,
      referralSupported: false,
      description: 'Steam Gaming Platform',
      website: 'https://store.steampowered.com'
    });

    this.addPartner({
      id: 'epic_games',
      name: 'Epic Games',
      category: 'gaming',
      oauthUrl: 'https://www.epicgames.com/id/oauth/authorize',
      tokenUrl: 'https://api.epicgames.com/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Epic Games Store',
      website: 'https://www.epicgames.com'
    });

    // Social
    this.addPartner({
      id: 'google',
      name: 'Google',
      category: 'social',
      oauthUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scopes: ['email', 'profile'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Google Account',
      website: 'https://www.google.com'
    });

    this.addPartner({
      id: 'discord',
      name: 'Discord',
      category: 'social',
      oauthUrl: 'https://discord.com/api/oauth2/authorize',
      tokenUrl: 'https://discord.com/api/oauth2/token',
      scopes: ['identify', 'email'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Discord',
      website: 'https://discord.com'
    });

    this.addPartner({
      id: 'unity',
      name: 'Unity',
      category: 'gaming',
      oauthUrl: 'https://id.unity.com/oauth/authorize',
      tokenUrl: 'https://id.unity.com/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Unity Game Engine',
      website: 'https://unity.com'
    });

    this.addPartner({
      id: 'outlook',
      name: 'Microsoft Outlook',
      category: 'productivity',
      oauthUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      scopes: ['https://outlook.office.com/mail.read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Microsoft Outlook Email',
      website: 'https://outlook.com'
    });

    this.addPartner({
      id: 'apple',
      name: 'Apple',
      category: 'social',
      oauthUrl: 'https://appleid.apple.com/auth/authorize',
      tokenUrl: 'https://appleid.apple.com/auth/token',
      scopes: ['email', 'name'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Apple ID',
      website: 'https://apple.com'
    });

    this.addPartner({
      id: 'facebook',
      name: 'Facebook',
      category: 'social',
      oauthUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
      tokenUrl: 'https://graph.facebook.com/v18.0/oauth/access_token',
      scopes: ['email', 'public_profile'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Facebook',
      website: 'https://www.facebook.com'
    });

    this.addPartner({
      id: 'shopify',
      name: 'Shopify',
      category: 'ecommerce',
      oauthUrl: 'https://{shop}.myshopify.com/admin/oauth/authorize',
      tokenUrl: 'https://{shop}.myshopify.com/admin/oauth/access_token',
      scopes: ['read_products', 'write_products'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Shopify E-commerce',
      website: 'https://www.shopify.com'
    });

    this.addPartner({
      id: 'twitter',
      name: 'X (Twitter)',
      category: 'social',
      oauthUrl: 'https://twitter.com/i/oauth2/authorize',
      tokenUrl: 'https://api.twitter.com/2/oauth2/token',
      scopes: ['tweet.read', 'users.read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'X (formerly Twitter)',
      website: 'https://x.com'
    });

    this.addPartner({
      id: 'yahoo',
      name: 'Yahoo',
      category: 'social',
      oauthUrl: 'https://api.login.yahoo.com/oauth2/request_auth',
      tokenUrl: 'https://api.login.yahoo.com/oauth2/get_token',
      scopes: ['email', 'profile'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Yahoo Account',
      website: 'https://www.yahoo.com'
    });

    this.addPartner({
      id: 'tradingview',
      name: 'TradingView',
      category: 'finance',
      oauthUrl: 'https://www.tradingview.com/oauth/authorize',
      tokenUrl: 'https://www.tradingview.com/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.tradingview.com/referral',
      description: 'TradingView Charts',
      website: 'https://www.tradingview.com'
    });

    this.addPartner({
      id: 'robinhood',
      name: 'Robinhood',
      category: 'finance',
      oauthUrl: 'https://api.robinhood.com/oauth2/authorize',
      tokenUrl: 'https://api.robinhood.com/oauth2/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://join.robinhood.com/referral',
      description: 'Robinhood Trading',
      website: 'https://robinhood.com'
    });

    this.addPartner({
      id: 'tesla',
      name: 'Tesla',
      category: 'automotive',
      oauthUrl: 'https://auth.tesla.com/oauth2/v3/authorize',
      tokenUrl: 'https://auth.tesla.com/oauth2/v3/token',
      scopes: ['openid', 'offline_access'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.tesla.com/referral',
      description: 'Tesla Vehicle API',
      website: 'https://www.tesla.com'
    });

    this.addPartner({
      id: 'twitch',
      name: 'Twitch',
      category: 'entertainment',
      oauthUrl: 'https://id.twitch.tv/oauth2/authorize',
      tokenUrl: 'https://id.twitch.tv/oauth2/token',
      scopes: ['user:read:email'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Twitch Streaming',
      website: 'https://www.twitch.tv'
    });

    this.addPartner({
      id: 'github',
      name: 'GitHub',
      category: 'productivity',
      oauthUrl: 'https://github.com/login/oauth/authorize',
      tokenUrl: 'https://github.com/login/oauth/access_token',
      scopes: ['read:user', 'repo'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'GitHub Code Repository',
      website: 'https://github.com'
    });

    this.addPartner({
      id: 'gitlab',
      name: 'GitLab',
      category: 'productivity',
      oauthUrl: 'https://gitlab.com/oauth/authorize',
      tokenUrl: 'https://gitlab.com/oauth/token',
      scopes: ['read_user', 'read_api'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'GitLab Code Repository',
      website: 'https://gitlab.com'
    });

    this.addPartner({
      id: 'slack',
      name: 'Slack',
      category: 'productivity',
      oauthUrl: 'https://slack.com/oauth/v2/authorize',
      tokenUrl: 'https://slack.com/api/oauth.v2.access',
      scopes: ['channels:read', 'chat:write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Slack Workspace',
      website: 'https://slack.com'
    });

    this.addPartner({
      id: 'uber',
      name: 'Uber',
      category: 'travel',
      oauthUrl: 'https://login.uber.com/oauth/v2/authorize',
      tokenUrl: 'https://login.uber.com/oauth/v2/token',
      scopes: ['profile', 'request'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.uber.com/invite',
      description: 'Uber Rides',
      website: 'https://www.uber.com'
    });

    this.addPartner({
      id: 'zoom',
      name: 'Zoom',
      category: 'productivity',
      oauthUrl: 'https://zoom.us/oauth/authorize',
      tokenUrl: 'https://zoom.us/oauth/token',
      scopes: ['user:read', 'meeting:write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Zoom Video Conferencing',
      website: 'https://zoom.us'
    });

    this.addPartner({
      id: 'notion',
      name: 'Notion',
      category: 'productivity',
      oauthUrl: 'https://api.notion.com/v1/oauth/authorize',
      tokenUrl: 'https://api.notion.com/v1/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Notion Workspace',
      website: 'https://www.notion.so'
    });

    this.addPartner({
      id: 'itch_io',
      name: 'Itch.io',
      category: 'gaming',
      oauthUrl: 'https://itch.io/user/oauth',
      tokenUrl: 'https://itch.io/api/1/oauth/token',
      scopes: ['profile'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Itch.io Game Store',
      website: 'https://itch.io'
    });

    // Payments
    this.addPartner({
      id: 'stripe',
      name: 'Stripe',
      category: 'payment',
      oauthUrl: 'https://connect.stripe.com/oauth/authorize',
      tokenUrl: 'https://connect.stripe.com/oauth/token',
      scopes: ['read_write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Stripe Payments',
      website: 'https://stripe.com'
    });

    this.addPartner({
      id: 'paypal',
      name: 'PayPal',
      category: 'payment',
      oauthUrl: 'https://www.paypal.com/connect',
      tokenUrl: 'https://api.paypal.com/v1/oauth2/token',
      scopes: ['openid', 'profile'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'PayPal Payments',
      website: 'https://www.paypal.com'
    });

    this.addPartner({
      id: 'square',
      name: 'Square',
      category: 'payment',
      oauthUrl: 'https://connect.squareup.com/oauth2/authorize',
      tokenUrl: 'https://connect.squareup.com/oauth2/token',
      scopes: ['MERCHANT_PROFILE_READ', 'PAYMENTS_READ'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Square Payments',
      website: 'https://squareup.com'
    });

    // More partners...
    this.addPartner({
      id: 'linkedin',
      name: 'LinkedIn',
      category: 'social',
      oauthUrl: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
      scopes: ['r_liteprofile', 'r_emailaddress'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'LinkedIn Professional Network',
      website: 'https://www.linkedin.com'
    });

    this.addPartner({
      id: 'airtable',
      name: 'Airtable',
      category: 'productivity',
      oauthUrl: 'https://airtable.com/oauth2/v1/authorize',
      tokenUrl: 'https://airtable.com/oauth2/v1/token',
      scopes: ['data.records:read', 'data.records:write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Airtable Database',
      website: 'https://airtable.com'
    });

    this.addPartner({
      id: 'indeed',
      name: 'Indeed',
      category: 'productivity',
      oauthUrl: 'https://secure.indeed.com/oauth/v2/authorize',
      tokenUrl: 'https://secure.indeed.com/oauth/v2/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Indeed Job Search',
      website: 'https://www.indeed.com'
    });

    // Health & Fitness
    this.addPartner({
      id: 'strava',
      name: 'Strava',
      category: 'health',
      oauthUrl: 'https://www.strava.com/oauth/authorize',
      tokenUrl: 'https://www.strava.com/oauth/token',
      scopes: ['read', 'activity:read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Strava Fitness Tracking',
      website: 'https://www.strava.com'
    });

    this.addPartner({
      id: 'oura',
      name: 'Oura',
      category: 'health',
      oauthUrl: 'https://cloud.ouraring.com/oauth/authorize',
      tokenUrl: 'https://cloud.ouraring.com/oauth/token',
      scopes: ['personal'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Oura Ring Health',
      website: 'https://ouraring.com'
    });

    // Banking (from your list)
    this.addPartner({
      id: 'monzo',
      name: 'Monzo',
      category: 'banking',
      oauthUrl: 'https://api.monzo.com/oauth2/authorize',
      tokenUrl: 'https://api.monzo.com/oauth2/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://join.monzo.com/referral',
      description: 'Monzo Bank',
      website: 'https://monzo.com'
    });

    this.addPartner({
      id: 'starling',
      name: 'Starling',
      category: 'banking',
      oauthUrl: 'https://api.starlingbank.com/oauth/authorize',
      tokenUrl: 'https://api.starlingbank.com/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.starlingbank.com/referral',
      description: 'Starling Bank',
      website: 'https://www.starlingbank.com'
    });

    this.addPartner({
      id: 'wise',
      name: 'Wise',
      category: 'banking',
      oauthUrl: 'https://api.wise.com/oauth2/authorize',
      tokenUrl: 'https://api.wise.com/oauth2/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://wise.com/invite',
      description: 'Wise Money Transfers',
      website: 'https://wise.com'
    });

    this.addPartner({
      id: 'venmo',
      name: 'Venmo',
      category: 'payment',
      oauthUrl: 'https://api.venmo.com/v1/oauth/authorize',
      tokenUrl: 'https://api.venmo.com/v1/oauth/access_token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://venmo.com/referral',
      description: 'Venmo Payments',
      website: 'https://venmo.com'
    });

    this.addPartner({
      id: 'quickbooks',
      name: 'QuickBooks',
      category: 'productivity',
      oauthUrl: 'https://appcenter.intuit.com/connect/oauth2',
      tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
      scopes: ['com.intuit.quickbooks.accounting'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'QuickBooks Accounting',
      website: 'https://quickbooks.intuit.com'
    });

    this.addPartner({
      id: 'telegram',
      name: 'Telegram',
      category: 'social',
      oauthUrl: 'https://oauth.telegram.org/auth',
      tokenUrl: 'https://oauth.telegram.org/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Telegram Messenger',
      website: 'https://telegram.org'
    });

    this.addPartner({
      id: 'medium',
      name: 'Medium',
      category: 'social',
      oauthUrl: 'https://medium.com/m/oauth/authorize',
      tokenUrl: 'https://medium.com/v1/tokens',
      scopes: ['basicProfile', 'publishPost'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Medium Publishing',
      website: 'https://medium.com'
    });

    this.addPartner({
      id: 'pinterest',
      name: 'Pinterest',
      category: 'social',
      oauthUrl: 'https://www.pinterest.com/oauth/',
      tokenUrl: 'https://api.pinterest.com/v5/oauth/token',
      scopes: ['boards:read', 'pins:read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Pinterest',
      website: 'https://www.pinterest.com'
    });

    this.addPartner({
      id: 'reddit',
      name: 'Reddit',
      category: 'social',
      oauthUrl: 'https://www.reddit.com/api/v1/authorize',
      tokenUrl: 'https://www.reddit.com/api/v1/access_token',
      scopes: ['read', 'identity'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Reddit',
      website: 'https://www.reddit.com'
    });

    this.addPartner({
      id: 'snapchat',
      name: 'Snapchat',
      category: 'social',
      oauthUrl: 'https://accounts.snapchat.com/login/oauth2/authorize',
      tokenUrl: 'https://accounts.snapchat.com/login/oauth2/access_token',
      scopes: ['user_external_id'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Snapchat',
      website: 'https://www.snapchat.com'
    });

    this.addPartner({
      id: 'docusign',
      name: 'DocuSign',
      category: 'productivity',
      oauthUrl: 'https://account.docusign.com/oauth/auth',
      tokenUrl: 'https://account.docusign.com/oauth/token',
      scopes: ['signature', 'impersonation'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'DocuSign E-Signatures',
      website: 'https://www.docusign.com'
    });

    this.addPartner({
      id: 'lyft',
      name: 'Lyft',
      category: 'travel',
      oauthUrl: 'https://www.lyft.com/oauth/authorize',
      tokenUrl: 'https://api.lyft.com/oauth/token',
      scopes: ['public', 'rides.read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.lyft.com/invite',
      description: 'Lyft Rides',
      website: 'https://www.lyft.com'
    });

    this.addPartner({
      id: 'aliexpress',
      name: 'AliExpress',
      category: 'ecommerce',
      oauthUrl: 'https://oauth.aliexpress.com/authorize',
      tokenUrl: 'https://oauth.aliexpress.com/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.aliexpress.com/referral',
      description: 'AliExpress Shopping',
      website: 'https://www.aliexpress.com'
    });

    // Clothing & Fashion Marketplaces
    this.addPartner({
      id: 'depop',
      name: 'Depop',
      category: 'ecommerce',
      oauthUrl: 'https://depop.com/oauth/authorize',
      tokenUrl: 'https://depop.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.depop.com/referral',
      description: 'Depop Fashion Marketplace',
      website: 'https://www.depop.com'
    });

    this.addPartner({
      id: 'vinted',
      name: 'Vinted',
      category: 'ecommerce',
      oauthUrl: 'https://www.vinted.com/oauth/authorize',
      tokenUrl: 'https://www.vinted.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://www.vinted.com/referral',
      description: 'Vinted Secondhand Fashion',
      website: 'https://www.vinted.com'
    });

    this.addPartner({
      id: 'stockx',
      name: 'StockX',
      category: 'ecommerce',
      oauthUrl: 'https://stockx.com/oauth/authorize',
      tokenUrl: 'https://stockx.com/oauth/token',
      scopes: ['read', 'write'],
      requiresApiKey: true,
      referralSupported: true,
      referralUrl: 'https://stockx.com/referral',
      description: 'StockX Sneakers & Streetwear',
      website: 'https://stockx.com'
    });

    this.addPartner({
      id: 'sonos',
      name: 'Sonos',
      category: 'entertainment',
      oauthUrl: 'https://api.sonos.com/login/v3/oauth',
      tokenUrl: 'https://api.sonos.com/login/v3/oauth/access',
      scopes: ['playback-control-all'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Sonos Music',
      website: 'https://www.sonos.com'
    });

    this.addPartner({
      id: 'spotify',
      name: 'Spotify',
      category: 'entertainment',
      oauthUrl: 'https://accounts.spotify.com/authorize',
      tokenUrl: 'https://accounts.spotify.com/api/token',
      scopes: ['user-read-email', 'user-read-private'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Spotify Music',
      website: 'https://www.spotify.com'
    });

    this.addPartner({
      id: 'zillow',
      name: 'Zillow',
      category: 'ecommerce',
      oauthUrl: 'https://www.zillow.com/oauth/authorize',
      tokenUrl: 'https://www.zillow.com/oauth/token',
      scopes: ['read'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Zillow Real Estate',
      website: 'https://www.zillow.com'
    });

    // Wallet Providers
    this.addPartner({
      id: 'privy',
      name: 'Privy',
      category: 'other',
      oauthUrl: 'https://auth.privy.io/oauth/authorize',
      tokenUrl: 'https://auth.privy.io/oauth/token',
      scopes: ['wallet:read', 'wallet:write'],
      requiresApiKey: true,
      referralSupported: false,
      description: 'Embedded wallet provider with multi-OAuth support (Google, Discord, GitHub, Apple, Twitter, Facebook, Microsoft, LinkedIn, Email, SMS, Wallet Connect, MetaMask, Coinbase Wallet, etc.)',
      website: 'https://privy.io'
    });
  }

  addPartner(partner: OAuthPartner): void {
    this.partners.set(partner.id, partner);
  }

  getPartnersByCategory(category: string): OAuthPartner[] {
    return Array.from(this.partners.values()).filter(p => p.category === category);
  }

  getAllPartners(): OAuthPartner[] {
    return Array.from(this.partners.values());
  }

  getPartner(id: string): OAuthPartner | undefined {
    return this.partners.get(id);
  }

  getPartnersWithReferral(): OAuthPartner[] {
    return Array.from(this.partners.values()).filter(p => p.referralSupported);
  }
}

