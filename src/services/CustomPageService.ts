import AsyncStorage from '@react-native-async-storage/async-storage';
import { CustomPage, Widget, NavigationSlot, AIGeneratedPage, WidgetType, WidgetPosition } from '../types/customPages';

class CustomPageService {
  private static instance: CustomPageService;
  private readonly STORAGE_KEY_PAGES = 'custom_pages';
  private readonly STORAGE_KEY_NAVIGATION = 'navigation_grid';
  private readonly STORAGE_KEY_USER_PREFIX = 'custom_pages_user_';

  private customPages: CustomPage[] = [];
  private navigationGrid: NavigationSlot[] = [];

  private constructor() {
    this.initializeDefaultPages();
  }

  public static getInstance(): CustomPageService {
    if (!CustomPageService.instance) {
      CustomPageService.instance = new CustomPageService();
    }
    return CustomPageService.instance;
  }

  /**
   * Initialize default custom pages
   */
  private initializeDefaultPages(): void {
    this.customPages = [
      {
        id: 'default-morning',
        name: 'Morning Dashboard',
        description: 'Your morning essentials at a glance',
        widgets: [],
        layout: { columns: 7, rows: 4, gap: 8 },
        icon: 'sunny',
        color: '#FFA500',
        isDefault: true,
        order: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }

  /**
   * Load custom pages for a user
   */
  public async loadCustomPages(userId: string): Promise<CustomPage[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY_USER_PREFIX}${userId}`);
      if (data) {
        const parsed = JSON.parse(data);
        this.customPages = parsed.pages.map((page: any) => ({
          ...page,
          widgets: page.widgets.map((widget: any) => ({
            ...widget,
            createdAt: new Date(widget.createdAt),
            updatedAt: new Date(widget.updatedAt),
          })),
          createdAt: new Date(page.createdAt),
          updatedAt: new Date(page.updatedAt),
        }));
      }
      return this.customPages;
    } catch (error) {
      console.error('Error loading custom pages:', error);
      return this.customPages;
    }
  }

  /**
   * Save custom pages for a user
   */
  public async saveCustomPages(userId: string, pages: CustomPage[]): Promise<void> {
    try {
      this.customPages = pages;
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY_USER_PREFIX}${userId}`,
        JSON.stringify({ pages, lastUpdated: new Date().toISOString() })
      );
    } catch (error) {
      console.error('Error saving custom pages:', error);
    }
  }

  /**
   * Create a new custom page
   */
  public async createCustomPage(
    userId: string,
    name: string,
    description?: string,
    icon?: string,
    color?: string
  ): Promise<CustomPage> {
    const newPage: CustomPage = {
      id: `page_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      widgets: [],
      layout: { columns: 7, rows: 4, gap: 8 },
      icon,
      color: color || '#3154A5',
      order: this.customPages.length,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const pages = [...this.customPages, newPage];
    await this.saveCustomPages(userId, pages);
    return newPage;
  }

  /**
   * Update a custom page
   */
  public async updateCustomPage(userId: string, pageId: string, updates: Partial<CustomPage>): Promise<CustomPage | null> {
    const pageIndex = this.customPages.findIndex(p => p.id === pageId);
    if (pageIndex === -1) return null;

    const updatedPage: CustomPage = {
      ...this.customPages[pageIndex],
      ...updates,
      updatedAt: new Date(),
    };

    const pages = [...this.customPages];
    pages[pageIndex] = updatedPage;
    await this.saveCustomPages(userId, pages);
    return updatedPage;
  }

  /**
   * Delete a custom page
   */
  public async deleteCustomPage(userId: string, pageId: string): Promise<boolean> {
    const filteredPages = this.customPages.filter(p => p.id !== pageId);
    if (filteredPages.length === this.customPages.length) return false;

    await this.saveCustomPages(userId, filteredPages);
    return true;
  }

  /**
   * Add a widget to a custom page
   */
  public async addWidget(
    userId: string,
    pageId: string,
    widget: Omit<Widget, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Widget> {
    const pageIndex = this.customPages.findIndex(p => p.id === pageId);
    if (pageIndex === -1) {
      throw new Error('Page not found');
    }

    const newWidget: Widget = {
      ...widget,
      id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const updatedPage = {
      ...this.customPages[pageIndex],
      widgets: [...this.customPages[pageIndex].widgets, newWidget],
      updatedAt: new Date(),
    };

    const pages = [...this.customPages];
    pages[pageIndex] = updatedPage;
    await this.saveCustomPages(userId, pages);
    return newWidget;
  }

  /**
   * Update a widget
   */
  public async updateWidget(
    userId: string,
    pageId: string,
    widgetId: string,
    updates: Partial<Widget>
  ): Promise<Widget | null> {
    const pageIndex = this.customPages.findIndex(p => p.id === pageId);
    if (pageIndex === -1) return null;

    const widgetIndex = this.customPages[pageIndex].widgets.findIndex(w => w.id === widgetId);
    if (widgetIndex === -1) return null;

    const updatedWidget: Widget = {
      ...this.customPages[pageIndex].widgets[widgetIndex],
      ...updates,
      updatedAt: new Date(),
    };

    const pages = [...this.customPages];
    pages[pageIndex] = {
      ...pages[pageIndex],
      widgets: [...pages[pageIndex].widgets],
      updatedAt: new Date(),
    };
    pages[pageIndex].widgets[widgetIndex] = updatedWidget;
    await this.saveCustomPages(userId, pages);
    return updatedWidget;
  }

  /**
   * Remove a widget from a custom page
   */
  public async removeWidget(userId: string, pageId: string, widgetId: string): Promise<boolean> {
    const pageIndex = this.customPages.findIndex(p => p.id === pageId);
    if (pageIndex === -1) return false;

    const updatedWidgets = this.customPages[pageIndex].widgets.filter(w => w.id !== widgetId);
    const updatedPage = {
      ...this.customPages[pageIndex],
      widgets: updatedWidgets,
      updatedAt: new Date(),
    };

    const pages = [...this.customPages];
    pages[pageIndex] = updatedPage;
    await this.saveCustomPages(userId, pages);
    return true;
  }

  /**
   * Reorder widgets in a page
   */
  public async reorderWidgets(userId: string, pageId: string, widgetIds: string[]): Promise<boolean> {
    const pageIndex = this.customPages.findIndex(p => p.id === pageId);
    if (pageIndex === -1) return false;

    const widgets = [...this.customPages[pageIndex].widgets];
    const reorderedWidgets = widgetIds
      .map(id => widgets.find(w => w.id === id))
      .filter((w): w is Widget => w !== undefined);

    // Add any widgets that weren't in the reorder list
    widgets.forEach(widget => {
      if (!widgetIds.includes(widget.id) && !reorderedWidgets.find(w => w.id === widget.id)) {
        reorderedWidgets.push(widget);
      }
    });

    const updatedPage = {
      ...this.customPages[pageIndex],
      widgets: reorderedWidgets,
      updatedAt: new Date(),
    };

    const pages = [...this.customPages];
    pages[pageIndex] = updatedPage;
    await this.saveCustomPages(userId, pages);
    return true;
  }

  /**
   * Load navigation grid
   */
  public async loadNavigationGrid(userId: string): Promise<NavigationSlot[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY_NAVIGATION}_${userId}`);
      if (data) {
        this.navigationGrid = JSON.parse(data);
      } else {
        this.navigationGrid = this.getDefaultNavigationSlots();
      }
      return this.navigationGrid;
    } catch (error) {
      console.error('Error loading navigation grid:', error);
      return this.getDefaultNavigationSlots();
    }
  }

  /**
   * Get default navigation slots (7x4 grid, 28 slots)
   */
  private getDefaultNavigationSlots(): NavigationSlot[] {
    return [
      // Row 1 (slots 0-6)
      { id: 'landing', screenName: 'Landing', icon: 'rocket', label: 'Home', color: '#3154A5', order: 0, isLocked: true },
      { id: 'work', screenName: 'Work', icon: 'briefcase', label: 'Work', color: '#10B981', order: 1, isLocked: false },
      { id: 'funding', screenName: 'Funding', icon: 'wallet', label: 'Funding', color: '#F59E0B', order: 2, isLocked: false },
      { id: 'message', screenName: 'Message', icon: 'chatbubbles', label: 'Messages', color: '#EF4444', order: 3, isLocked: false },
      { id: 'calendar', screenName: 'Calendar', icon: 'calendar', label: 'Calendar', color: '#8B5CF6', order: 4, isLocked: false },
      { id: 'maps', screenName: 'Maps', icon: 'map', label: 'Maps', color: '#06B6D4', order: 5, isLocked: false },
      { id: 'custom', screenName: 'Custom', icon: 'grid', label: 'Custom', color: '#EC4899', order: 6, isLocked: false, isCustomPage: false },
      // Row 2 (slots 7-13)
      { id: 'weather', screenName: 'Weather', icon: 'partly-sunny', label: 'Weather', color: '#84CC16', order: 7, isLocked: false },
      { id: 'news', screenName: 'News', icon: 'newspaper', label: 'News', color: '#F97316', order: 8, isLocked: false },
      { id: 'health', screenName: 'Health', icon: 'heart', label: 'Health', color: '#DC2626', order: 9, isLocked: false },
      { id: 'travel', screenName: 'Travel', icon: 'airplane', label: 'Travel', color: '#7C3AED', order: 10, isLocked: false },
      { id: 'feed', screenName: 'Feed', icon: 'grid', label: 'Feed', color: '#14B8A6', order: 11, isLocked: false },
      { id: 'wallet', screenName: 'Wallet', icon: 'wallet', label: 'Wallet', color: '#6366F1', order: 12, isLocked: false },
      { id: 'analytics', screenName: 'Analytics', icon: 'analytics', label: 'Analytics', color: '#A855F7', order: 13, isLocked: false },
      // Row 3 (slots 14-20)
      { id: 'gaming', screenName: 'GamingTab', icon: 'game-controller', label: 'Gaming', color: '#22C55E', order: 14, isLocked: false },
      { id: 'community', screenName: 'Community', icon: 'people', label: 'Community', color: '#3B82F6', order: 15, isLocked: false },
      { id: 'marketing', screenName: 'Marketing', icon: 'megaphone', label: 'Marketing', color: '#F43F5E', order: 16, isLocked: false },
      { id: 'developer', screenName: 'Developer', icon: 'code-slash', label: 'Developer', color: '#0EA5E9', order: 17, isLocked: false },
      { id: 'empty-18', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 18, isLocked: false },
      { id: 'empty-19', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 19, isLocked: false },
      { id: 'empty-20', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 20, isLocked: false },
      // Row 4 (slots 21-27)
      { id: 'empty-21', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 21, isLocked: false },
      { id: 'empty-22', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 22, isLocked: false },
      { id: 'empty-23', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 23, isLocked: false },
      { id: 'empty-24', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 24, isLocked: false },
      { id: 'empty-25', screenName: '', icon: 'add-circle-outline', label: '', color: '#9CA3AF', order: 25, isLocked: false },
      { id: 'add', screenName: 'Add', icon: 'add-circle', label: 'Add', color: '#10B981', order: 26, isLocked: true },
      { id: 'settings', screenName: 'Settings', icon: 'settings', label: 'Settings', color: '#6B7280', order: 27, isLocked: true },
    ];
  }

  /**
   * Save navigation grid
   */
  public async saveNavigationGrid(userId: string, slots: NavigationSlot[]): Promise<void> {
    try {
      this.navigationGrid = slots;
      await AsyncStorage.setItem(`${this.STORAGE_KEY_NAVIGATION}_${userId}`, JSON.stringify(slots));
    } catch (error) {
      console.error('Error saving navigation grid:', error);
    }
  }

  /**
   * Reorder navigation slots
   */
  public async reorderNavigationSlots(userId: string, slots: NavigationSlot[]): Promise<void> {
    // Ensure Landing, Add, and Settings stay in their positions
    const landing = slots.find(s => s.id === 'landing');
    const add = slots.find(s => s.id === 'add');
    const settings = slots.find(s => s.id === 'settings');

    const otherSlots = slots.filter(s => !['landing', 'add', 'settings'].includes(s.id));
    otherSlots.sort((a, b) => a.order - b.order);

    // Reconstruct with locked items in place
    const reordered: NavigationSlot[] = [];
    for (let i = 0; i < 28; i++) {
      if (i === 0 && landing) {
        reordered.push(landing);
      } else if (i === 26 && add) {
        reordered.push(add);
      } else if (i === 27 && settings) {
        reordered.push(settings);
      } else {
        const next = otherSlots.shift();
        if (next) {
          reordered.push({ ...next, order: i });
        } else {
          reordered.push({
            id: `empty-${i}`,
            screenName: '',
            icon: 'add-circle-outline',
            label: '',
            color: '#9CA3AF',
            order: i,
            isLocked: false,
          });
        }
      }
    }

    await this.saveNavigationGrid(userId, reordered);
  }

  /**
   * Get a custom page by ID
   */
  public getCustomPage(pageId: string): CustomPage | null {
    return this.customPages.find(p => p.id === pageId) || null;
  }

  /**
   * Get all custom pages
   */
  public getAllCustomPages(): CustomPage[] {
    return [...this.customPages];
  }

  /**
   * Check if a position is available for a widget
   */
  public isPositionAvailable(pageId: string, position: WidgetPosition, excludeWidgetId?: string): boolean {
    const page = this.customPages.find(p => p.id === pageId);
    if (!page) return false;

    const widgets = excludeWidgetId
      ? page.widgets.filter(w => w.id !== excludeWidgetId)
      : page.widgets;

    for (const widget of widgets) {
      const wPos = widget.position;
      // Check for overlap
      if (
        position.x < wPos.x + wPos.width &&
        position.x + position.width > wPos.x &&
        position.y < wPos.y + wPos.height &&
        position.y + position.height > wPos.y
      ) {
        return false;
      }
    }

    // Check bounds
    if (position.x < 0 || position.x + position.width > 7) return false;
    if (position.y < 0 || position.y + position.height > 4) return false;

    return true;
  }

  /**
   * Find available position for a widget
   */
  public findAvailablePosition(pageId: string, width: number = 2, height: number = 1): WidgetPosition | null {
    for (let y = 0; y <= 4 - height; y++) {
      for (let x = 0; x <= 7 - width; x++) {
        const position: WidgetPosition = { x, y, width, height };
        if (this.isPositionAvailable(pageId, position)) {
          return position;
        }
      }
    }
    return null;
  }
}

export default CustomPageService.getInstance();

