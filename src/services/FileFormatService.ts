import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FileFormatInfo {
  extension: string;
  mimeType: string;
  category: 'document' | 'image' | 'video' | 'audio' | 'spreadsheet' | 'presentation' | 'archive' | 'other';
  supported: boolean;
  converterAvailable: boolean;
  maxSize: number; // in MB
  description: string;
}

export interface ConversionResult {
  success: boolean;
  originalFormat: string;
  convertedFormat: string;
  filePath?: string;
  error?: string;
  sizeReduction?: number; // percentage
}

class FileFormatService {
  private static instance: FileFormatService;
  private readonly SUPPORTED_FORMATS: FileFormatInfo[] = [
    // Documents
    { extension: 'pdf', mimeType: 'application/pdf', category: 'document', supported: true, converterAvailable: false, maxSize: 50, description: 'Portable Document Format' },
    { extension: 'doc', mimeType: 'application/msword', category: 'document', supported: true, converterAvailable: true, maxSize: 25, description: 'Microsoft Word Document' },
    { extension: 'docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', category: 'document', supported: true, converterAvailable: true, maxSize: 25, description: 'Microsoft Word Document (Open XML)' },
    { extension: 'txt', mimeType: 'text/plain', category: 'document', supported: true, converterAvailable: false, maxSize: 10, description: 'Plain Text File' },
    { extension: 'rtf', mimeType: 'application/rtf', category: 'document', supported: true, converterAvailable: true, maxSize: 20, description: 'Rich Text Format' },
    
    // Spreadsheets
    { extension: 'xls', mimeType: 'application/vnd.ms-excel', category: 'spreadsheet', supported: true, converterAvailable: true, maxSize: 25, description: 'Microsoft Excel Spreadsheet' },
    { extension: 'xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', category: 'spreadsheet', supported: true, converterAvailable: true, maxSize: 25, description: 'Microsoft Excel Spreadsheet (Open XML)' },
    { extension: 'csv', mimeType: 'text/csv', category: 'spreadsheet', supported: true, converterAvailable: false, maxSize: 15, description: 'Comma-Separated Values' },
    { extension: 'ods', mimeType: 'application/vnd.oasis.opendocument.spreadsheet', category: 'spreadsheet', supported: true, converterAvailable: true, maxSize: 25, description: 'OpenDocument Spreadsheet' },
    
    // Presentations
    { extension: 'ppt', mimeType: 'application/vnd.ms-powerpoint', category: 'presentation', supported: true, converterAvailable: true, maxSize: 30, description: 'Microsoft PowerPoint Presentation' },
    { extension: 'pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', category: 'presentation', supported: true, converterAvailable: true, maxSize: 30, description: 'Microsoft PowerPoint Presentation (Open XML)' },
    { extension: 'odp', mimeType: 'application/vnd.oasis.opendocument.presentation', category: 'presentation', supported: true, converterAvailable: true, maxSize: 30, description: 'OpenDocument Presentation' },
    
    // Images
    { extension: 'jpg', mimeType: 'image/jpeg', category: 'image', supported: true, converterAvailable: true, maxSize: 20, description: 'JPEG Image' },
    { extension: 'jpeg', mimeType: 'image/jpeg', category: 'image', supported: true, converterAvailable: true, maxSize: 20, description: 'JPEG Image' },
    { extension: 'png', mimeType: 'image/png', category: 'image', supported: true, converterAvailable: true, maxSize: 25, description: 'PNG Image' },
    { extension: 'gif', mimeType: 'image/gif', category: 'image', supported: true, converterAvailable: true, maxSize: 15, description: 'GIF Image' },
    { extension: 'bmp', mimeType: 'image/bmp', category: 'image', supported: true, converterAvailable: true, maxSize: 30, description: 'Bitmap Image' },
    { extension: 'svg', mimeType: 'image/svg+xml', category: 'image', supported: true, converterAvailable: true, maxSize: 10, description: 'Scalable Vector Graphics' },
    { extension: 'webp', mimeType: 'image/webp', category: 'image', supported: true, converterAvailable: true, maxSize: 20, description: 'WebP Image' },
    
    // Videos
    { extension: 'mp4', mimeType: 'video/mp4', category: 'video', supported: true, converterAvailable: true, maxSize: 100, description: 'MP4 Video' },
    { extension: 'avi', mimeType: 'video/x-msvideo', category: 'video', supported: true, converterAvailable: true, maxSize: 200, description: 'AVI Video' },
    { extension: 'mov', mimeType: 'video/quicktime', category: 'video', supported: true, converterAvailable: true, maxSize: 200, description: 'QuickTime Movie' },
    { extension: 'wmv', mimeType: 'video/x-ms-wmv', category: 'video', supported: true, converterAvailable: true, maxSize: 150, description: 'Windows Media Video' },
    { extension: 'webm', mimeType: 'video/webm', category: 'video', supported: true, converterAvailable: true, maxSize: 100, description: 'WebM Video' },
    
    // Audio
    { extension: 'mp3', mimeType: 'audio/mpeg', category: 'audio', supported: true, converterAvailable: true, maxSize: 50, description: 'MP3 Audio' },
    { extension: 'wav', mimeType: 'audio/wav', category: 'audio', supported: true, converterAvailable: true, maxSize: 100, description: 'WAV Audio' },
    { extension: 'flac', mimeType: 'audio/flac', category: 'audio', supported: true, converterAvailable: true, maxSize: 200, description: 'FLAC Audio' },
    { extension: 'aac', mimeType: 'audio/aac', category: 'audio', supported: true, converterAvailable: true, maxSize: 50, description: 'AAC Audio' },
    { extension: 'ogg', mimeType: 'audio/ogg', category: 'audio', supported: true, converterAvailable: true, maxSize: 50, description: 'OGG Audio' },
    
    // Archives
    { extension: 'zip', mimeType: 'application/zip', category: 'archive', supported: true, converterAvailable: false, maxSize: 100, description: 'ZIP Archive' },
    { extension: 'rar', mimeType: 'application/x-rar-compressed', category: 'archive', supported: true, converterAvailable: false, maxSize: 100, description: 'RAR Archive' },
    { extension: '7z', mimeType: 'application/x-7z-compressed', category: 'archive', supported: true, converterAvailable: false, maxSize: 100, description: '7-Zip Archive' },
    { extension: 'tar', mimeType: 'application/x-tar', category: 'archive', supported: true, converterAvailable: false, maxSize: 100, description: 'TAR Archive' },
    { extension: 'gz', mimeType: 'application/gzip', category: 'archive', supported: true, converterAvailable: false, maxSize: 100, description: 'GZIP Archive' },
  ];

