export type MarketingCategory = 'SOCIAL' | 'CRYPTO' | 'TECH' | 'GAMING' | 'E_COMMERCE' | 'ALL';

export interface AdOpportunity {
  id: string;
  title: string;
  company: string;
  category: MarketingCategory;
  description: string;
  requirements: string[];
  budget: string;
  duration: string;
  location: string;
  type: 'PAID' | 'PARTNERSHIP' | 'SPONSORSHIP';
  url: string;
  postedDate: string;
  deadline: string;
  status: 'OPEN' | 'CLOSED' | 'FILLED';
  contactEmail?: string;
  tags?: string[];
  experienceLevel?: 'ENTRY' | 'MID' | 'SENIOR' | 'EXPERT';
  remoteFriendly?: boolean;
  equityOffered?: boolean;
}

export interface MarketingStats {
  totalOpportunities: number;
  openOpportunities: number;
  paidOpportunities: number;
  remoteOpportunities: number;
  averageBudget: string;
  topCategories: Array<{ category: MarketingCategory; count: number }>;
}

export interface MarketingFilters {
  category?: MarketingCategory;
  type?: AdOpportunity['type'];
  status?: AdOpportunity['status'];
  location?: string;
  experienceLevel?: AdOpportunity['experienceLevel'];
  remoteOnly?: boolean;
  minBudget?: number;
  maxBudget?: number;
}

class MarketingService {
  private baseUrl = 'https://api.marketingjobs.com'; // Mock API endpoint
  private cache: Map<string, any> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  // Mock data for development
  private mockOpportunities: AdOpportunity[] = [
    {
      id: '1',
      title: 'Crypto Community Manager',
      company: 'Ergo Foundation',
      category: 'CRYPTO',
      description: 'Seeking a community manager to promote Ergo blockchain projects across social media platforms. Must have crypto knowledge and social media expertise.',
      requirements: ['2+ years crypto experience', 'Social media management', 'Content creation', 'Community engagement'],
      budget: '$3,000 - $5,000/month',
      duration: '6 months',
      location: 'Remote',
      type: 'PAID',
      url: 'https://ergoplatform.org/careers',
      postedDate: '2024-01-15',
      deadline: '2024-02-15',
      status: 'OPEN',
      contactEmail: 'careers@ergoplatform.org',
      tags: ['blockchain', 'community', 'social-media'],
      experienceLevel: 'MID',
      remoteFriendly: true,
      equityOffered: false
    },
    {
      id: '2',
      title: 'Gaming Influencer Partnership',
      company: 'TapTools',
      category: 'GAMING',
      description: 'Looking for gaming influencers to showcase TapTools analytics platform. Perfect for crypto gaming content creators.',
      requirements: ['10k+ followers', 'Gaming content focus', 'Crypto knowledge preferred', 'Engagement rate >3%'],
      budget: '$500 - $2,000/post',
      duration: '3 months',
      location: 'Global',
      type: 'SPONSORSHIP',
      url: 'https://taptools.io/partners',
      postedDate: '2024-01-20',
      deadline: '2024-02-20',
      status: 'OPEN',
      contactEmail: 'partners@taptools.io',
      tags: ['gaming', 'influencer', 'crypto-gaming'],
      experienceLevel: 'MID',
      remoteFriendly: true,
      equityOffered: false
    },
    {
      id: '3',
      title: 'Tech Content Creator',
      company: 'NordVPN',
      category: 'TECH',
      description: 'Create educational content about cybersecurity and privacy tools. Focus on developer tools and blockchain security.',
      requirements: ['Technical writing skills', 'Video production', 'Cybersecurity knowledge', 'Developer audience'],
      budget: '$2,000 - $4,000/month',
      duration: '12 months',
      location: 'Remote',
      type: 'PAID',
      url: 'https://nordvpn.com/careers',
      postedDate: '2024-01-10',
      deadline: '2024-02-10',
      status: 'OPEN',
      contactEmail: 'content@nordvpn.com',
      tags: ['cybersecurity', 'content-creation', 'developer-tools'],
      experienceLevel: 'MID',
      remoteFriendly: true,
      equityOffered: false
    },
    {
      id: '4',
      title: 'E-commerce Marketing Specialist',
      company: 'Shopify',
      category: 'E_COMMERCE',
      description: 'Help merchants integrate crypto payments and blockchain solutions. Create case studies and marketing materials.',
      requirements: ['E-commerce experience', 'Crypto payment knowledge', 'Marketing automation', 'Analytics skills'],
      budget: '$4,000 - $6,000/month',
      duration: '6 months',
      location: 'Remote',
      type: 'PAID',
      url: 'https://shopify.com/careers',
      postedDate: '2024-01-25',
      deadline: '2024-02-25',
      status: 'OPEN',
      contactEmail: 'crypto@shopify.com',
      tags: ['e-commerce', 'crypto-payments', 'marketing-automation'],
      experienceLevel: 'SENIOR',
      remoteFriendly: true,
      equityOffered: true
    },
    {
      id: '5',
      title: 'Social Media Campaign Manager',
      company: 'Google Ads',
      category: 'SOCIAL',
      description: 'Manage crypto and blockchain advertising campaigns across Google platforms. Focus on compliance and optimization.',
      requirements: ['Google Ads certification', 'Crypto compliance knowledge', 'Campaign optimization', 'Analytics expertise'],
      budget: '$3,500 - $5,500/month',
      duration: '9 months',
      location: 'Hybrid',
      type: 'PAID',
      url: 'https://careers.google.com',
      postedDate: '2024-01-18',
      deadline: '2024-02-18',
      status: 'OPEN',
      contactEmail: 'crypto-ads@google.com',
      tags: ['google-ads', 'compliance', 'campaign-optimization'],
      experienceLevel: 'SENIOR',
      remoteFriendly: false,
      equityOffered: true
    },
    {
      id: '6',
      title: 'Blockchain Developer Advocate',
      company: 'Cardano Foundation',
      category: 'CRYPTO',
      description: 'Create developer resources and advocate for Cardano blockchain adoption. Focus on Plutus and smart contracts.',
      requirements: ['Haskell/Plutus experience', 'Developer relations', 'Technical writing', 'Community building'],
      budget: '$5,000 - $7,000/month',
      duration: '12 months',
      location: 'Remote',
      type: 'PAID',
      url: 'https://cardanofoundation.org/careers',
      postedDate: '2024-01-12',
      deadline: '2024-02-12',
      status: 'OPEN',
      contactEmail: 'dev-relations@cardanofoundation.org',
      tags: ['cardano', 'plutus', 'smart-contracts', 'developer-relations'],
      experienceLevel: 'SENIOR',
      remoteFriendly: true,
      equityOffered: true
    }
  ];

