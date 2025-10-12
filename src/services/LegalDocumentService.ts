import { LEGAL_DOCUMENT_URLS } from '../constants/legalDocuments';

export interface LegalDocumentVersion {
  current: string;
  versions: string[];
  lastUpdated: string;
}

export interface LegalDocumentVersions {
  'privacy-policy': LegalDocumentVersion;
  'terms-of-service': LegalDocumentVersion;
  'licensing-agreement': LegalDocumentVersion;
}

export type LegalDocumentType = 'privacy-policy' | 'terms-of-service' | 'licensing-agreement';

class LegalDocumentService {
  private static instance: LegalDocumentService;
  private cache: Map<string, string> = new Map();
  private versionsCache: LegalDocumentVersions | null = null;
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  public static getInstance(): LegalDocumentService {
    if (!LegalDocumentService.instance) {
      LegalDocumentService.instance = new LegalDocumentService();
    }
    return LegalDocumentService.instance;
  }

  /**
   * Get the current version of a legal document
   */
  public async getDocument(type: LegalDocumentType): Promise<string> {
    const cacheKey = `document_${type}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      // Fetch from GitHub
      const url = this.getDocumentUrl(type);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch ${type}: ${response.status}`);
      }

      const content = await response.text();
      
      // Cache the content
      this.cache.set(cacheKey, content);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);
      
      return content;
    } catch (error) {
      console.error(`Error fetching ${type}:`, error);
      
      // Fallback to local constants
      return this.getLocalDocument(type);
    }
  }

  /**
   * Get all available versions of legal documents
   */
  public async getVersions(): Promise<LegalDocumentVersions> {
    const cacheKey = 'versions';
    
    // Check cache first
    if (this.isCacheValid(cacheKey) && this.versionsCache) {
      return this.versionsCache;
    }

    try {
      const response = await fetch(LEGAL_DOCUMENT_URLS.VERSIONS_API);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch versions: ${response.status}`);
      }

      const versions = await response.json() as LegalDocumentVersions;
      
      // Cache the versions
      this.versionsCache = versions;
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);
      
      return versions;
    } catch (error) {
      console.error('Error fetching versions:', error);
      
      // Return default versions
      return this.getDefaultVersions();
    }
  }

  /**
   * Get a specific version of a legal document
   */
  public async getDocumentVersion(type: LegalDocumentType, version: string): Promise<string> {
    const cacheKey = `document_${type}_${version}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const url = this.getDocumentVersionUrl(type, version);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch ${type} v${version}: ${response.status}`);
      }

      const content = await response.text();
      
      // Cache the content
      this.cache.set(cacheKey, content);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);
      
      return content;
    } catch (error) {
      console.error(`Error fetching ${type} v${version}:`, error);
      
      // Fallback to current version
      return this.getDocument(type);
    }
  }

  /**
   * Check if a document has been updated
   */
  public async checkForUpdates(): Promise<{ [key in LegalDocumentType]: boolean }> {
    try {
      const versions = await this.getVersions();
      const updates: { [key in LegalDocumentType]: boolean } = {
        'privacy-policy': false,
        'terms-of-service': false,
        'licensing-agreement': false,
      };

      // This is a simplified check - in a real implementation,
      // you'd compare with stored last updated times
      for (const type of Object.keys(versions) as LegalDocumentType[]) {
        const version = versions[type];
        const lastUpdated = new Date(version.lastUpdated);
        const now = new Date();
        
        // Consider it updated if it's newer than 24 hours
        updates[type] = (now.getTime() - lastUpdated.getTime()) < 24 * 60 * 60 * 1000;
      }

      return updates;
    } catch (error) {
      console.error('Error checking for updates:', error);
      return {
        'privacy-policy': false,
        'terms-of-service': false,
        'licensing-agreement': false,
      };
    }
  }

  /**
   * Clear the cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
    this.versionsCache = null;
  }

  /**
   * Get document URL for GitHub
   */
  private getDocumentUrl(type: LegalDocumentType): string {
    switch (type) {
      case 'privacy-policy':
        return LEGAL_DOCUMENT_URLS.PRIVACY_POLICY;
      case 'terms-of-service':
        return LEGAL_DOCUMENT_URLS.TERMS_OF_SERVICE;
      case 'licensing-agreement':
        return LEGAL_DOCUMENT_URLS.LICENSING_AGREEMENT;
      default:
        throw new Error(`Unknown document type: ${type}`);
    }
  }

  /**
   * Get document version URL for GitHub
   */
  private getDocumentVersionUrl(type: LegalDocumentType, version: string): string {
    const baseUrl = 'https://raw.githubusercontent.com/yourusername/cardano-online-legal/main/docs';
    return `${baseUrl}/${type}/${version}.md`;
  }

  /**
   * Get local document content as fallback
   */
  private getLocalDocument(type: LegalDocumentType): string {
    // Import local constants
    const { PRIVACY_POLICY, TERMS_OF_SERVICE } = require('../constants/legalDocuments');
    
    switch (type) {
      case 'privacy-policy':
        return PRIVACY_POLICY;
      case 'terms-of-service':
        return TERMS_OF_SERVICE;
      case 'licensing-agreement':
        // For now, return a placeholder - you'd add this to constants
        return `# Widget and API Licensing Agreement

This document is currently being updated. Please check back later.

For the most current version, please visit our GitHub repository:
https://github.com/yourusername/cardano-online-legal`;
      default:
        throw new Error(`Unknown document type: ${type}`);
    }
  }

  /**
   * Get default versions when API is unavailable
   */
  private getDefaultVersions(): LegalDocumentVersions {
    return {
      'privacy-policy': {
        current: 'v1.1',
        versions: ['v1.0', 'v1.1'],
        lastUpdated: new Date().toISOString(),
      },
      'terms-of-service': {
        current: 'v1.1',
        versions: ['v1.0', 'v1.1'],
        lastUpdated: new Date().toISOString(),
      },
      'licensing-agreement': {
        current: 'v1.0',
        versions: ['v1.0'],
        lastUpdated: new Date().toISOString(),
      },
    };
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }
}

export default LegalDocumentService;
