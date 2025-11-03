export interface DevelopmentPlatform {
  id: string;
  name: string;
  logo: string;
  baseUrl: string;
  apiKey?: string;
  enabled: boolean;
  categories: string[];
  features: string[];
}

export interface UnifiedService {
  id: string;
  platform: string;
  platformId: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  pricingModel: 'one_time' | 'subscription' | 'usage_based' | 'freemium';
  category: string;
  subcategory?: string;
  images: string[];
  features: string[];
  tags: string[];
  provider: {
    id: string;
    name: string;
    avatar: string;
    rating: number;
    reviews: number;
    verified: boolean;
    location?: string;
    website?: string;
  };
  technical: {
    language?: string;
    framework?: string;
    database?: string;
    deployment?: string;
    api?: boolean;
    documentation?: string;
    repository?: string;
    license?: string;
  };
  availability: {
    available: boolean;
    quantity?: number;
    deliveryTime?: string;
    supportLevel?: 'basic' | 'premium' | 'enterprise';
  };
  metadata: {
    source: string;
    lastUpdated: string;
    popularity: number;
    trending: boolean;
    featured: boolean;
    downloads?: number;
    stars?: number;
    forks?: number;
  };
}

export interface ServiceSearchFilters {
  query?: string;
  category?: string;
  subcategory?: string;
  platform?: string;
  pricingModel?: string;
  language?: string;
  framework?: string;
  priceMin?: number;
  priceMax?: number;
  free?: boolean;
  sortBy?: 'price' | 'popularity' | 'rating' | 'recent';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface ServiceSearchResult {
  services: UnifiedService[];
  total: number;
  platforms: string[];
  filters: ServiceSearchFilters;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

class DevelopmentPlatformService {
  private static instance: DevelopmentPlatformService;
  private platforms: Map<string, DevelopmentPlatform> = new Map();
  private apiKeys: Map<string, string> = new Map();

  private constructor() {
    this.initializePlatforms();
  }

  public static getInstance(): DevelopmentPlatformService {
    if (!DevelopmentPlatformService.instance) {
      DevelopmentPlatformService.instance = new DevelopmentPlatformService();
    }
    return DevelopmentPlatformService.instance;
  }

  private initializePlatforms() {
    // GitHub
    this.platforms.set('github', {
      id: 'github',
      name: 'GitHub',
      logo: 'https://via.placeholder.com/100x50/181717/FFFFFF?text=GitHub',
      baseUrl: 'https://api.github.com',
      enabled: true,
      categories: ['repositories', 'packages', 'actions', 'marketplace'],
      features: ['code_repository', 'ci_cd', 'project_management', 'code_review', 'packages']
    });

    // GitLab
    this.platforms.set('gitlab', {
      id: 'gitlab',
      name: 'GitLab',
      logo: 'https://via.placeholder.com/100x50/FC6D26/FFFFFF?text=GitLab',
      baseUrl: 'https://gitlab.com/api/v4',
      enabled: true,
      categories: ['repositories', 'ci_cd', 'packages', 'monitoring'],
      features: ['code_repository', 'ci_cd', 'devops', 'monitoring', 'security']
    });

    // Bitbucket
    this.platforms.set('bitbucket', {
      id: 'bitbucket',
      name: 'Bitbucket',
      logo: 'https://via.placeholder.com/100x50/0052CC/FFFFFF?text=Bitbucket',
      baseUrl: 'https://api.bitbucket.org/2.0',
      enabled: true,
      categories: ['repositories', 'pipelines', 'packages'],
      features: ['code_repository', 'ci_cd', 'jira_integration']
    });

    // NPM
    this.platforms.set('npm', {
      id: 'npm',
      name: 'NPM',
      logo: 'https://via.placeholder.com/100x50/CB3837/FFFFFF?text=NPM',
      baseUrl: 'https://registry.npmjs.org',
      enabled: true,
      categories: ['packages', 'libraries'],
      features: ['package_management', 'version_control', 'publishing']
    });

    // PyPI
    this.platforms.set('pypi', {
      id: 'pypi',
      name: 'PyPI',
      logo: 'https://via.placeholder.com/100x50/3776AB/FFFFFF?text=PyPI',
      baseUrl: 'https://pypi.org/pypi',
      enabled: true,
      categories: ['packages', 'libraries'],
      features: ['package_management', 'version_control', 'publishing']
    });

    // Docker Hub
    this.platforms.set('dockerhub', {
      id: 'dockerhub',
      name: 'Docker Hub',
      logo: 'https://via.placeholder.com/100x50/2496ED/FFFFFF?text=Docker',
      baseUrl: 'https://hub.docker.com/v2',
      enabled: true,
      categories: ['containers', 'images'],
      features: ['container_registry', 'image_management', 'deployment']
    });

    // AWS Marketplace
    this.platforms.set('aws_marketplace', {
      id: 'aws_marketplace',
      name: 'AWS Marketplace',
      logo: 'https://via.placeholder.com/100x50/FF9900/FFFFFF?text=AWS',
      baseUrl: 'https://aws.amazon.com/marketplace',
      enabled: true,
      categories: ['saas', 'infrastructure', 'data', 'ai_ml'],
      features: ['cloud_services', 'infrastructure', 'scalability']
    });

    // Azure Marketplace
    this.platforms.set('azure_marketplace', {
      id: 'azure_marketplace',
      name: 'Azure Marketplace',
      logo: 'https://via.placeholder.com/100x50/0078D4/FFFFFF?text=Azure',
      baseUrl: 'https://azuremarketplace.microsoft.com',
      enabled: true,
      categories: ['saas', 'infrastructure', 'data', 'ai_ml'],
      features: ['cloud_services', 'infrastructure', 'enterprise']
    });

    // Google Cloud Marketplace
    this.platforms.set('gcp_marketplace', {
      id: 'gcp_marketplace',
      name: 'Google Cloud Marketplace',
      logo: 'https://via.placeholder.com/100x50/4285F4/FFFFFF?text=GCP',
      baseUrl: 'https://console.cloud.google.com/marketplace',
      enabled: true,
      categories: ['saas', 'infrastructure', 'data', 'ai_ml'],
      features: ['cloud_services', 'ai_ml', 'data_analytics']
    });
  }

  /**
   * Set API key for a specific platform
   */
  public setApiKey(platformId: string, apiKey: string): void {
    this.apiKeys.set(platformId, apiKey);
  }

  /**
   * Get all available platforms
   */
  public getPlatforms(): DevelopmentPlatform[] {
    return Array.from(this.platforms.values());
  }

  /**
   * Get enabled platforms
   */
  public getEnabledPlatforms(): DevelopmentPlatform[] {
    return Array.from(this.platforms.values()).filter(p => p.enabled);
  }

  /**
   * Enable/disable a platform
   */
  public setPlatformEnabled(platformId: string, enabled: boolean): void {
    const platform = this.platforms.get(platformId);
    if (platform) {
      platform.enabled = enabled;
    }
  }

  /**
   * Search services across all enabled platforms
   */
  public async searchServices(filters: ServiceSearchFilters): Promise<ServiceSearchResult> {
    const enabledPlatforms = this.getEnabledPlatforms();
    const allServices: UnifiedService[] = [];
    const platformResults: string[] = [];

    // Search each platform in parallel
    const searchPromises = enabledPlatforms.map(async (platform) => {
      try {
        const services = await this.searchPlatformServices(platform.id, filters);
        allServices.push(...services);
        platformResults.push(platform.id);
      } catch (error) {
        console.error(`Error searching ${platform.name}:`, error);
      }
    });

    await Promise.all(searchPromises);

    // Sort and paginate results
    const sortedServices = this.sortServices(allServices, filters.sortBy, filters.sortOrder);
    const paginatedServices = this.paginateServices(sortedServices, filters.limit || 20, filters.offset || 0);

    return {
      services: paginatedServices,
      total: allServices.length,
      platforms: platformResults,
      filters,
      pagination: {
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        limit: filters.limit || 20,
        totalPages: Math.ceil(allServices.length / (filters.limit || 20)),
        hasNext: (filters.offset || 0) + (filters.limit || 20) < allServices.length,
        hasPrev: (filters.offset || 0) > 0
      }
    };
  }

  /**
   * Search services from a specific platform
   */
  private async searchPlatformServices(platformId: string, filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    const platform = this.platforms.get(platformId);
    if (!platform || !platform.enabled) {
      return [];
    }

    switch (platformId) {
      case 'github':
        return this.searchGitHub(filters);
      case 'gitlab':
        return this.searchGitLab(filters);
      case 'bitbucket':
        return this.searchBitbucket(filters);
      case 'npm':
        return this.searchNPM(filters);
      case 'pypi':
        return this.searchPyPI(filters);
      case 'dockerhub':
        return this.searchDockerHub(filters);
      case 'aws_marketplace':
        return this.searchAWSMarketplace(filters);
      case 'azure_marketplace':
        return this.searchAzureMarketplace(filters);
      case 'gcp_marketplace':
        return this.searchGCPMarketplace(filters);
      default:
        return [];
    }
  }

  /**
   * GitHub API integration
   */
  private async searchGitHub(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    try {
      const apiKey = this.apiKeys.get('github');
      if (!apiKey) {
        console.warn('GitHub API key not set');
        return [];
      }

      const headers: HeadersInit = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'COHW-App'
      };

      if (apiKey) {
        headers['Authorization'] = `token ${apiKey}`;
      }

      const params = new URLSearchParams({
        q: filters.query || 'language:javascript',
        sort: filters.sortBy === 'popularity' ? 'stars' : 'updated',
        order: filters.sortOrder || 'desc',
        per_page: (filters.limit || 20).toString(),
        page: Math.floor((filters.offset || 0) / (filters.limit || 20) + 1).toString()
      });

      const response = await fetch(`${this.platforms.get('github')?.baseUrl}/search/repositories?${params}`, { headers });
      const data = await response.json();

      return this.transformGitHubData(data.items || []);
    } catch (error) {
      console.error('GitHub API error:', error);
      return [];
    }
  }

  /**
   * GitLab API integration
   */
  private async searchGitLab(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    try {
      const apiKey = this.apiKeys.get('gitlab');
      if (!apiKey) {
        console.warn('GitLab API key not set');
        return [];
      }

      // GitLab API implementation would go here
      return [];
    } catch (error) {
      console.error('GitLab API error:', error);
      return [];
    }
  }

  /**
   * NPM API integration
   */
  private async searchNPM(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    try {
      const query = filters.query || 'react';
      const response = await fetch(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=${filters.limit || 20}`);
      const data = await response.json();

      return this.transformNPMData(data.objects || []);
    } catch (error) {
      console.error('NPM API error:', error);
      return [];
    }
  }

  /**
   * Transform GitHub data to unified format
   */
  private transformGitHubData(repositories: any[]): UnifiedService[] {
    return repositories.map(repo => ({
      id: `gh_${repo.id}`,
      platform: 'github',
      platformId: repo.id.toString(),
      title: repo.name,
      description: repo.description || '',
      price: 0, // GitHub repositories are typically free
      currency: 'USD',
      pricingModel: 'freemium',
      category: 'repositories',
      subcategory: repo.language?.toLowerCase(),
      images: [repo.owner?.avatar_url || ''],
      features: [
        'code_repository',
        'version_control',
        'issues',
        'pull_requests',
        'wiki',
        'pages'
      ],
      tags: [
        repo.language?.toLowerCase(),
        ...(repo.topics || [])
      ].filter(Boolean),
      provider: {
        id: repo.owner?.id?.toString() || '',
        name: repo.owner?.login || 'Unknown',
        avatar: repo.owner?.avatar_url || '',
        rating: 4.5,
        reviews: repo.stargazers_count || 0,
        verified: repo.owner?.type === 'Organization',
        location: repo.owner?.location,
        website: repo.owner?.blog
      },
      technical: {
        language: repo.language,
        framework: this.detectFramework(repo.name, repo.description),
        database: this.detectDatabase(repo.description),
        deployment: this.detectDeployment(repo.description),
        api: this.hasAPI(repo.description),
        documentation: repo.has_wiki ? `${repo.html_url}/wiki` : undefined,
        repository: repo.html_url,
        license: repo.license?.name
      },
      availability: {
        available: !repo.archived,
        quantity: 1,
        deliveryTime: 'immediate',
        supportLevel: 'basic'
      },
      metadata: {
        source: 'github',
        lastUpdated: repo.updated_at,
        popularity: repo.stargazers_count || 0,
        trending: false,
        featured: repo.stargazers_count > 1000,
        downloads: 0,
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0
      }
    }));
  }

  /**
   * Transform NPM data to unified format
   */
  private transformNPMData(packages: any[]): UnifiedService[] {
    return packages.map(pkg => ({
      id: `npm_${pkg.package.name}`,
      platform: 'npm',
      platformId: pkg.package.name,
      title: pkg.package.name,
      description: pkg.package.description || '',
      price: 0, // NPM packages are typically free
      currency: 'USD',
      pricingModel: 'freemium',
      category: 'packages',
      subcategory: pkg.package.keywords?.[0]?.toLowerCase(),
      images: [],
      features: [
        'package_management',
        'version_control',
        'publishing',
        'dependencies'
      ],
      tags: pkg.package.keywords || [],
      provider: {
        id: pkg.package.publisher?.username || 'unknown',
        name: pkg.package.publisher?.username || 'Unknown',
        avatar: pkg.package.publisher?.avatar || '',
        rating: 4.0,
        reviews: pkg.score?.final || 0,
        verified: false
      },
      technical: {
        language: 'javascript',
        framework: this.detectFramework(pkg.package.name, pkg.package.description),
        api: this.hasAPI(pkg.package.description),
        documentation: pkg.package.homepage,
        repository: pkg.package.repository?.url,
        license: pkg.package.license
      },
      availability: {
        available: true,
        quantity: 1,
        deliveryTime: 'immediate',
        supportLevel: 'basic'
      },
      metadata: {
        source: 'npm',
        lastUpdated: pkg.package.date,
        popularity: pkg.score?.final || 0,
        trending: false,
        featured: pkg.score?.final > 0.8,
        downloads: pkg.package.downloads?.lastMonth || 0,
        stars: 0,
        forks: 0
      }
    }));
  }

  // Helper methods
  private detectFramework(name: string, description: string): string | undefined {
    const text = `${name} ${description}`.toLowerCase();
    // Modern frameworks
    if (text.includes('next.js') || text.includes('nextjs')) return 'Next.js';
    if (text.includes('nuxt') || text.includes('nuxtjs')) return 'Nuxt';
    if (text.includes('svelte')) return 'Svelte';
    if (text.includes('solidjs') || text.includes('solid-js')) return 'SolidJS';
    if (text.includes('alpinejs') || text.includes('alpine.js')) return 'AlpineJS';
    if (text.includes('lit') || text.includes('lit-element')) return 'Lit';
    if (text.includes('astro')) return 'Astro';
    if (text.includes('preact')) return 'Preact';
    // Classic frameworks
    if (text.includes('react')) return 'React';
    if (text.includes('vue')) return 'Vue';
    if (text.includes('angular')) return 'Angular';
    if (text.includes('express')) return 'Express';
    // Build tools
    if (text.includes('grunt')) return 'Grunt';
    return undefined;
  }

  /**
   * Detect programming language from package/project
   */
  detectLanguage(name: string, description: string, packageJson?: any): string | undefined {
    const text = `${name} ${description}`.toLowerCase();
    
    // Check package.json for language indicators
    if (packageJson) {
      if (packageJson.language) return packageJson.language;
      if (packageJson.engines?.node) return 'JavaScript/Node.js';
      if (packageJson.engines?.python) return 'Python';
    }
    
    // Language-specific patterns
    if (text.includes('python') || name.endsWith('.py')) return 'Python';
    if (text.includes('go ') || text.includes('golang') || name.endsWith('.go')) return 'Go';
    if (text.includes('rust') || name.endsWith('.rs')) return 'Rust';
    if (text.includes('php') || name.endsWith('.php')) return 'PHP';
    if (text.includes('ruby') || name.endsWith('.rb')) return 'Ruby';
    if (text.includes('swift') || name.endsWith('.swift')) return 'Swift';
    if (text.includes('html')) return 'HTML';
    if (text.includes('javascript') || text.includes('typescript') || name.endsWith('.js') || name.endsWith('.ts')) {
      return text.includes('typescript') ? 'TypeScript' : 'JavaScript';
    }
    
    return undefined;
  }

  private detectDatabase(description: string): string | undefined {
    const text = description.toLowerCase();
    if (text.includes('mongodb')) return 'MongoDB';
    if (text.includes('postgresql') || text.includes('postgres')) return 'PostgreSQL';
    if (text.includes('mysql')) return 'MySQL';
    if (text.includes('redis')) return 'Redis';
    if (text.includes('sqlite')) return 'SQLite';
    return undefined;
  }

  private detectDeployment(description: string): string | undefined {
    const text = description.toLowerCase();
    if (text.includes('docker')) return 'Docker';
    if (text.includes('kubernetes') || text.includes('k8s')) return 'Kubernetes';
    if (text.includes('aws')) return 'AWS';
    if (text.includes('azure')) return 'Azure';
    if (text.includes('gcp') || text.includes('google cloud')) return 'Google Cloud';
    return undefined;
  }

  private hasAPI(description: string): boolean {
    const text = description.toLowerCase();
    return text.includes('api') || text.includes('rest') || text.includes('graphql');
  }

  /**
   * Sort services based on criteria
   */
  private sortServices(services: UnifiedService[], sortBy?: string, sortOrder?: string): UnifiedService[] {
    return services.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'popularity':
          comparison = b.metadata.popularity - a.metadata.popularity;
          break;
        case 'rating':
          comparison = b.provider.rating - a.provider.rating;
          break;
        case 'recent':
          comparison = new Date(b.metadata.lastUpdated).getTime() - new Date(a.metadata.lastUpdated).getTime();
          break;
        default:
          comparison = b.metadata.popularity - a.metadata.popularity;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }

  /**
   * Paginate services
   */
  private paginateServices(services: UnifiedService[], limit: number, offset: number): UnifiedService[] {
    return services.slice(offset, offset + limit);
  }

  // No mock data - real API integration only

  // Placeholder methods for other platforms
  private async searchBitbucket(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }

  private async searchPyPI(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }

  private async searchDockerHub(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }

  private async searchAWSMarketplace(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }

  private async searchAzureMarketplace(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }

  private async searchGCPMarketplace(filters: ServiceSearchFilters): Promise<UnifiedService[]> {
    return [];
  }
}

export default DevelopmentPlatformService;