  public static getInstance(): FileFormatService {
    if (!FileFormatService.instance) {
      FileFormatService.instance = new FileFormatService();
    }
    return FileFormatService.instance;
  }

  /**
   * Get file format information by extension
   */
  public getFileFormatInfo(extension: string): FileFormatInfo | null {
    const cleanExtension = extension.toLowerCase().replace('.', '');
    return this.SUPPORTED_FORMATS.find(format => format.extension === cleanExtension) || null;
  }

  /**
   * Check if file format is supported
   */
  public isFileFormatSupported(extension: string): boolean {
    const formatInfo = this.getFileFormatInfo(extension);
    return formatInfo?.supported || false;
  }

  /**
   * Check if file can be converted
   */
  public canConvertFile(extension: string): boolean {
    const formatInfo = this.getFileFormatInfo(extension);
    return formatInfo?.converterAvailable || false;
  }

  /**
   * Get supported formats by category
   */
  public getFormatsByCategory(category: string): FileFormatInfo[] {
    return this.SUPPORTED_FORMATS.filter(format => format.category === category);
  }

  /**
   * Get all supported formats
   */
  public getAllSupportedFormats(): FileFormatInfo[] {
    return this.SUPPORTED_FORMATS.filter(format => format.supported);
  }

  /**
   * Get conversion options for a file
   */
  public getConversionOptions(extension: string): FileFormatInfo[] {
    const formatInfo = this.getFileFormatInfo(extension);
    if (!formatInfo || !formatInfo.converterAvailable) {
      return [];
    }

    // Define conversion targets based on source format
    const conversionMap: { [key: string]: string[] } = {
      'doc': ['pdf', 'txt', 'rtf'],
      'docx': ['pdf', 'txt', 'rtf'],
      'xls': ['pdf', 'csv', 'xlsx'],
      'xlsx': ['pdf', 'csv', 'xls'],
      'ppt': ['pdf', 'pptx'],
      'pptx': ['pdf', 'ppt'],
      'jpg': ['png', 'webp', 'bmp'],
      'jpeg': ['png', 'webp', 'bmp'],
      'png': ['jpg', 'webp', 'bmp'],
      'gif': ['mp4', 'webm'],
      'bmp': ['jpg', 'png', 'webp'],
      'svg': ['png', 'jpg'],
      'webp': ['jpg', 'png'],
      'mp4': ['webm', 'avi'],
      'avi': ['mp4', 'webm'],
      'mov': ['mp4', 'webm'],
      'wmv': ['mp4', 'webm'],
      'webm': ['mp4', 'avi'],
      'mp3': ['wav', 'aac', 'ogg'],
      'wav': ['mp3', 'aac', 'ogg'],
      'flac': ['mp3', 'wav', 'aac'],
      'aac': ['mp3', 'wav', 'ogg'],
      'ogg': ['mp3', 'wav', 'aac'],
    };

    const targetExtensions = conversionMap[formatInfo.extension] || [];
    return targetExtensions
      .map(ext => this.getFileFormatInfo(ext))
      .filter(format => format !== null) as FileFormatInfo[];
  }

