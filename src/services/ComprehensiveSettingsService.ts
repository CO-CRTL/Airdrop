import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const client = generateClient<Schema>();

// All screen types in order as they appear in the Persons Hotbar
export type ScreenType = 
  | 'Landing'
  | 'Message'
  | 'Feed'
  | 'Dispenser'
  | 'Wallet'
  | 'Watch'
  | 'Custom'
  | 'Gaming'
  | 'Drive'
  | 'Listen'
  | 'Live'
  | 'Learn'
  | 'Web'
  | 'Developer'
  | 'Calendar'
  | 'Camera'
  | 'Discovery'
  | 'Weather'
  | 'Health'
  | 'Travel'
  | 'News'
  | 'Shop'
  | 'Catalyst'
  | 'Property'
  | 'Funding'
  | 'Work'
  | 'Analytics'
  | 'Settings';

export type ChartProvider = 'tradingview' | 'coingecko' | 'custom';

export type CallPermission = 'friends' | 'anyone' | 'none';

export interface PageSpecificSettings {
  pageId: ScreenType;
  pageName: string; // Custom name for page
  oauthConfigs: {
    [providerId: string]: {
      enabled: boolean;
      features: string[]; // Page-specific features enabled for this OAuth
    };
  };
  walletDisplay: {
    showOnChain: boolean;
    showOffChain: boolean;
    highlightItems: string[]; // IDs to highlight
    showBadgesAlways: boolean; // Show badges even when not equipped
  };
  tabs: string[]; // Page-specific tabs
}

export interface AISettings {
  customModels: Array<{
    id: string;
    name: string;
    apiKey: string; // Encrypted
    provider: string;
    enabled: boolean;
  }>;
  referenceResponseModel: string;
  imageGenerationModel: string;
  aiPowerLevel: 'low' | 'medium' | 'high' | 'maximum'; // Protected by password
}

export interface CallSettings {
  whoCanCall: CallPermission;
  platformOAuth: string[]; // OAuth providers that can receive calls
  showOnWallet: boolean;
  callViaOAuth: string | null; // Primary OAuth for calls
}

export interface WalletDisplaySettings {
  onChain: {
    visible: boolean;
    highlight: boolean;
  };
  offChain: {
    visible: boolean;
    highlight: boolean;
  };
  badges: {
    alwaysVisible: boolean; // Show even when not equipped
    highlightEquipped: boolean;
  };
}

export interface CameraSettings {
  instagramStickers: boolean;
  snapchatLenses: boolean;
  allFeaturesEnabled: boolean;
}

export interface CloudComputeSettings {
  provider: 'gcp' | 'azure' | 'aws' | 'huawei' | 'groq';
  backupProviders: Array<{
    id: 'supabase' | 'tencent' | 'mongodb' | 'netlify' | 'filecoin' | 'huawei';
    enabled: boolean;
    isDefault: boolean;
    requiresPayment: boolean;
  }>;
}

export interface SecuritySettings {
  twoFactor: {
    enabled: boolean;
    method: 'authenticator' | 'passkey' | 'sms' | null;
    secret?: string; // For authenticator
  };
  passkey: {
    enabled: boolean;
    credentialId?: string;
    registeredAt?: string;
  };
  seedStorage: {
    encrypted: boolean;
    method: 'oauth_token' | 'pin_only' | null;
    lastEncrypted?: string;
  };
  seedReveal: {
    allowed: boolean;
    requiresAllLayers: boolean; // Requires PIN + 2FA + Passkey
  };
  passwordProtected: {
    aiPowerToggles: boolean;
    seedReveal: boolean;
    computeSolutions: boolean;
    keys: boolean;
  };
  passwordChangeTracking: {
    lastChanged?: string;
    changeHistory?: Array<{
      changedAt: string;
      method: string;
    }>;
  };
}

export interface MintAutomationSettings {
  enabled: boolean;
  globalAutoMint: boolean;
  aiAutomationEnabled: boolean;
  aiSignOffRequired: boolean;
  defaultChain: 'ada' | 'erg';
  batchMinting: boolean;
  batchSize: number;
  minValueThreshold: number;
  maxMintsPerDay: number;
  maxMintsPerHour: number;
  costLimit: number;
}

export interface PWASettings {
  showInstallPrompt: boolean; // User preference to show/hide installation prompt
}

export interface UserSettings {
  userId: string;
  pageSettings: { [pageId: string]: PageSpecificSettings };
  aiSettings: AISettings;
  callSettings: CallSettings;
  walletDisplay: WalletDisplaySettings;
  cameraSettings: CameraSettings;
  cloudCompute: CloudComputeSettings;
  security: SecuritySettings;
  chartProvider: ChartProvider;
  downloadFileType: string; // Standard file formats for open integration
  freeToggle: boolean; // FREE toggle - only show PLAY when enough ADA/ERG
  mintAutomation?: MintAutomationSettings; // Automation settings for mintable analytics
  pwa?: PWASettings; // PWA installation prompt settings
  lastUpdated: string;
}

