/**
 * WalletDisplayLayoutService - Customizable wallet display system
 * 
 * Features:
 * - Rearrange components (drag & drop)
 * - Resize components (smallest to largest)
 * - Expand components to show more data
 * - Cannot remove data, only reorganize
 * - Temp display for drilling down on analytics
 */

import { client } from '../amplify/data';

export type ComponentType = 
  | 'balance'
  | 'nfts'
  | 'tokens'
  | 'transactions'
  | 'bazaar_auctions'
  | 'predictions'
  | 'analytics'
  | 'activity'
  | 'stats'
  | 'watchlist';

export type ComponentSize = 'smallest' | 'small' | 'medium' | 'large' | 'largest';
export type DataLevel = 'minimal' | 'standard' | 'detailed' | 'full';

export interface ComponentConfig {
  id: string;
  type: ComponentType;
  position: { x: number; y: number };
  size: ComponentSize;
  dataLevel: DataLevel;
  width: number; // Grid units
  height: number; // Grid units
  expanded: boolean;
}

export interface WalletDisplayLayout {
  id: string;
  userId: string;
  layoutName?: string;
  isDefault: boolean;
  components: ComponentConfig[];
  cursorEffect?: import('../types/CursorEffects').CursorEffect; // Cursor effects customization
  createdAt: string;
  updatedAt: string;
}

export interface CreateLayoutParams {
  userId: string;
  layoutName?: string;
  isDefault?: boolean;
  components?: ComponentConfig[];
}

const DEFAULT_COMPONENTS: ComponentConfig[] = [
  {
    id: 'balance_1',
    type: 'balance',
    position: { x: 0, y: 0 },
    size: 'medium',
    dataLevel: 'standard',
    width: 2,
    height: 1,
    expanded: false,
  },
  {
    id: 'nfts_1',
    type: 'nfts',
    position: { x: 0, y: 1 },
    size: 'medium',
    dataLevel: 'standard',
    width: 2,
    height: 2,
    expanded: false,
  },
  {
    id: 'tokens_1',
    type: 'tokens',
    position: { x: 2, y: 0 },
    size: 'medium',
    dataLevel: 'standard',
    width: 2,
    height: 2,
    expanded: false,
  },
  {
    id: 'analytics_1',
    type: 'analytics',
    position: { x: 0, y: 3 },
    size: 'small',
    dataLevel: 'minimal',
    width: 4,
    height: 1,
    expanded: false,
  },
];

const SIZE_CONFIG: Record<ComponentSize, { width: number; height: number }> = {
  smallest: { width: 1, height: 1 },
  small: { width: 2, height: 1 },
  medium: { width: 2, height: 2 },
  large: { width: 3, height: 2 },
  largest: { width: 4, height: 3 },
};

const DATA_LEVEL_CONFIG: Record<DataLevel, { fields: string[]; showDetails: boolean }> = {
  minimal: { fields: ['primary'], showDetails: false },
  standard: { fields: ['primary', 'secondary'], showDetails: false },
  detailed: { fields: ['primary', 'secondary', 'tertiary'], showDetails: true },
  full: { fields: ['all'], showDetails: true },
};

class WalletDisplayLayoutService {
  private static instance: WalletDisplayLayoutService;

  private constructor() {}

  public static getInstance(): WalletDisplayLayoutService {
    if (!WalletDisplayLayoutService.instance) {
      WalletDisplayLayoutService.instance = new WalletDisplayLayoutService();
    }
    return WalletDisplayLayoutService.instance;
  }

  /**
   * Get or create default layout for user
   */
  async getUserLayout(userId: string): Promise<WalletDisplayLayout | null> {
    try {
      // Try to get default layout
      const result = await client.models.WalletDisplayLayout.list({
        filter: {
          userId: { eq: userId },
          isDefault: { eq: true },
        },
      });

      if (result.data && result.data.length > 0) {
        return this.mapToLayout(result.data[0]);
      }

      // Create default layout
      return await this.createDefaultLayout(userId);
    } catch (error) {
      console.error('Error getting user layout:', error);
      return null;
    }
  }

