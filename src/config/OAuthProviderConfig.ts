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
  // 🎮 CORE GAMING PLATFORMS - Discord-Focused
  {
    id: 'discord',
    name: 'Discord',
    displayName: 'Discord',
    tier: 'safe',
    icon: 'logo-discord',
    color: '#5865F2',
    description: 'Primary gaming platform for Xbox/PlayStation integration',
    recommended: true,
  },
  {
    id: 'google',
    name: 'Google',
    displayName: 'Google',
    tier: 'safe',
    icon: 'logo-google',
    color: '#4285F4',
    description: 'Google Drive integration for file sharing',
    recommended: true,
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    displayName: 'Microsoft',
    tier: 'safe',
    icon: 'logo-microsoft',
    color: '#0078D4',
    description: 'Outlook email, OneDrive, Azure cloud services, and Xbox Live connectivity',
    recommended: true,
  },
  {
    id: 'twitch',
    name: 'Twitch',
    displayName: 'Twitch',
    tier: 'safe',
    icon: 'logo-twitch',
    color: '#9146FF',
    description: 'Twitch streaming and gaming community integration',
    recommended: true,
  },
  {
    id: 'youtube',
    name: 'YouTube Gaming',
    displayName: 'YouTube Gaming',
    tier: 'safe',
    icon: 'logo-youtube',
    color: '#FF0000',
    description: 'YouTube Gaming content creation and viewing rewards',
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
    recommended: false,
  },
  {
    id: 'github',
    name: 'GitHub',
    displayName: 'GitHub',
    tier: 'safe',
    icon: 'logo-github',
    color: '#333333',
    description: 'GitHub OAuth 2.0 for repository access and development tools',
    recommended: true,
  },
  {
    id: 'itch',
    name: 'itch.io',
    displayName: 'itch.io',
    tier: 'safe',
    icon: 'game-controller',
    color: '#FA5C5C',
    description: 'itch.io OAuth 2.0 for indie games and game development community',
    recommended: true,
  },
  {
    id: 'gitlab',
    name: 'GitLab',
    displayName: 'GitLab',
    tier: 'safe',
    icon: 'git-branch',
    color: '#FC6D26',
    description: 'GitLab OAuth 2.0 for repository access and CI/CD integration',
    recommended: true,
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    displayName: 'Vimeo',
    tier: 'safe',
    icon: 'play-circle',
    color: '#1AB7EA',
    description: 'Vimeo OAuth 2.0 for video content creation and management',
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