export default class ComprehensiveSettingsService {
  private static instance: ComprehensiveSettingsService;
  private readonly STORAGE_KEY = 'comprehensive_user_settings';
  private readonly SECURE_KEY_PREFIX = 'settings_secure_';

  // All screen types in order
  private readonly SCREEN_TYPES: ScreenType[] = [
    'Landing',
    'Message',
    'Feed',
    'Dispenser',
    'Wallet',
    'Watch',
    'Custom',
    'Gaming',
    'Drive',
    'Listen',
    'Live',
    'Learn',
    'Web',
    'Developer',
    'Calendar',
    'Camera',
    'Discovery',
    'Weather',
    'Health',
    'Travel',
    'News',
    'Shop',
    'Catalyst',
    'Property',
    'Funding',
    'Work',
    'Analytics',
    'Settings',
  ];

  public static getInstance(): ComprehensiveSettingsService {
    if (!ComprehensiveSettingsService.instance) {
      ComprehensiveSettingsService.instance = new ComprehensiveSettingsService();
    }
    return ComprehensiveSettingsService.instance;
  }

  /**
   * Get all screen types in order
   */
  getScreenTypes(): ScreenType[] {
    return [...this.SCREEN_TYPES];
  }

  /**
   * Get all settings for a user
   */
  async getUserSettings(userId: string): Promise<UserSettings> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (data) {
        return JSON.parse(data);
      }
      return this.initializeDefaultSettings(userId);
    } catch (error) {
      console.error('Error loading settings:', error);
      return this.initializeDefaultSettings(userId);
    }
  }

  /**
   * Update settings
   */
  async updateSettings(userId: string, updates: Partial<UserSettings>): Promise<boolean> {
    try {
      const current = await this.getUserSettings(userId);
      const updated = { ...current, ...updates, lastUpdated: new Date().toISOString() };
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(updated));
      return true;
    } catch (error) {
      console.error('Error updating settings:', error);
      return false;
    }
  }

  /**
   * Update page-specific settings
   */
  async updatePageSettings(
    userId: string,
    pageId: ScreenType,
    settings: Partial<PageSpecificSettings>
  ): Promise<boolean> {
    const allSettings = await this.getUserSettings(userId);
    allSettings.pageSettings[pageId] = {
      ...allSettings.pageSettings[pageId],
      ...settings,
    };
    return await this.updateSettings(userId, allSettings);
  }

  /**
   * Update page name
   */
  async updatePageName(userId: string, pageId: ScreenType, newName: string): Promise<boolean> {
    return await this.updatePageSettings(userId, pageId, { pageName: newName });
  }

  /**
   * Add custom AI model
   */
  async addCustomModel(
    userId: string,
    model: AISettings['customModels'][0]
  ): Promise<boolean> {
    const settings = await this.getUserSettings(userId);
    // Encrypt API key before storing
    const encryptedKey = await this.encryptSecureData(model.apiKey);
    settings.aiSettings.customModels.push({
      ...model,
      apiKey: encryptedKey,
    });
    return await this.updateSettings(userId, settings);
  }

  /**
   * Verify password for protected settings
   */
  async verifyPassword(userId: string, password: string): Promise<boolean> {
    try {
      const storedHash = await SecureStore.getItemAsync(
        `${this.SECURE_KEY_PREFIX}${userId}_password`
      );
      if (!storedHash) return false;
      
      // In production, use proper password hashing (bcrypt, etc.)
      const hash = await this.hashPassword(password);
      return hash === storedHash;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get seed phrase (password protected)
   */
  async getSeedPhrase(userId: string, password: string): Promise<string | null> {
    const isValid = await this.verifyPassword(userId, password);
    if (!isValid) return null;
    
    try {
      const encrypted = await SecureStore.getItemAsync(
        `${this.SECURE_KEY_PREFIX}${userId}_seed`
      );
      if (!encrypted) return null;
      return await this.decryptSecureData(encrypted);
    } catch (error) {
      return null;
    }
  }

  /**
   * Search settings using AI
   */
  async searchSettings(userId: string, query: string): Promise<{
    results: Array<{
      pageId: ScreenType | 'global';
      section: string;
      setting: string;
      description: string;
    }>;
  }> {
    const settings = await this.getUserSettings(userId);
    const results: Array<{
      pageId: ScreenType | 'global';
      section: string;
      setting: string;
      description: string;
    }> = [];

    const queryLower = query.toLowerCase();

    // Search page settings
    for (const [pageId, pageSettings] of Object.entries(settings.pageSettings)) {
      if (pageSettings.pageName.toLowerCase().includes(queryLower) ||
          pageId.toLowerCase().includes(queryLower)) {
        results.push({
          pageId: pageId as ScreenType,
          section: 'Page Settings',
          setting: pageSettings.pageName,
          description: `Settings for ${pageSettings.pageName} page`,
        });
      }
    }

    // Search AI settings
    if (queryLower.includes('ai') || queryLower.includes('model') || queryLower.includes('key')) {
      results.push({
        pageId: 'global',
        section: 'AI Settings',
        setting: 'AI Models',
        description: 'Configure AI models and API keys',
      });
    }

    // Search call settings
    if (queryLower.includes('call') || queryLower.includes('voice')) {
      results.push({
        pageId: 'global',
        section: 'Call Settings',
        setting: 'Call Permissions',
        description: 'Configure who can call you and via which platforms',
      });
    }

    // Search wallet settings
    if (queryLower.includes('wallet') || queryLower.includes('badge') || queryLower.includes('onchain') || queryLower.includes('offchain')) {
      results.push({
        pageId: 'global',
        section: 'Wallet Display',
        setting: 'Wallet Display Options',
        description: 'Configure wallet display preferences',
      });
    }

    // Search camera settings
    if (queryLower.includes('camera') || queryLower.includes('instagram') || queryLower.includes('snapchat')) {
      results.push({
        pageId: 'global',
        section: 'Camera Settings',
        setting: 'Camera Features',
        description: 'Configure camera features and filters',
      });
    }

    // Search security settings
    if (queryLower.includes('security') || queryLower.includes('password') || queryLower.includes('seed') || queryLower.includes('2fa') || queryLower.includes('two factor')) {
      results.push({
        pageId: 'global',
        section: 'Security',
        setting: 'Security Settings',
        description: 'Configure security and authentication',
      });
    }

    // Search cloud/compute settings
    if (queryLower.includes('cloud') || queryLower.includes('backup') || queryLower.includes('compute')) {
      results.push({
        pageId: 'global',
        section: 'Cloud Compute',
        setting: 'Cloud & Backup',
        description: 'Configure cloud compute and backup providers',
      });
    }

    // Search PWA/installation settings
    if (queryLower.includes('pwa') || queryLower.includes('install') || queryLower.includes('app') || 
        queryLower.includes('taskbar') || queryLower.includes('favorite') || queryLower.includes('bookmark') ||
        queryLower.includes('auto-launch') || queryLower.includes('autolaunch')) {
      results.push({
        pageId: 'global',
        section: 'App Installation',
        setting: 'Installation Prompt',
        description: 'Configure PWA installation prompt (pin to taskbar, add to favorites, auto-launch)',
      });
    }

    return { results };
  }

  /**
   * Initialize default settings
   */
  private async initializeDefaultSettings(userId: string): Promise<UserSettings> {
    const pageSettings: { [key: string]: PageSpecificSettings } = {};
    
    // Initialize all screen types
    this.SCREEN_TYPES.forEach(pageId => {
      pageSettings[pageId] = {
        pageId,
        pageName: pageId,
        oauthConfigs: {},
        walletDisplay: {
          showOnChain: true,
          showOffChain: true,
          highlightItems: [],
          showBadgesAlways: true,
        },
        tabs: [],
      };
    });

    return {
      userId,
      pageSettings,
      aiSettings: {
        customModels: [],
        referenceResponseModel: 'claude',
        imageGenerationModel: 'dall-e',
        aiPowerLevel: 'medium',
      },
      callSettings: {
        whoCanCall: 'friends',
        platformOAuth: [],
        showOnWallet: true,
        callViaOAuth: null,
      },
      walletDisplay: {
        onChain: { visible: true, highlight: false },
        offChain: { visible: true, highlight: false },
        badges: { alwaysVisible: true, highlightEquipped: true },
      },
      cameraSettings: {
        instagramStickers: true,
        snapchatLenses: true,
        allFeaturesEnabled: true,
      },
      cloudCompute: {
        provider: 'aws',
        backupProviders: [
          { id: 'supabase', enabled: true, isDefault: false, requiresPayment: false },
          { id: 'tencent', enabled: true, isDefault: true, requiresPayment: false },
        ],
      },
      security: {
        twoFactor: { enabled: false, method: null },
        passkey: {
          enabled: false,
        },
        seedStorage: {
          encrypted: false,
          method: null,
        },
        seedReveal: {
          allowed: true,
          requiresAllLayers: false,
        },
        passwordProtected: {
          aiPowerToggles: true,
          seedReveal: true,
          computeSolutions: true,
          keys: true,
        },
        passwordChangeTracking: {
          changeHistory: [],
        },
      },
      chartProvider: 'tradingview',
      downloadFileType: 'standard', // Using standard file formats for open integration
      freeToggle: false,
      pwa: {
        showInstallPrompt: true, // Default to showing prompt
      },
      lastUpdated: new Date().toISOString(),
    };
  }

  private async encryptSecureData(data: string): Promise<string> {
    // Use expo-secure-store or crypto for encryption
    return data; // Placeholder - implement proper encryption
  }

  private async decryptSecureData(encrypted: string): Promise<string> {
    return encrypted; // Placeholder - implement proper decryption
  }

  private async hashPassword(password: string): Promise<string> {
    // Use proper hashing in production (bcrypt, etc.)
    return password; // Placeholder - implement proper hashing
  }
}