  /**
   * Create default layout
   */
  async createDefaultLayout(userId: string): Promise<WalletDisplayLayout | null> {
    try {
      const layoutId = `layout_${userId}_${Date.now()}`;
      const layoutData = {
        id: layoutId,
        userId,
        layoutName: 'Default Layout',
        isDefault: true,
        components: DEFAULT_COMPONENTS,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await client.models.WalletDisplayLayout.create(layoutData);
      if (!result.data) {
        throw new Error('Failed to create layout');
      }

      return this.mapToLayout(result.data);
    } catch (error) {
      console.error('Error creating default layout:', error);
      return null;
    }
  }

  /**
   * Update component position
   */
  async updateComponentPosition(
    layoutId: string,
    componentId: string,
    newPosition: { x: number; y: number }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const layout = await this.getLayoutById(layoutId);
      if (!layout) {
        return { success: false, error: 'Layout not found' };
      }

      const component = layout.components.find(c => c.id === componentId);
      if (!component) {
        return { success: false, error: 'Component not found' };
      }

      component.position = newPosition;

      await this.saveLayout(layout);

      return { success: true };
    } catch (error) {
      console.error('Error updating component position:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update position',
      };
    }
  }

  /**
   * Update component size
   */
  async updateComponentSize(
    layoutId: string,
    componentId: string,
    newSize: ComponentSize
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const layout = await this.getLayoutById(layoutId);
      if (!layout) {
        return { success: false, error: 'Layout not found' };
      }

      const component = layout.components.find(c => c.id === componentId);
      if (!component) {
        return { success: false, error: 'Component not found' };
      }

      component.size = newSize;
      const sizeConfig = SIZE_CONFIG[newSize];
      component.width = sizeConfig.width;
      component.height = sizeConfig.height;

      // Increase data level when expanding
      if (this.isSizeIncrease(component.size, newSize)) {
        component.dataLevel = this.getNextDataLevel(component.dataLevel);
      }

      await this.saveLayout(layout);

      return { success: true };
    } catch (error) {
      console.error('Error updating component size:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update size',
      };
    }
  }

  /**
   * Toggle component expansion (show more data)
   */
  async toggleComponentExpansion(
    layoutId: string,
    componentId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const layout = await this.getLayoutById(layoutId);
      if (!layout) {
        return { success: false, error: 'Layout not found' };
      }

      const component = layout.components.find(c => c.id === componentId);
      if (!component) {
        return { success: false, error: 'Component not found' };
      }

      component.expanded = !component.expanded;
      
      if (component.expanded) {
        // Increase data level when expanding
        component.dataLevel = this.getNextDataLevel(component.dataLevel);
      }

      await this.saveLayout(layout);

      return { success: true };
    } catch (error) {
      console.error('Error toggling expansion:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to toggle expansion',
      };
    }
  }

  /**
   * Get all layouts for user
   */
  async getUserLayouts(userId: string): Promise<WalletDisplayLayout[]> {
    try {
      const result = await client.models.WalletDisplayLayout.list({
        filter: { userId: { eq: userId } },
      });

      return (result.data || []).map(layout => this.mapToLayout(layout));
    } catch (error) {
      console.error('Error getting user layouts:', error);
      return [];
    }
  }

  /**
   * Save layout
   */
  private async saveLayout(layout: WalletDisplayLayout): Promise<void> {
    await client.models.WalletDisplayLayout.update({
      id: layout.id,
      components: layout.components,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Get layout by ID
   */
  private async getLayoutById(layoutId: string): Promise<WalletDisplayLayout | null> {
    try {
      const result = await client.models.WalletDisplayLayout.get({ id: layoutId });
      if (!result.data) {
        return null;
      }
      return this.mapToLayout(result.data);
    } catch (error) {
      console.error('Error getting layout:', error);
      return null;
    }
  }

  /**
   * Map database model to layout
   */
  private mapToLayout(data: any): WalletDisplayLayout {
    return {
      id: data.id,
      userId: data.userId,
      layoutName: data.layoutName,
      isDefault: data.isDefault,
      components: data.components || [],
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  /**
   * Check if size is increasing
   */
  private isSizeIncrease(oldSize: ComponentSize, newSize: ComponentSize): boolean {
    const sizeOrder: ComponentSize[] = ['smallest', 'small', 'medium', 'large', 'largest'];
    return sizeOrder.indexOf(newSize) > sizeOrder.indexOf(oldSize);
  }

  /**
   * Get next data level
   */
  private getNextDataLevel(current: DataLevel): DataLevel {
    const levels: DataLevel[] = ['minimal', 'standard', 'detailed', 'full'];
    const currentIndex = levels.indexOf(current);
    return currentIndex < levels.length - 1 ? levels[currentIndex + 1] : current;
  }

  /**
   * Get component data configuration
   */
  getComponentDataConfig(component: ComponentConfig): { fields: string[]; showDetails: boolean } {
    return DATA_LEVEL_CONFIG[component.dataLevel];
  }

  /**
   * Get size configuration
   */
  getSizeConfig(size: ComponentSize): { width: number; height: number } {
    return SIZE_CONFIG[size];
  }
}

export default WalletDisplayLayoutService.getInstance();

