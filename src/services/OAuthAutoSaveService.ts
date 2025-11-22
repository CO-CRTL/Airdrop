/**
 * OAuth Auto-Save Service
 * Handles exporting and auto-saving to OAuth providers (Adobe, Figma, Google Drive, etc.)
 * Supports multiple providers simultaneously
 */

import OAuthService from './OAuthService';
import AdobeFigmaDriveService from './AdobeFigmaDriveService';
import DriveService from './DriveService';
import DecentralizedStorageService from './DecentralizedStorageService';

export interface AutoSaveConfig {
  userId: string;
  providers: string[]; // ['adobe', 'figma', 'google', 'microsoft']
  autoSaveEnabled: boolean;
  saveInterval?: number; // milliseconds (default: 30000 = 30s)
  formats?: {
    adobe?: 'psd' | 'pdf' | 'png' | 'svg';
    figma?: 'fig' | 'svg' | 'png' | 'pdf';
    google?: 'pdf' | 'png' | 'jpg';
    microsoft?: 'pdf' | 'png' | 'jpg';
  };
}

export interface ExportResult {
  success: boolean;
  provider: string;
  fileId?: string;
  url?: string;
  error?: string;
}

class OAuthAutoSaveService {
  private static instance: OAuthAutoSaveService;
  private autoSaveConfigs: Map<string, AutoSaveConfig> = new Map();
  private autoSaveIntervals: Map<string, NodeJS.Timeout> = new Map();
  private adobeService: AdobeFigmaDriveService;
  private driveService: DriveService;
  private storageService: DecentralizedStorageService;

  private constructor() {
    this.adobeService = AdobeFigmaDriveService.getInstance();
    this.driveService = DriveService.getInstance();
    this.storageService = DecentralizedStorageService.getInstance();
  }

  public static getInstance(): OAuthAutoSaveService {
    if (!OAuthAutoSaveService.instance) {
      OAuthAutoSaveService.instance = new OAuthAutoSaveService();
    }
    return OAuthAutoSaveService.instance;
  }

  /**
   * Configure auto-save for a user
   */
  public async configureAutoSave(config: AutoSaveConfig): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify OAuth connections for all providers
      const oauthService = OAuthService.getInstance();
      for (const provider of config.providers) {
        const token = await oauthService.getAccessToken(config.userId, provider);
        if (!token) {
          return {
            success: false,
            error: `Not connected to ${provider}. Please connect your ${provider} account first.`,
          };
        }
      }

      // Save config
      this.autoSaveConfigs.set(config.userId, config);

      // Start auto-save interval if enabled
      if (config.autoSaveEnabled) {
        this.startAutoSave(config.userId);
      }

