export type CommunityCategory = 'education' | 'cloud' | 'academic' | 'professional' | 'gaming' | 'social' | 'other';

export interface CommunityOAuthProvider {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  icon?: string;
  color?: string;
  category: CommunityCategory;
  oauthUrl?: string;
  redirectUri?: string;
  scopes?: string[];
  hasOAuth: boolean;
  registeredBy: string;
  registeredAt: Date;
  usageCount: number;
  connectedUsers: number;
}

class CommunityOAuthRegistryService {
  private static instance: CommunityOAuthRegistryService;
  private providers: Map<string, CommunityOAuthProvider> = new Map();

  private constructor() {}

  static getInstance(): CommunityOAuthRegistryService {
    if (!CommunityOAuthRegistryService.instance) {
      CommunityOAuthRegistryService.instance = new CommunityOAuthRegistryService();
    }
    return CommunityOAuthRegistryService.instance;
  }

  async registerProvider(userId: string, data: Omit<CommunityOAuthProvider, 'id' | 'registeredBy' | 'registeredAt' | 'usageCount' | 'connectedUsers'>): Promise<CommunityOAuthProvider> {
    const id = `prov_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const record: CommunityOAuthProvider = {
      ...data,
      id,
      registeredBy: userId,
      registeredAt: new Date(),
      usageCount: 0,
      connectedUsers: 0,
    };
    this.providers.set(id, record);
    return record;
  }

  async listProviders(category?: CommunityCategory): Promise<CommunityOAuthProvider[]> {
    const all = Array.from(this.providers.values());
    return category ? all.filter(p => p.category === category) : all;
  }

  async bumpUsage(providerId: string): Promise<void> {
    const p = this.providers.get(providerId);
    if (p) {
      p.usageCount += 1;
      this.providers.set(providerId, p);
    }
  }
}

export default CommunityOAuthRegistryService;


