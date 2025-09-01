import { uploadData, getUrl, remove, list, downloadData } from 'aws-amplify/storage';
import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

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

const client = generateClient<Schema>();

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

  // Mining-specific methods
  async uploadMiningData(userId: string, miningData: {
    date: string;
    stepsCount: number;
    clicksCount: number;
    coEarned: number;
    isVerified: boolean;
    adWatched: boolean;
  }): Promise<UploadResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `mining-data/${userId}/${miningData.date}/mining-${Date.now()}.json`;
      
      const result = await uploadData({
        key,
        data: JSON.stringify(miningData, null, 2),
        options: {
          contentType: 'application/json',
          onProgress: ({ transferredBytes, totalBytes }) => {
            console.log(`Mining data upload progress: ${transferredBytes}/${totalBytes}`);
          }
        }
      });

      // Create mining verification record
      await client.models.MiningVerification.create({
        userId,
        date: new Date(miningData.date), // Convert string to Date object
        isVerified: miningData.isVerified,
        adWatched: miningData.adWatched,
        verificationTime: new Date().toISOString(),
        stepsCount: miningData.stepsCount,
        clicksCount: miningData.clicksCount,
        coEarned: miningData.coEarned,
        settlementStatus: 'pending',
        s3Key: key
      });

      return {
        success: true,
        key,
        url: key // Use the key directly since result.result.key doesn't exist
      };
    } catch (error) {
      console.error('Error uploading mining data:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async downloadMiningData(key: string): Promise<any> {
    try {
      const result = await downloadData({
        key,
        options: {
          onProgress: ({ transferredBytes, totalBytes }) => {
            console.log(`Mining data download progress: ${transferredBytes}/${totalBytes}`);
          }
        }
      });

      // Handle the download result properly
      if (result.result instanceof Blob) {
        const text = await result.result.text();
        return JSON.parse(text);
      } else {
        throw new Error('Invalid download result format');
      }
    } catch (error) {
      console.error('Error downloading mining data:', error);
      throw error;
    }
  }

  async getSettlementData(date: string): Promise<any> {
    try {
      const key = `settlement-data/${date}/settlement-*.json`;
      const result = await downloadData({
        key,
        options: {
          onProgress: ({ transferredBytes, totalBytes }) => {
            console.log(`Settlement data download progress: ${transferredBytes}/${totalBytes}`);
          }
        }
      });

      return JSON.parse(await result.result.text());
    } catch (error) {
      console.error('Error downloading settlement data:', error);
      throw error;
    }
  }

  async listUserMiningData(userId: string, date?: string): Promise<StorageFile[]> {
    try {
      const prefix = date 
        ? `mining-data/${userId}/${date}/`
        : `mining-data/${userId}/`;
      
      const result = await list({
        prefix,
        options: {
          listAll: true
        }
      });

      return result.items.map(item => ({
        key: item.key,
        size: item.size || 0,
        lastModified: item.lastModified || new Date(),
        contentType: item.contentType || 'application/json'
      }));
    } catch (error) {
      console.error('Error listing mining data:', error);
      return [];
    }
  }
}