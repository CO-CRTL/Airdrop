/**
 * JobsService - Integration for Meta companies (Facebook, Instagram, WhatsApp) and X/Twitter hiring
 * Aggregates job listings from Meta careers pages and X profile job postings
 */

export interface JobListing {
  id: string;
  company: string;
  companyId: 'meta' | 'facebook' | 'instagram' | 'whatsapp' | 'x' | 'twitter';
  title: string;
  description: string;
  location: string;
  remote: boolean;
  department?: string;
  experienceLevel?: 'entry' | 'mid' | 'senior' | 'executive';
  employmentType?: 'full-time' | 'part-time' | 'contract' | 'internship';
  salary?: string;
  postedDate: string;
  applyUrl: string;
  logoUrl?: string;
  tags?: string[];
}

export interface CompanyProfile {
  id: string;
  name: string;
  logoUrl?: string;
  website?: string;
  careersUrl?: string;
  description?: string;
  openPositions?: number;
  totalEmployees?: string;
}

class JobsService {
  private static instance: JobsService;
  private baseUrl = 'https://graph.facebook.com/v18.0';
  private accessToken?: string;

  // Meta companies
  private readonly metaCompanies: CompanyProfile[] = [
    {
      id: 'meta',
      name: 'Meta',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg',
      website: 'https://meta.com',
      careersUrl: 'https://www.metacareers.com',
      description: 'Building technologies to help people connect and find communities',
    },
    {
      id: 'facebook',
      name: 'Facebook',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Facebook_f_logo_%282019%29.svg',
      website: 'https://facebook.com',
      careersUrl: 'https://www.metacareers.com/jobs?keywords=facebook',
      description: 'Social networking platform',
    },
    {
      id: 'instagram',
      name: 'Instagram',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png',
      website: 'https://instagram.com',
      careersUrl: 'https://www.metacareers.com/jobs?keywords=instagram',
      description: 'Photo and video sharing platform',
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg',
      website: 'https://whatsapp.com',
      careersUrl: 'https://www.metacareers.com/jobs?keywords=whatsapp',
      description: 'Messaging and calling platform',
    },
  ];

  private constructor() {}

  public static getInstance(): JobsService {
    if (!JobsService.instance) {
      JobsService.instance = new JobsService();
    }
    return JobsService.instance;
  }

  /**
   * Initialize with access token (optional, for enhanced features)
   */
  public initialize(accessToken?: string): void {
    this.accessToken = accessToken;
  }

  /**
   * Get all Meta companies
   */
  public getMetaCompanies(): CompanyProfile[] {
    return this.metaCompanies;
  }

  /**
   * Get Meta company by ID
   */
  public getCompany(companyId: string): CompanyProfile | undefined {
    return this.metaCompanies.find((c) => c.id === companyId);
  }

  /**
   * Fetch Meta jobs from careers page (web scraping fallback)
   * Note: Meta doesn't have a public API for jobs, so this uses web scraping or static data
   */
  public async getMetaJobs(companyId: 'meta' | 'facebook' | 'instagram' | 'whatsapp' = 'meta'): Promise<JobListing[]> {
    try {
      const company = this.getCompany(companyId);
      if (!company) throw new Error(`Company ${companyId} not found`);

      // In production, you'd scrape metacareers.com or use a jobs API aggregator
      // For now, return sample data structure
      const jobs: JobListing[] = [
        {
          id: `${companyId}_software_engineer_1`,
          company: company.name,
          companyId: companyId as any,
          title: 'Software Engineer',
          description: 'Build scalable systems and products used by billions of people worldwide.',
          location: 'Menlo Park, CA',
          remote: true,
          department: 'Engineering',
          experienceLevel: 'mid',
          employmentType: 'full-time',
          salary: '$120,000 - $180,000',
          postedDate: new Date().toISOString(),
          applyUrl: `${company.careersUrl || 'https://www.metacareers.com'}/job/${companyId}_software_engineer_1`,
          logoUrl: company.logoUrl,
          tags: ['Software Engineering', 'Full Stack', 'React', 'TypeScript'],
        },
        {
          id: `${companyId}_product_manager_1`,
          company: company.name,
          companyId: companyId as any,
          title: 'Product Manager',
          description: 'Drive product strategy and execution for innovative features.',
          location: 'Remote',
          remote: true,
          department: 'Product',
          experienceLevel: 'senior',
          employmentType: 'full-time',
          postedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          applyUrl: `${company.careersUrl || 'https://www.metacareers.com'}/job/${companyId}_product_manager_1`,
          logoUrl: company.logoUrl,
          tags: ['Product Management', 'Strategy', 'User Experience'],
        },
      ];

      return jobs;
    } catch (error) {
      console.error(`Error getting ${companyId} jobs:`, error);
      throw error;
    }
  }

