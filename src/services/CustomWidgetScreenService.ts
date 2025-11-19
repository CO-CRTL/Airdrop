import { client } from '../aws-config';
import { CustomWidgetScreen, CoSignAgreement, CustomWidgetScreenTemplate, MuseumWallet } from '../types/customWidgetScreens';
import { Widget } from '../types/customPages';
import TickerVotingService from './TickerVotingService';
import TrophyService from './TrophyService';
import EnhancedCoSigningService from './EnhancedCoSigningService';

class CustomWidgetScreenService {
  private static instance: CustomWidgetScreenService;
  private screens: Map<string, CustomWidgetScreen> = new Map();
  private templates: Map<string, CustomWidgetScreenTemplate> = new Map();
  private museumWallets: Map<string, MuseumWallet> = new Map();

  private constructor() {
    this.initializeDefaultTemplates();
  }

  public static getInstance(): CustomWidgetScreenService {
    if (!CustomWidgetScreenService.instance) {
      CustomWidgetScreenService.instance = new CustomWidgetScreenService();
    }
    return CustomWidgetScreenService.instance;
  }

  /**
   * Initialize default templates
   */
  private initializeDefaultTemplates(): void {
    const defaultTemplates: CustomWidgetScreenTemplate[] = [
      {
        id: 'template-museum-room',
        name: 'Museum Room Display',
        description: 'Display historical artifacts and information in a museum room format',
        category: 'museum',
        widgets: [],
        isOfficial: true,
        createdBy: 'system',
        usageCount: 0,
      },
      {
        id: 'template-archive',
        name: 'Historical Archive',
        description: 'Create your own on-chain archive of historical data',
        category: 'archive',
        widgets: [],
        isOfficial: true,
        createdBy: 'system',
        usageCount: 0,
      },
      {
        id: 'template-portfolio',
        name: 'Portfolio Showcase',
        description: 'Showcase your NFTs, badges, certificates, and credentials',
        category: 'portfolio',
        widgets: [],
        isOfficial: true,
        createdBy: 'system',
        usageCount: 0,
      },
    ];

    defaultTemplates.forEach(template => {
      this.templates.set(template.id, template);
    });
  }

  /**
   * Create a new custom widget screen
   */
  public async createCustomWidgetScreen(params: {
    userId: string;
    userName: string;
    name: string;
    description?: string;
    category: string;
    visibility?: 'private' | 'public';
    accessType?: 'free' | 'holding' | 'paid';
    accessRequirements?: CustomWidgetScreen['accessRequirements'];
    isMuseumWallet?: boolean;
    museumWalletAddress?: string;
    museumName?: string;
    roomName?: string;
    parentMuseumId?: string;
  }): Promise<CustomWidgetScreen> {
    const screenId = `screen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const screen: CustomWidgetScreen = {
      id: screenId,
      name: params.name,
      description: params.description,
      widgets: [],
      ownerId: params.userId,
      ownerName: params.userName,
      coSigners: [],
      visibility: params.visibility || 'private',
      category: params.category,
      accessType: params.accessType || 'free',
      accessRequirements: params.accessRequirements,
      tickerVotes: 0,
      trophies: [],
      isMuseumWallet: params.isMuseumWallet || false,
      museumWalletAddress: params.museumWalletAddress,
      museumName: params.museumName,
      roomName: params.roomName,
      parentMuseumId: params.parentMuseumId,
      layout: { columns: 7, rows: 4, gap: 8 },
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      viewCount: 0,
      copyCount: 0,
    };

    this.screens.set(screenId, screen);
    await this.saveScreen(screen);
    return screen;
  }

  /**
   * Get custom widget screen by ID
   */
  public async getScreen(screenId: string): Promise<CustomWidgetScreen | null> {
    if (this.screens.has(screenId)) {
      return this.screens.get(screenId)!;
    }
    
    // Try to load from storage
    try {
      const screen = await this.loadScreen(screenId);
      if (screen) {
        this.screens.set(screenId, screen);
        return screen;
      }
    } catch (error) {
      console.error('Error loading screen:', error);
    }
    
    return null;
  }

  /**
   * Get all public screens (for browsing)
   */
  public async getPublicScreens(filters?: {
    category?: string;
    searchQuery?: string;
    sortBy?: 'votes' | 'views' | 'recent' | 'copies';
    limit?: number;
  }): Promise<CustomWidgetScreen[]> {
    const allScreens = Array.from(this.screens.values()).filter(s => s.visibility === 'public');
    
    let filtered = allScreens;
    
    if (filters?.category) {
      filtered = filtered.filter(s => s.category === filters.category);
    }
    
    if (filters?.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(s => 
        s.name.toLowerCase().includes(query) ||
        s.description?.toLowerCase().includes(query) ||
        s.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }
    
    // Sort
    if (filters?.sortBy) {
      switch (filters.sortBy) {
        case 'votes':
          filtered.sort((a, b) => b.tickerVotes - a.tickerVotes);
          break;
        case 'views':
          filtered.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
          break;
        case 'copies':
          filtered.sort((a, b) => (b.copyCount || 0) - (a.copyCount || 0));
          break;
        case 'recent':
          filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          break;
      }
    }
    
    if (filters?.limit) {
      filtered = filtered.slice(0, filters.limit);
    }
    
    return filtered;
  }

  /**
   * Get user's screens (owned and co-signed)
   */
  public async getUserScreens(userId: string): Promise<CustomWidgetScreen[]> {
    const allScreens = Array.from(this.screens.values());
    return allScreens.filter(s => 
      s.ownerId === userId || 
      s.coSigners.some(cs => cs.userId === userId)
    );
  }

  /**
   * Copy a custom widget screen
   */
  public async copyScreen(screenId: string, userId: string, userName: string): Promise<CustomWidgetScreen | null> {
    const original = await this.getScreen(screenId);
    if (!original) return null;
    
    // Check access requirements
    if (original.accessType === 'holding' && original.accessRequirements) {
      // TODO: Check if user meets requirements
    }
    
    const copied: CustomWidgetScreen = {
      ...original,
      id: `screen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ownerId: userId,
      ownerName: userName,
      coSigners: [],
      visibility: 'private', // Copied screens start as private
      tickerVotes: 0,
      trophies: [],
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      viewCount: 0,
      copyCount: 0,
      // Remove museum-specific fields when copying
      isMuseumWallet: false,
      museumWalletAddress: undefined,
      museumName: undefined,
      roomName: undefined,
      parentMuseumId: undefined,
    };
    
