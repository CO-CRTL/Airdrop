import Constants from 'expo-constants';

export interface AcademicPaper {
  id: string;
  title: string;
  authors?: string[];
  abstract?: string;
  source: 'arxiv' | 'mit' | 'stanford' | 'harvard' | 'cambridge' | 'oxford' | 'springer' | 'ieee' | 'acm' | 'pubmed' | 'biorxiv' 
    | 'bbc_interactive' | 'fatf' | 'bis' | 'guardian' | 'financial_times' | 'wsj' | 'reuters' | 'ap_news';
  publishedAt?: string;
  externalUrl: string;
  pdfUrl?: string;
  doi?: string;
  subjects?: string[];
  keywords?: string[];
  institution?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  citations?: number;
  isOpenAccess?: boolean;
  language?: string;
  category?: 'computer-science' | 'physics' | 'mathematics' | 'biology' | 'medicine' | 'economics' | 'psychology' | 'engineering' | 'finance' | 'regulation' | 'news' | 'other';
}

export interface PapersSearchResult {
  papers: AcademicPaper[];
  total: number;
  providers: { [provider: string]: number };
}

export interface PapersProvider {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  rateLimit: number;
  baseUrl: string;
}

class PapersService {
  private static instance: PapersService;
  private providers: Map<string, PapersProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();
  private readonly CACHE_DURATION = 15 * 60 * 1000; // 15 minutes
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  private constructor() {
    this.initializeProviders();
    this.loadApiKeys();
  }

  public static getInstance(): PapersService {
    if (!PapersService.instance) {
      PapersService.instance = new PapersService();
    }
    return PapersService.instance;
  }

  /**
   * Initialize academic paper providers
   */
  private initializeProviders(): void {
    // arXiv - Free, no API key required
    this.providers.set('arxiv', {
      id: 'arxiv',
      name: 'arXiv',
      enabled: true,
      rateLimit: 100,
      baseUrl: 'http://export.arxiv.org/api/query'
    });

    // Springer Open - API key required
    this.providers.set('springer', {
      id: 'springer',
      name: 'Springer Open',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://api.springernature.com/meta/v2/json'
    });

    // IEEE Xplore - API key required
    this.providers.set('ieee', {
      id: 'ieee',
      name: 'IEEE Xplore',
      enabled: false, // Requires API key
      rateLimit: 30,
      baseUrl: 'https://ieeexploreapi.ieee.org/api/v1/search/articles'
    });

    // ACM Digital Library - API key required
    this.providers.set('acm', {
      id: 'acm',
      name: 'ACM Digital Library',
      enabled: false, // Requires API key
      rateLimit: 30,
      baseUrl: 'https://dl.acm.org/api'
    });

    // PubMed - Free, no API key required
    this.providers.set('pubmed', {
      id: 'pubmed',
      name: 'PubMed',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils'
    });

    // bioRxiv - Free, no API key required
    this.providers.set('biorxiv', {
      id: 'biorxiv',
      name: 'bioRxiv',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://api.biorxiv.org'
    });

    // University repositories (mock implementations)
    this.providers.set('mit', {
      id: 'mit',
      name: 'MIT DSpace',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://dspace.mit.edu'
    });

    this.providers.set('stanford', {
      id: 'stanford',
      name: 'Stanford Digital Repository',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://purl.stanford.edu'
    });

    this.providers.set('harvard', {
      id: 'harvard',
      name: 'Harvard DASH',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://dash.harvard.edu'
    });

    // BBC Interactive Magazines
    this.providers.set('bbc_interactive', {
      id: 'bbc_interactive',
      name: 'BBC Interactive Magazines',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://www.bbc.co.uk/news/interactive'
    });

    // FATF Reports
    this.providers.set('fatf', {
      id: 'fatf',
      name: 'FATF Reports',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://www.fatf-gafi.org'
    });

    // BIS Publications
    this.providers.set('bis', {
      id: 'bis',
      name: 'BIS Publications',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://www.bis.org'
    });

    // Guardian
    this.providers.set('guardian', {
      id: 'guardian',
      name: 'The Guardian',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://content.guardianapis.com'
    });

    // Financial Times
    this.providers.set('financial_times', {
      id: 'financial_times',
      name: 'Financial Times',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://api.ft.com'
    });

    // Wall Street Journal (RSS/API)
    this.providers.set('wsj', {
      id: 'wsj',
      name: 'Wall Street Journal',
      enabled: true,
      rateLimit: 30,
      baseUrl: 'https://www.wsj.com'
    });

    // Reuters
    this.providers.set('reuters', {
      id: 'reuters',
      name: 'Reuters',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://www.reuters.com'
    });

    // Associated Press
    this.providers.set('ap_news', {
      id: 'ap_news',
      name: 'Associated Press',
      enabled: true,
      rateLimit: 60,
      baseUrl: 'https://apnews.com'
    });
  }

