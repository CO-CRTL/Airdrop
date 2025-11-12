/**
 * Universal File Storage Service
 * Integrates Google Drive, OneDrive, and other storage platforms
 */

export interface UniversalFile {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  type: 'file' | 'folder';
  platform: 'google_drive' | 'onedrive' | 'dropbox' | 'box' | 'filecoin' | 'arweave' | 'native';
  platformFileId: string;
  platformFolderId?: string;
  url: string;
  downloadUrl?: string;
  thumbnailUrl?: string;
  previewUrl?: string;
  isShared: boolean;
  isPublic: boolean;
  permissions: FilePermission[];
  owner: {
    id: string;
    name: string;
    email: string;
    platform: string;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
    platform: string;
  };
  createdAt: Date;
  modifiedAt: Date;
  accessedAt: Date;
  version: number;
  checksum: string;
  tags: string[];
  description?: string;
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  metadata: {
    platformFileId: string;
    platformFolderId?: string;
    platformParentId?: string;
    platformVersion: string;
    platformSize: number;
    platformMimeType: string;
    platformWebViewLink?: string;
    platformWebContentLink?: string;
    platformThumbnailLink?: string;
    platformIconLink?: string;
    platformHasThumbnail: boolean;
    platformIsAppAuthorized: boolean;
    platformOwners: Array<{
      kind: string;
      displayName: string;
      photoLink: string;
      me: boolean;
      permissionId: string;
      emailAddress: string;
    }>;
    platformPermissions: Array<{
      kind: string;
      id: string;
      type: string;
      role: string;
      allowFileDiscovery: boolean;
      displayName?: string;
      emailAddress?: string;
      domain?: string;
    }>;
    platformCapabilities: {
      canAddChildren: boolean;
      canChangeCopyRequiresWriterPermission: boolean;
      canChangeViewersCanCopyContent: boolean;
      canComment: boolean;
      canCopy: boolean;
      canDelete: boolean;
      canDownload: boolean;
      canEdit: boolean;
      canListChildren: boolean;
      canModifyContent: boolean;
      canMoveChildrenWithinDrive: boolean;
      canMoveItemIntoTeamDrive: boolean;
      canMoveItemWithinDrive: boolean;
      canReadRevisions: boolean;
      canRename: boolean;
      canShare: boolean;
      canTrash: boolean;
      canUntrash: boolean;
    };
  };
}

export interface FilePermission {
  id: string;
  type: 'user' | 'group' | 'domain' | 'anyone';
  role: 'owner' | 'organizer' | 'fileOrganizer' | 'writer' | 'commenter' | 'reader';
  emailAddress?: string;
  domain?: string;
  allowFileDiscovery: boolean;
  displayName?: string;
  photoLink?: string;
  expirationTime?: Date;
}

export interface StorageFolder {
  id: string;
  name: string;
  path: string;
  platform: string;
  platformFolderId: string;
  platformParentId?: string;
  isRoot: boolean;
  children: string[]; // File/Folder IDs
  fileCount: number;
  folderCount: number;
  totalSize: number;
  createdAt: Date;
  modifiedAt: Date;
  permissions: FilePermission[];
  owner: {
    id: string;
    name: string;
    email: string;
    platform: string;
  };
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
}

export interface FileSearchResult {
  files: UniversalFile[];
  folders: StorageFolder[];
  totalResults: number;
  nextPageToken?: string;
  platformBreakdown: { [platform: string]: number };
  typeBreakdown: { [type: string]: number };
}

export interface StorageStats {
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  filesByPlatform: { [platform: string]: number };
  filesByType: { [type: string]: number };
  sharedFiles: number;
  publicFiles: number;
  storageUsed: number;
  storageQuota: number;
  storagePercentage: number;
}

export interface StoragePlatform {
  id: string;
  name: string;
  icon: string;
  color: string;
  enabled: boolean;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  storageQuota: number;
  storageUsed: number;
  features: string[];
  supportedFileTypes: string[];
  maxFileSize: number;
  apiEndpoint: string;
  costPerGB?: number; // Cost per GB (fetched from provider APIs)
  speed?: 'fast' | 'medium' | 'slow'; // Upload/download speed
  lastUpdated?: Date; // Last time data was fetched from provider
}

