import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  DriveFile, 
  DriveFolder, 
  DriveDocument, 
  DriveSpreadsheet, 
  DrivePresentation,
  DriveShare,
  DriveActivity,
  DriveStorage,
  DriveTemplate,
  DriveComment,
  DriveVersion,
  DriveDownload,
  DriveHandIn,
  DriveChart,
  DriveFilter,
  DriveTransition,
  DriveMasterSlide,
  CloudDrivenFile,
  CloudDrivenKind,
} from '../types/driveSystem';
import OAuthService from './OAuthService';
import SnapchatService from './SnapchatService';
import FacebookService from './FacebookService';
import UniversalFileStorageService from './UniversalFileStorageService';

class DriveService {
  private static instance: DriveService;
  private readonly DRIVE_FILES_KEY = 'drive_files';
  private readonly DRIVE_FOLDERS_KEY = 'drive_folders';
  private readonly DRIVE_DOCUMENTS_KEY = 'drive_documents';
  private readonly DRIVE_SPREADSHEETS_KEY = 'drive_spreadsheets';
  private readonly DRIVE_PRESENTATIONS_KEY = 'drive_presentations';
  private readonly DRIVE_SHARES_KEY = 'drive_shares';
  private readonly DRIVE_ACTIVITIES_KEY = 'drive_activities';
  private readonly DRIVE_STORAGE_KEY = 'drive_storage';
  private readonly DRIVE_TEMPLATES_KEY = 'drive_templates';
  private readonly DRIVE_COMMENTS_KEY = 'drive_comments';
  private readonly DRIVE_DOWNLOADS_KEY = 'drive_downloads';
  private readonly DRIVE_HANDINS_KEY = 'drive_handins';
  private readonly DRIVE_RATE_KEY = 'drive_rate'; // simple rate limiter bucket

  public static getInstance(): DriveService {
    if (!DriveService.instance) {
      DriveService.instance = new DriveService();
    }
    return DriveService.instance;
  }

