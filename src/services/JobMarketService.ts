/**
 * JobMarketService - Unified job market integration
 * Integrates with Indeed, LinkedIn, Glassdoor, ZipRecruiter, and other job platforms
 */

export interface JobListing {
  id: string;
  provider: string;
  providerId: string;
  title: string;
  company: string;
  description: string;
  location: {
    city: string;
    state: string;
    country: string;
    remote: boolean;
    hybrid: boolean;
  };
  salary: {
    min?: number;
    max?: number;
    currency: string;
    period: 'hourly' | 'monthly' | 'yearly';
    negotiable: boolean;
  };
  employment: {
    type: 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance';
    level: 'entry' | 'mid' | 'senior' | 'executive' | 'intern';
    experience: string;
  };
  requirements: {
    skills: string[];
    education: string[];
    certifications: string[];
    languages: string[];
  };
  benefits: string[];
  application: {
    url: string;
    deadline?: string;
    urgent: boolean;
    easyApply: boolean;
  };
  metadata: {
    source: string;
    lastUpdated: string;
    popularity: number;
    trending: boolean;
    featured: boolean;
    views: number;
    applications: number;
  };
}

export interface JobSearchFilters {
  query?: string;
  location?: string;
  company?: string;
  salaryMin?: number;
  salaryMax?: number;
  employmentType?: string[];
  experienceLevel?: string[];
  remote?: boolean;
  skills?: string[];
  industry?: string[];
  sortBy?: 'relevance' | 'date' | 'salary' | 'popularity';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface JobSearchResult {
  jobs: JobListing[];
  total: number;
  page: number;
  hasMore: boolean;
  aggregators: {
    indeed: number;
    linkedin: number;
    glassdoor: number;
    ziprecruiter: number;
    monster: number;
    careerbuilder: number;
  };
}

class JobMarketService {
  private static instance: JobMarketService;
  private apiKeys: Map<string, string> = new Map();
  private providers: Map<string, { name: string; baseUrl: string; enabled: boolean }> = new Map();
  private cache: Map<string, { data: JobSearchResult; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): JobMarketService {
    if (!JobMarketService.instance) {
      JobMarketService.instance = new JobMarketService();
    }
    return JobMarketService.instance;
  }

  private initializeProviders(): void {
    this.providers.set('indeed', {
      name: 'Indeed',
      baseUrl: 'https://api.indeed.com',
      enabled: false
    });

    this.providers.set('linkedin', {
      name: 'LinkedIn',
      baseUrl: 'https://api.linkedin.com/v2',
      enabled: false
    });

    this.providers.set('glassdoor', {
      name: 'Glassdoor',
      baseUrl: 'https://api.glassdoor.com/api/api.htm',
      enabled: false
    });

    this.providers.set('ziprecruiter', {
      name: 'ZipRecruiter',
      baseUrl: 'https://api.ziprecruiter.com',
      enabled: false
    });

    this.providers.set('monster', {
      name: 'Monster',
      baseUrl: 'https://api.monster.com',
      enabled: false
    });

    this.providers.set('careerbuilder', {
      name: 'CareerBuilder',
      baseUrl: 'https://api.careerbuilder.com',
      enabled: false
    });

    this.providers.set('angel', {
      name: 'AngelList',
      baseUrl: 'https://api.angel.co',
      enabled: false
    });

    this.providers.set('stackoverflow', {
      name: 'Stack Overflow Jobs',
      baseUrl: 'https://api.stackoverflow.com',
      enabled: false
    });

    this.providers.set('github', {
      name: 'GitHub Jobs',
      baseUrl: 'https://jobs.github.com/api',
      enabled: false
    });

    this.providers.set('remoteok', {
      name: 'RemoteOK',
      baseUrl: 'https://remoteok.io/api',
      enabled: false
    });
  }

  /**
   * Set API key for a specific provider
   */
  public setApiKey(provider: string, apiKey: string): void {
    this.apiKeys.set(provider, apiKey);
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = true;
    }
  }

