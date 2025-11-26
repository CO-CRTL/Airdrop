/**
 * Smart OAuth Routing Service
 * Provides intelligent routing for OAuth provider setup
 * Guides users through optimal setup flow based on their needs
 */

export interface OAuthProvider {
  id: string;
  name: string;
  type: 'parent' | 'partner' | 'service';
  requiredFor?: string[]; // Features that require this provider
  recommendedFor?: string[]; // Features that benefit from this provider
  setupSteps: OAuthSetupStep[];
  dependencies?: string[]; // Other providers that should be set up first
  priority: number; // Lower = higher priority
}

export interface OAuthSetupStep {
  id: string;
  title: string;
  description: string;
  action: 'connect' | 'configure' | 'verify' | 'complete';
  url?: string;
  requires?: string[]; // Prerequisites
}

class SmartOAuthRoutingService {
  private static instance: SmartOAuthRoutingService;
  private providers: Map<string, OAuthProvider> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): SmartOAuthRoutingService {
    if (!SmartOAuthRoutingService.instance) {
      SmartOAuthRoutingService.instance = new SmartOAuthRoutingService();
    }
    return SmartOAuthRoutingService.instance;
  }

  private initializeProviders() {
    const providers: OAuthProvider[] = [
      {
        id: 'polymarket',
        name: 'Polymarket',
        type: 'parent',
        requiredFor: ['prediction_markets', 'eth_wallet', 'cip30'],
        recommendedFor: ['trading', 'voting'],
        priority: 1,
        setupSteps: [
          {
            id: 'connect',
            title: 'Connect Polymarket Account',
            description: 'Sign in with Polymarket to add ETH wallet and CIP-30 support',
            action: 'connect',
            url: 'https://polymarket.com/oauth',
          },
          {
            id: 'verify',
            title: 'Verify Wallet Connection',
            description: 'Confirm your ETH wallet is connected',
            action: 'verify',
          },
          {
            id: 'complete',
            title: 'Setup Complete',
            description: 'You can now use prediction markets and ETH features',
            action: 'complete',
          },
        ],
      },
      {
        id: 'google',
        name: 'Google',
        type: 'parent',
        requiredFor: ['drive', 'calendar', 'gmail'],
        recommendedFor: ['cloud_storage', 'email'],
        priority: 2,
        setupSteps: [
          {
            id: 'connect',
            title: 'Connect Google Account',
            description: 'Sign in with Google to access Drive, Calendar, and Gmail',
            action: 'connect',
            url: 'https://accounts.google.com/o/oauth2/v2/auth',
          },
          {
            id: 'configure',
            title: 'Configure Services',
            description: 'Select which Google services to enable',
            action: 'configure',
          },
          {
            id: 'complete',
            title: 'Setup Complete',
            description: 'Google services are now available',
            action: 'complete',
          },
        ],
      },
      {
        id: 'discord',
        name: 'Discord',
        type: 'service',
        requiredFor: ['community', 'messaging'],
        recommendedFor: ['notifications', 'social'],
        priority: 3,
        setupSteps: [
          {
            id: 'connect',
            title: 'Connect Discord',
            description: 'Link your Discord account for community features',
            action: 'connect',
            url: 'https://discord.com/api/oauth2/authorize',
          },
          {
            id: 'complete',
            title: 'Setup Complete',
            description: 'Discord is now connected',
            action: 'complete',
          },
        ],
      },
      {
        id: 'github',
        name: 'GitHub',
        type: 'service',
        requiredFor: ['developer'],
        recommendedFor: ['code', 'repositories'],
        priority: 4,
        setupSteps: [
          {
            id: 'connect',
            title: 'Connect GitHub',
            description: 'Link your GitHub account for developer features',
            action: 'connect',
            url: 'https://github.com/login/oauth/authorize',
          },
          {
            id: 'complete',
            title: 'Setup Complete',
            description: 'GitHub is now connected',
            action: 'complete',
          },
        ],
      },
    ];

    providers.forEach(provider => {
      this.providers.set(provider.id, provider);
    });
  }

  /**
   * Get optimal setup route for a user based on their goals
   */
  public getOptimalRoute(
    targetFeature: string,
    connectedProviders: string[] = []
  ): OAuthProvider[] {
    const requiredProviders: OAuthProvider[] = [];
    const visited = new Set<string>();

    const findProviders = (feature: string) => {
      for (const provider of this.providers.values()) {
        if (visited.has(provider.id)) continue;
        if (connectedProviders.includes(provider.id)) continue;

        if (
          provider.requiredFor?.includes(feature) ||
          provider.recommendedFor?.includes(feature)
        ) {
          visited.add(provider.id);
          requiredProviders.push(provider);

          // Check dependencies
          if (provider.dependencies) {
            provider.dependencies.forEach(dep => {
              if (!connectedProviders.includes(dep) && !visited.has(dep)) {
                const depProvider = this.providers.get(dep);
                if (depProvider) {
                  visited.add(dep);
                  requiredProviders.push(depProvider);
                }
              }
            });
          }
        }
      }
    };

    findProviders(targetFeature);

    // Sort by priority
    return requiredProviders.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Get next step for a provider setup
   */
  public getNextStep(
    providerId: string,
    completedSteps: string[] = []
  ): OAuthSetupStep | null {
    const provider = this.providers.get(providerId);
    if (!provider) return null;

    for (const step of provider.setupSteps) {
      if (!completedSteps.includes(step.id)) {
        // Check if prerequisites are met
        if (step.requires) {
          const allMet = step.requires.every(req => completedSteps.includes(req));
          if (!allMet) continue;
        }
        return step;
      }
    }

    return null;
  }

  /**
   * Get all providers
   */
  public getAllProviders(): OAuthProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get provider by ID
   */
  public getProvider(id: string): OAuthProvider | undefined {
    return this.providers.get(id);
  }
}

export default SmartOAuthRoutingService;




