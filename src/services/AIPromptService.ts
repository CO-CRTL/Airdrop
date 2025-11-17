/**
 * AI Prompt Service
 * Manages customizable prompts for AI chat across components
 * Default: "Referral"
 * Supports widget-specific prompts, pre-made prompts for different contexts
 */

export interface AIPrompt {
  id: string;
  name: string;
  prompt: string;
  category: 'default' | 'widget' | 'context' | 'custom';
  context?: string; // Component/widget context
  isDefault?: boolean;
}

export interface ResponseMode {
  id: string;
  name: string;
  description: string;
  source: 'creative' | 'drive' | 'custom';
  projectId?: string; // For creative quick resume
}

export default class AIPromptService {
  private static instance: AIPromptService;
  private prompts: Map<string, AIPrompt> = new Map();
  private responseModes: Map<string, ResponseMode> = new Map();
  private creativeProjects: Map<string, any> = new Map();

  private constructor() {
    this.initializeDefaultPrompts();
    this.initializeResponseModes();
  }

  public static getInstance(): AIPromptService {
    if (!AIPromptService.instance) {
      AIPromptService.instance = new AIPromptService();
    }
    return AIPromptService.instance;
  }

  /**
   * Get default prompt (Referral)
   */
  getDefaultPrompt(): AIPrompt {
    return this.prompts.get('referral') || this.prompts.values().next().value;
  }

  /**
   * Get prompts for a specific context/component
   */
  getPromptsForContext(context: string): AIPrompt[] {
    return Array.from(this.prompts.values()).filter(
      p => p.category === 'context' && p.context === context
    );
  }

  /**
   * Get widget-specific prompts
   */
  getWidgetPrompts(widgetType: string): AIPrompt[] {
    return Array.from(this.prompts.values()).filter(
      p => p.category === 'widget' && p.context === widgetType
    );
  }

  /**
   * Get all available prompts
   */
  getAllPrompts(): AIPrompt[] {
    return Array.from(this.prompts.values());
  }

  /**
   * Create custom prompt
   */
  createCustomPrompt(name: string, prompt: string, context?: string): AIPrompt {
    const id = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const customPrompt: AIPrompt = {
      id,
      name,
      prompt,
      category: 'custom',
      context,
    };
    this.prompts.set(id, customPrompt);
    return customPrompt;
  }

  /**
   * Get response modes (for press-and-hold)
   */
  getResponseModes(): ResponseMode[] {
    return Array.from(this.responseModes.values());
  }

  /**
   * Get creative quick resume projects (last 4)
   */
  getCreativeQuickResume(): ResponseMode[] {
    const creativeProjects = Array.from(this.creativeProjects.values())
      .sort((a, b) => b.lastAccessed - a.lastAccessed)
      .slice(0, 4);

    return creativeProjects.map(project => ({
      id: `creative_${project.id}`,
      name: project.name || 'Untitled Project',
      description: `Resume from ${project.name}`,
      source: 'creative',
      projectId: project.id,
    }));
  }

  /**
   * Get response modes from Drive
   */
  getDriveResponseModes(): ResponseMode[] {
    return Array.from(this.responseModes.values()).filter(m => m.source === 'drive');
  }

  private initializeDefaultPrompts(): void {
    // Default: Referral
    this.prompts.set('referral', {
      id: 'referral',
      name: 'Referral',
      prompt: 'Create a referral link for this item',
      category: 'default',
      isDefault: true,
    });

    // Summarize
    this.prompts.set('summarize', {
      id: 'summarize',
      name: 'Summarize this',
      prompt: 'Summarize the key information from this component',
      category: 'default',
    });

    // Widget-specific prompts
    this.prompts.set('widget_custom', {
      id: 'widget_custom',
      name: 'Custom widget page',
      prompt: 'Help me customize this widget page',
      category: 'widget',
      context: 'widget',
    });

    // Context-specific prompts
    this.prompts.set('country_card', {
      id: 'country_card',
      name: 'Country Card Info',
      prompt: 'Tell me about this country',
      category: 'context',
      context: 'country_card',
    });

    this.prompts.set('news', {
      id: 'news',
      name: 'News Summary',
      prompt: 'Summarize the latest news',
      category: 'context',
      context: 'news',
    });

    this.prompts.set('finance', {
      id: 'finance',
      name: 'Finance Analysis',
      prompt: 'Analyze the financial data',
      category: 'context',
      context: 'finance',
    });

    this.prompts.set('map', {
      id: 'map',
      name: 'Map Information',
      prompt: 'Show information about this location',
      category: 'context',
      context: 'map',
    });
  }

  private initializeResponseModes(): void {
    // Creative response modes will be loaded dynamically from projects
    // Drive response modes
    this.responseModes.set('drive_default', {
      id: 'drive_default',
      name: 'Drive Response',
      description: 'Use saved response from Drive',
      source: 'drive',
    });
  }
}


