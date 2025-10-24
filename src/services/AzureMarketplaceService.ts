/**
 * Azure Marketplace Service
 * Integrates Azure Marketplace with existing marketplace system
 */

export interface AzureMarketplaceItem {
  id: string;
  name: string;
  publisher: string;
  description: string;
  category: string;
  subcategory: string;
  pricing: {
    model: 'free' | 'pay-as-you-go' | 'subscription' | 'one-time';
    cost: string;
    currency: string;
    billingPeriod?: 'monthly' | 'yearly' | 'hourly';
  };
  rating: number;
  reviews: number;
  features: string[];
  supportedRegions: string[];
  documentation: string;
  apiEndpoint?: string;
  icon: string;
  screenshots: string[];
  requirements: string[];
  deploymentTime: string;
  supportLevel: 'community' | 'standard' | 'premium';
  compliance: string[];
  tags: string[];
}

export interface AzureMarketplaceCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  subcategories: string[];
  itemCount: number;
}

export interface AzureMarketplaceSearchFilters {
  category?: string;
  subcategory?: string;
  pricing?: string[];
  rating?: number;
  publisher?: string;
  region?: string;
  compliance?: string[];
  supportLevel?: string[];
  tags?: string[];
}

export interface AzureMarketplaceSearchResult {
  items: AzureMarketplaceItem[];
  totalCount: number;
  facets: {
    categories: Array<{ name: string; count: number }>;
    publishers: Array<{ name: string; count: number }>;
    pricing: Array<{ model: string; count: number }>;
    regions: Array<{ name: string; count: number }>;
  };
}

class AzureMarketplaceService {
  private static instance: AzureMarketplaceService;
  private items: Map<string, AzureMarketplaceItem> = new Map();
  private categories: Map<string, AzureMarketplaceCategory> = new Map();
  private accessToken: string | null = null;

  public static getInstance(): AzureMarketplaceService {
    if (!AzureMarketplaceService.instance) {
      AzureMarketplaceService.instance = new AzureMarketplaceService();
    }
    return AzureMarketplaceService.instance;
  }

  constructor() {
    this.initializeCategories();
    this.initializeItems();
  }

  /**
   * Initialize Azure Marketplace categories
   */
  private initializeCategories(): void {
    const categoryConfigs = [
      {
        id: 'productivity',
        name: 'Productivity',
        description: 'Office productivity and collaboration tools',
        icon: '📊',
        subcategories: ['Office Suites', 'Project Management', 'Communication', 'Document Management'],
        itemCount: 0
      },
      {
        id: 'analytics',
        name: 'Analytics & Business Intelligence',
        description: 'Data analytics and business intelligence solutions',
        icon: '📈',
        subcategories: ['Data Visualization', 'Reporting', 'Machine Learning', 'Data Warehousing'],
        itemCount: 0
      },
      {
        id: 'security',
        name: 'Security',
        description: 'Security and compliance solutions',
        icon: '🔒',
        subcategories: ['Identity Management', 'Threat Protection', 'Compliance', 'Encryption'],
        itemCount: 0
      },
      {
        id: 'development',
        name: 'Development Tools',
        description: 'Software development and DevOps tools',
        icon: '🛠️',
        subcategories: ['IDEs', 'Version Control', 'CI/CD', 'Testing'],
        itemCount: 0
      },
      {
        id: 'infrastructure',
        name: 'Infrastructure',
        description: 'Infrastructure and networking solutions',
        icon: '🏗️',
        subcategories: ['Networking', 'Storage', 'Monitoring', 'Backup'],
        itemCount: 0
      },
      {
        id: 'ai-ml',
        name: 'AI & Machine Learning',
        description: 'Artificial intelligence and machine learning services',
        icon: '🤖',
        subcategories: ['Computer Vision', 'Natural Language Processing', 'Predictive Analytics', 'ML Platforms'],
        itemCount: 0
      }
    ];

    categoryConfigs.forEach(category => {
      this.categories.set(category.id, category);
    });
  }