  /**
   * Convert file to target format
   */
  public async convertFile(
    filePath: string,
    targetExtension: string,
    options?: {
      quality?: number;
      compression?: number;
      resolution?: { width: number; height: number };
    }
  ): Promise<ConversionResult> {
    try {
      const sourceFormat = this.getFileFormatInfo(this.getFileExtension(filePath));
      const targetFormat = this.getFileFormatInfo(targetExtension);

      if (!sourceFormat || !targetFormat) {
        return {
          success: false,
          originalFormat: sourceFormat?.extension || 'unknown',
          convertedFormat: targetExtension,
          error: 'Unsupported file format',
        };
      }

      if (!sourceFormat.converterAvailable) {
        return {
          success: false,
          originalFormat: sourceFormat.extension,
          convertedFormat: targetExtension,
          error: 'File format cannot be converted',
        };
      }

      // Simulate conversion process
      const convertedPath = await this.simulateConversion(filePath, targetExtension, options);
      
      return {
        success: true,
        originalFormat: sourceFormat.extension,
        convertedFormat: targetExtension,
        filePath: convertedPath,
        sizeReduction: this.calculateSizeReduction(sourceFormat, targetFormat),
      };
    } catch (error) {
      return {
        success: false,
        originalFormat: 'unknown',
        convertedFormat: targetExtension,
        error: error instanceof Error ? error.message : 'Conversion failed',
      };
    }
  }

  /**
   * Validate file size against format limits
   */
  public validateFileSize(fileSize: number, extension: string): {
    valid: boolean;
    maxSize: number;
    currentSize: number;
    error?: string;
  } {
    const formatInfo = this.getFileFormatInfo(extension);
    const maxSizeBytes = (formatInfo?.maxSize || 0) * 1024 * 1024; // Convert MB to bytes
    const currentSizeMB = fileSize / (1024 * 1024);

    return {
      valid: fileSize <= maxSizeBytes,
      maxSize: formatInfo?.maxSize || 0,
      currentSize: currentSizeMB,
      error: fileSize > maxSizeBytes ? `File size exceeds maximum allowed size of ${formatInfo?.maxSize || 0}MB` : undefined,
    };
  }

  /**
   * Get file extension from path
   */
  private getFileExtension(filePath: string): string {
    const parts = filePath.split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }

  /**
   * Simulate file conversion (replace with actual conversion logic)
   */
  private async simulateConversion(
    filePath: string,
    targetExtension: string,
    options?: any
  ): Promise<string> {
    // Simulate conversion delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate converted file path
    const pathParts = filePath.split('.');
    pathParts[pathParts.length - 1] = targetExtension;
    return pathParts.join('.');
  }

  /**
   * Calculate potential size reduction from conversion
   */
  private calculateSizeReduction(source: FileFormatInfo, target: FileFormatInfo): number {
    // Simple size reduction estimation based on format types
    const reductionMap: { [key: string]: number } = {
      'doc-to-pdf': 15,
      'docx-to-pdf': 10,
      'xls-to-csv': 30,
      'xlsx-to-csv': 25,
      'ppt-to-pdf': 20,
      'pptx-to-pdf': 15,
      'jpg-to-webp': 25,
      'png-to-webp': 30,
      'bmp-to-jpg': 50,
      'wav-to-mp3': 60,
      'flac-to-mp3': 70,
      'avi-to-mp4': 20,
      'mov-to-mp4': 15,
    };

    const key = `${source.extension}-to-${target.extension}`;
    return reductionMap[key] || 0;
  }

  /**
   * Get file format statistics
   */
  public getFileFormatStats(): {
    totalFormats: number;
    supportedFormats: number;
    convertibleFormats: number;
    categories: { [key: string]: number };
  } {
    const supported = this.SUPPORTED_FORMATS.filter(f => f.supported);
    const convertible = this.SUPPORTED_FORMATS.filter(f => f.converterAvailable);
    
    const categories: { [key: string]: number } = {};
    this.SUPPORTED_FORMATS.forEach(format => {
      categories[format.category] = (categories[format.category] || 0) + 1;
    });

    return {
      totalFormats: this.SUPPORTED_FORMATS.length,
      supportedFormats: supported.length,
      convertibleFormats: convertible.length,
      categories,
    };
  }
}

export default FileFormatService;