  /**
   * Get all marketing opportunities with optional filtering
   */
  async getOpportunities(filters?: MarketingFilters): Promise<AdOpportunity[]> {
    const cacheKey = `opportunities_${JSON.stringify(filters || {})}`;
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      // In production, this would be an actual API call
      // const response = await fetch(`${this.baseUrl}/opportunities`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(filters)
      // });
      // const data = await response.json();

      // For now, return filtered mock data
      let filteredOpportunities = [...this.mockOpportunities];

      if (filters) {
        if (filters.category && filters.category !== 'ALL') {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.category === filters.category
          );
        }

        if (filters.type) {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.type === filters.type
          );
        }

        if (filters.status) {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.status === filters.status
          );
        }

        if (filters.location) {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.location.toLowerCase().includes(filters.location!.toLowerCase())
          );
        }

        if (filters.experienceLevel) {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.experienceLevel === filters.experienceLevel
          );
        }

        if (filters.remoteOnly) {
          filteredOpportunities = filteredOpportunities.filter(
            opp => opp.remoteFriendly
          );
        }
      }

      // Cache the results
      this.cache.set(cacheKey, {
        data: filteredOpportunities,
        timestamp: Date.now()
      });

      return filteredOpportunities;
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      return [];
    }
  }

  /**
   * Get a specific opportunity by ID
   */
  async getOpportunityById(id: string): Promise<AdOpportunity | null> {
    const opportunities = await this.getOpportunities();
    return opportunities.find(opp => opp.id === id) || null;
  }

  /**
   * Get marketing statistics
   */
  async getMarketingStats(): Promise<MarketingStats> {
    const cacheKey = 'marketing_stats';
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    const opportunities = await this.getOpportunities();
    
    const stats: MarketingStats = {
      totalOpportunities: opportunities.length,
      openOpportunities: opportunities.filter(opp => opp.status === 'OPEN').length,
      paidOpportunities: opportunities.filter(opp => opp.type === 'PAID').length,
      remoteOpportunities: opportunities.filter(opp => opp.remoteFriendly).length,
      averageBudget: '$3,500/month', // Mock calculation
      topCategories: this.calculateTopCategories(opportunities)
    };

    // Cache the results
    this.cache.set(cacheKey, {
      data: stats,
      timestamp: Date.now()
    });

    return stats;
  }

  /**
   * Apply to an opportunity
   */
  async applyToOpportunity(opportunityId: string, applicationData: {
    name: string;
    email: string;
    portfolio?: string;
    coverLetter?: string;
    resume?: string;
  }): Promise<boolean> {
    try {
      // In production, this would submit to an API
      // const response = await fetch(`${this.baseUrl}/opportunities/${opportunityId}/apply`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(applicationData)
      // });
      // return response.ok;

      console.log('Application submitted:', { opportunityId, applicationData });
      return true;
    } catch (error) {
      console.error('Error submitting application:', error);
      return false;
    }
  }

  /**
   * Search opportunities by keywords
   */
  async searchOpportunities(query: string): Promise<AdOpportunity[]> {
    const opportunities = await this.getOpportunities();
    const searchTerms = query.toLowerCase().split(' ');

    return opportunities.filter(opportunity => {
      const searchableText = [
        opportunity.title,
        opportunity.company,
        opportunity.description,
        ...opportunity.requirements,
        ...(opportunity.tags || [])
      ].join(' ').toLowerCase();

      return searchTerms.every(term => searchableText.includes(term));
    });
  }

  /**
   * Get opportunities by company
   */
  async getOpportunitiesByCompany(company: string): Promise<AdOpportunity[]> {
    const opportunities = await this.getOpportunities();
    return opportunities.filter(opp => 
      opp.company.toLowerCase().includes(company.toLowerCase())
    );
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Calculate top categories from opportunities
   */
  private calculateTopCategories(opportunities: AdOpportunity[]): Array<{ category: MarketingCategory; count: number }> {
    const categoryCounts = opportunities.reduce((acc, opp) => {
      acc[opp.category] = (acc[opp.category] || 0) + 1;
      return acc;
    }, {} as Record<MarketingCategory, number>);

    return Object.entries(categoryCounts)
      .map(([category, count]) => ({ category: category as MarketingCategory, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }
}

export default new MarketingService();
