import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

interface ExportOptions {
  format: 'text' | 'json' | 'qr';
  includePrivateKey: boolean;
  includePublicKey: boolean;
  includeAddress: boolean;
  password?: string; // For encrypted export
}

interface SeedPhraseData {
  mnemonic: string;
  privateKey?: string;
  publicKey?: string;
  address?: string;
  derivationPath?: string;
  createdAt: string;
  walletType: string;
}

class SeedPhraseExportService {
  private static instance: SeedPhraseExportService;
  private readonly STORAGE_KEY = 'wallet_seed_phrases';
  private readonly EXPORT_DIRECTORY = FileSystem.documentDirectory + 'wallet_exports/';

  static getInstance(): SeedPhraseExportService {
    if (!SeedPhraseExportService.instance) {
      SeedPhraseExportService.instance = new SeedPhraseExportService();
    }
    return SeedPhraseExportService.instance;
  }

  private constructor() {
    this.initializeExportDirectory();
  }

  /**
   * Initialize export directory
   */
  private async initializeExportDirectory(): Promise<void> {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.EXPORT_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.EXPORT_DIRECTORY, { intermediates: true });
      }
    } catch (error) {
      console.error('Error initializing export directory:', error);
    }
  }

  /**
   * Get all stored seed phrases
   */
  async getAllSeedPhrases(): Promise<SeedPhraseData[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      return [];
    } catch (error) {
      console.error('Error getting seed phrases:', error);
      return [];
    }
  }

  /**
   * Store a new seed phrase
   */
  async storeSeedPhrase(data: SeedPhraseData): Promise<void> {
    try {
      const existing = await this.getAllSeedPhrases();
      const updated = [...existing, data];
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error storing seed phrase:', error);
      throw error;
    }
  }

  /**
   * Export seed phrase to clipboard
   */
  async exportToClipboard(seedPhrase: string, options: Partial<ExportOptions> = {}): Promise<boolean> {
    try {
      const exportData = await this.formatExportData(seedPhrase, {
        format: 'text',
        includePrivateKey: false,
        includePublicKey: false,
        includeAddress: false,
        ...options
      });

      await Clipboard.setStringAsync(exportData);
      
      Alert.alert(
        'Copied to Clipboard',
        'Seed phrase has been copied to your clipboard. Keep it safe and never share it with anyone.',
        [{ text: 'OK' }]
      );
      
      return true;
    } catch (error) {
      console.error('Error exporting to clipboard:', error);
      Alert.alert('Error', 'Failed to copy seed phrase to clipboard');
      return false;
    }
  }

  /**
   * Export seed phrase to file
   */
  async exportToFile(seedPhrase: string, options: Partial<ExportOptions> = {}): Promise<boolean> {
    try {
      const exportData = await this.formatExportData(seedPhrase, {
        format: 'json',
        includePrivateKey: true,
        includePublicKey: true,
        includeAddress: true,
        ...options
      });

      const fileName = `wallet_export_${new Date().toISOString().split('T')[0]}.${options.format || 'json'}`;
      const filePath = this.EXPORT_DIRECTORY + fileName;

      await FileSystem.writeAsStringAsync(filePath, exportData);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath, {
          mimeType: options.format === 'json' ? 'application/json' : 'text/plain',
          dialogTitle: 'Export Wallet Seed Phrase'
        });
      } else {
        Alert.alert('Export Complete', `File saved to: ${filePath}`);
      }

      return true;
    } catch (error) {
      console.error('Error exporting to file:', error);
      Alert.alert('Error', 'Failed to export seed phrase to file');
      return false;
    }
  }

  /**
   * Generate QR code for seed phrase
   */
  async generateQRCode(seedPhrase: string): Promise<string | null> {
    try {
      // In a real implementation, you would use a QR code library
      // For now, return the seed phrase as a simple string
      return seedPhrase;
    } catch (error) {
      console.error('Error generating QR code:', error);
      return null;
    }
  }

  /**
   * Format export data based on options
   */
  private async formatExportData(seedPhrase: string, options: ExportOptions): Promise<string> {
    const timestamp = new Date().toISOString();
    
    if (options.format === 'text') {
      return `Wallet Seed Phrase\n\n${seedPhrase}\n\nExported: ${timestamp}\n\n⚠️ IMPORTANT: Keep this seed phrase safe and never share it with anyone. Anyone with access to this seed phrase can control your wallet.`;
    }
    
    if (options.format === 'json') {
      const data: any = {
        seedPhrase,
        exportedAt: timestamp,
        walletType: 'Cardano Wallet',
        version: '1.0.0'
      };

      if (options.includePrivateKey) {
        data.privateKey = 'REDACTED_FOR_SECURITY'; // In real implementation, include actual private key
      }

      if (options.includePublicKey) {
        data.publicKey = 'REDACTED_FOR_SECURITY'; // In real implementation, include actual public key
      }

      if (options.includeAddress) {
        data.address = 'REDACTED_FOR_SECURITY'; // In real implementation, include actual address
      }

      return JSON.stringify(data, null, 2);
    }

    return seedPhrase;
  }

  /**
   * Show export options dialog
   */
  showExportOptions(seedPhrase: string): void {
    Alert.alert(
      'Export Seed Phrase',
      'Choose how you want to export your seed phrase:',
      [
        {
          text: 'Copy to Clipboard',
          onPress: () => this.exportToClipboard(seedPhrase)
        },
        {
          text: 'Save as File',
          onPress: () => this.exportToFile(seedPhrase)
        },
        {
          text: 'Generate QR Code',
          onPress: () => this.showQRCodeOptions(seedPhrase)
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  }

  /**
   * Show QR code options
   */
  private showQRCodeOptions(seedPhrase: string): void {
    Alert.alert(
      'QR Code Export',
      'QR codes are convenient but less secure. Only use this method in a private, secure environment.',
      [
        {
          text: 'Generate QR Code',
          onPress: () => this.generateAndShowQRCode(seedPhrase)
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  }

  /**
   * Generate and show QR code
   */
  private async generateAndShowQRCode(seedPhrase: string): Promise<void> {
    try {
      const qrData = await this.generateQRCode(seedPhrase);
      if (qrData) {
        // In a real implementation, you would show a QR code modal
        Alert.alert(
          'QR Code Generated',
          'QR code has been generated. In a real implementation, this would show a QR code modal.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error generating QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code');
    }
  }

  /**
   * Validate seed phrase format
   */
  validateSeedPhrase(seedPhrase: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!seedPhrase) {
      errors.push('Seed phrase is required');
    } else {
      const words = seedPhrase.trim().split(/\s+/);
      
      if (words.length < 12) {
        errors.push('Seed phrase must have at least 12 words');
      }
      
      if (words.length > 24) {
        errors.push('Seed phrase must have at most 24 words');
      }
      
      if (words.length % 3 !== 0) {
        errors.push('Seed phrase word count must be divisible by 3');
      }
      
      // Check for invalid characters
      const invalidChars = /[^a-zA-Z\s]/;
      if (invalidChars.test(seedPhrase)) {
        errors.push('Seed phrase contains invalid characters');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get export statistics
   */
  async getExportStats(): Promise<{
    totalExports: number;
    lastExport?: string;
    exportDirectory: string;
  }> {
    try {
      const seedPhrases = await this.getAllSeedPhrases();
      const lastExport = seedPhrases.length > 0 
        ? seedPhrases[seedPhrases.length - 1].createdAt 
        : undefined;

      return {
        totalExports: seedPhrases.length,
        lastExport,
        exportDirectory: this.EXPORT_DIRECTORY
      };
    } catch (error) {
      console.error('Error getting export stats:', error);
      return {
        totalExports: 0,
        exportDirectory: this.EXPORT_DIRECTORY
      };
    }
  }

  /**
   * Clear all stored seed phrases
   */
  async clearAllSeedPhrases(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      console.log('All seed phrases cleared');
    } catch (error) {
      console.error('Error clearing seed phrases:', error);
      throw error;
    }
  }
}

export default SeedPhraseExportService;
