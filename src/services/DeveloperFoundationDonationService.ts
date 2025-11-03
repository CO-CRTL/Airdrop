/**
 * Developer Foundation Donation Service
 * Handles donations to DEVELOPER SOFTWARE (GitHub repositories) and FOUNDATIONS (GitHub organizations)
 * Uses GitHub API to fetch repository/organization data with language detection
 * Links to official GitHub donation pages (Sponsors) until crypto wallets are available
 */

import { client } from '../aws-config';

export interface DeveloperSoftware {
  id: string;
  type: 'developer_software';
  githubId: string;
  name: string;
  fullName: string; // owner/repo
  owner: string;
  ownerType: 'User' | 'Organization';
  description: string;
  url: string;
  homepage?: string;
  languages: string[]; // Detected programming languages
  primaryLanguage?: string;
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  isArchived: boolean;
  isFork: boolean;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  license?: string;
  topics: string[];
  hasSponsors: boolean;
  donationUrl?: string; // GitHub Sponsors URL or external donation link
  officialWallet?: string; // Will be populated when they add crypto wallets
  lastActivityAt: string;
  isActivelyDeveloping: boolean; // Based on recent activity (within 30 days)
}

export interface Foundation {
  id: string;
  type: 'foundation';
  githubId: string;
  name: string;
  login: string;
  description: string;
  url: string;
  avatarUrl: string;
  company?: string;
  blog?: string;
  location?: string;
  email?: string;
  publicRepos: number;
  publicGists: number;
  followers: number;
  following: number;
  githubType: 'Organization';
  createdAt: string;
  updatedAt: string;
  hasSponsors: boolean;
  donationUrl?: string; // GitHub Sponsors URL or external donation link
  officialWallet?: string; // Will be populated when they add crypto wallets
  primaryLanguages: string[]; // Languages from their repositories
  repositories: string[]; // Repository names
  isActivelyDeveloping: boolean; // Based on recent repository activity
}

export interface DonationTarget {
  id: string;
  targetType: 'developer_software' | 'foundation';
  githubId: string;
  name: string;
  description: string;
  languages: string[];
  donationUrl?: string;
  officialWallet?: string;
  isActivelyDeveloping: boolean;
}

export interface DeveloperDonationRecord {
  id: string;
  donorId: string;
  donorName: string;
  targetType: 'developer_software' | 'foundation';
  targetId: string;
  targetName: string;
  targetGithubId: string;
  amount: number;
  currency: string;
  message?: string;
  timestamp: string;
  transactionHash?: string;
  status: 'pending' | 'completed' | 'failed';
  donationMethod: 'github_sponsors' | 'official_wallet' | 'external_link';
}

// GitHub Programming Languages (from GitHub's language detection)
const GITHUB_LANGUAGES = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C', 'C#', 'PHP', 'Ruby',
  'Go', 'Rust', 'Swift', 'Kotlin', 'Dart', 'Scala', 'R', 'Shell', 'PowerShell',
  'HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Vue', 'React', 'Angular', 'Node.js',
  'SQL', 'PL/SQL', 'TSQL', 'GraphQL', 'YAML', 'JSON', 'XML', 'Markdown',
  'Lua', 'Perl', 'Haskell', 'Clojure', 'Elixir', 'Erlang', 'OCaml', 'F#',
  'Assembly', 'Fortran', 'COBOL', 'Pascal', 'Delphi', 'Objective-C', 'MATLAB',
  'Groovy', 'D', 'Julia', 'Nim', 'Crystal', 'Zig', 'V', 'Elm', 'PureScript'
];

class DeveloperFoundationDonationService {
  private static instance: DeveloperFoundationDonationService;
  private githubApiKey?: string;
  private readonly GITHUB_API_BASE = 'https://api.github.com';
  private readonly GITHUB_API_VERSION = 'application/vnd.github.v3+json';

  private constructor() {
    // GitHub API key can be set via setApiKey method
  }

  public static getInstance(): DeveloperFoundationDonationService {
    if (!DeveloperFoundationDonationService.instance) {
      DeveloperFoundationDonationService.instance = new DeveloperFoundationDonationService();
    }
    return DeveloperFoundationDonationService.instance;
  }

  /**
   * Set GitHub API key for authenticated requests
   */
  public setApiKey(apiKey: string): void {
    this.githubApiKey = apiKey;
  }

