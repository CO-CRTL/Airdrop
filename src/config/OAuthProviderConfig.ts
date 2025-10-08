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
  // Safe providers only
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
