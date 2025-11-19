/**
 * Custom Widget Danger Zone Service
 * 
 * Brings danger zone components into custom widget screens
 * - Requires password or set credentials tailored to each wallet
 * - Private custom widget screens (co-signers only)
 * - Loads of chats, Analytics, Docs, variables like an online internet cafe
 * - Settings components in widget screens for fast movement on AI tasks
 * - Variables can be tied to everyone specifically or shared variables if creator sets it
 * - Navigation to another custom widget screen from within one
 * - Pages as icon - Folder/Individual icon on task bar that disappears when you leave unless you save
 * - Warn users if they're about to enter a custom widget screen with danger zone settings
 * - Log of what happens and by who
 * - Danger zone settings only affects the Custom group or page directly
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { CustomPage } from '../types/customPages';
import EnhancedCoSigningService from './EnhancedCoSigningService';

export interface DangerZoneWidget {
  widgetId: string;
  pageId: string;
  requiresPassword: boolean;
  requiresCredentials: boolean;
  credentialType?: 'password' | 'pin' | 'biometric' | 'wallet_signature';
  walletAddresses?: string[]; // Specific wallets that can access
  coSignersOnly?: boolean; // Private custom widget screens (co-signers only)
  dangerZoneSettings: DangerZoneSettings;
}

export interface DangerZoneSettings {
  canExportSeed?: boolean;
  canManageOAuth?: boolean;
  canManageKeys?: boolean;
  canManageAI?: boolean;
  canManageCompute?: boolean;
  canManageFlows?: boolean;
  canManageCollabs?: boolean;
  scope: 'page' | 'group'; // Only affects Custom group or page directly
}

export interface CustomWidgetVariable {
  id: string;
  pageId: string;
  name: string;
  value: any;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  isShared: boolean; // Shared variables if creator sets it
  tiedToUsers?: string[]; // Variables tied to everyone specifically
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomWidgetNavigation {
  fromPageId: string;
  toPageId: string;
  navigationType: 'folder' | 'individual';
  icon?: string;
  label?: string;
  saved: boolean; // Disappears when you leave unless you save
  addedToTaskbar: boolean;
}

export interface CustomWidgetLog {
  id: string;
  pageId: string;
  widgetId?: string;
  action: string;
  actionType: 'danger_zone' | 'variable_change' | 'navigation' | 'co_signing' | 'settings' | 'ai_task';
  performedBy: string;
  walletAddress?: string;
  timestamp: Date;
  details?: any;
}

export interface CustomWidgetPageIcon {
  pageId: string;
  iconType: 'folder' | 'individual';
  icon: string;
  label: string;
  color?: string;
  isOnTaskbar: boolean;
  saved: boolean;
}

class CustomWidgetDangerZoneService {
  private static instance: CustomWidgetDangerZoneService;
  private readonly STORAGE_KEY_PREFIX = 'custom_widget_danger_zone_';
  private readonly STORAGE_KEY_VARIABLES = 'custom_widget_variables_';
  private readonly STORAGE_KEY_NAVIGATION = 'custom_widget_navigation_';
  private readonly STORAGE_KEY_LOGS = 'custom_widget_logs_';
  private readonly STORAGE_KEY_PAGE_ICONS = 'custom_widget_page_icons_';

  private dangerZoneWidgets: Map<string, DangerZoneWidget> = new Map();
  private variables: Map<string, CustomWidgetVariable> = new Map();
  private navigationHistory: CustomWidgetNavigation[] = [];
  private logs: CustomWidgetLog[] = [];
  private pageIcons: Map<string, CustomWidgetPageIcon> = new Map();

  private constructor() {}

  public static getInstance(): CustomWidgetDangerZoneService {
    if (!CustomWidgetDangerZoneService.instance) {
      CustomWidgetDangerZoneService.instance = new CustomWidgetDangerZoneService();
    }
    return CustomWidgetDangerZoneService.instance;
  }

  /**
   * Add danger zone widget to custom page
   */
  async addDangerZoneWidget(params: {
    userId: string;
    pageId: string;
    widgetId: string;
    requiresPassword: boolean;
    requiresCredentials: boolean;
    credentialType?: 'password' | 'pin' | 'biometric' | 'wallet_signature';
    walletAddresses?: string[];
    coSignersOnly?: boolean;
    dangerZoneSettings: DangerZoneSettings;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const dangerZoneWidget: DangerZoneWidget = {
        widgetId: params.widgetId,
        pageId: params.pageId,
        requiresPassword: params.requiresPassword,
        requiresCredentials: params.requiresCredentials,
        credentialType: params.credentialType,
        walletAddresses: params.walletAddresses,
        coSignersOnly: params.coSignersOnly,
        dangerZoneSettings: params.dangerZoneSettings,
      };

      this.dangerZoneWidgets.set(params.widgetId, dangerZoneWidget);
      await this.saveDangerZoneWidgets(params.userId);

      // Log action
      await this.logAction({
        pageId: params.pageId,
        widgetId: params.widgetId,
        action: 'Danger zone widget added',
        actionType: 'danger_zone',
        performedBy: params.userId,
      });

      return { success: true };
    } catch (error) {
      console.error('Error adding danger zone widget:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add danger zone widget',
      };
    }
  }

  /**
   * Verify access to danger zone widget
   */
  async verifyDangerZoneAccess(params: {
    userId: string;
    pageId: string;
    widgetId: string;
    password?: string;
    pin?: string;
    walletAddress?: string;
    walletSignature?: string;
  }): Promise<{ success: boolean; error?: string }> {
    const widget = this.dangerZoneWidgets.get(params.widgetId);
    if (!widget) {
      return { success: false, error: 'Danger zone widget not found' };
    }

    // Check if co-signers only
    if (widget.coSignersOnly) {
      const coSigningService = EnhancedCoSigningService.getInstance();
      // Check if user is a co-signer (would need to implement this check)
      // For now, return success if wallet address matches
      if (params.walletAddress && widget.walletAddresses?.includes(params.walletAddress)) {
        return { success: true };
      }
      return { success: false, error: 'Co-signers only - access denied' };
    }

    // Check wallet addresses
    if (widget.walletAddresses && widget.walletAddresses.length > 0) {
      if (!params.walletAddress || !widget.walletAddresses.includes(params.walletAddress)) {
        return { success: false, error: 'Wallet address not authorized' };
      }
    }

    // Check credentials
    if (widget.requiresPassword && !params.password) {
      return { success: false, error: 'Password required' };
    }

    if (widget.requiresCredentials) {
      switch (widget.credentialType) {
        case 'password':
          if (!params.password) {
            return { success: false, error: 'Password required' };
          }
          // Verify password (would integrate with password service)
          break;
        case 'pin':
          if (!params.pin) {
            return { success: false, error: 'PIN required' };
          }
          // Verify PIN (would integrate with PIN service)
          break;
        case 'wallet_signature':
          if (!params.walletSignature || !params.walletAddress) {
            return { success: false, error: 'Wallet signature required' };
          }
          // Verify wallet signature (would integrate with wallet service)
          break;
        case 'biometric':
          // Biometric verification handled by device
          break;
      }
    }

    // Log access
    await this.logAction({
      pageId: params.pageId,
      widgetId: params.widgetId,
      action: 'Danger zone access granted',
      actionType: 'danger_zone',
      performedBy: params.userId,
      walletAddress: params.walletAddress,
    });

    return { success: true };
  }

  /**
   * Check if page has danger zone settings and warn user
   */
  async checkDangerZoneWarning(pageId: string): Promise<{
    hasDangerZone: boolean;
    warning?: string;
  }> {
    const widgets = Array.from(this.dangerZoneWidgets.values()).filter(
      (w) => w.pageId === pageId
    );

    if (widgets.length === 0) {
      return { hasDangerZone: false };
    }

    const warning = `⚠️ This custom widget screen contains danger zone settings. These settings only affect this Custom group or page directly. Proceed with caution.`;

    return {
      hasDangerZone: true,
      warning,
    };
  }

  /**
   * Create or update variable
   */
  async setVariable(params: {
    userId: string;
    pageId: string;
    name: string;
    value: any;
    type: 'string' | 'number' | 'boolean' | 'object' | 'array';
    isShared: boolean;
    tiedToUsers?: string[];
  }): Promise<{ success: boolean; variable?: CustomWidgetVariable; error?: string }> {
    try {
      const variable: CustomWidgetVariable = {
        id: `var_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        pageId: params.pageId,
        name: params.name,
        value: params.value,
        type: params.type,
        isShared: params.isShared,
        tiedToUsers: params.tiedToUsers,
        createdBy: params.userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.variables.set(variable.id, variable);
      await this.saveVariables(params.userId);

      // Log action
      await this.logAction({
        pageId: params.pageId,
        action: `Variable set: ${params.name}`,
        actionType: 'variable_change',
        performedBy: params.userId,
        details: { variableId: variable.id, value: params.value },
      });

      return { success: true, variable };
    } catch (error) {
      console.error('Error setting variable:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set variable',
      };
    }
  }

  /**
   * Get variables for page
   */
  async getVariables(
    userId: string,
    pageId: string
  ): Promise<CustomWidgetVariable[]> {
    const pageVariables = Array.from(this.variables.values()).filter(
      (v) => v.pageId === pageId
    );

    // Filter by user access
    return pageVariables.filter((v) => {
      if (v.isShared) return true;
      if (v.tiedToUsers && v.tiedToUsers.includes(userId)) return true;
      if (v.createdBy === userId) return true;
      return false;
    });
  }

  /**
   * Navigate to another custom widget screen
   */
  async navigateToCustomWidget(params: {
    userId: string;
    fromPageId: string;
    toPageId: string;
    navigationType: 'folder' | 'individual';
    icon?: string;
    label?: string;
    saveToTaskbar?: boolean;
  }): Promise<{ success: boolean; navigation?: CustomWidgetNavigation; error?: string }> {
    try {
      // Check for danger zone warning
      const warning = await this.checkDangerZoneWarning(params.toPageId);
      if (warning.hasDangerZone) {
        // Warning would be shown to user before navigation
      }

      const navigation: CustomWidgetNavigation = {
        fromPageId: params.fromPageId,
        toPageId: params.toPageId,
        navigationType: params.navigationType,
        icon: params.icon,
        label: params.label,
        saved: params.saveToTaskbar || false,
        addedToTaskbar: params.saveToTaskbar || false,
      };

      this.navigationHistory.push(navigation);
      await this.saveNavigationHistory(params.userId);

      // Add to taskbar if requested
      if (params.saveToTaskbar) {
        await this.addPageIcon({
          userId: params.userId,
          pageId: params.toPageId,
          iconType: params.navigationType,
          icon: params.icon || 'folder',
          label: params.label || 'Custom Page',
          isOnTaskbar: true,
          saved: true,
        });
      }

      // Log action
      await this.logAction({
        pageId: params.toPageId,
        action: `Navigated from ${params.fromPageId} to ${params.toPageId}`,
        actionType: 'navigation',
        performedBy: params.userId,
        details: { navigationType: params.navigationType },
      });

      return { success: true, navigation };
    } catch (error) {
      console.error('Error navigating to custom widget:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to navigate',
      };
    }
  }

  /**
   * Add page icon to taskbar
   */
  async addPageIcon(params: {
    userId: string;
    pageId: string;
    iconType: 'folder' | 'individual';
    icon: string;
    label: string;
    color?: string;
    isOnTaskbar: boolean;
    saved: boolean;
  }): Promise<{ success: boolean; pageIcon?: CustomWidgetPageIcon; error?: string }> {
    try {
      const pageIcon: CustomWidgetPageIcon = {
        pageId: params.pageId,
        iconType: params.iconType,
        icon: params.icon,
        label: params.label,
        color: params.color,
        isOnTaskbar: params.isOnTaskbar,
        saved: params.saved,
      };

      this.pageIcons.set(params.pageId, pageIcon);
      await this.savePageIcons(params.userId);

      return { success: true, pageIcon };
    } catch (error) {
      console.error('Error adding page icon:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add page icon',
      };
    }
  }

  /**
   * Remove page icon from taskbar (when leaving unless saved)
   */
  async removePageIcon(userId: string, pageId: string, force?: boolean): Promise<{ success: boolean }> {
    const pageIcon = this.pageIcons.get(pageId);
    if (!pageIcon) {
      return { success: true };
    }

    // Don't remove if saved unless forced
    if (pageIcon.saved && !force) {
      return { success: true };
    }

    this.pageIcons.delete(pageId);
    await this.savePageIcons(userId);

    return { success: true };
  }

  /**
   * Log action
   */
  async logAction(params: {
    pageId: string;
    widgetId?: string;
    action: string;
    actionType: 'danger_zone' | 'variable_change' | 'navigation' | 'co_signing' | 'settings' | 'ai_task';
    performedBy: string;
    walletAddress?: string;
    details?: any;
  }): Promise<void> {
    const log: CustomWidgetLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      pageId: params.pageId,
      widgetId: params.widgetId,
      action: params.action,
      actionType: params.actionType,
      performedBy: params.performedBy,
      walletAddress: params.walletAddress,
      timestamp: new Date(),
      details: params.details,
    };

    this.logs.push(log);
    
    // Keep only last 1000 logs
    if (this.logs.length > 1000) {
      this.logs = this.logs.slice(-1000);
    }

    await this.saveLogs(params.performedBy);
  }

  /**
   * Get logs for page
   */
  async getLogs(pageId: string, limit: number = 100): Promise<CustomWidgetLog[]> {
    return this.logs
      .filter((log) => log.pageId === pageId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get danger zone widgets for page
   */
  getDangerZoneWidgets(pageId: string): DangerZoneWidget[] {
    return Array.from(this.dangerZoneWidgets.values()).filter(
      (w) => w.pageId === pageId
    );
  }

  /**
   * Get page icons on taskbar
   */
  getPageIconsOnTaskbar(): CustomWidgetPageIcon[] {
    return Array.from(this.pageIcons.values()).filter((icon) => icon.isOnTaskbar);
  }

  // Storage methods
  private async saveDangerZoneWidgets(userId: string): Promise<void> {
    try {
      const data = Array.from(this.dangerZoneWidgets.entries()).map(([id, widget]) => ({
        ...widget,
      }));
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_PREFIX}${userId}`,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Error saving danger zone widgets:', error);
    }
  }

  private async saveVariables(userId: string): Promise<void> {
    try {
      const data = Array.from(this.variables.values());
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_VARIABLES}${userId}`,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Error saving variables:', error);
    }
  }

  private async saveNavigationHistory(userId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_NAVIGATION}${userId}`,
        JSON.stringify(this.navigationHistory)
      );
    } catch (error) {
      console.error('Error saving navigation history:', error);
    }
  }

  private async saveLogs(userId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_LOGS}${userId}`,
        JSON.stringify(this.logs)
      );
    } catch (error) {
      console.error('Error saving logs:', error);
    }
  }

  private async savePageIcons(userId: string): Promise<void> {
    try {
      const data = Array.from(this.pageIcons.values());
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_PAGE_ICONS}${userId}`,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Error saving page icons:', error);
    }
  }

  /**
   * Load all data for user
   */
  async loadUserData(userId: string): Promise<void> {
    try {
      // Load danger zone widgets
      const widgetsData = await AsyncStorage.getItem(`${this.STORAGE_KEY_PREFIX}${userId}`);
      if (widgetsData) {
        const widgets = JSON.parse(widgetsData);
        widgets.forEach((widget: DangerZoneWidget) => {
          this.dangerZoneWidgets.set(widget.widgetId, widget);
        });
      }

      // Load variables
      const variablesData = await AsyncStorage.getItem(`${this.STORAGE_KEY_VARIABLES}${userId}`);
      if (variablesData) {
        const variables = JSON.parse(variablesData);
        variables.forEach((variable: CustomWidgetVariable) => {
          this.variables.set(variable.id, {
            ...variable,
            createdAt: new Date(variable.createdAt),
            updatedAt: new Date(variable.updatedAt),
          });
        });
      }

      // Load navigation history
      const navigationData = await AsyncStorage.getItem(`${this.STORAGE_KEY_NAVIGATION}${userId}`);
      if (navigationData) {
        this.navigationHistory = JSON.parse(navigationData);
      }

      // Load logs
      const logsData = await AsyncStorage.getItem(`${this.STORAGE_KEY_LOGS}${userId}`);
      if (logsData) {
        const logs = JSON.parse(logsData);
        this.logs = logs.map((log: CustomWidgetLog) => ({
          ...log,
          timestamp: new Date(log.timestamp),
        }));
      }

      // Load page icons
      const iconsData = await AsyncStorage.getItem(`${this.STORAGE_KEY_PAGE_ICONS}${userId}`);
      if (iconsData) {
        const icons = JSON.parse(iconsData);
        icons.forEach((icon: CustomWidgetPageIcon) => {
          this.pageIcons.set(icon.pageId, icon);
        });
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }
}

export default CustomWidgetDangerZoneService.getInstance();

