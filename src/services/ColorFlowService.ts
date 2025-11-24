/**
 * Color Flow Service
 * AI-powered color application to components
 * Picks up colors on a page and applies flows
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import ColorPaletteService, { ColorFlow } from './ColorPaletteService';

export interface ComponentColorMapping {
  componentId: string;
  componentType: string;
  colorProperties: string[];
  currentColors: { [property: string]: string };
  flowType: 'cycle' | 'layer' | 'block';
  colors: string[];
  speed?: number;
}

export interface AIColorFlowRequest {
  pageId: string;
  description: string;
  components?: string[]; // Component IDs to target, or all if empty
  flowType?: 'cycle' | 'layer' | 'block';
  theme?: 'cursor_dark' | 'snek_bright' | 'custom';
}

class ColorFlowService {
  private static instance: ColorFlowService;
  private readonly STORAGE_KEY_PREFIX = 'color_flow_ai_';
  private readonly MAPPING_KEY_PREFIX = 'color_mapping_';

  private constructor() {}

  public static getInstance(): ColorFlowService {
    if (!ColorFlowService.instance) {
      ColorFlowService.instance = new ColorFlowService();
    }
    return ColorFlowService.instance;
  }

  /**
   * Ask AI to generate color flow for a page
   */
  async generateFlowFromAI(
    userId: string,
    request: AIColorFlowRequest
  ): Promise<{ success: boolean; flow?: ColorFlow; error?: string }> {
    try {
      // Detect colors from page
      const colorDetection = await this.detectPageColors(request.pageId);
      
      // Generate flow based on AI analysis (simplified - would use actual AI service)
      const flow: ColorFlow = {
        id: `flow_${Date.now()}`,
        name: `AI Flow: ${request.description}`,
        description: request.description,
        pageId: request.pageId,
        componentMappings: {},
        aiGenerated: true,
        createdAt: new Date(),
      };

      // Apply flow to detected components
      colorDetection.components.forEach((component) => {
        const flowType = request.flowType || this.determineFlowType(component);
        const colors = this.generateColorsForComponent(component, request.theme);

        flow.componentMappings[component.componentId] = {
          colorProperty: 'backgroundColor', // Would detect actual properties
          flowType,
          colors,
          speed: flowType === 'cycle' ? 2000 : undefined,
        };
      });

      // Save flow
      const paletteService = ColorPaletteService.getInstance();
      const result = await paletteService.createFlow(userId, flow);

      return result;
    } catch (error) {
      console.error('Error generating AI flow:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate flow'
      };
    }
  }

  /**
   * Apply flow to page components
   */
  async applyFlowToPage(pageId: string, flowId: string): Promise<{ success: boolean }> {
    try {
      const paletteService = ColorPaletteService.getInstance();
      const flow = await paletteService.getActiveFlow(pageId);

      if (!flow) {
        return { success: false };
      }

      // Store mapping for runtime application
      const key = `${this.MAPPING_KEY_PREFIX}${pageId}`;
      await AsyncStorage.setItem(key, JSON.stringify(flow.componentMappings));

      return { success: true };
    } catch (error) {
      console.error('Error applying flow:', error);
      return { success: false };
    }
  }

  /**
   * Get color mapping for a component
   */
  async getComponentColorMapping(
    pageId: string,
    componentId: string
  ): Promise<ComponentColorMapping | null> {
    try {
      const key = `${this.MAPPING_KEY_PREFIX}${pageId}`;
      const mappingJson = await AsyncStorage.getItem(key);
      
      if (!mappingJson) return null;

      const mappings = JSON.parse(mappingJson);
      const mapping = mappings[componentId];

      if (!mapping) return null;

      return {
        componentId,
        componentType: 'unknown', // Would be determined from component
        colorProperties: [mapping.colorProperty],
        currentColors: {},
        flowType: mapping.flowType,
        colors: mapping.colors,
        speed: mapping.speed,
      };
    } catch (error) {
      console.error('Error getting component mapping:', error);
      return null;
    }
  }

  /**
   * Detect colors from page (simplified - would analyze actual DOM/components)
   */
  private async detectPageColors(pageId: string): Promise<{
    colors: string[];
    layers: Array<{ layer: number; colors: string[] }>;
    components: Array<{ componentId: string; colors: string[] }>;
  }> {
    // This would analyze the actual page structure
    // For now, return a structure that can be populated
    return {
      colors: [],
      layers: [],
      components: [],
    };
  }

  /**
   * Determine flow type based on component
   */
  private determineFlowType(component: { componentId: string; colors: string[] }): 'cycle' | 'layer' | 'block' {
    // Simple heuristic: if many colors, use cycle; if few, use block
    if (component.colors.length > 5) {
      return 'cycle';
    } else if (component.colors.length > 1) {
      return 'layer';
    }
    return 'block';
  }

  /**
   * Generate colors for component based on theme
   */
  private generateColorsForComponent(
    component: { componentId: string; colors: string[] },
    theme?: 'cursor_dark' | 'snek_bright' | 'custom'
  ): string[] {
    const paletteService = ColorPaletteService.getInstance();
    
    if (theme === 'cursor_dark') {
      return ['#000000', '#1F1F1F', '#2D2D2D', '#10B981'];
    } else if (theme === 'snek_bright') {
      return [
        '#6B46C1', '#7C3AED', '#8B5CF6', '#A78BFA',
        '#C4B5FD', '#818CF8', '#6366F1', '#60A5FA'
      ];
    }

    // Use existing colors or rainbow
    if (component.colors.length > 0) {
      return component.colors;
    }

    return paletteService.getRainbowColors();
  }
}

export default ColorFlowService;