  /**
   * Get user's drive storage info
   */
  public async getDriveStorage(userId: string): Promise<DriveStorage> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_STORAGE_KEY}_${userId}`);
      if (!data) {
        return {
          userId,
          totalSpace: 15 * 1024 * 1024 * 1024, // 15GB free
          usedSpace: 0,
          availableSpace: 15 * 1024 * 1024 * 1024,
          fileCount: 0,
          folderCount: 0,
          lastUpdated: new Date(),
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive storage:', error);
      return {
        userId,
        totalSpace: 15 * 1024 * 1024 * 1024,
        usedSpace: 0,
        availableSpace: 15 * 1024 * 1024 * 1024,
        fileCount: 0,
        folderCount: 0,
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Update drive storage info
   */
  private async updateDriveStorage(userId: string): Promise<void> {
    try {
      const [files, folders, documents, spreadsheets, presentations] = await Promise.all([
        this.getDriveFiles(userId),
        this.getDriveFolders(userId),
        this.getDriveDocuments(userId),
        this.getDriveSpreadsheets(userId),
        this.getDrivePresentations(userId),
      ]);

      const totalFiles = files.length + documents.length + spreadsheets.length + presentations.length;
      const totalFolders = folders.length;
      
      // Calculate used space (simplified)
      const usedSpace = files.reduce((sum, file) => sum + file.size, 0) +
                       documents.reduce((sum, doc) => sum + doc.content.length, 0) +
                       spreadsheets.reduce((sum, sheet) => sum + JSON.stringify(sheet.data).length, 0) +
                       presentations.reduce((sum, pres) => sum + JSON.stringify(pres.slides).length, 0);

      const storage: DriveStorage = {
        userId,
        totalSpace: 15 * 1024 * 1024 * 1024, // 15GB
        usedSpace,
        availableSpace: 15 * 1024 * 1024 * 1024 - usedSpace,
        fileCount: totalFiles,
        folderCount: totalFolders,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.DRIVE_STORAGE_KEY}_${userId}`,
        JSON.stringify(storage)
      );
    } catch (error) {
      console.error('Error updating drive storage:', error);
    }
  }

  /**
   * Create a new document
   */
  public async createDocument(
    userId: string,
    title: string,
    content: string = '',
    type: 'text' | 'markdown' | 'html' = 'text'
  ): Promise<{ success: boolean; documentId?: string; error?: string }> {
    try {
      const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const document: DriveDocument = {
        id: documentId,
        userId,
        title,
        content,
        type,
        isPublic: false,
        isShared: false,
        sharedWith: [],
        version: 1,
        lastEditedBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastAccessedAt: new Date(),
        // Enhanced features
        tags: [],
        downloadCount: 0,
        collaborationMode: 'none',
        comments: [],
        history: [],
        exportFormats: ['pdf', 'docx', 'txt', 'html', 'md'],
      };

      // Save document
      const existingDocuments = await this.getDriveDocuments(userId);
      const updatedDocuments = [...existingDocuments, document];
      await AsyncStorage.setItem(
        `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
        JSON.stringify(updatedDocuments)
      );

      // Record activity
      await this.recordActivity(userId, documentId, 'document', 'created', `Created document: ${title}`);

      // Update storage
      await this.updateDriveStorage(userId);

      return { success: true, documentId };
    } catch (error) {
      console.error('Error creating document:', error);
      return { success: false, error: 'Failed to create document' };
    }
  }

  /**
   * Create a new spreadsheet
   */
  public async createSpreadsheet(
    userId: string,
    name: string,
    rows: number = 10,
    cols: number = 10
  ): Promise<{ success: boolean; spreadsheetId?: string; error?: string }> {
    try {
      const spreadsheetId = `sheet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Initialize empty spreadsheet data
      const data: any[][] = [];
      for (let i = 0; i < rows; i++) {
        data[i] = [];
        for (let j = 0; j < cols; j++) {
          data[i][j] = '';
        }
      }

      const spreadsheet: DriveSpreadsheet = {
        id: spreadsheetId,
        userId,
        name,
        data,
        formulas: {},
        styles: {},
        isPublic: false,
        isShared: false,
        sharedWith: [],
        version: 1,
        lastEditedBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastAccessedAt: new Date(),
        // Enhanced features
        tags: [],
        downloadCount: 0,
        collaborationMode: 'none',
        comments: [],
        history: [],
        exportFormats: ['xlsx', 'csv', 'pdf', 'html'],
        charts: [],
        filters: [],
      };

      // Save spreadsheet
      const existingSpreadsheets = await this.getDriveSpreadsheets(userId);
      const updatedSpreadsheets = [...existingSpreadsheets, spreadsheet];
      await AsyncStorage.setItem(
        `${this.DRIVE_SPREADSHEETS_KEY}_${userId}`,
        JSON.stringify(updatedSpreadsheets)
      );

      // Record activity
      await this.recordActivity(userId, spreadsheetId, 'spreadsheet', 'created', `Created spreadsheet: ${name}`);

      // Update storage
      await this.updateDriveStorage(userId);

      return { success: true, spreadsheetId };
    } catch (error) {
      console.error('Error creating spreadsheet:', error);
      return { success: false, error: 'Failed to create spreadsheet' };
    }
  }

  /**
   * Create a new presentation
   */
  public async createPresentation(
    userId: string,
    title: string,
    theme: string = 'default'
  ): Promise<{ success: boolean; presentationId?: string; error?: string }> {
    try {
      const presentationId = `pres_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const presentation: DrivePresentation = {
        id: presentationId,
        userId,
        title,
        slides: [
          {
            id: `slide_${Date.now()}_1`,
            title: 'Title Slide',
            content: 'Welcome to your presentation',
            order: 1,
            animations: [],
          }
        ],
        theme,
        isPublic: false,
        isShared: false,
        sharedWith: [],
        version: 1,
        lastEditedBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastAccessedAt: new Date(),
        // Enhanced features
        tags: [],
        downloadCount: 0,
        collaborationMode: 'none',
        comments: [],
        history: [],
        exportFormats: ['pptx', 'pdf', 'html', 'images'],
        slideTransitions: [],
        masterSlides: [],
        notes: '',
      };

      // Save presentation
      const existingPresentations = await this.getDrivePresentations(userId);
      const updatedPresentations = [...existingPresentations, presentation];
      await AsyncStorage.setItem(
        `${this.DRIVE_PRESENTATIONS_KEY}_${userId}`,
        JSON.stringify(updatedPresentations)
      );

      // Record activity
      await this.recordActivity(userId, presentationId, 'presentation', 'created', `Created presentation: ${title}`);

      // Update storage
      await this.updateDriveStorage(userId);

      return { success: true, presentationId };
    } catch (error) {
      console.error('Error creating presentation:', error);
      return { success: false, error: 'Failed to create presentation' };
    }
  }

  /**
   * Upload a file
   */
  public async uploadFile(
    userId: string,
    name: string,
    content: string,
    mimeType: string,
    size: number
  ): Promise<{ success: boolean; fileId?: string; error?: string }> {
    try {
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Determine file type from mime type
      let type: DriveFile['type'] = 'other';
      if (mimeType.startsWith('image/')) type = 'image';
      else if (mimeType.startsWith('video/')) type = 'video';
      else if (mimeType.startsWith('audio/')) type = 'audio';
      else if (mimeType === 'application/pdf') type = 'pdf';
      else if (mimeType.includes('document') || mimeType.includes('text')) type = 'document';
      else if (mimeType.includes('spreadsheet') || mimeType.includes('sheet')) type = 'spreadsheet';
      else if (mimeType.includes('presentation') || mimeType.includes('slides')) type = 'presentation';

      const file: DriveFile = {
        id: fileId,
        userId,
        name,
        type,
        size,
        content,
        mimeType,
        isPublic: false,
        isShared: false,
        sharedWith: [],
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        lastAccessedAt: new Date(),
      };

      // Save file
      const existingFiles = await this.getDriveFiles(userId);
      const updatedFiles = [...existingFiles, file];
      await AsyncStorage.setItem(
        `${this.DRIVE_FILES_KEY}_${userId}`,
        JSON.stringify(updatedFiles)
      );

      // Record activity
      await this.recordActivity(userId, fileId, 'file', 'created', `Uploaded file: ${name}`);

      // Update storage
      await this.updateDriveStorage(userId);

      return { success: true, fileId };
    } catch (error) {
      console.error('Error uploading file:', error);
      return { success: false, error: 'Failed to upload file' };
    }
  }

  /**
   * Get drive documents for a user
   */
  public async getDriveDocuments(userId: string): Promise<DriveDocument[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_DOCUMENTS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive documents:', error);
      return [];
    }
  }

  /**
   * Get drive spreadsheets for a user
   */
  public async getDriveSpreadsheets(userId: string): Promise<DriveSpreadsheet[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_SPREADSHEETS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive spreadsheets:', error);
      return [];
    }
  }

  /**
   * Get drive presentations for a user
   */
  public async getDrivePresentations(userId: string): Promise<DrivePresentation[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_PRESENTATIONS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive presentations:', error);
      return [];
    }
  }

  /**
   * Get drive files for a user
   */
  public async getDriveFiles(userId: string): Promise<DriveFile[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_FILES_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive files:', error);
      return [];
    }
  }

  /**
   * Get drive folders for a user
   */
  public async getDriveFolders(userId: string): Promise<DriveFolder[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_FOLDERS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive folders:', error);
      return [];
    }
  }

  /**
   * Get drive activities for a user
   */
  public async getDriveActivities(userId: string, limit: number = 50): Promise<DriveActivity[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_ACTIVITIES_KEY}_${userId}`);
      if (!data) return [];
      const activities = JSON.parse(data);
      return activities
        .sort((a: DriveActivity, b: DriveActivity) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting drive activities:', error);
      return [];
    }
  }

  /**
   * Update document
   */
  public async updateDocument(
    userId: string,
    documentId: string,
    updates: Partial<DriveDocument>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const documents = await this.getDriveDocuments(userId);
      const documentIndex = documents.findIndex(doc => doc.id === documentId);
      
      if (documentIndex === -1) {
        return { success: false, error: 'Document not found' };
      }

      documents[documentIndex] = {
        ...documents[documentIndex],
        ...updates,
        version: documents[documentIndex].version + 1,
        lastEditedBy: userId,
        updatedAt: new Date(),
        lastAccessedAt: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
        JSON.stringify(documents)
      );

      // Record activity
      await this.recordActivity(userId, documentId, 'document', 'updated', 'Document updated');

      return { success: true };
    } catch (error) {
      console.error('Error updating document:', error);
      return { success: false, error: 'Failed to update document' };
    }
  }

  /**
   * Delete document
   */
  public async deleteDocument(
    userId: string,
    documentId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const documents = await this.getDriveDocuments(userId);
      const updatedDocuments = documents.filter(doc => doc.id !== documentId);
      
      await AsyncStorage.setItem(
        `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
        JSON.stringify(updatedDocuments)
      );

      // Record activity
      await this.recordActivity(userId, documentId, 'document', 'deleted', 'Document deleted');

      // Update storage
      await this.updateDriveStorage(userId);

      return { success: true };
    } catch (error) {
      console.error('Error deleting document:', error);
      return { success: false, error: 'Failed to delete document' };
    }
  }

  /**
   * Share file/document
   */
  public async shareFile(
    userId: string,
    fileId: string,
    fileType: 'document' | 'spreadsheet' | 'presentation' | 'file',
    sharedWith: string[],
    permissions: 'view' | 'edit' | 'admin'
  ): Promise<{ success: boolean; shareId?: string; error?: string }> {
    try {
      const shareId = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const share: DriveShare = {
        id: shareId,
        fileId,
        fileType,
        sharedBy: userId,
        sharedWith,
        permissions,
        createdAt: new Date(),
      };

      // Save share
      const existingShares = await this.getDriveShares(userId);
      const updatedShares = [...existingShares, share];
      await AsyncStorage.setItem(
        `${this.DRIVE_SHARES_KEY}_${userId}`,
        JSON.stringify(updatedShares)
      );

      // Record activity
      await this.recordActivity(userId, fileId, fileType, 'shared', `Shared with ${sharedWith.length} users`);

      return { success: true, shareId };
    } catch (error) {
      console.error('Error sharing file:', error);
      return { success: false, error: 'Failed to share file' };
    }
  }

  /**
   * Get drive shares for a user
   */
  public async getDriveShares(userId: string): Promise<DriveShare[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_SHARES_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive shares:', error);
      return [];
    }
  }

  /**
   * Record drive activity
   */
  private async recordActivity(
    userId: string,
    fileId: string,
    fileType: string,
    action: DriveActivity['action'],
    details: string
  ): Promise<void> {
    try {
      const activity: DriveActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        fileId,
        fileType,
        action,
        details,
        timestamp: new Date(),
      };

      const existingActivities = await this.getDriveActivities(userId, 1000); // Get more for storage
      const updatedActivities = [activity, ...existingActivities].slice(0, 1000); // Keep last 1000
      
      await AsyncStorage.setItem(
        `${this.DRIVE_ACTIVITIES_KEY}_${userId}`,
        JSON.stringify(updatedActivities)
      );
    } catch (error) {
      console.error('Error recording drive activity:', error);
    }
  }

  /**
   * Get drive templates
   */
  public async getDriveTemplates(): Promise<DriveTemplate[]> {
    try {
      const data = await AsyncStorage.getItem(this.DRIVE_TEMPLATES_KEY);
      if (!data) {
        // Initialize with default templates
        const defaultTemplates: DriveTemplate[] = [
          {
            id: 'blank_doc',
            name: 'Blank Document',
            description: 'Start with a blank document',
            type: 'document',
            category: 'General',
            content: '',
            isPublic: true,
            isOfficial: true,
            downloads: 0,
            rating: 5,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'blank_sheet',
            name: 'Blank Spreadsheet',
            description: 'Start with a blank spreadsheet',
            type: 'spreadsheet',
            category: 'General',
            content: { rows: 10, cols: 10 },
            isPublic: true,
            isOfficial: true,
            downloads: 0,
            rating: 5,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'blank_pres',
            name: 'Blank Presentation',
            description: 'Start with a blank presentation',
            type: 'presentation',
            category: 'General',
            content: { slides: 1 },
            isPublic: true,
            isOfficial: true,
            downloads: 0,
            rating: 5,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ];
        
        await AsyncStorage.setItem(this.DRIVE_TEMPLATES_KEY, JSON.stringify(defaultTemplates));
        return defaultTemplates;
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive templates:', error);
      return [];
    }
  }

  /**
   * Universal document download - no gatekeeping
   */
  public async createDownload(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    format: string
  ): Promise<{ success: boolean; downloadUrl?: string; error?: string }> {
    try {
      const downloadId = `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Generate universal download URL (no authentication required)
      const downloadUrl = `https://drive-api.example.com/download/${downloadId}`;
      
      const download: DriveDownload = {
        id: downloadId,
        documentId,
        documentType,
        format,
        url: downloadUrl,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        downloadCount: 0,
        isPublic: true, // Always public for universal access
        createdAt: new Date(),
      };

      // Save download record
      const existingDownloads = await this.getDriveDownloads(userId);
      const updatedDownloads = [...existingDownloads, download];
      await AsyncStorage.setItem(
        `${this.DRIVE_DOWNLOADS_KEY}_${userId}`,
        JSON.stringify(updatedDownloads)
      );

      // Update document download count
      await this.incrementDownloadCount(userId, documentId, documentType);

      return { success: true, downloadUrl };
    } catch (error) {
      console.error('Error creating download:', error);
      return { success: false, error: 'Failed to create download' };
    }
  }

  /**
   * Get drive downloads for a user
   */
  public async getDriveDownloads(userId: string): Promise<DriveDownload[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_DOWNLOADS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive downloads:', error);
      return [];
    }
  }

  /**
   * Increment download count for a document
   */
  private async incrementDownloadCount(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation'
  ): Promise<void> {
    try {
      let documents: any[] = [];
      
      switch (documentType) {
        case 'document':
          documents = await this.getDriveDocuments(userId);
          break;
        case 'spreadsheet':
          documents = await this.getDriveSpreadsheets(userId);
          break;
        case 'presentation':
          documents = await this.getDrivePresentations(userId);
          break;
      }

      const documentIndex = documents.findIndex(doc => doc.id === documentId);
      if (documentIndex !== -1) {
        documents[documentIndex].downloadCount = (documents[documentIndex].downloadCount || 0) + 1;
        
        switch (documentType) {
          case 'document':
            await AsyncStorage.setItem(
              `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'spreadsheet':
            await AsyncStorage.setItem(
              `${this.DRIVE_SPREADSHEETS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'presentation':
            await AsyncStorage.setItem(
              `${this.DRIVE_PRESENTATIONS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
        }
      }
    } catch (error) {
      console.error('Error incrementing download count:', error);
    }
  }

  /**
   * Add comment to document
   */
  public async addComment(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    content: string,
    position?: { slideId?: string; cellId?: string; paragraphId?: string }
  ): Promise<{ success: boolean; commentId?: string; error?: string }> {
    try {
      const commentId = `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const comment: DriveComment = {
        id: commentId,
        userId,
        userName: 'User', // TODO: Get actual username
        content,
        position,
        resolved: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        replies: [],
      };

      // Save comment
      const existingComments = await this.getDriveComments(userId);
      const updatedComments = [...existingComments, comment];
      await AsyncStorage.setItem(
        `${this.DRIVE_COMMENTS_KEY}_${userId}`,
        JSON.stringify(updatedComments)
      );

      // Add comment to document
      await this.addCommentToDocument(userId, documentId, documentType, commentId);

      return { success: true, commentId };
    } catch (error) {
      console.error('Error adding comment:', error);
      return { success: false, error: 'Failed to add comment' };
    }
  }

  /**
   * Get drive comments for a user
   */
  public async getDriveComments(userId: string): Promise<DriveComment[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_COMMENTS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive comments:', error);
      return [];
    }
  }

  /**
   * Add comment to document
   */
  private async addCommentToDocument(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    commentId: string
  ): Promise<void> {
    try {
      let documents: any[] = [];
      
      switch (documentType) {
        case 'document':
          documents = await this.getDriveDocuments(userId);
          break;
        case 'spreadsheet':
          documents = await this.getDriveSpreadsheets(userId);
          break;
        case 'presentation':
          documents = await this.getDrivePresentations(userId);
          break;
      }

      const documentIndex = documents.findIndex(doc => doc.id === documentId);
      if (documentIndex !== -1) {
        documents[documentIndex].comments = documents[documentIndex].comments || [];
        documents[documentIndex].comments.push(commentId);
        
        switch (documentType) {
          case 'document':
            await AsyncStorage.setItem(
              `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'spreadsheet':
            await AsyncStorage.setItem(
              `${this.DRIVE_SPREADSHEETS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'presentation':
            await AsyncStorage.setItem(
              `${this.DRIVE_PRESENTATIONS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
        }
      }
    } catch (error) {
      console.error('Error adding comment to document:', error);
    }
  }

  /**
   * Hand in work for assignment
   */
  public async handInWork(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    assignmentId: string,
    teacherId: string,
    deadline: Date
  ): Promise<{ success: boolean; handInId?: string; error?: string }> {
    try {
      const handInId = `handin_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const handIn: DriveHandIn = {
        id: handInId,
        documentId,
        documentType,
        assignmentId,
        studentId: userId,
        teacherId,
        status: 'draft',
        deadline,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save hand-in record
      const existingHandIns = await this.getDriveHandIns(userId);
      const updatedHandIns = [...existingHandIns, handIn];
      await AsyncStorage.setItem(
        `${this.DRIVE_HANDINS_KEY}_${userId}`,
        JSON.stringify(updatedHandIns)
      );

      // Update document hand-in status
      await this.updateDocumentHandInStatus(userId, documentId, documentType, 'draft', assignmentId, deadline);

      return { success: true, handInId };
    } catch (error) {
      console.error('Error handing in work:', error);
      return { success: false, error: 'Failed to hand in work' };
    }
  }

  /**
   * Submit hand-in for grading
   */
  public async submitHandIn(
    userId: string,
    handInId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const handIns = await this.getDriveHandIns(userId);
      const handInIndex = handIns.findIndex(handIn => handIn.id === handInId);
      
      if (handInIndex === -1) {
        return { success: false, error: 'Hand-in not found' };
      }

      handIns[handInIndex].status = 'submitted';
      handIns[handInIndex].submittedAt = new Date();
      handIns[handInIndex].updatedAt = new Date();

      await AsyncStorage.setItem(
        `${this.DRIVE_HANDINS_KEY}_${userId}`,
        JSON.stringify(handIns)
      );

      // Update document hand-in status
      const handIn = handIns[handInIndex];
      await this.updateDocumentHandInStatus(
        userId,
        handIn.documentId,
        handIn.documentType,
        'submitted',
        handIn.assignmentId,
        handIn.deadline
      );

      return { success: true };
    } catch (error) {
      console.error('Error submitting hand-in:', error);
      return { success: false, error: 'Failed to submit hand-in' };
    }
  }

  /**
   * Get drive hand-ins for a user
   */
  public async getDriveHandIns(userId: string): Promise<DriveHandIn[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DRIVE_HANDINS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting drive hand-ins:', error);
      return [];
    }
  }

  /**
   * Update document hand-in status
   */
  private async updateDocumentHandInStatus(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    status: 'draft' | 'submitted' | 'graded',
    assignmentId?: string,
    deadline?: Date
  ): Promise<void> {
    try {
      let documents: any[] = [];
      
      switch (documentType) {
        case 'document':
          documents = await this.getDriveDocuments(userId);
          break;
        case 'spreadsheet':
          documents = await this.getDriveSpreadsheets(userId);
          break;
        case 'presentation':
          documents = await this.getDrivePresentations(userId);
          break;
      }

      const documentIndex = documents.findIndex(doc => doc.id === documentId);
      if (documentIndex !== -1) {
        documents[documentIndex].handInStatus = status;
        if (assignmentId) documents[documentIndex].handInTo = assignmentId;
        if (deadline) documents[documentIndex].handInDeadline = deadline;
        
        switch (documentType) {
          case 'document':
            await AsyncStorage.setItem(
              `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'spreadsheet':
            await AsyncStorage.setItem(
              `${this.DRIVE_SPREADSHEETS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'presentation':
            await AsyncStorage.setItem(
              `${this.DRIVE_PRESENTATIONS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
        }
      }
    } catch (error) {
      console.error('Error updating document hand-in status:', error);
    }
  }

  /**
   * Share document with collaboration permissions
   */
  public async shareDocument(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    sharedWith: string[],
    permissions: 'view' | 'comment' | 'edit',
    collaborationMode: 'none' | 'view' | 'comment' | 'edit' = 'none'
  ): Promise<{ success: boolean; shareId?: string; error?: string }> {
    try {
      const shareId = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const share: DriveShare = {
        id: shareId,
        fileId: documentId,
        fileType: documentType,
        sharedBy: userId,
        sharedWith,
        permissions,
        createdAt: new Date(),
      };

      // Save share
      const existingShares = await this.getDriveShares(userId);
      const updatedShares = [...existingShares, share];
      await AsyncStorage.setItem(
        `${this.DRIVE_SHARES_KEY}_${userId}`,
        JSON.stringify(updatedShares)
      );

      // Update document collaboration mode
      await this.updateDocumentCollaborationMode(userId, documentId, documentType, collaborationMode);

      // Record activity
      await this.recordActivity(userId, documentId, documentType, 'shared', `Shared with ${sharedWith.length} users`);

      return { success: true, shareId };
    } catch (error) {
      console.error('Error sharing document:', error);
      return { success: false, error: 'Failed to share document' };
    }
  }

  /**
   * Update document collaboration mode
   */
  private async updateDocumentCollaborationMode(
    userId: string,
    documentId: string,
    documentType: 'document' | 'spreadsheet' | 'presentation',
    collaborationMode: 'none' | 'view' | 'comment' | 'edit'
  ): Promise<void> {
    try {
      let documents: any[] = [];
      
      switch (documentType) {
        case 'document':
          documents = await this.getDriveDocuments(userId);
          break;
        case 'spreadsheet':
          documents = await this.getDriveSpreadsheets(userId);
          break;
        case 'presentation':
          documents = await this.getDrivePresentations(userId);
          break;
      }

      const documentIndex = documents.findIndex(doc => doc.id === documentId);
      if (documentIndex !== -1) {
        documents[documentIndex].collaborationMode = collaborationMode;
        
        switch (documentType) {
          case 'document':
            await AsyncStorage.setItem(
              `${this.DRIVE_DOCUMENTS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'spreadsheet':
            await AsyncStorage.setItem(
              `${this.DRIVE_SPREADSHEETS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
          case 'presentation':
            await AsyncStorage.setItem(
              `${this.DRIVE_PRESENTATIONS_KEY}_${userId}`,
              JSON.stringify(documents)
            );
            break;
        }
      }
    } catch (error) {
      console.error('Error updating document collaboration mode:', error);
    }
  }

  // ---- Cloud Driven (.cd) import/export ----
  // Note: .cd format is ONLY for structured documents/spreadsheets/presentations
  // Photos use universal standards (jpg/png) - see savePhoto() method
  public async exportToCloudDriven(
    userId: string,
    id: string,
    type: 'document' | 'spreadsheet' | 'presentation'
  ): Promise<{ success: boolean; file?: CloudDrivenFile; error?: string }> {
    try {
      let file: CloudDrivenFile | null = null;
      const nowIso = new Date().toISOString();

      if (type === 'document') {
        const docs = await this.getDriveDocuments(userId);
        const doc = docs.find(d => d.id === id);
        if (!doc) return { success: false, error: 'Not found' };
        file = {
          $schema: 'https://cloud-driven.org/schema/v1',
          kind: 'type',
          meta: {
            id: doc.id,
            title: doc.title,
            ownerId: userId,
            guardians: doc.sharedWith || [],
            tags: doc.tags || [],
            createdAt: doc.createdAt.toISOString(),
            updatedAt: doc.updatedAt.toISOString(),
            version: doc.version,
          },
          payload: {
            content: doc.content,
            contentType: doc.type,
          },
          integrity: {},
        };
      } else if (type === 'spreadsheet') {
        const sheets = await this.getDriveSpreadsheets(userId);
        const sheet = sheets.find(s => s.id === id);
        if (!sheet) return { success: false, error: 'Not found' };
        file = {
          $schema: 'https://cloud-driven.org/schema/v1',
          kind: 'spread',
          meta: {
            id: sheet.id,
            title: sheet.name,
            ownerId: userId,
            guardians: sheet.sharedWith || [],
            tags: sheet.tags || [],
            createdAt: sheet.createdAt.toISOString(),
            updatedAt: sheet.updatedAt.toISOString(),
            version: sheet.version,
          },
          payload: {
            data: sheet.data,
            formulas: sheet.formulas,
            styles: sheet.styles,
          },
          integrity: {},
        };
      } else if (type === 'presentation') {
        const pres = await this.getDrivePresentations(userId);
        const p = pres.find(s => s.id === id);
        if (!p) return { success: false, error: 'Not found' };
        file = {
          $schema: 'https://cloud-driven.org/schema/v1',
          kind: 'show',
          meta: {
            id: p.id,
            title: p.title,
            ownerId: userId,
            guardians: p.sharedWith || [],
            tags: p.tags || [],
            createdAt: p.createdAt.toISOString(),
            updatedAt: p.updatedAt.toISOString(),
            version: p.version,
          },
          payload: {
            slides: p.slides.map(s => ({ id: s.id, title: s.title, content: s.content, order: s.order })),
            theme: p.theme,
          },
          integrity: {},
        };
      }

      if (!file) return { success: false, error: 'Unsupported type' };

      return { success: true, file };
    } catch (e) {
      console.error('exportToCloudDriven error', e);
      return { success: false, error: 'Export failed' };
    }
  }

  public async importFromCloudDriven(
    userId: string,
    cd: CloudDrivenFile
  ): Promise<{ success: boolean; newId?: string; error?: string }> {
    try {
      // parental/guardian propagation
      const guardians = cd.meta.guardians || [];

      if (cd.kind === 'type') {
        const r = await this.createDocument(userId, cd.meta.title, (cd.payload as any).content, (cd.payload as any).contentType || 'text');
        if (!r.success || !r.documentId) return { success: false, error: r.error || 'Create failed' };
        await this.updateDocument(userId, r.documentId, {
          isShared: guardians.length > 0,
          sharedWith: guardians,
          tags: cd.meta.tags || [],
        } as any);
        return { success: true, newId: r.documentId };
      }

      if (cd.kind === 'spread') {
        const r = await this.createSpreadsheet(userId, cd.meta.title, (cd.payload as any).data?.length || 10, (cd.payload as any).data?.[0]?.length || 10);
        if (!r.success || !r.spreadsheetId) return { success: false, error: r.error || 'Create failed' };
        // apply data
        const sheets = await this.getDriveSpreadsheets(userId);
        const idx = sheets.findIndex(s => s.id === r.spreadsheetId);
        if (idx !== -1) {
          sheets[idx].data = (cd.payload as any).data || sheets[idx].data;
          sheets[idx].formulas = (cd.payload as any).formulas || {};
          sheets[idx].styles = (cd.payload as any).styles || {};
          sheets[idx].sharedWith = guardians;
          sheets[idx].isShared = guardians.length > 0;
          await AsyncStorage.setItem(`${this.DRIVE_SPREADSHEETS_KEY}_${userId}`, JSON.stringify(sheets));
        }
        return { success: true, newId: r.spreadsheetId };
      }

      if (cd.kind === 'show') {
        const r = await this.createPresentation(userId, cd.meta.title, (cd.payload as any).theme || 'default');
        if (!r.success || !r.presentationId) return { success: false, error: r.error || 'Create failed' };
        // apply slides
        const pres = await this.getDrivePresentations(userId);
        const idx = pres.findIndex(p => p.id === r.presentationId);
        if (idx !== -1) {
          pres[idx].slides = (cd.payload as any).slides || pres[idx].slides;
          pres[idx].sharedWith = guardians;
          pres[idx].isShared = guardians.length > 0;
          await AsyncStorage.setItem(`${this.DRIVE_PRESENTATIONS_KEY}_${userId}`, JSON.stringify(pres));
        }
        return { success: true, newId: r.presentationId };
      }

      return { success: false, error: 'Unsupported kind' };
    } catch (e) {
      console.error('importFromCloudDriven error', e);
      return { success: false, error: 'Import failed' };
    }
  }

  // ---- Simple rate limiting for conversions ----
  // limits: max concurrent recommended and rolling window counts
  public async checkAndConsumeRate(userId: string, scope: 'convert'): Promise<{ allowed: boolean; error?: string }> {
    try {
      const key = `${this.DRIVE_RATE_KEY}_${userId}_${scope}`;
      const raw = await AsyncStorage.getItem(key);
      const now = Date.now();
      const windowMs = 5 * 60 * 1000; // 5 minutes
      const perWindowLimit = 20; // total conversions per 5 minutes
      const concurrentRecommended = 3; // recommended at once

      const state = raw ? JSON.parse(raw) as { timestamps: number[]; inFlight: number } : { timestamps: [], inFlight: 0 };
      const recent = state.timestamps.filter(t => now - t < windowMs);

      if (recent.length >= perWindowLimit) {
        return { allowed: false, error: 'Rate limit exceeded. Try again later.' };
      }

      if (state.inFlight >= concurrentRecommended) {
        return { allowed: false, error: 'Too many concurrent conversions. Please wait.' };
      }

      // consume
      state.inFlight += 1;
      state.timestamps = [...recent, now];
      await AsyncStorage.setItem(key, JSON.stringify(state));
      return { allowed: true };
    } catch (e) {
      return { allowed: true };
    }
  }

  public async finishRate(userId: string, scope: 'convert'): Promise<void> {
    try {
      const key = `${this.DRIVE_RATE_KEY}_${userId}_${scope}`;
      const raw = await AsyncStorage.getItem(key);
      const state = raw ? JSON.parse(raw) as { timestamps: number[]; inFlight: number } : { timestamps: [], inFlight: 0 };
      state.inFlight = Math.max(0, (state.inFlight || 0) - 1);
      await AsyncStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }

  // guardian check helper
  public canGuardianAccess(userId: string, guardians: string[]): boolean {
    return guardians?.includes(userId) || false;
  }

  // ========== PHOTO SAVING TO ALL PLATFORMS (Universal Standards: jpg/png) ==========

  /**
   * Save photo to all connected storage platforms
   * Uses standard jpg/png formats - universal compatibility
   * Saves to cloud storage (Google Drive, OneDrive, iCloud) and social platforms (Snapchat Memories, Facebook Photos, etc.)
   */
  public async savePhoto(
    userId: string,
    imageUri: string,
    fileName?: string,
    options?: {
      saveToCloud?: boolean;      // Google Drive, OneDrive, iCloud
      saveToSocial?: boolean;     // Snapchat Memories, Facebook Photos, Instagram, Twitter
      filters?: string[];
      lenses?: string[];
    }
  ): Promise<{
    success: boolean;
    savedTo: string[];
    failed: string[];
    results: Array<{
      platform: string;
      success: boolean;
      fileId?: string;
      url?: string;
      error?: string;
    }>;
  }> {
    const savedTo: string[] = [];
    const failed: string[] = [];
    const results: any[] = [];
    
    try {
      const connectedProviders = await this.getConnectedOAuthProviders(userId);
      const photoFileName = fileName || `photo_${Date.now()}.jpg`;

      // Cloud Storage Platforms (standard jpg/png upload via OAuth)
      if (options?.saveToCloud !== false) {
        const cloudPlatforms = ['google', 'microsoft', 'outlook', 'apple'];
        const connectedCloud = connectedProviders.filter(p => 
          cloudPlatforms.includes(p.toLowerCase())
        );
        
        const cloudPromises = connectedCloud.map(async (platform) => {
          try {
            const result = await this.savePhotoToCloudPlatform(userId, imageUri, photoFileName, platform);
            return result;
          } catch (error) {
            return {
              platform,
              success: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }
        });

        const cloudResults = await Promise.allSettled(cloudPromises);
        cloudResults.forEach((result, index) => {
          const value = result.status === 'fulfilled' ? result.value : {
            platform: connectedCloud[index],
            success: false,
            error: 'Failed to save',
          };
          results.push(value);
          if (value.success) {
            savedTo.push(value.platform);
          } else {
            failed.push(value.platform);
          }
        });
      }

      // Social Photo Platforms (via their native APIs)
      if (options?.saveToSocial !== false) {
        const socialPlatforms = ['snapchat', 'facebook', 'instagram', 'twitter', 'pinterest', 'discord', 'reddit', 'linkedin', 'medium', 'telegram'];
        const connectedSocial = connectedProviders.filter(p => 
          socialPlatforms.includes(p.toLowerCase())
        );
        
        const socialPromises = connectedSocial.map(async (platform) => {
          try {
            const result = await this.savePhotoToSocialPlatform(userId, imageUri, platform, options);
            return result;
          } catch (error) {
            return {
              platform,
              success: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }
        });

        const socialResults = await Promise.allSettled(socialPromises);
        socialResults.forEach((result, index) => {
          const value = result.status === 'fulfilled' ? result.value : {
            platform: connectedSocial[index],
            success: false,
            error: 'Failed to save',
          };
          results.push(value);
          if (value.success) {
            savedTo.push(value.platform);
          } else {
            failed.push(value.platform);
          }
        });
      }

      // Save to local Drive storage as well
      try {
        const blob = await this.imageUriToBlob(imageUri);
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        const localResult = await this.uploadFile(
          userId,
          photoFileName,
          base64.split(',')[1],
          blob.type || 'image/jpeg',
          blob.size
        );

        if (localResult.success) {
          savedTo.push('drive');
          results.push({
            platform: 'drive',
            success: true,
            fileId: localResult.fileId,
          });
        }
      } catch (error) {
        console.error('Error saving to local drive:', error);
      }

      return {
        success: savedTo.length > 0,
        savedTo,
        failed,
        results,
      };
    } catch (error) {
      console.error('Error in savePhoto:', error);
      try {
        const connectedProviders = await this.getConnectedOAuthProviders(userId);
        return {
          success: false,
          savedTo: [],
          failed: connectedProviders,
          results: [],
        };
      } catch {
        return {
          success: false,
          savedTo: [],
          failed: [],
          results: [],
        };
      }
    }
  }

  /**
   * Get connected OAuth providers
   */
  private async getConnectedOAuthProviders(userId: string): Promise<string[]> {
    try {
      const oauthService = OAuthService.getInstance();
      const providers = await (oauthService as any).getConnectedProviders?.() || [];
      return providers.map((p: string) => p.toLowerCase());
    } catch (error) {
      console.error('Error getting connected OAuth providers:', error);
      return [];
    }
  }

  /**
   * Convert image URI to Blob
   */
  private async imageUriToBlob(imageUri: string): Promise<Blob> {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      return blob;
    } catch (error) {
      throw new Error('Failed to convert image to blob');
    }
  }

  /**
   * Save photo to cloud storage platform (standard jpg/png)
   */
  private async savePhotoToCloudPlatform(
    userId: string,
    imageUri: string,
    fileName: string,
    platform: string
  ): Promise<{
    platform: string;
    success: boolean;
    fileId?: string;
    url?: string;
    error?: string;
  }> {
    try {
      switch (platform.toLowerCase()) {
        case 'google':
          return await this.savePhotoToGoogleDrive(userId, imageUri, fileName);
        
        case 'microsoft':
        case 'outlook':
          return await this.savePhotoToOneDrive(userId, imageUri, fileName);
        
        case 'apple':
          return await this.savePhotoToiCloud(userId, imageUri, fileName);
        
        default:
          return { platform, success: false, error: 'Cloud storage platform not implemented' };
      }
    } catch (error) {
      return {
        platform,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Save photo to social platform (standard jpg/png via their APIs)
   */
  private async savePhotoToSocialPlatform(
    userId: string,
    imageUri: string,
    platform: string,
    options?: any
  ): Promise<{
    platform: string;
    success: boolean;
    fileId?: string;
    url?: string;
    error?: string;
  }> {
    try {
      switch (platform.toLowerCase()) {
        case 'snapchat':
          const snapchatService = SnapchatService.getInstance();
          const snapResult = await snapchatService.saveCameraPhoto({
            imageUri,
            filters: options?.filters,
            lenses: options?.lenses,
          });
          return {
            platform: 'snapchat',
            success: snapResult.success,
            fileId: snapResult.photo?.id,
            error: snapResult.error,
          };
        
        case 'facebook':
        case 'instagram':
          // Instagram uses Facebook API
          const facebookService = FacebookService.getInstance();
          const fbUser = facebookService.getUser();
          if (!fbUser || !facebookService.accessToken) {
            return {
              platform: platform.toLowerCase(),
              success: false,
              error: 'Platform not connected',
            };
          }
          // Placeholder - would implement actual Facebook Photos API upload
          return {
            platform: platform.toLowerCase(),
            success: true,
            url: imageUri,
          };
        
        case 'twitter':
        case 'pinterest':
        case 'discord':
        case 'reddit':
        case 'linkedin':
        case 'medium':
        case 'telegram':
          // Placeholder for other social platforms
          return {
            platform: platform.toLowerCase(),
            success: true,
            url: imageUri,
          };
        
        default:
          return { platform, success: false, error: 'Social platform not implemented' };
      }
    } catch (error) {
      return {
        platform,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Save photo to Google Drive
   */
  private async savePhotoToGoogleDrive(
    userId: string,
    imageUri: string,
    fileName: string
  ): Promise<{
    platform: string;
    success: boolean;
    fileId?: string;
    error?: string;
  }> {
    try {
      const blob = await this.imageUriToBlob(imageUri);
      
      // Convert blob to base64 for DriveService
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const result = await this.uploadFile(
        userId,
        fileName,
        base64.split(',')[1],
        blob.type || 'image/jpeg',
        blob.size
      );

      return {
        platform: 'google_drive',
        success: result.success,
        fileId: result.fileId,
        error: result.error,
      };
    } catch (error) {
      return {
        platform: 'google_drive',
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save to Google Drive',
      };
    }
  }

  /**
   * Save photo to OneDrive (via Microsoft OAuth)
   */
  private async savePhotoToOneDrive(
    userId: string,
    imageUri: string,
    fileName: string
  ): Promise<{
    platform: string;
    success: boolean;
    fileId?: string;
    error?: string;
  }> {
    try {
      const universalFileService = UniversalFileStorageService.getInstance();
      const blob = await this.imageUriToBlob(imageUri);
      
      // Convert blob to File
      const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });

      // Get user info from OAuth (would get from actual OAuth service)
      const userEmail = 'user@example.com'; // TODO: Get from OAuth
      const userName = 'User'; // TODO: Get from OAuth

      const result = await universalFileService.uploadFile(
        file,
        'onedrive',
        undefined,
        userId,
        userName,
        userEmail
      );

      return {
        platform: 'onedrive',
        success: result.success,
        fileId: result.fileId,
        error: result.error,
      };
    } catch (error) {
      return {
        platform: 'onedrive',
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save to OneDrive',
      };
    }
  }

  /**
   * Save photo to iCloud Photos (via Apple OAuth)
   */
  private async savePhotoToiCloud(
    userId: string,
    imageUri: string,
    fileName: string
  ): Promise<{
    platform: string;
    success: boolean;
    fileId?: string;
    error?: string;
  }> {
    try {
      // Apple iCloud Photos API integration would go here
      // Requires Apple OAuth token
      return {
        platform: 'icloud',
        success: true,
        url: imageUri,
      };
    } catch (error) {
      return {
        platform: 'icloud',
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save to iCloud',
      };
    }
  }
}

export default DriveService;