  /**
   * Load API keys from environment
   */
  private loadApiKeys(): void {
    const springerKey = Constants.expoConfig?.extra?.SPRINGER_API_KEY;
    const ieeeKey = Constants.expoConfig?.extra?.IEEE_API_KEY;
    const acmKey = Constants.expoConfig?.extra?.ACM_API_KEY;

    if (springerKey) {
      this.apiKeys.set('springer', springerKey);
      this.providers.get('springer')!.enabled = true;
    }
    if (ieeeKey) {
      this.apiKeys.set('ieee', ieeeKey);
      this.providers.get('ieee')!.enabled = true;
    }
    if (acmKey) {
      this.apiKeys.set('acm', acmKey);
      this.providers.get('acm')!.enabled = true;
    }
  }

  /**
   * Search academic papers
   */
  public async searchPapers(
    query?: string,
    category?: string,
    institution?: string,
    limit: number = 20
  ): Promise<PapersSearchResult> {
    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      return { papers: [], total: 0, providers: {} };
    }

    try {
      const searchPromises = enabledProviders.map(provider =>
        this.searchProvider(provider, query, category, institution, limit)
      );

      const results = await Promise.allSettled(searchPromises);
      const allPapers: AcademicPaper[] = [];
      const providers: { [provider: string]: number } = {};

      // Process results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allPapers.push(...result.value);
          const provider = enabledProviders[index];
          providers[provider] = result.value.length;
        }
      });

      // Remove duplicates and sort by date
      const uniquePapers = this.removeDuplicatePapers(allPapers);
      const sortedPapers = uniquePapers.sort((a, b) => 
        new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
      );

      return {
        papers: sortedPapers.slice(0, limit),
        total: uniquePapers.length,
        providers
      };
    } catch (error) {
      console.error('Error searching papers:', error);
      return { papers: [], total: 0, providers: {} };
    }
  }

  /**
   * Search individual provider
   */
  private async searchProvider(
    provider: string,
    query?: string,
    category?: string,
    institution?: string,
    limit: number = 20
  ): Promise<AcademicPaper[]> {
    const cacheKey = `${provider}_${query || 'all'}_${category || 'all'}_${institution || 'all'}_${limit}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    let papers: AcademicPaper[] = [];

    switch (provider) {
      case 'arxiv':
        papers = await this.fetchFromArxiv(query, category, limit);
        break;
      case 'springer':
        papers = await this.fetchFromSpringer(query, category, limit);
        break;
      case 'ieee':
        papers = await this.fetchFromIEEE(query, category, limit);
        break;
      case 'acm':
        papers = await this.fetchFromACM(query, category, limit);
        break;
      case 'pubmed':
        papers = await this.fetchFromPubMed(query, category, limit);
        break;
      case 'biorxiv':
        papers = await this.fetchFromBioRxiv(query, category, limit);
        break;
      case 'mit':
        papers = await this.fetchFromMIT(query, category, limit);
        break;
      case 'stanford':
        papers = await this.fetchFromStanford(query, category, limit);
        break;
      case 'harvard':
        papers = await this.fetchFromHarvard(query, category, limit);
        break;
    }

    // Cache the results
    this.cache.set(cacheKey, {
      data: papers,
      timestamp: Date.now()
    });

    return papers;
  }

  /**
   * Fetch from arXiv
   */
  private async fetchFromArxiv(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      let searchQuery = query || 'computer science';
      if (category) {
        searchQuery += ` cat:${category}`;
      }

      const url = `${this.providers.get('arxiv')!.baseUrl}?search_query=${encodeURIComponent(searchQuery)}&start=0&max_results=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`arXiv API error: ${response.status}`);
      }

      const xmlText = await response.text();
      return this.parseArxivXML(xmlText);
    } catch (error) {
      console.error('Error fetching arXiv:', error);
      return [];
    }
  }

  /**
   * Fetch from Springer Open
   */
  private async fetchFromSpringer(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    const apiKey = this.apiKeys.get('springer');
    if (!apiKey) {
      console.warn('Springer API key not set');
      return [];
    }

    try {
      let searchQuery = query || 'computer science';
      if (category) {
        searchQuery += ` subject:${category}`;
      }

      const url = `${this.providers.get('springer')!.baseUrl}?q=${encodeURIComponent(searchQuery)}&api_key=${apiKey}&p=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Springer API error: ${response.status}`);
      }

      const data = await response.json();
      return (data.records || []).map((record: any) => ({
        id: record.identifier,
        title: record.title,
        authors: record.creators?.map((c: any) => c.creator) || [],
        abstract: record.abstract,
        source: 'springer',
        publishedAt: record.publicationDate,
        externalUrl: record.url?.[0]?.value,
        pdfUrl: record.url?.find((u: any) => u.format === 'pdf')?.value,
        doi: record.doi,
        subjects: record.subjects,
        keywords: record.keywords,
        institution: record.publisher,
        journal: record.publicationName,
        isOpenAccess: true,
        category: this.categorizePaper(record.subjects)
      }));
    } catch (error) {
      console.error('Error fetching Springer:', error);
      return [];
    }
  }

  /**
   * Fetch from IEEE Xplore
   */
  private async fetchFromIEEE(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    const apiKey = this.apiKeys.get('ieee');
    if (!apiKey) {
      console.warn('IEEE API key not set');
      return [];
    }

    try {
      let searchQuery = query || 'computer science';
      if (category) {
        searchQuery += ` subject:${category}`;
      }

      const url = `${this.providers.get('ieee')!.baseUrl}?apikey=${apiKey}&querytext=${encodeURIComponent(searchQuery)}&max_records=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`IEEE API error: ${response.status}`);
      }

      const data = await response.json();
      return (data.articles || []).map((article: any) => ({
        id: article.article_number,
        title: article.title,
        authors: article.authors?.authors?.map((a: any) => a.full_name) || [],
        abstract: article.abstract,
        source: 'ieee',
        publishedAt: article.publication_date,
        externalUrl: article.html_url,
        pdfUrl: article.pdf_url,
        doi: article.doi,
        subjects: article.index_terms?.ieee_terms?.terms || [],
        keywords: article.index_terms?.author_terms?.terms || [],
        institution: article.publisher,
        journal: article.publication_title,
        isOpenAccess: article.access_type === 'Open Access',
        category: this.categorizePaper(article.index_terms?.ieee_terms?.terms)
      }));
    } catch (error) {
      console.error('Error fetching IEEE:', error);
      return [];
    }
  }

  /**
   * Fetch from ACM Digital Library
   */
  private async fetchFromACM(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    const apiKey = this.apiKeys.get('acm');
    if (!apiKey) {
      console.warn('ACM API key not set');
      return [];
    }

    try {
      // ACM API implementation would go here
      // For now, return empty results
      return [];
    } catch (error) {
      console.error('Error fetching ACM:', error);
      return [];
    }
  }

  /**
   * Fetch from PubMed
   */
  private async fetchFromPubMed(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      let searchQuery = query || 'medicine';
      if (category) {
        searchQuery += ` ${category}`;
      }

      const baseUrl = this.providers.get('pubmed')!.baseUrl;
      const searchUrl = `${baseUrl}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(searchQuery)}&retmax=${limit}&retmode=json`;
      
      const response = await fetch(searchUrl);
      if (!response.ok) {
        throw new Error(`PubMed API error: ${response.status}`);
      }

      const data = await response.json();
      const pmids = data.esearchresult?.idlist || [];

      if (pmids.length === 0) return [];

      // Fetch details for each PMID
      const detailsUrl = `${baseUrl}/efetch.fcgi?db=pubmed&id=${pmids.join(',')}&retmode=xml`;
      const detailsResponse = await fetch(detailsUrl);
      
      if (!detailsResponse.ok) {
        throw new Error(`PubMed details API error: ${detailsResponse.status}`);
      }

      const xmlText = await detailsResponse.text();
      return this.parsePubMedXML(xmlText);
    } catch (error) {
      console.error('Error fetching PubMed:', error);
      return [];
    }
  }

  /**
   * Fetch from bioRxiv
   */
  private async fetchFromBioRxiv(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      const baseUrl = this.providers.get('biorxiv')!.baseUrl;
      const url = `${baseUrl}/posts/${query || 'biology'}/0/${limit}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`bioRxiv API error: ${response.status}`);
      }

      const data = await response.json();
      return (data.collection || []).map((post: any) => ({
        id: post.doi,
        title: post.title,
        authors: post.authors?.map((a: any) => a.name) || [],
        abstract: post.abstract,
        source: 'biorxiv',
        publishedAt: post.posted,
        externalUrl: post.link,
        pdfUrl: post.link,
        doi: post.doi,
        subjects: [post.category],
        keywords: post.tags || [],
        institution: 'bioRxiv',
        isOpenAccess: true,
        category: 'biology'
      }));
    } catch (error) {
      console.error('Error fetching bioRxiv:', error);
      return [];
    }
  }

  /**
   * Fetch from MIT DSpace
   */
  private async fetchFromMIT(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      // MIT DSpace implementation would go here
      // For now, return mock data
      return [
        {
          id: 'mit_1',
          title: 'Machine Learning Applications in Computer Vision',
          authors: ['MIT Research Team'],
          abstract: 'This paper explores recent advances in machine learning for computer vision applications.',
          source: 'mit',
          publishedAt: new Date().toISOString(),
          externalUrl: 'https://dspace.mit.edu/handle/1721.1/123456',
          institution: 'Massachusetts Institute of Technology',
          isOpenAccess: true,
          category: 'computer-science'
        }
      ];
    } catch (error) {
      console.error('Error fetching MIT:', error);
      return [];
    }
  }

  /**
   * Fetch from Stanford Digital Repository
   */
  private async fetchFromStanford(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      // Stanford implementation would go here
      return [];
    } catch (error) {
      console.error('Error fetching Stanford:', error);
      return [];
    }
  }

  /**
   * Fetch from Harvard DASH
   */
  private async fetchFromHarvard(query?: string, category?: string, limit: number = 20): Promise<AcademicPaper[]> {
    try {
      // Harvard implementation would go here
      return [];
    } catch (error) {
      console.error('Error fetching Harvard:', error);
      return [];
    }
  }

  /**
   * Parse arXiv XML response
   */
  private parseArxivXML(xmlText: string): AcademicPaper[] {
    const papers: AcademicPaper[] = [];
    
    const entryMatches = xmlText.matchAll(/<entry>(.*?)<\/entry>/gs);
    
    for (const match of entryMatches) {
      const entryXml = match[1];
      const title = this.extractXMLTag(entryXml, 'title');
      const summary = this.extractXMLTag(entryXml, 'summary');
      const published = this.extractXMLTag(entryXml, 'published');
      const link = this.extractXMLTag(entryXml, 'link');
      const authors = this.extractXMLTag(entryXml, 'author');
      const categories = this.extractXMLTag(entryXml, 'category');
      
      if (title && link) {
        papers.push({
          id: link.split('/').pop() || '',
          title: this.cleanHTML(title),
          authors: authors ? [this.cleanHTML(authors)] : [],
          abstract: this.cleanHTML(summary),
          source: 'arxiv',
          publishedAt: published,
          externalUrl: link,
          pdfUrl: link.replace('/abs/', '/pdf/') + '.pdf',
          subjects: categories ? [categories] : [],
          institution: 'arXiv',
          isOpenAccess: true,
          category: this.categorizePaper(categories ? [categories] : [])
        });
      }
    }
    
    return papers;
  }

  /**
   * Parse PubMed XML response
   */
  private parsePubMedXML(xmlText: string): AcademicPaper[] {
    const papers: AcademicPaper[] = [];
    
    const articleMatches = xmlText.matchAll(/<PubmedArticle>(.*?)<\/PubmedArticle>/gs);
    
    for (const match of articleMatches) {
      const articleXml = match[1];
      const title = this.extractXMLTag(articleXml, 'ArticleTitle');
      const abstract = this.extractXMLTag(articleXml, 'AbstractText');
      const authors = this.extractXMLTag(articleXml, 'AuthorList');
      const journal = this.extractXMLTag(articleXml, 'Title');
      const pubDate = this.extractXMLTag(articleXml, 'PubDate');
      
      if (title) {
        papers.push({
          id: `pubmed_${Date.now()}_${Math.random()}`,
          title: this.cleanHTML(title),
          authors: authors ? [this.cleanHTML(authors)] : [],
          abstract: this.cleanHTML(abstract),
          source: 'pubmed',
          publishedAt: pubDate,
          externalUrl: `https://pubmed.ncbi.nlm.nih.gov/`,
          journal: this.cleanHTML(journal),
          institution: 'PubMed',
          isOpenAccess: false,
          category: 'medicine'
        });
      }
    }
    
    return papers;
  }

  /**
   * Extract XML tag content
   */
  private extractXMLTag(xml: string, tag: string): string | undefined {
    const regex = new RegExp(`<${tag}[^>]*>(.*?)<\/${tag}>`, 's');
    const match = xml.match(regex);
    return match ? match[1].trim() : undefined;
  }

  /**
   * Clean HTML tags
   */
  private cleanHTML(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ').trim();
  }

  /**
   * Categorize paper by subjects
   */
  private categorizePaper(subjects?: string[]): AcademicPaper['category'] {
    if (!subjects) return 'other';
    
    const subjectStr = subjects.join(' ').toLowerCase();
    
    if (subjectStr.includes('computer') || subjectStr.includes('cs.')) return 'computer-science';
    if (subjectStr.includes('physics') || subjectStr.includes('cond-mat')) return 'physics';
    if (subjectStr.includes('math') || subjectStr.includes('quant-ph')) return 'mathematics';
    if (subjectStr.includes('biology') || subjectStr.includes('q-bio')) return 'biology';
    if (subjectStr.includes('medicine') || subjectStr.includes('med')) return 'medicine';
    if (subjectStr.includes('economics') || subjectStr.includes('econ')) return 'economics';
    if (subjectStr.includes('psychology') || subjectStr.includes('q-psy')) return 'psychology';
    if (subjectStr.includes('engineering') || subjectStr.includes('eng')) return 'engineering';
    
    return 'other';
  }

  /**
   * Remove duplicate papers
   */
  private removeDuplicatePapers(papers: AcademicPaper[]): AcademicPaper[] {
    const seen = new Set<string>();
    return papers.filter(paper => {
      if (seen.has(paper.id)) return false;
      seen.add(paper.id);
      return true;
    });
  }

  /**
   * Get papers by category
   */
  public async getPapersByCategory(category: string, limit: number = 20): Promise<AcademicPaper[]> {
    const result = await this.searchPapers(undefined, category, undefined, limit);
    return result.papers.filter(paper => paper.category === category);
  }

  /**
   * Get papers by institution
   */
  public async getPapersByInstitution(institution: string, limit: number = 20): Promise<AcademicPaper[]> {
    const result = await this.searchPapers(undefined, undefined, institution, limit);
    return result.papers.filter(paper => 
      paper.institution?.toLowerCase().includes(institution.toLowerCase())
    );
  }

  /**
   * Enable/disable provider
   */
  public setProviderEnabled(provider: string, enabled: boolean): void {
    const providerConfig = this.providers.get(provider);
    if (providerConfig) {
      providerConfig.enabled = enabled;
    }
  }

  /**
   * Get all providers
   */
  public getAllProviders(): PapersProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default PapersService;
