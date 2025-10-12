export interface OAuthProviderConfig {
  id: string;
  name: string;
  displayName: string;
  tier: 'safe' | 'caution' | 'high-risk';
  icon: string;
  color: string;
  description: string;
  warning?: string;
  termsUrl?: string;
  recommended: boolean;
}

export const OAUTH_PROVIDERS: OAuthProviderConfig[] = [
  // 🆕 NEW PROVIDERS - Top Priority
  {
    id: 'shopify',
    name: 'Shopify',
    displayName: 'Shopify',
    tier: 'safe',
    icon: 'storefront',
    color: '#96BF48',
    description: 'E-commerce platform',
    recommended: true,
  },
  {
    id: 'outlook',
    name: 'Outlook',
    displayName: 'Outlook',
    tier: 'safe',
    icon: 'mail',
    color: '#0078D4',
    description: 'Microsoft Outlook email',
    recommended: true,
  },
  {
    id: 'facebook',
    name: 'Facebook',
    displayName: 'Facebook',
    tier: 'caution',
    icon: 'logo-facebook',
    color: '#1877F2',
    description: 'Social media integration',
    warning: 'Requires Facebook App Review for production',
    recommended: false,
  },
  {
    id: 'claude',
    name: 'Claude',
    displayName: 'Claude',
    tier: 'high-risk',
    icon: 'chatbubbles',
    color: '#FF6B35',
    description: 'AI assistant integration',
    warning: 'No traditional OAuth - API key only',
    recommended: false,
  },
  {
    id: 'stripe',
    name: 'Stripe',
    displayName: 'Stripe',
    tier: 'safe',
    icon: 'card',
    color: '#635BFF',
    description: 'Payment processing',
    recommended: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    displayName: 'Slack',
    tier: 'safe',
    icon: 'logo-slack',
    color: '#4A154B',
    description: 'Team communication',
    recommended: true,
  },
  {
    id: 'github',
    name: 'GitHub',
    displayName: 'GitHub',
    tier: 'safe',
    icon: 'logo-github',
    color: '#333333',
    description: 'Developer community integration',
    recommended: true,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    displayName: 'LinkedIn',
    tier: 'safe',
    icon: 'logo-linkedin',
    color: '#0077B5',
    description: 'Professional networking',
    recommended: true,
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    displayName: 'TikTok',
    tier: 'caution',
    icon: 'logo-tiktok',
    color: '#000000',
    description: 'Short-form video',
    warning: 'Requires TikTok for Developers approval',
    recommended: false,
  },
  {
    id: 'reddit',
    name: 'Reddit',
    displayName: 'Reddit',
    tier: 'safe',
    icon: 'logo-reddit',
    color: '#FF4500',
    description: 'Community platform integration',
    recommended: true,
  },
  {
    id: 'unity',
    name: 'Unity',
    displayName: 'Unity',
    tier: 'safe',
    icon: 'game-controller',
    color: '#00CCFF',
    description: 'Game development platform',
    recommended: true,
  },
  {
    id: 'twitch',
    name: 'Twitch',
    displayName: 'Twitch',
    tier: 'safe',
    icon: 'logo-twitch',
    color: '#9146FF',
    description: 'Gaming community integration',
    recommended: true,
  },

  // 💼 BUSINESS & PRODUCTIVITY
  {
    id: 'microsoft',
    name: 'Microsoft',
    displayName: 'Microsoft/Outlook',
    tier: 'safe',
    icon: 'logo-microsoft',
    color: '#0078D4',
    description: 'Enterprise integration',
    recommended: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    displayName: 'Slack',
    tier: 'safe',
    icon: 'logo-slack',
    color: '#4A154B',
    description: 'Team communication',
    recommended: true,
  },
  {
    id: 'zoom',
    name: 'Zoom',
    displayName: 'Zoom',
    tier: 'safe',
    icon: 'videocam',
    color: '#2D8CFF',
    description: 'Video conferencing',
    recommended: true,
  },

  // 🛒 E-COMMERCE & PAYMENTS
  {
    id: 'stripe',
    name: 'Stripe',
    displayName: 'Stripe',
    tier: 'safe',
    icon: 'card',
    color: '#635BFF',
    description: 'Payment processing',
    recommended: true,
  },
  {
    id: 'paypal',
    name: 'PayPal',
    displayName: 'PayPal',
    tier: 'safe',
    icon: 'logo-paypal',
    color: '#0070BA',
    description: 'Payment gateway',
    recommended: true,
  },
  {
    id: 'square',
    name: 'Square',
    displayName: 'Square',
    tier: 'safe',
    icon: 'square',
    color: '#00A86B',
    description: 'Point of sale',
    recommended: true,
  },
  {
    id: 'shopify',
    name: 'Shopify',
    displayName: 'Shopify',
    tier: 'safe',
    icon: 'storefront',
    color: '#96BF48',
    description: 'E-commerce platform',
    recommended: true,
  },

  // 🛍️ MARKETPLACES
  {
    id: 'amazon',
    name: 'Amazon',
    displayName: 'Amazon',
    tier: 'caution',
    icon: 'logo-amazon',
    color: '#FF9900',
    description: 'E-commerce giant',
    warning: 'Requires Amazon Developer Account approval',
    recommended: false,
  },
  {
    id: 'ebay',
    name: 'eBay',
    displayName: 'eBay',
    tier: 'caution',
    icon: 'logo-ebay',
    color: '#E53238',
    description: 'Online marketplace',
    warning: 'Requires eBay Developer Program approval',
    recommended: false,
  },

  // 🎵 MEDIA & ENTERTAINMENT
  {
    id: 'spotify',
    name: 'Spotify',
    displayName: 'Spotify',
    tier: 'safe',
    icon: 'musical-notes',
    color: '#1DB954',
    description: 'Music streaming',
    recommended: true,
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    displayName: 'SoundCloud',
    tier: 'safe',
    icon: 'musical-note',
    color: '#FF3300',
    description: 'Audio platform',
    recommended: true,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    displayName: 'YouTube',
    tier: 'safe',
    icon: 'logo-youtube',
    color: '#FF0000',
    description: 'Video platform',
    recommended: true,
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    displayName: 'TikTok',
    tier: 'caution',
    icon: 'logo-tiktok',
    color: '#000000',
    description: 'Short-form video',
    warning: 'Requires TikTok for Developers approval',
    recommended: false,
  },

  // 📱 SOCIAL MEDIA
  {
    id: 'facebook',
    name: 'Facebook',
    displayName: 'Facebook/Meta',
    tier: 'caution',
    icon: 'logo-facebook',
    color: '#1877F2',
    description: 'Social media integration',
    warning: 'Requires Facebook App Review for production',
    recommended: false,
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    displayName: 'Pinterest',
    tier: 'caution',
    icon: 'logo-pinterest',
    color: '#E60023',
    description: 'Visual discovery',
    warning: 'Requires Pinterest Developer approval',
    recommended: false,
  },

  // 🤖 AI SERVICES
  {
    id: 'claude',
    name: 'Claude',
    displayName: 'Claude',
    tier: 'high-risk',
    icon: 'chatbubbles',
    color: '#FF6B35',
    description: 'AI assistant integration',
    warning: 'No traditional OAuth - API key only',
    recommended: false,
  },

  // 🎮 GAMING (Existing)
  {
    id: 'unity',
    name: 'Unity',
    displayName: 'Unity',
    tier: 'safe',
    icon: 'cube',
    color: '#000000',
    description: 'Unity OAuth 2.0 authentication for game developers',
    recommended: true,
  },

  // 🔄 LEGACY PROVIDERS - Bottom Priority (Google and Discord at bottom)
  {
    id: 'google',
    name: 'Google',
    displayName: 'Google',
    tier: 'safe',
    icon: 'logo-google',
    color: '#4285F4',
    description: 'Secure and widely supported',
    recommended: true,
  },
  {
    id: 'discord',
    name: 'Discord',
    displayName: 'Discord',
    tier: 'safe',
    icon: 'logo-discord',
    color: '#5865F2',
    description: 'Perfect for Discord integration',
    recommended: true,
  },
];

export const getProviderConfig = (providerId: string): OAuthProviderConfig | undefined => {
  return OAUTH_PROVIDERS.find(p => p.id === providerId);
};

export const getSafeProviders = (): OAuthProviderConfig[] => {
  return OAUTH_PROVIDERS.filter(p => p.tier === 'safe');
};

export const getCautionProviders = (): OAuthProviderConfig[] => {
  return OAUTH_PROVIDERS.filter(p => p.tier === 'caution');
};

export const getHighRiskProviders = (): OAuthProviderConfig[] => {
  return OAUTH_PROVIDERS.filter(p => p.tier === 'high-risk');
};
