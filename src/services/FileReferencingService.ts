import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export interface UserFile {
  id: string;
  name: string;
  type: 'document' | 'image' | 'video' | 'audio' | 'code' | 'data' | 'other';
  size: number;
  lastModified: number;
  content?: string;
  metadata?: Record<string, any>;
  tags: string[];
  isPublic: boolean;
  oauthProvider?: string;
}

export interface FileSearchResult {
  files: UserFile[];
  totalCount: number;
  searchTime: number;
  suggestions: string[];
}

export interface ClaudeFileContext {
  relevantFiles: UserFile[];
  fileSummaries: Record<string, string>;
  crossReferences: Record<string, string[]>;
  recommendations: string[];
}

class FileReferencingService {
  private static instance: FileReferencingService;
  private userFiles = new Map<string, UserFile[]>();
  private fileIndex = new Map<string, string[]>(); // word -> file IDs

  public static getInstance(): FileReferencingService {
    if (!FileReferencingService.instance) {
      FileReferencingService.instance = new FileReferencingService();
    }
    return FileReferencingService.instance;
  }

  /**
   * Add a file to user's collection
   */
  public async addFile(
    userId: string,
    file: Omit<UserFile, 'id' | 'lastModified'>
  ): Promise<{ success: boolean; fileId?: string; error?: string }> {
    try {
      const fileId = this.generateFileId();
      const userFile: UserFile = {
        ...file,
        id: fileId,
        lastModified: Date.now()
      };

      // Get existing files
      const existingFiles = await this.getUserFiles(userId);
      const updatedFiles = [...existingFiles, userFile];
      
      // Store files
      await this.storeUserFiles(userId, updatedFiles);
      
      // Update search index
      await this.updateFileIndex(userId, userFile);
      
      return {
        success: true,
        fileId
      };
    } catch (error) {
      console.error('Error adding file:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add file'
      };
    }
  }

