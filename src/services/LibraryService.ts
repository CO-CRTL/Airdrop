import Constants from 'expo-constants';

export interface BookItem {
  id: string;
  title: string;
  authors?: string[];
  description?: string;
  source: 'google_books' | 'open_library' | 'gutenberg' | 'internet_archive' | 'loc' | 'hathitrust' | 'springer' | 'doab';
  publishedAt?: string;
  thumbnailUrl?: string;
  externalUrl: string;
  isOpenAccess?: boolean;
  language?: string;
  subjects?: string[];
  isbn?: string;
  pageCount?: number;
  publisher?: string;
  category?: 'fiction' | 'nonfiction' | 'academic' | 'religious' | 'technical' | 'biography' | 'history' | 'science' | 'philosophy';
  religion?: 'christianity' | 'islam' | 'judaism' | 'buddhism' | 'hinduism' | 'sikhism' | 'taoism' | 'confucianism' | 'other';
}

export interface AcademicPaper {
  id: string;
  title: string;
  authors?: string[];
  abstract?: string;
  source: 'arxiv' | 'mit' | 'stanford' | 'harvard' | 'cambridge' | 'oxford' | 'springer' | 'ieee' | 'acm';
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
}

export interface LibrarySearchResult {
  books: BookItem[];
  papers: AcademicPaper[];
  total: number;
  providers: { [provider: string]: number };
}

export interface LibraryProvider {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  rateLimit: number;
  type: 'books' | 'papers' | 'both';
}

class LibraryService {
  private static instance: LibraryService;
  private providers: Map<string, LibraryProvider> = new Map();
  private apiKeys: Map<string, string> = new Map();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  private constructor() {
    this.initializeProviders();
    this.loadApiKeys();
  }

  public static getInstance(): LibraryService {
    if (!LibraryService.instance) {
      LibraryService.instance = new LibraryService();
    }
    return LibraryService.instance;
  }

  /**
   * Initialize library providers
   */
  private initializeProviders(): void {
    // Book APIs
    this.providers.set('google_books', {
      id: 'google_books',
      name: 'Google Books',
      enabled: true,
      rateLimit: 100,
      type: 'books'
    });

    this.providers.set('open_library', {
      id: 'open_library',
      name: 'Open Library',
      enabled: true,
      rateLimit: 100,
      type: 'books'
    });

    this.providers.set('gutenberg', {
      id: 'gutenberg',
      name: 'Project Gutenberg',
      enabled: true,
      rateLimit: 100,
      type: 'books'
    });

    this.providers.set('library_of_congress', {
      id: 'library_of_congress',
      name: 'Library of Congress',
      enabled: true,
      rateLimit: 60,
      type: 'books'
    });

    this.providers.set('hathitrust', {
      id: 'hathitrust',
      name: 'HathiTrust',
      enabled: true,
      rateLimit: 60,
      type: 'books'
    });

    // Academic Paper APIs
    this.providers.set('arxiv', {
      id: 'arxiv',
      name: 'arXiv',
      enabled: true,
      rateLimit: 100,
      type: 'papers'
    });

    this.providers.set('springer', {
      id: 'springer',
      name: 'Springer Open',
      enabled: true,
      rateLimit: 60,
      type: 'both'
    });

    this.providers.set('doab', {
      id: 'doab',
      name: 'Directory of Open Access Books',
      enabled: true,
      rateLimit: 60,
      type: 'books'
    });
  }

  /**
   * Load API keys from environment
   */
  private loadApiKeys(): void {
    const googleBooksKey = Constants.expoConfig?.extra?.GOOGLE_API_KEY || process.env.GOOGLE_API_KEY;
    const springerKey = Constants.expoConfig?.extra?.SPRINGER_API_KEY;

    if (googleBooksKey) this.apiKeys.set('google_books', googleBooksKey);
    if (springerKey) this.apiKeys.set('springer', springerKey);
  }

