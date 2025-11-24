/**
 * Creative Loadout Service
 * Manages tool loadouts, OAuth preferences, and specialized equipment setup
 * Folders auto-save to Drive
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import OAuthService from './OAuthService';
import DriveService from './DriveService';

export interface ToolSlot {
  id: string;
  toolId: string;
  toolName: string;
  oauthProvider?: string;
  emoji?: string;
  symbol?: string;
  color?: string;
  position: { row: number; col: number };
}

export interface Loadout {
  id: string;
  userId: string;
  name: string;
  description?: string;
  isDefault: boolean;
  isSandbox: boolean; // Sandbox default, Live requires password
  password?: string; // For Live mode
  tools: ToolSlot[];
  oauthProviders: string[];
  gridSize: { rows: number; cols: number }; // Expandable/reducible
  cursorEffect?: import('../types/CursorEffects').CursorEffect; // Cursor effects customization
  createdAt: Date;
  updatedAt: Date;
  folderPath?: string; // Auto-saves to Drive
}

export interface CreativePreferences {
  userId: string;
  defaultLoadoutId?: string;
  leftBarVisible: boolean;
  rightBarVisible: boolean;
  hotbarVisible: boolean;
  hotbarTools: string[]; // Ordered by popularity
  rightBarTools: string[]; // Can share with hotbar
  visibility: 'private' | 'public' | 'collaborative'; // 3rd in dropdown
  aiAssistanceEnabled: boolean;
  clearCanvasMode: boolean; // AI does everything or clear canvas
  createdAt: Date;
  updatedAt: Date;
}

class CreativeLoadoutService {
  private static instance: CreativeLoadoutService;
  private loadouts: Map<string, Loadout> = new Map();
  private preferences: Map<string, CreativePreferences> = new Map();
  private readonly LOADOUTS_KEY = 'creative_loadouts';
  private readonly PREFERENCES_KEY = 'creative_preferences';

  private constructor() {}

  public static getInstance(): CreativeLoadoutService {
    if (!CreativeLoadoutService.instance) {
      CreativeLoadoutService.instance = new CreativeLoadoutService();
    }
    return CreativeLoadoutService.instance;
  }

  /**
   * Get user's connected OAuth providers (ordered by connection)
   */
  public async getConnectedOAuthProviders(userId: string): Promise<string[]> {
    try {
      const oauthService = OAuthService.getInstance();
      const providers = await oauthService.getConnectedProviders(userId);
      return providers;
    } catch (error) {
      console.error('Error getting OAuth providers:', error);
      return [];
    }
  }

  /**
   * Create a new loadout
   */
  public async createLoadout(
    userId: string,
    name: string,
    options?: {
      description?: string;
      isDefault?: boolean;
      isSandbox?: boolean;
      password?: string;
      folderPath?: string;
    }
  ): Promise<Loadout> {
    const loadoutId = `loadout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Get connected OAuth providers
    const oauthProviders = await this.getConnectedOAuthProviders(userId);
    
    // Default grid fills with connected OAuth in order
    const defaultTools: ToolSlot[] = oauthProviders.map((provider, index) => ({
      id: `tool_${index}`,
      toolId: provider,
      toolName: provider,
      oauthProvider: provider,
      position: { row: Math.floor(index / 7), col: index % 7 },
    }));

    const loadout: Loadout = {
      id: loadoutId,
      userId,
      name,
      description: options?.description,
      isDefault: options?.isDefault || false,
      isSandbox: options?.isSandbox !== false, // Default to sandbox
      password: options?.password,
      tools: defaultTools,
      oauthProviders,
      gridSize: { rows: 3, cols: 7 }, // 3x7 default
      createdAt: new Date(),
      updatedAt: new Date(),
      folderPath: options?.folderPath,
    };

    this.loadouts.set(loadoutId, loadout);
    await this.saveLoadout(loadout);
    
    // Auto-save to Drive if folder path provided
    if (options?.folderPath) {
      await this.saveLoadoutToDrive(loadout);
    }

    return loadout;
  }

  /**
   * Get user's loadouts
   */
  public async getUserLoadouts(userId: string): Promise<Loadout[]> {
    const allLoadouts = Array.from(this.loadouts.values());
    return allLoadouts.filter(l => l.userId === userId);
  }

  /**
   * Get default loadout for user
   */
  public async getDefaultLoadout(userId: string): Promise<Loadout | null> {
    const loadouts = await this.getUserLoadouts(userId);
    const defaultLoadout = loadouts.find(l => l.isDefault);
    
    if (defaultLoadout) {
      return defaultLoadout;
    }

    // Create default if none exists
    if (loadouts.length === 0) {
      return await this.createLoadout(userId, 'Default Loadout', { isDefault: true });
    }

    return loadouts[0];
  }

  /**
   * Update loadout
   */
  public async updateLoadout(
    loadoutId: string,
    updates: Partial<Loadout>
  ): Promise<{ success: boolean; error?: string }> {
    const loadout = this.loadouts.get(loadoutId);
    if (!loadout) {
      return { success: false, error: 'Loadout not found' };
    }

    const updated: Loadout = {
      ...loadout,
      ...updates,
      updatedAt: new Date(),
    };

    this.loadouts.set(loadoutId, updated);
    await this.saveLoadout(updated);

    // Auto-save to Drive if folder path exists
    if (updated.folderPath) {
      await this.saveLoadoutToDrive(updated);
    }

    return { success: true };
  }

  /**
   * Add tool to loadout
   */
  public async addToolToLoadout(
    loadoutId: string,
    tool: Omit<ToolSlot, 'id' | 'position'>,
    position?: { row: number; col: number }
  ): Promise<{ success: boolean; error?: string }> {
    const loadout = this.loadouts.get(loadoutId);
    if (!loadout) {
      return { success: false, error: 'Loadout not found' };
    }

    // Find empty position if not provided
    let toolPosition = position;
    if (!toolPosition) {
      toolPosition = this.findEmptyPosition(loadout);
    }

    if (!toolPosition) {
      // Expand grid if needed
      const expandedSize = this.expandGrid(loadout.gridSize);
      await this.updateLoadout(loadoutId, { gridSize: expandedSize });
      toolPosition = this.findEmptyPosition(loadout);
    }

    const toolSlot: ToolSlot = {
      id: `tool_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...tool,
      position: toolPosition!,
    };

    loadout.tools.push(toolSlot);
    await this.updateLoadout(loadoutId, { tools: loadout.tools });

    return { success: true };
  }

  /**
   * Remove tool from loadout
   */
  public async removeToolFromLoadout(
    loadoutId: string,
    toolId: string
  ): Promise<{ success: boolean; error?: string }> {
    const loadout = this.loadouts.get(loadoutId);
    if (!loadout) {
      return { success: false, error: 'Loadout not found' };
    }

    loadout.tools = loadout.tools.filter(t => t.id !== toolId);
    await this.updateLoadout(loadoutId, { tools: loadout.tools });

    return { success: true };
  }

  /**
   * Get user preferences
   */
  public async getPreferences(userId: string): Promise<CreativePreferences> {
    if (this.preferences.has(userId)) {
      return this.preferences.get(userId)!;
    }

    // Load from storage
    try {
      const data = await AsyncStorage.getItem(`${this.PREFERENCES_KEY}_${userId}`);
      if (data) {
        const prefs = JSON.parse(data);
        this.preferences.set(userId, prefs);
        return prefs;
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }

    // Create default preferences
    const defaultPrefs: CreativePreferences = {
      userId,
      leftBarVisible: true,
      rightBarVisible: true,
      hotbarVisible: true,
      hotbarTools: [],
      rightBarTools: [],
      visibility: 'private',
      aiAssistanceEnabled: true,
      clearCanvasMode: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.preferences.set(userId, defaultPrefs);
    await this.savePreferences(defaultPrefs);

    return defaultPrefs;
  }

  /**
   * Update preferences
   */
  public async updatePreferences(
    userId: string,
    updates: Partial<CreativePreferences>
  ): Promise<{ success: boolean; error?: string }> {
    const prefs = await this.getPreferences(userId);
    const updated: CreativePreferences = {
      ...prefs,
      ...updates,
      updatedAt: new Date(),
    };

    this.preferences.set(userId, updated);
    await this.savePreferences(updated);

    return { success: true };
  }

  /**
   * Find empty position in grid
   */
  private findEmptyPosition(loadout: Loadout): { row: number; col: number } | null {
    const { rows, cols } = loadout.gridSize;
    const occupied = new Set(loadout.tools.map(t => `${t.position.row},${t.position.col}`));

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const key = `${row},${col}`;
        if (!occupied.has(key)) {
          return { row, col };
        }
      }
    }

    return null;
  }

  /**
   * Expand grid size
   */
  private expandGrid(currentSize: { rows: number; cols: number }): { rows: number; cols: number } {
    // Expand in any direction - default to adding a row
    return { rows: currentSize.rows + 1, cols: currentSize.cols };
  }

  /**
   * Save loadout to Drive
   */
  private async saveLoadoutToDrive(loadout: Loadout): Promise<void> {
    try {
      const driveService = DriveService.getInstance();
      const fileName = `${loadout.name}_loadout.json`;
      const fileContent = JSON.stringify(loadout, null, 2);
      
      // Save to Drive folder
      if (loadout.folderPath) {
        await driveService.saveDocument(
          loadout.userId,
          fileName,
          fileContent,
          'application/json',
          loadout.folderPath
        );
      }
    } catch (error) {
      console.error('Error saving loadout to Drive:', error);
    }
  }

  /**
   * Save loadout to storage
   */
  private async saveLoadout(loadout: Loadout): Promise<void> {
    try {
      const key = `${this.LOADOUTS_KEY}_${loadout.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(loadout));
    } catch (error) {
      console.error('Error saving loadout:', error);
    }
  }

  /**
   * Save preferences to storage
   */
  private async savePreferences(prefs: CreativePreferences): Promise<void> {
    try {
      const key = `${this.PREFERENCES_KEY}_${prefs.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(prefs));
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  }
}

const instance = CreativeLoadoutService.getInstance();
export default instance;