  /**
   * Get all files for a user
   */
  public async getUserFiles(userId: string): Promise<UserFile[]> {
    try {
      const stored = await AsyncStorage.getItem(`user_files_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting user files:', error);
      return [];
    }
  }

  /**
   * Search files by query
   */
  public async searchFiles(
    userId: string,
    query: string,
    filters?: {
      types?: string[];
      tags?: string[];
      oauthProvider?: string;
    }
  ): Promise<FileSearchResult> {
    try {
      const startTime = Date.now();
      const allFiles = await this.getUserFiles(userId);
      
      // Filter by type and provider
      let filteredFiles = allFiles;
      
      if (filters?.types && filters.types.length > 0) {
        filteredFiles = filteredFiles.filter(file => 
          filters.types!.includes(file.type)
        );
      }
      
      if (filters?.oauthProvider) {
        filteredFiles = filteredFiles.filter(file => 
          file.oauthProvider === filters.oauthProvider
        );
      }
      
      if (filters?.tags && filters.tags.length > 0) {
        filteredFiles = filteredFiles.filter(file => 
          filters.tags!.some(tag => file.tags.includes(tag))
        );
      }

      // Search by query
      const queryWords = query.toLowerCase().split(' ').filter(word => word.length > 2);
      const matchingFiles = filteredFiles.filter(file => {
        const searchableText = [
          file.name,
          file.content || '',
          ...file.tags,
          ...Object.values(file.metadata || {})
        ].join(' ').toLowerCase();
        
        return queryWords.some(word => searchableText.includes(word));
      });

      // Sort by relevance
      const sortedFiles = this.sortFilesByRelevance(matchingFiles, query);
      
      // Generate suggestions
      const suggestions = this.generateSearchSuggestions(sortedFiles, query);
      
      return {
        files: sortedFiles,
        totalCount: matchingFiles.length,
        searchTime: Date.now() - startTime,
        suggestions
      };
    } catch (error) {
      console.error('Error searching files:', error);
      return {
        files: [],
        totalCount: 0,
        searchTime: 0,
        suggestions: []
      };
    }
  }

  /**
   * Get file context for Claude
   */
  public async getClaudeFileContext(
    userId: string,
    query: string,
    maxFiles: number = 5
  ): Promise<ClaudeFileContext> {
    try {
      // Search for relevant files
      const searchResult = await this.searchFiles(userId, query);
      const relevantFiles = searchResult.files.slice(0, maxFiles);
      
      // Generate file summaries
      const fileSummaries: Record<string, string> = {};
      for (const file of relevantFiles) {
        fileSummaries[file.id] = await this.generateFileSummary(file);
      }
      
      // Find cross-references
      const crossReferences: Record<string, string[]> = {};
      for (const file of relevantFiles) {
        crossReferences[file.id] = await this.findCrossReferences(file, relevantFiles);
      }
      
      // Generate recommendations
      const recommendations = await this.generateFileRecommendations(relevantFiles, query);
      
      return {
        relevantFiles,
        fileSummaries,
        crossReferences,
        recommendations
      };
    } catch (error) {
      console.error('Error getting Claude file context:', error);
      return {
        relevantFiles: [],
        fileSummaries: {},
        crossReferences: {},
        recommendations: []
      };
    }
  }

  /**
   * Get files by OAuth provider
   */
  public async getFilesByOAuthProvider(
    userId: string,
    provider: string
  ): Promise<UserFile[]> {
    try {
      const allFiles = await this.getUserFiles(userId);
      return allFiles.filter(file => file.oauthProvider === provider);
    } catch (error) {
      console.error('Error getting files by OAuth provider:', error);
      return [];
    }
  }

  /**
   * Add files from OAuth provider
   */
  public async addOAuthFiles(
    userId: string,
    provider: string,
    files: Omit<UserFile, 'id' | 'lastModified' | 'oauthProvider'>[]
  ): Promise<{ success: boolean; addedCount: number; error?: string }> {
    try {
      let addedCount = 0;
      
      for (const file of files) {
        const result = await this.addFile(userId, {
          ...file,
          oauthProvider: provider
        });
        
        if (result.success) {
          addedCount++;
        }
      }
      
      return {
        success: true,
        addedCount
      };
    } catch (error) {
      console.error('Error adding OAuth files:', error);
      return {
        success: false,
        addedCount: 0,
        error: error instanceof Error ? error.message : 'Failed to add OAuth files'
      };
    }
  }

  /**
   * Sync files from OAuth providers
   */
  public async syncOAuthFiles(
    userId: string,
    providers: string[]
  ): Promise<{ success: boolean; syncedCount: number; error?: string }> {
    try {
      let totalSynced = 0;
      
      for (const provider of providers) {
        const files = await this.fetchFilesFromProvider(provider);
        if (files.length > 0) {
          const result = await this.addOAuthFiles(userId, provider, files);
          if (result.success) {
            totalSynced += result.addedCount;
          }
        }
      }
      
      return {
        success: true,
        syncedCount: totalSynced
      };
    } catch (error) {
      console.error('Error syncing OAuth files:', error);
      return {
        success: false,
        syncedCount: 0,
        error: error instanceof Error ? error.message : 'Failed to sync OAuth files'
      };
    }
  }

  /**
   * Private helper methods
   */
  private async storeUserFiles(userId: string, files: UserFile[]): Promise<void> {
    await AsyncStorage.setItem(`user_files_${userId}`, JSON.stringify(files));
    this.userFiles.set(userId, files);
  }

  private async updateFileIndex(userId: string, file: UserFile): Promise<void> {
    const words = this.extractWords(file);
    for (const word of words) {
      const existing = this.fileIndex.get(word) || [];
      if (!existing.includes(file.id)) {
        this.fileIndex.set(word, [...existing, file.id]);
      }
    }
  }

  private extractWords(file: UserFile): string[] {
    const text = [
      file.name,
      file.content || '',
      ...file.tags,
      ...Object.values(file.metadata || {})
    ].join(' ').toLowerCase();
    
    return text.split(/\W+/).filter(word => word.length > 2);
  }

  private sortFilesByRelevance(files: UserFile[], query: string): UserFile[] {
    const queryWords = query.toLowerCase().split(' ');
    
    return files.sort((a, b) => {
      const aScore = this.calculateRelevanceScore(a, queryWords);
      const bScore = this.calculateRelevanceScore(b, queryWords);
      return bScore - aScore;
    });
  }

  private calculateRelevanceScore(file: UserFile, queryWords: string[]): number {
    let score = 0;
    const searchableText = [
      file.name,
      file.content || '',
      ...file.tags
    ].join(' ').toLowerCase();
    
    for (const word of queryWords) {
      if (file.name.toLowerCase().includes(word)) {
        score += 3; // Name matches are most important
      }
      if (searchableText.includes(word)) {
        score += 1;
      }
      if (file.tags.some(tag => tag.toLowerCase().includes(word))) {
        score += 2; // Tag matches are important
      }
    }
    
    return score;
  }

  private generateSearchSuggestions(files: UserFile[], query: string): string[] {
    const suggestions = new Set<string>();
    
    // Add file types
    files.forEach(file => {
      suggestions.add(`Search ${file.type} files`);
    });
    
    // Add tags
    files.forEach(file => {
      file.tags.forEach(tag => {
        if (tag.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(`Files tagged with "${tag}"`);
        }
      });
    });
    
    return Array.from(suggestions).slice(0, 5);
  }

  private async generateFileSummary(file: UserFile): Promise<string> {
    // This would use AI to generate summaries
    // For now, return a basic summary
    return `File: ${file.name} (${file.type}, ${this.formatFileSize(file.size)})`;
  }

  private async findCrossReferences(file: UserFile, allFiles: UserFile[]): Promise<string[]> {
    const references: string[] = [];
    
    for (const otherFile of allFiles) {
      if (otherFile.id === file.id) continue;
      
      // Check for name similarities
      if (this.calculateSimilarity(file.name, otherFile.name) > 0.3) {
        references.push(otherFile.id);
      }
      
      // Check for tag overlaps
      const commonTags = file.tags.filter(tag => otherFile.tags.includes(tag));
      if (commonTags.length > 0) {
        references.push(otherFile.id);
      }
    }
    
    return references;
  }

  private async generateFileRecommendations(
    files: UserFile[],
    query: string
  ): Promise<string[]> {
    const recommendations: string[] = [];
    
    if (files.length > 0) {
      recommendations.push(`Found ${files.length} relevant files`);
      
      const types = [...new Set(files.map(f => f.type))];
      if (types.length > 1) {
        recommendations.push(`Files span multiple types: ${types.join(', ')}`);
      }
      
      const providers = [...new Set(files.map(f => f.oauthProvider).filter(Boolean))];
      if (providers.length > 0) {
        recommendations.push(`Files from: ${providers.join(', ')}`);
      }
    }
    
    return recommendations;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  private formatFileSize(bytes: number): string {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  private generateFileId(): string {
    return 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private async fetchFilesFromProvider(provider: string): Promise<Omit<UserFile, 'id' | 'lastModified' | 'oauthProvider'>[]> {
    // This would integrate with actual OAuth provider APIs
    // For now, return mock data
    return [
      {
        name: `Sample document from ${provider}`,
        type: 'document',
        size: 1024,
        content: `Content from ${provider}`,
        tags: [provider, 'sample'],
        isPublic: false
      }
    ];
  }
}

export default FileReferencingService;
