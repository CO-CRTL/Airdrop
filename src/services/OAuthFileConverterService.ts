/**
 * OAuth File Converter Service
 * Uses OAuth APIs (Google Drive, Microsoft OneDrive, Adobe, etc.) for file conversion
 */

import OAuthService from './OAuthService';
import DriveService from './DriveService';

export interface ConversionOptions {
  format: string;
  quality?: 'low' | 'medium' | 'high';
  resolution?: { width: number; height: number };
  compression?: number;
}

export interface OAuthConverterProvider {
  id: string;
  name: string;
  supportedFormats: string[];
  conversionEndpoints: string[];
}

export interface ConversionResult {
  success: boolean;
  convertedFileId?: string;
  downloadUrl?: string;
  error?: string;
  provider?: string;
}

class OAuthFileConverterService {
  private static instance: OAuthFileConverterService;
  private providers: Map<string, OAuthConverterProvider> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): OAuthFileConverterService {
    if (!OAuthFileConverterService.instance) {
      OAuthFileConverterService.instance = new OAuthFileConverterService();
    }
    return OAuthFileConverterService.instance;
  }

  /**
   * Initialize OAuth converter providers
   */
  private initializeProviders(): void {
    // Google Drive API for conversions
    this.providers.set('google', {
      id: 'google',
      name: 'Google Drive',
      supportedFormats: ['pdf', 'docx', 'xlsx', 'pptx', 'jpg', 'png'],
      conversionEndpoints: [
        'https://www.googleapis.com/drive/v3/files/{fileId}/export',
      ],
    });

    // Microsoft OneDrive/Office Online
    this.providers.set('microsoft', {
      id: 'microsoft',
      name: 'Microsoft Office',
      supportedFormats: ['pdf', 'docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp'],
      conversionEndpoints: [
        'https://graph.microsoft.com/v1.0/me/drive/items/{fileId}/content',
      ],
    });

    // Adobe Creative Cloud API
    this.providers.set('adobe', {
      id: 'adobe',
      name: 'Adobe Creative Cloud',
      supportedFormats: ['psd', 'ai', 'pdf', 'jpg', 'png', 'svg'],
      conversionEndpoints: [
        'https://cc-api.adobe.io/v1/files/{fileId}/export',
      ],
    });

    // Figma API
    this.providers.set('figma', {
      id: 'figma',
      name: 'Figma',
      supportedFormats: ['fig', 'svg', 'pdf', 'png', 'jpg'],
      conversionEndpoints: [
        'https://api.figma.com/v1/files/{fileKey}/images',
      ],
    });
  }

  /**
   * Convert file using OAuth provider
   */
  public async convertFile(
    userId: string,
    fileId: string,
    sourceFormat: string,
    targetFormat: string,
    providerId: string = 'google',
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    try {
      const provider = this.providers.get(providerId);
      if (!provider) {
        return { success: false, error: 'Unsupported provider' };
      }

      if (!provider.supportedFormats.includes(targetFormat)) {
        return {
          success: false,
          error: `Provider ${provider.name} does not support ${targetFormat} format`,
        };
      }

      const oauthService = OAuthService.getInstance();
      const accessToken = await oauthService.getAccessToken(userId, providerId as any);

      if (!accessToken) {
        return {
          success: false,
          error: `Not authenticated with ${provider.name}. Please connect your account first.`,
        };
      }

      // Convert based on provider
      switch (providerId) {
        case 'google':
          return await this.convertWithGoogle(userId, fileId, sourceFormat, targetFormat, accessToken, options);
        case 'microsoft':
          return await this.convertWithMicrosoft(userId, fileId, sourceFormat, targetFormat, accessToken, options);
        case 'adobe':
          return await this.convertWithAdobe(userId, fileId, sourceFormat, targetFormat, accessToken, options);
        case 'figma':
          return await this.convertWithFigma(userId, fileId, sourceFormat, targetFormat, accessToken, options);
        default:
          return { success: false, error: 'Unsupported provider' };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Conversion failed',
      };
    }
  }

  /**
   * Convert using Google Drive API
   */
  private async convertWithGoogle(
    userId: string,
    fileId: string,
    sourceFormat: string,
    targetFormat: string,
    accessToken: string,
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    try {
      // Map formats to Google Drive export MIME types
      const mimeTypeMap: { [key: string]: string } = {
        pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        jpg: 'image/jpeg',
        png: 'image/png',
      };

      const exportMimeType = mimeTypeMap[targetFormat];
      if (!exportMimeType) {
        return { success: false, error: 'Unsupported target format for Google Drive' };
      }

      // Export file from Google Drive
      const exportUrl = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=${encodeURIComponent(exportMimeType)}`;
      
      const response = await fetch(exportUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Google Drive API error: ${response.status}`);
      }

      const blob = await response.blob();
      const base64 = await this.blobToBase64(blob);

      // Upload converted file to Drive
      const driveService = DriveService.getInstance();
      const uploadResult = await driveService.uploadFile(
        userId,
        `converted_${fileId}.${targetFormat}`,
        base64.split(',')[1],
        exportMimeType,
        blob.size
      );

      if (uploadResult.success) {
        return {
          success: true,
          convertedFileId: uploadResult.fileId,
          provider: 'google',
        };
      }

      return { success: false, error: 'Failed to save converted file' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Google conversion failed',
      };
    }
  }

  /**
   * Convert using Microsoft Office Online API
   */
  private async convertWithMicrosoft(
    userId: string,
    fileId: string,
    sourceFormat: string,
    targetFormat: string,
    accessToken: string,
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    try {
      // Microsoft Graph API for file conversion
      const convertUrl = `https://graph.microsoft.com/v1.0/me/drive/items/${fileId}/content?format=${targetFormat}`;

      const response = await fetch(convertUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Microsoft API error: ${response.status}`);
      }

      const blob = await response.blob();
      const base64 = await this.blobToBase64(blob);

      // Upload to Drive
      const driveService = DriveService.getInstance();
      const mimeType = this.getMimeType(targetFormat);
      const uploadResult = await driveService.uploadFile(
        userId,
        `converted_${fileId}.${targetFormat}`,
        base64.split(',')[1],
        mimeType,
        blob.size
      );

      if (uploadResult.success) {
        return {
          success: true,
          convertedFileId: uploadResult.fileId,
          provider: 'microsoft',
        };
      }

      return { success: false, error: 'Failed to save converted file' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Microsoft conversion failed',
      };
    }
  }

  /**
   * Convert using Adobe Creative Cloud API
   */
  private async convertWithAdobe(
    userId: string,
    fileId: string,
    sourceFormat: string,
    targetFormat: string,
    accessToken: string,
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    try {
      const exportUrl = `https://cc-api.adobe.io/v1/files/${fileId}/export`;

      const response = await fetch(exportUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          format: targetFormat,
          quality: options?.quality || 'high',
        }),
      });

      if (!response.ok) {
        throw new Error(`Adobe API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        downloadUrl: data.downloadUrl,
        provider: 'adobe',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Adobe conversion failed',
      };
    }
  }

  /**
   * Convert using Figma API
   */
  private async convertWithFigma(
    userId: string,
    fileId: string,
    sourceFormat: string,
    targetFormat: string,
    accessToken: string,
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    try {
      // Figma export API
      const exportUrl = `https://api.figma.com/v1/images/${fileId}?format=${targetFormat}`;

      const response = await fetch(exportUrl, {
        headers: {
          'X-Figma-Token': accessToken,
        },
      });

      if (!response.ok) {
        throw new Error(`Figma API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        downloadUrl: data.images?.[0] || data.url,
        provider: 'figma',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Figma conversion failed',
      };
    }
  }

  /**
   * Get available converter providers
   */
  public getAvailableProviders(): OAuthConverterProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get supported formats for a provider
   */
  public getSupportedFormats(providerId: string): string[] {
    const provider = this.providers.get(providerId);
    return provider?.supportedFormats || [];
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

  /**
   * Get MIME type from format
   */
  private getMimeType(format: string): string {
    const mimeTypes: { [key: string]: string } = {
      pdf: 'application/pdf',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
    };
    return mimeTypes[format.toLowerCase()] || 'application/octet-stream';
  }
}

export default OAuthFileConverterService;