  /**
   * Search jobs across all enabled providers with caching
   */
  public async searchJobs(filters: JobSearchFilters): Promise<JobSearchResult> {
    // Generate cache key
    const cacheKey = this.generateCacheKey(filters);
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      console.log('Cache hit for job search');
      return cached.data;
    }

    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      console.warn('No job providers enabled');
      return {
        jobs: [],
        total: 0,
        page: 1,
        hasMore: false,
        aggregators: {
          indeed: 0,
          linkedin: 0,
          glassdoor: 0,
          ziprecruiter: 0,
          monster: 0,
          careerbuilder: 0
        }
      };
    }

    try {
      const searchPromises = enabledProviders.map(provider => 
        this.searchProvider(provider, filters)
      );

      const results = await Promise.allSettled(searchPromises);
      const allJobs: JobListing[] = [];
      const aggregators = {
        indeed: 0,
        linkedin: 0,
        glassdoor: 0,
        ziprecruiter: 0,
        monster: 0,
        careerbuilder: 0
      };

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allJobs.push(...result.value);
          const provider = enabledProviders[index];
          if (provider in aggregators) {
            aggregators[provider as keyof typeof aggregators] = result.value.length;
          }
        }
      });

      // Sort and paginate results
      const sortedJobs = this.sortJobs(allJobs, filters.sortBy || 'relevance', filters.sortOrder || 'desc');
      const paginatedJobs = this.paginateJobs(sortedJobs, filters.limit || 20, filters.offset || 0);

      const searchResult: JobSearchResult = {
        jobs: paginatedJobs,
        total: allJobs.length,
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        hasMore: (filters.offset || 0) + (filters.limit || 20) < allJobs.length,
        aggregators
      };

      // Cache the result
      this.cache.set(cacheKey, { data: searchResult, timestamp: Date.now() });

      return searchResult;
    } catch (error) {
      console.error('Error searching jobs:', error);
      return {
        jobs: [],
        total: 0,
        page: 1,
        hasMore: false,
        aggregators: {
          indeed: 0,
          linkedin: 0,
          glassdoor: 0,
          ziprecruiter: 0,
          monster: 0,
          careerbuilder: 0
        }
      };
    }
  }

  /**
   * Generate cache key from filters
   */
  private generateCacheKey(filters: JobSearchFilters): string {
    const parts = [
      filters.query || '',
      filters.location || '',
      filters.remote ? 'remote' : '',
      filters.salaryMin?.toString() || '',
      filters.salaryMax?.toString() || '',
      filters.employmentType?.join(',') || '',
      filters.experienceLevel?.join(',') || '',
      filters.sortBy || '',
      filters.sortOrder || ''
    ];
    return parts.join('|');
  }

  /**
   * Clear expired cache entries
   */
  public clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.CACHE_TTL) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Search jobs from a specific provider
   */
  private async searchProvider(provider: string, filters: JobSearchFilters): Promise<JobListing[]> {
    switch (provider) {
      case 'indeed':
        return this.searchIndeed(filters);
      case 'linkedin':
        return this.searchLinkedIn(filters);
      case 'glassdoor':
        return this.searchGlassdoor(filters);
      case 'ziprecruiter':
        return this.searchZipRecruiter(filters);
      case 'monster':
        return this.searchMonster(filters);
      case 'careerbuilder':
        return this.searchCareerBuilder(filters);
      case 'angel':
        return this.searchAngelList(filters);
      case 'stackoverflow':
        return this.searchStackOverflow(filters);
      case 'github':
        return this.searchGitHubJobs(filters);
      case 'remoteok':
        return this.searchRemoteOK(filters);
      default:
        return [];
    }
  }

  /**
   * Indeed API integration
   */
  private async searchIndeed(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('indeed');
      if (!apiKey) {
        console.warn('Indeed API key not set');
        return [];
      }

      const params = new URLSearchParams({
        publisher: apiKey,
        v: '2',
        format: 'json',
        q: filters.query || '',
        l: filters.location || '',
        sort: filters.sortBy === 'date' ? 'date' : 'relevance',
        radius: '25',
        start: ((filters.offset || 0) / (filters.limit || 20)).toString(),
        limit: (filters.limit || 20).toString()
      });

      const response = await fetch(`https://api.indeed.com/ads/apisearch?${params}`);
      const data = await response.json();

      return this.transformIndeedData(data.results || []);
    } catch (error) {
      console.error('Indeed API error:', error);
      return [];
    }
  }

  /**
   * LinkedIn API integration
   */
  private async searchLinkedIn(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('linkedin');
      if (!apiKey) {
        console.warn('LinkedIn API key not set');
        return [];
      }

      const headers: HeadersInit = {
        'Authorization': `Bearer ${apiKey}`,
        'X-Restli-Protocol-Version': '2.0.0'
      };

      const params = new URLSearchParams({
        keywords: filters.query || '',
        locationName: filters.location || '',
        start: ((filters.offset || 0) / (filters.limit || 20)).toString(),
        count: (filters.limit || 20).toString()
      });

      const response = await fetch(`https://api.linkedin.com/v2/jobSearch?${params}`, { headers });
      const data = await response.json();

      return this.transformLinkedInData(data.elements || []);
    } catch (error) {
      console.error('LinkedIn API error:', error);
      return [];
    }
  }

  /**
   * Glassdoor API integration
   */
  private async searchGlassdoor(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('glassdoor');
      if (!apiKey) {
        console.warn('Glassdoor API key not set');
        return [];
      }

      const params = new URLSearchParams({
        't.p': apiKey,
        't.k': 'your_partner_id',
        userip: '0.0.0.0',
        useragent: 'Mozilla/5.0',
        format: 'json',
        v: '1',
        action: 'jobs-prog',
        country: 'US',
        jobType: filters.employmentType?.join(',') || '',
        keyword: filters.query || '',
        city: filters.location || ''
      });

      const response = await fetch(`https://api.glassdoor.com/api/api.htm?${params}`);
      const data = await response.json();

      return this.transformGlassdoorData(data.response?.jobs || []);
    } catch (error) {
      console.error('Glassdoor API error:', error);
      return [];
    }
  }

  /**
   * ZipRecruiter API integration
   */
  private async searchZipRecruiter(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('ziprecruiter');
      if (!apiKey) {
        console.warn('ZipRecruiter API key not set');
        return [];
      }

      const headers: HeadersInit = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      };

      const body = {
        search: filters.query || '',
        location: filters.location || '',
        radius_miles: 25,
        page: Math.floor((filters.offset || 0) / (filters.limit || 20)) + 1,
        jobs_per_page: filters.limit || 20
      };

      const response = await fetch('https://api.ziprecruiter.com/jobs/v1', {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      const data = await response.json();

      return this.transformZipRecruiterData(data.jobs || []);
    } catch (error) {
      console.error('ZipRecruiter API error:', error);
      return [];
    }
  }

  /**
   * Monster API integration
   */
  private async searchMonster(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('monster');
      if (!apiKey) {
        console.warn('Monster API key not set');
        return [];
      }

      // Monster API implementation would go here
      return [];
    } catch (error) {
      console.error('Monster API error:', error);
      return [];
    }
  }

  /**
   * CareerBuilder API integration
   */
  private async searchCareerBuilder(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('careerbuilder');
      if (!apiKey) {
        console.warn('CareerBuilder API key not set');
        return [];
      }

      // CareerBuilder API implementation would go here
      return [];
    } catch (error) {
      console.error('CareerBuilder API error:', error);
      return [];
    }
  }

  /**
   * AngelList API integration
   */
  private async searchAngelList(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('angel');
      if (!apiKey) {
        console.warn('AngelList API key not set');
        return [];
      }

      // AngelList API implementation would go here
      return [];
    } catch (error) {
      console.error('AngelList API error:', error);
      return [];
    }
  }

  /**
   * Stack Overflow Jobs API integration
   */
  private async searchStackOverflow(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('stackoverflow');
      if (!apiKey) {
        console.warn('Stack Overflow API key not set');
        return [];
      }

      // Stack Overflow Jobs API implementation would go here
      return [];
    } catch (error) {
      console.error('Stack Overflow API error:', error);
      return [];
    }
  }

  /**
   * GitHub Jobs API integration
   */
  private async searchGitHubJobs(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const apiKey = this.apiKeys.get('github');
      if (!apiKey) {
        console.warn('GitHub API key not set');
        return [];
      }

      // GitHub Jobs API implementation would go here
      return [];
    } catch (error) {
      console.error('GitHub Jobs API error:', error);
      return [];
    }
  }

  /**
   * RemoteOK API integration
   */
  private async searchRemoteOK(filters: JobSearchFilters): Promise<JobListing[]> {
    try {
      const response = await fetch('https://remoteok.io/api');
      const data = await response.json();

      return this.transformRemoteOKData(data.slice(1) || []); // Remove first element (metadata)
    } catch (error) {
      console.error('RemoteOK API error:', error);
      return [];
    }
  }

  /**
   * Transform Indeed data to unified format
   */
  private transformIndeedData(data: any[]): JobListing[] {
    return data.map((job, index) => ({
      id: `indeed_${job.jobkey || index}`,
      provider: 'indeed',
      providerId: job.jobkey || index.toString(),
      title: job.jobtitle || '',
      company: job.company || '',
      description: job.snippet || '',
      location: {
        city: job.city || '',
        state: job.state || '',
        country: job.country || 'US',
        remote: job.formattedRelativeTime?.toLowerCase().includes('remote') || false,
        hybrid: false
      },
      salary: {
        min: job.salaryMin,
        max: job.salaryMax,
        currency: 'USD',
        period: 'yearly',
        negotiable: false
      },
      employment: {
        type: this.mapEmploymentType(job.jobType),
        level: this.mapExperienceLevel(job.experience),
        experience: job.experience || ''
      },
      requirements: {
        skills: this.extractSkills(job.snippet || ''),
        education: [],
        certifications: [],
        languages: []
      },
      benefits: [],
      application: {
        url: job.url || '',
        urgent: job.formattedRelativeTime?.toLowerCase().includes('urgent') || false,
        easyApply: false
      },
      metadata: {
        source: 'indeed',
        lastUpdated: job.formattedRelativeTime || new Date().toISOString(),
        popularity: 0,
        trending: false,
        featured: false,
        views: 0,
        applications: 0
      }
    }));
  }

  /**
   * Transform LinkedIn data to unified format
   */
  private transformLinkedInData(data: any[]): JobListing[] {
    return data.map((job, index) => ({
      id: `linkedin_${job.id || index}`,
      provider: 'linkedin',
      providerId: job.id || index.toString(),
      title: job.title || '',
      company: job.companyDetails?.name || '',
      description: job.description?.text || '',
      location: {
        city: job.location?.city || '',
        state: job.location?.state || '',
        country: job.location?.country || 'US',
        remote: job.workplaceTypes?.includes('REMOTE') || false,
        hybrid: job.workplaceTypes?.includes('HYBRID') || false
      },
      salary: {
        min: job.salaryRange?.min,
        max: job.salaryRange?.max,
        currency: job.salaryRange?.currency || 'USD',
        period: 'yearly',
        negotiable: false
      },
      employment: {
        type: this.mapEmploymentType(job.employmentType),
        level: this.mapExperienceLevel(job.experienceLevel),
        experience: job.experienceLevel || ''
      },
      requirements: {
        skills: job.skills || [],
        education: [],
        certifications: [],
        languages: []
      },
      benefits: job.benefits || [],
      application: {
        url: job.applyUrl || '',
        urgent: false,
        easyApply: job.easyApply || false
      },
      metadata: {
        source: 'linkedin',
        lastUpdated: job.postedAt || new Date().toISOString(),
        popularity: job.viewCount || 0,
        trending: false,
        featured: job.featured || false,
        views: job.viewCount || 0,
        applications: job.applicationCount || 0
      }
    }));
  }

  /**
   * Transform Glassdoor data to unified format
   */
  private transformGlassdoorData(data: any[]): JobListing[] {
    return data.map((job, index) => ({
      id: `glassdoor_${job.jobId || index}`,
      provider: 'glassdoor',
      providerId: job.jobId || index.toString(),
      title: job.jobTitle || '',
      company: job.employerName || '',
      description: job.jobDescription || '',
      location: {
        city: job.jobLocation?.city || '',
        state: job.jobLocation?.state || '',
        country: job.jobLocation?.country || 'US',
        remote: job.remote || false,
        hybrid: false
      },
      salary: {
        min: job.salaryMin,
        max: job.salaryMax,
        currency: 'USD',
        period: 'yearly',
        negotiable: false
      },
      employment: {
        type: this.mapEmploymentType(job.jobType),
        level: this.mapExperienceLevel(job.experienceLevel),
        experience: job.experienceLevel || ''
      },
      requirements: {
        skills: [],
        education: [],
        certifications: [],
        languages: []
      },
      benefits: job.benefits || [],
      application: {
        url: job.jobUrl || '',
        urgent: false,
        easyApply: false
      },
      metadata: {
        source: 'glassdoor',
        lastUpdated: job.postedDate || new Date().toISOString(),
        popularity: job.viewCount || 0,
        trending: false,
        featured: false,
        views: job.viewCount || 0,
        applications: 0
      }
    }));
  }

  /**
   * Transform ZipRecruiter data to unified format
   */
  private transformZipRecruiterData(data: any[]): JobListing[] {
    return data.map((job, index) => ({
      id: `ziprecruiter_${job.id || index}`,
      provider: 'ziprecruiter',
      providerId: job.id || index.toString(),
      title: job.name || '',
      company: job.hiring_company?.name || '',
      description: job.snippet || '',
      location: {
        city: job.location?.city || '',
        state: job.location?.state || '',
        country: job.location?.country || 'US',
        remote: job.remote || false,
        hybrid: false
      },
      salary: {
        min: job.salary_min,
        max: job.salary_max,
        currency: 'USD',
        period: 'yearly',
        negotiable: false
      },
      employment: {
        type: this.mapEmploymentType(job.job_type),
        level: this.mapExperienceLevel(job.experience_level),
        experience: job.experience_level || ''
      },
      requirements: {
        skills: job.skills || [],
        education: [],
        certifications: [],
        languages: []
      },
      benefits: job.benefits || [],
      application: {
        url: job.url || '',
        urgent: job.urgent || false,
        easyApply: job.easy_apply || false
      },
      metadata: {
        source: 'ziprecruiter',
        lastUpdated: job.posted_time || new Date().toISOString(),
        popularity: 0,
        trending: false,
        featured: false,
        views: 0,
        applications: 0
      }
    }));
  }

  /**
   * Transform RemoteOK data to unified format
   */
  private transformRemoteOKData(data: any[]): JobListing[] {
    return data.map((job, index) => ({
      id: `remoteok_${job.id || index}`,
      provider: 'remoteok',
      providerId: job.id || index.toString(),
      title: job.position || '',
      company: job.company || '',
      description: job.description || '',
      location: {
        city: '',
        state: '',
        country: job.location || 'Remote',
        remote: true,
        hybrid: false
      },
      salary: {
        min: job.salary_min,
        max: job.salary_max,
        currency: job.currency || 'USD',
        period: 'yearly',
        negotiable: false
      },
      employment: {
        type: this.mapEmploymentType(job.contract),
        level: this.mapExperienceLevel(job.experience),
        experience: job.experience || ''
      },
      requirements: {
        skills: job.tags || [],
        education: [],
        certifications: [],
        languages: []
      },
      benefits: [],
      application: {
        url: job.url || '',
        urgent: false,
        easyApply: false
      },
      metadata: {
        source: 'remoteok',
        lastUpdated: job.date || new Date().toISOString(),
        popularity: 0,
        trending: false,
        featured: false,
        views: 0,
        applications: 0
      }
    }));
  }

  /**
   * Map employment type to standard format
   */
  private mapEmploymentType(type: string): 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance' {
    if (!type) return 'full-time';
    
    const lowerType = type.toLowerCase();
    if (lowerType.includes('part') || lowerType.includes('part-time')) return 'part-time';
    if (lowerType.includes('contract') || lowerType.includes('contractor')) return 'contract';
    if (lowerType.includes('intern') || lowerType.includes('internship')) return 'internship';
    if (lowerType.includes('freelance') || lowerType.includes('freelancer')) return 'freelance';
    
    return 'full-time';
  }

  /**
   * Map experience level to standard format
   */
  private mapExperienceLevel(level: string): 'entry' | 'mid' | 'senior' | 'executive' | 'intern' {
    if (!level) return 'mid';
    
    const lowerLevel = level.toLowerCase();
    if (lowerLevel.includes('entry') || lowerLevel.includes('junior') || lowerLevel.includes('0-2')) return 'entry';
    if (lowerLevel.includes('senior') || lowerLevel.includes('lead') || lowerLevel.includes('5+')) return 'senior';
    if (lowerLevel.includes('executive') || lowerLevel.includes('director') || lowerLevel.includes('vp')) return 'executive';
    if (lowerLevel.includes('intern') || lowerLevel.includes('internship')) return 'intern';
    
    return 'mid';
  }

  /**
   * Extract skills from job description
   */
  private extractSkills(description: string): string[] {
    const commonSkills = [
      'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'TypeScript',
      'AWS', 'Docker', 'Kubernetes', 'SQL', 'MongoDB', 'PostgreSQL',
      'Git', 'Agile', 'Scrum', 'Machine Learning', 'AI', 'Data Science'
    ];
    
    return commonSkills.filter(skill => 
      description.toLowerCase().includes(skill.toLowerCase())
    );
  }

  /**
   * Sort jobs based on criteria
   */
  private sortJobs(jobs: JobListing[], sortBy: string, sortOrder: string): JobListing[] {
    return jobs.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.metadata.lastUpdated).getTime() - new Date(b.metadata.lastUpdated).getTime();
          break;
        case 'salary':
          const aSalary = a.salary.min || 0;
          const bSalary = b.salary.min || 0;
          comparison = aSalary - bSalary;
          break;
        case 'popularity':
          comparison = a.metadata.popularity - b.metadata.popularity;
          break;
        case 'relevance':
        default:
          comparison = b.metadata.popularity - a.metadata.popularity;
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }

  /**
   * Paginate job results
   */
  private paginateJobs(jobs: JobListing[], limit: number, offset: number): JobListing[] {
    return jobs.slice(offset, offset + limit);
  }
}

export default JobMarketService;