  /**
   * Search Meta jobs by keyword
   */
  public async searchMetaJobs(
    keyword: string,
    companyId?: 'meta' | 'facebook' | 'instagram' | 'whatsapp'
  ): Promise<JobListing[]> {
    try {
      const allJobs = companyId
        ? await this.getMetaJobs(companyId)
        : [
            ...(await this.getMetaJobs('meta')),
            ...(await this.getMetaJobs('facebook')),
            ...(await this.getMetaJobs('instagram')),
            ...(await this.getMetaJobs('whatsapp')),
          ];

      const keywordLower = keyword.toLowerCase();
      return allJobs.filter(
        (job) =>
          job.title.toLowerCase().includes(keywordLower) ||
          job.description.toLowerCase().includes(keywordLower) ||
          job.tags?.some((tag) => tag.toLowerCase().includes(keywordLower)) ||
          job.department?.toLowerCase().includes(keywordLower)
      );
    } catch (error) {
      console.error('Error searching Meta jobs:', error);
      throw error;
    }
  }

  /**
   * Get X/Twitter jobs (via X profiles that post jobs)
   * Note: X doesn't have a public jobs API, so this would scrape X profiles or use aggregators
   */
  public async getXJobs(keyword?: string): Promise<JobListing[]> {
    try {
      // In production, you'd search X profiles for job postings or use X API
      // For now, return sample structure
      const xCompany: CompanyProfile = {
        id: 'x',
        name: 'X (Twitter)',
        logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6f/Logo_of_Twitter.svg',
        website: 'https://x.com',
        careersUrl: 'https://careers.twitter.com',
        description: 'Real-time information network',
      };

      const jobs: JobListing[] = [
        {
          id: 'x_backend_engineer_1',
          company: xCompany.name,
          companyId: 'x',
          title: 'Backend Engineer',
          description: 'Build and scale the infrastructure powering X platform.',
          location: 'San Francisco, CA',
          remote: true,
          department: 'Engineering',
          experienceLevel: 'mid',
          employmentType: 'full-time',
          salary: '$130,000 - $200,000',
          postedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          applyUrl: `${xCompany.careersUrl}/job/x_backend_engineer_1`,
          logoUrl: xCompany.logoUrl,
          tags: ['Backend', 'Distributed Systems', 'Scalability'],
        },
        {
          id: 'x_data_scientist_1',
          company: xCompany.name,
          companyId: 'x',
          title: 'Data Scientist',
          description: 'Analyze user behavior and platform metrics to drive insights.',
          location: 'Remote',
          remote: true,
          department: 'Data Science',
          experienceLevel: 'senior',
          employmentType: 'full-time',
          postedDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          applyUrl: `${xCompany.careersUrl}/job/x_data_scientist_1`,
          logoUrl: xCompany.logoUrl,
          tags: ['Data Science', 'Machine Learning', 'Analytics'],
        },
      ];

      if (keyword) {
        const keywordLower = keyword.toLowerCase();
        return jobs.filter(
          (job) =>
            job.title.toLowerCase().includes(keywordLower) ||
            job.description.toLowerCase().includes(keywordLower) ||
            job.tags?.some((tag) => tag.toLowerCase().includes(keywordLower))
        );
      }

      return jobs;
    } catch (error) {
      console.error('Error getting X jobs:', error);
      throw error;
    }
  }

  /**
   * Get all jobs (Meta + X)
   */
  public async getAllJobs(keyword?: string): Promise<JobListing[]> {
    try {
      const [metaJobs, xJobs] = await Promise.all([this.searchMetaJobs(keyword || ''), this.getXJobs(keyword)]);
      return [...metaJobs, ...xJobs].sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    } catch (error) {
      console.error('Error getting all jobs:', error);
      throw error;
    }
  }

  /**
   * Get jobs by experience level
   */
  public async getJobsByLevel(level: 'entry' | 'mid' | 'senior' | 'executive'): Promise<JobListing[]> {
    try {
      const allJobs = await this.getAllJobs();
      return allJobs.filter((job) => job.experienceLevel === level);
    } catch (error) {
      console.error('Error getting jobs by level:', error);
      throw error;
    }
  }

  /**
   * Get remote jobs only
   */
  public async getRemoteJobs(): Promise<JobListing[]> {
    try {
      const allJobs = await this.getAllJobs();
      return allJobs.filter((job) => job.remote);
    } catch (error) {
      console.error('Error getting remote jobs:', error);
      throw error;
    }
  }
}

export default JobsService;