  /**
   * Initialize Azure Marketplace items
   */
  private initializeItems(): void {
    const itemConfigs = [
      // Microsoft Products
      {
        id: 'office365',
        name: 'Microsoft 365',
        publisher: 'Microsoft',
        description: 'Complete productivity suite with Office apps, Teams, and cloud services',
        category: 'productivity',
        subcategory: 'Office Suites',
        pricing: {
          model: 'subscription',
          cost: '6.00',
          currency: 'USD',
          billingPeriod: 'monthly'
        },
        rating: 4.5,
        reviews: 12500,
        features: ['Word, Excel, PowerPoint', 'Teams', 'OneDrive', 'SharePoint', 'Outlook'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.microsoft.com/microsoft-365/',
        apiEndpoint: 'https://graph.microsoft.com',
        icon: 'https://via.placeholder.com/64x64/0078D4/FFFFFF?text=O365',
        screenshots: [],
        requirements: ['Azure AD', 'Internet connection'],
        deploymentTime: '5 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR', 'HIPAA'],
        tags: ['office', 'productivity', 'collaboration', 'microsoft']
      },
      {
        id: 'power_bi',
        name: 'Power BI',
        publisher: 'Microsoft',
        description: 'Business intelligence and data visualization platform',
        category: 'analytics',
        subcategory: 'Data Visualization',
        pricing: {
          model: 'subscription',
          cost: '10.00',
          currency: 'USD',
          billingPeriod: 'monthly'
        },
        rating: 4.3,
        reviews: 8500,
        features: ['Interactive dashboards', 'Real-time analytics', 'AI insights', 'Mobile apps'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.microsoft.com/power-bi/',
        apiEndpoint: 'https://api.powerbi.com',
        icon: 'https://via.placeholder.com/64x64/F2C811/FFFFFF?text=BI',
        screenshots: [],
        requirements: ['Azure subscription'],
        deploymentTime: '10 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR'],
        tags: ['analytics', 'visualization', 'business-intelligence', 'microsoft']
      },
      {
        id: 'dynamics365',
        name: 'Dynamics 365',
        publisher: 'Microsoft',
        description: 'Cloud-based business applications for CRM and ERP',
        category: 'productivity',
        subcategory: 'Project Management',
        pricing: {
          model: 'subscription',
          cost: '40.00',
          currency: 'USD',
          billingPeriod: 'monthly'
        },
        rating: 4.2,
        reviews: 3200,
        features: ['Sales automation', 'Customer service', 'Field service', 'Marketing automation'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.microsoft.com/dynamics365/',
        apiEndpoint: 'https://api.dynamics.com',
        icon: 'https://via.placeholder.com/64x64/0078D4/FFFFFF?text=D365',
        screenshots: [],
        requirements: ['Azure AD', 'Power Platform'],
        deploymentTime: '30 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR', 'HIPAA'],
        tags: ['crm', 'erp', 'business-applications', 'microsoft']
      },

      // Third-party Products
      {
        id: 'github_enterprise',
        name: 'GitHub Enterprise',
        publisher: 'GitHub',
        description: 'Enterprise-grade source code management and collaboration platform',
        category: 'development',
        subcategory: 'Version Control',
        pricing: {
          model: 'subscription',
          cost: '21.00',
          currency: 'USD',
          billingPeriod: 'monthly'
        },
        rating: 4.7,
        reviews: 15000,
        features: ['Private repositories', 'Advanced security', 'Team management', 'CI/CD integration'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.github.com/enterprise',
        apiEndpoint: 'https://api.github.com',
        icon: 'https://via.placeholder.com/64x64/181717/FFFFFF?text=GH',
        screenshots: [],
        requirements: ['Azure subscription', 'Domain verification'],
        deploymentTime: '15 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR'],
        tags: ['git', 'version-control', 'collaboration', 'devops']
      },
      {
        id: 'slack',
        name: 'Slack',
        publisher: 'Slack Technologies',
        description: 'Team communication and collaboration platform',
        category: 'productivity',
        subcategory: 'Communication',
        pricing: {
          model: 'subscription',
          cost: '6.67',
          currency: 'USD',
          billingPeriod: 'monthly'
        },
        rating: 4.4,
        reviews: 12000,
        features: ['Channels', 'Direct messages', 'File sharing', 'Integrations', 'Video calls'],
        supportedRegions: ['Global'],
        documentation: 'https://api.slack.com/',
        apiEndpoint: 'https://slack.com/api',
        icon: 'https://via.placeholder.com/64x64/4A154B/FFFFFF?text=SL',
        screenshots: [],
        requirements: ['Azure AD integration'],
        deploymentTime: '5 minutes',
        supportLevel: 'standard',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR'],
        tags: ['communication', 'collaboration', 'team-chat', 'productivity']
      },
      {
        id: 'databricks',
        name: 'Databricks',
        publisher: 'Databricks',
        description: 'Unified analytics platform for big data and machine learning',
        category: 'ai-ml',
        subcategory: 'ML Platforms',
        pricing: {
          model: 'pay-as-you-go',
          cost: '0.15',
          currency: 'USD',
          billingPeriod: 'hourly'
        },
        rating: 4.6,
        reviews: 2800,
        features: ['Apache Spark', 'MLflow', 'Delta Lake', 'Notebooks', 'AutoML'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.databricks.com/',
        apiEndpoint: 'https://api.databricks.com',
        icon: 'https://via.placeholder.com/64x64/FF3621/FFFFFF?text=DB',
        screenshots: [],
        requirements: ['Azure subscription', 'Storage account'],
        deploymentTime: '20 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR'],
        tags: ['big-data', 'machine-learning', 'analytics', 'apache-spark']
      },
      {
        id: 'snowflake',
        name: 'Snowflake',
        publisher: 'Snowflake Inc.',
        description: 'Cloud data platform for data warehousing and analytics',
        category: 'analytics',
        subcategory: 'Data Warehousing',
        pricing: {
          model: 'pay-as-you-go',
          cost: '2.00',
          currency: 'USD',
          billingPeriod: 'hourly'
        },
        rating: 4.5,
        reviews: 4200,
        features: ['Data warehousing', 'Data sharing', 'Multi-cloud', 'Elastic scaling'],
        supportedRegions: ['Global'],
        documentation: 'https://docs.snowflake.com/',
        apiEndpoint: 'https://api.snowflake.com',
        icon: 'https://via.placeholder.com/64x64/29B5E8/FFFFFF?text=SF',
        screenshots: [],
        requirements: ['Azure subscription', 'Network configuration'],
        deploymentTime: '30 minutes',
        supportLevel: 'premium',
        compliance: ['SOC 2', 'ISO 27001', 'GDPR', 'HIPAA'],
        tags: ['data-warehouse', 'analytics', 'cloud-data', 'scalable']
      }
    ];

    itemConfigs.forEach(item => {
      this.items.set(item.id, item);
      // Update category item count
      const category = this.categories.get(item.category);
      if (category) {
        category.itemCount++;
        this.categories.set(item.category, category);
      }
    });
  }

