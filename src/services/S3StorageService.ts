import { uploadData, getUrl, remove, list } from 'aws-amplify/storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface StorageFile {
  key: string;
  size: number;
  lastModified: Date;
  contentType: string;
}

export interface UploadResult {
  success: boolean;
  key?: string;
  url?: string;
  error?: string;
}

export interface DownloadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export default class S3StorageService {
  private static instance: S3StorageService;

  private constructor() {}

  public static getInstance(): S3StorageService {
    if (!S3StorageService.instance) {
      S3StorageService.instance = new S3StorageService();
    }
    return S3StorageService.instance;
  }

  async uploadFile(
    file: File | Blob,
    key: string,
    contentType?: string,
    metadata?: Record<string, string>
  ): Promise<UploadResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const uploadOptions = {
        data: file,
        key: `${user.username}/${key}`,
        options: {
          accessLevel: 'private',
          contentType: contentType || file.type,
          metadata: metadata || {}
        }
      };

      const result = await uploadData(uploadOptions);
      console.log('File uploaded successfully:', result);

      return {
        success: true,
        key: result.key,
        url: await this.getFileUrl(result.key)
      };
    } catch (error) {
      console.error('Failed to upload file:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      };
    }
  }

  async downloadFile(key: string): Promise<DownloadResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const fullKey = `${user.username}/${key}`;
      const url = await getUrl({
        key: fullKey,
        options: {
          accessLevel: 'private',
          validateObjectExistence: true
        }
      });

      return {
        success: true,
        url: url.url.toString()
      };
    } catch (error) {
      console.error('Failed to download file:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Download failed'
      };
    }
  }

  async deleteFile(key: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const fullKey = `${user.username}/${key}`;
      await remove({
        key: fullKey,
        options: {
          accessLevel: 'private'
        }
      });

      console.log('File deleted successfully:', fullKey);
      return true;
    } catch (error) {
      console.error('Failed to delete file:', error);
      return false;
    }
  }

  async listFiles(prefix?: string): Promise<StorageFile[]> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const userPrefix = `${user.username}/${prefix || ''}`;
      const result = await list({
        prefix: userPrefix,
        options: {
          accessLevel: 'private'
        }
      });

      return result.results.map(item => ({
        key: item.key,
        size: item.size || 0,
        lastModified: item.lastModified || new Date(),
        contentType: item.contentType || 'application/octet-stream'
      }));
    } catch (error) {
      console.error('Failed to list files:', error);
      return [];
    }
  }

  async getFileUrl(key: string): Promise<string> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const fullKey = `${user.username}/${key}`;
      const url = await getUrl({
        key: fullKey,
        options: {
          accessLevel: 'private',
          expiresIn: 3600 // 1 hour
        }
      });

      return url.url.toString();
    } catch (error) {
      console.error('Failed to get file URL:', error);
      throw error;
    }
  }

  async uploadProfilePicture(file: File): Promise<UploadResult> {
    return this.uploadFile(
      file,
      'profile-picture',
      file.type,
      { category: 'profile' }
    );
  }

  async uploadMiningProof(file: File, sessionId: string): Promise<UploadResult> {
    return this.uploadFile(
      file,
      `mining-proofs/${sessionId}`,
      file.type,
      { category: 'mining', sessionId }
    );
  }

  async uploadSettlementDocument(file: File, settlementId: string): Promise<UploadResult> {
    return this.uploadFile(
      file,
      `settlements/${settlementId}`,
      file.type,
      { category: 'settlement', settlementId }
    );
  }

  async cleanupOldFiles(daysOld: number = 30): Promise<number> {
    try {
      const files = await this.listFiles();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      let deletedCount = 0;
      for (const file of files) {
        if (file.lastModified < cutoffDate) {
          const key = file.key.split('/').slice(1).join('/'); // Remove username prefix
          if (await this.deleteFile(key)) {
            deletedCount++;
          }
        }
      }

      console.log(`Cleaned up ${deletedCount} old files`);
      return deletedCount;
    } catch (error) {
      console.error('Failed to cleanup old files:', error);
      return 0;
    }
  }
}