      // Persist config
      await this.storageService.saveData(
        config.userId,
        `oauth_autosave_config_${config.userId}`,
        JSON.stringify(config)
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to configure auto-save',
      };
    }
  }

  /**
   * Start auto-save interval
   */
  private startAutoSave(userId: string): void {
    // Clear existing interval if any
    this.stopAutoSave(userId);

    const config = this.autoSaveConfigs.get(userId);
    if (!config || !config.autoSaveEnabled) return;

    const interval = config.saveInterval || 30000; // Default 30 seconds

    const autoSaveInterval = setInterval(async () => {
      await this.autoSave(userId);
    }, interval);

    this.autoSaveIntervals.set(userId, autoSaveInterval);
  }

  /**
   * Stop auto-save interval
   */
  public stopAutoSave(userId: string): void {
    const interval = this.autoSaveIntervals.get(userId);
    if (interval) {
      clearInterval(interval);
      this.autoSaveIntervals.delete(userId);
    }
  }

  /**
   * Auto-save to all configured providers
   */
  public async autoSave(userId: string, data?: any): Promise<ExportResult[]> {
    const config = this.autoSaveConfigs.get(userId);
    if (!config || !config.autoSaveEnabled) {
      return [];
    }

    const results: ExportResult[] = [];

    // Get current project data if not provided
    const exportData = data || await this.getCurrentProjectData(userId);

    // Export to each provider
    for (const provider of config.providers) {
      try {
        const result = await this.exportToProvider(userId, provider, exportData, config.formats?.[provider as keyof typeof config.formats]);
        results.push(result);
      } catch (error) {
        results.push({
          success: false,
          provider,
          error: error instanceof Error ? error.message : 'Export failed',
        });
      }
    }

    return results;
  }

  /**
   * Export to specific OAuth provider
   */
  public async exportToProvider(
    userId: string,
    provider: string,
    data: any,
    format?: string
  ): Promise<ExportResult> {
    try {
      const oauthService = OAuthService.getInstance();
      const token = await oauthService.getAccessToken(userId, provider);

      if (!token) {
        return {
          success: false,
          provider,
          error: `Not connected to ${provider}`,
        };
      }

      // Convert data to appropriate format
      const exportFormat = format || this.getDefaultFormat(provider);
      const fileData = await this.convertToFormat(data, exportFormat);

      // Upload to provider
      switch (provider) {
        case 'adobe':
          return await this.exportToAdobe(userId, fileData, exportFormat);
        case 'figma':
          return await this.exportToFigma(userId, fileData, exportFormat);
        case 'google':
          return await this.exportToGoogle(userId, fileData, exportFormat);
        case 'microsoft':
          return await this.exportToMicrosoft(userId, fileData, exportFormat);
        default:
          return {
            success: false,
            provider,
            error: `Unsupported provider: ${provider}`,
          };
      }
    } catch (error) {
      return {
        success: false,
        provider,
        error: error instanceof Error ? error.message : 'Export failed',
      };
    }
  }

  /**
   * Export to Adobe Creative Cloud
   */
  private async exportToAdobe(userId: string, fileData: string, format: string): Promise<ExportResult> {
    // Use Adobe API to upload file
    const oauthService = OAuthService.getInstance();
    const token = await oauthService.getAccessToken(userId, 'adobe');

    const fileName = `autosave_${Date.now()}.${format}`;
    const response = await fetch('https://cc-api.adobe.io/v1/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: fileName,
        data: fileData,
        format,
      }),
    });

    if (!response.ok) {
      throw new Error(`Adobe API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      provider: 'adobe',
      fileId: data.id,
      url: data.url,
    };
  }

  /**
   * Export to Figma
   */
  private async exportToFigma(userId: string, fileData: string, format: string): Promise<ExportResult> {
    // Use Figma API to upload file
    const oauthService = OAuthService.getInstance();
    const token = await oauthService.getAccessToken(userId, 'figma');

    const fileName = `autosave_${Date.now()}.${format}`;
    const response = await fetch('https://api.figma.com/v1/files', {
      method: 'POST',
      headers: {
        'X-Figma-Token': token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: fileName,
        data: fileData,
      }),
    });

    if (!response.ok) {
      throw new Error(`Figma API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      provider: 'figma',
      fileId: data.key,
      url: data.url,
    };
  }

  /**
   * Export to Google Drive
   */
  private async exportToGoogle(userId: string, fileData: string, format: string): Promise<ExportResult> {
    const fileName = `autosave_${Date.now()}.${format}`;
    const result = await this.driveService.uploadFile(
      userId,
      fileName,
      fileData,
      this.getMimeType(format),
      fileData.length
    );

    return {
      success: result.success,
      provider: 'google',
      fileId: result.fileId,
      url: result.url,
      error: result.error,
    };
  }

  /**
   * Export to Microsoft OneDrive
   */
  private async exportToMicrosoft(userId: string, fileData: string, format: string): Promise<ExportResult> {
    const oauthService = OAuthService.getInstance();
    const token = await oauthService.getAccessToken(userId, 'microsoft');

    const fileName = `autosave_${Date.now()}.${format}`;
    const response = await fetch('https://graph.microsoft.com/v1.0/me/drive/root/children', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: fileName,
        file: {
          content: fileData,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Microsoft API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      provider: 'microsoft',
      fileId: data.id,
      url: data.webUrl,
    };
  }

  /**
   * Get current project data to export
   */
  private async getCurrentProjectData(userId: string): Promise<any> {
    // This would fetch the current creative project, flow, or design data
    // For now, return a placeholder structure
    return {
      type: 'creative_project',
      userId,
      timestamp: new Date().toISOString(),
      data: {},
    };
  }

  /**
   * Convert data to specified format
   */
  private async convertToFormat(data: any, format: string): Promise<string> {
    // Convert project data to the requested format
    // This would use appropriate converters (e.g., canvas to PNG, JSON to SVG, etc.)
    return JSON.stringify(data);
  }

  /**
   * Get default format for provider
   */
  private getDefaultFormat(provider: string): string {
    const defaults: Record<string, string> = {
      adobe: 'pdf',
      figma: 'svg',
      google: 'pdf',
      microsoft: 'pdf',
    };
    return defaults[provider] || 'json';
  }

  /**
   * Get MIME type for format
   */
  private getMimeType(format: string): string {
    const mimeTypes: Record<string, string> = {
      pdf: 'application/pdf',
      png: 'image/png',
      jpg: 'image/jpeg',
      svg: 'image/svg+xml',
      json: 'application/json',
      psd: 'image/vnd.adobe.photoshop',
      ai: 'application/postscript',
      fig: 'application/fig',
    };
    return mimeTypes[format] || 'application/octet-stream';
  }

  /**
   * Get auto-save config for user
   */
  public getAutoSaveConfig(userId: string): AutoSaveConfig | null {
    return this.autoSaveConfigs.get(userId) || null;
  }

  /**
   * Load auto-save config from storage
   */
  public async loadAutoSaveConfig(userId: string): Promise<AutoSaveConfig | null> {
    try {
      const data = await this.storageService.getData(userId, `oauth_autosave_config_${userId}`);
      if (data) {
        const config = JSON.parse(data) as AutoSaveConfig;
        this.autoSaveConfigs.set(userId, config);
        if (config.autoSaveEnabled) {
          this.startAutoSave(userId);
        }
        return config;
      }
    } catch (error) {
      console.error('Error loading auto-save config:', error);
    }
    return null;
  }
}

export default OAuthAutoSaveService;