  /**
   * Set access token for Azure API calls
   */
  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Get all marketplace items
   */
  public getItems(): AzureMarketplaceItem[] {
    return Array.from(this.items.values());
  }

  /**
   * Get items by category
   */
  public getItemsByCategory(category: string): AzureMarketplaceItem[] {
    return Array.from(this.items.values()).filter(item => item.category === category);
  }

  /**
   * Get all categories
   */
  public getCategories(): AzureMarketplaceCategory[] {
    return Array.from(this.categories.values());
  }

  /**
   * Search marketplace items
   */
  public searchItems(
    query: string,
    filters?: AzureMarketplaceSearchFilters,
    limit: number = 25,
    offset: number = 0
  ): AzureMarketplaceSearchResult {
    let items = Array.from(this.items.values());

    // Apply text search
    if (query) {
      const searchTerms = query.toLowerCase().split(' ');
      items = items.filter(item => 
        searchTerms.every(term => 
          item.name.toLowerCase().includes(term) ||
          item.description.toLowerCase().includes(term) ||
          item.publisher.toLowerCase().includes(term) ||
          item.tags.some(tag => tag.toLowerCase().includes(term))
        )
      );
    }

    // Apply filters
    if (filters) {
      if (filters.category) {
        items = items.filter(item => item.category === filters.category);
      }
      if (filters.subcategory) {
        items = items.filter(item => item.subcategory === filters.subcategory);
      }
      if (filters.pricing && filters.pricing.length > 0) {
        items = items.filter(item => filters.pricing!.includes(item.pricing.model));
      }
      if (filters.rating) {
        items = items.filter(item => item.rating >= filters.rating!);
      }
      if (filters.publisher) {
        items = items.filter(item => item.publisher === filters.publisher);
      }
      if (filters.region) {
        items = items.filter(item => item.supportedRegions.includes(filters.region!));
      }
      if (filters.compliance && filters.compliance.length > 0) {
        items = items.filter(item => 
          filters.compliance!.some(comp => item.compliance.includes(comp))
        );
      }
      if (filters.supportLevel && filters.supportLevel.length > 0) {
        items = items.filter(item => filters.supportLevel!.includes(item.supportLevel));
      }
      if (filters.tags && filters.tags.length > 0) {
        items = items.filter(item => 
          filters.tags!.some(tag => item.tags.includes(tag))
        );
      }
    }

    // Calculate facets
    const facets = {
      categories: this.calculateFacet(items, 'category'),
      publishers: this.calculateFacet(items, 'publisher'),
      pricing: this.calculateFacet(items, 'pricing.model'),
      regions: this.calculateFacet(items, 'supportedRegions', true)
    };

    // Apply pagination
    const paginatedItems = items.slice(offset, offset + limit);

    return {
      items: paginatedItems,
      totalCount: items.length,
      facets
    };
  }