class UniversalFileStorageService {
  private static instance: UniversalFileStorageService;
  private files: Map<string, UniversalFile> = new Map();
  private folders: Map<string, StorageFolder> = new Map();
  private platforms: Map<string, StoragePlatform> = new Map();
  private userFiles: Map<string, string[]> = new Map(); // userId -> fileIds

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): UniversalFileStorageService {
    if (!UniversalFileStorageService.instance) {
      UniversalFileStorageService.instance = new UniversalFileStorageService();
    }
    return UniversalFileStorageService.instance;
  }

  /**
   * Initialize the storage service
   */
  private initializeService(): void {
    console.log('Universal File Storage Service initialized');
    this.initializePlatforms();
    this.createSampleData();
  }

  /**
   * Initialize storage platforms
   */
  private initializePlatforms(): void {
    const platformConfigs = [
      {
        id: 'google_drive',
        name: 'Google Drive',
        icon: '📁',
        color: '#4285F4',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        storageQuota: 15000000000, // 15GB
        storageUsed: 5000000000, // 5GB
        features: ['Collaboration', 'Version History', 'Advanced Search', 'OCR', 'API Access'],
        supportedFileTypes: ['all'],
        maxFileSize: 5000000000, // 5GB
        apiEndpoint: 'https://www.googleapis.com/drive/v3'
      },
      {
        id: 'onedrive',
        name: 'OneDrive',
        icon: '☁️',
        color: '#0078D4',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        storageQuota: 15000000000, // 15GB
        storageUsed: 5000000000, // 5GB
        features: ['Office Integration', 'Version History', 'Advanced Sharing', 'Real-time Collaboration', 'Advanced Search', 'OCR', 'API Access', 'Mobile Sync'],
        supportedFileTypes: ['all'],
        maxFileSize: 100000000000, // 100GB
        apiEndpoint: 'https://graph.microsoft.com/v1.0'
      },
      {
        id: 'dropbox',
        name: 'Dropbox',
        icon: '📦',
        color: '#0061FF',
        enabled: true,
        rank: 'gold',
        trustScore: 85,
        storageQuota: 2000000000, // 2GB
        storageUsed: 800000000, // 800MB
        features: ['Sync', 'Sharing', 'Version History', 'Paper'],
        supportedFileTypes: ['all'],
        maxFileSize: 20000000000, // 20GB
        apiEndpoint: 'https://api.dropboxapi.com/2'
      },
      {
        id: 'box',
        name: 'Box',
        icon: '📋',
        color: '#0061D5',
        enabled: true,
        rank: 'silver',
        trustScore: 80,
        storageQuota: 10000000000, // 10GB
        storageUsed: 2000000000, // 2GB
        features: ['Enterprise Security', 'Workflow', 'Integration', 'Compliance'],
        supportedFileTypes: ['all'],
        maxFileSize: 5000000000, // 5GB
        apiEndpoint: 'https://api.box.com/2.0'
      },
      {
        id: 'filecoin',
        name: 'Filecoin',
        icon: '🗃️',
        color: '#0090FF',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        storageQuota: 10000000000000, // 10TB
        storageUsed: 100000000000, // 100GB
        features: ['Decentralized Storage', 'IPFS Integration', 'Blockchain-Based', 'Redundant Storage', 'Censorship Resistant', 'Global Network', 'Low Cost', 'Open Protocol'],
        supportedFileTypes: ['all'],
        maxFileSize: 100000000000000, // 100TB
        apiEndpoint: 'https://api.filecoin.io'
      },
      {
        id: 'arweave',
        name: 'Arweave',
        icon: '🔷',
        color: '#4B5563',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        storageQuota: 10000000000000, // 10TB
        storageUsed: 100000000000, // 100GB
        features: ['Permanent Storage', 'Blockchain-Based', 'One-Time Payment', 'Censorship Resistant', 'Global Network', 'Immutable', 'Decentralized', 'Open Protocol'],
        supportedFileTypes: ['all'],
        maxFileSize: 100000000000000, // 100TB
        apiEndpoint: 'https://arweave.net'
      },
      {
        id: 'native',
        name: 'Native Storage',
        icon: '💾',
        color: '#10B981',
        enabled: true,
        rank: 'diamond',
        trustScore: 100,
        storageQuota: 100000000000, // 100GB
        storageUsed: 10000000000, // 10GB
        features: ['Full Control', 'No Limits', 'Custom Integration', 'Privacy'],
        supportedFileTypes: ['all'],
        maxFileSize: 1000000000000, // 1TB
        apiEndpoint: 'https://api.universalplatform.com/storage'
      }
    ];

    platformConfigs.forEach(config => {
      this.platforms.set(config.id, config as StoragePlatform);
    });
  }

  /**
   * Create sample data for demonstration
   */
  private createSampleData(): void {
    // Sample folders
    const sampleFolders = [
      {
        id: 'folder_1',
        name: 'Documents',
        path: '/Documents',
        platform: 'google_drive',
        platformFolderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        isRoot: true,
        children: ['file_1', 'file_2', 'folder_2'],
        fileCount: 2,
        folderCount: 1,
        totalSize: 15000000,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        modifiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        permissions: [],
        owner: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'google_drive'
        },
        platformRank: 'diamond',
        trustScore: 95
      },
      {
        id: 'folder_2',
        name: 'Projects',
        path: '/Documents/Projects',
        platform: 'google_drive',
        platformFolderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        platformParentId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        isRoot: false,
        children: ['file_3'],
        fileCount: 1,
        folderCount: 0,
        totalSize: 5000000,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        modifiedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        permissions: [],
        owner: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'google_drive'
        },
        platformRank: 'diamond',
        trustScore: 95
      }
    ];

    sampleFolders.forEach(folder => {
      this.folders.set(folder.id, folder as StorageFolder);
    });

    // Sample files
    const sampleFiles = [
      {
        id: 'file_1',
        name: 'Project Proposal.pdf',
        path: '/Documents/Project Proposal.pdf',
        size: 2500000,
        mimeType: 'application/pdf',
        type: 'file',
        platform: 'google_drive',
        platformFileId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        platformFolderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        url: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
        downloadUrl: 'https://drive.google.com/uc?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        thumbnailUrl: 'https://drive.google.com/thumbnail?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
        previewUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/preview',
        isShared: true,
        isPublic: false,
        permissions: [
          {
            id: 'perm_1',
            type: 'user',
            role: 'writer',
            emailAddress: 'jane@example.com',
            allowFileDiscovery: true,
            displayName: 'Jane Smith'
          }
        ],
        owner: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'google_drive'
        },
        createdBy: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'google_drive'
        },
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        modifiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        accessedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        version: 3,
        checksum: 'sha256:abc123def456',
        tags: ['project', 'proposal', 'important'],
        description: 'Project proposal for the new Universal Platform',
        platformRank: 'diamond',
        trustScore: 95,
        metadata: {
          platformFileId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
          platformFolderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
          platformVersion: '3',
          platformSize: 2500000,
          platformMimeType: 'application/pdf',
          platformWebViewLink: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
          platformWebContentLink: 'https://drive.google.com/uc?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
          platformThumbnailLink: 'https://drive.google.com/thumbnail?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
          platformIconLink: 'https://drive.google.com/thumbnail?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
          platformHasThumbnail: true,
          platformIsAppAuthorized: true,
          platformOwners: [
            {
              kind: 'drive#user',
              displayName: 'John Doe',
              photoLink: 'https://lh3.googleusercontent.com/a/default-user',
              me: true,
              permissionId: '1234567890',
              emailAddress: 'john@example.com'
            }
          ],
          platformPermissions: [
            {
              kind: 'drive#permission',
              id: '1234567890',
              type: 'user',
              role: 'owner',
              allowFileDiscovery: true,
              displayName: 'John Doe',
              emailAddress: 'john@example.com'
            }
          ],
          platformCapabilities: {
            canAddChildren: true,
            canChangeCopyRequiresWriterPermission: true,
            canChangeViewersCanCopyContent: true,
            canComment: true,
            canCopy: true,
            canDelete: true,
            canDownload: true,
            canEdit: true,
            canListChildren: true,
            canModifyContent: true,
            canMoveChildrenWithinDrive: true,
            canMoveItemIntoTeamDrive: true,
            canMoveItemWithinDrive: true,
            canReadRevisions: true,
            canRename: true,
            canShare: true,
            canTrash: true,
            canUntrash: true
          }
        }
      },
      {
        id: 'file_2',
        name: 'Meeting Notes.docx',
        path: '/Documents/Meeting Notes.docx',
        size: 150000,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        type: 'file',
        platform: 'onedrive',
        platformFileId: '01BYE5RZ6QN3ZWBTUFOFD3GSPGOHDJD36',
        platformFolderId: '01BYE5RZ6QN3ZWBTUFOFD3GSPGOHDJD36',
        url: 'https://1drv.ms/w/s!ABC123DEF456',
        downloadUrl: 'https://1drv.ms/w/s!ABC123DEF456',
        thumbnailUrl: 'https://1drv.ms/w/s!ABC123DEF456',
        previewUrl: 'https://1drv.ms/w/s!ABC123DEF456',
        isShared: false,
        isPublic: false,
        permissions: [],
        owner: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'onedrive'
        },
        createdBy: {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          platform: 'onedrive'
        },
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        modifiedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        accessedAt: new Date(Date.now() - 30 * 60 * 1000),
        version: 1,
        checksum: 'sha256:def456ghi789',
        tags: ['meeting', 'notes', 'work'],
        description: 'Notes from the weekly team meeting',
        platformRank: 'platinum',
        trustScore: 90,
        metadata: {
          platformFileId: '01BYE5RZ6QN3ZWBTUFOFD3GSPGOHDJD36',
          platformFolderId: '01BYE5RZ6QN3ZWBTUFOFD3GSPGOHDJD36',
          platformVersion: '1',
          platformSize: 150000,
          platformMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          platformWebViewLink: 'https://1drv.ms/w/s!ABC123DEF456',
          platformWebContentLink: 'https://1drv.ms/w/s!ABC123DEF456',
          platformThumbnailLink: 'https://1drv.ms/w/s!ABC123DEF456',
          platformIconLink: 'https://1drv.ms/w/s!ABC123DEF456',
          platformHasThumbnail: true,
          platformIsAppAuthorized: true,
          platformOwners: [],
          platformPermissions: [],
          platformCapabilities: {
            canAddChildren: false,
            canChangeCopyRequiresWriterPermission: false,
            canChangeViewersCanCopyContent: false,
            canComment: true,
            canCopy: true,
            canDelete: true,
            canDownload: true,
            canEdit: true,
            canListChildren: false,
            canModifyContent: true,
            canMoveChildrenWithinDrive: false,
            canMoveItemIntoTeamDrive: false,
            canMoveItemWithinDrive: true,
            canReadRevisions: true,
            canRename: true,
            canShare: true,
            canTrash: true,
            canUntrash: true
          }
        }
      }
    ];

    sampleFiles.forEach(file => {
      this.files.set(file.id, file as UniversalFile);
    });
  }

  /**
   * Search files across all platforms
   */
  public async searchFiles(
    query: string,
    platforms?: string[],
    fileTypes?: string[],
    folders?: string[],
    userId?: string,
    limit: number = 50
  ): Promise<FileSearchResult> {
    try {
      let filteredFiles = Array.from(this.files.values());
      let filteredFolders = Array.from(this.folders.values());

      // Filter by platforms
      if (platforms && platforms.length > 0) {
        filteredFiles = filteredFiles.filter(file => platforms.includes(file.platform));
        filteredFolders = filteredFolders.filter(folder => platforms.includes(folder.platform));
      }

      // Filter by file types
      if (fileTypes && fileTypes.length > 0) {
        filteredFiles = filteredFiles.filter(file => 
          fileTypes.some(type => file.mimeType.includes(type))
        );
      }

      // Filter by folders
      if (folders && folders.length > 0) {
        filteredFiles = filteredFiles.filter(file => 
          folders.includes(file.platformFolderId || '')
        );
        filteredFolders = filteredFolders.filter(folder => 
          folders.includes(folder.id)
        );
      }

      // Filter by user
      if (userId) {
        filteredFiles = filteredFiles.filter(file => file.owner.id === userId);
        filteredFolders = filteredFolders.filter(folder => folder.owner.id === userId);
      }

      // Search by query
      if (query.trim()) {
        const searchQuery = query.toLowerCase();
        filteredFiles = filteredFiles.filter(file => 
          file.name.toLowerCase().includes(searchQuery) ||
          file.tags.some(tag => tag.toLowerCase().includes(searchQuery)) ||
          file.description?.toLowerCase().includes(searchQuery)
        );
        filteredFolders = filteredFolders.filter(folder => 
          folder.name.toLowerCase().includes(searchQuery)
        );
      }

      // Sort by modified date (newest first)
      filteredFiles.sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
      filteredFolders.sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());

      // Calculate breakdowns
      const platformBreakdown = this.calculatePlatformBreakdown(filteredFiles);
      const typeBreakdown = this.calculateTypeBreakdown(filteredFiles);

      return {
        files: filteredFiles.slice(0, limit),
        folders: filteredFolders.slice(0, limit),
        totalResults: filteredFiles.length + filteredFolders.length,
        platformBreakdown,
        typeBreakdown
      };

    } catch (error) {
      console.error('Search files error:', error);
      throw new Error('Failed to search files');
    }
  }

  /**
   * Upload file to platform
   */
  public async uploadFile(
    file: File,
    platform: string,
    folderId?: string,
    userId: string,
    userName: string,
    userEmail: string
  ): Promise<{
    success: boolean;
    fileId?: string;
    error?: string;
  }> {
    try {
      const platformConfig = this.platforms.get(platform);
      if (!platformConfig || !platformConfig.enabled) {
        return { success: false, error: 'Platform not available' };
      }

      // Check file size
      if (file.size > platformConfig.maxFileSize) {
        return {
          success: false,
          error: `File too large. Maximum size: ${this.formatFileSize(platformConfig.maxFileSize)}`
        };
      }

      // Generate file ID
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create universal file
      const universalFile: UniversalFile = {
        id: fileId,
        name: file.name,
        path: folderId ? `/${folderId}/${file.name}` : `/${file.name}`,
        size: file.size,
        mimeType: file.type,
        type: 'file',
        platform: platform as any,
        platformFileId: fileId,
        platformFolderId: folderId,
        url: `https://${platform}.com/file/${fileId}`,
        downloadUrl: `https://${platform}.com/download/${fileId}`,
        thumbnailUrl: `https://${platform}.com/thumbnail/${fileId}`,
        previewUrl: `https://${platform}.com/preview/${fileId}`,
        isShared: false,
        isPublic: false,
        permissions: [],
        owner: {
          id: userId,
          name: userName,
          email: userEmail,
          platform
        },
        createdBy: {
          id: userId,
          name: userName,
          email: userEmail,
          platform
        },
        createdAt: new Date(),
        modifiedAt: new Date(),
        accessedAt: new Date(),
        version: 1,
        checksum: `sha256:${Math.random().toString(36).substr(2, 9)}`,
        tags: [],
        platformRank: platformConfig.rank,
        trustScore: platformConfig.trustScore,
        metadata: {
          platformFileId: fileId,
          platformFolderId: folderId,
          platformVersion: '1',
          platformSize: file.size,
          platformMimeType: file.type,
          platformWebViewLink: `https://${platform}.com/file/${fileId}`,
          platformWebContentLink: `https://${platform}.com/download/${fileId}`,
          platformThumbnailLink: `https://${platform}.com/thumbnail/${fileId}`,
          platformIconLink: `https://${platform}.com/icon/${fileId}`,
          platformHasThumbnail: true,
          platformIsAppAuthorized: true,
          platformOwners: [],
          platformPermissions: [],
          platformCapabilities: {
            canAddChildren: false,
            canChangeCopyRequiresWriterPermission: false,
            canChangeViewersCanCopyContent: false,
            canComment: true,
            canCopy: true,
            canDelete: true,
            canDownload: true,
            canEdit: true,
            canListChildren: false,
            canModifyContent: true,
            canMoveChildrenWithinDrive: false,
            canMoveItemIntoTeamDrive: false,
            canMoveItemWithinDrive: true,
            canReadRevisions: true,
            canRename: true,
            canShare: true,
            canTrash: true,
            canUntrash: true
          }
        }
      };

      this.files.set(fileId, universalFile);

      // Add to user files
      const userFiles = this.userFiles.get(userId) || [];
      userFiles.push(fileId);
      this.userFiles.set(userId, userFiles);

      // Update platform storage used
      platformConfig.storageUsed += file.size;
      this.platforms.set(platform, platformConfig);

      return {
        success: true,
        fileId
      };

    } catch (error) {
      console.error('Upload file error:', error);
      return {
        success: false,
        error: 'Failed to upload file'
      };
    }
  }

  /**
   * Create folder
   */
  public async createFolder(
    name: string,
    platform: string,
    parentId?: string,
    userId: string,
    userName: string,
    userEmail: string
  ): Promise<{
    success: boolean;
    folderId?: string;
    error?: string;
  }> {
    try {
      const platformConfig = this.platforms.get(platform);
      if (!platformConfig || !platformConfig.enabled) {
        return { success: false, error: 'Platform not available' };
      }

      const folderId = `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const folder: StorageFolder = {
        id: folderId,
        name,
        path: parentId ? `/${parentId}/${name}` : `/${name}`,
        platform: platform as any,
        platformFolderId: folderId,
        platformParentId: parentId,
        isRoot: !parentId,
        children: [],
        fileCount: 0,
        folderCount: 0,
        totalSize: 0,
        createdAt: new Date(),
        modifiedAt: new Date(),
        permissions: [],
        owner: {
          id: userId,
          name: userName,
          email: userEmail,
          platform
        },
        platformRank: platformConfig.rank,
        trustScore: platformConfig.trustScore
      };

      this.folders.set(folderId, folder);

      return {
        success: true,
        folderId
      };

    } catch (error) {
      console.error('Create folder error:', error);
      return {
        success: false,
        error: 'Failed to create folder'
      };
    }
  }

  /**
   * Get file by ID
   */
  public getFile(fileId: string): UniversalFile | undefined {
    return this.files.get(fileId);
  }

  /**
   * Get folder by ID
   */
  public getFolder(folderId: string): StorageFolder | undefined {
    return this.folders.get(folderId);
  }

  /**
   * Get files in folder
   */
  public getFolderFiles(folderId: string): UniversalFile[] {
    const folder = this.folders.get(folderId);
    if (!folder) return [];

    return folder.children
      .map(id => this.files.get(id))
      .filter(file => file !== undefined) as UniversalFile[];
  }

  /**
   * Get subfolders in folder
   */
  public getFolderSubfolders(folderId: string): StorageFolder[] {
    const folder = this.folders.get(folderId);
    if (!folder) return [];

    return folder.children
      .map(id => this.folders.get(id))
      .filter(folder => folder !== undefined) as StorageFolder[];
  }

  /**
   * Share file
   */
  public async shareFile(
    fileId: string,
    permissions: FilePermission[]
  ): Promise<boolean> {
    try {
      const file = this.files.get(fileId);
      if (!file) return false;

      file.isShared = true;
      file.permissions = permissions;
      this.files.set(fileId, file);

      return true;

    } catch (error) {
      console.error('Share file error:', error);
      return false;
    }
  }

  /**
   * Delete file
   */
  public async deleteFile(fileId: string): Promise<boolean> {
    try {
      const file = this.files.get(fileId);
      if (!file) return false;

      // Update platform storage
      const platform = this.platforms.get(file.platform);
      if (platform) {
        platform.storageUsed -= file.size;
        this.platforms.set(file.platform, platform);
      }

      this.files.delete(fileId);
      return true;

    } catch (error) {
      console.error('Delete file error:', error);
      return false;
    }
  }

  /**
   * Calculate platform breakdown
   */
  private calculatePlatformBreakdown(files: UniversalFile[]): { [platform: string]: number } {
    const breakdown: { [platform: string]: number } = {};
    files.forEach(file => {
      breakdown[file.platform] = (breakdown[file.platform] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Calculate type breakdown
   */
  private calculateTypeBreakdown(files: UniversalFile[]): { [type: string]: number } {
    const breakdown: { [type: string]: number } = {};
    files.forEach(file => {
      const type = file.mimeType.split('/')[0];
      breakdown[type] = (breakdown[type] || 0) + 1;
    });
    return breakdown;
  }

  /**
   * Format file size
   */
  private formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Get storage statistics
   */
  public getStorageStats(): StorageStats {
    const allFiles = Array.from(this.files.values());
    const allFolders = Array.from(this.folders.values());
    const allPlatforms = Array.from(this.platforms.values());

    const filesByPlatform = this.calculatePlatformBreakdown(allFiles);
    const filesByType = this.calculateTypeBreakdown(allFiles);

    const totalSize = allFiles.reduce((sum, file) => sum + file.size, 0);
    const sharedFiles = allFiles.filter(file => file.isShared).length;
    const publicFiles = allFiles.filter(file => file.isPublic).length;

    const totalStorageQuota = allPlatforms.reduce((sum, platform) => sum + platform.storageQuota, 0);
    const totalStorageUsed = allPlatforms.reduce((sum, platform) => sum + platform.storageUsed, 0);
    const storagePercentage = totalStorageQuota > 0 ? (totalStorageUsed / totalStorageQuota) * 100 : 0;

    return {
      totalFiles: allFiles.length,
      totalFolders: allFolders.length,
      totalSize,
      filesByPlatform,
      filesByType,
      sharedFiles,
      publicFiles,
      storageUsed: totalStorageUsed,
      storageQuota: totalStorageQuota,
      storagePercentage
    };
  }

  /**
   * Get storage platforms
   */
  public getStoragePlatforms(): StoragePlatform[] {
    return Array.from(this.platforms.values());
  }

  /**
   * Toggle platform
   */
  public togglePlatform(platformId: string, enabled: boolean): void {
    const platform = this.platforms.get(platformId);
    if (platform) {
      platform.enabled = enabled;
      this.platforms.set(platformId, platform);
    }
  }

  /**
   * Get user's files
   */
  public getUserFiles(userId: string): UniversalFile[] {
    const userFileIds = this.userFiles.get(userId) || [];
    return userFileIds
      .map(id => this.files.get(id))
      .filter(file => file !== undefined) as UniversalFile[];
  }

  /**
   * Get storage platforms sorted by provider (similar to dynamic fees sorting)
   * Fetches actual capacity from providers and sorts by best options
   */
  public async getStoragePlatformsSorted(
    sortBy: 'capacity' | 'cost' | 'speed' | 'trust' = 'capacity'
  ): Promise<StoragePlatform[]> {
    const platforms = Array.from(this.platforms.values())
      .filter(p => p.enabled);

    // Fetch actual capacity from providers (similar to how fees are fetched)
    const platformsWithData = await Promise.all(
      platforms.map(async (platform) => {
        try {
          // Fetch actual storage data from provider API
          const providerData = await this.fetchProviderStorageData(platform.id);
          
          return {
            ...platform,
            storageQuota: providerData?.quota || platform.storageQuota,
            storageUsed: providerData?.used || platform.storageUsed,
            costPerGB: providerData?.costPerGB || 0,
            speed: providerData?.speed || 'medium',
            lastUpdated: new Date()
          };
        } catch (error) {
          console.warn(`Failed to fetch data for ${platform.name}:`, error);
          return platform;
        }
      })
    );

    // Sort by selected criteria (similar to fee sorting)
    return platformsWithData.sort((a, b) => {
      switch (sortBy) {
        case 'capacity':
          return b.storageQuota - a.storageQuota;
        case 'cost':
          return (a.costPerGB || 0) - (b.costPerGB || 0);
        case 'speed':
          const speedOrder = { 'fast': 3, 'medium': 2, 'slow': 1 };
          return (speedOrder[b.speed as keyof typeof speedOrder] || 0) - 
                 (speedOrder[a.speed as keyof typeof speedOrder] || 0);
        case 'trust':
          return b.trustScore - a.trustScore;
        default:
          return b.storageQuota - a.storageQuota;
      }
    });
  }

  /**
   * Fetch actual storage data from provider APIs
   * Similar to how dynamic fees are fetched from providers
   */
  private async fetchProviderStorageData(
    platformId: string
  ): Promise<{ quota: number; used: number; costPerGB?: number; speed?: string } | null> {
    try {
      const platform = this.platforms.get(platformId);
      if (!platform) return null;

      // For decentralized storage (Filecoin, Arweave), fetch from their APIs
      if (platformId === 'filecoin') {
        // Would fetch from Filecoin API
        // const response = await fetch(`${platform.apiEndpoint}/storage/stats`);
        // For now, return current values
        return {
          quota: platform.storageQuota,
          used: platform.storageUsed,
          costPerGB: 0.01, // Example: $0.01 per GB
          speed: 'fast'
        };
      }

      if (platformId === 'arweave') {
        // Would fetch from Arweave API
        // const response = await fetch(`${platform.apiEndpoint}/info`);
        return {
          quota: platform.storageQuota,
          used: platform.storageUsed,
          costPerGB: 0.05, // Example: $0.05 per GB (one-time payment)
          speed: 'fast'
        };
      }

      // For cloud storage providers, would fetch from their APIs
      // This is similar to how fees are fetched from exchange APIs
      return {
        quota: platform.storageQuota,
        used: platform.storageUsed,
        costPerGB: 0.02, // Example cost
        speed: 'medium'
      };
    } catch (error) {
      console.error(`Error fetching storage data for ${platformId}:`, error);
      return null;
    }
  }

  /**
   * Compare storage providers (similar to fee comparison)
   * Returns sorted list with best options first
   */
  public async compareStorageProviders(
    fileSize: number,
    criteria: 'cheapest' | 'fastest' | 'most-capacity' = 'cheapest'
  ): Promise<Array<StoragePlatform & { estimatedCost?: number; suitability?: number }>> {
    const platforms = await this.getStoragePlatformsSorted('capacity');
    
    return platforms
      .filter(p => p.maxFileSize >= fileSize)
      .map(platform => {
        const costPerGB = platform.costPerGB || 0;
        const estimatedCost = (fileSize / (1024 * 1024 * 1024)) * costPerGB;
        const availableSpace = platform.storageQuota - platform.storageUsed;
        const suitability = this.calculateSuitability(platform, fileSize, criteria);

        return {
          ...platform,
          estimatedCost,
          suitability
        };
      })
      .sort((a, b) => {
        switch (criteria) {
          case 'cheapest':
            return (a.estimatedCost || 0) - (b.estimatedCost || 0);
          case 'fastest':
            const speedOrder = { 'fast': 3, 'medium': 2, 'slow': 1 };
            return (speedOrder[b.speed as keyof typeof speedOrder] || 0) - 
                   (speedOrder[a.speed as keyof typeof speedOrder] || 0);
          case 'most-capacity':
            return (b.storageQuota - b.storageUsed) - (a.storageQuota - a.storageUsed);
          default:
            return (b.suitability || 0) - (a.suitability || 0);
        }
      });
  }

  /**
   * Calculate suitability score for a storage provider
   */
  private calculateSuitability(
    platform: StoragePlatform,
    fileSize: number,
    criteria: 'cheapest' | 'fastest' | 'most-capacity'
  ): number {
    let score = 0;

    // Base score from trust
    score += platform.trustScore * 0.3;

    // Capacity score
    const availableSpace = platform.storageQuota - platform.storageUsed;
    const capacityScore = Math.min(availableSpace / fileSize, 1) * 30;
    score += capacityScore;

    // Cost score (lower is better)
    const costPerGB = platform.costPerGB || 0;
    const costScore = Math.max(0, 30 - (costPerGB * 10));
    score += costScore;

    // Speed score
    const speedScore = platform.speed === 'fast' ? 20 : platform.speed === 'medium' ? 10 : 5;
    score += speedScore;

    return score;
  }
}

export default UniversalFileStorageService;