    // Update original copy count
    original.copyCount = (original.copyCount || 0) + 1;
    await this.saveScreen(original);
    
    this.screens.set(copied.id, copied);
    await this.saveScreen(copied);
    
    return copied;
  }

  /**
   * Co-sign a custom widget screen
   */
  public async coSignScreen(
    screenId: string,
    userId: string,
    userName: string,
    agreement: CoSignAgreement
  ): Promise<{ success: boolean; error?: string }> {
    const screen = await this.getScreen(screenId);
    if (!screen) {
      return { success: false, error: 'Screen not found' };
    }
    
    if (screen.coSigners.some(cs => cs.userId === userId)) {
      return { success: false, error: 'Already co-signed' };
    }
    
    // Add co-signer
    screen.coSigners.push({
      userId,
      userName,
      signedAt: new Date(),
      agreement,
    });
    
    // Handle visibility change if agreed
    if (agreement.visibilityChange && screen.visibility === 'private') {
      screen.visibility = 'public';
    }
    
    screen.updatedAt = new Date();
    await this.saveScreen(screen);
    
    return { success: true };
  }

  /**
   * Add trophy to custom widget screen
   */
  public async addTrophyToScreen(
    screenId: string,
    trophyId: string
  ): Promise<{ success: boolean; error?: string }> {
    const screen = await this.getScreen(screenId);
    if (!screen) {
      return { success: false, error: 'Screen not found' };
    }
    
    if (screen.trophies.includes(trophyId)) {
      return { success: false, error: 'Trophy already added' };
    }
    
    screen.trophies.push(trophyId);
    
    // Distribute trophy based on co-sign agreement
    const trophyService = TrophyService.getInstance();
    
    // Get the most recent co-sign agreement or default to owner
    const lastAgreement = screen.coSigners.length > 0 
      ? screen.coSigners[screen.coSigners.length - 1].agreement
      : null;
    
    if (lastAgreement?.trophyDistribution === 'equal' && screen.coSigners.length > 0) {
      // Distribute equally among owner and co-signers
      const recipients = [screen.ownerId, ...screen.coSigners.map(cs => cs.userId)];
      // TODO: Allocate trophy to recipients
    } else if (lastAgreement?.trophyDistribution === 'co_signers' && screen.coSigners.length > 0) {
      // Distribute to co-signers only
      // TODO: Allocate trophy to co-signers
    } else {
      // Default: owner gets the trophy
      // Trophy is already tracked in screen.trophies
    }
    
    // Make screen public if it has trophies
    if (screen.visibility === 'private') {
      screen.visibility = 'public';
    }
    
    screen.updatedAt = new Date();
    await this.saveScreen(screen);
    
    return { success: true };
  }

  /**
   * Vote for a screen using ticker voting system
   */
  public async voteForScreen(screenId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const screen = await this.getScreen(screenId);
    if (!screen) {
      return { success: false, error: 'Screen not found' };
    }
    
    // Use ticker voting service
    const tickerService = TickerVotingService.getInstance();
    // Create a ticker ID for this screen
    const tickerId = `screen_${screenId}`;
    
    try {
      await tickerService.submitVote(tickerId, 'all');
      screen.tickerVotes += 1;
      screen.updatedAt = new Date();
      await this.saveScreen(screen);
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Vote failed' };
    }
  }

  /**
   * Get templates (now called "Browse")
   */
  public async getTemplates(category?: string): Promise<CustomWidgetScreenTemplate[]> {
    let templates = Array.from(this.templates.values());
    
    if (category) {
      templates = templates.filter(t => t.category === category);
    }
    
    return templates.sort((a, b) => b.usageCount - a.usageCount);
  }

  /**
   * Get categories
   */
  public async getCategories(): Promise<string[]> {
    const categories = new Set<string>();
    
    // From templates
    this.templates.forEach(t => categories.add(t.category));
    
    // From public screens
    const publicScreens = Array.from(this.screens.values()).filter(s => s.visibility === 'public');
    publicScreens.forEach(s => categories.add(s.category));
    
    return Array.from(categories).sort();
  }

  /**
   * Create museum wallet
   */
  public async createMuseumWallet(params: {
    name: string;
    description?: string;
    walletAddress: string;
    ownerIds: string[];
    isDedicatedAccount: boolean;
    dedicatedAccountId?: string;
    location?: { lat: number; lng: number; address?: string };
    website?: string;
    socialLinks?: Record<string, string>;
  }): Promise<MuseumWallet> {
    const museumId = `museum_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const museum: MuseumWallet = {
      id: museumId,
      name: params.name,
      description: params.description,
      walletAddress: params.walletAddress,
      ownerIds: params.ownerIds,
      isDedicatedAccount: params.isDedicatedAccount,
      dedicatedAccountId: params.dedicatedAccountId,
      rooms: [],
      location: params.location,
      website: params.website,
      socialLinks: params.socialLinks,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.museumWallets.set(museumId, museum);
    await this.saveMuseumWallet(museum);
    
    return museum;
  }

  /**
   * Add room to museum wallet
   */
  public async addMuseumRoom(
    museumId: string,
    roomName: string,
    screenId: string
  ): Promise<{ success: boolean; error?: string }> {
    const museum = this.museumWallets.get(museumId);
    if (!museum) {
      return { success: false, error: 'Museum not found' };
    }
    
    museum.rooms.push({
      id: `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: roomName,
      screenId,
      order: museum.rooms.length,
    });
    
    museum.updatedAt = new Date();
    await this.saveMuseumWallet(museum);
    
    return { success: true };
  }

  /**
   * Get museum wallet
   */
  public async getMuseumWallet(museumId: string): Promise<MuseumWallet | null> {
    return this.museumWallets.get(museumId) || null;
  }

  /**
   * Get all museum wallets
   */
  public async getAllMuseumWallets(): Promise<MuseumWallet[]> {
    return Array.from(this.museumWallets.values());
  }

  /**
   * Save screen to storage
   */
  private async saveScreen(screen: CustomWidgetScreen): Promise<void> {
    try {
      // Try to save to AWS
      if (client?.models?.CustomWidgetScreen) {
        await client.models.CustomWidgetScreen.create({
          id: screen.id,
          name: screen.name,
          description: screen.description,
          ownerId: screen.ownerId,
          ownerName: screen.ownerName,
          visibility: screen.visibility,
          category: screen.category,
          accessType: screen.accessType,
          tickerVotes: screen.tickerVotes,
          isMuseumWallet: screen.isMuseumWallet || false,
          museumWalletAddress: screen.museumWalletAddress,
          museumName: screen.museumName,
          roomName: screen.roomName,
          parentMuseumId: screen.parentMuseumId,
          widgets: JSON.stringify(screen.widgets),
          coSigners: JSON.stringify(screen.coSigners),
          trophies: JSON.stringify(screen.trophies),
          createdAt: screen.createdAt.toISOString(),
          updatedAt: screen.updatedAt.toISOString(),
        });
      }
    } catch (error) {
      // Fallback to local storage
      console.warn('AWS save failed, using local storage:', error);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `custom_widget_screen_${screen.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(screen));
    }
  }

  /**
   * Load screen from storage
   */
  private async loadScreen(screenId: string): Promise<CustomWidgetScreen | null> {
    try {
      // Try to load from AWS
      if (client?.models?.CustomWidgetScreen) {
        const result = await client.models.CustomWidgetScreen.get({ id: screenId });
        if (result.data) {
          const data = result.data;
          return {
            ...data,
            widgets: JSON.parse(data.widgets || '[]'),
            coSigners: JSON.parse(data.coSigners || '[]'),
            trophies: JSON.parse(data.trophies || '[]'),
            createdAt: new Date(data.createdAt),
            updatedAt: new Date(data.updatedAt),
          } as CustomWidgetScreen;
        }
      }
    } catch (error) {
      // Fallback to local storage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `custom_widget_screen_${screenId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
    }
    return null;
  }

  /**
   * Save museum wallet to storage
   */
  private async saveMuseumWallet(museum: MuseumWallet): Promise<void> {
    try {
      if (client?.models?.MuseumWallet) {
        await client.models.MuseumWallet.create({
          id: museum.id,
          name: museum.name,
          description: museum.description,
          walletAddress: museum.walletAddress,
          ownerIds: JSON.stringify(museum.ownerIds),
          isDedicatedAccount: museum.isDedicatedAccount,
          dedicatedAccountId: museum.dedicatedAccountId,
          rooms: JSON.stringify(museum.rooms),
          mainHallScreenId: museum.mainHallScreenId,
          location: museum.location ? JSON.stringify(museum.location) : undefined,
          website: museum.website,
          socialLinks: museum.socialLinks ? JSON.stringify(museum.socialLinks) : undefined,
          createdAt: museum.createdAt.toISOString(),
          updatedAt: museum.updatedAt.toISOString(),
        });
      }
    } catch (error) {
      console.warn('AWS save failed, using local storage:', error);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const key = `museum_wallet_${museum.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(museum));
    }
  }

  /**
   * Share AI task via Custom Widget Screen
   * Users can share AI tasks internally, publicly, or collaboratively
   */
  public async shareAITask(
    screenId: string,
    taskId: string,
    visibility: 'internal' | 'public' | 'collaborative'
  ): Promise<{ success: boolean; error?: string }> {
    const screen = await this.getScreen(screenId);
    if (!screen) {
      return { success: false, error: 'Screen not found' };
    }

    // Import CreativeAIService
    const CreativeAIService = (await import('./CreativeAIService')).default;
    const aiService = CreativeAIService.getInstance();
    
    // Share task
    const result = await aiService.shareTaskViaScreen(taskId, screenId, visibility);
    
    if (result.success) {
      // Update screen visibility if needed
      if (visibility === 'public' && screen.visibility === 'private') {
        screen.visibility = 'public';
        await this.saveScreen(screen);
      }
    }

    return result;
  }

  /**
   * Get screens with AI tasks (for collaboration)
   */
  public async getScreensWithAITasks(userId: string): Promise<CustomWidgetScreen[]> {
    const userScreens = await this.getUserScreens(userId);
    const CreativeAIService = (await import('./CreativeAIService')).default;
    const aiService = CreativeAIService.getInstance();
    
    // Filter screens that have shared AI tasks
    const screensWithTasks: CustomWidgetScreen[] = [];
    
    for (const screen of userScreens) {
      // Check if screen has shared tasks
      // This would require querying AI service for tasks shared to this screen
      // For now, return all collaborative screens
      if (screen.coSigners.length > 0) {
        screensWithTasks.push(screen);
      }
    }

    return screensWithTasks;
  }

  /**
   * Get visibility options for Creative page
   * Visibility is 3rd in dropdown - reason this is used here and not other pages
   */
  public getVisibilityOptions(): Array<{ value: 'private' | 'public' | 'collaborative'; label: string; description: string }> {
    return [
      {
        value: 'private',
        label: 'Private',
        description: 'Only you can see this',
      },
      {
        value: 'public',
        label: 'Public',
        description: 'Everyone can see this',
      },
      {
        value: 'collaborative',
        label: 'Collaborative',
        description: 'Share with specific people for collaboration',
      },
    ];
  }
}

export default CustomWidgetScreenService.getInstance();

