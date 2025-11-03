/**
 * Adobe & Figma Creative Cloud Drive Integration
 * Access Adobe/Figma files similar to Microsoft/Google suites
 */

import OAuthService from './OAuthService';
import DriveService from './DriveService';

export interface CreativeCloudFile {
  id: string;
  name: string;
  type: 'adobe' | 'figma';
  format: 'psd' | 'ai' | 'xd' | 'fig' | 'sketch' | 'pdf' | 'png' | 'jpg';
  thumbnailUrl?: string;
  previewUrl?: string;
  size: number;
  createdAt: Date;
  updatedAt: Date;
  owner?: string;
  shareUrl?: string;
}

export interface AdobeProject {
  id: string;
  name: string;
  type: 'photoshop' | 'illustrator' | 'xd' | 'after-effects' | 'premiere';
  thumbnailUrl?: string;
  createdAt: Date;
}

export interface FigmaFile {
  id: string;
  name: string;
  key: string;
  thumbnailUrl?: string;
  lastModified: Date;
  teamId?: string;
}

class AdobeFigmaDriveService {
  private static instance: AdobeFigmaDriveService;
  private readonly ADOBE_API_BASE = 'https://cc-api.adobe.io/v1';
  private readonly FIGMA_API_BASE = 'https://api.figma.com/v1';

  private constructor() {}

  public static getInstance(): AdobeFigmaDriveService {
    if (!AdobeFigmaDriveService.instance) {
      AdobeFigmaDriveService.instance = new AdobeFigmaDriveService();
    }
    return AdobeFigmaDriveService.instance;
  }

  /**
   * Connect Adobe Creative Cloud account via OAuth
   */
  public async connectAdobe(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.authorize(userId, 'adobe', [
        'openid',
        'creative_sdk',
        'cc_files',
        'cc_libraries',
      ]);

      return {
        success: result.success,
        error: result.error,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect Adobe',
      };
    }
  }

  /**
   * Connect Figma account via OAuth
   */
  public async connectFigma(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.authorize(userId, 'figma', [
        'file_read',
        'team_read',
      ]);

      return {
        success: result.success,
        error: result.error,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect Figma',
      };
    }
  }

  /**
   * Get Adobe Creative Cloud files
   */
  public async getAdobeFiles(userId: string): Promise<{ success: boolean; files?: CreativeCloudFile[]; error?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const token = await oauthService.getAccessToken(userId, 'adobe');
      
      if (!token) {
        return { success: false, error: 'Not connected to Adobe. Please connect your Adobe account first.' };
      }

      const response = await fetch(`${this.ADOBE_API_BASE}/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Adobe API error: ${response.status}`);
      }

      const data = await response.json();
      const files: CreativeCloudFile[] = (data.projects || []).map((project: any) => ({
        id: project.id,
        name: project.name,
        type: 'adobe',
        format: this.detectAdobeFormat(project.type),
        thumbnailUrl: project.thumbnailUrl,
        size: project.size || 0,
        createdAt: new Date(project.createdAt),
        updatedAt: new Date(project.updatedAt),
        owner: project.owner,
      }));

      return { success: true, files };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get Adobe files',
      };
    }
  }

  /**
   * Get Figma files
   */
  public async getFigmaFiles(userId: string): Promise<{ success: boolean; files?: CreativeCloudFile[]; error?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const token = await oauthService.getAccessToken(userId, 'figma');
      
      if (!token) {
        return { success: false, error: 'Not connected to Figma. Please connect your Figma account first.' };
      }

      const response = await fetch(`${this.FIGMA_API_BASE}/files`, {
        headers: {
          'X-Figma-Token': token,
        },
      });

      if (!response.ok) {
        throw new Error(`Figma API error: ${response.status}`);
      }

      const data = await response.json();
      const files: CreativeCloudFile[] = (data.files || []).map((file: any) => ({
        id: file.key,
        name: file.name,
        type: 'figma',
        format: 'fig',
        thumbnailUrl: file.thumbnail_url,
        size: 0,
        createdAt: new Date(file.created_at),
        updatedAt: new Date(file.last_modified),
        shareUrl: `https://figma.com/file/${file.key}`,
      }));

      return { success: true, files };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get Figma files',
      };
    }
  }

  /**
   * Import Adobe/Figma file to Drive
   */
  public async importToDrive(
    userId: string,
    fileId: string,
    fileType: 'adobe' | 'figma'
  ): Promise<{ success: boolean; fileId?: string; error?: string }> {
    try {
      const driveService = DriveService.getInstance();
      let fileData: string = '';
      let fileName: string = '';
      let mimeType: string = '';

      if (fileType === 'adobe') {
        const exportResult = await this.exportAdobeFile(userId, fileId);
        if (!exportResult.success || !exportResult.downloadUrl) {
          return { success: false, error: 'Failed to export Adobe file' };
        }
        
        // Download the file
        const fileResponse = await fetch(exportResult.downloadUrl);
        const blob = await fileResponse.blob();
        fileData = await this.blobToBase64(blob);
        fileName = exportResult.fileName || `adobe-${fileId}.pdf`;
        mimeType = exportResult.mimeType || 'application/pdf';
      } else {
        const exportResult = await this.exportFigmaFile(userId, fileId);
        if (!exportResult.success || !exportResult.downloadUrl) {
          return { success: false, error: 'Failed to export Figma file' };
        }
        
        const fileResponse = await fetch(exportResult.downloadUrl);
        const blob = await fileResponse.blob();
        fileData = await this.blobToBase64(blob);
        fileName = exportResult.fileName || `figma-${fileId}.pdf`;
        mimeType = exportResult.mimeType || 'application/pdf';
      }

      const result = await driveService.uploadFile(
        userId,
        fileName,
        fileData.split(',')[1],
        mimeType,
        fileData.length
      );

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to import to Drive',
      };
    }
  }

  /**
   * Export Adobe file
   */
  private async exportAdobeFile(
    userId: string,
    fileId: string
  ): Promise<{ success: boolean; downloadUrl?: string; fileName?: string; mimeType?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const token = await oauthService.getAccessToken(userId, 'adobe');
      
      if (!token) {
        return { success: false };
      }

      const response = await fetch(`${this.ADOBE_API_BASE}/files/${fileId}/export`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          format: 'pdf',
          quality: 'high',
        }),
      });

      if (!response.ok) {
        throw new Error(`Adobe API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        downloadUrl: data.downloadUrl,
        fileName: data.fileName || `${fileId}.pdf`,
        mimeType: 'application/pdf',
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Export Figma file
   */
  private async exportFigmaFile(
    userId: string,
    fileId: string
  ): Promise<{ success: boolean; downloadUrl?: string; fileName?: string; mimeType?: string }> {
    try {
      const oauthService = OAuthService.getInstance();
      const token = await oauthService.getAccessToken(userId, 'figma');
      
      if (!token) {
        return { success: false };
      }

      const response = await fetch(`${this.FIGMA_API_BASE}/files/${fileId}/images`, {
        headers: {
          'X-Figma-Token': token,
        },
      });

      if (!response.ok) {
        throw new Error(`Figma API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        downloadUrl: data.images?.[0] || data.url,
        fileName: `${fileId}.png`,
        mimeType: 'image/png',
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Detect Adobe file format from type
   */
  private detectAdobeFormat(type: string): 'psd' | 'ai' | 'xd' {
    if (type.includes('photoshop')) return 'psd';
    if (type.includes('illustrator')) return 'ai';
    if (type.includes('xd')) return 'xd';
    return 'psd';
  }

  /**
   * Convert blob to base64
   */
  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
}

export default AdobeFigmaDriveService;