  /**
   * Search books and papers
   */
  public async searchLibrary(
    query?: string,
    category?: 'books' | 'papers' | 'all',
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<LibrarySearchResult> {
    const enabledProviders = Array.from(this.providers.entries())
      .filter(([_, config]) => config.enabled)
      .map(([key, _]) => key);

    if (enabledProviders.length === 0) {
      return { books: [], papers: [], total: 0, providers: {} };
    }

    // Filter providers by category
    let providersToUse = enabledProviders;
    if (category === 'books') {
      providersToUse = providersToUse.filter(p => 
        this.providers.get(p)?.type === 'books' || this.providers.get(p)?.type === 'both'
      );
    } else if (category === 'papers') {
      providersToUse = providersToUse.filter(p => 
        this.providers.get(p)?.type === 'papers' || this.providers.get(p)?.type === 'both'
      );
    }

    try {
      const searchPromises = providersToUse.map(provider =>
        this.searchProvider(provider, query, genre, religion, limit)
      );

      const results = await Promise.allSettled(searchPromises);
      const allBooks: BookItem[] = [];
      const allPapers: AcademicPaper[] = [];
      const providers: { [provider: string]: number } = {};

      // Process results
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          const provider = providersToUse[index];
          const providerConfig = this.providers.get(provider);
          
          if (providerConfig?.type === 'books' || providerConfig?.type === 'both') {
            allBooks.push(...result.value.books || []);
            providers[provider] = (result.value.books || []).length;
          }
          
          if (providerConfig?.type === 'papers' || providerConfig?.type === 'both') {
            allPapers.push(...result.value.papers || []);
            providers[provider] = (providers[provider] || 0) + (result.value.papers || []).length;
          }
        }
      });

      // Remove duplicates
      const uniqueBooks = this.removeDuplicateBooks(allBooks);
      const uniquePapers = this.removeDuplicatePapers(allPapers);

