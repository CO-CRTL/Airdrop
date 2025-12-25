/**
 * Hotkey Service
 * Platform-wide hotkey management
 * Supports customizable hotkeys with loadout integration
 */

export interface Hotkey {
  key: string; // e.g., "Ctrl+S", "Ctrl+G", "Tab", "Shift"
  action: string;
  context: 'global' | 'creative' | 'voting' | 'wallet' | 'header';
  loadoutId?: string; // Tied to loadout
  pageId?: string; // Add this for per-page hotkeys
  description?: string;
}

export interface HotkeyConfig {
  userId: string;
  hotkeys: Map<string, Hotkey>; // key -> Hotkey
  customHotkeys: Hotkey[];
}

class HotkeyService {
  private static instance: HotkeyService;
  private userConfigs: Map<string, HotkeyConfig> = new Map();

  // Default hotkeys
  private readonly DEFAULT_HOTKEYS: Hotkey[] = [
    {
      key: 'Ctrl+S',
      action: 'open_header_research',
      context: 'global',
      description: 'Open header for quick research',
    },
    {
      key: 'Ctrl+G',
      action: 'show_people_countries',
      context: 'global',
      description: 'Show people on site, countries, and numbers',
    },
    {
      key: 'Tab',
      action: 'cycle_components',
      context: 'global',
      description: 'Cycle through commonly clicked components (mini leaderboard when not logged in)',
    },
    {
      key: 'Shift',
      action: 'keep_box_scaled',
      context: 'creative',
      description: 'Keep box scaled parameters',
    },
  ];

  private constructor() {}

  public static getInstance(): HotkeyService {
    if (!HotkeyService.instance) {
      HotkeyService.instance = new HotkeyService();
    }
    return HotkeyService.instance;
  }

  /**
   * Get hotkeys for user and page
   */
  getHotkeys(userId: string, pageId?: string): Hotkey[] {
    const config = this.userConfigs.get(userId);
    const hotkeys: Hotkey[] = [];
    
    // Add default hotkeys
    this.DEFAULT_HOTKEYS.forEach(hk => {
      const custom = config?.hotkeys.get(hk.key);
      const hotkeyToAdd = custom || hk;
      // Filter by page if specified
      if (!pageId || !hotkeyToAdd.pageId || hotkeyToAdd.pageId === pageId) {
        hotkeys.push(hotkeyToAdd);
      }
    });

    // Add custom hotkeys
    config?.customHotkeys.forEach(hk => {
      // Filter by page if specified
      if (!pageId || !hk.pageId || hk.pageId === pageId) {
        if (!hotkeys.find(h => h.key === hk.key)) {
          hotkeys.push(hk);
        }
      }
    });

    return hotkeys;
  }

  /**
   * Set custom hotkey
   */
  setHotkey(userId: string, hotkey: Hotkey): void {
    let config = this.userConfigs.get(userId);
    if (!config) {
      config = {
        userId,
        hotkeys: new Map(),
        customHotkeys: [],
      };
      this.userConfigs.set(userId, config);
    }

    // Check if overriding default
    const defaultIndex = this.DEFAULT_HOTKEYS.findIndex(h => h.key === hotkey.key);
    if (defaultIndex !== -1) {
      config.hotkeys.set(hotkey.key, hotkey);
    } else {
      // Add as custom
      const existingIndex = config.customHotkeys.findIndex(h => h.key === hotkey.key);
      if (existingIndex !== -1) {
        config.customHotkeys[existingIndex] = hotkey;
      } else {
        config.customHotkeys.push(hotkey);
      }
    }
  }

  /**
   * Set page-specific hotkey
   */
  setPageHotkey(userId: string, pageId: string, hotkey: Hotkey): void {
    const pageHotkey = { ...hotkey, pageId };
    this.setHotkey(userId, pageHotkey);
  }

  /**
   * Remove custom hotkey
   */
  removeHotkey(userId: string, key: string): void {
    const config = this.userConfigs.get(userId);
    if (!config) return;

    config.hotkeys.delete(key);
    config.customHotkeys = config.customHotkeys.filter(h => h.key !== key);
  }

  /**
   * Get hotkey by key
   */
  getHotkey(userId: string, key: string): Hotkey | undefined {
    const config = this.userConfigs.get(userId);
    if (!config) {
      return this.DEFAULT_HOTKEYS.find(h => h.key === key);
    }

    return config.hotkeys.get(key) || 
           config.customHotkeys.find(h => h.key === key) ||
           this.DEFAULT_HOTKEYS.find(h => h.key === key);
  }

  /**
   * Execute hotkey action
   */
  executeHotkey(userId: string, key: string, context: string): { success: boolean; action?: string } {
    const hotkey = this.getHotkey(userId, key);
    if (!hotkey) {
      return { success: false };
    }

    // Check context match
    if (hotkey.context !== 'global' && hotkey.context !== context) {
      return { success: false };
    }

    return { success: true, action: hotkey.action };
  }
}

export default HotkeyService.getInstance();

