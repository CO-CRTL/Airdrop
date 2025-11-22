/**
 * WebPageService - Manages web pages with tabs, duplication, and app startup integration
 * COINDEX platform web page management
 */

export interface WebPage {
  id: string;
  name: string;
  url: string;
  isActive: boolean; // Always 1 active at all times
  isAppStartup?: boolean; // Duplicated for app startup
  appId?: string; // Associated app if app startup
  tabs: WebPageTab[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WebPageTab {
  id: string;
  title: string;
  url: string;
  isActive: boolean;
  favicon?: string;
}

export interface NavigationBarConfig {
  position: 'right' | 'end' | 'folder';
  isCollapsed: boolean;
  folderName?: string;
}

class WebPageService {
  private static instance: WebPageService;
  private pages: WebPage[] = [];
  private activePageId: string | null = null;

  private constructor() {
    this.initializeDefaultPage();
  }

  public static getInstance(): WebPageService {
    if (!WebPageService.instance) {
      WebPageService.instance = new WebPageService();
    }
    return WebPageService.instance;
  }

  private initializeDefaultPage(): void {
    // Always have 1 active page
    const defaultPage: WebPage = {
      id: 'default',
      name: 'New Tab',
      url: 'about:blank',
      isActive: true,
      tabs: [{
        id: 'tab_1',
        title: 'New Tab',
        url: 'about:blank',
        isActive: true,
      }],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.pages = [defaultPage];
    this.activePageId = defaultPage.id;
  }

  /**
   * Create new page (always active)
   */
  public createNewPage(name?: string, url?: string): WebPage {
    // Deactivate current active page
    if (this.activePageId) {
      const currentPage = this.pages.find(p => p.id === this.activePageId);
      if (currentPage) {
        currentPage.isActive = false;
      }
    }

    const newPage: WebPage = {
      id: `page_${Date.now()}`,
      name: name || 'New Tab',
      url: url || 'about:blank',
      isActive: true,
      tabs: [{
        id: `tab_${Date.now()}`,
        title: name || 'New Tab',
        url: url || 'about:blank',
        isActive: true,
      }],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.pages.push(newPage);
    this.activePageId = newPage.id;
    return newPage;
  }

  /**
   * Duplicate page for app startup
   */
  public duplicatePageForApp(pageId: string, appId: string): WebPage {
    const originalPage = this.pages.find(p => p.id === pageId);
    if (!originalPage) {
      throw new Error('Page not found');
    }

    const duplicatedPage: WebPage = {
      ...originalPage,
      id: `app_${appId}_${Date.now()}`,
      name: `${originalPage.name} (${appId})`,
      isAppStartup: true,
      appId,
      isActive: false, // App startup pages are not active by default
      tabs: originalPage.tabs.map(tab => ({
        ...tab,
        id: `tab_${Date.now()}_${Math.random()}`,
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.pages.push(duplicatedPage);
    return duplicatedPage;
  }

  /**
   * Get active page
   */
  public getActivePage(): WebPage | null {
    return this.pages.find(p => p.isActive) || null;
  }

  /**
   * Get all pages
   */
  public getAllPages(): WebPage[] {
    return this.pages;
  }

  /**
   * Get app startup pages
   */
  public getAppStartupPages(appId?: string): WebPage[] {
    if (appId) {
      return this.pages.filter(p => p.isAppStartup && p.appId === appId);
    }
    return this.pages.filter(p => p.isAppStartup);
  }

  /**
   * Add tab to page
   */
  public addTabToPage(pageId: string, url: string, title?: string): WebPageTab {
    const page = this.pages.find(p => p.id === pageId);
    if (!page) {
      throw new Error('Page not found');
    }

    // Deactivate current active tab
    page.tabs.forEach(tab => tab.isActive = false);

    const newTab: WebPageTab = {
      id: `tab_${Date.now()}`,
      title: title || 'New Tab',
      url,
      isActive: true,
    };

    page.tabs.push(newTab);
    page.updatedAt = new Date();
    return newTab;
  }

  /**
   * Switch active tab
   */
  public switchTab(pageId: string, tabId: string): void {
    const page = this.pages.find(p => p.id === pageId);
    if (!page) {
      throw new Error('Page not found');
    }

    page.tabs.forEach(tab => {
      tab.isActive = tab.id === tabId;
    });
    page.updatedAt = new Date();
  }

  /**
   * Close tab
   */
  public closeTab(pageId: string, tabId: string): void {
    const page = this.pages.find(p => p.id === pageId);
    if (!page) {
      throw new Error('Page not found');
    }

    const tabIndex = page.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) {
      throw new Error('Tab not found');
    }

    const wasActive = page.tabs[tabIndex].isActive;
    page.tabs.splice(tabIndex, 1);

    // If closed tab was active and there are other tabs, activate first one
    if (wasActive && page.tabs.length > 0) {
      page.tabs[0].isActive = true;
    }

    // If no tabs left, create a new one
    if (page.tabs.length === 0) {
      page.tabs.push({
        id: `tab_${Date.now()}`,
        title: 'New Tab',
        url: 'about:blank',
        isActive: true,
      });
    }

    page.updatedAt = new Date();
  }
}

export default WebPageService;