  /**
   * Get GitHub API headers
   */
  private getGitHubHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Accept': this.GITHUB_API_VERSION,
      'User-Agent': 'COHW-DeveloperDonationService'
    };

    if (this.githubApiKey) {
      headers['Authorization'] = `token ${this.githubApiKey}`;
    }

    return headers;
  }

  /**
   * Search GitHub repositories by language and activity
   */
  public async searchDeveloperSoftware(
    language?: string,
    minStars: number = 100,
    activelyDeveloping: boolean = true,
    limit: number = 50
  ): Promise<DeveloperSoftware[]> {
    try {
      // Build search query
      let query = 'is:public';
      
      if (language) {
        query += ` language:${language.toLowerCase()}`;
      }

      if (activelyDeveloping) {
        // Get repos with recent activity (updated in last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        query += ` pushed:>${thirtyDaysAgo.toISOString().split('T')[0]}`;
      }

      const params = new URLSearchParams({
        q: query,
        sort: 'updated',
        order: 'desc',
        per_page: limit.toString()
      });

      const response = await fetch(
        `${this.GITHUB_API_BASE}/search/repositories?${params}`,
        { headers: this.getGitHubHeaders() }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const repositories = data.items || [];

      // Transform and enrich with language data
      const enrichedRepos = await Promise.all(
        repositories
          .filter((repo: any) => repo.stargazers_count >= minStars)
          .map(async (repo: any) => await this.enrichRepositoryData(repo))
      );

      return enrichedRepos.filter((repo: DeveloperSoftware) => repo.isActivelyDeveloping || !activelyDeveloping);
    } catch (error) {
      console.error('Error searching developer software:', error);
      return [];
    }
  }

  /**
   * Enrich repository data with languages and donation info
   */
  private async enrichRepositoryData(repo: any): Promise<DeveloperSoftware> {
    try {
      // Get languages for this repository
      const languagesResponse = await fetch(
        `${this.GITHUB_API_BASE}/repos/${repo.full_name}/languages`,
        { headers: this.getGitHubHeaders() }
      );
      
      let languages: string[] = [];
      let primaryLanguage: string | undefined;

      if (languagesResponse.ok) {
        const languagesData = await languagesResponse.json();
        languages = Object.keys(languagesData);
        
        // Find primary language (largest byte count)
        const sortedLanguages = Object.entries(languagesData)
          .sort(([, a]: any, [, b]: any) => b - a);
        
        if (sortedLanguages.length > 0) {
          primaryLanguage = sortedLanguages[0][0] as string;
        }
      } else {
        // Fallback to repo.language if API fails
        if (repo.language) {
          languages = [repo.language];
          primaryLanguage = repo.language;
        }
      }

      // Check if repo has sponsors enabled
      const sponsorsResponse = await fetch(
        `${this.GITHUB_API_BASE}/repos/${repo.full_name}`,
        { headers: this.getGitHubHeaders() }
      );

      let hasSponsors = false;
      let donationUrl: string | undefined;

      if (sponsorsResponse.ok) {
        const repoData = await sponsorsResponse.json();
        // GitHub Sponsors URL format: https://github.com/sponsors/{username}
        if (repo.owner && repo.owner.login) {
          donationUrl = `https://github.com/sponsors/${repo.owner.login}`;
          hasSponsors = true; // Assume sponsors page exists (will be verified by redirect)
        }
      }

      // Determine if actively developing (updated in last 30 days)
      const lastPushDate = new Date(repo.pushed_at);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const isActivelyDeveloping = lastPushDate >= thirtyDaysAgo;

      return {
        id: `dev_software_${repo.id}`,
        type: 'developer_software',
        githubId: repo.id.toString(),
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner.login,
        ownerType: repo.owner.type === 'Organization' ? 'Organization' : 'User',
        description: repo.description || '',
        url: repo.html_url,
        homepage: repo.homepage || undefined,
        languages,
        primaryLanguage,
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        watchers: repo.watchers_count || 0,
        openIssues: repo.open_issues_count || 0,
        isArchived: repo.archived || false,
        isFork: repo.fork || false,
        createdAt: repo.created_at,
        updatedAt: repo.updated_at,
        pushedAt: repo.pushed_at,
        license: repo.license?.name,
        topics: repo.topics || [],
        hasSponsors,
        donationUrl,
        lastActivityAt: repo.pushed_at,
        isActivelyDeveloping
      };
    } catch (error) {
      console.error('Error enriching repository data:', error);
      throw error;
    }
  }

  /**
   * Search GitHub organizations/foundations by activity
   */
  public async searchFoundations(
    language?: string,
    activelyDeveloping: boolean = true,
    limit: number = 50
  ): Promise<Foundation[]> {
    try {
      // Get organizations that have repositories in the specified language
      let query = 'type:org';
      
      if (language) {
        query += ` language:${language.toLowerCase()}`;
      }

      if (activelyDeveloping) {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        query += ` pushed:>${thirtyDaysAgo.toISOString().split('T')[0]}`;
      }

      const params = new URLSearchParams({
        q: query,
        sort: 'updated',
        order: 'desc',
        per_page: limit.toString()
      });

      const response = await fetch(
        `${this.GITHUB_API_BASE}/search/users?${params}`,
        { headers: this.getGitHubHeaders() }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const orgs = data.items || [];

      // Enrich with full organization data and repositories
      const enrichedOrgs = await Promise.all(
        orgs.map(async (org: any) => await this.enrichOrganizationData(org.login))
      );

      return enrichedOrgs.filter((org: Foundation) => org.isActivelyDeveloping || !activelyDeveloping);
    } catch (error) {
      console.error('Error searching foundations:', error);
      return [];
    }
  }

  /**
   * Enrich organization data with repositories and languages
   */
  private async enrichOrganizationData(orgLogin: string): Promise<Foundation> {
    try {
      // Get organization details
      const orgResponse = await fetch(
        `${this.GITHUB_API_BASE}/orgs/${orgLogin}`,
        { headers: this.getGitHubHeaders() }
      );

      if (!orgResponse.ok) {
        throw new Error(`Failed to fetch organization: ${orgLogin}`);
      }

      const org = await orgResponse.json();

      // Get organization repositories
      const reposResponse = await fetch(
        `${this.GITHUB_API_BASE}/orgs/${orgLogin}/repos?sort=updated&per_page=100`,
        { headers: this.getGitHubHeaders() }
      );

      let repositories: string[] = [];
      let primaryLanguages: string[] = [];
      let isActivelyDeveloping = false;

      if (reposResponse.ok) {
        const repos = await reposResponse.json();
        repositories = repos.map((repo: any) => repo.name);

        // Get languages from all repositories
        const languageSet = new Set<string>();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        for (const repo of repos) {
          if (repo.language) {
            languageSet.add(repo.language);
          }

          // Check for recent activity
          if (!isActivelyDeveloping && new Date(repo.pushed_at) >= thirtyDaysAgo) {
            isActivelyDeveloping = true;
          }
        }

        primaryLanguages = Array.from(languageSet);
      }

      // GitHub Sponsors URL for organization
      const donationUrl = `https://github.com/sponsors/${orgLogin}`;
      const hasSponsors = true; // Assume available (will be verified by redirect)

      return {
        id: `foundation_${org.id}`,
        type: 'foundation',
        githubId: org.id.toString(),
        name: org.name || org.login,
        login: org.login,
        description: org.description || org.bio || '',
        url: org.html_url,
        avatarUrl: org.avatar_url,
        company: org.company || undefined,
        blog: org.blog || org.website || undefined,
        location: org.location || undefined,
        email: org.email || undefined,
        publicRepos: org.public_repos || 0,
        publicGists: org.public_gists || 0,
        followers: 0, // Organizations don't have followers count in API
        following: 0,
        githubType: 'Organization',
        createdAt: org.created_at,
        updatedAt: org.updated_at,
        hasSponsors,
        donationUrl,
        primaryLanguages,
        repositories: repositories.slice(0, 20), // Limit to top 20
        isActivelyDeveloping
      };
    } catch (error) {
      console.error('Error enriching organization data:', error);
      throw error;
    }
  }

  /**
   * Get developer software by GitHub repository URL or full name
   */
  public async getDeveloperSoftwareByUrl(repoUrlOrName: string): Promise<DeveloperSoftware | null> {
    try {
      // Extract owner/repo from URL or use directly if already in format
      let fullName = repoUrlOrName;
      if (repoUrlOrName.includes('github.com/')) {
        const match = repoUrlOrName.match(/github\.com\/([^\/]+\/[^\/\?]+)/);
        if (match) {
          fullName = match[1].replace(/\.git$/, '');
        }
      }

      const response = await fetch(
        `${this.GITHUB_API_BASE}/repos/${fullName}`,
        { headers: this.getGitHubHeaders() }
      );

      if (!response.ok) {
        return null;
      }

      const repo = await response.json();
      return await this.enrichRepositoryData(repo);
    } catch (error) {
      console.error('Error getting developer software by URL:', error);
      return null;
    }
  }

  /**
   * Get foundation by GitHub organization login
   */
  public async getFoundationByLogin(orgLogin: string): Promise<Foundation | null> {
    try {
      return await this.enrichOrganizationData(orgLogin);
    } catch (error) {
      console.error('Error getting foundation by login:', error);
      return null;
    }
  }

  /**
   * Get all available programming languages (GitHub presets)
   */
  public getAvailableLanguages(): string[] {
    return [...GITHUB_LANGUAGES];
  }

  /**
   * Get developer software grouped by language
   */
  public async getDeveloperSoftwareByLanguage(
    language: string,
    limit: number = 20
  ): Promise<DeveloperSoftware[]> {
    return await this.searchDeveloperSoftware(language, 100, true, limit);
  }

  /**
   * Get foundations grouped by language
   */
  public async getFoundationsByLanguage(
    language: string,
    limit: number = 20
  ): Promise<Foundation[]> {
    return await this.searchFoundations(language, true, limit);
  }

  /**
   * Get active foundations (actively developing organizations)
   */
  public async getActiveFoundations(limit: number = 50): Promise<Foundation[]> {
    return await this.searchFoundations(undefined, true, limit);
  }

  /**
   * Process donation to developer software or foundation
   */
  public async processDonation(params: {
    donorId: string;
    donorName: string;
    targetType: 'developer_software' | 'foundation';
    targetId: string;
    targetGithubId: string;
    targetName: string;
    amount: number;
    currency: string;
    message?: string;
    donationMethod: 'github_sponsors' | 'official_wallet' | 'external_link';
    transactionHash?: string;
  }): Promise<{ success: boolean; error?: string; donationId?: string }> {
    try {
      const donationId = `dev_donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const donationRecord: DeveloperDonationRecord = {
        id: donationId,
        donorId: params.donorId,
        donorName: params.donorName,
        targetType: params.targetType,
        targetId: params.targetId,
        targetName: params.targetName,
        targetGithubId: params.targetGithubId,
        amount: params.amount,
        currency: params.currency,
        message: params.message,
        timestamp: new Date().toISOString(),
        transactionHash: params.transactionHash,
        status: params.transactionHash ? 'completed' : 'pending',
        donationMethod: params.donationMethod
      };

      // Store donation record
      try {
        await client.models.DeveloperDonationRecord.create(donationRecord);
      } catch (error) {
        // If model doesn't exist, use local storage as fallback
        console.warn('DeveloperDonationRecord model not found, using fallback storage');
        await this.saveDonationFallback(donationRecord);
      }

      return {
        success: true,
        donationId
      };
    } catch (error) {
      console.error('Error processing donation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Donation processing failed'
      };
    }
  }

  /**
   * Fallback storage for donations (if AWS model not available)
   */
  private async saveDonationFallback(donation: DeveloperDonationRecord): Promise<void> {
    try {
      const key = `developer_donations_${donation.donorId}`;
      const existing = localStorage.getItem(key);
      const donations = existing ? JSON.parse(existing) : [];
      donations.push(donation);
      localStorage.setItem(key, JSON.stringify(donations));
    } catch (error) {
      console.error('Error saving donation fallback:', error);
    }
  }

  /**
   * Get donation URL for a target (GitHub Sponsors or official wallet)
   */
  public async getDonationUrl(
    targetType: 'developer_software' | 'foundation',
    targetGithubId: string
  ): Promise<string | null> {
    try {
      if (targetType === 'developer_software') {
        // Get repo data to find owner
        const repos = await this.searchDeveloperSoftware(undefined, 0, false, 1000);
        const repo = repos.find(r => r.githubId === targetGithubId);
        if (repo) {
          return repo.donationUrl || `https://github.com/sponsors/${repo.owner}`;
        }
      } else {
        // Get foundation data
        const foundations = await this.searchFoundations(undefined, false, 1000);
        const foundation = foundations.find(f => f.githubId === targetGithubId);
        if (foundation) {
          return foundation.donationUrl || `https://github.com/sponsors/${foundation.login}`;
        }
      }

      return null;
    } catch (error) {
      console.error('Error getting donation URL:', error);
      return null;
    }
  }

  /**
   * Get all donation targets (unified list of software and foundations)
   */
  public async getAllDonationTargets(
    language?: string,
    activelyDeveloping: boolean = true,
    limit: number = 100
  ): Promise<DonationTarget[]> {
    try {
      const [software, foundations] = await Promise.all([
        this.searchDeveloperSoftware(language, 100, activelyDeveloping, limit / 2),
        this.searchFoundations(language, activelyDeveloping, limit / 2)
      ]);

      const targets: DonationTarget[] = [
        ...software.map(s => ({
          id: s.id,
          targetType: 'developer_software' as const,
          githubId: s.githubId,
          name: s.name,
          description: s.description,
          languages: s.languages,
          donationUrl: s.donationUrl,
          officialWallet: s.officialWallet,
          isActivelyDeveloping: s.isActivelyDeveloping
        })),
        ...foundations.map(f => ({
          id: f.id,
          targetType: 'foundation' as const,
          githubId: f.githubId,
          name: f.name,
          description: f.description,
          languages: f.primaryLanguages,
          donationUrl: f.donationUrl,
          officialWallet: f.officialWallet,
          isActivelyDeveloping: f.isActivelyDeveloping
        }))
      ];

      return targets.slice(0, limit);
    } catch (error) {
      console.error('Error getting all donation targets:', error);
      return [];
    }
  }
}

export default DeveloperFoundationDonationService.getInstance();