  /**
   * Calculate facet counts
   */
  private calculateFacet(
    items: AzureMarketplaceItem[],
    field: string,
    isArray: boolean = false
  ): Array<{ name: string; count: number }> {
    const counts: Record<string, number> = {};
    
    items.forEach(item => {
      let values: string[] = [];
      
      if (isArray) {
        values = (item as any)[field] || [];
      } else {
        values = [(item as any)[field]];
      }
      
      values.forEach(value => {
        if (value) {
          counts[value] = (counts[value] || 0) + 1;
        }
      });
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Get item by ID
   */
  public getItem(itemId: string): AzureMarketplaceItem | undefined {
    return this.items.get(itemId);
  }

  /**
   * Get category by ID
   */
  public getCategory(categoryId: string): AzureMarketplaceCategory | undefined {
    return this.categories.get(categoryId);
  }

  /**
   * Get featured items
   */
  public getFeaturedItems(): AzureMarketplaceItem[] {
    return Array.from(this.items.values())
      .filter(item => item.rating >= 4.0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 10);
  }

  /**
   * Get trending items
   */
  public getTrendingItems(): AzureMarketplaceItem[] {
    return Array.from(this.items.values())
      .filter(item => item.reviews >= 1000)
      .sort((a, b) => b.reviews - a.reviews)
      .slice(0, 10);
  }

  /**
   * Get items by publisher
   */
  public getItemsByPublisher(publisher: string): AzureMarketplaceItem[] {
    return Array.from(this.items.values()).filter(item => item.publisher === publisher);
  }

  /**
   * Get similar items
   */
  public getSimilarItems(itemId: string, limit: number = 5): AzureMarketplaceItem[] {
    const item = this.items.get(itemId);
    if (!item) return [];

    return Array.from(this.items.values())
      .filter(i => i.id !== itemId && i.category === item.category)
      .sort((a, b) => {
        const aScore = this.calculateSimilarityScore(item, a);
        const bScore = this.calculateSimilarityScore(item, b);
        return bScore - aScore;
      })
      .slice(0, limit);
  }

  /**
   * Calculate similarity score between items
   */
  private calculateSimilarityScore(item1: AzureMarketplaceItem, item2: AzureMarketplaceItem): number {
    let score = 0;
    
    // Category match
    if (item1.category === item2.category) score += 2;
    if (item1.subcategory === item2.subcategory) score += 1;
    
    // Tag overlap
    const commonTags = item1.tags.filter(tag => item2.tags.includes(tag));
    score += commonTags.length * 0.5;
    
    // Publisher match
    if (item1.publisher === item2.publisher) score += 1;
    
    return score;
  }
}

export default AzureMarketplaceService;
