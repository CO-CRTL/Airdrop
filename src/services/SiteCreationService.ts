/**
 * SiteCreationService - One-click site setup, AI profile websites, and Collab sites
 * COINDEX platform site management
 */

export interface UserSite {
  id: string;
  userId: string;
  name: string;
  url: string;
  type: 'user' | 'collab' | 'minting';
  isAIGenerated?: boolean;
  aiEnabled?: boolean; // Turn on in Wallet, Drive, or Developer
  metadata: {
    collabSiteUrl?: string;
    userSiteUrl?: string;
    mintingSiteUrl?: string;
  };
  cloudProvider?: string;
  cloudConfig?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface CollabSite extends UserSite {
  type: 'collab';
  collabId: string;
  members: string[]; // User IDs
  isTrusted: boolean; // Trusted Collab sites
}

export interface MintingSite extends UserSite {
  type: 'minting';
  mintTxHash?: string;
  mintedData?: any;
  displayData?: any; // Data to display on minting site
}

class SiteCreationService {
  private static instance: SiteCreationService;
  private sites: UserSite[] = [];

  private constructor() {}

  public static getInstance(): SiteCreationService {
    if (!SiteCreationService.instance) {
      SiteCreationService.instance = new SiteCreationService();
    }
    return SiteCreationService.instance;
  }

  /**
   * One-click site setup
   */
  public async createSite(params: {
    userId: string;
    name: string;
    type: 'user' | 'collab' | 'minting';
    cloudProvider?: string;
    template?: string;
  }): Promise<{ success: boolean; site?: UserSite; error?: string }> {
    try {
      const site: UserSite = {
        id: `site_${params.userId}_${Date.now()}`,
        userId: params.userId,
        name: params.name,
        url: this.generateSiteUrl(params.name),
        type: params.type,
        metadata: {},
        cloudProvider: params.cloudProvider,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Setup cloud provider if specified
      if (params.cloudProvider) {
        site.cloudConfig = await this.setupCloudProvider(params.cloudProvider, site);
      }

      this.sites.push(site);
      return { success: true, site };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to create site' };
    }
  }

  /**
   * Generate AI profile website
   */
  public async generateAIProfileWebsite(userId: string, enableAI: boolean = false): Promise<{ success: boolean; site?: UserSite; error?: string }> {
    try {
      // Check if AI is enabled in Wallet, Drive, or Developer settings
      if (!enableAI) {
        return { success: false, error: 'AI website generation must be enabled in Wallet, Drive, or Developer settings' };
      }

      const site: UserSite = {
        id: `ai_profile_${userId}_${Date.now()}`,
        userId,
        name: 'AI Profile Website',
        url: this.generateSiteUrl(`profile-${userId}`),
        type: 'user',
        isAIGenerated: true,
        aiEnabled: true,
        metadata: {
          userSiteUrl: this.generateSiteUrl(`profile-${userId}`),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Generate website content based on user progress
      // This would integrate with AI service to generate content
      // const aiContent = await this.generateAIContent(userId);
      // site.content = aiContent;

      this.sites.push(site);
      return { success: true, site };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to generate AI profile website' };
    }
  }

  /**
   * Create Collab site
   */
  public async createCollabSite(params: {
    userId: string;
    collabId: string;
    name: string;
    members: string[];
    isTrusted?: boolean;
  }): Promise<{ success: boolean; site?: CollabSite; error?: string }> {
    try {
      const site: CollabSite = {
        id: `collab_${params.collabId}_${Date.now()}`,
        userId: params.userId,
        name: params.name,
        url: this.generateSiteUrl(params.name),
        type: 'collab',
        collabId: params.collabId,
        members: params.members,
        isTrusted: params.isTrusted ?? false,
        metadata: {
          collabSiteUrl: this.generateSiteUrl(params.name),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.sites.push(site);
      return { success: true, site };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to create Collab site' };
    }
  }

  /**
   * Create minting site for displaying minted data
   */
  public async createMintingSite(params: {
    userId: string;
    name: string;
    mintTxHash: string;
    mintedData: any;
  }): Promise<{ success: boolean; site?: MintingSite; error?: string }> {
    try {
      const site: MintingSite = {
        id: `minting_${params.userId}_${Date.now()}`,
        userId: params.userId,
        name: params.name,
        url: this.generateSiteUrl(`minting-${params.mintTxHash}`),
        type: 'minting',
        mintTxHash: params.mintTxHash,
        mintedData: params.mintedData,
        displayData: params.mintedData, // Display the minted data
        metadata: {
          mintingSiteUrl: this.generateSiteUrl(`minting-${params.mintTxHash}`),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.sites.push(site);
      return { success: true, site };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to create minting site' };
    }
  }

  /**
   * Get user's sites
   */
  public getUserSites(userId: string): UserSite[] {
    return this.sites.filter(s => s.userId === userId);
  }

  /**
   * Get user's Collab sites (trusted)
   */
  public getUserCollabSites(userId: string, trustedOnly: boolean = true): CollabSite[] {
    return this.sites.filter(s => 
      s.type === 'collab' && 
      (s as CollabSite).members.includes(userId) &&
      (!trustedOnly || (s as CollabSite).isTrusted)
    ) as CollabSite[];
  }

  /**
   * Get minting sites
   */
  public getMintingSites(userId?: string): MintingSite[] {
    let filtered = this.sites.filter(s => s.type === 'minting') as MintingSite[];
    if (userId) {
      filtered = filtered.filter(s => s.userId === userId);
    }
    return filtered;
  }

  private generateSiteUrl(name: string): string {
    // Generate URL from name
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return `https://${slug}.cohw.app`;
  }

  private async setupCloudProvider(provider: string, site: UserSite): Promise<any> {
    // Setup cloud provider configuration
    // This would integrate with various cloud providers (Vercel, Netlify, etc.)
    return {
      provider,
      deployed: false,
      deploymentUrl: null,
    };
  }
}

export default SiteCreationService;