      return {
        books: uniqueBooks.slice(0, limit),
        papers: uniquePapers.slice(0, limit),
        total: uniqueBooks.length + uniquePapers.length,
        providers
      };
    } catch (error) {
      console.error('Error searching library:', error);
      return { books: [], papers: [], total: 0, providers: {} };
    }
  }

  /**
   * Search individual provider
   */
  private async searchProvider(
    provider: string,
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books?: BookItem[]; papers?: AcademicPaper[] }> {
    const cacheKey = `${provider}_${query || 'all'}_${genre || 'all'}_${religion || 'all'}_${limit}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    switch (provider) {
      case 'google_books':
        return await this.fetchFromGoogleBooks(query, genre, religion, limit);
      case 'open_library':
        return await this.fetchFromOpenLibrary(query, genre, religion, limit);
      case 'gutenberg':
        return await this.fetchFromGutenberg(query, genre, religion, limit);
      case 'library_of_congress':
        return await this.fetchFromLibraryOfCongress(query, genre, religion, limit);
      case 'hathitrust':
        return await this.fetchFromHathiTrust(query, genre, religion, limit);
      case 'arxiv':
        return await this.fetchFromArxiv(query, limit);
      case 'springer':
        return await this.fetchFromSpringer(query, limit);
      case 'doab':
        return await this.fetchFromDOAB(query, genre, religion, limit);
      default:
        return {};
    }
  }

  /**
   * Fetch from Google Books API
   */
  private async fetchFromGoogleBooks(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    const apiKey = this.apiKeys.get('google_books');
    if (!apiKey) {
      console.warn('Google Books API key not set');
      return { books: [] };
    }

    try {
      let searchQuery = query || 'books';
      if (genre) searchQuery += ` subject:${genre}`;
      if (religion) searchQuery += ` subject:${religion}`;

      const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchQuery)}&maxResults=${limit}&key=${apiKey}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Google Books API error: ${response.status}`);
      }

      const data = await response.json();
      const books: BookItem[] = (data.items || []).map((item: any) => {
        const volumeInfo = item.volumeInfo || {};
        return {
          id: item.id,
          title: volumeInfo.title || 'Unknown Title',
          authors: volumeInfo.authors || [],
          description: volumeInfo.description,
          source: 'google_books',
          publishedAt: volumeInfo.publishedDate,
          thumbnailUrl: volumeInfo.imageLinks?.thumbnail,
          externalUrl: volumeInfo.infoLink || volumeInfo.previewLink,
          isOpenAccess: volumeInfo.accessInfo?.pdf?.isAvailable || false,
          language: volumeInfo.language,
          subjects: volumeInfo.categories,
          isbn: volumeInfo.industryIdentifiers?.[0]?.identifier,
          pageCount: volumeInfo.pageCount,
          publisher: volumeInfo.publisher,
          category: this.categorizeBook(volumeInfo.categories),
          religion: this.categorizeReligion(volumeInfo.categories)
        };
      });

      return { books };
    } catch (error) {
      console.error('Error fetching Google Books:', error);
      return { books: [] };
    }
  }

  /**
   * Fetch from Open Library API
   */
  private async fetchFromOpenLibrary(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    try {
      let searchQuery = query || 'books';
      if (genre) searchQuery += ` subject:${genre}`;
      if (religion) searchQuery += ` subject:${religion}`;

      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Open Library API error: ${response.status}`);
      }

      const data = await response.json();
      const books: BookItem[] = (data.docs || []).map((doc: any) => ({
        id: doc.key,
        title: doc.title || 'Unknown Title',
        authors: doc.author_name || [],
        description: doc.first_sentence?.[0],
        source: 'open_library',
        publishedAt: doc.first_publish_year?.toString(),
        thumbnailUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : undefined,
        externalUrl: `https://openlibrary.org${doc.key}`,
        isOpenAccess: true,
        language: doc.language?.[0],
        subjects: doc.subject,
        isbn: doc.isbn?.[0],
        publisher: doc.publisher?.[0],
        category: this.categorizeBook(doc.subject),
        religion: this.categorizeReligion(doc.subject)
      }));

      return { books };
    } catch (error) {
      console.error('Error fetching Open Library:', error);
      return { books: [] };
    }
  }

  /**
   * Fetch from Project Gutenberg
   */
  private async fetchFromGutenberg(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    try {
      // Project Gutenberg doesn't have a public API, so we'll use their catalog
      // This is a simplified implementation - in production, you'd parse their catalog files
      const mockBooks: BookItem[] = [
        {
          id: 'gutenberg_1',
          title: 'The Complete Works of William Shakespeare',
          authors: ['William Shakespeare'],
          description: 'Complete collection of Shakespeare\'s plays and sonnets',
          source: 'gutenberg',
          publishedAt: '1600',
          externalUrl: 'https://www.gutenberg.org/ebooks/100',
          isOpenAccess: true,
          category: 'fiction',
          religion: undefined
        },
        {
          id: 'gutenberg_2',
          title: 'The Bible (King James Version)',
          authors: ['Various'],
          description: 'The Holy Bible, King James Version',
          source: 'gutenberg',
          publishedAt: '1611',
          externalUrl: 'https://www.gutenberg.org/ebooks/10',
          isOpenAccess: true,
          category: 'religious',
          religion: 'christianity'
        }
      ];

      return { books: mockBooks.slice(0, limit) };
    } catch (error) {
      console.error('Error fetching Gutenberg:', error);
      return { books: [] };
    }
  }

  /**
   * Fetch from Library of Congress
   */
  private async fetchFromLibraryOfCongress(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    try {
      const searchQuery = query || 'books';
      const url = `https://www.loc.gov/books/?q=${encodeURIComponent(searchQuery)}&fo=json&c=100`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Library of Congress API error: ${response.status}`);
      }

      const data = await response.json();
      const books: BookItem[] = (data.results || []).slice(0, limit).map((item: any) => ({
        id: item.id,
        title: item.title || 'Unknown Title',
        authors: item.creator || [],
        description: item.description?.[0],
        source: 'loc',
        publishedAt: item.date,
        externalUrl: item.url,
        isOpenAccess: true,
        category: this.categorizeBook(item.subject),
        religion: this.categorizeReligion(item.subject)
      }));

      return { books };
    } catch (error) {
      console.error('Error fetching Library of Congress:', error);
      return { books: [] };
    }
  }

  /**
   * Fetch from HathiTrust
   */
  private async fetchFromHathiTrust(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    try {
      // HathiTrust API implementation would go here
      // For now, return empty results
      return { books: [] };
    } catch (error) {
      console.error('Error fetching HathiTrust:', error);
      return { books: [] };
    }
  }

  /**
   * Fetch from arXiv
   */
  private async fetchFromArxiv(query?: string, limit: number = 20): Promise<{ papers: AcademicPaper[] }> {
    try {
      const searchQuery = query || 'computer science';
      const url = `http://export.arxiv.org/api/query?search_query=${encodeURIComponent(searchQuery)}&start=0&max_results=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`arXiv API error: ${response.status}`);
      }

      const xmlText = await response.text();
      // Parse XML response (simplified - would use proper XML parser in production)
      const papers: AcademicPaper[] = this.parseArxivXML(xmlText);

      return { papers };
    } catch (error) {
      console.error('Error fetching arXiv:', error);
      return { papers: [] };
    }
  }

  /**
   * Fetch from Springer Open
   */
  private async fetchFromSpringer(query?: string, limit: number = 20): Promise<{ papers: AcademicPaper[] }> {
    try {
      const apiKey = this.apiKeys.get('springer');
      if (!apiKey) {
        console.warn('Springer API key not set');
        return { papers: [] };
      }

      const searchQuery = query || 'computer science';
      const url = `https://api.springernature.com/meta/v2/json?q=${encodeURIComponent(searchQuery)}&api_key=${apiKey}&p=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Springer API error: ${response.status}`);
      }

      const data = await response.json();
      const papers: AcademicPaper[] = (data.records || []).map((record: any) => ({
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
        isOpenAccess: true
      }));

      return { papers };
    } catch (error) {
      console.error('Error fetching Springer:', error);
      return { papers: [] };
    }
  }

  /**
   * Fetch from Directory of Open Access Books
   */
  private async fetchFromDOAB(
    query?: string,
    genre?: string,
    religion?: string,
    limit: number = 20
  ): Promise<{ books: BookItem[] }> {
    try {
      // DOAB API implementation would go here
      return { books: [] };
    } catch (error) {
      console.error('Error fetching DOAB:', error);
      return { books: [] };
    }
  }

  /**
   * Parse arXiv XML response
   */
  private parseArxivXML(xmlText: string): AcademicPaper[] {
    // Simplified XML parsing - would use proper XML parser in production
    const papers: AcademicPaper[] = [];
    
    // Extract entries from XML
    const entryMatches = xmlText.matchAll(/<entry>(.*?)<\/entry>/gs);
    
    for (const match of entryMatches) {
      const entryXml = match[1];
      const title = this.extractXMLTag(entryXml, 'title');
      const summary = this.extractXMLTag(entryXml, 'summary');
      const published = this.extractXMLTag(entryXml, 'published');
      const link = this.extractXMLTag(entryXml, 'link');
      
      if (title && link) {
        papers.push({
          id: link.split('/').pop() || '',
          title: this.cleanHTML(title),
          abstract: this.cleanHTML(summary),
          source: 'arxiv',
          publishedAt: published,
          externalUrl: link,
          pdfUrl: link.replace('/abs/', '/pdf/') + '.pdf',
          isOpenAccess: true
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
   * Categorize book by subjects
   */
  private categorizeBook(subjects?: string[]): BookItem['category'] {
    if (!subjects) return 'nonfiction';
    
    const subjectStr = subjects.join(' ').toLowerCase();
    
    if (subjectStr.includes('fiction') || subjectStr.includes('novel')) return 'fiction';
    if (subjectStr.includes('religion') || subjectStr.includes('bible') || subjectStr.includes('quran')) return 'religious';
    if (subjectStr.includes('science') || subjectStr.includes('technology')) return 'science';
    if (subjectStr.includes('philosophy')) return 'philosophy';
    if (subjectStr.includes('history')) return 'history';
    if (subjectStr.includes('biography')) return 'biography';
    
    return 'nonfiction';
  }

  /**
   * Categorize religion by subjects
   */
  private categorizeReligion(subjects?: string[]): BookItem['religion'] {
    if (!subjects) return undefined;
    
    const subjectStr = subjects.join(' ').toLowerCase();
    
    if (subjectStr.includes('christian') || subjectStr.includes('bible')) return 'christianity';
    if (subjectStr.includes('islam') || subjectStr.includes('quran')) return 'islam';
    if (subjectStr.includes('jewish') || subjectStr.includes('judaism')) return 'judaism';
    if (subjectStr.includes('buddhist') || subjectStr.includes('buddhism')) return 'buddhism';
    if (subjectStr.includes('hindu') || subjectStr.includes('hinduism')) return 'hinduism';
    if (subjectStr.includes('sikh') || subjectStr.includes('sikhism')) return 'sikhism';
    if (subjectStr.includes('tao') || subjectStr.includes('taoism')) return 'taoism';
    if (subjectStr.includes('confucian') || subjectStr.includes('confucianism')) return 'confucianism';
    
    return undefined;
  }

  /**
   * Remove duplicate books
   */
  private removeDuplicateBooks(books: BookItem[]): BookItem[] {
    const seen = new Set<string>();
    return books.filter(book => {
      const key = book.title + book.authors?.join(',');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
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
   * Get religious content by religion
   */
  public async getReligiousContent(religion: string, limit: number = 20): Promise<BookItem[]> {
    const result = await this.searchLibrary(undefined, 'books', undefined, religion, limit);
    return result.books.filter(book => book.religion === religion);
  }

  /**
   * Get university papers
   */
  public async getUniversityPapers(university: string, limit: number = 20): Promise<AcademicPaper[]> {
    const result = await this.searchLibrary(university, 'papers', undefined, undefined, limit);
    return result.papers.filter(paper => 
      paper.institution?.toLowerCase().includes(university.toLowerCase())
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
  public getAllProviders(): LibraryProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default LibraryService;
